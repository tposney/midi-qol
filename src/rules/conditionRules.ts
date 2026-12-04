import { i18n, MODULE_ID } from "../midi-qol.js";
import { declareRule, ruleActive, ruleId, ruleOn } from "./registry.js";
import { INVIS_RULE } from "./invisAdvantage.js";
import { Registry } from "../module/api/registry.js";

// Apply condition rules (optional rule conditionRules): the parts of each condition dnd5e doesn't apply itself.
// dnd5e applies speed, petrified's resistances, restrained's Dexterity saves, poisoned's checks, exhaustion and the
// initiative rules. Changes (and special durations) are added to a condition effect as it is created, so a status set
// by hand works too. Each condition's rule is registered by status id (MidiQOL.optionalRules.conditions), so a module can
// give its own status rules or replace midi's.

export type ConditionChange = { key: string, type: string, value: string };

const WITHIN_5_FEET = "checkDistance(workflow.rangeDetails?.attackingToken ?? workflow.token, workflow.targets.tokens[0], 5)";
const BEYOND_5_FEET = "getDistance(workflow.rangeDetails?.attackingToken ?? workflow.token, workflow.targets.tokens[0]) > 5";

const flag = (key: string, value = "true"): ConditionChange => ({ key: `flags.midi-qol.${key}`, type: "custom", value });
const attackDisadvantage: ConditionChange = { key: "system.rolls.attack.mode", type: "add", value: "-1" };
const checkDisadvantage: ConditionChange = { key: "system.rolls.ability.check.mode", type: "add", value: "-1" };
const failStrDexSaves: ConditionChange[] = ["str", "dex"].map(id => ({ key: `system.abilities.${id}.save.roll.fail`, type: "override", value: "true" }));
const grantsAdvantage = flag("grants.advantage.attack.all");
// Set to 0 when the effect starts, not restored when it ends (DAE's macro.actorUpdate). The creature's uuid is written
// in: @targetUuid is filled only for an effect an activity applies, before these changes are added
const resetOnStart = (actorUuid: string, key: string): ConditionChange => ({ key: "macro.actorUpdate", type: "custom", value: `${actorUuid} number "0" ${key} false` });
const critWithin5Feet = flag("grants.critical.range", "5");

/**
 * What a condition does under the rule: changes added to its effect as it is created (given the creature's uuid) and the
 * DAE special durations that end it. Registered by status id: midi's, a module's own status, or a replacement of midi's.
 */
export interface ConditionRule {
  changes?: (context: { actorUuid: string, effect: ActiveEffect.Implementation }) => ConditionChange[];
  specialDuration?: string[];
}

const conditionRules = new Registry<ConditionRule>();

export function registerConditionRule(status: string, rule: ConditionRule): void {
  conditionRules.set(status, rule);
}

const midiConditionRules: Record<string, ConditionRule> = {
  // Covered by the can't-see rules unless they are off
  blinded: { changes: () => ruleActive(INVIS_RULE) ? [] : [attackDisadvantage, grantsAdvantage] },
  frightened: { changes: () => [attackDisadvantage, checkDisadvantage] },
  paralyzed: { changes: () => [...failStrDexSaves, grantsAdvantage, critWithin5Feet] },
  unconscious: { changes: () => [...failStrDexSaves, grantsAdvantage, critWithin5Feet] },
  dead: { changes: () => [...failStrDexSaves, grantsAdvantage, critWithin5Feet] },
  petrified: { changes: () => [...failStrDexSaves, grantsAdvantage] },
  stunned: { changes: () => [...failStrDexSaves, grantsAdvantage] },
  prone: { changes: () => [attackDisadvantage, flag("grants.advantage.attack.all", WITHIN_5_FEET), flag("grants.disadvantage.attack.all", BEYOND_5_FEET)] },
  restrained: { changes: () => [attackDisadvantage, grantsAdvantage] },
  silenced: { changes: () => [flag("fail.spell.vocal")] },
  // Ends when the creature takes damage or its hit points go above 0 (healing or otherwise; isHealed as well would
  // race it deleting the same effect)
  stable: {
    changes: ({ actorUuid }) => [resetOnStart(actorUuid, "system.attributes.death.success"), resetOnStart(actorUuid, "system.attributes.death.failure"), flag("noDeathSaves")],
    specialDuration: ["isDamaged", "aboveZeroHP"]
  }
};

/** MidiQOL.optionalRules.conditions: the rules applied to a condition (by status id) when Apply condition rules is on */
export const conditionRulesApi = {
  register: registerConditionRule,
  get: (status: string) => conditionRules.get(status)?.value,
  remove: (status: string) => conditionRules.delete(status),
  list: () => conditionRules.list().map(entry => entry.id)
};

function addConditionChanges(effect: ActiveEffect.Implementation, data: ActiveEffect.CreateData, options: object, userId: string) {
  if (userId !== game.user?.id || !ruleOn("conditionRules")) return;
  // @ts-expect-error fvtt-types v14 ActiveEffect
  if (effect.type !== "condition" || !(effect.parent instanceof Actor) || effect.flags?.["midi-qol"]?.conditionRules) return;
  const actorUuid = effect.parent.uuid;
  if (!actorUuid) return;
  const rules = [...effect.statuses].flatMap(status => conditionRules.get(status)?.value ?? []);
  const changes = rules.flatMap(rule => rule.changes?.({ actorUuid, effect }) ?? []);
  const durations = rules.flatMap(rule => rule.specialDuration ?? []);
  if (!changes.length && !durations.length) return;
  const special = (effect.flags?.dae?.specialDuration ?? []) as string[];
  effect.updateSource({
    // @ts-expect-error fvtt-types v14 ActiveEffect
    "system.changes": [...effect._source.system.changes, ...changes], "flags.midi-qol.conditionRules": true,
    ...(durations.length ? { "flags.dae.specialDuration": [...new Set([...special, ...durations])] } : {})
  });
}

// dnd5e lists attack disadvantage among its condition effects (poisoned, 2014 exhaustion 3, heavily encumbered) but
// only sets the check and save modes from them. Done after its ability preparation, as it does for those.
function prepareAbilities(this: { parent: unknown, abilities?: Record<string, unknown> }, wrapped: (...args: unknown[]) => unknown, ...args: unknown[]) {
  const result = wrapped(...args);
  if (!ruleOn("conditionRules")) return result;
  const actor = this.parent;
  if (!(actor instanceof Actor)) return result;
  // @ts-expect-error no dnd5e-types
  const all = actor.hasConditionEffect("attackDisadvantage");
  // @ts-expect-error no dnd5e-types
  if (!all && !actor.hasConditionEffect("physicalAttackDisadvantage")) return result;
  for (const id of Object.keys(this.abilities ?? {})) {
    // @ts-expect-error no dnd5e-types
    if (all || CONFIG.DND5E.abilities[id]?.type === "physical")
      // @ts-expect-error no dnd5e-types
      dnd5e.dataModels.fields.AdvantageModeField.setMode(this, `abilities.${id}.attack.roll.mode`, -1);
  }
  return result;
}

const MODE_CONDITION_EFFECTS: Record<"attack" | "check" | "save", { key: string, mode: 1 | -1, abilities?: (id: string) => boolean }[]> = {
  attack: [
    { key: "attackDisadvantage", mode: -1 },
    { key: "physicalAttackDisadvantage", mode: -1, abilities: isPhysical }
  ],
  check: [
    { key: "abilityCheckDisadvantage", mode: -1 },
    { key: "physicalCheckDisadvantage", mode: -1, abilities: isPhysical }
  ],
  save: [
    { key: "abilitySaveDisadvantage", mode: -1 },
    { key: "physicalSaveDisadvantage", mode: -1, abilities: isPhysical },
    { key: "dexteritySaveDisadvantage", mode: -1, abilities: id => id === "dex" },
    { key: "dexteritySaveAdvantage", mode: 1, abilities: id => id === "dex" }
  ]
};

function isPhysical(id: string): boolean {
  // @ts-expect-error no dnd5e-types
  return CONFIG.DND5E.abilities[id]?.type === "physical";
}

/**
 * The conditions that set an ability roll mode field through dnd5e's condition effects (as `hasConditionEffect`), for
 * naming them in the advantage attribution, e.g. abilities.str.attack.roll.mode → [{ mode: -1, name: "Poisoned" }].
 */
export function conditionModeSources(actor: Actor.Implementation, field: string): { mode: 1 | -1, name: string }[] {
  const match = field.match(/^abilities\.(\w+)\.(attack|check|save)\.roll\.mode$/);
  if (!match) return [];
  const [, id, rollType] = match;
  if (rollType === "attack" && !ruleOn("conditionRules")) return [];
  // @ts-expect-error no dnd5e-types
  const conditions: Record<string, number> = actor.system.conditions ?? {};
  // @ts-expect-error no dnd5e-types
  const immunities: Set<string> = actor.system.traits?.ci?.value ?? new Set();
  const sources: { mode: 1 | -1, name: string }[] = [];
  for (const entry of MODE_CONDITION_EFFECTS[rollType as "attack" | "check" | "save"]) {
    if (entry.abilities && !entry.abilities(id)) continue;
    // @ts-expect-error no dnd5e-types
    for (const prop of (CONFIG.DND5E.conditionEffects[entry.key] ?? []) as Set<string>) {
      const [status, level] = prop.split("-");
      if (immunities.has(status) || !actor.statuses.has(status)) continue;
      if (level && (conditions[status] ?? 0) < Number(level)) continue;
      // @ts-expect-error no dnd5e-types
      const name = i18n(CONFIG.DND5E.conditionTypes[status]?.name ?? CONFIG.statusEffects.find(se => se.id === status)?.name ?? status);
      sources.push({ mode: entry.mode, name: level ? `${name} (${level})` : name });
    }
  }
  return sources;
}

export const CONDITION_RULES = ruleId("conditionRules");

export function initConditionRules() {
  // Optional rule conditionRules (a policy of midi's conditions: the 2024 conditions' roll effects as effect changes)
  declareRule({ id: CONDITION_RULES, setting: "conditionRules", service: "policy", label: "midi-qol.ConditionRules.Name",
    settings: () => ({conditionRules: new foundry.data.fields.BooleanField({ label: "midi-qol.ConditionRules.Name", hint: "midi-qol.ConditionRules.Hint", initial: false })}) });
  for (const [status, rule] of Object.entries(midiConditionRules)) registerConditionRule(status, rule);
  Hooks.on("preCreateActiveEffect", addConditionChanges);
  globalThis.libWrapper.register(MODULE_ID, "dnd5e.dataModels.actor.CommonTemplate.prototype.prepareAbilities", prepareAbilities, "WRAPPER");
}
