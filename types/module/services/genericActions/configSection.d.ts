export declare const CONFIG_PARTS: {
    readonly search: 10;
    readonly access: 15;
    readonly lock: 20;
    readonly trap: 25;
    readonly object: 30;
    readonly rules: 40;
};
export interface ConfigPart {
    /** The part's fields (its own fieldset, named for its document's data: saved with the window's form) */
    fieldset: HTMLFieldSetElement;
    /** The tab's label */
    label: string;
    /** Whether the part is in use now (its data is set) */
    on: boolean;
    /** What it is for (the tab's tooltip) */
    hint?: string;
    /** false: no "Use" checkbox, always shown (a part that is a view, an item's automation) */
    toggle?: boolean;
    /** The document its fields are saved to, when not the window's (a ground tile's lock: on its container item) */
    document?: foundry.abstract.Document.Any;
}
export interface ConfigPartDefinition {
    /** Its place among the tabs (CONFIG_PARTS) */
    order: number;
    /** Whether it is offered for this document (and this user) */
    applies(document: unknown): boolean;
    /** Whether the document's own sheet shows the settings button for it (else: wherever it applies) */
    button?(document: unknown): boolean;
    /** Its rules in words or as a form: an item sheet's Midi rules tab shows them, so the button there is for the other parts */
    rulesView?: boolean;
    /** Its fields for the document, built each time the window draws; none: not shown */
    build(document: unknown): ConfigPart | undefined | Promise<ConfigPart | undefined>;
}
/**
 * A part for the settings window; the returned function takes it off again
 * @param id the part's id; registering it again replaces the part
 * @param definition its place among the tabs, the documents it applies to and how its fields are built
 */
export declare function registerConfigPart(id: string, definition: ConfigPartDefinition): () => void;
/** The parts that apply to a document, in order */
export declare function configPartsFor(document: unknown): [string, ConfigPartDefinition][];
/** Empties a part's named fields (turned off: saved empty, so its data goes) */
export declare function clearFields(fieldset: HTMLElement): void;
/**
 * A compact row: one label, several labelled inputs side by side
 * @param label the row's label
 * @param cells the inputs, each alone or as [its caption, the input]
 */
export declare function compactRow(label: string, ...cells: (HTMLElement | [string, HTMLElement])[]): HTMLElement;
/**
 * A status line under a part (what has happened to it), with an optional reset button
 * @param text the line's text
 * @param reset the reset button's label and what a click on it does
 */
export declare function statusLine(text: string, reset?: {
    label: string;
    onClick: () => unknown;
}): HTMLElement;
export declare const numberInput: (name: string, value: unknown, placeholder?: string) => HTMLInputElement;
export declare const textInput: (name: string, value: unknown, placeholder?: string) => HTMLInputElement;
export declare const checkInput: (name: string, value: unknown) => HTMLInputElement;
/**
 * Whether an application is one of a document's own sheets that midi adds to (its settings button, its rules in
 * words...): a sheet registered for the document's type (the system's, a module's: whichever is its default or was
 * opened beside it), not another window about the document. A sheet class that wants none of midi's additions says
 * `static midiQolAdditions = false`.
 * @param app the application asked about
 * @param document the document it may be a sheet of
 */
export declare function isOwnSheet(app: unknown, document: unknown): boolean;
