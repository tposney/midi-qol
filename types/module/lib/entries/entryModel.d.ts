type Fields = foundry.data.fields.DataSchema;
export declare function setOfferedEvents(events: readonly string[] | undefined): void;
/** The fields of an entry itself */
export declare function entryFields(): Fields;
/** One who: whose events (this use, self, origin) or someone near */
export declare function whoFields(): Fields;
/** An action's fields: its model's, and the condition every action may have (before its label, else last) */
export declare function actionFields(type: unknown): Fields | undefined;
/**
 * What in a document's rules its schema can't hold: a rule that is not one, an action of no registered type, a value
 * its field can't show (MidiQOL.entries.problems). Keys a model doesn't name are a module's own and are not reported.
 */
export declare function ruleProblems(entries: unknown): string[];
export {};
