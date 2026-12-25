type Fields = foundry.data.fields.DataSchema;
export declare function setOfferedEvents(events: readonly string[] | undefined): void;
/**
 * A choice's fields: an entry's `choose` (which adds `keep` and `if`) and the `ask` action (which adds its `id`) share
 * them, so a choice asked as a rule is taken and one asked by an action offer the same
 */
export declare function choiceFields(): Fields;
/** The fields of an entry itself */
export declare function entryFields(): Fields;
/** One who: whose events (this use, self, origin) or someone near */
export declare function whoFields(): Fields;
/**
 * An action's fields: its model's, the condition every action may have (before its label, else last), and what
 * extensions add (each a group under its id; one named as a field of the model is left out)
 */
export declare function actionFields(type: unknown): Fields | undefined;
/**
 * What in a document's rules its schema can't hold: a rule that is not one, an action of no registered type, a value
 * its field can't show, a creature's data read without naming the creature and a name a rule's data does not have
 * (MidiQOL.entries.problems). Keys a model doesn't name are a module's own and are not reported.
 * @param entries the document's stored rules: a list; undefined or null has no problems
 * @param settings the document's settings (its `flags.midi-qol.configSpec`, or the item): a setting text a rule's data
 *   evaluates is read too, each default and byCreature value
 */
export declare function ruleProblems(entries: unknown, settings?: unknown): string[];
export {};
