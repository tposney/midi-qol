import { type OnUseLine, type OnUseRule } from "./onUseRules.js";
/** The item's stored table, line by line */
export declare function onUseLinesOf(item: Item.Implementation): OnUseLine[];
export declare const onUseLineCount: (item: Item.Implementation) => number;
/** The rules the item's lines would become (ids clear of its own rules'), what stays, and why */
export declare function onUseConversion(item: Item.Implementation): {
    entries: OnUseRule[];
    problems: string[];
    remaining: OnUseLine[];
};
/** The lines replaced by rules: the rules added to the item's own, the table left with what couldn't be said */
export declare function convertOnUse(item: Item.Implementation): Promise<{
    converted: number;
    problems: string[];
}>;
export interface FromOnUse {
    rules: OnUseRule[];
    /** The lines that can't be said as rules, and why */
    problems: string[];
    /** An effect change that gives the rules: to the effect's creature, or an enchantment's item; its value rule text, as the effect sheet writes it */
    change: {
        key: string;
        type: "add";
        value: string;
    };
}
/**
 * On-use macro text as the rules that say the same (MidiQOL.entries.fromOnUse), for a module moving off
 * `flags.midi-qol.onUseMacroName`. `text`: a table ("[pass]macro,[pass]macro") or an effect change's value
 * ("macro, pass"). `home`: "item" (the default for a table): rules about uses of the item they are stored on;
 * "actor" (the default for a change's value): about the creature that has them, its uses and what is done to it.
 * `id`: the rules' ids (`<id>`, `<id>.1`...), to keep them apart from another effect's on the same creature.
 * @param text the on-use macro text: a table, or an effect change's value
 * @param options `home`: "item" or "actor", what the rules are about; `id`: the base of the rules' ids
 */
export declare function rulesFromOnUse(text: string, options?: {
    home?: "item" | "actor";
    id?: string;
}): FromOnUse;
