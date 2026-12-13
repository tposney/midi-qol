import type { Activity } from "../../globals.js";
import type { Workflow } from "../Workflow.js";
/**
 * Whether the spell can't be added now: a spell slot was already spent this turn and the rule is acted on (the
 * action economy set to warn or enforce; shown only: it may)
 */
export declare function addedCastRefused(workflow: Workflow, activity: Activity, level?: number): Promise<boolean>;
/**
 * The spell is cast as part of the use: the `casts` event, then the reactions to a spell being cast
 * @returns why it failed (a Counterspell's name) when a reaction countered it; undefined: it is cast, and counts as
 * the turn's spell slot
 */
export declare function announceAddedCast(workflow: Workflow, activity: Activity, level?: number): Promise<string | undefined>;
