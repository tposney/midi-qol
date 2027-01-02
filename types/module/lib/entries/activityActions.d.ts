import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import { type MidiOptions } from "../../utils.js";
import { type ActionResult, type ActionRun } from "./engine.js";
import { type AreaSnapshot } from "./areaEvents.js";
import type { FoundEntry } from "./types.js";
import { type UseSpec } from "../chain.js";
/** An item given by uuid (a cast choice's: "@choices.<id>"), whose activity an action names or uses the first of */
export declare const itemByUuid: (item: unknown) => Item.Implementation | undefined;
/**
 * A given item's activity (a cast choice's: Glyph of Warding's spell, True Strike's weapon): the one named (id,
 * identifier or name), else the first of the type named ("attack"); none named ("this" or blank): its first
 */
export declare function itemActivity(item: Item.Implementation, ref: unknown): Activity | undefined;
/** An action naming an activity (`activity`: its id, identifier or name, or "this"; or an item by uuid) */
export declare function isActivityRef(action: Record<string, unknown>): boolean;
/**
 * An action's `item`: by uuid, else by identifier, another item of the entry's creature (the Ooze Cube's entry using its
 * Engulf's save); undefined when none is named or none is found
 */
export declare function actionItem(f: FoundEntry, item: unknown): Item.Implementation | undefined;
/** An activity of the entry's item by id, identifier or name; `itemIdentifier`: of another item (actionItem) */
export declare function activityByRef(f: FoundEntry, ref: string, itemIdentifier?: unknown): Activity | undefined;
export declare function readUse(run: ActionRun, own?: Activity): (UseSpec & {
    activity: Activity;
}) | undefined;
/**
 * Makes the use a spec asks for, on the targets found for it (near: those around the anchor, picked now): if its
 * condition holds, with its ability, consumption, placement, template and roll modifier. `usage`: what the caller has
 * already decided of the use.
 */
export declare function useBySpec(activity: Activity, spec: UseSpec, given: {
    usage: {
        midiOptions: MidiOptions;
    } & Record<string, unknown>;
    targetUuids: string[];
    anchor?: TokenDocument.Implementation;
    side?: TokenDocument.Implementation | null;
    exclude?: string[];
    data: (target?: TokenDocument.Implementation) => Record<string, unknown>;
    limitData: Record<string, unknown>;
    abilityItem?: Item.Implementation | null;
    label: string;
}): Promise<Workflow | undefined>;
/** A random unoccupied space within `within` feet (default 30) of the creature's token, for a summon's creatures */
export declare function randomPlace(actor: Actor.Implementation | undefined | null, within: unknown): {
    x: number;
    y: number;
    elevation: number;
} | undefined;
/**
 * `{ type: "use", activity: "<id>" }` at an event that isn't a use's or an area's: the activity used against the subjects,
 * nothing consumed or asked unless the rule says so (a swallowed creature's damage at its swallower's turn, an effect's own save each turn)
 */
export declare function activityRollAction(run: ActionRun): Promise<ActionResult>;
/**
 * A use's result for the action that ran it. With a save (or a check): failed when any of `subjects` failed it, a
 * success when all saved. An attack with no save: a success when it hit any of them, failed when it hit none (an
 * attack with a save: `hit` says so too, for an action that has only `ifHit` / `ifMissed`). Neither:
 * no result (a use without a save counts those it reached among its failed saves, which is no result of a roll).
 */
export declare function useResult(used: Workflow | undefined, subjects?: readonly TokenDocument.Implementation[]): ActionResult;
/** A DC: a number, or a formula over the condition data (`@origin.dc`) */
export declare function dcOf(value: unknown, conditionData: Record<string, unknown>): number | undefined;
interface DirectSpec {
    ability?: string | string[];
    skill?: string | string[];
    dc?: unknown;
}
/** A save or check the actor rolls here, against a DC (an action's check, rolled by the creature taking it) */
export declare function directRoll(actor: Actor.Implementation, kind: "save" | "check", spec: DirectSpec, conditionData: Record<string, unknown>, note?: ChatMessage.Implementation, against?: string): Promise<boolean | undefined>;
/**
 * A save or check made by another creature (`by`: Sanctuary's attacker): its owner rolls on their own client through
 * the request core (its deadline; the GM can roll for them); this client rolls when it owns it or nobody else is there.
 */
export declare function rollBy(actor: Actor.Implementation, kind: "save" | "check", spec: DirectSpec, conditionData: Record<string, unknown>, label: string, note?: ChatMessage.Implementation, against?: string): Promise<boolean | undefined>;
/** `save` / `check` with `by`: rolled by that creature (rollBy) */
export declare function byRollAction(run: ActionRun, kind: "save" | "check"): Promise<{
    success?: boolean;
} | void>;
/**
 * `save` / `check` with `ability`, `skill?`, `dc` and a `to` at a use's event: those creatures roll (the use's target
 * against the user's DC), failing if any of them fails. Without `to` the entry's bearer rolls, as on its turn.
 */
export declare function toRollAction(run: ActionRun, kind: "save" | "check"): Promise<{
    success?: boolean;
} | void>;
/** `save` / `check` with `ability`, `skill?`, `dc` (a save: or `applying`) at an action: the taker rolls */
export declare function actionRollAction(run: ActionRun, kind: "save" | "check"): Promise<{
    success?: boolean;
} | void>;
/**
 * Take an action entry (MidiQOL.entries.takeAction): `effect` the effect holding it (or its uuid), `entryId` its id,
 * `taker` who takes it (default the bearer). Spends the taker's action when the economy tracks it.
 * @param effectRef the effect holding the rule, or its uuid; it must be on an actor (the bearer)
 * @param entryId the rule's id
 * @param taker who takes it; the bearer when not given
 * @param options `spent`: the action is already charged, so none is spent; `outcome`: the result of a roll already made
 */
export declare function takeAction(effectRef: ActiveEffect.Implementation | string, entryId: string, taker?: Actor.Implementation, options?: {
    spent?: boolean;
    outcome?: boolean;
}): Promise<boolean>;
/** The event's area: as it ended (`area.ended`), else the region of the area event as it is now, else the area the event's use placed */
export declare function eventArea(run: ActionRun): AreaSnapshot | undefined;
export declare function registerActivityActions(): void;
export {};
