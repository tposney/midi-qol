import { defineService } from "../../api/services.js";
import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
type WorkflowClass = typeof Workflow;
export interface UseFlowQuery {
    activity: Activity;
    actor?: Actor.Implementation | null;
    /** The class the caller asked for */
    requested: WorkflowClass;
}
export interface UseFlowContributor {
    for(query: UseFlowQuery): {
        workflowClass: WorkflowClass;
    } | undefined;
}
declare module "../../api/services.js" {
    interface MidiServices {
        useFlow: UseFlowContributor;
    }
}
export declare let useFlowService: ReturnType<typeof defineService<UseFlowContributor>>;
export declare function defineUseFlowService(): void;
/** The workflow class a use runs: the first claim, else the one requested */
export declare function useWorkflowClass(query: UseFlowQuery): WorkflowClass;
export {};
