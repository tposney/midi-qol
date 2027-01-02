export declare const isNamedValue: (value: unknown) => value is string;
/**
 * What a value names, read from the rule's condition data (`config`, `choices`); anything else as it is
 * @param data the condition data
 * @param value a field's value
 */
export declare function namedValue(data: Record<string, unknown>, value: unknown): unknown;
/**
 * A formula or an effect change's value with the numbers the rule has (`@rolls.<as>`, `@counts.<name>`,
 * `@taken.<type>`, `@scaling.increase` / `.value`: its own scaled cost's, else the use's) in place; one it has no
 * number for is left as written
 * @param text the formula or value
 * @param data the rule's condition data
 */
export declare function withRuleValues(text: string, data: Record<string, unknown>): string;
/**
 * An effect change's value with the use's choices in place (`@choices.<id>`: a chosen damage type, Hallow's
 * Resistance); a choice that isn't text or a number is left as written
 * @param text the change's value
 * @param data the rule's condition data
 */
export declare function withChoiceValues(text: string, data: Record<string, unknown>): string;
/**
 * An action with each value it names in place: a field that names one takes it (nothing chosen or set: the field is
 * left out), a list's item that names one takes its value or values. The action itself is not changed.
 * @param action the action as stored
 * @param data the rule's condition data
 * @param formulaOf which fields are formulas: "text" takes a number as its text, "numeric" as the number
 */
export declare function withNamedValues<T extends Record<string, unknown>>(action: T, data: Record<string, unknown>, formulaOf?: (key: string) => "text" | "numeric" | undefined): T;
