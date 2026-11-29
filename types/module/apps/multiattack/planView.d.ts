import type { MultiattackPlan, PlanRef } from "../../lib/multiattack.js";
/** The creature's name for a plan reference */
/** `full`: always name the activity ("Pincer: Attack"), as the editor's picker does */
export declare function refName(actor: Actor.Implementation, ref: PlanRef, { full }?: {
    full?: boolean;
}): string;
export interface PlanView {
    options: {
        groups: {
            count: string;
            names: string;
        }[];
        extras: {
            names: string;
            ifAvailable: boolean;
        }[];
        condition?: string;
        limits: string[];
    }[];
    replace: {
        text: string;
    }[];
    notes: string[];
}
export declare function planView(actor: Actor.Implementation, plan: MultiattackPlan): PlanView;
