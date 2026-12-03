export interface ReactionTrigger {
    /** midi's name where it asks (askReactionsStep / doReactions) */
    type: string;
    /** What a reaction condition reads as `reaction` */
    label: string;
    /** Lang key of the prompt's flavour */
    prompt: string;
    /** The inline step's name after `midi-qol.reaction.` (asked inside a use, so the use's flow can change it) */
    step?: string;
    /** The rule event raised where it is asked */
    event?: string;
    /** Asked only of a creature with a reaction whose condition names the label (Workflow#askNamedReaction): no prompt, and no work, for the others */
    named?: boolean;
}
export declare const REACTION_TRIGGERS: readonly ReactionTrigger[];
export declare const reactionTrigger: (type: string) => ReactionTrigger | undefined;
/** What a reaction's condition reads as `reaction` for a type; a type midi doesn't know (a module's own) reads as itself */
export declare const reactionLabelOf: (type: string) => string;
/** type → { prompt, triggerLabel } */
export declare const reactionTypeTable: () => Record<string, {
    prompt: string;
    triggerLabel: string;
}>;
/** type → inline step id */
export declare const reactionStepTable: () => Record<string, string>;
/** type → rule event */
export declare const reactionEventTable: () => Record<string, string>;
export declare const reactionLabels: () => string[];
/** Labels that were spelled otherwise: still understood in a reaction's condition, with a warning */
export declare const DEPRECATED_REACTION_LABELS: Readonly<Record<string, string>>;
/** A reaction condition with its old label spellings (as quoted strings) made current; `replaced`: the old ones it had */
export declare function currentReactionCondition(condition: string): {
    condition: string;
    replaced: string[];
};
