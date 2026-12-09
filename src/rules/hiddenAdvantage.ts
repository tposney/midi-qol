import { i18n } from "../midi-qol.js";
import { configSettings, hiddenAdvantageOptions } from "../module/settings.js";
import { installedModules } from "../module/setupModules.js";
import { HIDING, hiddenDC, passivePerception, DEFAULT_DC } from "../module/lib/hiding.js";
import { rollModifiersService, type RollModifier, type RollModifierContributor } from "../module/services/rollModifiers/service.js";
import { attackContext } from "../module/services/rollModifiers/attackRules.js";
import { declareRule, ruleId, ruleValue } from "./registry.js";

/*
 * Optional rule hiddenAdvantage. On the map a hiding creature is hidden from each enemy that hasn't found it whatever the
 * rule (midi's perception provider's hiddenFrom), except "perceptive", where the Perceptive module decides (a
 * rollModifiers contributor on attacks: its check is async). For midi's unseen attacker and target rules it counts only
 * with "perObserver" or "perObserverPassive"; "perObserverPassive" also lets a passive Perception at least the DC find it.
 */

const PER_OBSERVER = ["perObserver", "perObserverPassive"];

/**
 * Per observer: a hiding target is hidden from an enemy viewer that can see, unless (passive) it beats the hide DC
 * @param forRules midi's rules asking (canSee): Hiding counts only with a per observer choice; the map always
 */
export function perObserverHidden(target: TokenDocument.Implementation, viewer: TokenDocument.Implementation, forRules = false): boolean {
  const mode = ruleValue("hiddenAdvantage");
  if (mode === "perceptive") return false;
  if (forRules && !PER_OBSERVER.includes(mode as string)) return false;
  if (target === viewer || !target.actor?.statuses.has(HIDING)) return false;
  if (target.disposition === viewer.disposition) return false;
  if (!viewer.sight.enabled && !configSettings.optionalRules.invisVision) return false;
  if (mode === "perObserverPassive" && passivePerception(viewer.actor) >= (hiddenDC(target.actor) ?? DEFAULT_DC)) return false;
  return true;
}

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
      hiddenAdvantage: new foundry.data.fields.StringField({ label: "midi-qol.HiddenAdvantage.Name", hint: "midi-qol.HiddenAdvantage.Hint", choices: hiddenAdvantageOptions, initial: "none" }),
      invisVision: new foundry.data.fields.BooleanField({ label: "midi-qol.InvisVision.Name", hint: "midi-qol.InvisVision.Hint", initial: false })
    }) });
  rollModifiersService.register(rule.id, perceptive, { label: rule.label,
    available: () => ruleValue("hiddenAdvantage") === "perceptive" && !!installedModules.get("perceptive") });
}
