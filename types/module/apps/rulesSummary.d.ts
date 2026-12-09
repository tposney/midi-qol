import { type EntryDocument } from "../lib/entries/homes.js";
import { type RulesGroup } from "../lib/entries/rulesSummary.js";
/** A rule of the summary: what holds it, its id */
export type RuleAt = {
    uuid: string;
    id: string;
};
type Open = (holders: string[], rule?: RuleAt) => void;
/** The rules of a document in words, read-only; the button or a rule opens where they are edited: drawn into the system's sheets */
export declare function rulesSummaryElement(groups: RulesGroup[], open: Open): HTMLElement;
/**
 * Into each of the sheet's listed tabs (the first that exists: sheets differ), else the end of its content; redrawn
 * each render. `always`: drawn with no rules too (the item sheet's own tab)
 */
export declare function drawRulesSummary(root: HTMLElement, places: {
    selector: string;
    groups: RulesGroup[];
    always?: boolean;
}[], open: Open): void;
/** A sheet the summary is drawn in: where it is, and how to leave it */
export interface RulesSheet {
    element?: HTMLElement;
    position: {
        left?: number | null;
        top?: number | null;
        width?: number | null;
    };
    close(): Promise<unknown>;
    changeTab?(tab: string, group: string): void;
}
/** `holders`: what holds the rules the summary shows (uuids: the item, activities, effects), in its order; `rule`: the one clicked */
type RulesOpener = (sheet: RulesSheet, document: EntryDocument, holders: string[], rule?: RuleAt) => void;
/** What the summary's button opens, in place of midi's rules form; the returned function puts midi's back */
export declare function setRulesOpener(open: RulesOpener): () => void;
/** What the item sheet's Midi rules tab shows in place of the summary: drawn into the tab each render */
type RulesTabView = (item: Item.Implementation, tab: HTMLElement, sheet: RulesSheet) => void | Promise<void>;
/** The item sheet's Midi rules tab drawn by `view` (the editor's automation view); the returned function puts midi's summary back */
export declare function setRulesTabView(view: RulesTabView): () => void;
/** The document's rules in words on the system's sheets, which have no place for them: an item's by its activities and by its effects */
export declare function registerRulesSummary(): void;
export {};
