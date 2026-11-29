import type { Workflow } from "../Workflow.js";
export type UseCause = "direct" | "reaction" | "triggered" | "chain" | "overTime" | "area";
export declare function useCause(workflow: Workflow): UseCause;
/** Whether the use is the casting of a spell */
export declare function isCasting(workflow: Workflow): boolean;
