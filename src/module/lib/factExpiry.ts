import { onFact } from "../api/contracts.js";
import { trace } from "../api/trace.js";
import { timedAwaitExecuteAsGM } from "../GMAction.js";
import { incapacitatedExpiry } from "../patching.js";
import { expireEffects, getAppliedEffects } from "../utils.js";
import type { DamageApplied, HpChanged } from "./worldFacts.js";

/*
 * The special durations that end on what happens to a creature, as handlers of the world's facts (lib/worldFacts.ts),
 * each run once, by the client responsible for the creature (its player's, else the GM's):
 *   zeroHP, aboveZeroHP              creature.hp.changed
 *   isIncapacitated                  creature.hp.changed (0 hit points; a condition gained is Hooks.ts)
 *   isDamaged, isDamaged.<type>      creature.damaged
 *   isHealed                         creature.healed
 *   unequipped                       an owned item stops being equipped or leaves its owner (not a fact: the item's
 *                                    update or deletion, on the active GM)
 * The durations a use ends at its own steps (1Attack, 1Hit, isAttacked...) stay with the use.
 */

const specialDurations = (effect: ActiveEffect.Implementation) => (effect.flags?.dae?.specialDuration ?? []) as string[];
export const actorOf = (uuid: string) => {
  const actor = fromUuidSync(uuid, { strict: false });
  return actor instanceof Actor ? actor : undefined;
};

/** Hit points set however (damage, healing, a sheet edit): the effects ending at 0 hit points (zeroHP), or above it (aboveZeroHP: Stable) */
async function onHpChanged({ actorUuid, hp }: Readonly<HpChanged>) {
  const actor = actorOf(actorUuid);
  if (!actor) return;
  // Hit points or temporary hit points: 0 hit points incapacitates
  await incapacitatedExpiry(actor);
  if (hp.after === hp.before) return;
  const kind = hp.after === 0 ? "zeroHP" : hp.after > 0 ? "aboveZeroHP" : undefined;
  if (!kind) return;
  trace("expire.hp", kind);
  const ending = actor.appliedEffects.filter(effect => specialDurations(effect).includes(kind));
  if (ending.length) await expireEffects(actor, ending, { "expiry-reason": `midi-qol:${kind}` });
}

/**
 * Damage or healing applied (midi's, dnd5e's buttons, a macro's applyDamage), after it is applied; damage at 0 hit
 * points counts. `isDamaged.<type>` ends on damage (or healing) of that type. Hit points set directly end nothing here.
 */
async function onDamageApplied(kind: "isDamaged" | "isHealed", { actorUuid, types, direct }: Readonly<DamageApplied>) {
  if (direct) return;
  const actor = actorOf(actorUuid);
  if (!actor?.uuid) return;
  trace("expire.damage", kind);
  const ends = new Set([kind, ...Object.keys(types).map(type => `isDamaged.${type}`)]);
  const effects = getAppliedEffects(actor, { includeEnchantments: true })
    .filter(effect => specialDurations(effect).some(duration => ends.has(duration))).map(effect => effect.uuid);
  if (effects.length) await timedAwaitExecuteAsGM("removeEffectUuids", { actorUuid: actor.uuid, effects, options: { "expiry-reason": `midi-qol:${kind}` } });
}

/**
 * An owned item stops being equipped, or leaves its owner: the effects lasting while it is held end (unequipped), those
 * on it (an enchantment: Shillelagh) and those it applied to its owner
 */
async function onLetGo(item: Item.Implementation, removed: boolean) {
  if (!game.user?.isActiveGM || !(item.parent instanceof Actor)) return;
  const actor = item.parent as Actor.Implementation;
  const fromItem = (effect: ActiveEffect.Implementation) => typeof effect.origin === "string" && !!item.uuid && (effect.origin === item.uuid || effect.origin.startsWith(`${item.uuid}.`));
  // Enchantments applied to it (not its own effects: a spell's enchantments to give); a removed item's went with it
  const applied = removed ? [] : item.effects.filter(effect => !!(effect as { isAppliedEnchantment?: boolean }).isAppliedEnchantment);
  const ending = [...applied, ...actor.effects.filter(fromItem)].filter(effect => specialDurations(effect).includes("unequipped"));
  if (!ending.length) return;
  trace("expire.item", "unequipped");
  await expireEffects(actor, ending, { "expiry-reason": "midi-qol:unequipped" });
}

export function registerFactExpiry() {
  Hooks.on("updateItem", (item, changes) => {
    if ((changes as { system?: { equipped?: boolean } }).system?.equipped === false) void onLetGo(item as Item.Implementation, false);
  });
  Hooks.on("deleteItem", item => void onLetGo(item as Item.Implementation, true));
  onFact<HpChanged>("creature.hp.changed", "midi-qol.expiry.hp", onHpChanged, { on: "owner" });
  onFact<DamageApplied>("creature.damaged", "midi-qol.expiry.damaged", payload => onDamageApplied("isDamaged", payload), { on: "owner" });
  onFact<DamageApplied>("creature.healed", "midi-qol.expiry.healed", payload => onDamageApplied("isHealed", payload), { on: "owner" });
}
