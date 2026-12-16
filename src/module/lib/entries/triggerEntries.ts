import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import type { NearDisposition, TriggerSpec } from "../chain.js";
import { isActivityRef, useResult } from "./activityActions.js";
import { collectEntries, registerActivityEntryReader, runActions, runEvent, type ActionResult, type ActionRun } from "./engine.js";
import type { Entry } from "./types.js";
import { activityOf, entryItem, isSettingRef } from "./config.js";
import { quietUseContext, useContext } from "./useEvents.js";

/*
 * Trigger Activity as entries: an activity's trigger (midiProperties, still where it is stored and edited) is read as
 * an entry on `use.completed` whose action is `{ type: "use", activity: "<id>" }` with the trigger's targets, roll-as, condition,
 * near and chain settings (Workflow#triggerActivity). Any entry can use the same action at a use's events: at
 * `use.completed` it runs at once; at an earlier event it is queued and run when the use completes, `to: "target"`
 * meaning that event's target and `near` around it. A queued action's `then` / `else` run after its use, as that event's.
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

/** A `use` action at a use event as a trigger spec (`to: "target"`: the event's target) */
function specOf(run: ActionRun): TriggerSpec {
  const a = run.action as Record<string, unknown>;
  const near = a.near && typeof a.near === "object" ? a.near as { within?: unknown, max?: unknown, disposition?: unknown, of?: unknown, withTarget?: unknown } : undefined;
  const target = run.context.target;
  const spec: TriggerSpec = {
    activity: String(a.activity), to: typeof a.to === "string" ? a.to : "targets", rollAs: typeof a.rollAs === "string" ? a.rollAs : "self",
    condition: typeof a.condition === "string" ? a.condition : undefined,
    consume: a.consume !== false, configure: a.configure !== false,
    chain: typeof a.chain === "string" || typeof a.chain === "number" ? String(a.chain) : undefined,
    ...(near ? { near: { within: Number(near.within ?? 30), max: near.max === undefined ? "1" : String(near.max),
      disposition: (typeof near.disposition === "string" ? near.disposition : "any") as NearDisposition,
      ...(near.of === "target" ? { of: "target" as const } : {}), ...(near.withTarget ? { withTarget: true } : {}) } } : {})
  };
  if (spec.to === "target") spec.targetUuids = target?.uuid ? [target.uuid] : [];
  if (spec.to === "near" && target?.uuid) spec.anchor = target.uuid;
  return spec;
}

const queued = new WeakMap<Workflow, { spec: TriggerSpec, run: ActionRun }[]>();

/** The `use` action at a use event: run at use.completed, queued until then at an earlier one */
export async function useActivityAction(run: ActionRun): Promise<ActionResult> {
  const workflow = run.context.workflow;
  if (!workflow || !isActivityRef(run.action)) return;
  const spec = specOf(run);
  // An activity of the entry's own item (an owner entry on a feature: Superior Hunter's Prey; a rule an effect gave), not the used item's
  const home = entryItem(run.found);
  const ref = String(run.action.activity);
  // Through a setting ("@config.<key>"): the activity the item's owner chose
  const chosen = isSettingRef(ref) ? activityOf(home, ref, run.found.entry.settings) as { uuid?: string } | undefined : undefined;
  if (chosen?.uuid) spec.activity = chosen.uuid;
  else if (ref !== "this" && home && home.id !== workflow.item?.id) {
    // @ts-expect-error no dnd5e-types
    const activities = home.system.activities as { find(fn: (a: { id: string, identifier?: string, uuid: string }) => boolean): { uuid: string } | undefined } | undefined;
    const own = activities?.find(a => a.id === ref) ?? activities?.find(a => a.identifier === ref);
    if (own) spec.activity = own.uuid;
  }
  if (run.eventId === "use.completed") return useResult(await workflow.triggerActivity(spec));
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
  let list: { spec: TriggerSpec, run: ActionRun }[] | undefined;
  while ((list = queued.get(workflow))?.length) {
    queued.delete(workflow);
    for (const { spec, run } of list) {
      const success = useResult(await workflow.triggerActivity(spec))?.success;
      const branch = success === true ? run.action.then : success === false ? run.action.else : undefined;
      if (branch?.length) await runActions(branch, run, []);
    }
  }
}

export function registerTriggerEntries() {
  registerActivityEntryReader("midi-qol.triggeredActivity", triggerEntries);
}
