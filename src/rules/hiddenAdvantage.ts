import { i18n } from "../midi-qol.js";
import { hiddenAdvantageOptions } from "../module/settings.js";
import { installedModules } from "../module/setupModules.js";
import { rollModifiersService, type RollModifier, type RollModifierContributor } from "../module/services/rollModifiers/service.js";
import { attackContext } from "../module/services/rollModifiers/attackRules.js";
import { declareRule, ruleId, ruleValue } from "./registry.js";

/*
 * The Hidden setting (optionalRules.hiddenAdvantage) says what a hide is: the perception service's (its provider's
 * hideForm and hiddenFrom, services/perception/service.ts). Its "perceptive" choice is this rule: the Perceptive module
 * decides who has spotted whom (a rollModifiers contributor on attacks: its check is async).
 */

const perceptive: RollModifierContributor = {
  async for(query) {
    const context = attackContext(query);
    const target = context?.targetDocument?.object;
    if (!context || !target) return [];
    const { workflow, actor } = context;
    const modifiers: RollModifier[] = [];
    const evaluated = (path: string, effect: string) => foundry.utils.setProperty(actor, `flags.midi.evaluated.${path}`, { value: true, effects: [effect] });
    //@ts-expect-error .api
    const perceptiveApi = game.modules.get("perceptive")?.api;
    const options = { LOS: false, Range: true, Effects: true, Hidden: false, canbeSpotted: true };
    const tokenSpotted = await perceptiveApi?.isSpottedby(workflow.token, target, options) ?? true;
    const targetSpotted = await perceptiveApi?.isSpottedby(target, workflow.token, options) ?? true;
    if (!tokenSpotted) {
      modifiers.push({ effect: "advantage", key: "Attacker hidden", label: i18n("midi-qol.HiddenAdvantage.Name") });
      evaluated("advantage.attack.hidden", "Hidden Attacker");
    }
    if (!targetSpotted) {
      modifiers.push({ effect: "disadvantage", key: "Hidden foe", label: i18n("midi-qol.HiddenAdvantage.Name") });
      evaluated("disadvantage.attack.hidden", "Hidden Defender");
    }
    return modifiers;
  }
};

export function registerHiddenAdvantageRule() {
  const rule = declareRule({ id: ruleId("hiddenAdvantage", "perceptive"), setting: "hiddenAdvantage", service: "rollModifiers", label: "midi-qol.HiddenAdvantage.Name",
    settings: () => ({
      hiddenAdvantage: new foundry.data.fields.StringField({ label: "midi-qol.HiddenAdvantage.Name", hint: "midi-qol.HiddenAdvantage.Hint", choices: hiddenAdvantageOptions, initial: "invisible" }),
      invisVision: new foundry.data.fields.BooleanField({ label: "midi-qol.InvisVision.Name", hint: "midi-qol.InvisVision.Hint", initial: false })
    }) });
  rollModifiersService.register(rule.id, perceptive, { label: rule.label,
    available: () => ruleValue("hiddenAdvantage") === "perceptive" && !!installedModules.get("perceptive") });
}
