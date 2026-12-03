import { intercept, onFact } from "../api/contracts.js";
import { MODULE_ID } from "../../midi-qol.js";
import { USE_ORDER } from "../steps/usePoints.js";
import { trace } from "../api/trace.js";
import { applyFailedDeathSaves } from "../patching.js";
import { actorOf } from "./factExpiry.js";
import { configSettings } from "../settings.js";
import type { DeathSavePoint } from "./creaturePoints.js";
import type { ConcentrationRolled, DeathSaveRolled, HpChanged } from "./worldFacts.js";

/*
 * What midi does about a creature outside a use, other than ending effects (lib/factExpiry.ts).
 * At a fact about it (lib/worldFacts.ts), once, on the client responsible for the creature (its player's, else the GM's):
 *   creature.hp.changed    at 0 hit points concentration ends (Remove concentration)
 *   concentration.rolled   a failed save ends concentration (Remove concentration; not the "item" check, whose use does it)
 *   deathSave.rolled       three failures: midi's dead status replaces unconscious
 * At a point (lib/creaturePoints.ts), on the client it happens on:
 *   deathSave.roll         flags.midi-qol.noDeathSaves (Stable, with the condition rules): no death save
 */

const concentrating = (actor: Actor.Implementation) => (actor as { concentration?: { effects?: Set<unknown> } }).concentration?.effects?.size ?? 0;
const endConcentration = (actor: Actor.Implementation) => (actor as unknown as { endConcentration(): Promise<unknown> }).endConcentration();

async function onHpChanged({ actorUuid, hp }: Readonly<HpChanged>) {
  if (hp.after > 0 || !configSettings.removeConcentration) return;
  const actor = actorOf(actorUuid);
  if (!actor || !concentrating(actor)) return;
  trace("concentration.end", "zeroHP");
  await endConcentration(actor);
}

async function onConcentrationRolled({ actorUuid, success }: Readonly<ConcentrationRolled>) {
  if (success || !configSettings.removeConcentration || configSettings.doConcentrationCheck === "item") return;
  const actor = actorOf(actorUuid);
  if (!actor || !concentrating(actor)) return;
  trace("concentration.end", "failedSave");
  await endConcentration(actor);
}

async function onDeathSaveRolled({ actorUuid, outcome }: Readonly<DeathSaveRolled>) {
  if (outcome !== "death") return;
  const actor = actorOf(actorUuid);
  if (!actor) return;
  trace("deathSave", "dead");
  await applyFailedDeathSaves(actor);
}

function noDeathSaves(context: DeathSavePoint) {
  const actor = context.actor;
  // Above 0 hit points dnd5e says the save is unnecessary
  // @ts-expect-error no dnd5e-types
  if (!actor.flags?.[MODULE_ID]?.noDeathSaves || actor.system.attributes?.hp?.value > 0) return;
  ui.notifications?.info(game.i18n?.format("midi-qol.NoDeathSaves", { name: actor.name ?? "" }) ?? "");
  context.cancel();
}

/** Where midi's own handlers sit on a creature's points: with the rules of a use's points; a handler of default priority runs after them */
export const RULE_PRIORITY = USE_ORDER.rules;

export function registerCreatureRules() {
  intercept<DeathSavePoint>("deathSave.roll", "midi-qol.noDeathSaves", noDeathSaves, { priority: RULE_PRIORITY });
  onFact<HpChanged>("creature.hp.changed", "midi-qol.concentration.zeroHP", onHpChanged, { on: "owner" });
  onFact<ConcentrationRolled>("concentration.rolled", "midi-qol.concentration.failedSave", onConcentrationRolled, { on: "owner" });
  onFact<DeathSaveRolled>("deathSave.rolled", "midi-qol.deathSave.dead", onDeathSaveRolled, { on: "owner" });
}
