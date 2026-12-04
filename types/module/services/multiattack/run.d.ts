import type { Activity } from "../../../globals.js";
import { type MultiattackPlan, type PlanFit } from "../../lib/multiattack.js";
import { type MultiattackProvider } from "./service.js";
import { type PlanSource } from "./plans.js";
export interface MultiattackUse {
    keys: string[];
    activityUuid: string;
    name: string;
    workflowId?: string;
    targets?: string[];
    hit?: boolean;
    damage?: number;
}
export interface MultiattackRun {
    plan?: MultiattackPlan;
    source: PlanSource;
    provider?: string;
    uses: MultiattackUse[];
    /** When it was opened: a combat's id, round and turn (none out of combat) */
    combat?: {
        id: string;
        round: number;
        turn: number;
    };
    skipped?: string[];
}
type ActivityLike = Activity & {
    id: string;
    type?: string;
    uuid: string;
    name?: string | null;
    item: Item.Implementation;
    attack?: {
        type?: {
            value?: string;
        };
    };
    spell?: {
        uuid?: string;
    };
    activation?: {
        type?: string;
    };
    midiProperties?: {
        automationOnly?: boolean;
    };
};
/**
 * A use's keys (lib/multiattack.ts fitUses): its activity ("pincer.<id>"), a cast and its spell; "attack",
 * "attack:melee"/"attack:ranged" and "spell" only for one that takes an action (a plan's "any attack")
 */
export declare function useKeys(activity: ActivityLike): string[];
/** The open run on the creature: its Multiattack's flag, while the turn it was opened in lasts */
export declare function openRun(actor: Actor.Implementation | null | undefined): {
    item: Item.Implementation;
    run: MultiattackRun;
} | undefined;
export declare function runFit(actor: Actor.Implementation, run: MultiattackRun, extra?: string[]): PlanFit | null;
/** The creature's activities that may come next in the open run */
export declare function nextActivities(actor: Actor.Implementation, run: MultiattackRun): ActivityLike[];
/**
 * Opens the creature's Multiattack for this turn; returns the run
 * @param actor the creature; no run without a Multiattack item
 */
export declare function openMultiattack(actor: Actor.Implementation): Promise<MultiattackRun | undefined>;
/** The GM changed the creature's plan: this turn's run takes it, keeping the uses made */
export declare function replanRun(actor: Actor.Implementation): Promise<void>;
export declare const midiMultiattack: MultiattackProvider;
/** midi's provider (the default of the multiattack service) */
export declare function defineMidiMultiattack(): void;
export {};
