import type { Entry, EntryAction, EntryHome } from "./types.js";
import type { ActionWords } from "./engine.js";
import type { SentenceContext, TriggerGroup } from "./sentences.js";
import type { Recipe } from "./recipes.js";
import type { ConditionPhraseDef } from "./conditionPhrases.js";
export interface FieldOption {
    value: string;
    label: string;
}
export interface EntryWordingContributor {
    /** An action in words, or undefined to leave it to others */
    action?(action: EntryAction, key: string | undefined, context: SentenceContext): string | undefined;
    /** An event in words; `subject` is who it happens to, already worded ("the bearer", "this activity") */
    event?(eventId: string, subject: string, home: EntryHome): string | undefined;
    /** Verbs: named runs of actions (a vocabulary's), offered where an action is chosen and read back by name */
    verbs?(): readonly VerbTerm[];
    /** Condition phrases: known shapes of condition, worded, with places to fill */
    conditions?(): readonly ConditionPhraseDef[];
}
/** An entry's trigger read as a named term: its words, its step lead-in, and what of the entry's condition it doesn't say */
export interface RecognisedTrigger {
    label: string;
    step?: string;
    rest: string;
}
export interface VerbTerm {
    id: string;
    /** In the list of what an action can be */
    label: string;
    /** Its actions, with its places at their defaults */
    make(): EntryAction[];
    /** The actions from `at` on read as this verb: its words and how many actions it says */
    read(actions: readonly EntryAction[], at: number, words: ActionWords): {
        text: string;
        count: number;
    } | undefined;
}
export interface EntryTriggersContributor {
    groups(home: EntryHome, registered: readonly string[]): readonly TriggerGroup[];
    /** A term that says the entry's event, who and part of its condition at once (a vocabulary's trigger) */
    recognise?(entry: Entry, home: EntryHome): RecognisedTrigger | undefined;
}
/** What a list is asked for: the document whose rules are being edited, when the asker has one */
export interface EntryOptionsContext {
    parent?: Actor | Item | null;
}
export interface EntryOptionsContributor {
    lists(context?: EntryOptionsContext): Record<string, readonly FieldOption[]>;
}
export interface EntryRecipesContributor {
    recipes(home: EntryHome): readonly Recipe[];
}
declare module "../../api/services.js" {
    interface MidiServices {
        entryWording: EntryWordingContributor;
        entryTriggers: EntryTriggersContributor;
        entryOptions: EntryOptionsContributor;
        entryRecipes: EntryRecipesContributor;
    }
}
export declare function defineEntryServices(): void;
/** Each contributor asked in turn (highest priority first); a failing one is reported and skipped */
export declare function ask<P, R>(serviceId: string, call: (provider: P) => R | undefined): {
    id: string;
    result: R;
}[];
export declare function contributedActionText(action: EntryAction, key: string | undefined, context: SentenceContext): string | undefined;
export declare function contributedEventText(eventId: string, subject: string, home: EntryHome): string | undefined;
/**
 * Every contributor's condition phrases (the first of an id kept); the same array while they are the same. `scope`:
 * where the condition is, a rule's event ids or ["activity"] (an activity's or item's own condition): phrases only for
 * other places are left out, and older spellings (`also`) are read only in an activity's. No scope: all of them.
 */
export declare function conditionPhraseDefs(scope?: readonly string[]): ConditionPhraseDef[];
export declare function verbTerms(): VerbTerm[];
export declare function recognisedTrigger(entry: Entry, home: EntryHome): RecognisedTrigger | undefined;
export declare function contributedTriggerGroups(home: EntryHome, registered: readonly string[]): TriggerGroup[];
/**
 * A named list: every contributor's values, the first label for a value kept
 * @param listId the list's name (damageTypes, a module's own)
 * @param context the document being edited, for lists that depend on it
 */
export declare function optionList(listId: string, context?: EntryOptionsContext): FieldOption[];
export declare function contributedRecipes(home: EntryHome): Recipe[];
/** A sweep now (a test that has just made a creature); resolves with what is stored when it ends */
export declare const refreshCreatureKinds: () => Promise<string[]>;
/** midi's own contributors: dnd5e's lists and statuses */
export declare function registerMidiEntryContributors(): void;
