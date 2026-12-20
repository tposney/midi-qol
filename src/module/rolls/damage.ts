import { PASS_HOOK_HANDLER, runUsePassBy } from "../steps/usePoints.js";
import type { Activity, DND5ETargetDescriptor, Dnd5eSystem, RollDialogConfig, RollMessageConfig, RollProcessConfig } from "../../globals.js";
import { applyDamageTypeChoice, applyGivenDamageType } from "../lib/choices.js";
import { onActivityTypeAdopted } from "../activities/activityPrototype.js";
import { hasConsumption } from "../activities/use.js";
import { isMidiActivityType } from "../activities/midiActivity.js";
import { GameSystemConfig, MODULE_ID, debugEnabled, error, i18n, i18nFormat, warn } from "../../midi-qol.js";
import { TroubleShooter } from "../apps/TroubleShooter.js";
import { dialogShown, heldKeys } from "../lib/rollKeys.js";
import { averageDice } from "../patching.js";
import { configSettings, safeGetGameSetting } from "../settings.js";
import { addRollTo, areMidiKeysPressed, callActivityHooks, displayDSNForRoll, evalActivationCondition, getSpeaker, isAutoFastForward, itemMagicAvailable, setMessageTargets, sumRolls } from "../utils.js";
import { Workflow } from "../Workflow.js";
import { setDamageRollMinTerms } from "../activities/activityHelpers.js";
import { isRollOf } from "./common.js";
import { addedIdOfRoll, type AddedActivity } from "../lib/addedActivities.js";

/*
 * MIXED wrap on each activity type's `rollDamage` (Heal's and Save's overrides included): some paths don't roll (a
 * blocked roll, a re-roll after the use, an aborted use). dnd5e 6.1 has no awaited roll hook, so midi's async work
 * before and after the roll stays in the wrap. The synchronous configuration (damage rules, roll modifiers, ammunition
 * properties, Save's critical) is a `dnd5e.preRollDamage` handler registered at init, so it runs before other modules'
 * handlers and only for real rolls (dnd5e also calls getDamageConfig for labels and enrichers).
 */

type RollDamage = (config?: RollProcessConfig, dialog?: RollDialogConfig, message?: RollMessageConfig) => Promise<Roll[] | void>;

/** Before the shared part, per activity type: what each type's own override did */
const BEFORE_ROLL: Record<string, (activity: Activity, config: RollProcessConfig, message: RollMessageConfig) => RollMessageConfig> = {
  attack(activity, config, message) {
    if (!config.ammunition) {
      let ammunition = activity.ammunitionItem;
      if (!ammunition) ammunition = config.workflow?.ammunition;
      // Spent and deleted: rolled with the data the use kept
      const data = !ammunition ? config.workflow?.spentAmmunitionData : undefined;
      if (data) ammunition = new Item.implementation(data, { parent: activity.actor });
      config.ammunition = ammunition;
      activity.ammunitionItem = ammunition;
    }
    return message;
  },
  check(activity, _config, message) {
    // As dnd5e's Save: the message carries what a save does to the damage
    return foundry.utils.mergeObject({ "data.system.onSave": activity.damage?.onSave ?? null }, message);
  },
  damage: fastForwardByDefault,
  heal: fastForwardByDefault,
  save: fastForwardByDefault
};

function fastForwardByDefault(_activity: Activity, config: RollProcessConfig, message: RollMessageConfig): RollMessageConfig {
  config.midiOptions!.fastForwardDamage ??= isAutoFastForward("damage");
  return message;
}

/** The MIXED wrap registered on `type`'s rollDamage */
export function rollDamageWrapper(type: string) {
  return async function (this: Activity, wrapped: RollDamage, config: RollProcessConfig = {}, dialog: RollDialogConfig = {}, message: RollMessageConfig = {}) {
    config ??= {};
    // The workflow's options for every type, card buttons included
    if (config.workflow) config.midiOptions ??= config.workflow.workflowOptions ?? {};
    config.midiOptions ??= {};
    message = BEFORE_ROLL[type]?.(this, config, message ?? {}) ?? message ?? {};
    const workflow = config.workflow as Workflow | undefined;
    if (!workflow) {
      // No use given (a sheet button, a macro): this user's use waiting for this damage roll takes it, as its card's button
      const waiting = Workflow.awaitingRoll(this, "damage");
      if (waiting) return waiting.activityFor(this).rollDamage({ event: config.event, workflow: waiting,
        midiOptions: { isCritical: waiting.isCritical } }, {}, { create: false });
      return wrapped(config, dialog, message);
    }
    return workflow.whileExecuting(() => midiRollDamage(this, wrapped, config, dialog ?? {}, message));
  };
}

async function midiRollDamage(activity: Activity, wrapped: RollDamage, config: RollProcessConfig, dialog: RollDialogConfig, message: RollMessageConfig): Promise<Roll[] | void> {
  const workflow = config.workflow as Workflow;
  // @ts-expect-error no dnd5e-types
  if (workflow.currentStep === "midi-qol.Abort") return activity.use(config, dialog, {});
  workflow.rollConfigs.damage = { config, dialog, message };
  // Damage again for a completed use: a damage roll of its own, as dnd5e's
  if (workflow.readOnly || workflow.currentStep === "midi-qol.Completed")
    return Workflow.rerollDamage(workflow, activity, config, dialog, message);
  if (config.midiOptions?.updateWorkflow !== false) {
    workflow.clearDamageRules();
    workflow.otherDamageSettled = false;
  }
  if (debugEnabled > 0) warn("rollDamage | Called", config, dialog, message);
  let result: Roll[] | void | undefined;
  let otherResult: Roll[] | undefined;
  let preRollDamageHookId: number | undefined;
  try {
    const atConfig = await runUsePassBy(workflow, "preDamageRollConfig", async point => {
      const results = await workflow.callPassMacros("preDamageRollConfig", { data: { config, dialog, message }, ammunition: false });
      if (results.some(i => i === false)) point.cancel();
    }, { config, dialog, message }, async point => {
      // The hook called here is midi-qol.preDamageRoll: saying no blocks the damage roll, before the pass's macros
      if (await callActivityHooks(activity, "midi-qol.preDamageRoll", workflow, activity, config, dialog, message) === false) point.cancel();
    });
    if (!atConfig.proceed) {
      console.warn(atConfig.cancelledBy === PASS_HOOK_HANDLER ? "midi-qol | Damage roll blocked via pre-hook" : "midi-qol | Damage roll blocked at preDamageRollConfig");
      return;
    }
    const held = heldKeys(config.event);
    const keys = { normal: held.normal || held.disadvantage, critical: held.advantage };

    config.midiOptions!.isCritical ??= workflow.isCritical;
    config.isCritical ??= config.midiOptions!.isCritical;
    config.midiOptions!.fastForwardDamage ??= workflow.workflowOptions?.fastForwardDamage;
    if (activity.hasDamage || activity.hasHealing) {
      if (Object.values(keys).some(k => k)) dialog.configure = activity.midiProperties?.forceDamageDialog !== "never";
      else if (dialog.configure === undefined) dialog.configure = dialogByProperty(activity, config);
      if (areMidiKeysPressed(config.event, "RollToggle")) workflow.rollOptions.rollToggle = !workflow.rollOptions.rollToggle;
      // @ts-expect-error no dnd5e-types
      if (activity.item.isVersatile && areMidiKeysPressed(config.event ?? workflow.rollOptions.event, "Versatile")) {
        workflow.attackMode = "twoHanded";
      }
      if (workflow.rollOptions?.rollToggle) dialog.configure = !dialog.configure;
      let raisedWait = false;
      // This roll's own (another roll may come in between: the hook is guarded by its subject)
      preRollDamageHookId = Hooks.on("dnd5e.preRollDamage", (rollConfig: RollProcessConfig, dialogConfig: RollDialogConfig, messageConfig: RollMessageConfig) => {
        if (!isRollOf(rollConfig.subject, activity)) return;
        Hooks.off("dnd5e.preRollDamage", preRollDamageHookId!);
        const targetDescriptors = foundry.utils.getProperty(messageConfig, "data.system.targets") as Array<DND5ETargetDescriptor>;
        // since saves might have been rolled merge the target descriptors
        if (targetDescriptors) {
          workflow.targetDescriptors ??= [];
          for (const targetDetails of targetDescriptors) {
            const existing = workflow.targetDescriptors.find(td => td.actor === targetDetails.actor);
            if (existing) Object.assign(existing, foundry.utils.mergeObject(existing, targetDetails));
            else workflow.targetDescriptors.push(targetDetails);
          }
        }
        // The damage bonuses chosen before the roll are parts of it
        if (rollConfig.rolls) workflow.addDamageBonusParts(rollConfig.rolls as { parts?: string[], data?: object, options?: Record<string, unknown> }[]);
        if (keys.critical) rollConfig.isCritical = true;
        else if (keys.normal) rollConfig.isCritical = false;
        else if (!dialogConfig.configure) rollConfig.isCritical ||= rollConfig.midiOptions?.isCritical;
        // A choice of damage types needs the dialog, unless the use's choices made it
        if (applyDamageTypeChoice(workflow, rollConfig.rolls ?? [])) { /* chosen */ }
        // Given to the use: a region's cast chose it once for every use the region runs
        else if (applyGivenDamageType(workflow, rollConfig.rolls ?? [])) { /* given */ }
        else if (activity.damage?.parts.some(part => part.types.size > 1)) dialogConfig.configure = true;
        // @ts-expect-error no dnd5e-types
        else if ((rollConfig.ammunition?.system.damage.base?.types.size ?? 0) > 1) dialogConfig.configure = true;
        else if ((activity.healing?.types?.size ?? 0) > 1) dialogConfig.configure = true;
        if (dialogConfig.configure) {
          // After the damage-type checks, the last that can open the dialog
          raisedWait = workflow.ensureRollWait("damage") || raisedWait;
          dialogConfig.options ??= {};
          dialogConfig.options.defaultButton = rollConfig.isCritical || rollConfig.midiOptions?.isCritical ? "critical" : "normal";
        }
        return true;
      });
      message.create ??= false;
      setMessageTargets(message, workflow);
      // The workflow's attack mode as of the roll (hooks and macros above may change it); dnd5e builds the roll data from it
      config.attackMode = workflow.attackMode;
      // An ability the caller named for the use (True Strike's): the damage's @mod follows it, as the attack's did
      if (workflow.workflowOptions?.attackAbility) config.ability = workflow.workflowOptions.attackAbility;
      // The use's own damage roll only; bonuses that can be parts of the roll go in dnd5e's dialog when it shows
      if (config.midiOptions?.updateWorkflow !== false) await workflow.chooseDamageBonusesBeforeRoll({ inDialog: dialogShown(dialog.configure, config.event) });
      try {
        result = await workflow.keepRollMessageFlags(activity, () => wrapped(config, dialog, message));
      } finally {
        workflow.takeDialogBonuses("damage");
      }
      // The roll is made: the wait raised for its dialog ends (backed out of, the use still waits for it)
      if (result && raisedWait) workflow.endRollWait();
      if (!result) { // user backed out of roll
        workflow.beforeDamageBonuses = [];
        workflow.currentAction = "midi-qol.WaitForDamageRoll";
        return;
      }
      if (config.midiOptions?.updateWorkflow !== false) await workflow.settleBeforeDamageBonuses(result[0]);
      result = await postProcessDamageRoll(activity, config, result);
      if (config.midiOptions?.updateWorkflow !== false) await workflow.setDamageRolls(result);
    }
    // Each of the use's added activities (the own other activity, the ammunition's): rollOtherDamage rolls them
    if (workflow.addedActivities.length && workflow.otherActivity !== activity
      && config.midiOptions?.updateWorkflow !== false) {
      if (!deferOtherDamage(activity, config, dialog)) otherResult = await rollOtherDamage(activity, config, dialog);
    }
    if (config.midiOptions?.updateWorkflow !== false) workflow.otherDamageSettled = true;
    if (config.midiOptions?.updateWorkflow !== false) {
      // Neither the activity nor its other activity rolled: noDamage advances the workflow past WaitForDamageRoll
      // (as opposed to the user cancelling the roll)
      const noDamage = !result?.[0] && !otherResult?.[0] && !(activity.hasDamage || activity.hasHealing);
      workflow.resume(result?.[0] || otherResult?.[0] ? "damageRolled" : noDamage ? "noDamage" : undefined);
    }
  } catch (err) {
    const message = "doDamageRoll error";
    TroubleShooter.recordError(err, message);
    error(message, err);
    // The workflow waits for this roll: stop it rather than leave it suspended.
    if (config.midiOptions?.updateWorkflow !== false && !workflow.aborted) {
      ui.notifications?.error(i18nFormat("midi-qol.DamageRollFailed", { item: activity.item?.name ?? "", error: (err as Error)?.message ?? String(err) }));
      workflow.aborted = true;
      // A step awaiting this roll goes to Abort itself; otherwise start the abort here
      if (!workflow.inStepRoll) await workflow.performState("midi-qol.Abort");
    }
  } finally {
    if (preRollDamageHookId) Hooks.off("dnd5e.preRollDamage", preRollDamageHookId);
  }
  return result ?? [];
}

/** The damage (and formula) dialog by the activity's Force damage dialog property, else by fast-forward */
export function dialogByProperty(activity: Activity, config: RollProcessConfig): boolean {
  switch (activity.midiProperties?.forceDamageDialog) {
    case "always": return true;
    case "never": return false;
    default: return !(config.midiOptions?.fastForwardDamage ?? config.workflow?.workflowOptions.fastForwardDamage ?? false);
  }
}

/**
 * Check if other activity damage should be deferred until after consumption is confirmed: only when hits or saves
 * are checked. Stores the config and dialog for later rolling.
 */
function deferOtherDamage(activity: Activity, config: RollProcessConfig, dialog: RollDialogConfig): boolean {
  const workflow = config.workflow;
  if (!activity.otherActivity || !workflow) return false;
  if (!isMidiActivityType(activity.otherActivity) || !hasConsumption(activity.otherActivity)) return false;
  // Its cost is settled already (taken or not in the damage roll's bonus prompt): nothing to wait for
  if (workflow.otherConsumed !== undefined) return false;
  const checkingHits = activity.attack && configSettings.autoCheckHit !== "none";
  const checkingSaves = (activity.otherActivity.save || activity.otherActivity.check) && configSettings.autoCheckSaves !== "none";
  if (!checkingHits && !checkingSaves) return false;
  // rollOtherDamage clones config before changing it; dialog.configure may be changed
  workflow.otherDamageConfig = config;
  workflow.otherDamageDialog = { ...dialog };
  return true;
}

/**
 * Roll the other damage: each of the use's added activities rolls its own (the item's own other activity, the loaded
 * ammunition's activity: SRD ammunition such as Arrow of Slaying carries its damage on an activity of its own).
 * An activity added as the use ran is rolled once: a later roll of the others keeps its rolls.
 * @param only roll just these (one added after the use's damage was rolled), keeping the others' rolls
 * @returns The other damage rolls, or undefined if none were rolled
 */
export async function rollOtherDamage(activity: Activity, config: RollProcessConfig, dialog: RollDialogConfig, only?: AddedActivity[]): Promise<Roll[] | undefined> {
  const workflow = config.workflow as Workflow | undefined;
  if (!workflow) return undefined;
  // Build the other activity's and the ammunition's target matches (no-op if already built)
  await workflow.buildOtherDamageMatches();
  // An added activity whose condition matched no target is not rolled.
  const kept = (roll: Roll) => only ? !only.some(added => added.id === addedIdOfRoll(roll)) : workflow.addedActivity(addedIdOfRoll(roll)).source === "bonus";
  const keptRolls = (workflow.otherDamageRolls ?? []).filter(kept);
  const sources = (only ?? workflow.addedActivities.filter(added => !keptRolls.some(roll => addedIdOfRoll(roll) === added.id))).flatMap(added => {
    const source = added.activity;
    // The own other activity not used (its cost declined): not rolled
    if (added.source === "own" && workflow.otherConsumed === false) return [];
    return source && (source.hasDamage || source.hasHealing || source.roll?.formula) && (!source.useCondition || !!added.damageMatches?.count) ? [{ added, source }] : [];
  });
  if (!sources.length) return undefined;

  const otherConfig = {
    ...config,
    midiOptions: {
      ...config.midiOptions,
      fastForward: config.midiOptions?.fastForwardDamage,
      updateWorkflow: false, // rollFormula will try and restart the workflow
      addOptionalBonuses: false // don't apply optional bonus flags to other activity damage
    }
  };
  // Undo the roll toggle since rollFormula will look at it as well
  if (sources[0].source.ac && workflow.rollOptions?.rollToggle) dialog.configure = !dialog.configure;

  const otherResult: Roll[] = [...keptRolls];
  for (const { added, source } of sources) {
    // One added with no critical: its dice are not doubled by the use's
    const sourceConfig = added.critical === "never" ? { ...otherConfig, isCritical: false, midiOptions: { ...otherConfig.midiOptions, isCritical: false } } : otherConfig;
    const rolls = await rollOtherDamageSource(activity, source, added.source === "ammunition", sourceConfig, dialog, config, added.source === "bonus") ?? [];
    // With what its own rules added to its damage before now
    rolls.push(...await workflow.rollAddedContributions(added.id, rolls[0]));
    // Whose damage it is (the own other activity's unmarked, as it was)
    if (added.id !== "own") rolls.forEach(roll => foundry.utils.setProperty(roll, `options.${MODULE_ID}.added`, added.id));
    if (added.source === "bonus") rolls.forEach(roll => { if (!foundry.utils.getProperty(roll, "options.flavor")) foundry.utils.setProperty(roll, "options.flavor", added.cardLabel); });
    otherResult.push(...rolls);
  }
  if (!otherResult.length) return undefined;
  if (config.midiOptions?.updateWorkflow !== false) await workflow.setOtherDamageRolls(otherResult);
  return otherResult;
}

/** Roll one source of other damage. */
async function rollOtherDamageSource(activity: Activity, source: Activity, isAmmunition: boolean, otherConfig: RollProcessConfig,
  dialog: RollDialogConfig, config: RollProcessConfig, isAdded = false): Promise<Roll[] | undefined> {
  let otherActivity = source;
  // Scaling of the item's own other activity, stored on the chat card by checkOtherActivityConsumption (one added as
  // the use ran is its activity at its own scaling already)
  const scaling = isAmmunition || isAdded ? undefined : (config.workflow as Workflow | undefined)?.otherScaling;
  if (scaling) {
    const item = otherActivity.item.clone({ flags: { dnd5e: { scaling } } }, { keepId: true });
    // @ts-expect-error no dnd5e-types
    otherActivity = item.system.activities.get(otherActivity.id);
  }
  /*
   * Ammunition base damage is dnd5e's to add, not ours: AttackActivity#getDamageConfig has already spliced
   * `ammo.system.damage.base` into the weapon's damage rolls, and a consumable of type "ammo" reports
   * offersBaseDamage === true. An activity on the ammunition with damage.includeBase left at its schema default would
   * pull the same base damage in twice.
   */
  // @ts-expect-error no dnd5e-types
  if (isAmmunition && otherActivity?.damage?.includeBase) {
    const item = otherActivity.item.clone({ [`system.activities.${otherActivity.id}.damage.includeBase`]: false }, { keepId: true });
    // @ts-expect-error no dnd5e-types
    otherActivity = item.system.activities.get(otherActivity.id);
  }

  let rolls: Roll[] | undefined;
  if (otherActivity?.hasDamage) {
    rolls = await otherActivity.rollDamage(otherConfig, dialog, { create: false }) as Roll[] | undefined;
  } else if (otherActivity?.roll?.formula) {
    // @ts-expect-error no dnd5e-types
    rolls = await otherActivity.rollFormula(otherConfig, dialog, { create: false }) as Roll[] | undefined;
    if (rolls) {
      if (!(rolls instanceof Array)) rolls = [rolls];
      rolls = rolls.map(roll => new (game.system as Dnd5eSystem).dice.DamageRoll(roll.formula, {}, {}));
    }
  }
  if (rolls && activity.otherActivityAsParentType) {
    rolls.forEach(r => {
      const properties = new Set<string>((r.options as { properties?: string[] }).properties ?? []);
      properties.delete(source.actionType);
      properties.add(activity.actionType);
      (r.options as { properties?: string[] }).properties = Array.from(properties);
    });
  }
  // The ammunition's damage applies by its own condition and save (Workflow#otherDamageFor).
  if (rolls && isAmmunition) rolls.forEach(r => foundry.utils.setProperty(r, `options.${MODULE_ID}.ammunition`, true));
  return rolls;
}

/** The roll modifiers (flags.midi-qol.rollModifiers.damage.<action or item type>.<damage type>) for a damage roll */
function damageRollModifiers(activity: Activity, damageTypes: string[]): string[] {
  const modifiers: string[] = [];
  const actionType = activity.actionType;
  const itemType = activity.item.type;
  const changes: { key: string, value: string, priority: number }[] = [];
  if (activity.actor) for (const effect of activity.actor.allApplicableEffects()) {
    if (effect.disabled || effect.isSuppressed) continue;
    // @ts-expect-error fvtt-types v14 ActiveEffect
    for (const change of effect.system.changes) {
      if (!change.key.startsWith("flags.midi-qol.rollModifiers.damage.")) continue;
      changes.push(change);
    }
  }
  changes.sort((a, b) => a.priority - b.priority);
  for (const change of changes) {
    const [, , , , actionOrItem, damageType] = change.key.split(".");
    if (actionOrItem === "all" || actionOrItem === actionType || actionOrItem === itemType) {
      if (damageType === "all" || damageTypes.includes(damageType)) modifiers.push(change.value);
    }
  }
  return modifiers;
}

/**
 * dnd5e.preRollDamage handler: Save's critical settings, the ammunition's properties, roll modifiers and magical damage
 * for every activity damage roll; for a workflow's roll, the attacker's damage rules and the workflow's roll state.
 */
function configureDamageRoll(rollConfig: RollProcessConfig): void {
  const activity = rollConfig.subject as Activity | undefined;
  if (!(activity?.item instanceof Item) || typeof activity.rollDamage !== "function") return;
  try {
    if (activity.type === "save") {
      rollConfig.critical ??= { allow: false };
      rollConfig.critical.allow = activity.damage?.critical.allow ?? false;
      // @ts-expect-error no dnd5e-types
      rollConfig.critical.bonusDamage = activity.damage?.critical.bonus;
    }
    for (const roll of rollConfig.rolls ?? []) {
      roll.options ??= {};
      // The ammunition's properties: dnd5e copies only the physical ones
      // @ts-expect-error no dnd5e-types
      if (rollConfig.ammunition) roll.options.properties = Array.from(new Set<string>(roll.options.properties).union(rollConfig.ammunition.system.properties));
      roll.options["midi-qol"] ??= {};
      // The item's base damage part (dnd5e marks it on the roll's config): an added activity may take its place
      if ((roll as { base?: boolean }).base) roll.options["midi-qol"].base = true;
      // @ts-expect-error no dnd5e-types
      const damageTypes: string[] = roll.options.types ?? [];
      roll.options["midi-qol"].modifiers = (roll.options["midi-qol"].modifiers ?? []).concat(damageRollModifiers(activity, damageTypes));
      if (roll.options.properties && activity.midiProperties?.magicDamage && !roll.options.properties.includes("mgc")) roll.options.properties.push("mgc");
    }
    const workflow = rollConfig.workflow as Workflow | undefined;
    if (!workflow) return;
    applyDamageTypeChoice(workflow, rollConfig.rolls ?? []);
    // dnd5e 6.1's attacker ignore/downgrade rules for this roll: the use's damage applies them
    if (rollConfig.midiOptions?.updateWorkflow !== false) workflow.addDamageRules(rollConfig.applicationOptions);
    if (workflow.workflowType === "TrapWorkflow") workflow.rollOptions.fastForward = true;
    if (workflow.currentStep !== "midi-qol.WaitForDamageRoll" && workflow.noAutoAttack) {
      workflow.currentAction = "midi-qol.WaitForDamageRoll";
    }
    if (workflow.currentStep !== "midi-qol.WaitForDamageRoll") {
      if (workflow.currentStep === "midi-qol.AwaitTemplate") ui.notifications?.warn(i18n("midi-qol.noTemplateSeen"));
      else if (workflow.currentStep === "midi-qol.WaitForAttackRoll") ui.notifications?.warn(i18n("midi-qol.noAttackRoll"));
    }
    if (debugEnabled > 0) warn("rolling damage  ", activity.name, activity);
    rollConfig.midiOptions ??= {};
    rollConfig.midiOptions.fastForwardDamage ??= workflow.workflowOptions?.fastForwardDamage ?? workflow.rollOptions.fastForwardDamage;
    workflow.damageRollCount += 1;
  } catch (err) {
    const message = "Configure Damage Roll error";
    TroubleShooter.recordError(err, message);
    error(message, err);
  }
}

async function postProcessDamageRoll(activity: Activity, config: RollProcessConfig, result: Roll[]): Promise<Roll[]> {
  const DamageRoll = (game.system as Dnd5eSystem).dice.DamageRoll;
  const workflow = config.workflow as Workflow | undefined;
  try {
    if (!workflow) return result;
    let magicalDamage: boolean = !!itemMagicAvailable(activity.item);
    magicalDamage = magicalDamage || (configSettings.requireMagical === "off" && Number(activity.attackBonus ?? 0) > 0);
    // @ts-expect-error no dnd5e-types
    magicalDamage ||= configSettings.requireMagical === "off" && (config.ammunition?.system.magicalBonus ?? 0) > 0;
    magicalDamage = magicalDamage || (configSettings.requireMagical === "off" && (activity.attack?.type.classification ?? "none") !== "weapon");
    magicalDamage = magicalDamage || (configSettings.requireMagical === "nonspell" && !!activity.isSpell);

    for (const roll of result ?? []) {
      const droll = roll as Roll & { options: { properties?: string[] }, data: { actorType?: string } };
      droll.options.properties ??= [];
      if (activity.isSpell) droll.options.properties.push("spell");
      if (magicalDamage && !droll.options.properties.includes("mgc")) droll.options.properties.push("mgc");
      droll.options.properties.push(activity.actionType);
      if (droll.data.actorType === configSettings.averageDamage || configSettings.averageDamage === "all") averageDice(droll);
    }
    const firstTarget = workflow.hitTargets.documents[0] ?? workflow.targets?.documents[0];
    const firstTargetActor = firstTarget?.actor;
    const condition = (expression: string | undefined) => expression ? evalActivationCondition(workflow, expression, firstTarget, { async: true, errorReturn: false }) : false;
    const targetMaxFlags = firstTargetActor?.flags?.[MODULE_ID]?.grants?.max?.damage ?? {};
    const maxFlags = workflow.actor.flags?.[MODULE_ID]?.max ?? {};
    let needsMaxDamage = (await condition(maxFlags.damage?.all)) || (await condition(maxFlags.damage?.[activity.actionType]));
    needsMaxDamage = needsMaxDamage || (await condition(targetMaxFlags.all)) || (await condition(targetMaxFlags[activity.actionType]));
    const targetMinFlags = firstTargetActor?.flags?.[MODULE_ID]?.grants?.min?.damage ?? {};
    const minFlags = workflow.actor.flags?.[MODULE_ID]?.min ?? {};
    let needsMinDamage = (await condition(minFlags.damage?.all)) || (await condition(minFlags.damage?.[activity.actionType]));
    needsMinDamage = needsMinDamage || (await condition(targetMinFlags.all)) || (await condition(targetMinFlags[activity.actionType]));
    if (needsMaxDamage && needsMinDamage) {
      needsMaxDamage = false;
      needsMinDamage = false;
    }
    const bonusDamageFlags = firstTargetActor?.flags?.[MODULE_ID]?.grants?.bonus?.damage ?? {};
    if (bonusDamageFlags.all || bonusDamageFlags[activity.actionType]) {
      const newDamageRoll = bonusDamageFlags[activity.actionType] ?? bonusDamageFlags.all;
      const bonusDamage = await new DamageRoll(`${newDamageRoll}`, firstTargetActor?.getRollData()).roll();
      result[0] = addRollTo(result[0], bonusDamage);
    }

    const title = activity.name;
    let flavor = title;
    // @ts-expect-error no dnd5e-types
    if (activity.item.labels.damages?.length > 0) flavor = `${title} (${activity.item.labels.damages.map(d => d.damageType)})`;
    const messageData = {
      title,
      flavor,
      speaker: getSpeaker(activity.actor!),
      type: "damage",
      // As dnd5e's own damage messages: dnd5e renders one with an item from its activity
      system: Object.assign({}, activity.messageSources)
    };
    const damageFlags = activity.actor?.flags?.[MODULE_ID]?.damage;
    if (needsMaxDamage) {
      for (let i = 0; i < result.length; i++) result[i] = await result[i].reroll({ maximize: true });
    } else if (needsMinDamage) {
      for (let i = 0; i < result.length; i++) result[i] = await result[i].reroll({ minimize: true });
    } else if (damageFlags?.["reroll-kh"] || damageFlags?.["reroll-kl"]) {
      let result2: Roll[] = [];
      for (const roll of result) result2.push(await roll.reroll());
      if ((damageFlags?.["reroll-kh"] && (sumRolls(result2) > sumRolls(result)))
        || (damageFlags?.["reroll-kl"] && (sumRolls(result2) < sumRolls(result)))) {
        [result, result2] = [result2, result];
      }
      // Show the discarded roll
      if (workflow.workflowOptions?.damageRollDSN !== false)
        await Promise.all(result2.map(r => displayDSNForRoll(r, "damageRoll", undefined, undefined, activity.actor)));
      // @ts-expect-error no dnd5e-types
      await DamageRoll.toMessage(result2, messageData, { rollMode: safeGetGameSetting("core", "messageMode") });
    }
    setDamageRollMinTerms(result);

    if (activity.actionType === "heal" && !Object.keys(GameSystemConfig.healingTypes).includes(workflow.defaultDamageType ?? "")) workflow.defaultDamageType = "healing";
    if (workflow.workflowOptions?.damageRollDSN !== false) {
      // Thrown with the rest of the damage step's dice (Workflow.flushDamageThrow)
      if (config.midiOptions?.updateWorkflow !== false) {
        workflow.beginDamageThrow();
        await workflow.throwDamageDice(result);
      } else await Promise.all(result.map(r => displayDSNForRoll(r, "damageRoll", undefined, undefined, activity.actor)));
    }
    if (config.midiOptions?.addOptionalBonuses !== false) result = await workflow.offerDamageRollBonuses(result);
    return result;
  } catch (err) {
    const message = `doDamageRoll error for item ${activity?.name} ${activity.uuid}`;
    TroubleShooter.recordError(err, message);
    throw err;
  }
}

type LibWrapperRegister = { register(packageId: string, target: string, fn: (...args: never[]) => unknown, type: string): unknown };

/** midi's damage roll on each type it adopted, and its damage configuration; once, from setupActivities */
export function installDamageRolls(): void {
  const libWrapper = (globalThis as { libWrapper?: LibWrapperRegister }).libWrapper;
  onActivityTypeAdopted(type =>
    libWrapper?.register("midi-qol", `CONFIG.DND5E.activityTypes.${type}.documentClass.prototype.rollDamage`, rollDamageWrapper(type), "MIXED"));
  Hooks.on("dnd5e.preRollDamage", configureDamageRoll);
}
