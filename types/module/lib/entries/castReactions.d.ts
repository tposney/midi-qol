import { Workflow } from "../../Workflow.js";
export declare const REACTION_CAST = "reactioncast";
/** After a spell's preamble: the creatures with an isCast reaction for creatures within its reach that reaches it */
export declare function offerCastReactions(workflow: Workflow): Promise<void>;
export declare function registerCastReactions(): void;
