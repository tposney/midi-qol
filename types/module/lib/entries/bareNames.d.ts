/** The creatures a rule names */
export declare const CREATURE_NAMES: readonly string[];
/**
 * What a rule's data holds at its top level beside the creatures: the use's, the rule's and the event's, and the
 * globals. Helper functions and what an action adds for its own values (a choice's `option`) are not creature keys, so
 * they need no listing here; a name in this list is the rule's even where a creature's roll data has one (`rolls`).
 */
export declare const RULE_NAMES: readonly string[];
/** The helpers every rule's data has beside the condition helpers (conditionData.ts entryConditionExtras) */
export declare const RULE_HELPERS: readonly string[];
/** What `entry` has: nothing else */
export declare const ENTRY_NAMES: readonly string[];
/** What a creature's view has beside its roll data; `target` the use's results for it, `origin` the applying use, `self` its economy */
export declare const VIEW_NAMES: readonly string[];
/** Set on a rule's data (a symbol: copied with the data): tells of a problem met as the rule runs (engine.ts) */
export declare const RULE_REPORT: unique symbol;
export type RuleReport = (kind: "throws" | "missing", reference: string, detail?: string) => void;
/** The report of the rule whose data this is: none for data that is not a rule's */
export declare const ruleReportOf: (data: unknown) => RuleReport | undefined;
/** dnd5e's creatures' roll data keys (with DAE's and midi's): for reading a rule where no creature is at hand; a rule that runs is read by its bearer's */
export declare const DEFAULT_CREATURE_KEYS: readonly string[];
/** A creature's own that is not in its roll data, and the user's identifiers: never bare in a rule either */
export declare const CREATURE_ONLY_NAMES: readonly string[];
/** A formula's `@name.path` references, each as its names */
export declare function formulaRefs(text: string): string[][];
/**
 * Where a path leaves what a value has: the index of the first name it lacks, -1 when it has them all. A name that is
 * there with no value (null, undefined) is not missing, nor is anything under it or under a Map or a plain value.
 */
export declare function missingAt(value: unknown, path: readonly string[]): number;
/** The heads of a formula's `@name.path` references */
export declare function formulaHeads(text: string): string[];
/**
 * The names a condition reads from its data: the head of each `@name.path`, and each identifier standing alone or
 * heading a member chain. Not a string's content, a member after a dot, an object literal's key, an arrow function's
 * parameter or a JavaScript keyword or global.
 */
export declare function conditionHeads(text: string): string[];
/**
 * A condition or formula with the names it reads renamed: `rename` gives what a name is written as (undefined: as it is)
 * @param text the condition or formula
 * @param condition whether it is a condition (its bare identifiers are names too) or a formula (`@name` only)
 */
export declare function renameHeads(text: string, condition: boolean, rename: (name: string, ref: boolean) => string | undefined): string;
export interface RuleRead {
    at: string;
    name: string; /** Written `@name` */
    ref: boolean; /** The name after it (`entry.origin`) */
    next?: string;
}
/** Whether a field holds a condition; undefined: by the rule format's own condition fields */
type IsCondition = (key: string, holder: Record<string, unknown>) => boolean | undefined;
/** The names a text reads: a condition's, or a formula's `@name` references */
export declare function textReads(text: string, condition: boolean, at: string): RuleRead[];
/**
 * Every name a rule's texts read from its data: each condition at every level, each formula-like field, every nested
 * action list and branch
 * @param rule the rule as stored
 * @param isCondition whether a field holds a condition (undefined: by the rule format's own condition fields)
 */
export declare function ruleReads(rule: unknown, isCondition?: IsCondition): RuleRead[];
/** A rule's formula texts with where each is (an action's own, as it runs: a field a setting filled is its formula) */
export declare function formulaTexts(rule: unknown, isCondition?: IsCondition): {
    text: string;
    at: string;
}[];
export interface SettingUse {
    key: string;
    at: string; /** Its text is read as a condition */
    condition: boolean;
}
/**
 * The settings whose text a rule's data evaluates: one a field names whole (`formula: "@config.formula"`: the field
 * takes the setting's value, namedValues.ts) and one a condition names with `@` (its text goes into the condition).
 * Not `config.key` read as a value, nor `@config.key` inside a longer formula (its text is not evaluated).
 */
export declare function settingUses(rule: unknown, isCondition?: IsCondition): SettingUse[];
export interface BareName extends RuleRead {
    instead: string;
}
/** What a bare creature name is written as in a rule */
export declare function insteadOf(name: string, ref?: boolean): string;
/** The creature names among what is read, each once for a field */
export declare function bareAmong(reads: readonly RuleRead[], creatureKeys: Iterable<string>): BareName[];
/**
 * The creature names a rule reads bare
 * @param rule the rule as stored
 * @param creatureKeys the keys of a creature's roll data (the rule's bearer's)
 * @param isCondition whether a field holds a condition (ruleReads)
 */
export declare function bareCreatureNames(rule: unknown, creatureKeys: Iterable<string>, isCondition?: IsCondition): BareName[];
/**
 * The names among what is read that a rule's data does not have: a name at the top level that is none of the rule's
 * (`sefl.prof`, `@entry_item.uses`), and a name under `entry` that `entry` lacks (`entry.origin`). Each once for a
 * field, as it is written (`sefl`, `entry.origin`). A creature's name read bare is not one of these (bareAmong).
 * @param known whether the data has a top-level name (the rule's names and the creatures are known here)
 */
export declare function unknownAmong(reads: readonly RuleRead[], known: (name: string) => boolean): RuleRead[];
interface NameTree<T> {
    children?: Record<string, T>;
}
/**
 * A rule's names from a condition's (the condition editor's completions): no creature's name at the root, and the
 * creature's tree under each creature (`self.attributes`, `target.items`); `entry.item` the rule's own item
 * @param root a condition's names, by name
 * @param creature a creature's own tree: its roll data's and its items'
 * @param dropped names a rule's data lacks beside a creature's (deprecated names, an activity's `reaction`)
 */
export declare function ruleNameTree<T extends NameTree<T>>(root: Record<string, T>, creature: Record<string, T>, dropped?: Iterable<string>): Record<string, T>;
export {};
