import { type TemplatePiece } from "../lib/entries/sentenceTemplates.js";
import { type Fields, type Obj, type OwnChoice } from "./entriesFields.js";
/** Where the outline keeps its folds and the keys added but not yet given a value */
export interface OutlineView {
    closed?: Set<string>;
    adding?: Set<string>;
}
/** What a sentence drawer is given: the action, its template, and its fields' own inputs by name (none: no such field, or a value it can't show) */
export interface InlineContext {
    action: Obj;
    pieces: TemplatePiece[];
    shows(pieces: TemplatePiece[]): boolean;
    input(name: string): {
        element: HTMLElement;
        label: string;
    } | undefined;
}
/** Draws an opened action as its sentence with its inputs in it; `drawn`: the keys it placed (the outline draws the rest) */
export type SentenceDrawer = (context: InlineContext) => {
    line: HTMLElement;
    drawn: string[];
} | undefined;
/** A module's drawer of an opened action's sentence (the authoring module's inline editing); undefined removes it */
export declare function setSentenceDrawer(drawer: SentenceDrawer | undefined): void;
/** What drawing a block needs from the rules form */
export interface OutlineDraw {
    view: OutlineView;
    /** The choices of the rules shown and of the item's other rules (fields of their kind offer them) */
    own?: OwnChoice[];
    /** An action type select (the rules form's, with the vocabulary's verbs) */
    typeSelect(path: string, selected?: string, keys?: boolean): string;
    /** The rows of a table action (the rules form's) */
    tableRows(table: Obj, path: string): HTMLElement[];
    /** An activity's or effect's name, by id (a folded action's line) */
    nameOf(key: string, value: string): string | undefined;
    /** Actions whose branches run on their result */
    branching: ReadonlySet<string>;
    /** An opened action's sentence drawn by the registered drawer (rules shown as sentences) */
    inline?: boolean;
    /** Rows named by their field's label, not their key (an item's settings) */
    labels?: boolean;
}
/** A list of actions: each a block of its keys (its branches and a table's rows nested); a type select adds one */
export declare function outlineActions(list: unknown[], listPath: string, draw: OutlineDraw): HTMLElement;
/**
 * A rule's block: the rows of its keys, its actions under `do`, its who one or a list (an action rule's takers)
 * @param options `single`: no controls moving or removing it; `object`: no who (an object's rules are about it); `done`: a control closing it
 */
export declare function outlineRule(entry: Obj, i: number, draw: OutlineDraw, options: {
    single: boolean;
    object: boolean;
    done: boolean;
}): HTMLElement;
/** An object's fields as rows named by their labels, all shown (an item's settings) */
export declare function outlineFields(fields: Fields, values: Obj, where: string, draw: OutlineDraw): HTMLElement[];
