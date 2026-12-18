/** Whether the creature has words at all (else it is an entry's own choice of targets) */
export declare function knownCreature(id: string): boolean;
export declare function creatureLabel(id: string, data?: Record<string, unknown>): string;
export declare function creatureSentence(id: string, data?: Record<string, unknown>): string;
/** Another form of its words: "use" (a use by it), "useActivity", "reach", "feet", "named" */
export declare function creatureForm(id: string, form: string, data?: Record<string, unknown>): string;
/**
 * Its words at a rule's events: its own words at them (`.at.<event>`) when every event has the same, else its sentence
 * @param events the rule's events (its `on`)
 */
export declare function creatureAt(id: string, events: readonly string[], data?: Record<string, unknown>): string;
