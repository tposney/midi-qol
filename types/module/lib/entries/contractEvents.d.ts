import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import { type EventContext } from "./engine.js";
export declare const POINT_EVENT = "point:";
export declare const FACT_EVENT = "fact:";
/** Where rules already sit at a use's points (steps/usePoints.ts USE_ORDER.rules): after the on-use macros, before hooks */
export declare const RULES_AT_POINT = 300;
interface PointContext {
    workflow?: Workflow;
    actor?: Actor.Implementation;
    activity?: Activity;
    item?: Item.Implementation;
    target?: TokenDocument.Implementation;
}
/** The rule event's context from a point's: its creature (a target point's is the target), the use it is in */
export declare function pointEventContext(eventId: string, context: PointContext): EventContext | undefined;
/** The rule event's context from a fact's payload: the creature it names, the payload as `event` */
export declare function factEventContext(payload: Readonly<Record<string, unknown>>, placed: boolean): EventContext | undefined;
/** Rules naming a point or fact get midi's handler there; called again at ready for those declared since (a module's) */
export declare function bridgeContractEvents(): void;
export {};
