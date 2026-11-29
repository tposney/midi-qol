import { debug, debugEnabled } from "../../midi-qol.js";
import { configSettings } from "../settings.js";
import { processDamageRoll } from "../utils.js";
import { setStepRun } from "../steps/steps.js";
import { Workflow, workflowStepHost, type WorkflowState } from "../Workflow.js";

/** midi's steps: the damage calculation. */
export function registerDamageSteps(): void {
  setStepRun("midi-qol.AllRollsComplete", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    const host = workflowStepHost(workflow);
    await workflow.offerDeferredDamageBonuses();

    if (workflow.otherConsumed === false) {
      // Consumption declined: the other activity's damage is dropped, the ammunition's kept
      workflow.dropOtherActivityDamage();
    } else {
      await workflow.buildOtherDamageMatches();
      if (workflow.otherDamageMatches!.count > 0 && !workflow.damageOnly) {
        await workflow.checkOtherActivityConsumption();
      }
    }
    // No-op if rollOtherDamage already built them
    await workflow.buildOtherDamageMatches();

    if (workflow.rawDamageDetail && (workflow.rawDamageDetail?.length || workflow.rawOtherDamageDetail?.length)) await processDamageRoll(workflow, workflow.rawDamageDetail[0]?.type ?? workflow.defaultDamageType)
    if (workflow.ownsCard && workflow.chatCard && workflow.midiTargetDetail) {
      await workflow.performThrottledUpdate(workflow.chatCard, host.targetsUpdate() as ChatMessage.UpdateData);
    }
    // With a damage card, isDamaged waits for the card's calculations
    if (configSettings.allowUseMacro && workflow.workflowOptions.noTargetOnUseMacro !== true && !configSettings.autoApplyDamage.includes("Card"))
      await workflow.triggerTargetMacros(["isDamaged"], workflow.hitTargets);
    if (debugEnabled > 1) debug("all rolls complete ", foundry.utils.duplicate(workflow.rawDamageDetail));
    return "midi-qol.ApplyDynamicEffects";
  });
}
