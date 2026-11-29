import { Registry } from "../../api/registry.js";
import type { Workflow } from "../../Workflow.js";
import type { Activity } from "../../../globals.js";
import { tagValue } from "../../lib/tags.js";
import { actionFlag, budget, spend, type BudgetKindId, budgetKinds } from "./ledger.js";

/*
 * What a use costs and its charge (M4 stage 3; plan ~/Documents/midi-next-M4-plan-2026-11-20.md).
 * - `cost(activity, workflow)` (MidiQOL.economy.cost): the action, bonus action and reaction a use spends. Midi's base
 *   is today's: a reaction or bonus action as the use checks decided it (an opportunity attack is a reaction), the
 *   action only in combat on the actor's own turn. Cost contributors (MidiQOL.economy.costContributors.register) change it in
 *   priority order: Cunning Action making Dash a bonus action, Quickened Spell.
 * - `chargeUse(workflow)`: spends it on the ledger when the use is under way. A weapon attack's Attack action carries
 *   the attacks it allows (`flags.midi-qol.actions.attacksMax`, Extra Attack 2): the first spends the action and leaves
 *   attacksMax - 1 on the turn window, the next ones spend those. A spell cast with a slot sets the turn window's
 *   `leveledSpell` (the one-slot-per-turn rule, stage 4). A kind already used up is not charged again (as before).
 * Refunds: undo restores the actor as it was before the use (its snapshot is taken before the charge), window included.
 */

/** What a use costs: midi's three kinds, and any registered kind a cost contributor charges */
export interface UseCost { action: number, bonus: number, reaction: number, [kind: string]: number }

export interface CostQuery {
  activity: Activity;
  actor: Actor.Implementation;
  workflow?: Workflow;
  /** The cost so far (midi's base, then earlier contributors) */
  cost: UseCost;
}

/** Returns the cost to use instead, or undefined to leave it */
export type CostContributor = (query: CostQuery) => UseCost | undefined;

const contributors = new Registry<CostContributor>();

export function registerCostContributor(id: string, contributor: CostContributor, options: { priority?: number } = {}): () => void {
  contributors.set(id, contributor, { priority: options.priority });
  return () => { contributors.delete(id); };
}

/** midi's base cost: the rules midi charged by before the ledger */
function baseCost(activity: Activity, workflow: Workflow | undefined): UseCost {
  const activation = workflow?.activity?.effectiveActivationType ?? activity.activation?.type;
  if (!workflow) return { action: activation === "action" ? 1 : 0, bonus: activation === "bonus" ? 1 : 0, reaction: activation === "reaction" ? 1 : 0 };
  const options = workflow.workflowOptions ?? {};
  // An over-time tick (a repeated save, damage each turn) is not the bearer's use: it costs nothing
  if (options.isOverTime) return { action: 0, bonus: 0, reaction: 0 };
  return {
    reaction: workflow.itemUsesReaction || options.castUsesReaction ? 1 : 0,
    bonus: workflow.itemUsesBonusAction || options.castUsesBonusAction ? 1 : 0,
    action: workflow.inCombat && workflow.isTurn && !workflow.AoO && activity.activation?.type === "action" ? 1 : 0
  };
}

/** What `activity` costs `actor` (MidiQOL.economy.cost) */
export function cost(activity: Activity, workflow?: Workflow): UseCost {
  const actor = workflow?.actor ?? activity.actor;
  let current = baseCost(activity, workflow);
  if (!actor) return current;
  for (const entry of contributors.entries()) {
    try {
      const changed = entry.value({ activity, actor, workflow, cost: { ...current } });
      // A registered kind a contributor charges stays in the cost
      if (changed) current = { ...changed, action: changed.action ?? 0, bonus: changed.bonus ?? 0, reaction: changed.reaction ?? 0 };
    } catch (err) {
      console.warn(`midi-qol | economy cost contributor ${entry.id} failed`, err);
    }
  }
  return current;
}

/** Features that set the Attack action's attacks, by identifier (the most of those the actor has) */
export const ATTACK_FEATURES: Record<string, number> = { "extra-attack": 2, "two-extra-attacks": 3, "three-extra-attacks": 4 };

/** The Attack action's attacks: flags.midi-qol.actions.attacksMax, else what the actor's features give (Extra Attack), else 1 */
export function attacksMax(actor: Actor.Implementation): number {
  const value = Number(actionFlag(actor, "attacksMax"));
  if (Number.isFinite(value) && value >= 1) return Math.floor(value);
  const identified = (actor as unknown as { identifiedItems?: Map<string, Set<unknown>> }).identifiedItems;
  let most = 1;
  for (const [identifier, items] of identified ?? []) {
    if (!items.size) continue;
    // The 2014 features are named for their class (extra-attack-fighter); the fighter's one feature grows with its level
    const attacks = ATTACK_FEATURES[identifier] ?? (identifier.startsWith("extra-attack-") ? 2 : 0);
    const levels = identifier === "extra-attack-fighter" ? Number((actor as unknown as { classes?: Record<string, { system?: { levels?: number } }> }).classes?.fighter?.system?.levels ?? 0) : 0;
    most = Math.max(most, attacks, levels >= 20 ? 4 : levels >= 11 ? 3 : 0);
  }
  return most;
}

/** Whether the use is a weapon attack (the kind the Attack action's attacks count) */
export function isWeaponAttack(activity: Activity | undefined, workflow?: Workflow): boolean {
  const kind = workflow ? tagValue(workflow, "use.attack") : undefined;
  return ["mwak", "rwak"].includes(String(kind ?? (activity as { actionType?: string } | undefined)?.actionType ?? ""));
}

/** Whether an attack with `item` needs no new action: one of the Attack action's is left, or a granted attack allows it */
export function attackAvailable(actor: Actor.Implementation, item: Item.Implementation | undefined): boolean {
  const turn = budget(actor, "action");
  if (turn.window && Number(turn.counters.attacksLeft ?? 0) > 0) return true;
  return grantedAttacks(actor).some(g => grantAllows(g.filter, item) && (!g.spends || !budget(actor, g.spends).exhausted));
}

/** The weapon attacks made this turn (the turn window's `attacks` counter) */
export function attacksMade(actor: Actor.Implementation): number {
  return Number(budget(actor, "action").counters.attacks ?? 0);
}

/*
 * Granted attacks (M8; user 2026-11-23: Flurry of Blows, Two-Weapon Fighting, Nick, a monster's bonus attack, as data):
 * a use or entry grants attacks on a kind's turn window: `count` of them, usable by attacks its `filter` allows
 * (unarmed: Unarmed Strikes; light: Light weapons; weapon: any weapon; else an item identifier), each spending `spends`
 * (none: already paid, as Flurry's bonus action; "bonus": Two-Weapon Fighting's off-hand attack). Stored as the window's
 * counter `granted.<filter>.<spends|free>`. An attack use takes a granted attack its filter allows (and whose spend is
 * affordable) before charging the action, so Flurry's Unarmed Strikes leave the action alone.
 */
export interface AttackGrant { kind: BudgetKindId, count: number, filter: string, spends?: BudgetKindId }
const GRANTED = "granted.";
const OTHER_LIGHT = "lightnot-";

export async function grantAttacks(actor: Actor.Implementation, grant: AttackGrant): Promise<void> {
  if (!(grant.count > 0)) return;
  const key = `${GRANTED}${grant.filter}.${grant.spends ?? "free"}`;
  const now = Number(budget(actor, grant.kind).counters[key] ?? 0);
  await spend(actor, grant.kind, { count: 0, counters: { [key]: now + Math.floor(grant.count) } });
}

/** The granted attacks open on the actor's windows */
export function grantedAttacks(actor: Actor.Implementation): (AttackGrant & { key: string })[] {
  const out: (AttackGrant & { key: string })[] = [];
  for (const { id: kind } of budgetKinds()) {
    for (const [key, value] of Object.entries(budget(actor, kind).counters)) {
      if (!key.startsWith(GRANTED) || !(Number(value) > 0)) continue;
      const [filter, spends] = key.slice(GRANTED.length).split(".");
      out.push({ kind, key, count: Number(value), filter, ...(spends && spends !== "free" ? { spends: spends as BudgetKindId } : {}) });
    }
  }
  return out;
}

/** Whether a grant's filter allows an attack with this item */
export function grantAllows(filter: string, item: Item.Implementation | undefined | null): boolean {
  if (!item) return false;
  const system = item.system as { identifier?: string, properties?: Set<string>, type?: { value?: string } };
  switch (filter) {
    case "weapon": return (item.type as string) === "weapon";
    case "unarmed": return system.identifier === "unarmed-strike";
    case "light": return (item.type as string) === "weapon" && !!system.properties?.has("lgt");
    default:
      // The Light property's extra attack: a different Light weapon
      if (filter.startsWith(OTHER_LIGHT)) return grantAllows("light", item) && item.id !== filter.slice(OTHER_LIGHT.length);
      return system.identifier === filter;
  }
}

/** The weapon's Nick mastery, when the actor has mastered it (dnd5e's masteryOptions) */
const hasNick = (item: Item.Implementation | undefined) =>
  !!(item?.system as { masteryOptions?: { value: string }[] | null } | undefined)?.masteryOptions?.some(o => o.value === "nick");

/**
 * An attack use takes a granted attack its filter allows (its spend affordable): true when it did. The Light property's
 * extra attack made with a Nick weapon is part of the Attack action: it spends nothing (and needs no bonus action left)
 */
async function useGrantedAttack(actor: Actor.Implementation, item: Item.Implementation | undefined): Promise<boolean> {
  const free = (g: AttackGrant) => g.filter.startsWith(OTHER_LIGHT) && hasNick(item);
  const grant = grantedAttacks(actor).find(g => grantAllows(g.filter, item) && (!g.spends || free(g) || !budget(actor, g.spends).exhausted));
  if (!grant) return false;
  await spend(actor, grant.kind, { count: 0, counters: { [grant.key]: grant.count - 1 } });
  if (grant.spends && !free(grant)) await spend(actor, grant.spends);
  return true;
}

/** The Light property's extra attacks: flags.midi-qol.actions.offhandAttacks, 1 by default (2024); a feature changes it, 0: none */
function offhandAttacks(actor: Actor.Implementation): number {
  const value = actionFlag(actor, "offhandAttacks");
  if (value === undefined || value === null || value === "") return 1;
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 1;
}

/**
 * The Light property (2024, every creature): an Attack action attack with a Light weapon allows, once a turn, an extra
 * attack with a different Light weapon as a bonus action (a Nick weapon: as part of the Attack action). Granted here, so
 * the player just makes it
 */
async function grantLightExtraAttack(actor: Actor.Implementation, item: Item.Implementation | undefined) {
  if (!grantAllows("light", item) || !item?.id) return;
  if (budget(actor, "action").counters.offhandGranted) return;
  const count = offhandAttacks(actor);
  if (!count) return;
  await spend(actor, "action", { count: 0, counters: { offhandGranted: true } });
  await grantAttacks(actor, { kind: "bonus", count, filter: `${OTHER_LIGHT}${item.id}`, spends: "bonus" });
}

/** Charge the use's cost on the ledger; returns what was charged */
export async function chargeUse(workflow: Workflow): Promise<UseCost> {
  const actor = workflow.actor;
  const charged: UseCost = { action: 0, bonus: 0, reaction: 0 };
  if (!actor || !workflow.activity) return charged;
  const due = cost(workflow.activity, workflow);
  // The reaction, the bonus action and any registered kind the use costs; the action after (granted attacks first)
  for (const kind of ["reaction", "bonus", ...budgetKinds().filter(k => !k.core).map(k => k.id)]) {
    if (!due[kind] || budget(actor, kind).exhausted) continue;
    await spend(actor, kind, { count: due[kind] });
    charged[kind] = due[kind];
  }
  const weaponAttack = ["mwak", "rwak"].includes(String(tagValue(workflow, "use.attack") ?? ""));
  // Every weapon attack of the turn is counted, whatever pays for it (the window's `attacks`)
  const countAttack = async () => {
    const turn = budget(actor, "action");
    if (weaponAttack && turn.window) await spend(actor, "action", { count: 0, counters: { attacks: Number(turn.counters.attacks ?? 0) + 1 } });
  };
  const leveledSpell = workflow.inCombat && workflow.isTurn && Number(tagValue(workflow, "use.spellSlot") ?? 0) > 0;
  // A granted attack (Flurry of Blows, Two-Weapon Fighting) is used before the action
  if (due.action && weaponAttack && await useGrantedAttack(actor, workflow.item as Item.Implementation | undefined)) {
    if (leveledSpell) await spend(actor, "action", { count: 0, counters: { leveledSpell: true } });
    await countAttack();
    return charged;
  }
  if (due.action) {
    const turn = budget(actor, "action");
    const attacksLeft = Number(turn.counters.attacksLeft ?? 0);
    if (weaponAttack && turn.window && attacksLeft > 0) {
      await spend(actor, "action", { count: 0, counters: { attacksLeft: attacksLeft - 1, ...(leveledSpell ? { leveledSpell: true } : {}) } });
      await grantLightExtraAttack(actor, workflow.item as Item.Implementation | undefined);
    } else if (!turn.exhausted) {
      await spend(actor, "action", { counters: { ...(weaponAttack ? { attacksLeft: attacksMax(actor) - 1 } : {}), ...(leveledSpell ? { leveledSpell: true } : {}) } });
      charged.action = 1;
      if (weaponAttack) await grantLightExtraAttack(actor, workflow.item as Item.Implementation | undefined);
    }
  } else if (leveledSpell) await spend(actor, "action", { count: 0, counters: { leveledSpell: true } });
  await countAttack();
  return charged;
}

/**
 * One attack of the Attack action, outside a use (2024 Grapple and Shove replace one attack): an attack left on the
 * turn window if there is one, else the action, leaving the rest of its attacks (Extra Attack)
 */
export async function spendAttack(actor: Actor.Implementation): Promise<void> {
  const turn = budget(actor, "action");
  const attacksLeft = Number(turn.counters.attacksLeft ?? 0);
  if (turn.window && attacksLeft > 0) await spend(actor, "action", { count: 0, counters: { attacksLeft: attacksLeft - 1 } });
  else if (!turn.exhausted) await spend(actor, "action", { counters: { attacksLeft: attacksMax(actor) - 1 } });
}

/** Whether the actor has an attack left this turn (one left on the turn window, or its action) */
export function canAttack(actor: Actor.Implementation): boolean {
  const turn = budget(actor, "action");
  return (!!turn.window && Number(turn.counters.attacksLeft ?? 0) > 0) || !turn.exhausted;
}

export const costContributorsApi = { register: registerCostContributor, entries: () => contributors.entries().map(entry => entry.id) };
