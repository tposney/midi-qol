import type { Activity } from "../../../globals.js";
import { type ActionRun } from "./engine.js";
import { isAreaEvent } from "./regionRuleEntries.js";
import type { FoundEntry } from "./types.js";
import type { Workflow } from "../../Workflow.js";
/** What the area's behaviour gives its rules */
export interface AreaBehaviour {
    region?: RegionDocument.Implementation;
    /** The activity that placed the area; the region's own flag (dnd5e's) when not given */
    activityUuid?: string;
    /** The effects given on entry are applied by midi, not dnd5e's behaviour (a target condition; an item its use destroyed) */
    ownEffects?: boolean;
    sourceActorUuid: string;
    targetCondition: string;
    castLevel?: number;
    /** The cast's choices (choices.<id>) */
    choices?: Record<string, unknown>;
    _useActivity(token: TokenDocument.Implementation, activityUuid: string, turn?: string, at?: {
        x: number;
        y: number;
    }): Promise<void>;
    _applyEffect(token: TokenDocument.Implementation, effectUuid: string): Promise<void>;
    _removeEffect(token: TokenDocument.Implementation, effectUuid: string): Promise<void>;
    /** Whether the area's turn events are for this creature: its own filters (who it affects, its condition, reach) */
    _affects?(token: TokenDocument.Implementation): boolean;
}
/**
 * An area's item, activity or effect by uuid: the live document, else the copy the card of the use that placed the area
 * keeps of an item that use destroyed (a consumable's last use), which has the same uuids
 */
export declare function areaDocument(region: RegionDocument.Implementation | null | undefined, uuid: unknown): unknown;
/** The activity that placed an area: the behaviour's own record, else the region's (dnd5e's flag) */
export declare function areaActivity(area: Pick<AreaBehaviour, "region" | "activityUuid">): Activity | undefined;
/** Whether the activity's area acts on the creatures in it (its region behaviour is on): its area rules run only then */
export declare const areaActs: (activity: Activity) => boolean;
/** An activity's area rules, whether its area acts or not: its own, those its first form is read as, and its item's */
export declare function areaRulesOf(activity: Activity): FoundEntry[];
/** The area rules an activity's area runs: none while its region behaviour is off */
export declare function areaEntries(activity: Activity): FoundEntry[];
/**
 * The item's effects the area gives a creature as it enters, by a rule with no condition: dnd5e's apply-effect
 * behaviour applies and removes them when nothing else limits whom (no target condition); the use that placed the
 * area doesn't apply them as well.
 */
export declare function enteredEffects(activity: Activity): ActiveEffect.Implementation[];
/** Whether the area needs midi's behaviour for its rules: any that dnd5e's apply-effect behaviour doesn't cover */
export declare function areaNeedsRules(activity: Activity, ownEffects: boolean): boolean;
/** The activities the area's rules use (their damage types may need choosing once, as the area is made) */
export declare function areaUsedActivities(activity: Activity): Activity[];
/** A creature moved into or within the area (Spike Growth) */
export declare const AREA_MOVED: "area.moved";
/** The area's event for a creature in it; `turn` ("round.turn") the turn a turn event belongs to; `data` the event's own fields */
/** Raises the area's event for the creature; true when a rule aborted it (a move into or out of the area: it goes back) */
export declare function raiseAreaEvent(area: AreaBehaviour, token: TokenDocument.Implementation, trigger: string, turn?: string, data?: Record<string, unknown>): Promise<boolean>;
/** Whether the area's turn event for the creature was judged as the turn began or ended */
export declare const areaTurnJudged: (area: AreaBehaviour, token: TokenDocument.Implementation, trigger: string, turn: string) => boolean;
/** `use` at an area's event: the area's use of the activity on the creature. False: not an area's event (the action's usual handler runs) */
export declare function areaUseAction(run: ActionRun): Promise<boolean>;
/** `effect` at an area's event, of one of the item's effects on the creature: applied or removed as the area's. False: the action's usual handler runs */
export declare function areaEffectAction(run: ActionRun): Promise<boolean>;
/** How many of the activity's area rules are still in their first form */
export declare function regionRuleCount(activity: Activity): number;
/** The activity's area rules in their first form written as its own rules (ids `area-<n>`); how many */
export declare function convertRegionRules(activity: Activity): Promise<number>;
export { isAreaEvent };
export declare const AREA_ENDED = "area.ended";
/** What an ended area gives its rules (`event.area`) and a `use` with `to: "area"` */
export interface AreaSnapshot {
    tokens: TokenDocument.Implementation[];
    center?: {
        x: number;
        y: number;
    };
    elevation: number;
    counts: Record<string, number>;
}
/** A use's line to a target crosses the area: the area's rules answer the target's cover from it (Wind Wall) */
export declare const AREA_COVER = "area.cover";
/**
 * The use's targets whose line from the user crosses an area with `area.cover` rules: those rules run for each, the
 * use as the use and the target as `target`, so a `cover` action gives the target cover from this use
 */
export declare function raiseAreaCover(workflow: Workflow): Promise<void>;
/** The counts kept on an area (a rule's `state` with `where: "area"`) */
export declare function areaCounts(region: RegionDocument.Implementation | null | undefined): Record<string, number>;
/** An area as its rules read it: its creatures, centre, elevation and counts */
export declare function areaSnapshot(region: RegionDocument.Implementation, actor: Actor.Implementation | undefined): AreaSnapshot;
/** The areas a rule's `state` with `where: "area"` keeps its counts on: the event's area, else its effect's */
export declare function stateAreas(run: ActionRun): RegionDocument.Implementation[];
/** Counts kept on an area (only numbers, in midi's own flag), by the GM when this user can't */
export declare function setAreaCounts(region: RegionDocument.Implementation, counts: Record<string, number>): Promise<void>;
export declare function registerAreaEvents(): void;
