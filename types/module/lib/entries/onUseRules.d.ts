export interface OnUseLine {
    macroName: string;
    option: string;
}
type Action = {
    type: string;
    [key: string]: unknown;
};
export interface OnUseRule {
    id: string;
    on: string | string[];
    who: {
        is: "this" | "self";
    };
    do: Action[];
}
export interface OnUseConversion {
    rules: OnUseRule[];
    problems: string[]; /** The lines (by index) the rules stand for; the others stay in the table */
    converted: number[];
}
export interface OnUsePasses {
    use: readonly string[];
    target: readonly string[]; /** Old target pass names and what they are now */
    renamed?: Readonly<Record<string, string>>;
}
export declare const ON_USE_RULE = "onUse.";
/** The event a use's own lines run at, where its on-use macros always ran: onUse.<pass>, onUse.target.<pass> */
export declare const ON_USE_EVENT = "onUse.";
/** One line as a rule at `on`: its macro told `tag` and `pass` */
export declare function lineRule(index: number, name: string, on: string | string[], who: "this" | "self", tag: string, pass?: string): OnUseRule;
/**
 * The rules for a table. `home`: an item's table is about uses of the item; an actor's about any use by the creature
 * (its use passes) or of it (its target passes). A blank macro name is the item's own macro, as in the table.
 */
export declare function onUseRules(lines: readonly OnUseLine[], passes: OnUsePasses, home: "item" | "actor"): OnUseConversion;
/** The table's text for these lines, as it is stored */
export declare function onUseText(lines: readonly OnUseLine[]): string;
/** The table's lines from its stored text: "[pass]macro,[pass]macro"; no pass is postActiveEffects */
export declare function onUseLines(text: string): OnUseLine[];
export {};
