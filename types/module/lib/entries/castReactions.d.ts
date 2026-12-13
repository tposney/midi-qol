import { Workflow } from "../../Workflow.js";
export declare const REACTION_CAST = "reactioncast";
/**
 * Runs `ask` with the view findable by the reactions it asks
 * @param view the use seen as a spell's casting
 * @param ask what asks the reactions
 */
export declare function withCastView(view: Workflow, ask: () => Promise<void>): Promise<void>;
/** After a spell's preamble: the creatures with an isCast reaction for creatures within its reach that reaches it */
export declare function offerCastReactions(workflow: Workflow): Promise<void>;
export declare function registerCastReactions(): void;
