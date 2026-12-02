import { runUsePass } from "../steps/usePoints.js";
import { raiseUseCompleted } from "../lib/entries/triggerEntries.js";
import { tokenFor, tokenOf } from "../lib/tokenResolver.js";
import { debugEnabled, error, log, warn } from "../../midi-qol.js";
import { autoTeleport, isTeleportActivity } from "../activities/teleport.js";
import { TroubleShooter } from "../apps/TroubleShooter.js";
import { offerFollowUps } from "../followUps.js";
import { configSettings } from "../settings.js";
import { getOrCreateTokenForActor, isActivityType } from "../utils.js";
import { setStepRun } from "../steps/steps.js";
import { Workflow, workflowStepHost, type WorkflowState } from "../Workflow.js";
import { releaseTemplateHolds } from "../services/presenters/service.js";

/** midi's steps: the use's end: roll finished, clean-up, completed. */
export function registerFinishSteps(): void {
  setStepRun("midi-qol.RollFinished", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    if (workflow.aborted) {
      const message = `${workflow.workflowName} Workflow ${workflow.id} RollFinished called when aborted`;
      error(message);
      TroubleShooter.recordError(new Error(message), message);
    }
    // A teleport planned with the workflow: after its effects and damage, before RollComplete
    if (!workflow.aborted && !workflow.damageOnly && isTeleportActivity(workflow.activity)) await autoTeleport(workflow.activity, workflow);
    const specialExpiries = [
      "1Reaction",
    ];
    await workflow.expireTargetEffects(specialExpiries)
    let selfTarget = workflow.token ?? tokenOf(tokenFor(workflow.actor, { create: true }));
    await workflow.finishHitDisplay();
    await workflow.finishCardProgress();
    await workflow.finishSummonedCreatures(selfTarget);
    await workflow.finishTransformations(selfTarget);
    if (!workflow.damageOnly) {
      await workflow.callMidiHooks("midi-qol.postActiveEffects");
      await runUsePass(workflow, "postActiveEffects", async () => {
        if (!(configSettings.allowUseMacro && workflow.workflowOptions.noOnUseMacro !== true)) return;
        await workflow.callMacros(workflow.item, workflow.onUseMacros?.getMacros("postActiveEffects"), "OnUse", "postActiveEffects");
        if (workflow.ammunition) await workflow.callMacros(workflow.ammunition, workflow.ammunitionOnUseMacros?.getMacros("postActiveEffects"), "OnUse", "postActiveEffects");
      });
      if (workflow.aborted) return "midi-qol.Abort";
    }

    await workflow.callMidiHooks("midi-qol.RollComplete");
    if (workflow.aborted) return "midi-qol.Abort";
    if (!workflow.damageOnly) await workflow.finishTurnBookkeeping();
    return "midi-qol.Cleanup";
  });

  setStepRun("midi-qol.Cleanup", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    const blfxActive = game.modules.get("boss-loot-assets-premium")?.active ||
      game.modules.get("boss-loot-assets-free")?.active;
    const AAActive = game.modules.get("autoanimations")?.active;
    const elapsedTimeRequired = 5000;
    // A visual presenter may hold the use's template until its animation has landed (capped)
    const held = releaseTemplateHolds(workflow.id);
    if (configSettings.autoRemoveInstantaneousTemplate && workflow.templateUuids.length > 0 && workflow.activity.duration?.units === "inst") {
      for (const tUuid of workflow.templateUuids) {
        if (!blfxActive) {
          const elapsed = Date.now() - (workflow.workflowStartTime ?? 0);
          // Automated Animations needs time to read the template before it is deleted
          let timeout = AAActive ? Math.max(elapsedTimeRequired - elapsed, 1) : 1;
          timeout = Math.max(elapsedTimeRequired, timeout);
          void held.then(() => setTimeout(() => {
            (fromUuidSync(tUuid) as MeasuredTemplateDocument | null)?.delete()
          }, timeout));
        } else {
          setTimeout(() => {
            (fromUuidSync(tUuid) as MeasuredTemplateDocument | null)?.delete()
          }, elapsedTimeRequired);
          log("Not auto removing instantaneous template because boss loot assets active")
        }
      }
    }
    if (workflow.postSummonHookId) Hooks.off("dnd5e.postSummon", workflow.postSummonHookId);
    if (workflow.activity.target?.affects.type !== "" || workflow.targets.count !== 0) {
    }

    return "midi-qol.Completed";
  });

  setStepRun("midi-qol.Completed", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    await workflow.completeCard();
    if (debugEnabled > 0) warn("Workflow complete ", workflow.id, "elapsed time", Date.now() - (workflow.workflowStartTime ?? 0));

    if (!workflow.damageOnly) {
      await offerFollowUps(workflow);
      // Trigger Activity entries on use.completed
      await raiseUseCompleted(workflow);
    }
    workflowStepHost(workflow).fileFinished();
    return "midi-qol.Suspend";
  });
}
