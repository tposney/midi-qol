import { type EntryDocument } from "../lib/entries/homes.js";
import { type RulesGroup } from "../lib/entries/rulesSummary.js";
/** A rule of the summary: what holds it, its id */
export type RuleAt = {
    uuid: string;
    id: string;
};
type Open = (rule?: RuleAt) => void;
/** The rules of a document in words, read-only; Edit, or a rule, opens where they are edited: drawn into the document's sheets */
export declare function rulesSummaryElement(groups: RulesGroup[], open: Open): HTMLElement;
/** What holds rules: an item, an effect, an activity, a module's object */
type Ruled = EntryDocument & {
    uuid: string;
};
type RulesOpener = (document: Ruled, rule?: RuleAt) => void;
/**
 * What the Midi rules tab's Edit opens, in place of midi's rules form (the editor module's window); the returned
 * function puts midi's back. One window per document: asked again, the opener brings its window to the front.
 */
export declare function setRulesOpener(open: RulesOpener): () => void;
type TabbedApp = {
    element?: HTMLElement | null;
    tabGroups?: Record<string, string | null | undefined>;
};
/** The Midi rules tab of a document's own sheet, for what else goes in it (the settings button); none: not a sheet with one */
export declare function rulesTabFor(app: unknown, document: unknown): HTMLElement | undefined;
/**
 * The document's rules in words with Edit, in its sheet's Midi rules tab (a sheet without tabs: at the end of its
 * content); drawn again each render
 * @param place where, when not the sheet's tab (an activity sheet's Rules tab)
 */
export declare function drawRulesSummary(app: TabbedApp, document: Ruled, place?: HTMLElement | null): void;
/** Every sheet of a document that can hold rules: its Midi rules tab, the rules in words with Edit */
export declare function registerRulesSummary(): void;
export {};
