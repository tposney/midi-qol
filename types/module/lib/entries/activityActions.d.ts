import type { Activity } from "../../../globals.js";
import { type ActionRun } from "./engine.js";
import type { FoundEntry } from "./types.js";
/** An action naming an activity (`activity`: its id, identifier or name, or "this") */
export declare function isActivityRef(action: Record<string, unknown>): boolean;
/**
 * An activity of the entry's item by id, identifier or name; `itemIdentifier`: of another item of that item's actor (the
 * Ooze Cube's entry using its Engulf's save)
 */
export declare function entryActivity(f: FoundEntry, ref: string, itemIdentifier?: unknown): Activity | undefined;
/**
 * `{ type: "save" | "check" | "use", activity: "<id>" }`: the activity used against the subjects, nothing consumed (`use` at an
 * event that isn't the use's: a swallowed creature's damage at its swallower's turn)
 */
export declare function activityRollAction(run: ActionRun, kind: "save" | "check" | "use"): Promise<{
    success?: boolean;
} | void>;
/** A DC: a number, or a formula over the condition data (`@entry.origin.dc`) */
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
/** `save` / `check` with `ability`, `skill?`, `dc` at an action: the taker rolls */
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
export declare function registerActivityActions(): void;
export {};
