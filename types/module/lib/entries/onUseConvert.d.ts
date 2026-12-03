import { type OnUseLine, type OnUseRule } from "./onUseRules.js";
type Holder = Item.Implementation | Actor.Implementation;
/** The item's stored table, line by line */
export declare function onUseLinesOf(holder: Holder): OnUseLine[];
export declare const onUseLineCount: (holder: Holder) => number;
/** The rules the item's lines would become (ids clear of its own rules'), what stays, and why */
export declare function onUseConversion(holder: Holder): {
    entries: OnUseRule[];
    problems: string[];
    remaining: OnUseLine[];
};
/** The lines replaced by rules: the rules added to the item's own, the table left with what couldn't be said */
export declare function convertOnUse(holder: Holder): Promise<{
    converted: number;
    problems: string[];
}>;
export {};
