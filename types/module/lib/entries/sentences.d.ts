import { type TemplatePiece } from "./sentenceTemplates.js";
import type { Entry, EntryAction, EntryHome, EntryWho } from "./types.js";
export type PartKind = "when" | "who" | "what";
export interface SentencePart {
    text: string;
    kind?: PartKind;
    focus?: string;
    code?: boolean;
}
export interface SentenceLine {
    indent: number;
    parts: SentencePart[];
}
export interface EntrySentence {
    lines: SentenceLine[];
    options: string;
}
/** What a sentence needs to know of where the entry lives */
export interface SentenceContext {
    home: EntryHome;
    /** The item's activities, to name one by its id */
    activities?: {
        id: string;
        name?: string;
        identifier?: string;
    }[];
    /** The item's effects, to name one by its id */
    effects?: {
        id: string;
        name?: string;
    }[];
    /** The document a condition's named lists are drawn from (the item's own choices) */
    parent?: Actor | Item | null;
}
/** The conditions offered as ready-made (the form's "add a common condition"): the phrases with nothing to fill */
export declare function conditionPresets(): {
    value: string;
    label: string;
}[];
/** A condition in words where midi knows any of it, else as written */
export declare function conditionInWords(expression: string): string;
/** A formula's midi references in words ("@entry.origin.dc" → "the caster's save DC") */
export declare function friendlyFormula(formula: unknown): string;
/** The trigger of one event for a who: "the bearer is hit", "this activity's use hits" */
export declare function triggerText(eventId: string, who: EntryWho | undefined, home: EntryHome): string;
/** A choice's name for the sentence: its label after any "<feature>: " prefix */
export declare function choiceName(label: unknown): string | undefined;
/** An action's template (sentenceTemplates.ts), where its type has one */
export declare function templateOf(action: Record<string, unknown>): TemplatePiece[] | undefined;
/** What one action does, in words (inside an entry: entrySentence sets whose words these are) */
export declare function actionText(action: EntryAction, context: SentenceContext): string;
/**
 * Whose words a rule's sentences are (who "self" is, whether it runs at a use's events, what its own choice is called):
 * set before its actions are worded. entrySentence sets it; a view wording a rule's actions one at a time (actionText)
 * sets it for that rule first.
 */
export declare function sentenceScope(entry: {
    id?: unknown;
    on?: unknown;
    choose?: unknown;
}, context: SentenceContext): string[];
/** An entry as a sentence */
export declare function entrySentence(entry: Entry, context: SentenceContext): EntrySentence;
/** A trigger the picker offers; `if`: a condition the trigger brings with it (a vocabulary's term) */
export interface TriggerChoice {
    event: string;
    who?: string;
    if?: string;
    label: string;
}
/** `advanced`: listed apart, after the others; `select`: one list to choose from (a long run of similar points) */
export interface TriggerGroup {
    label: string;
    choices: TriggerChoice[];
    advanced?: boolean;
    select?: boolean;
}
/** The triggers the picker offers where an entry lives: groups of (event, who) by what an author looks for */
export declare function triggerGroups(home: EntryHome, registered: readonly string[]): TriggerGroup[];
