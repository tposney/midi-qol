import { debug, debugEnabled } from "../../midi-qol.js";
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
    // The other damage roll waited for the own other activity's cost and it was not used: the other added activities' damage
    await workflow.rollDeferredOtherDamage(true);
    // Every added activity with a save that the use's one save wasn't
    await workflow.rollAddedSaves();
    // No-op if rollOtherDamage already built them
    await workflow.buildOtherDamageMatches();
    await workflow.settleBaseReplaced();

    if (workflow.rawDamageDetail && (workflow.rawDamageDetail?.length || workflow.rawOtherDamageDetail?.length)) await processDamageRoll(workflow, workflow.rawDamageDetail[0]?.type ?? workflow.defaultDamageType)
    if (workflow.ownsCard && workflow.chatCard && workflow.midiTargetDetail) {
      await workflow.performThrottledUpdate(workflow.chatCard, host.targetsUpdate() as ChatMessage.UpdateData);
    }
    // isDamaged / isHealed ran for each target with its damage (processDamageRoll: callDamageHooksAndMacros)
    if (debugEnabled > 1) debug("all rolls complete ", foundry.utils.duplicate(workflow.rawDamageDetail));
    return "midi-qol.ApplyDynamicEffects";
  });
}
