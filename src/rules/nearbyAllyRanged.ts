import { debugEnabled, i18n, warn } from "../midi-qol.js";
import { checkNearby } from "../module/utils.js";
import { rollModifiersService, type RollModifierContributor } from "../module/services/rollModifiers/service.js";
import { attackContext } from "../module/services/rollModifiers/attackRules.js";
import { declareRule, ruleId, ruleValue } from "./registry.js";

/*
 * Optional rule nearbyAllyRanged: a ranged attack at a target (smaller than the set size, in squares) next to one of the
 * attacker's allies (shooting into melee): disadvantage.
 */

const nearbyAlly: RollModifierContributor = {
  for(query) {
    const context = attackContext(query);
    if (!context?.targetDocument) return [];
    const { workflow, actor, targetDocument } = context;
    if (!["rwak", "rsak"].includes(workflow.activity.actionType ?? "")) return [];
    if ((targetDocument.width ?? 1) * (targetDocument.height ?? 1) >= Number(ruleValue("nearbyAllyRanged"))) return [];
    // TODO include thrown weapons in check
    if (!checkNearby(-1, targetDocument, (canvas?.dimensions?.distance ?? 5))) return [];
    if (debugEnabled > 0) warn("nearbyAllyRanged | ranged attack with disadvantage because target is near a friend");
    foundry.utils.setProperty(actor, "flags.midi.evaluated.disadvantage.attack.nearbyAlly", { value: true, effects: ["Nearby Ally"] });
    return [{ effect: "disadvantage", key: "nearbyAlly", label: i18n("midi-qol.NearbyAllyRanged.Name") }];
  }
};

export function registerNearbyAllyRangedRule() {
  const rule = declareRule({ id: ruleId("nearbyAllyRanged"), setting: "nearbyAllyRanged", service: "rollModifiers", label: "midi-qol.NearbyAllyRanged.Name",
    settings: () => ({nearbyAllyRanged: new foundry.data.fields.NumberField({ label: "midi-qol.NearbyAllyRanged.Name", hint: "midi-qol.NearbyAllyRanged.Hint", initial: 0, min: 0, step: 0.1 })}) });
  rollModifiersService.register(rule.id, nearbyAlly, { label: rule.label, available: () => Number(ruleValue("nearbyAllyRanged") ?? 0) > 0 });
}
