import { Registry } from "../../api/registry.js";
import type { Workflow } from "../../Workflow.js";
import type { Activity } from "../../../globals.js";
import { tagValue } from "../../lib/tags.js";
import { itemIdentifier } from "../../lib/effectSource.js";
import { actionFlag, budget, spend, type BudgetKindId, budgetKinds } from "./ledger.js";

/*
 * What a use costs and its charge.
 * - `cost(activity, workflow)`: the action, bonus action and reaction a use spends. The base is a reaction or bonus
 *   action as the use checks decided it (an opportunity attack is a reaction), the action only in combat on the actor's
 *   own turn. Cost contributors change it in priority order (Cunning Action, Quickened Spell).
 * - `chargeUse(workflow)`: spends it on the ledger. The first weapon attack spends the action and leaves
 *   attacksMax - 1 on the turn window for the next ones. A spell cast with a slot sets the turn window's `leveledSpell`
 *   (one slot per turn). A kind already used up is not charged again.
 * Undo restores the actor's pre-use snapshot (taken before the charge), window included.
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

/** midi's base cost, before contributors */
function baseCost(activity: Activity, workflow: Workflow | undefined): UseCost {
  const activation = workflow?.activity?.effectiveActivationType ?? activity.activation?.type;
  if (!workflow) return { action: activation === "action" ? 1 : 0, bonus: activation === "bonus" ? 1 : 0, reaction: activation === "reaction" ? 1 : 0 };
  const options = workflow.workflowOptions ?? {};
  // An over-time tick (a repeated save, damage each turn) is not the bearer's use: it costs nothing
  if (options.isOverTime) return { action: 0, bonus: 0, reaction: 0 };
  // What the use was started to spend (lib/useConsume.ts): a part it doesn't spend costs nothing
  const consume = workflow.consume ?? {};
  return {
    reaction: consume.reaction !== false && (workflow.itemUsesReaction || options.castUsesReaction) ? 1 : 0,
    bonus: consume.bonusAction !== false && (workflow.itemUsesBonusAction || options.castUsesBonusAction) ? 1 : 0,
    action: consume.action !== false && workflow.inCombat && workflow.isTurn && !workflow.AoO && !workflow.itemUsesReaction && activity.activation?.type === "action" ? 1 : 0
  };
}

/**
 * What `activity` costs `actor` (MidiQOL.economy.cost)
 * @param activity the activity used
 * @param workflow the use's workflow, when there is one: its actor is the one charged
 */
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

/**
 * The Attack action's attacks: flags.midi-qol.actions.attacksMax (a number from 1; features' effects upgrade it, limits
 * downgrade it; 0: none), else what the actor's features give by identifier (items without the effect), else 1
 */
export function attacksMax(actor: Actor.Implementation): number {
  const flag = actionFlag(actor, "attacksMax");
  const value = flag === undefined || flag === null || flag === "" ? NaN : Number(flag);
  if (Number.isFinite(value)) return Math.max(0, Math.floor(value));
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

/** The weapon attacks made this turn (the turn window's `attacks` counter) */
export function attacksMade(actor: Actor.Implementation): number {
  return Number(budget(actor, "action").counters.attacks ?? 0);
}

/*
 * Granted attacks (Flurry of Blows, Two-Weapon Fighting, Nick): `count` attacks on a kind's window, usable by attacks
 * `filter` allows (unarmed, light, weapon, or an item identifier), each spending `spends` (none: already paid). Kept
 * as the window's grants (the ledger's WindowGrant). An attack takes an allowed, affordable grant before charging
 * the action.
 */
export interface AttackGrant { kind: BudgetKindId, count: number, filter: string, spends?: BudgetKindId }
const OTHER_LIGHT = "lightnot-";
const sameGrant = (a: { filter: string, spends?: BudgetKindId }, b: { filter: string, spends?: BudgetKindId }) => a.filter === b.filter && (a.spends ?? "") === (b.spends ?? "");

export async function grantAttacks(actor: Actor.Implementation, grant: AttackGrant): Promise<void> {
  if (!(grant.count > 0)) return;
  const grants = budget(actor, grant.kind).grants;
  const held = grants.find(g => sameGrant(g, grant));
  if (held) held.count += Math.floor(grant.count);
  else grants.push({ filter: grant.filter, count: Math.floor(grant.count), ...(grant.spends ? { spends: grant.spends } : {}) });
  await spend(actor, grant.kind, { count: 0, grants });
}

/**
 * The granted attacks open on the actor's windows
 * @param actor the actor whose windows are read
 */
export function grantedAttacks(actor: Actor.Implementation): AttackGrant[] {
  return budgetKinds().flatMap(({ id: kind }) => budget(actor, kind).grants.filter(g => g.count > 0)
    .map(g => ({ kind, count: g.count, filter: g.filter, ...(g.spends ? { spends: g.spends } : {}) })));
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
      return itemIdentifier(item) === filter;
  }
}

/** The weapon's Nick mastery, when the actor has mastered it (dnd5e's masteryOptions) */
const hasNick = (item: Item.Implementation | undefined) =>
  !!(item?.system as { masteryOptions?: { value: string }[] | null } | undefined)?.masteryOptions?.some(o => o.value === "nick");

/**
 * Takes an allowed, affordable granted attack; true when it did. The Light extra attack with a Nick weapon is part of
 * the Attack action and spends nothing.
 */
async function useGrantedAttack(actor: Actor.Implementation, item: Item.Implementation | undefined): Promise<boolean> {
  const free = (g: AttackGrant) => g.filter.startsWith(OTHER_LIGHT) && hasNick(item);
  const grant = grantedAttacks(actor).find(g => grantAllows(g.filter, item) && (!g.spends || free(g) || !budget(actor, g.spends).exhausted));
  if (!grant) return false;
  const grants = budget(actor, grant.kind).grants.map(g => sameGrant(g, grant) ? { ...g, count: g.count - 1 } : g).filter(g => g.count > 0);
  await spend(actor, grant.kind, { count: 0, grants });
  if (grant.spends && !free(grant)) await spend(actor, grant.spends);
  return true;
}

/** The Light property's extra attacks: flags.midi-qol.actions.offhandAttacks, default 1 */
function offhandAttacks(actor: Actor.Implementation): number {
  const value = actionFlag(actor, "offhandAttacks");
  if (value === undefined || value === null || value === "") return 1;
  const n = Number(value);
  return Number.isFinite(n) ? Math.max(0, Math.floor(n)) : 1;
}

/**
 * The Light property: an Attack action attack with a Light weapon grants, once a turn, a bonus action attack with a
 * different Light weapon.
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
    if (weaponAttack && turn.open) await spend(actor, "action", { count: 0, counters: { attacks: Number(turn.counters.attacks ?? 0) + 1 } });
  };
  const leveledSpell = workflow.inCombat && workflow.isTurn && Number(tagValue(workflow, "use.spellSlot") ?? 0) > 0;
  if (due.action && weaponAttack && await useGrantedAttack(actor, workflow.item as Item.Implementation | undefined)) {
    if (leveledSpell) await spend(actor, "action", { count: 0, counters: { leveledSpell: true } });
    await countAttack();
    return charged;
  }
  if (due.action) {
    const turn = budget(actor, "action");
    const attacksLeft = Number(turn.counters.attacksLeft ?? 0);
    if (weaponAttack && turn.open && attacksLeft > 0) {
      await spend(actor, "action", { count: 0, counters: { attacksLeft: attacksLeft - 1, ...(leveledSpell ? { leveledSpell: true } : {}) } });
      await grantLightExtraAttack(actor, workflow.item as Item.Implementation | undefined);
    } else if (!turn.exhausted) {
      await spend(actor, "action", { counters: { ...(weaponAttack ? { attacksLeft: Math.max(0, attacksMax(actor) - 1) } : {}), ...(leveledSpell ? { leveledSpell: true } : {}) } });
      charged.action = 1;
      if (weaponAttack) await grantLightExtraAttack(actor, workflow.item as Item.Implementation | undefined);
    }
  } else if (leveledSpell) await spend(actor, "action", { count: 0, counters: { leveledSpell: true } });
  await countAttack();
  return charged;
}

/** Spends one Attack action attack outside a use (Grapple, Shove): one left on the turn window, else the action */
export async function spendAttack(actor: Actor.Implementation): Promise<void> {
  const turn = budget(actor, "action");
  const attacksLeft = Number(turn.counters.attacksLeft ?? 0);
  if (turn.open && attacksLeft > 0) await spend(actor, "action", { count: 0, counters: { attacksLeft: attacksLeft - 1 } });
  else if (!turn.exhausted) await spend(actor, "action", { counters: { attacksLeft: Math.max(0, attacksMax(actor) - 1) } });
}

/** Whether the actor has an attack left this turn (one left on the turn window, or its action) */
export function canAttack(actor: Actor.Implementation): boolean {
  const turn = budget(actor, "action");
  return (turn.open && Number(turn.counters.attacksLeft ?? 0) > 0) || (!turn.exhausted && attacksMax(actor) > 0);
}

export const costContributorsApi = { register: registerCostContributor, entries: () => contributors.entries().map(entry => entry.id) };
