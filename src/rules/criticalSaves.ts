import { saveOutcomeService, type SaveOutcomeContributor } from "../module/services/outcomeRules/service.js";
import { declareRule, ruleId, ruleOn } from "./registry.js";

/* Optional rule criticalSaves: a natural 20 saves and a natural 1 fails, whatever the DC */

const criticalSaves: SaveOutcomeContributor = {
  usesCriticals: true,
  for: ({ total, dc, critical, fumble }) => ({ success: (critical || total >= dc) && !fumble })
};

export function registerCriticalSavesRule() {
  const rule = declareRule({ id: ruleId("criticalSaves"), setting: "criticalSaves", service: "saveOutcome", label: "midi-qol.CriticalSaves.Name",
    settings: () => ({criticalSaves: new foundry.data.fields.BooleanField({ label: "midi-qol.CriticalSaves.Name", hint: "midi-qol.CriticalSaves.Hint", initial: false })}) });
  saveOutcomeService.register(rule.id, criticalSaves, { label: rule.label, available: () => ruleOn("criticalSaves") });
}
