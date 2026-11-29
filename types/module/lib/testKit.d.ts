import type { Activity } from "../../globals.js";
import type { Workflow } from "../Workflow.js";
import type { FixedDice } from "./fixedDice.js";
import { type TargetOutcome } from "./outcomes.js";
import { type UseTrace } from "./useTrace.js";
export type TestTarget = Token | TokenDocument | Actor | string;
export interface TestRunOptions {
    targets?: TestTarget[];
    /** Every die ("max", a position 0-1) or faces per die size ({ faces: { d20: [17, 4] }, rest: "average" }) */
    dice?: FixedDice;
    /** Cast at this level (a spell) */
    spellLevel?: number;
    /** Consume the use's resources, slot and action as in play (default none) */
    consume?: boolean;
    /** More workflow options (they win over the kit's) */
    workflowOptions?: Record<string, unknown>;
}
export interface TestRunResult {
    workflow: Workflow;
    /** By target TokenDocument uuid */
    outcomes: Record<string, TargetOutcome>;
    trace: UseTrace;
}
export declare function run(activity: Activity | string, options?: TestRunOptions): Promise<TestRunResult>;
