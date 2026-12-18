export interface RuleTextOptions {
    /** Spaces per level (default 2) */
    indent?: number;
    /** An object or list that fits in this many characters (with its indent) stays on one line (default 100; Infinity: all on one line) */
    width?: number;
}
/**
 * A value as rule text: plain-name keys without quotes, strings in double quotes, what fits on a line on one line
 * @param value the rule, rules or any part of one (JSON-safe; undefined members are left out, as JSON does)
 * @param options indent and line width
 */
export declare function formatRuleText(value: unknown, options?: RuleTextOptions): string;
/**
 * Rule text read back: strict JSON, or with unquoted keys, single-quoted strings, trailing commas and comments
 * (`//`, `/* *\/`). Throws a SyntaxError naming the line and column, with the character `offset`.
 * @param text the text
 */
export declare function parseRuleText(text: string): unknown;
