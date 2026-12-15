import { i18nFormat, MODULE_ID } from "../midi-qol.js";
import type { Workflow } from "../module/Workflow.js";
import { TokenDocumentSet } from "../module/lib/tokenDocumentSet.js";
import { saveOutcomeService, type SaveOutcomeContributor } from "../module/services/outcomeRules/service.js";
import { createConditionData, evalAllConditions, getTokenName } from "../module/utils.js";

/*
 * Sculpt Spells and Careful Spell (2024), a saveOutcome contributor: an area use's creatures targeted before casting
 * are the caster's choice. They succeed on the save and take no damage where a save halves it.
 */

const carefulProtected = new WeakMap<Workflow, TokenDocumentSet>();

/** Careful Spell's creatures: the first pre-selected targets, up to the caster's Charisma modifier (minimum 1) */
function carefulTargets(workflow: Workflow): TokenDocumentSet {
  const known = carefulProtected.get(workflow);
  if (known) return known;
  const chosen = workflow.preSelectedTargets.documents.filter(document => workflow.targets.has(document));
  // @ts-expect-error no dnd5e-types
  const max = Math.max(1, Number(workflow.actor.system.abilities?.cha?.mod) || 0);
  const protectedSet = new TokenDocumentSet(chosen.slice(0, max));
  carefulProtected.set(workflow, protectedSet);
  if (chosen.length > max && evalAllConditions(workflow.actor, `flags.${MODULE_ID}.carefulSpells`, createConditionData({ workflow })))
    ui.notifications?.warn(i18nFormat("midi-qol.CarefulSpellTooMany", { max, names: protectedSet.documents.map(token => getTokenName(token)).join(", ") }));
  return protectedSet;
}

const sculptCareful: SaveOutcomeContributor = {
  for: ({ target, workflow: asked }) => {
    const workflow = asked as Workflow | undefined;
    if (!target || !workflow?.actor) return undefined;
    if (!(workflow.rangeTargeting || workflow.tempTargetConfirmation) || !workflow.preSelectedTargets.has(target)) return undefined;
    const conditionData = createConditionData({ workflow, target });
    // @ts-expect-error no dnd5e-types
    const sculpted = workflow.activity.item?.system.school === "evo" && evalAllConditions(workflow.actor, `flags.${MODULE_ID}.sculptSpells`, conditionData);
    // @ts-expect-error no dnd5e-types
    const careful = !sculpted && workflow.item?.type === "spell" && carefulTargets(workflow).has(target)
      && evalAllConditions(workflow.actor, `flags.${MODULE_ID}.carefulSpells`, conditionData);
    return sculpted || careful ? { success: true, saver: "super" } : undefined;
  }
};

/** Ahead of rules on the roll itself (critical saves): the caster's choice decides whatever was rolled */
export function registerSculptCarefulContributor() {
  saveOutcomeService.register(`${MODULE_ID}.sculptCareful`, sculptCareful, { label: "midi-qol.SaveOutcome.SculptCareful", priority: 10 });
}
