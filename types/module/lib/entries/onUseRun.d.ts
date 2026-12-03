import type { Workflow } from "../../Workflow.js";
export interface OnUseRun {
    /** The item the macros are called for (the use's, its ammunition) */
    item: Item.Implementation | undefined;
    /** The lines to run, already chosen for the pass */
    names: readonly string[];
    tag: "OnUse" | "TargetOnUse" | "DamageBonus";
    /** What the macros are told (macroPass) */
    pass: string;
    /** The pass's own data: the macros' options */
    data?: Record<string, unknown>;
    target?: TokenDocument.Implementation;
}
/** What the lines' macros returned, in order */
export declare function runOnUseLines(workflow: Workflow, run: OnUseRun): Promise<unknown[]>;
