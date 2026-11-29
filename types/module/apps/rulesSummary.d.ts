import type { RulesGroup } from "../lib/entries/rulesSummary.js";
/** The rules of a document in words, read-only, with a way to the events view: drawn into the system's sheets */
export declare function rulesSummaryElement(groups: RulesGroup[], open: () => void): HTMLElement;
/** Into each of the sheet's listed tabs (the first that exists: sheets differ), else the end of its content; redrawn each render */
export declare function drawRulesSummary(root: HTMLElement, places: {
    selector: string;
    groups: RulesGroup[];
}[], open: () => void): void;
