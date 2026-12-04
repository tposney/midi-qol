import { MidiActivity } from "./midiActivity.js";
import { Activity, ActivityUseConfiguration, RollDialogConfig, RollMessageConfig } from "../../globals.js";
import { Workflow } from "../Workflow.js";
import { type UseState } from "./useRelaunch.js";
/** The player's targets now are the use's pre-selection: its snapshot and the workflow's */
export declare function retakeUserTargets(workflow: Workflow, usage?: ActivityUseConfiguration): void;
/**
 * Uses the activity as the actor `usage.midiOptions.rollAs` names, through a copy of its item on that actor. With none,
 * the same actor, or an activity only its own actor may trigger, it is an ordinary use.
 * @param used the activity
 * @param actor not read: the actor is `usage.midiOptions.rollAs`
 * @param usage dnd5e's usage configuration, with `midiOptions.rollAs`
 * @param dialog dnd5e's dialog configuration
 * @param message dnd5e's message configuration
 */
export declare function useAs(used: MidiActivity, actor: Actor.Implementation | null | undefined, usage?: ActivityUseConfiguration, dialog?: RollDialogConfig, message?: RollMessageConfig): Promise<any>;
/** midi's work before dnd5e's use: done (with use()'s result), or the state the restarted use runs on. */
export declare function prepareUse(used: MidiActivity, usage: ActivityUseConfiguration, dialog: RollDialogConfig, message: RollMessageConfig): Promise<{
    done: true;
    result: unknown;
} | {
    done: false;
    state: UseState;
}>;
/** dnd5e's preUseActivity for this use (its workflow): the scaled activity dnd5e uses, and dnd5e's copy of the usage */
export declare function onUsePreUse(activity: MidiActivity, state: UseState, newActivity: Activity, usageConfig: ActivityUseConfiguration): boolean;
/** dnd5e's activityConsumption for this use: the activity consumption and the card run on, deferred concentration */
export declare function onUseConsumption(activity: MidiActivity, state: UseState, newActivity: Activity, usageConfig: ActivityUseConfiguration): void;
/**
 * midi's work after dnd5e's use: the card's workflow, the checks after the card, templates, undo data,
 * the reaction and bonus action markers, cast data, then the workflow's first step. Returns what use() returns.
 */
export declare function finishUse(used: MidiActivity, state: UseState, useResults: any): Promise<unknown>;
/** Whether the activity has consumption targets. */
export declare function hasConsumption(activity: MidiActivity): boolean;
/** Whether the activity consumes its resources without the dialog (the activity's override, else the setting). */
export declare function shouldAutoConsume(activity: MidiActivity, workflow?: Workflow): boolean;
export declare function checkAutoConsume(activity: MidiActivity, usage: ActivityUseConfiguration, dialog?: RollDialogConfig): Promise<boolean>;
