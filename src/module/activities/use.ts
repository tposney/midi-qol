import { collectUseOptions, noteUseOptions, refundUseOptions } from "../services/useOptions/registry.js";
import { useCause } from "../lib/useCause.js";
import { useWorkflowClass } from "../services/useFlow/service.js";
import { MidiActivity } from "./midiActivity.js";
import { chargeUse } from "../services/economy/cost.js";
import { multiattackAfterCharge } from "../services/multiattack/service.js";
import { postChatCardChecks, preChatChecks, preTargetingChecks, setupCanSeeSense } from "./useChecks.js";
import { setupTargets } from "./useTargets.js";
import { skipConcentrationActorUuids } from "../patching.js";
import { TokenDocumentSet, memberCount } from "../lib/tokenDocumentSet.js";
import { Activity, ActivityUseConfiguration, RollDialogConfig, RollMessageConfig } from "../../globals.js";
import { MODULE_ID, debugEnabled, error, i18n, i18nFormat, warn } from "../../midi-qol.js";
import type { TriggerFacts } from "../utils.js";
import { AugmentedEvent, TrapWorkflow, Workflow } from "../Workflow.js";
import { TroubleShooter } from "../apps/TroubleShooter.js";
import { configSettings, safeGetGameSetting } from "../settings.js";
import { saveUndoData } from "../undo.js";
import { clearAbandonedUse, type UseState } from "./useRelaunch.js";
import { placesItself } from "./regions.js";
import { activityHasAreaTarget, activityTargetsSelf, activityHasAutoPlaceTemplate, confirmUseOffScene, useNeedsScene, autoConsumeResource, validTargetTokens, activityHasEmanationNoTemplate, areMidiKeysPressed, getActor, toMessageMode, isActivityType, speakerFor } from "../utils.js";
import { removeFlanking } from "./activityHelpers.js";
import { raiseUseConfigure } from "../lib/entries/useEvents.js";
import { useConsume } from "../lib/useConsume.js";

/*
 * A use of an activity (the restart is useRelaunch.ts): midi's work before dnd5e's use (prepareUse), during it
 * (onUsePreUse, onUseConsumption) and after it (finishUse); consumption choices; using as another actor.
 */

/** The player's targets now are the use's pre-selection: its snapshot and the workflow's */
export function retakeUserTargets(workflow: Workflow, usage?: ActivityUseConfiguration): void {
  const uuids = Array.from(game.user?.targets ?? []).map(t => t.document.uuid).filter((uuid): uuid is string => !!uuid);
  // setupTargets reads the use's own options; the workflow keeps its merged copy
  if (usage?.midiOptions?.workflowOptions) usage.midiOptions.workflowOptions.preSelectedTargetUuids = uuids;
  workflow.workflowOptions.preSelectedTargetUuids = uuids;
  workflow.preSelectedTargets = new TokenDocumentSet(uuids);
}

/**
 * Uses the activity as the actor `usage.midiOptions.rollAs` names, through a copy of its item on that actor. With none,
 * the same actor, or an activity only its own actor may trigger, it is an ordinary use.
 * @param used the activity
 * @param actor not read: the actor is `usage.midiOptions.rollAs`
 * @param usage dnd5e's usage configuration, with `midiOptions.rollAs`
 * @param dialog dnd5e's dialog configuration
 * @param message dnd5e's message configuration
 */
export async function useAs(used: MidiActivity, actor: Actor.Implementation | null | undefined, usage: ActivityUseConfiguration = {}, dialog: RollDialogConfig = {}, message: RollMessageConfig = {}) {
  actor = getActor(usage.midiOptions?.rollAs);
  if (usage.midiOptions?.rollAs) delete usage.midiOptions.rollAs;
  if (!actor || actor === used.actor || used.isSelfTriggerableOnly) return used.use?.(usage, dialog, message);
  const itemData = used.item.toObject();
  // @ts-expect-error
  delete itemData._id;
  foundry.utils.setProperty(itemData, `flags.${MODULE_ID}.syntheticItem`, true);
  let item = new CONFIG.Item.documentClass(itemData, { parent: actor });
  item.prepareData();
  //@ts-expect-error no dnd5e-types
  item.prepareFinalAttributes(); // the actor's prepareData doesn't run for it
  // @ts-expect-error no dnd5e-types
  const activity = item.system.activities.get(used.id);
  return activity.use(usage, dialog, message);
}

/** A triggered use's item copy: the trigger's facts (@trigger), its untyped damage parts given the trigger's damage type */
function triggeredCopyData(item: Item.Implementation, trigger: TriggerFacts): Record<string, unknown> {
  const data: Record<string, unknown> = { flags: { [MODULE_ID]: { trigger } } };
  if (!trigger.damageType) return data;
  const activities = (item.toObject().system as { activities?: Record<string, { damage?: { parts?: { types?: string[] }[] } }> }).activities ?? {};
  for (const [id, activity] of Object.entries(activities)) {
    const parts = activity.damage?.parts;
    if (!parts?.some(part => !part.types?.length)) continue;
    foundry.utils.setProperty(data, `system.activities.${id}.damage.parts`, parts.map(part => part.types?.length ? part : { ...part, types: [trigger.damageType] }));
  }
  return data;
}

/** midi's work before dnd5e's use: done (with use()'s result), or the state the restarted use runs on. */
export async function prepareUse(used: MidiActivity, usage: ActivityUseConfiguration, dialog: RollDialogConfig, message: RollMessageConfig): Promise<{ done: true, result: unknown } | { done: false, state: UseState }> {
  const stop = (result?: unknown) => ({ done: true as const, result });
  if (usage.midiOptions?.rollAs) return stop(await useAs(used, usage.midiOptions.rollAs, usage, dialog, message));
  if (!used.item.isEmbedded) return stop();
  if (!used.item.isOwner) {
    ui.notifications?.error("DND5E.DocumentUseWarn", { localize: true });
    return stop();
  }
  if (!used.canUse) {
    ui.notifications?.error("DND5E.ACTIVITY.Warning.UsageNotAllowed", { localize: true });
    return stop();
  }
  // A GM's own use (a click, not a macro, reaction or another module's call)
  const interactive = !!usage.event && !usage.workflow && !usage.midiOptions?.workflowOptions?.forceCompletion;
  const offScene = interactive && useNeedsScene(used) ? await confirmUseOffScene(used.actor) : "here";
  if (offScene === "cancel") return stop();
  // Copies: a caller may reuse one options object across uses, and this snapshot belongs to this use alone
  usage.midiOptions = { ...usage.midiOptions };
  usage.midiOptions.workflowOptions = { ...usage.midiOptions.workflowOptions };
  // The view moved to the creature's scene, which clears the user's targets: an attack or creature targets (not an
  // area or self) are confirmed there
  const choosesCreatures = !used.target?.template?.type && (!!used.attack || !["", "self", undefined].includes(used.target?.affects?.type));
  if (offScene === "viewed" && choosesCreatures) usage.midiOptions.workflowOptions.targetConfirmation ??= "always";
  // The player's targets as the use starts, before template placement can replace them (a use told to ignore them has
  // none)
  const snapshotFromUser = usage.midiOptions.workflowOptions.preSelectedTargetUuids === undefined && !usage.midiOptions.ignoreUserTargets;
  usage.midiOptions.workflowOptions.preSelectedTargetUuids ??= (usage.midiOptions.ignoreUserTargets ? [] : Array.from(game.user?.targets ?? []))
    .map(t => t.document.uuid).filter((uuid): uuid is string => !!uuid);
  if (debugEnabled > 0) warn("MidiQOL | MidiActivity | use | Called", usage, dialog, message);
  // A use another use started reads that use's facts as @trigger: the copy is prepared with them (its DC, its damage),
  // and its damage parts with no type deal the triggering use's (Graze: the weapon's)
  const trigger = usage.midiOptions.trigger;
  let item = used.item.clone(trigger ? triggeredCopyData(used.item, trigger) : {}, { keepId: true });
  // @ts-expect-error no dnd5e-types
  let activity = item.system.activities.get(used.id);
  let workflowClass = usage?.midi?.workflowClass ?? globalThis.MidiQOL.workflowClass;
  if (!(workflowClass.prototype instanceof Workflow) && workflowClass !== Workflow) workflowClass = Workflow;
  // Which flow the use runs: a claim (active defence, saves before damage, a module's), else the caller's class
  workflowClass = useWorkflowClass({ activity, actor: activity.actor, requested: workflowClass });
  const workflowOptions = { ...usage.midiOptions, ...(usage.midiOptions?.workflowOptions ?? {}), event: usage.event as AugmentedEvent | undefined };
  delete workflowOptions.workflowOptions;
  if (usage.workflow)
    usage.midiOptions.workflowOptions.autoRollAttack = true;
  // An area placed at a given point: run as a trap's use, its template placed there
  const templateLocation = usage.midiOptions.templateLocation;
  if (!usage.workflow && templateLocation && activity.actor)
    usage.workflow = new TrapWorkflow(activity.actor, activity, undefined, templateLocation, undefined, {}, false, { workflowOptions });
  if (!(usage.workflow instanceof TrapWorkflow)) {
    // TODO: TrapWorkflow's constructor is not compatible with Workflow's
    usage.workflow = new workflowClass(activity.actor ?? null, activity, speakerFor({ actor: activity.item.actor }), null, { workflowOptions });
  }
  Workflow.setUse(activity, usage.workflow!);
  // Already complete (midi's use, useRelaunch.ts): made again only to type it
  usage.workflow!.consume = useConsume(usage);
  usage.workflow!.sequenceId = usage.sequenceId;
  usage.workflow!.systemCard = message.systemCard;
  if ((activity.midiProperties?.rollMode ?? "default") !== "default") message.rollMode = toMessageMode(activity.midiProperties!.rollMode) as keyof CONFIG.Dice.RollModes;
  if (activity.midiProperties?.skipConcentrationCheck && used.actor &&
      activity.consumption.targets.some(t => t.target === "attributes.hp.value"))
    skipConcentrationActorUuids.add(used.actor.uuid);
  if (item.parent) await removeFlanking(item.parent);
  if (!usage.workflow) return stop(undefined);
  usage.workflow.callAs({ critical: !!usage.midiOptions.isCritical, fumble: !!usage.midiOptions.isFumble });
  const autoCreateTemplate = activityHasAutoPlaceTemplate(activity) || placesItself(activity);
  const emanationNoTemplate = activityHasEmanationNoTemplate(activity);
  const isTrapWorkflow = usage.workflow instanceof TrapWorkflow;
  if (autoCreateTemplate || emanationNoTemplate || isTrapWorkflow) {
    usage.create ??= {};
    usage.create.measuredTemplate = false;
    // dnd5e's usage dialog doesn't offer it either: its display option for the section
    dialog.options = foundry.utils.mergeObject(dialog.options ?? {}, { display: { create: { measuredTemplate: false } } }, { inplace: false });
  }

  foundry.utils.setProperty(message, "data.flags.midi-qol.messageType", "attack");
  if (usage.midiOptions?.configureDialog === false) dialog.configure = false;
  if (!await checkAutoConsume(activity, usage, dialog)) {
    if (used.midiProperties?.forceConsumeDialog === "always") dialog.configure = true;
    else if (used.midiProperties?.forceConsumeDialog === "never") dialog.configure = false;
  }
  // Held as the use starts: remembered choices are asked again for it
  // A use started without a click (a hotbar macro, another module's HUD) reads the keys held now; an automated use
  // (triggered, over time) doesn't
  const startedByUser = !!usage.workflow && ["direct", "reaction"].includes(useCause(usage.workflow));
  if (usage.workflow && areMidiKeysPressed(usage.event as AugmentedEvent, "AskAgain", "midi-qol", { held: startedByUser })) usage.workflow.workflowOptions.askRemembered = true;
  const rollToggle = areMidiKeysPressed(usage.event as AugmentedEvent, "RollToggle", "midi-qol", { held: startedByUser });
  if (rollToggle && usage.workflow) {
    foundry.utils.setProperty(usage.workflow, "rollOptions.rollToggle", true);
    dialog.configure = !dialog.configure;
  }
  // Synthetic items can't be resolved by uuid, so the card keeps a snapshot to rebuild them from.
  // Not dnd5e's `item.data` flag: dnd5e 6 moves that into `system.deltas.deleted`, and a refund
  // recreates everything listed there on the actor.
  if (!activity.item._id || foundry.utils.getProperty(activity.item, `flags.${MODULE_ID}.syntheticItem`))
    foundry.utils.setProperty(message, `data.flags.${MODULE_ID}.itemData`, activity.item.toObject());
  /*
   * Activity#use begins concentration, and ends the one it replaces, before midi's checks run, so a use midi then
   * cancels would cost the caster their existing concentration. The player's choice is taken from dnd5e's working copy
   * of the config (after the dialog and dnd5e's concentration validation) and begun once the use can no longer be
   * backed out of (Workflow#beginDeferredConcentration). Transform-to-form links the new form to the concentration
   * effect inside Activity#use, so it is left to dnd5e.
   */
  const deferConcentration = activity.requiresConcentration
    && !safeGetGameSetting("dnd5e", "disableConcentration")
    && !(isActivityType(activity, "transform") && activity.transform?.mode === "form");
  // Stopped after the workflow was made: the caller's config is left without it, so a resubmitted config starts afresh
  const abandon = () => { clearAbandonedUse(usage); return stop(false); };
  // use.configure entries (an abort stops the use before its checks and costs)
  if (!await raiseUseConfigure(usage.workflow!, usage)) return abandon();
  if (!await preTargetingChecks(activity, usage, dialog, message)) return abandon();
  // A preTargeting macro or hook may have set the player's targets: the use takes them (automated uses never write
  // the player's targets)
  if (snapshotFromUser && !memberCount(usage.midiOptions.targetsToUse)) retakeUserTargets(usage.workflow!, usage);
  const isSelfTarget = activityTargetsSelf(used)
    // @ts-expect-error item.type includes "tool" at runtime
    || (used.item.type === "tool" && !used.target?.affects?.type);
  if (isSelfTarget) usage.workflow!.selfTargeted = true;
  if (!await setupTargets(activity, usage, dialog, message)) {
    ui.notifications?.warn(i18n("midi-qol.noTargets"));
    return abandon();
  }
  if (!await preChatChecks(activity, usage, dialog, message, { deferEconomy: true })) return abandon();
  // The use options to offer in dnd5e's usage dialog (applied after it, afterUseDialog.ts)
  await collectUseOptions(usage.workflow!, activity);
  // dnd5e's _prepareUsageScaling derives the scaling from the slot key
  if (usage.midiOptions?.spellLevel && activity.item?.type === "spell") {
    usage.spell ??= {} as { slot: string };
    usage.spell.slot = `spell${usage.midiOptions.spellLevel}`;
  }
  return { done: false, state: { usage, dialog, message, activity, deferConcentration } };
}

/** dnd5e's preUseActivity for this use (its workflow): the scaled activity dnd5e uses, and dnd5e's copy of the usage */
export function onUsePreUse(activity: MidiActivity, state: UseState, newActivity: Activity, usageConfig: ActivityUseConfiguration): boolean {
  // Only this use's: dnd5e's copy of `usage` keeps its workflow (deepClone keeps class instances). Another use of the
  // same activity running meanwhile has its own state.
  if (usageConfig.workflow !== state.usage.workflow) return true;
  state.dnd5eUsageConfig = usageConfig;
  state.usage.workflow!.activity = newActivity;
  Workflow.setUse(newActivity, state.usage.workflow!);
  return true;
}

/** dnd5e's activityConsumption for this use: the activity consumption and the card run on, deferred concentration */
export function onUseConsumption(activity: MidiActivity, state: UseState, newActivity: Activity, usageConfig: ActivityUseConfiguration): void {
  if (usageConfig.workflow !== state.usage.workflow) return;
  state.usageData = usageConfig;
  usageConfig.workflow!.activity = newActivity;
  usageConfig.activity = newActivity;
  // Scaling (an upcast) rebuilds the item's activities: consumption and the card run on the new object, so
  // Workflow.workflowFor needs it too (emanation placement, the early filing under the card, template flags)
  Workflow.setUse(newActivity, state.usage.workflow!);
  if (state.deferConcentration && usageConfig.concentration?.begin) {
    state.usage.workflow!.deferredConcentration = { scaling: usageConfig.scaling || undefined, end: usageConfig.concentration.end ?? undefined };
    usageConfig.concentration.begin = false;
  }
  // The player changed their targets while dnd5e's usage dialog was open: the use takes them, as valid targets. Not an
  // area (its template decides), self, or a use the player doesn't drive. This hook is synchronous, so no confirmation.
  const workflow = state.usage.workflow!;
  if (state.dialog?.configure && workflow.showsTargetsToUser && !workflow.selfTargeted && !activityHasAreaTarget(newActivity)
    && !memberCount(state.usage.midiOptions?.targetsToUse) && canvas?.scene) {
    const now = validTargetTokens(new Set(game.user?.targets ?? []));
    if (!workflow.targets.equals(now)) {
      workflow.setTargets(now);
      retakeUserTargets(workflow, state.usage);
    }
  }
}

/**
 * midi's work after dnd5e's use: the card's workflow, the checks after the card, templates, undo data,
 * the reaction and bonus action markers, cast data, then the workflow's first step. Returns what use() returns.
 */
export async function finishUse(used: MidiActivity, state: UseState, useResults: any): Promise<unknown> {
  const { usage, dialog, message } = state;
  // In case the workflow was interrupted before the concentration check
  if (used.actor) skipConcentrationActorUuids.delete(used.actor.uuid);
  if (!usage.workflow) return false;
  if (!useResults) { // aborted
    await refundUseOptions(usage.workflow);
    Workflow.removeWorkflow(usage.workflow?.id);
    clearAbandonedUse(usage, state.dnd5eUsageConfig);
    return false;
  }
  // A use's workflow is registered only once its card exists, under the card's uuid. The self-assignments put the
  // values in the updates cache now the card exists.
  usage.workflow.itemCardUuid = useResults.message.uuid;
  usage.workflow.id = useResults.message.uuid ?? usage.workflow.id;
  usage.workflow.activity = usage.workflow.activity;
  usage.workflow.item = usage.workflow!.activity?.item;
  const activity: MidiActivity = usage.workflow!.activity!;
  Workflow.addWorkflow(usage.workflow);
  try {
    // The options chosen as it started (Metamagic, a manoeuvre), noted on its card
    await noteUseOptions(usage.workflow);
    if (await postChatCardChecks(activity, usage, dialog, message) !== true) return;
    await setupCanSeeSense(activity, usage)
    // Templates placed through the dialog's checkbox (an emanation is placed by the PlaceEmanation step)
    const allTemplates = (useResults.templates ?? []).flat() as MeasuredTemplateDocument[];
    if (allTemplates.length > 0) {
      await usage.workflow.processPlacedTemplates(allTemplates, activity);
    }
    if (configSettings.undoWorkflow) await saveUndoData(usage.workflow);
  } catch (err) {
    // The card exists and the workflow waits for this use: stop it rather than leave it suspended
    TroubleShooter.recordError(err, `${used.item?.name} use`);
    error(`${used.item?.name} use failed`, err);
    ui.notifications?.error(i18nFormat("midi-qol.UseFailed", { item: used.item?.name ?? "", error: (err as Error)?.message ?? String(err) }));
    const concentration = usage.workflow.concentrationId ? used.actor?.effects.get(usage.workflow.concentrationId) : undefined;
    if (!usage.workflow.aborted) {
      usage.workflow.aborted = true;
      await usage.workflow.performState("midi-qol.Abort");
    }
    await concentration?.delete();
    return false;
  }

  usage.workflow.id = useResults.message.uuid;
  const usageData = state.usageData;
  // @ts-expect-error no dnd5e-types
  if (activity.item?.type === "spell" || activity.item.flags?.dnd5e?.spellLevel) {
    usage.workflow.castData = {
      // @ts-expect-error no dnd5e-types
      baseLevel: activity.item.system.level ?? activity.item.flags?.dnd5e?.spellLevel?.base,
      // @ts-expect-error no dnd5e-types
      castLevel: activity.item.system.level !== undefined ? activity.item.system.level + (usageData?.scaling ?? 0) : activity.item.flags?.dnd5e?.spellLevel?.value,
      scaling: (usageData?.scaling ?? activity.item.flags?.dnd5e?.scaling) || 0,
      itemUuid: activity.item.uuid
    };
  }
  // The use's action, bonus action or reaction on the economy ledger; after castData: the spell slot rule reads the
  // level cast
  usage.workflow.chargedCost = await chargeUse(usage.workflow);
  // The multiattack provider (midi's: a Multiattack opens its plan; a use that fits it is recorded)
  await multiattackAfterCharge(usage.workflow);
  await usage.workflow.performState("midi-qol.Start");
  return useResults;
}

/** Whether the activity has consumption targets. */
export function hasConsumption(activity: MidiActivity): boolean {
  return (activity.consumption?.targets?.length ?? 0) > 0;
}

/** Whether the activity consumes its resources without the dialog (the activity's override, else the setting). */
export function shouldAutoConsume(activity: MidiActivity, workflow?: Workflow): boolean {
  const forceConsumeDialog = activity.midiProperties?.forceConsumeDialog ?? "default";

  if (forceConsumeDialog === "always") {
    return false;
  }
  if (forceConsumeDialog === "never" || activity.midiProperties?.autoConsume) {
    return true;
  }

  const autoConsumeSetting = autoConsumeResource(workflow);
  // @ts-expect-error no dnd5e-types
  const isSpell = activity.item?.type === "spell";

  if (autoConsumeSetting === "none") {
    return false;
  }
  if (autoConsumeSetting === "spell" && !isSpell) {
    return false;
  }
  if (autoConsumeSetting === "item" && isSpell) {
    return false;
  }
  return true;
}

export async function checkAutoConsume(activity: MidiActivity, usage: ActivityUseConfiguration, dialog: RollDialogConfig = {}): Promise<boolean> {
  if (dialog.configure === true) return false;
  if (!shouldAutoConsume(activity, usage.workflow)) return false;

  const consumption = activity._prepareUsageConfig(usage);
  const autoConsume = await activity._prepareUsageUpdates(consumption, { returnErrors: true });
  // _prepareUsageUpdates returns an array of errors when consumption would fail, else an object of updates
  if ((autoConsume.length ?? 0) > 0) {
    dialog.configure = true;
    return true;
  }
  dialog.configure = false;

  if (activity.hasAreaTarget && activity.actor?.sheet) {
    setTimeout(() => {
      activity.actor?.sheet?.minimize();
    }, 100)
  }
  return true;
}
