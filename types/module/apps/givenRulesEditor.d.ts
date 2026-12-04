import { type Entry } from "../lib/entries/types.js";
/** The rules a change's value holds; undefined: it is not rules */
export declare function givenRulesOf(value: unknown): Entry[] | undefined;
/** A change's value for the rules: one rule as itself, several as a list */
export declare const givenRulesValue: (rules: Entry[]) => string;
export declare function editGivenRules(currentValue: unknown, effect: ActiveEffect.Implementation): Promise<string | null>;
