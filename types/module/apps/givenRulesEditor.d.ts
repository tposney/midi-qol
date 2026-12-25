import { type Entry } from "../lib/entries/types.js";
/** The rules a change's value holds; undefined: it is not rules */
export declare function givenRulesOf(value: unknown): Entry[] | undefined;
export declare function editGivenRules(currentValue: unknown, effect: ActiveEffect.Implementation): Promise<string | null>;
