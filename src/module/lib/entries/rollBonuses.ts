import type { Activity } from "../../../globals.js";
import { usesOf } from "../usableNow.js";
import { bonusEffectOf } from "./actionFields.js";
import { register } from "../../api/services.js";
import type { BonusCandidate, BonusCost, BonusEffect, BonusPhase, BonusRollKind, RollBonusQuery } from "../../services/rollBonuses/service.js";
import { collectEntries, conditionDataFor, entryHolds, holds, limitAllows, spendEntryLimit, type EventContext } from "./engine.js";
import type { FoundEntry } from "./types.js";
import { activityOf } from "./config.js";
import { askOffers, offerOption, toggleOn } from "./offers.js";
import { hasUsedReaction } from "../../utils.js";

/*
 * Entries offered as roll bonuses. An entry on a roll event (`roll.preRoll`, `roll.preResult`,
 * `roll.postResult`) with a `bonus` action is a rollBonuses candidate, so it has the bonus engine's session, costs,
 * prompt and approval: `offer: "ask"` is optional, "always" automatic; its `activity` is its cost (the activity's
 * uses, else the item's: Lucky's Luck Points); its `limit` is checked when it is offered and spent when it is chosen.
 * `bonus.rolls` names the roll kinds it is for (all when absent). Its `if` is evaluated when the roll's bonuses are
 * collected, with `event.kind` the roll's kind (not yet the roll itself).
 * `toggle` applies while on; `reaction` asked as `ask`, costing the reaction too; someone else's entry (a near one,
 * `who: { within }`) is decided by its holder (asked for ask/reaction, through the request core) and paid by them.
 */

const PHASE_OF: Record<string, BonusPhase> = { "roll.preRoll": "preRoll", "roll.preResult": "preResult", "roll.postResult": "postResult" };
const ROLL_EVENTS = Object.keys(PHASE_OF);

type Activityish = { id?: string, uuid?: string, name?: string, item?: Item.Implementation, uses?: { max?: number | string | null, value?: number } };

/** The activity named by an entry: on the entry's own item (an activity home is its own) */
function entryActivity(f: FoundEntry): Activityish | undefined {
  const document = f.document as { item?: Item.Implementation, system?: { activities?: { get(id: string): unknown } }, parent?: unknown };
  const item = document instanceof Item ? document : (document.item ?? (document.parent instanceof Item ? document.parent : undefined));
  if (!f.entry.activity) return "item" in document && document.item ? document as Activityish : undefined;
  return activityOf(item as Item.Implementation | undefined, f.entry.activity) as Activityish | undefined;
}

/** What taking the entry costs: its activity's uses, else its item's (an entry on an item without an activity: the item's) */
function costOf(activity: Activityish | undefined, item: Item.Implementation | undefined): BonusCost | undefined {
  const uses = usesOf((activity as Activity | undefined) ?? item);
  const uuid = (uses?.holder as { uuid?: string | null } | undefined)?.uuid;
  if (!uses || !uuid) return undefined;
  return { [uses.kind === "activity" ? "activityUses" : "itemUses"]: { [uuid]: { cost: 1, available: uses.value } } };
}

/** A reaction offer also costs the reaction */
function withReaction(cost: BonusCost | undefined, reaction: boolean): BonusCost | undefined {
  return reaction ? { ...cost, actions: { ...cost?.actions, reaction: { cost: 1, available: 1 } } } : cost;
}

/** An activity taken as a Bonus Action also costs the bonus action */
function withBonusAction(cost: BonusCost | undefined, activity: Activityish | undefined): BonusCost | undefined {
  const type = (activity as { activation?: { type?: string } } | undefined)?.activation?.type;
  return type === "bonus" ? { ...cost, actions: { ...cost?.actions, bonus: { cost: 1, available: 1 } } } : cost;
}

type Slot = { level: number, value: number, max: number };
/**
 * A spell's activity that spends a slot: of the slots left at the spell's level or higher (as dnd5e's usage dialog
 * offers them), the lowest is added to the cost; with `chooseSlot` the prompt's level control picks one,
 * `@bonus.scaling` its level
 */
function slotCost(actor: Actor.Implementation, activity: Activityish | undefined, item: Item.Implementation | undefined, cost: BonusCost | undefined, choose: boolean): Pick<BonusCandidate, "cost" | "scaling" | "configure"> {
  const base = (item?.type as string) === "spell" ? Number((item?.system as { level?: number }).level) || 0 : 0;
  if (!base || !(activity as { consumption?: { spellSlot?: boolean } } | undefined)?.consumption?.spellSlot) return { cost };
  const slots = Object.entries((actor.system as { spells?: Record<string, Slot> }).spells ?? {}).filter(([, s]) => s.max && s.value > 0 && s.level >= base)
    .sort(([, a], [, b]) => a.level - b.level);
  if (!slots.length) return { cost };
  const levels = slots.map(([, s]) => s.level);
  if (!choose) return { cost: { ...cost, spellSlots: { [slots[0][0]]: { cost: 1, available: slots[0][1].value } } } };
  return { cost,
    scaling: { min: Math.min(...levels), max: Math.max(...levels), label: game.i18n?.localize("DND5E.SpellCastUpcast") },
    configure: selection => {
      const [key, slot] = slots.find(([, s]) => s.level === selection.scaling) ?? [];
      return key && slot ? { cost: { ...cost, spellSlots: { [key]: { cost: 1, available: slot.value } } } }
        : { disabled: game.i18n?.format("DND5E.SpellCastNoSlotsLeft", { name: item?.name ?? "" }) ?? "" };
    }
  };
}

/** The roll bonuses the actor's entries offer for this roll */
async function entryCandidates(query: RollBonusQuery): Promise<BonusCandidate[]> {
  const context: EventContext = { actor: query.actor, workflow: query.workflow, activity: query.activity, item: query.item, event: { kind: query.kind, ability: query.ability, skill: query.skill, tool: query.tool } };
  const byEntry = new Map<string, { found: FoundEntry, phases: BonusPhase[] }>();
  for (const eventId of ROLL_EVENTS) {
    for (const f of collectEntries(eventId, context)) {
      const key = `${(f.document as { uuid?: string }).uuid ?? ""}#${f.entry.id}`;
      const known = byEntry.get(key);
      if (known) known.phases.push(PHASE_OF[eventId]);
      else byEntry.set(key, { found: f, phases: [PHASE_OF[eventId]] });
    }
  }
  const candidates: BonusCandidate[] = [];
  for (const [key, { found: f, phases }] of byEntry) {
    const offer = f.entry.offer ?? "always";
    if (offer === "toggle" ? !toggleOn(f) : !["always", "ask", "reaction"].includes(offer)) continue;
    // Someone else's entry (a near one: an ally's, an enemy's): its holder decides (asked for ask/reaction) and pays
    const holder = f.actor && f.actor !== query.actor ? f.actor : undefined;
    if (offer === "reaction" && hasUsedReaction(f.actor ?? query.actor)) continue;
    if (!limitAllows(f, context)) continue;
    const conditionData = conditionDataFor(f, context);
    if (!await entryHolds(f, conditionData)) continue;
    const activity = entryActivity(f);
    const item = activity?.item ?? (f.document instanceof Item ? f.document : undefined);
    f.entry.do.forEach((action, index) => {
      const bonus = bonusEffectOf(action);
      if (!bonus) return;
      const rolls = action.rolls === undefined ? undefined : [action.rolls].flat() as BonusRollKind[];
      if (rolls && !rolls.includes(query.kind)) return;
      const label = (typeof action.label === "string" ? action.label : undefined) ?? activity?.name ?? (f.document as { name?: string }).name ?? f.entry.id;
      const asks = offer === "ask" || offer === "reaction";
      const cost = withBonusAction(withReaction(costOf(activity, item), offer === "reaction"), activity);
      candidates.push({
        id: `${key}#${index}`, label, phases, effect: bonus, ...slotCost(holder ?? query.actor, activity, item, cost, action.chooseSlot === true),
        optional: asks && !holder,
        // Offered only when the roll failed (or succeeded); the cost spent only if it then succeeds (Tactical Mind)
        ...(action.when === "failure" || action.when === "success" ? { when: action.when } : {}),
        ...(action.spendIf === "success" || action.spendIf === "failure" ? { spendIf: action.spendIf } : {}),
        ...(holder ? { spender: holder.uuid ?? undefined } : {}),
        ...(holder && asks ? { approve: async () => (await askOffers(holder, `${holder.name}: ${label} (${query.actor.name})`, [offerOption(f, "take")])).length > 0 } : {}),
        onChosen: () => spendEntryLimit(f, context)
      });
    });
  }
  return candidates;
}

/** Entries' roll bonuses as a rollBonuses contributor (after the service is defined) */
export function registerEntryRollBonuses() {
  register("rollBonuses", "midi-qol.entries", { for: entryCandidates }, { label: "midi-qol.Services.Member.rules" });
}
