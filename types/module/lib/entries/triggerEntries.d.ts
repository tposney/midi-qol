import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import { type ActionResult, type ActionRun } from "./engine.js";
import type { Entry } from "./types.js";
export declare const TRIGGER_ENTRY_ID = "trigger";
/** An activity's own trigger as the entry midi reads it as */
export declare function triggerEntries(activity: Activity): Entry[];
/**
 * The `use` action at a use event: run at use.completed, queued until then at an earlier one. `to: "target"`: the
 * event's target; "area": the creatures in the area the use placed; another creature word: those it names
 */
export declare function useActivityAction(run: ActionRun): Promise<ActionResult>;
/** `use.completed`: the use's card is complete (Trigger Activity's moment); then what earlier events queued */
export declare function raiseUseCompleted(workflow: Workflow): Promise<void>;
export declare function registerTriggerEntries(): void;
