import { runUsePass } from "../steps/usePoints.js";
import { debug, debugEnabled, MODULE_ID, warn } from "../../midi-qol.js";
import { createActivityTemplateRegions } from "../activities/activityHelpers.js";
import { TroubleShooter } from "../apps/TroubleShooter.js";
import { collectDamageRules } from "../lib/damageRules.js";
import { saveDisplayMode } from "../lib/saveVisibility.js";
import { TokenDocumentSet } from "../lib/tokenDocumentSet.js";
import { configSettings, safeGetGameSetting } from "../settings.js";
import { saveUndoData } from "../undo.js";
import { activityHasAreaTarget, activityHasEmanationNoTemplate, expireMyEffects, getActivityAutoTargetAction, getAutoRollDamage, processDamageRoll } from "../utils.js";
import { Workflow, SavesFirstWorkflow, type DamageOnlyWorkflow, type TrapWorkflow } from "../Workflow.js";
import { useFlowService } from "../services/useFlow/service.js";
import { registerFlowVariant } from "../steps/flows.js";

/*
 * The flows' own implementations of midi's steps, under the same step ids, so a flow's steps keep their hooks, passes
 * and module changes. `base()` runs the step's own implementation.
 */
export function registerFlowVariants(): void {
  // Saves before damage: midi's own claim on a use's flow (below active defence's, which wins for an attack)
  useFlowService.register("midi-qol.savesFirst", { for: () => ({ workflowClass: SavesFirstWorkflow }) },
    { label: "Saves before damage", priority: 10, available: () => !!configSettings.savesBeforeDamage });

  registerFlowVariant("midi-qol.savesFirst", "midi-qol.WaitForSaves", async ({ workflow, base }: { workflow: SavesFirstWorkflow, base: () => Promise<unknown> }) => {
    await base();
    return "midi-qol.SavesComplete";
  });

  registerFlowVariant("midi-qol.savesFirst", "midi-qol.SavesComplete", async ({ workflow, base }: { workflow: SavesFirstWorkflow, base: () => Promise<unknown> }) => {
    expireMyEffects.bind(workflow)(["1Action", "1Spell"]);
    await runUsePass(workflow, "postSave", async () => {
      if (!(configSettings.allowUseMacro && workflow.workflowOptions.noOnUseMacro !== true)) return;
      await workflow.callMacros(workflow.item, workflow.onUseMacros?.getMacros("postSave"), "OnUse", "postSave");
      if (workflow.ammunition) await workflow.callMacros(workflow.ammunition, workflow.ammunitionOnUseMacros?.getMacros("postSave"), "OnUse", "postSave");
    });
    const hasDamageRoll = workflow.activity.hasDamage || workflow.otherActivity?.hasDamage || workflow.activity.hasHealing || workflow.otherActivity?.hasHealing;
    if (!hasDamageRoll) return "midi-qol.AllRollsComplete";
    if (getAutoRollDamage(workflow) === "always") return "midi-qol.WaitForDamageRoll";
    const noHits = workflow.hitTargets.count === 0 && workflow.hitTargetsEC.count === 0;
    // With hits not checked there are no hit targets, which is not a miss.
    const allMissed = configSettings.autoCheckHit !== "none" && noHits && workflow.targets.count !== 0;
    if (!allMissed && workflow.outcome === "allMissed") workflow.outcome = "ok"; // a re-rolled attack that hits
    if (allMissed) {
      workflow.outcome = "allMissed";
      if (configSettings.confirmAttackDamage !== "none" && !workflow.workflowOptions.forceCompletion)
        return "midi-qol.ConfirmRoll";
      if (workflow.workflowOptions.forceCompletion || configSettings.autoCompleteWorkflow) {
        expireMyEffects.bind(workflow)(["1Attack", "1Action", "1Spell", "1Critical", "1Fumble"])
        // Nothing to roll, but the effects stage still runs: "apply to self always" effects, its macro passes and hooks
        return "midi-qol.ApplyDynamicEffects";
      }
    }
    return "midi-qol.WaitForDamageRoll";
  });

  registerFlowVariant("midi-qol.savesFirst", "midi-qol.WaitForDamageRoll", async ({ workflow, base }: { workflow: SavesFirstWorkflow, base: () => Promise<unknown> }) => {
    const hasDamageRoll = workflow.activity.hasDamage || workflow.otherActivity?.hasDamage || workflow.activity.hasHealing || workflow.otherActivity?.hasHealing;
    if (!hasDamageRoll) return "midi-qol.AllRollsComplete";
    return base();
  });

  registerFlowVariant("midi-qol.savesFirst", "midi-qol.DamageRollComplete", async ({ workflow, base }: { workflow: SavesFirstWorkflow, base: () => Promise<unknown> }) => {
    await base();
    return "midi-qol.AllRollsComplete";
  });

  // midi-qol.activeDefence's variants are registered by its rule

  registerFlowVariant("midi-qol.damageOnly", "midi-qol.Start", async ({ workflow, base }: { workflow: DamageOnlyWorkflow, base: () => Promise<unknown> }) => {
    workflow.effectsAlreadyExpired = [];

    if (workflow.itemCardUuid === "new" || !fromUuidSync(workflow.itemCardUuid)) {
      const message = {}
      const messageConfig = foundry.utils.mergeObject({
        create: true,
        data: {
          system: { effects: workflow.activity?.applicableEffects?.map(e => e.relativeUUID) },
          rolls: workflow.damageRolls,
          // The synthetic item is on no actor: the card keeps it (getAssociatedItem), so the workflow can be rebuilt
          flags: { [MODULE_ID]: { itemData: workflow.item?.toObject() } }
        },
        hasConsumption: false
      }, message);
      // @ts-expect-error no dnd5e-types
      const itemCard = await workflow.activity._createUsageMessage(messageConfig);
      // Its own card: filed under it, its state and records stored there
      if (itemCard) {
        workflow.id = itemCard.uuid;
        workflow.itemCardUuid = itemCard.uuid;
        Workflow.addWorkflow(workflow);
        if (configSettings.undoWorkflow) await saveUndoData(workflow);
      }
    }
    const whisperCard = configSettings.autoCheckHit === "whisper" || safeGetGameSetting("core", "messageMode") === "blind";
    // No dnd5e damage roll: the attacker's rules as dnd5e would collect them for one (stored with the use). Not when
    // the only actor there is was a target's (the constructor's fallback): its rules aren't the damage's.
    const ruleSource = workflow.item?.actor ?? workflow.actor;
    if (ruleSource && !workflow.targets.documents.some(t => t.actor?.uuid === ruleSource.uuid))
      workflow.addDamageRules(collectDamageRules(ruleSource, workflow.item));
    if (workflow.actor) {
      if (workflow.useOther) await workflow.setOtherDamageRolls(await workflow.offerDamageRollBonuses(workflow.otherDamageRolls ?? []));
      else await workflow.setDamageRolls(await workflow.offerDamageRollBonuses(workflow.damageRolls));
    }

    if (workflow.itemCardUuid) {
      workflow.isFumble = false;
      workflow.attackTotal = 9999;
      workflow.recordTargetACModifiers();
      await workflow.checkHits(workflow.workflowOptions);
      workflow.hitTargets = new TokenDocumentSet(workflow.targets);
      // Another workflow's card keeps its hits and targets: only the damage is added
      if (workflow.ownsCard) await workflow.displayHits(whisperCard, false);
      await workflow.displayDamageRolls();
      // Its damage messages, on its own card or the use's it adds to: the flow has no damage step
      await workflow.createDamageMessages();
    } else {
      await workflow.damageRoll?.toMessage({ flavor: workflow.flavor });
    }
    workflow.hitTargets = new TokenDocumentSet(workflow.targets);
    workflow.hitTargetsEC = new Set();
    workflow.effectTargets = new TokenDocumentSet(workflow.targets);
    // Returned, not called: the dispatcher fires AllRollsComplete's pre/post hooks and passes
    return "midi-qol.AllRollsComplete";
  });

  registerFlowVariant("midi-qol.trap", "midi-qol.Start", async ({ workflow, base }: { workflow: TrapWorkflow, base: () => Promise<unknown> }) => {
    workflow.effectsAlreadyExpired = [];
    if (debugEnabled > 1) debug(" Trapworkflow | WorkflowState_Start ", workflow.item, getActivityAutoTargetAction(workflow.activity), activityHasAreaTarget(workflow.activity), workflow.targets);
    // A trap's template is placed at its location, never by the user
    return "midi-qol.AwaitTemplate"
  });

  registerFlowVariant("midi-qol.trap", "midi-qol.AwaitTemplate", async ({ workflow, base }: { workflow: TrapWorkflow, base: () => Promise<unknown> }) => {
    if (activityHasEmanationNoTemplate(workflow.activity)) {
      // Targets have already been set in activity.use
      return "midi-qol.TemplatePlaced";
    }
    if (!activityHasAreaTarget(workflow.activity) || !workflow.templateLocation) {
      return "midi-qol.TemplatePlaced";
    }
    // Regions directly: AbilityTemplate skips dnd5e's unit conversion, giving the wrong size
    const templates = await createActivityTemplateRegions(workflow.activity, [{
      x: workflow.templateLocation?.x || 0,
      y: workflow.templateLocation?.y || 0,
      direction: workflow.templateLocation?.direction || 0
    }]);
    if (templates?.length) {
      for (const docToStore of templates) {
        if (!docToStore?.uuid) continue;
        workflow.templateUuid = docToStore.uuid;
        await workflow.setupTemplateCleanup(docToStore);
      }
      workflow.placedTemplateCount = templates.length;
      workflow.selectAllTemplateTargets();
      if (workflow.templateLocation?.removeDelay) {
        const ids: string[] = templates.map(td => td.id as string);
        // Template cleanup may already have removed them; delete only what is left.
        setTimeout(() => {
          const left = ids.filter(id => canvas.scene?.regions.has(id));
          if (left.length) canvas.scene?.deleteEmbeddedDocuments("Region", left).catch(() => { });
        }, workflow.templateLocation.removeDelay * 1000);
      }
    }
    return "midi-qol.TemplatePlaced"
  });

  registerFlowVariant("midi-qol.trap", "midi-qol.TemplatePlaced", async ({ workflow, base }: { workflow: TrapWorkflow, base: () => Promise<unknown> }) => {
    return "midi-qol.ValidateRoll";
  });

  registerFlowVariant("midi-qol.trap", "midi-qol.ValidateRoll", async ({ workflow, base }: { workflow: TrapWorkflow, base: () => Promise<unknown> }) => {
    return "midi-qol.WaitForAttackRoll"
  });

  registerFlowVariant("midi-qol.trap", "midi-qol.WaitForAttackRoll", async ({ workflow, base }: { workflow: TrapWorkflow, base: () => Promise<unknown> }) => {
    if (!workflow.activity.attack && !workflow.activity.hasAttack) {
      // No attack: all targets are hit
      workflow.hitTargets = new TokenDocumentSet(workflow.targets);
      workflow.hitTargetsEC = new Set();
      return "midi-qol.WaitForSaves";
    }
    warn("TrapWorkflow | WaitForAttackRoll rolling attack for", workflow.activity.name, "hasAttack:", workflow.activity.hasAttack, "attack:", workflow.activity.attack);
    // No event: rollOptions.fastForwardAttack decides dialog skipping
    workflow.activity.rollAttack?.({ workflow: workflow, midiOptions: { workflowOptions: workflow.workflowOptions } }, {}, {});
    return "midi-qol.Suspend";
  });

  registerFlowVariant("midi-qol.trap", "midi-qol.AttackRollComplete", async ({ workflow, base }: { workflow: TrapWorkflow, base: () => Promise<unknown> }) => {
    await workflow.processAttackRoll();
    await workflow.displayAttackRoll();
    workflow.recordTargetACModifiers();
    await workflow.checkHits(workflow.workflowOptions);
    const whisperCard = configSettings.autoCheckHit === "whisper" || safeGetGameSetting("core", "messageMode") === "blind";
    await workflow.displayHits(whisperCard);
    return "midi-qol.WaitForSaves";
  });

  registerFlowVariant("midi-qol.trap", "midi-qol.WaitForSaves", async ({ workflow, base }: { workflow: TrapWorkflow, base: () => Promise<unknown> }) => {
    if (!workflow.activityHasSave) {
      workflow.saves = new Set();
      workflow.failedSaves = workflow.hitTargets.union(workflow.hitTargetsEC);
      return "midi-qol.WaitForDamageRoll";
    }
    // The saveRequests providers listen for their own answers (a trap's chat cards: created, not rendered)
    try {
      const saveDisplay = saveDisplayMode();
      // A module may still have replaced the deprecated requestSaves port
      const replaced = workflow.replacedPort("requestSaves");
      if (replaced) await replaced(workflow, saveDisplay !== "allShow");
      else await workflow.checkSaves(saveDisplay !== "allShow");
    } catch (err) {
      TroubleShooter.recordError(err, "checkSaves");
    }
    if (debugEnabled > 1) debug("Check Saves: renderChat message hooks length ", Hooks.events["renderChatMessageHTML"]?.length);
    const saveDisplay = saveDisplayMode();
    await workflow.displaySaves(saveDisplay === "whisper");
    return "midi-qol.SavesComplete";
  });

  registerFlowVariant("midi-qol.trap", "midi-qol.SavesComplete", async ({ workflow, base }: { workflow: TrapWorkflow, base: () => Promise<unknown> }) => {
    return "midi-qol.WaitForDamageRoll"
  });

  registerFlowVariant("midi-qol.trap", "midi-qol.WaitForDamageRoll", async ({ workflow, base }: { workflow: TrapWorkflow, base: () => Promise<unknown> }) => {
    if (!workflow.activity.hasDamage && !workflow.activity.hasHealing) return "midi-qol.AllRollsComplete";

    if (workflow.isFumble) {
      return "midi-qol.RollFinished";
    }
    if (debugEnabled > 1) debug("TrapWorkflow: Rolling damage ", workflow.rollOptions.event, workflow.spellLevel, workflow.workflowOptions.versatile, workflow.targets, workflow.hitTargets);
    workflow.rollOptions.fastForward = true;
    return workflow.rollInStep(() => workflow.activity.rollDamage({ workflow: workflow, midiOptions: { ...workflow.rollOptions, workflowOptions: workflow.workflowOptions } }, {}, {}));
  });

  registerFlowVariant("midi-qol.trap", "midi-qol.DamageRollComplete", async ({ workflow, base }: { workflow: TrapWorkflow, base: () => Promise<unknown> }) => {
    await workflow.displayDamageRolls();
    if (workflow.isFumble) {
      return "midi-qol.ApplyDynamicEffects"
    }
    return "midi-qol.AllRollsComplete";
  });

  registerFlowVariant("midi-qol.trap", "midi-qol.AllRollsComplete", async ({ workflow, base }: { workflow: TrapWorkflow, base: () => Promise<unknown> }) => {
    if (debugEnabled > 1) debug("all rolls complete ", foundry.utils.duplicate(workflow.rawDamageDetail))
    if (workflow.rawDamageDetail?.length) await processDamageRoll(workflow, workflow.rawDamageDetail[0].type)
    return "midi-qol.ApplyDynamicEffects";
  });

  registerFlowVariant("midi-qol.trap", "midi-qol.RollFinished", async ({ workflow, base }: { workflow: TrapWorkflow, base: () => Promise<unknown> }) => {
    // Run the base step here: returning it as a separate state fires RollFinished's hooks twice
    return base();
  });
}
