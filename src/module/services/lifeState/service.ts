import { defineService, reportServiceProblem } from "../../api/services.js";

/*
 * lifeState (single): whether a creature is down (out of hit points, or by a variant rule such as vitality) and what
 * marks it then. midi asks it when an actor's HP changes (its wounded and dead markers), when it checks whether a creature can
 * act (checkIncapacitated, auto-targeting) and when it removes down creatures from the user's targets. midi applies
 * the marker itself (the status, the combatant's defeated mark, in the actor's queue); a provider only decides.
 * midi's default (provider.ts) follows its settings: 0 HP, or the Vitality rule, and the Dead / Unconscious /
 * mark defeated settings. A module that marks down creatures itself answers no marker:
 *   MidiQOL.services.register("lifeState", "my-module", { isDown: actor => actor.system.attributes.hp.value <= -10, downMarker: () => undefined }, { priority: 10 });
 */

export type LifeStatus = CONFIG.StatusEffect | ActiveEffect.Implementation;

export interface LifeStateProvider {
  /** Whether the creature is down */
  isDown(actor: Actor.Implementation): boolean;
  /**
   * The status that marks the creature while it is down (added when down, removed when not), and whether its
   * combatants are marked defeated too; undefined: midi adds no marker
   */
  downMarker(actor: Actor.Implementation): { status: LifeStatus, defeated: boolean } | undefined;
}

declare module "../../api/services.js" {
  interface MidiServices { lifeState: LifeStateProvider }
}

export let lifeStateService: ReturnType<typeof defineService<LifeStateProvider>>;

export function defineLifeStateService() {
  lifeStateService = defineService<LifeStateProvider>("lifeState", {
    kind: "single",
    label: "midi-qol.Services.Name.lifeState", description: "midi-qol.Services.About.lifeState"
  });
}

/** The active provider's answer: whether the creature is down (false when no provider answers) */
export function lifeIsDown(actor: Actor.Implementation): boolean {
  const provider = lifeStateService?.get();
  if (!provider) return false;
  try { return !!provider.isDown(actor); }
  catch (err) { reportServiceProblem("lifeState", "provider", "isDown failed", err); return false; }
}

/** The active provider's marker for a down creature, if it has one */
export function lifeDownMarker(actor: Actor.Implementation): { status: LifeStatus, defeated: boolean } | undefined {
  const provider = lifeStateService?.get();
  if (!provider) return undefined;
  try { return provider.downMarker(actor) ?? undefined; }
  catch (err) { reportServiceProblem("lifeState", "provider", "downMarker failed", err); return undefined; }
}
