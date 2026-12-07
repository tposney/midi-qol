import { calculatedDamage, takenByType } from "../damage/application.js";
import { onTurnEvent } from "./turnEvents.js";

/*
 * Damage a creature in combat has taken since its last turn started, by type and in total (`takenSinceTurn.fire`,
 * `takenSinceTurn.total` in rule conditions): "if it took fire damage since its last turn, its regeneration doesn't
 * work". Written with the damage's own actor update (dnd5e.preApplyDamage), so recording costs no write; cleared after
 * the creature's turn-start rules have read it, and when its combat ends.
 */

const MODULE_ID = "midi-qol";
const FLAG = "takenSinceTurn";

export type TakenSinceTurn = Record<string, number>;

export function takenSinceTurn(actor: Actor.Implementation | null | undefined): TakenSinceTurn {
  return (actor?.getFlag(MODULE_ID, FLAG) as TakenSinceTurn | undefined) ?? {};
}

/** From midi's dnd5e.preApplyDamage handler: the application's damage by type added to dnd5e's updates */
export function addTakenSinceTurn(actor: Actor.Implementation, updates: Record<string, unknown>, options: object) {
  if (!actor.inCombat) return;
  const now = takenByType([...calculatedDamage(options)].map(([type, value]) => ({ type, value })));
  if (!now.total) return;
  const taken = { ...takenSinceTurn(actor) };
  for (const [type, value] of Object.entries(now)) taken[type] = (taken[type] ?? 0) + value;
  updates[`flags.${MODULE_ID}.${FLAG}`] = taken;
}

export async function clearTakenSinceTurn(actor: Actor.Implementation | null | undefined) {
  if (actor?.getFlag(MODULE_ID, FLAG) !== undefined) await actor.unsetFlag(MODULE_ID, FLAG);
}

export function registerTakenSinceTurn() {
  // Last: after every turn-start handler that runs rules (the bearer's, its uses' effects')
  onTurnEvent("turnStart", "midi-qol.takenSinceTurn", ({ actor, skipped }) => skipped ? undefined : clearTakenSinceTurn(actor), { priority: -100 });
  onTurnEvent("exitCombat", "midi-qol.takenSinceTurn", ({ actor }) => clearTakenSinceTurn(actor));
  onTurnEvent("combatEnd", "midi-qol.takenSinceTurn", async ({ combat }) => {
    for (const combatant of combat.combatants) await clearTakenSinceTurn(combatant.actor);
  });
}
