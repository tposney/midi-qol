import type { Activity, TokenOrDocument } from "../../globals.js";
import { Workflow } from "../Workflow.js";
export type TokenFilter = (token: TokenOrDocument) => boolean;
export interface TargetConditionContext {
    activity?: Activity;
    actor?: Actor.Implementation | null;
    item?: Item.Implementation;
    workflow?: Workflow;
    /** Token UUIDs chosen before the use */
    chosen?: Iterable<string>;
}
export declare function activityTargetCondition(activity: Activity | undefined): string;
/** Whether a creature meets a target condition (a condition that can't be evaluated lets it in: it is reported) */
export declare function meetsTargetCondition(condition: string, token: TokenOrDocument, context: TargetConditionContext): boolean;
/** The activity's target condition as a filter (the use's workflow, if there is one, gives the chosen creatures), or none */
export declare function activityTargetFilter(activity: Activity | undefined, workflow?: Workflow): TokenFilter | undefined;
