import { type Entry } from "./types.js";
export declare const ENTRIES_KEY = "flags.midi-qol.entries";
/** A change's value for the rules, as rule text (what the effect sheet's editor shows and writes): one rule as itself, several as a list */
export declare const givenRulesValue: (rules: readonly unknown[]) => string;
/** The effect whose change gave the rule */
export declare const entryGiver: (entry: Entry) => ActiveEffect.Implementation | undefined;
/** A copy of a rule (its who as the engine names it) was given by the effect that gave the rule */
export declare function sameGiver(entry: Entry, copy: Entry): Entry;
/** The rules an effect's changes give */
export declare function effectGivenEntries(effect: ActiveEffect.Implementation): Entry[];
/** The document's prepared rules: its stored ones, then those its applying effects give */
export declare function prepareGivenEntries(document: Actor.Implementation | Item.Implementation, effects: Iterable<ActiveEffect.Implementation>): void;
