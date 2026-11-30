/** Adds the events to the type's triggers; the returned function takes them off again */
export declare function registerTriggers(type: string, eventIds: readonly string[]): () => void;
/** The events offered for a type */
export declare function triggersFor(type: string): Set<string>;
/** What a rule's home is on: its actor's type (none: every actor), or its object's */
export declare function triggerTypeOf(document: unknown): string;
