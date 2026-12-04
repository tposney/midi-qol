import { i18n } from "../midi-qol.js";
import { attackOutcomeService, type AttackOutcomeContributor } from "../module/services/outcomeRules/service.js";
import { declareRule, ruleId, ruleValue, ruleOn } from "./registry.js";

/*
 * Optional rule optionalCritRule (switch: optionalCritRuleOn): an attack on one target crits only when it beats the AC by
 * the set margin; with criticalNat20 a natural 20 still crits.
 */

const margin: AttackOutcomeContributor = {
  for({ total, ac, critical, targetCount }) {
    if (targetCount !== 1) return undefined;
    if (ruleValue("criticalNat20") && critical) return undefined;
    const by = Number(ruleValue("optionalCritRule"));
    return { critical: total >= ac + by, key: "optionalCritRule", label: i18n("midi-qol.OptionalCritRule") };
  }
};

export function registerOptionalCritRule() {
  const rule = declareRule({ id: ruleId("optionalCritRule"), setting: "optionalCritRuleOn", service: "attackOutcome", label: "midi-qol.OptionalCritRule.Name",
    settings: () => ({
      optionalCritRuleOn: new foundry.data.fields.BooleanField({ label: "midi-qol.OptionalCritRule.Name", hint: "midi-qol.OptionalCritRule.Hint", initial: false }),
      optionalCritRule: new foundry.data.fields.NumberField({ label: "midi-qol.OptionalCritRule.Margin", hint: "midi-qol.OptionalCritRule.MarginHint", initial: 10, min: 0, integer: true }),
      criticalNat20: new foundry.data.fields.BooleanField({ label: "midi-qol.CriticalNat20.Name", hint: "midi-qol.CriticalNat20.Hint", initial: false })
    }) });
  attackOutcomeService.register(rule.id, margin, { label: rule.label, available: () => ruleOn("optionalCritRuleOn") });
}
