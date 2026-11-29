/**
 * Adds midi's completions to macro-autocomplete on its "macro-autocomplete.ready" hook. Core's Macro#executeScript
 * provides actor/token/speaker and spreads the other scope keys (item, activity, workflow...) as top-level variables.
 */
export declare function injectMidiCompletions(): void;
