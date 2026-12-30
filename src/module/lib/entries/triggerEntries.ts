import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import type { UseSpec } from "../chain.js";
import { eventArea, isActivityRef, readUse, useResult } from "./activityActions.js";
import { holderOf, collectEntries, readFromOtherForm, targetDataFor, registerActivityEntryReader, runActions, runEvent, type ActionResult, type ActionRun } from "./engine.js";
import type { Entry } from "./types.js";
import { branchFor } from "./branches.js";
import { actorsFor, quietUseContext, useContext, tokensFor } from "./useEvents.js";
import { tokenFor } from "../tokenResolver.js";

/*
 * Trigger Activity as entries: an activity's trigger (midiProperties, still where it is stored and edited) is read as
 * an entry on `use.completed` whose action is `{ type: "use", activity: "<id>" }` with the trigger's targets, roll-as, condition,
 * near and chain settings (Workflow#triggerActivity). Any entry can use the same action at a use's events: at
 * `use.completed` it runs at once; at an earlier event it is queued and run when the use completes, `to: "target"`
 * meaning that event's target and `near` around it. A queued action's branch (`ifSaved`, `ifHit`...) runs after its use, as that event's.
 */

export const TRIGGER_ENTRY_ID = "trigger";

/** An activity's own trigger as the entry midi reads it as */
export function triggerEntries(activity: Activity): Entry[] {
  const props = activity.midiProperties;
  if (!props?.triggeredActivityId || props.triggeredActivityId === "none") return [];
  const to = props.triggeredActivityTargets ?? "targets";
  return [{ id: TRIGGER_ENTRY_ID, on: "use.completed", do: [{
    type: "use", activity: props.triggeredActivityId, to, rollAs: props.triggeredActivityRollAs ?? "self",
    ...(props.triggeredActivityConditionText ? { condition: props.triggeredActivityConditionText } : {}),
    consume: props.triggeredActivityConsume ?? true, configure: props.triggeredActivityConfigure ?? true,
    ...(props.triggeredActivityChainLimit?.trim() ? { chain: props.triggeredActivityChainLimit.trim() } : {}),
    ...(to === "near" ? { near: { within: Number(props.triggeredActivityNearWithin ?? 30), max: props.triggeredActivityNearMax || "1",
      disposition: props.triggeredActivityNearDisposition ?? "any" } } : {})
  }] }];
}

/** The use's own words for whom a triggered activity goes to (Workflow.triggerActivity); any other is a creature word */
const TRIGGER_TO = new Set(["targets", "hitTargets", "missedTargets", "failedSaves", "saveTargets", "near", "retarget", "area"]);

const queued = new WeakMap<Workflow, { spec: UseSpec, run: ActionRun }[]>();

/**
 * The `use` action at a use event: run at use.completed, queued until then at an earlier one. `to: "target"`: the
 * event's target; "area": the creatures in the area the use placed; another creature word: those it names
 */
export async function useActivityAction(run: ActionRun): Promise<ActionResult> {
  const workflow = run.context.workflow;
  if (!workflow || !isActivityRef(run.action)) return;
  // "this": the use's own activity
  const spec = readUse(run, workflow.activity);
  if (!spec) return;
  const target = run.context.target;
  const uuids = (tokens: (TokenDocument.Implementation | undefined)[]) => tokens.map(token => token?.uuid).filter((uuid): uuid is string => !!uuid);
  spec.to ??= "targets";
  if (spec.near) spec.near.max ??= "1";
  // Trigger Activity's own settings keep the use's data
  if (!readFromOtherForm(run.found.entry)) spec.data = first => first && !target ? targetDataFor(run, first) : run.conditionData;
  if (spec.to === "target") spec.targetUuids = target?.uuid ? [target.uuid] : actorsFor("target", run, "self").map(() => "");
  else if (spec.to === "area") spec.targetUuids = uuids(eventArea(run)?.tokens ?? []);
  else if (!TRIGGER_TO.has(spec.to) && !(spec.to === "self" && (holderOf(run)) === workflow.actor)) spec.targetUuids = uuids(tokensFor(spec.to, run, "self", target));
  if (spec.to === "near" && target?.uuid) spec.anchor = target.uuid;
  // A reaction offer's use is made now, before the use it answers goes on (as one from the reaction prompt)
  if (run.found.entry.offer === "reaction" || run.eventId === "use.completed") return useResult(await workflow.triggerActivity(spec));
  const list = queued.get(workflow) ?? [];
  list.push({ spec, run });
  queued.set(workflow, list);
}

/** `use.completed`: the use's card is complete (Trigger Activity's moment); then what earlier events queued */
export async function raiseUseCompleted(workflow: Workflow): Promise<void> {
  if (workflow.readOnly) return;
  const context = quietUseContext(workflow, "use.completed", useContext(workflow));
  if (collectEntries("use.completed", context).length) await runEvent("use.completed", context);
  // A branch's own `use` is queued in its turn: until none is left
  let list: { spec: UseSpec, run: ActionRun }[] | undefined;
  while ((list = queued.get(workflow))?.length) {
    queued.delete(workflow);
    for (const { spec, run } of list) {
      const branch = branchFor(run.action, "use", useResult(await workflow.triggerActivity(spec)));
      if (branch) await runActions(branch, run, []);
    }
  }
}

export function registerTriggerEntries() {
  registerActivityEntryReader("midi-qol.triggeredActivity", triggerEntries);
}
