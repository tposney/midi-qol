import type { Workflow } from "../../Workflow.js";
/**
 * Whether the creature's rules refuse a condition it is about to be given (gainingCondition: an `abort`). Asked by a
 * use's effects and statuses and by a rule's `effect` action; a condition given any other way is not asked about.
 * @param source the creature giving it
 */
export declare function refusesCondition(actor: Actor.Implementation, status: string, source?: Actor.Implementation | null): Promise<boolean>;
/** Whether the rules of an effect that gives the creature the condition refuse its ending (losingCondition: an `abort`) */
export declare function keepsCondition(actor: Actor.Implementation, status: string): Promise<boolean>;
/** The use damaged a target: the user's dealsDamage, once per use */
export declare function raiseDealsDamage(workflow: Workflow, target: TokenDocument.Implementation | undefined): Promise<void>;
export declare function registerBearerEvents(): void;
