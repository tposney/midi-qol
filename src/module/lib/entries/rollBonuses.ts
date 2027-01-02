import type { Activity } from "../../../globals.js";
import { usesOf } from "../usableNow.js";
import { bonusEffectOf } from "./actionFields.js";
import { register } from "../../api/services.js";
import { spendBonusCost, type BonusCandidate, type BonusCost, type BonusEffect, type BonusPhase, type BonusRollKind, type BonusSelection, type RollBonusQuery } from "../../services/rollBonuses/service.js";
import { consumeUsage, scalingOf, usageChoices, usageConfig, usageLevel, type UsageChoices } from "../usage.js";
import { addedCastRefused } from "../addedCast.js";
import { actionsLeft } from "../promptCosts.js";
import { collectEntries, conditionDataFor, entryHolds, holds, limitAllows, ruleFormula, runActions, spendEntryLimit, type EventContext } from "./engine.js";
import { hasModifier, rollEventContexts, rollRuleRunning, runRollRule } from "./useEvents.js";
import type { FoundEntry } from "./types.js";
import { activityOf } from "./config.js";
import { askOffers, entryActivity, offerOption, scalingAllowed, toggleOn } from "./offers.js";
import { hasUsedReaction, setReactionUsed } from "../../utils.js";

/*
 * Entries offered as roll bonuses. An entry on a roll event (`roll.preRoll`, `roll.preResult`,
 * `roll.postResult`) with a `bonus` action is a rollBonuses candidate, so it has the bonus engine's session, costs,
 * prompt and approval: `offer: "ask"` is optional, "always" automatic; its `activity` is its cost (the activity's
 * uses, else the item's: Lucky's Luck Points); its `limit` is checked when it is offered and spent when it is chosen.
 * `bonus.rolls` names the roll kinds it is for (all of the holder's own rolls when absent; never "ac", a target
 * event's). Its `if` is evaluated when the roll's bonuses are
 * collected, with `event.kind` the roll's kind (not yet the roll itself).
 * A bonus of kind `activity` adds the entry's activity (or the action's own `activity`) to the use whose damage roll
 * it is offered on (lib/addedActivities.ts): a smite's damage, save and effects on the weapon's card.
 * `toggle` applies while on; `reaction` asked as `ask`, costing the reaction too; someone else's entry (a near one,
 * `who: { within }`) is decided by its holder (asked for ask/reaction, through the request core) and paid by them.
 */

const PHASE_OF: Record<string, BonusPhase> = { "roll.preRoll": "preRoll", "roll.preResult": "preResult", "roll.postResult": "postResult" };
const ROLL_EVENTS = Object.keys(PHASE_OF);
/** A creature's own rolls: not "ac" (an attack against it is the attacker's roll; its AC rules are target rules, `attacked`) */
const OWN_ROLLS: BonusRollKind[] = ["attack", "damage", "save", "check", "skill", "tool", "death", "concentration"];

type Activityish = NonNullable<ReturnType<typeof entryActivity>>;

/** What taking the entry costs: its activity's uses, else its item's (an entry on an item without an activity: the item's) */
function costOf(activity: Activityish | undefined, item: Item.Implementation | undefined): BonusCost | undefined {
  const uses = usesOf((activity as Activity | undefined) ?? item);
  const uuid = (uses?.holder as { uuid?: string | null } | undefined)?.uuid;
  if (!uses || !uuid) return undefined;
  return { [uses.kind === "activity" ? "activityUses" : "itemUses"]: { [uuid]: { cost: 1, available: uses.value } } };
}

/** A reaction offer also costs the reaction */
function withReaction(cost: BonusCost | undefined, reaction: boolean, payer: Actor.Implementation): BonusCost | undefined {
  return reaction ? { ...cost, actions: { ...cost?.actions, reaction: { cost: 1, available: actionsLeft(payer, "reaction") } } } : cost;
}

/** An activity taken as a Bonus Action also costs the bonus action */
function withBonusAction(cost: BonusCost | undefined, activity: Activityish | undefined, payer: Actor.Implementation): BonusCost | undefined {
  const type = (activity as { activation?: { type?: string } } | undefined)?.activation?.type;
  // What the payer has left of it (its economy budget): none left, not offered
  return type === "bonus" ? { ...cost, actions: { ...cost?.actions, bonus: { cost: 1, available: actionsLeft(payer, "bonus") } } } : cost;
}

/**
 * An activity whose use is scaled (lib/usage.ts): a spell's slot (dnd5e's slot options), or the activity's own
 * consumption scaling (a wand's charges). With more than one to choose from the prompt picks it; the rule reads the
 * choice as `scaling`. Paid when taken: the slot and the activity's consumption targets by dnd5e, the rest (the
 * action, uses) by midi. None left: not offered.
 */
function scaledUsage(actor: Actor.Implementation, activity: Activityish | undefined, cost: BonusCost | undefined, choices: UsageChoices | undefined, label: string)
  : Pick<BonusCandidate, "cost" | "usage" | "configure" | "spendsOwnCost" | "onChosen"> & { level: number } | false | undefined {
  if (!choices) return undefined;
  if (!choices.selected) return false;
  const withSlot = (slot: string | undefined) => {
    const option = choices.options.find(o => o.value === slot);
    if (!option) return cost;
    // Its uses as many times over as the scaling value (shown, and checked by the prompt; dnd5e spends them)
    const times = (uses: BonusCost["itemUses"]) => uses && Object.fromEntries(Object.entries(uses).map(([id, use]) => [id, { ...use, cost: use.cost * option.level }]));
    if (choices.scaled) return { ...cost, ...(cost?.itemUses ? { itemUses: times(cost.itemUses) } : {}), ...(cost?.activityUses ? { activityUses: times(cost.activityUses) } : {}) };
    const available = Number((actor.system as { spells?: Record<string, { value?: number }> }).spells?.[slot ?? ""]?.value ?? 0);
    return { ...cost, spellSlots: { [option.value]: { cost: 1, available } } };
  };
  // dnd5e spends the activity's consumption targets with the slot; otherwise its uses are midi's to spend
  const ownTargets = !!(activity as { consumption?: { targets?: unknown[] } } | undefined)?.consumption?.targets?.length;
  const midiPart = ownTargets ? { ...(cost?.actions ? { actions: cost.actions } : {}) } : cost;
  return {
    // The level of the slot spent when none is chosen (the lowest left)
    level: usageLevel(choices),
    cost: withSlot(choices.selected),
    ...(choices.options.length > 1 ? { usage: choices, configure: (selection: BonusSelection) => {
      const option = choices.options.find(o => o.value === selection.usage);
      return option && !option.disabled ? { cost: withSlot(option.value) }
        : { disabled: game.i18n?.format("DND5E.SpellCastNoSlotsLeft", { name: activity?.item?.name ?? "" }) ?? "" };
    } } : {}),
    spendsOwnCost: true,
    onChosen: async ctx => {
      if (!await consumeUsage(activity as Parameters<typeof consumeUsage>[0], usageConfig(choices, ctx.selection?.usage, { resources: ownTargets }))) return false;
      await spendBonusCost(actor, midiPart, label);
    }
  };
}

/**
 * A bonus's formulas with the rule's data in place (`@self.prof`, `@rolls.<as>`); `@bonus.*` is filled when it is
 * taken. A rule whose own activity is scaled (`own`) reads its choice as dnd5e's `@scaling`, chosen as it is taken
 */
function filledBonus(bonus: BonusEffect, data: Record<string, unknown>, own?: UsageChoices): BonusEffect {
  const above = (base: number) => base ? `(@bonus.scaling - ${base})` : "@bonus.scaling";
  const chosen = (formula: string) => !own ? formula : formula
    .replace(/@scaling\.increase\b/g, above(own.baseLevel)).replace(/@scaling(?:\.value)?\b(?!\.)/g, above(own.baseLevel - 1));
  const fill = (formula: string) => ruleFormula(chosen(formula), data, ["bonus"]);
  if (bonus.kind === "add" || bonus.kind === "replace") return { ...bonus, formula: fill(bonus.formula) };
  if (bonus.kind === "reroll") return { ...bonus, ...(typeof bonus.max === "string" ? { max: fill(bonus.max) } : {}), ...(bonus.addFormula ? { addFormula: fill(bonus.addFormula) } : {}) };
  return bonus;
}

/** The roll bonuses the actor's entries offer for this roll */
async function entryCandidates(query: RollBonusQuery): Promise<BonusCandidate[]> {
  // Conditions also see the roll's single target (an attack's, its damage's: `tags.result.hit`, `tags.target.type`);
  // not where entries are found from (a near entry measures from the roller)
  const { collect: context, condition: conditionContext } = rollEventContexts(query);
  const byEntry = new Map<string, { found: FoundEntry, phases: BonusPhase[], eventId: string }>();
  for (const eventId of ROLL_EVENTS) {
    // A damage roll has no result to change before it is known: its preResult rules are taken once it is rolled
    const phase = query.kind === "damage" && eventId === "roll.preResult" ? "postResult" : PHASE_OF[eventId];
    for (const f of collectEntries(eventId, context)) {
      const key = `${(f.document as { uuid?: string }).uuid ?? ""}#${f.entry.id}`;
      const known = byEntry.get(key);
      if (!known) byEntry.set(key, { found: f, phases: [phase], eventId });
      else if (!known.phases.includes(phase)) known.phases.push(phase);
    }
  }
  const candidates: BonusCandidate[] = [];
  for (const [key, { found: f, phases, eventId }] of byEntry) {
    if (rollRuleRunning(key)) continue;
    // The rule's other actions (the effect ended, a counter): run once, when one of its bonuses is taken
    const others = f.entry.do.filter(action => !bonusEffectOf(action) && action.type !== "modifier");
    let othersRan = false;
    const offer = f.entry.offer ?? "always";
    if (offer === "toggle" ? !toggleOn(f) : !["always", "ask", "reaction"].includes(offer)) continue;
    // Someone else's entry (a near one: an ally's, an enemy's): its holder decides (asked for ask/reaction) and pays
    const holder = f.actor && f.actor !== query.actor ? f.actor : undefined;
    if (offer === "reaction" && hasUsedReaction(f.actor ?? query.actor)) continue;
    if (!limitAllows(f, context)) continue;
    const conditionData = conditionDataFor(f, conditionContext);
    if (!await entryHolds(f, conditionData)) continue;
    const entryActivityOf = entryActivity(f);
    const item = entryActivityOf?.item ?? (f.document instanceof Item ? f.document : undefined);
    const payer = holder ?? query.actor;
    // A reaction offer costs the reaction and nothing else (no bonus action). A bonus's is spent as the bonus is applied;
    // a row of the rule's actions alone spends it once one of them has run (a use refused or aborted: nothing spent)
    const offerCost = (activity: Activityish | undefined, reactionUpFront = true) => offer === "reaction" ? withReaction(costOf(activity, item), reactionUpFront, payer)
      : withBonusAction(costOf(activity, item), activity, payer);
    const runOthers = async (): Promise<string[]> => {
      const ran: string[] = [];
      await runRollRule(key, () => runActions(others, { eventId, found: f, context: conditionContext, conditionData }, ran));
      return ran;
    };
    // A spell's activity added to a use its own casting started (True Strike's weapon attack) is part of that casting, not a cast of its own
    const startedBy = (query.workflow?.workflowOptions as { triggeringActivityUuid?: string } | undefined)?.triggeringActivityUuid;
    const ownCasting = !!item && !!startedBy?.startsWith(`${item.uuid}.`);
    const spellLevel = (item?.type as string) === "spell" && !ownCasting ? Number((item as Item.Implementation | undefined)?.system.level) || 0 : undefined;
    for (const [index, action] of f.entry.do.entries()) {
      let bonus = bonusEffectOf(action);
      if (!bonus) continue;
      // The action's own activity (of the entry's item), else the entry's: what it costs, and for the kind `activity`
      // the activity added to the use
      const activity = (typeof action.activity === "string" && item ? activityOf(item, action.activity) as Activityish | undefined : undefined) ?? entryActivityOf;
      const own = await scalingAllowed(usageChoices(activity as Parameters<typeof usageChoices>[0]), f, conditionData);
      bonus = filledBonus(bonus, conditionData, own);
      if (bonus.kind === "activity") {
        if (!activity?.uuid || !query.workflow) continue;
        bonus = { ...bonus, activity: activity.uuid };
        // A spell cast by being added: not when the turn's spell slot is spent and that rule is acted on
        if (spellLevel !== undefined && await addedCastRefused(query.workflow, activity as Activity)) continue;
      }
      const rolls = action.rolls === undefined ? undefined : [action.rolls].flat() as BonusRollKind[];
      if (rolls && !rolls.includes(query.kind)) continue;
      // An action's own condition: one of several bonuses (an extra die against a creature type)
      if (typeof action.if === "string" && !await holds(action.if, conditionData)) continue;
      // The action's name, else the entry's (the spell, not its activity's "Cast"), else its activity's or document's;
      // an added activity's: its item's name (a translated spell keeps its translated name)
      const label = (typeof action.label === "string" ? action.label : undefined) ?? (typeof f.entry.label === "string" ? f.entry.label : undefined)
        ?? (bonus.kind === "activity" ? item?.name : undefined) ?? activity?.name ?? (f.document as { name?: string }).name ?? f.entry.id;
      const asks = offer === "ask" || offer === "reaction";
      const cost = offerCost(activity);
      const slotUse = scaledUsage(holder ?? query.actor, activity, cost, own, label);
      if (slotUse === false) continue;
      const { level: slotLevel, ...slot }: Partial<NonNullable<typeof slotUse>> = slotUse ?? {};
      candidates.push({
        id: `${key}#${index}`, label, phases, ...(item?.img ? { img: item.img } : {}), effect: bonus, cost, ...slot,
        optional: asks && !holder,
        // A spell: its level, or its slot's when a higher one is all that is left
        ...(spellLevel !== undefined ? { spell: { level: slotLevel ?? spellLevel } } : {}),
        // Offered only when the roll failed (or succeeded); the cost spent only if it then succeeds (Tactical Mind)
        ...(action.when === "failure" || action.when === "success" ? { when: action.when } : {}),
        ...(action.spendIf === "success" || action.spendIf === "failure" ? { spendIf: action.spendIf } : {}),
        ...(holder ? { spender: holder.uuid ?? undefined } : {}),
        ...(holder && asks ? { approve: async () => (await askOffers(holder, `${holder.name}: ${label} (${query.actor.name})`, [offerOption(f, "take")])).length > 0 } : {}),
        onChosen: async ctx => {
          if (await slot.onChosen?.(ctx) === false) return false;
          await spendEntryLimit(f, context);
          if (own) conditionData.scaling = scalingOf((ctx.selection?.scaling ?? usageLevel(own)) - own.baseLevel);
          if (others.length && !othersRan) {
            othersRan = true;
            await runOthers();
          }
        },
        // Countered: the action it took is wasted (Counterspell), so its limit for the turn is used as the action is
        onWasted: () => spendEntryLimit(f, context)
      });
    }
    // No bonus or modifier of its own, asked or a reaction: offered as it is, the roll left alone; its actions run when taken
    if ((offer === "ask" || offer === "reaction") && others.length && others.length === f.entry.do.length && !hasModifier(others)) {
      const label = (typeof f.entry.label === "string" ? f.entry.label : undefined) ?? entryActivityOf?.name ?? (f.document as { name?: string }).name ?? f.entry.id;
      candidates.push({
        id: `${key}#rule`, label, phases, ...(item?.img ? { img: item.img } : {}), effect: { kind: "custom" }, optional: !holder,
        cost: offerCost(entryActivityOf, false),
        ...(f.entry.when ? { when: f.entry.when } : {}),
        ...(holder ? { spender: holder.uuid ?? undefined, approve: async () => (await askOffers(holder, `${holder.name}: ${label} (${query.actor.name})`, [offerOption(f, "take")])).length > 0 } : {}),
        onChosen: async () => {
          await spendEntryLimit(f, context);
          if ((await runOthers()).length && offer === "reaction") await setReactionUsed(payer);
        },
        onWasted: () => spendEntryLimit(f, context)
      });
    }
  }
  return candidates;
}

/** Entries' roll bonuses as a rollBonuses contributor (after the service is defined) */
export function registerEntryRollBonuses() {
  register("rollBonuses", "midi-qol.entries", { kinds: OWN_ROLLS, for: entryCandidates }, { label: "midi-qol.Services.Member.rules" });
}
