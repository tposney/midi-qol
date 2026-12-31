import { runUsePass } from "../steps/usePoints.js";
import { tokenFor, tokenOf } from "../lib/tokenResolver.js";
import { activityTargetFilter } from "../lib/targetFilter.js";
import { issuePolicy, issues } from "../services/economy/issues.js";
import { debug, debugEnabled, error, i18nFormat, MODULE_ID, warn } from "../../midi-qol.js";
import { choiceDeclarations, resolveChoices } from "../lib/choices.js";
import { isTransformActivity, transformActor } from "../activities/transform.js";
import { isMidiActivityType } from "../activities/midiActivity.js";
import { placeTemplateUnasked, placesItself, writeRegion } from "../activities/regions.js";
import { setupCanSeeSense } from "../activities/useChecks.js";
import { activityHasScaledTargetCount, postTemplateConfirmTargets } from "../activities/activityHelpers.js";
import { TroubleShooter } from "../apps/TroubleShooter.js";
import { checkMechanic, configSettings, safeGetGameSetting } from "../settings.js";
import { saveTargetsUndoData } from "../undo.js";
import { activityHasAreaTarget, activityHasAutoPlaceTemplate, activityHasEmanationNoTemplate, checkActivityRange, getActivityAutoTargetAction, logIncapacitatedCheckResult, placedTemplateCount, getAutoRollAttack, getToken, isActivityType, isRangeCheckable, setRangedTargets, validTargetTokens } from "../utils.js";
import { setStepRun } from "../steps/steps.js";
import type { Activity, ActivityUseConfiguration } from "../../globals.js";
import { Workflow, workflowStepHost, type WorkflowState } from "../Workflow.js";

/** A Transform activity transforms its targets (midi's); a chosen form (form mode) is dnd5e's subsequent action */
function needsTransform(workflow: Workflow): boolean {
  const activity = workflow.activity;
  return isTransformActivity(activity) && activity.transform?.mode !== "form";
}

/** The use places an emanation around its token (activityHasAutoPlaceTemplate / activityHasEmanationNoTemplate) */
function needsEmanation(workflow: Workflow): boolean {
  const activity = workflow.activity;
  if (!activity || !(workflow.token ?? tokenOf(tokenFor(activity.item?.parent)))) return false;
  return activityHasAutoPlaceTemplate(activity) || activityHasEmanationNoTemplate(activity) || placesItself(activity);
}

async function placeEmanation(workflow: Workflow): Promise<void> {
  const activity = workflow.activity;
  const token = workflow.token ?? tokenOf(tokenFor(activity.item?.parent));
  if (!token) return;
  if (activityHasAutoPlaceTemplate(activity) || placesItself(activity)) {
    const templates = isMidiActivityType(activity) ? await placeTemplateUnasked(activity, workflow) : undefined;
    if (templates?.length) await workflow.processPlacedTemplates(templates, activity);
  }
  if (activityHasEmanationNoTemplate(activity)) {
    setRangedTargets(token, activity.target, activityTargetFilter(activity, workflow));
    workflow.setTargets(validTargetTokens(new Set(game.user?.targets)));
    // dnd5e's targets on the card (its effects tray), as the card would have had them
    const card = workflow.chatCard;
    const TargetsField = globalThis.dnd5e?.dataModels?.chatMessage?.fields?.TargetsField;
    if (card && TargetsField) await workflow.performThrottledUpdate(card, { "system.targets": TargetsField.getDescriptors() } as ChatMessage.UpdateData);
  }
}

/** Start's next step: targets from the emanation, a template to wait for, or straight to confirming targets */
function afterStart(workflow: Workflow): WorkflowState {
  // An emanation with no template has set the targets
  if (workflow.rangeTargeting) return "midi-qol.AoETargetConfirmation";
  if (debugEnabled > 1) debug("WORKFLOW NONE", getActivityAutoTargetAction(workflow.activity), activityHasAreaTarget(workflow.activity));
  if (workflow.tempTargetConfirmation) return "midi-qol.AwaitTemplate";
  return "midi-qol.AoETargetConfirmation";
}

/** midi's steps: the preamble, from a new workflow to the end of its pre-roll checks. */
export function registerPreambleSteps(): void {
  setStepRun("midi-qol.Suspend", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    const message = `${workflow.workflowName} Workflow ${workflow.id} suspend should never be called`;
    error(message);
    TroubleShooter.recordError(new Error(message), message);
    return undefined;
  });

  setStepRun("midi-qol.NoAction", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    if (debugEnabled > 0) warn("WorkflowState_NoAction");
    return "midi-qol.Suspend";
  });

  setStepRun("midi-qol.Start", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    if (needsTransform(workflow)) return "midi-qol.Transform";
    if (needsEmanation(workflow)) return "midi-qol.PlaceEmanation";
    return afterStart(workflow);
  });

  // A Transform activity transforms the use's targets; a step, so it can be moved later in the flow (after saves, say)
  setStepRun("midi-qol.Transform", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    const activity = workflow.activity;
    const card = workflow.chatCard;
    if (isTransformActivity(activity) && card) await transformActor(activity, { workflow }, card);
    if (needsEmanation(workflow)) return "midi-qol.PlaceEmanation";
    return afterStart(workflow);
  });

  // An emanation (a template or range targets around the user), placed once the card exists
  setStepRun("midi-qol.PlaceEmanation", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    await placeEmanation(workflow);
    return afterStart(workflow);
  });

  setStepRun("midi-qol.AwaitTemplate", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    if (debugEnabled > 0) warn("WorkflowState_AwaitTemplate started");
    if (placedTemplateCount(workflow.templateUuids) >= workflow.expectedTemplateCount) {
      if (debugEnabled > 0) warn("WorkflowState_AwaitTemplate context - template placed", "needTemplate", workflow.needTemplate, "needItemCard", workflow.needItemCard);
      return "midi-qol.TemplatePlaced";
    }
    if (!workflow.needTemplate) {
      if (debugEnabled > 0) warn("WorkflowState_AwaitTemplate no template needed", "needTemplate", workflow.needTemplate, "needItemCard", workflow.needItemCard);
      return "midi-qol.AoETargetConfirmation";
    }
    if (debugEnabled > 0) warn("WorkflowState_AwaitTemplate suspending", "needTemplate", workflow.needTemplate, "needItemCard", workflow.needItemCard);
    return "midi-qol.Suspend";
  });

  setStepRun("midi-qol.TemplatePlaced", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    await runUsePass(workflow, "templatePlaced", () => workflow.callPassMacros("templatePlaced"));
    if (!workflow.itemCardUuid) return "midi-qol.AoETargetConfirmation";

    const chatMessage = workflow.chatCard;
    if (!chatMessage) return "midi-qol.AoETargetConfirmation";
    workflow.targets = validTargetTokens(workflow.targets);
    workflow.hitTargets = new Set()
    workflow.hitTargetsEC = new Set();
    return "midi-qol.AoETargetConfirmation";
  });

  setStepRun("midi-qol.AoETargetConfirmation", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    if (!await postTemplateConfirmTargets(workflow.activity, { workflowOptions: workflow.workflowOptions }, workflow)) {
      await workflow.refundConsumption();
      return "midi-qol.Abort";
    }
    const hasScaledTargetCount = activityHasScaledTargetCount(workflow.activity);
    if (hasScaledTargetCount && !workflow.workflowOptions?.areaTargets) {
      const allowedTargets = Number(workflow.activity.target?.affects?.count);
      if (allowedTargets && workflow.targets.count > allowedTargets) {
        ui.notifications?.warn(i18nFormat("midi-qol.wrongNumberTargets", { allowedTargets }));
        await workflow.refundConsumption();
        return "midi-qol.Abort";
      }
    }
    // Only a use with choices meets the Choices step: others keep the hook order they had
    return choiceDeclarations(workflow.activity).length ? "midi-qol.Choices" : "midi-qol.ValidateRoll";
  });

  // The activity's choices, asked once before any roll
  setStepRun("midi-qol.Choices", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    if (!await resolveChoices(workflow)) {
      await workflow.refundConsumption();
      return "midi-qol.Abort";
    }
    // The areas it placed keep them, as its effects do (their rules read choices.<id>)
    if (Object.keys(workflow.choices).length) for (const uuid of workflow.templateUuids) {
      const region = fromUuidSync(uuid, { strict: false });
      if (region instanceof RegionDocument) await writeRegion(region, { update: { flags: { [MODULE_ID]: { choices: workflow.choices } } } });
    }
    await workflow.attachAreasAwaitingChoices();
    return "midi-qol.ValidateRoll";
  });

  setStepRun("midi-qol.ValidateRoll", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    const targeted = workflow.targets.count;
    await workflow.triggerTargetMacros(["isTargeted"]);
    if (workflow.aborted) return "midi-qol.Abort";
    // Every target cancelled at isTargeted (each dropped): nothing left to use it on
    if (targeted && !workflow.targets.count) {
      await workflow.refundConsumption();
      return "midi-qol.Abort";
    }
    for (const target of workflow.targets.documents) {
      await workflow.askNamedReaction(target, "reactiontargeted", null);
      if (workflow.aborted) return "midi-qol.Abort";
    }

    // Range: melee weapons too (a thrown weapon is mwak; checkActivityRange keeps the long range only for those)
    if (checkMechanic("checkRange") !== "none" && !workflow.AoO && !workflow.workflowOptions?.areaTargets && isRangeCheckable(workflow.activity) && workflow.tokenUuid) {
      const { result, attackingToken } = checkActivityRange(workflow.activity, tokenOf(tokenFor(workflow.token)) ?? "invalid", new Set(workflow.targets.tokens));
      switch (result) {
        case "fail": workflow.outcome = "invalid"; return "midi-qol.RollFinished";
        case "dis": workflow.longRangeAttack = true;
      }
      const attacker = attackingToken?.object ?? undefined;
      if (attacker && workflow.token !== attacker) {
        workflow.token = attacker;
        if (isMidiActivityType(workflow.activity)) await setupCanSeeSense(workflow.activity, { workflow });
      }
    }
    // Incapacitated: the issue contributor decides, its policy warns or refuses
    const [incapacitated] = workflow.actor ? await issues(workflow.activity, { workflow, only: ["incapacitated"] }) : [];
    if (incapacitated) {
      logIncapacitatedCheckResult(workflow.actor.name ?? "", incapacitated.label, debugEnabled > 0, true);
      if (issuePolicy(incapacitated, workflow.actor) === "enforce") { workflow.outcome = "invalid"; return "midi-qol.RollFinished"; }
    }
    return "midi-qol.PreambleComplete";
  });

  setStepRun("midi-qol.PreambleComplete", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    if (configSettings.undoWorkflow) await saveTargetsUndoData(workflow);
    workflow.effectsAlreadyExpired = [];

    if (await workflow.callCancellableHooks("midi-qol.targetingComplete") === false) {
      ui.notifications?.warn(`midi-qol | Targeting complete hook cancelled roll`);
      return "midi-qol.Abort";
    }
    await workflow.beginDeferredConcentration();
    if ((!getAutoRollAttack(workflow) && workflow.activity.attack) || isActivityType(workflow.activity, "transform")) {
      const rollMode = safeGetGameSetting("core", "messageMode") as string;
      workflow.whisperAttackCard = configSettings.hitResults === "none" || rollMode === "blind" || rollMode === "gm";
      if (workflow.activity.target?.affects?.type !== "self") {
        await workflow.displayHitTargets(workflow.whisperAttackCard);
      }
    }
    return "midi-qol.WaitForAttackRoll";
  });
}
