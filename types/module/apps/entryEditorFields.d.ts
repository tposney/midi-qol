import type { ActionField } from "../lib/entries/engine.js";
import type { EntryAction } from "../lib/entries/types.js";
export type TableRowData = {
    range?: number[];
    label?: string;
    do?: EntryAction[];
} & Record<string, unknown>;
/** A table action's rows (its inline rows; none for a world table) */
export declare function rowsOf(action: unknown): TableRowData[] | undefined;
/** An action by its card path (`0`, `0_then_1`, a table row's `0_row2_1`): the list it is in and its index */
export declare function locateAction(root: EntryAction[], path: string): {
    list: EntryAction[];
    index: number;
} | undefined;
/** A select's value for a stored value none of its options is; an effectRef's "everything this item applied" */
export declare const CUSTOM = "__custom__";
export declare const APPLIED = "__applied__";
/** Field types whose widget is a text box: a value they can't show is its JSON there */
export declare const TEXT_TYPES: Set<"string" | "number" | "boolean" | "formula" | "activity" | "list" | "select" | "multiselect" | "condition" | "pairs" | "rollSpec" | "tristate" | "effectRef">;
export declare const isPlain: (v: unknown) => v is Record<string, unknown>;
export declare const isPrimitive: (v: unknown) => boolean;
export type FieldOption = {
    value: string;
    label: string;
};
/** How a stored value shows in its field's widget: the widget's value; `custom` when the widget can't show it */
export declare function shownValue(field: ActionField, value: unknown, options?: readonly FieldOption[]): {
    text: string | boolean;
    custom: boolean;
};
/** A widget's text read back as the field's value (undefined: nothing) */
export declare function parsedValue(field: ActionField, text: string, wasCustom: boolean): unknown;
/** A value by path; undefined through anything that isn't an object (a `cover` level has no `ignore`) */
export declare function getByPath(target: unknown, path: string): unknown;
export declare function deleteByPath(target: Record<string, unknown>, path: string): void;
/** Sets a value by path, making an object of anything on the way that isn't one (a `cover` level given an `ignore`) */
export declare function setByPath(target: Record<string, unknown>, path: string, value: unknown): void;
/** A listed value's words: the field's own (Entries.Option.<path>.<value>), else shared (Entries.Option.<value>), else the value */
export declare function optionLabel(path: string, value: string): string;
/** The part of an entry a sentence chip edits: who, its condition, its choice, or one action (by its card's path) */
export declare function onlyPart(focus: string): string | undefined;
/** Of a card's fields, the ones a chip edits (its data-field): what its in-place editor shows */
export declare function chipFields(fields: Record<string, unknown>, field: string): Record<string, unknown>;
/** The chip of an activity's card that shows a stored field (an overlay's change is marked on it) */
export declare function chipField(path: string): string | undefined;
/** The card field a built-in part edits (its chip's data-field) */
export declare function cardFieldName(part: string): string;
