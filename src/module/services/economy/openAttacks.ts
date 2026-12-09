import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import { budget, type BudgetKindId } from "./ledger.js";
import { grantAllows, grantedAttacks, isWeaponAttack } from "./cost.js";
import { multiattackState } from "../multiattack/service.js";

/*
 * Open attacks (MidiQOL.economy.openAttacks): the attacks a creature may make this turn without spending another
 * action, whatever opened them. Each is stored where it belongs (the Attack action's attacks left and granted attacks
 * on the ledger's windows, a Multiattack's run on its feature); this is the one place that says which are open, which
 * attacks each allows, and which one pays for an attack (attackCoveredBy), for the use checks, the turn model and
 * the hub.
 */

export interface OpenAttack {
  /** What opened it: the Attack action (Extra Attack), a granted set (Flurry of Blows, the Light property), a Multiattack */
  source: "attackAction" | "granted" | "multiattack";
  /** The window it is on */
  kind: BudgetKindId;
  /** Attacks left; null when the source doesn't count them (a Multiattack plan without a count) */
  count: number | null;
  /** Which attacks it allows: weapon, unarmed, light, an item identifier (attackAction and granted) */
  filter?: string;
  /** Activity uuids it allows next (multiattack) */
  activities?: string[];
  /** A further kind each attack spends (the Light property's bonus action) */
  spends?: BudgetKindId;
}

/**
 * The creature's open attacks, in the order they pay: a Multiattack's plan, granted attacks, then the Attack action's
 * @param actor the creature
 */
export function openAttacks(actor: Actor.Implementation): OpenAttack[] {
  const open: OpenAttack[] = [];
  const run = multiattackState(actor);
  if (run && !run.complete && run.allowed.length) open.push({ source: "multiattack", kind: "action", count: run.attacksLeft, activities: [...run.allowed] });
  for (const grant of grantedAttacks(actor))
    open.push({ source: "granted", kind: grant.kind, count: grant.count, filter: grant.filter, ...(grant.spends ? { spends: grant.spends } : {}) });
  const turn = budget(actor, "action");
  const left = Number(turn.counters.attacksLeft ?? 0);
  if (turn.window && left > 0) open.push({ source: "attackAction", kind: "action", count: left, filter: "weapon" });
  return open;
}

/** Whether an open attack allows this activity (and what it spends is still there) */
export function allows(open: OpenAttack, activity: Activity, actor: Actor.Implementation, workflow?: Workflow): boolean {
  if (open.activities) return open.activities.includes(activity.uuid ?? "");
  if (!isWeaponAttack(activity, workflow)) return false;
  const item = activity.item as Item.Implementation | undefined;
  if (open.filter !== "weapon" && !grantAllows(open.filter ?? "", item)) return false;
  return !open.spends || !budget(actor, open.spends).exhausted;
}

/**
 * The open attack that pays for this attack, if any (MidiQOL.economy.attackCoveredBy)
 * @param actor the attacker
 * @param activity the attack
 * @param workflow its use, when there is one
 */
export function attackCoveredBy(actor: Actor.Implementation, activity: Activity, workflow?: Workflow): OpenAttack | undefined {
  return openAttacks(actor).find(open => allows(open, activity, actor, workflow));
}
