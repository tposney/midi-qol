/**
 * Adds the events to the type's triggers; the returned function takes them off again
 * @param type what the rule is on: `actor.<actor type>`, `object.<kind>`, or the bare `actor` / `object`
 * @param eventIds ids of the events to offer for it
 */
export declare function registerTriggers(type: string, eventIds: readonly string[]): () => void;
/**
 * The events offered for a type
 * @param type what the rule is on, as given to registerTriggers; its kind's and (for a bare kind) its types' lists count too
 */
export declare function triggersFor(type: string): Set<string>;
/** What a rule's home is on: its actor's type (none: every actor), or its object's */
export declare function triggerTypeOf(document: unknown): string;
