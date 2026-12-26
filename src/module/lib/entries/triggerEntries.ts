import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import type { NearDisposition, TriggerSpec } from "../chain.js";
import { actionItem, isActivityRef, itemActivity, randomPlace, useResult } from "./activityActions.js";
import { collectEntries, readFromOtherForm, targetDataFor, registerActivityEntryReader, runActions, runEvent, type ActionResult, type ActionRun } from "./engine.js";
import type { Entry } from "./types.js";
import { branchFor } from "./branches.js";
import { activityOf, entryItem, isSettingRef } from "./config.js";
import { actorsFor, quietUseContext, useContext } from "./useEvents.js";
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

/** A `use` action at a use event as a trigger spec (`to: "target"`: the event's target; another creature word: those it names) */
function specOf(run: ActionRun): TriggerSpec {
  const a = run.action as Record<string, unknown>;
  const near = a.near && typeof a.near === "object" ? a.near as { within?: unknown, max?: unknown, disposition?: unknown, of?: unknown, withTarget?: unknown } : undefined;
  const target = run.context.target;
  const spec: TriggerSpec = {
    activity: String(a.activity), to: typeof a.to === "string" ? a.to : "targets", rollAs: typeof a.rollAs === "string" ? a.rollAs : "self",
    condition: typeof a.condition === "string" ? a.condition : undefined,
    consume: a.consume !== false, configure: a.configure !== false,
    chain: typeof a.chain === "string" || typeof a.chain === "number" ? String(a.chain) : undefined,
    ...(typeof a.ability === "string" && a.ability ? { ability: a.ability } : {}),
    ...(near ? { near: { within: Number(near.within ?? 30), max: near.max === undefined ? "1" : String(near.max),
      disposition: (typeof near.disposition === "string" ? near.disposition : "any") as NearDisposition,
      ...(near.of === "target" ? { of: "target" as const } : {}), ...(near.withTarget ? { withTarget: true } : {}) } } : {}),
    // Trigger Activity's own settings keep the use's data
    ...(readFromOtherForm(run.found.entry) ? {} : { data: (first?: TokenDocument.Implementation) => first && !target ? targetDataFor(run, first) : run.conditionData })
  };
  // "self" is the rule's holder, as everywhere: the use's own token when the user holds the rule
  const holder = run.found.actor ?? run.context.actor;
  if (spec.to === "target") spec.targetUuids = target?.uuid ? [target.uuid] : actorsFor("target", run, "self").map(() => "");
  else if (spec.to && !TRIGGER_TO.has(spec.to) && !(spec.to === "self" && holder === run.context.workflow?.actor)) spec.targetUuids = actorsFor(spec.to, run, "self").map(actor => tokenFor(actor, { near: target ?? null })?.uuid).filter((uuid): uuid is string => !!uuid);
  if (spec.to === "near" && target?.uuid) spec.anchor = target.uuid;
  // Near is the holder's, as "self" is: its allies and enemies, when another creature than the use's holds the rule
  const side = spec.to === "near" && holder && holder !== run.context.workflow?.actor ? tokenFor(holder, { near: target ?? null })?.uuid : undefined;
  if (side) spec.side = side;
  // `place: "random"`: a summon's creatures on a random unoccupied space within `within` feet of the holder
  const spot = a.place === "random" ? randomPlace(holder, a.within) : undefined;
  if (spot) spec.placements = [spot];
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
  // `item`: another item's (a cast choice's uuid: True Strike's weapon; or an identifier: the creature's Engulf), its activity named or its first
  const other = actionItem(run.found, run.action.item);
  const otherActivity = other ? itemActivity(other, run.action.activity) : undefined;
  if (other) {
    if (!otherActivity?.uuid) return;
    spec.activity = otherActivity.uuid;
  } else if (chosen?.uuid) spec.activity = chosen.uuid;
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
      const branch = branchFor(run.action, "use", useResult(await workflow.triggerActivity(spec)));
      if (branch) await runActions(branch, run, []);
    }
  }
}

export function registerTriggerEntries() {
  registerActivityEntryReader("midi-qol.triggeredActivity", triggerEntries);
}
