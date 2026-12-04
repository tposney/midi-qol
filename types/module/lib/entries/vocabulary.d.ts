import { type ActionSentence, type EventWording } from "./engine.js";
import { type Recipe } from "./recipes.js";
import { type ActionExtension, type ActionFormHints } from "./actionExtensions.js";
import type { Entry, EntryAction, EntryHome } from "./types.js";
export interface VocabularyFact {
    /** Its name under `tags`: "use.summons" */
    name: string;
    /** Its words as a condition; {is|is not} for its two forms */
    label?: string;
    /** The expression it stands for, read against the condition's own data */
    value: string;
    /** Where the condition builder lists it; its name's first part when that is use, target or result */
    group?: string;
    /** About one target (else: whether its expression mentions `target`) */
    perTarget?: boolean;
}
export interface VocabularyTrigger {
    /** Namespaced: "my-module.summons" */
    id: string;
    /** Its words after "When" */
    when: string;
    /** Its words leading a step of a use ("as it summons") */
    step?: string;
    /** The event it is raised at */
    of: string;
    who?: string;
    if?: string;
    /** Where it is offered (item, activity, effect); everywhere when not given */
    homes?: EntryHome[];
}
export interface VocabularyVerb {
    /** Namespaced: "my-module.shove" */
    id: string;
    /** Its words, with {name} for each place */
    label: string;
    /** Its actions; a value that is "{name}" is a place */
    do: EntryAction[];
    /** Its places' values when it is first added */
    slots?: Record<string, string | number | boolean>;
}
export interface Vocabulary {
    label?: string;
    facts?: VocabularyFact[];
    triggers?: VocabularyTrigger[];
    verbs?: VocabularyVerb[];
    /** Fields added to actions (actionExtensions.ts); `id` where their values are kept, the vocabulary's source when not given */
    fields?: (Omit<ActionExtension, "id"> & {
        id?: string;
    })[];
    /** Actions' sentences reworded: `<action type>.<template name>` → a lang key or text */
    templates?: Record<string, string>;
    /** Which of an action's fields the form keeps under "More", by action type */
    form?: Record<string, ActionFormHints>;
    /** Choices added to named option lists: list → value → label (a lang key or text), or the values */
    options?: Record<string, Record<string, string> | string[]>;
    /** Whole rules to start from: `entry` the rule (without its id) as data, or made for where it is added */
    recipes?: readonly VocabularyRecipe[];
}
export interface VocabularyRecipe extends Omit<Recipe, "entry" | "homes"> {
    /** Where it is offered; everywhere when not given */
    homes?: readonly EntryHome[];
    entry: Omit<Entry, "id"> | Recipe["entry"];
}
/** What needs code beside the data: registered by a call, not read from a file */
export interface CodeVocabulary extends Vocabulary {
    /** Its events' words, picker group and what each is about, by event id (the events themselves: registerEvent) */
    events?: Readonly<Record<string, EventWording>>;
    /** Its actions' sentences, by action key (the actions themselves: registerAction) */
    actions?: Readonly<Record<string, ActionSentence>>;
}
export interface LoadedVocabulary {
    source: string;
    label: string;
    facts: string[];
    triggers: string[];
    verbs: string[];
    fields: string[];
    templates: string[];
    problems: string[];
    events?: number;
    actions?: number;
    recipes?: number;
}
export declare const VOCABULARY_SETTING = "Vocabulary";
/** A vocabulary's terms registered, replacing what its source gave before */
export declare function loadVocabulary(source: string, vocabulary: unknown, label?: string): LoadedVocabulary;
/**
 * A module's vocabulary in one call (MidiQOL.entries.registerVocabulary): the data a file can hold, and what needs
 * code. midi's own goes through here (midiVocabulary.ts).
 * @param source who gives it (a module's id); registering again replaces what the source gave before
 * @param vocabulary its facts, triggers, verbs, fields, templates, form hints, options and recipes, and its events' and actions' words
 * @param label the vocabulary's name as shown; the source when not given, the vocabulary's own `label` over both
 */
export declare function registerVocabulary(source: string, vocabulary: CodeVocabulary, label?: string): LoadedVocabulary;
export declare function unloadVocabulary(source: string): void;
/** The vocabularies loaded, with what each adds and what was wrong with it (the TroubleShooter) */
export declare function loadedVocabularies(): LoadedVocabulary[];
export interface VocabularyTermRow {
    kind: "fact" | "trigger" | "verb";
    id: string;
    words: string;
    stands: string;
    source: string;
    from: string;
    world: boolean;
}
/** Every loaded term, and what was wrong with each vocabulary (the TroubleShooter) */
export declare function vocabularyReport(): {
    terms: VocabularyTermRow[];
    problems: {
        from: string;
        problem: string;
    }[];
    sources: {
        from: string;
        events: number;
        actions: number;
        recipes: number;
        terms: number;
    }[];
};
/** A term taken out of the world's vocabulary */
export declare function removeWorldTerm(kind: VocabularyTermRow["kind"], id: string): Promise<void>;
/** A name for a world term from its words: "the target is an orc" → "theTargetIsAnOrc" */
export declare function termName(words: string): string;
/** A term added to the world's vocabulary (the GM's "name this"); one of the same name or id is replaced */
export declare function addWorldTerm(term: {
    fact: VocabularyFact;
} | {
    trigger: VocabularyTrigger;
} | {
    verb: VocabularyVerb;
}): Promise<void>;
/** The words a GM gives something they name; undefined when they give none */
export declare function askTermWords(title: string, hint: string): Promise<string | undefined>;
export declare function registerVocabularySetting(): void;
/** Every active module's vocabulary (its manifest's `flags.midi-qol.vocabulary`), then the world's */
export declare function loadVocabularies(): Promise<void>;
