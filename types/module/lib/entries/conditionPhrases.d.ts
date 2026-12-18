export type SlotValue = string | number | string[];
export interface PhraseOption {
    value: string;
    label: string;
}
export interface ConditionSlot {
    name: string;
    type: "select" | "multiselect" | "number" | "text";
    /** A named option list (the entry editor's lists: damageTypes, creatureTypes...) */
    list?: string;
    options?: readonly PhraseOption[];
    default?: SlotValue;
}
export interface ConditionPhraseDef {
    id: string;
    /** Where the builder lists it: use, target, subject, result, roll, or a module's own */
    group?: string;
    /**
     * Its words, with {name} for each slot. The negative lives in the wording: {is|is not} gives the two forms of its
     * verb ("you {can|can't} see that creature"), which the builder offers in place.
     */
    label: string;
    /** Its words when negated, for a label without the two forms (else "not (…)") */
    negatedLabel?: string;
    /** The expression written, with its slots' places */
    pattern: string;
    /** Older spellings read as this phrase: only where `only` includes "activity" (an activity's or item's own condition, which other modules write) */
    also?: readonly string[];
    /** Where it is offered and read: rule event ids, "activity" for an activity's or item's own condition; everywhere when absent */
    only?: readonly string[];
    slots?: readonly ConditionSlot[];
    /** Read and worded where a condition has it, but not offered: a listed phrase says the same in the usual case */
    unlisted?: boolean;
}
export type ConditionNode = {
    kind: "all" | "any";
    parts: ConditionNode[];
} | {
    kind: "phrase";
    id: string;
    values: Record<string, SlotValue>;
    negated: boolean;
} | {
    kind: "code";
    source: string;
};
/** The builder's model: pieces joined by one of and / or */
export interface ConditionRows {
    joiner: "all" | "any";
    rows: ConditionNode[];
}
/** An expression split at a top-level operator (nothing inside brackets or quotes) */
export declare function splitTop(expression: string, operator: "&&" | "||"): string[];
/** Whether one pair of brackets wraps the whole expression */
export declare function wrapped(expression: string): boolean;
/** An expression as compared: no spacing outside strings, double quotes, `===`, no optional chaining */
export declare function canonical(expression: string): string;
/** An expression read into pieces: phrases where one fits, code where none does */
export declare function parseCondition(expression: string, defs: readonly ConditionPhraseDef[]): ConditionNode;
/** A slot's value to begin with */
export declare function slotDefault(slot: ConditionSlot, options?: readonly PhraseOption[]): SlotValue;
/** The expression a tree stands for */
export declare function buildCondition(node: ConditionNode, defs: readonly ConditionPhraseDef[], nested?: boolean): string;
/** A tree as the builder edits it: pieces under one joiner; a group inside is one piece of code */
export declare function toRows(node: ConditionNode, defs: readonly ConditionPhraseDef[]): ConditionRows;
export declare function fromRows(rows: ConditionRows, defs: readonly ConditionPhraseDef[]): string;
export type ConditionGroup = Extract<ConditionNode, {
    kind: "all" | "any";
}>;
export declare const isGroup: (node: ConditionNode | undefined) => node is ConditionGroup;
/** A tree as the builder edits it: always a group at the top (one piece is a group of one, nothing a group of none) */
export declare function asGroup(node: ConditionNode): ConditionGroup;
/** A tree without what says nothing: empty expressions, groups of none; a group of one is its one piece */
export declare function pruned(node: ConditionNode): ConditionNode | undefined;
export interface ConditionWording {
    and: string;
    or: string;
    /** "not ({condition})" */
    not(words: string): string;
    /** A slot's value in words (an option's label) */
    value(slot: ConditionSlot | undefined, value: string | number): string;
}
/** The two forms of a label's verb: {is|is not} */
export declare const VERB_FORMS: RegExp;
/** A phrase's label for its sense; `own`: whether the wording itself says the negative (else "not (…)" is needed) */
export declare function phraseLabel(def: ConditionPhraseDef, negated: boolean): {
    text: string;
    own: boolean;
};
/** A tree in words; code as written. `known`: whether any piece was put in words */
export declare function conditionWords(node: ConditionNode, defs: readonly ConditionPhraseDef[], wording: ConditionWording, nested?: boolean): {
    text: string;
    known: boolean;
};
/** Whether an expression is one JavaScript can read (`await` allowed): its problem, or undefined */
export declare function conditionProblem(expression: string): string | undefined;
/**
 * Names an expression reads that `known` doesn't have: bare names, not a property after a dot, an object's key, an
 * arrow function's parameter or anything inside a string. For telling an author before it is saved that a name isn't
 * one a condition is given (a slip like `tag.use.kind` for `tags.use.kind`).
 */
export declare function unknownNames(expression: string, known: ReadonlySet<string>): string[];
