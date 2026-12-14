import type { Activity } from "../../../globals.js";
export interface RulesGroup {
    label: string; /** What holds these rules (the item, an activity, an effect) */
    uuid: string;
    effect: boolean;
    rules: {
        id: string;
        lines: {
            indent: number;
            text: string;
        }[];
        options: string;
    }[];
}
/**
 * An item's entries grouped by what holds them (the item, each activity, each effect and enchantment), an activity's or
 * an effect's own, a module's object's. A registered rule's or overlay's count as the document's; an enchantment not yet applied (the
 * enchanting item's own copy) is read from its flags, as it will be once applied.
 */
export declare function rulesInWords(document: Item.Implementation | ActiveEffect.Implementation | Activity | foundry.abstract.Document.Any): RulesGroup[];
/** A module's document's entries (an object's rules) in words: one line per rule */
export declare function documentRulesInWords(document: foundry.abstract.Document.Any): string[];
