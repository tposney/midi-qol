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
    /** Its fields for the document, built each time the window draws; none: not shown */
    build(document: unknown): ConfigPart | undefined | Promise<ConfigPart | undefined>;
}
/** A part for the settings window; the returned function takes it off again */
export declare function registerConfigPart(id: string, definition: ConfigPartDefinition): () => void;
/** The parts that apply to a document, in order */
export declare function configPartsFor(document: unknown): [string, ConfigPartDefinition][];
/** Empties a part's named fields (turned off: saved empty, so its data goes) */
export declare function clearFields(fieldset: HTMLElement): void;
/** A compact row: one label, several labelled inputs side by side */
export declare function compactRow(label: string, ...cells: (HTMLElement | [string, HTMLElement])[]): HTMLElement;
/** A status line under a part (what has happened to it), with an optional reset button */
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
 */
export declare function isOwnSheet(app: unknown, document: unknown): boolean;
