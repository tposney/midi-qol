import { i18n, log } from "../midi-qol.js";
import { invisibilityDenied } from "../module/lib/entries/serviceEvents.js";
import { hasCondition } from "../module/utils.js";
import { invisAdvantageOptions } from "../module/settings.js";
import { rollModifiersService, type RollModifier, type RollModifierContributor } from "../module/services/rollModifiers/service.js";
import { attackContext } from "../module/services/rollModifiers/attackRules.js";
import { declareRule, ruleId, ruleOn, ruleValue } from "./registry.js";

/*
 * Optional rule invisAdvantage: an attacker or target that can't be seen (RAW 2024: "can you see it?"; RAW2014 also
 * the Invisible condition itself, and sensing for the unseen cases): advantage / disadvantage.
 */

const invisible: RollModifierContributor = {
  async for(query) {
    const context = attackContext(query);
    // The sight checks are of canvas tokens: no drawn target, no rule
    const target = context?.targetDocument?.object;
    if (!context || !target) return [];
    const { workflow, actor, targetDocument } = context;
    const modifiers: RollModifier[] = [];
    const evaluated = (path: string, effect: string) => foundry.utils.setProperty(actor, `flags.midi.evaluated.${path}`, { value: true, effects: [effect] });
    // An entry can deny a creature Invisible's benefit (Shining Smite): it is attacked, and attacks, as if seen
    const attackerSeen = invisibilityDenied(workflow, workflow.token?.actor);
    const targetSeen = invisibilityDenied(workflow, targetDocument.actor);
    const invisibleToken = workflow.token && !attackerSeen ? hasCondition(workflow.token.actor as Actor, "invisible") : false;
    const invisibleTarget = !targetSeen && hasCondition(targetDocument.actor as Actor, "invisible");
    const isRAW2014 = ruleValue("invisAdvantage") === "RAW2014";
    const tokenCanPerceive = targetSeen || (isRAW2014 ? workflow.tokenCanSense?.has(target) : workflow.tokenCanSee?.has(target));
    const targetCanPerceive = attackerSeen || (isRAW2014 ? workflow.targetsCanSense?.has(target) : workflow.targetsCanSee?.has(target));
    const invisAdvantage = isRAW2014 ? invisibleToken || !targetCanPerceive : !targetCanPerceive;
    if (invisAdvantage) {
      if (!targetCanPerceive) {
        modifiers.push({ effect: "advantage", key: "Attacker not detected", label: i18n("midi-qol.InvisAdvantage.Name") });
        evaluated("advantage.attack.invisible", "Attacker not detected");
      }
      if (invisibleToken && isRAW2014) {
        modifiers.push({ effect: "advantage", key: "Attacker invisible", label: i18n("midi-qol.InvisAdvantage.Name") });
        evaluated("advantage.attack.invisible", "Invisible Attacker");
      }
    }
    const invisDisadvantage = isRAW2014 ? invisibleTarget || !tokenCanPerceive : !tokenCanPerceive;
    if (invisDisadvantage) {
      log(`Disadvantage given to ${actor.name} due to invisible target`, invisibleTarget, tokenCanPerceive);
      if (invisibleTarget && isRAW2014) {
        modifiers.push({ effect: "disadvantage", key: "invisible foe", label: i18n("midi-qol.InvisAdvantage.Name") });
        evaluated("disadvantage.attack.invisible", "Invisible Defender");
      }
      if (!tokenCanPerceive) {
        modifiers.push({ effect: "disadvantage", key: "Defender not detected", label: i18n("midi-qol.InvisAdvantage.Name") });
        evaluated("disadvantage.attack.invisible", "Defender not detected");
      }
    }
    return modifiers;
  }
};

export const INVIS_RULE = ruleId("invisAdvantage");

export function registerInvisAdvantageRule() {
  const rule = declareRule({ id: INVIS_RULE, setting: "invisAdvantage", service: "rollModifiers", label: "midi-qol.InvisAdvantage.Name",
    settings: () => ({invisAdvantage: new foundry.data.fields.StringField({ label: "midi-qol.InvisAdvantage.Name", hint: "midi-qol.InvisAdvantage.Hint", choices: invisAdvantageOptions, initial: "none" })}) });
  rollModifiersService.register(rule.id, invisible, { label: rule.label, available: () => ruleOn("invisAdvantage") });
}
