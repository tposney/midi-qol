import { unTimedExecuteAsGM } from "../GMAction.js";
import { configSettings } from "../settings.js";
import { dropCardChanges } from "../utils.js";
import { addCardNote } from "../lib/cardNotes.js";
import { i18nFormat } from "../../midi-qol.js";
import { setStepRun } from "../steps/steps.js";
import { Workflow, workflowStepHost, type WorkflowState } from "../Workflow.js";
import { refund } from "../services/economy/ledger.js";

/** midi's steps: abort and cancel. */
export function registerAbortSteps(): void {
  setStepRun("midi-qol.Abort", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    workflow.aborted = true;
    workflow.outcome = workflow.failure ? "failed" : "aborted";
    if (workflow.postSummonHookId) Hooks.off("dnd5e.postSummon", workflow.postSummonHookId);
    if (workflow.itemCardUuid && fromUuidSync(workflow.itemCardUuid)) {
      // A failed use (Workflow#fail: countered) keeps its card, marked with why; an aborted one is as if never used (an
      // undone one's card is the undo's: it deletes or marks it)
      if (workflow.failure) {
        const text = foundry.utils.escapeHTML(i18nFormat("midi-qol.UseFailedBy", { reason: workflow.failure.reason }));
        await addCardNote(workflow.chatCard, `<p>${text}</p>`, { anchor: "top", key: "midi-qol.failed", cssClass: "midi-qol-use-failed" });
      } else if (!workflow.undone) await Workflow.deleteAbortedCard(workflow.chatCard);
      dropCardChanges(workflow.itemCardUuid);
    }

    // As if never used: what the ledger charged is handed back (a failed use keeps its cost; an undo restores its own).
    // CAT's own restore after an abort then finds nothing used (it would reset the whole window)
    if (!workflow.failure && !workflow.undone && workflow.actor) {
      for (const [kind, count] of Object.entries(workflow.chargedCost ?? {})) for (let i = 0; i < count; i++) await refund(workflow.actor, kind);
      workflow.chargedCost = undefined;
    }
    for (const tUuid of workflow.templateUuids) {
      const templateToDelete = await fromUuid(tUuid) as MeasuredTemplateDocument | undefined;
      if (templateToDelete) await templateToDelete.delete();
    }
    return "midi-qol.Cleanup";
  });

  setStepRun("midi-qol.Cancel", async ({ workflow }: { workflow: Workflow }): Promise<WorkflowState> => {
    // Undo entries are filed under the use's id (its card's uuid)
    if (configSettings.undoWorkflow && workflow.id) await unTimedExecuteAsGM("undoTillWorkflow", workflow.id, true, true);
    return "midi-qol.Abort"
  });
}
