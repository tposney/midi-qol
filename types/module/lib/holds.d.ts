import { type StepUse } from "../steps/steps.js";
import { Workflow, type GmEdits, type GmTargetEdit, type UseHold } from "../Workflow.js";
export declare const HOLD_POINTS: readonly ["attack", "saves", "damage", "effects"];
export type HoldPoint = typeof HOLD_POINTS[number];
export declare const holdStepId: (point: HoldPoint) => string;
/** The world's hold points (every use) */
export declare function worldHoldPoints(): HoldPoint[];
/**
 * Where a use holds: the call's points (false: none), else the world's and its actor's
 * @param use the use: its `workflowOptions.gmHold` and its actor's `flags.midi-qol.gmHold` are read
 */
export declare function holdPointsFor(use: StepUse): HoldPoint[];
/** The uses held now (their cards): newest first */
export declare function heldUses(): {
    card: ChatMessage.Implementation;
    hold: UseHold;
}[];
/** Two lists of target changes, the later winning field by field */
export declare function mergeTargetEdits(kept: readonly GmTargetEdit[], added: readonly GmTargetEdit[]): GmTargetEdit[];
/** The GM's changes, applied to the use's outcome (write-through) and kept on its card */
export declare function applyGmEdits(workflow: Workflow, edits: GmEdits): Promise<void>;
/**
 * Release a held use (with the GM's changes): run where the use runs (its card's author), else here from its card
 * @param card the held use's card uuid
 * @param edits the GM's changes to the outcome, applied before it goes on: the critical, and per target hit, saved and damage
 */
export declare function releaseHold(card: string, edits?: GmEdits): Promise<string | undefined>;
/**
 * Drop a held use: it is cancelled where it runs
 * @param card the held use's card uuid
 */
export declare function dropHold(card: string): Promise<string | undefined>;
export declare function registerHolds(): void;
export declare const holdsApi: {
    points: readonly ["attack", "saves", "damage", "effects"];
    list: typeof heldUses;
    release: typeof releaseHold;
    drop: typeof dropHold;
    pointsFor: typeof holdPointsFor;
    world: typeof worldHoldPoints;
    setWorld: (value: HoldPoint[]) => Promise<("effects" | "damage" | "attack" | "saves")[]>;
    setActor: (actor: Actor.Implementation, value: HoldPoint[]) => Promise<Actor<"character" | "encounter" | "faction" | "group" | "npc" | "vehicle" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | undefined>;
};
