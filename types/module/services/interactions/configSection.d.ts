export declare const CONFIG_PARTS: {
    readonly search: 10;
    readonly access: 15;
    readonly lock: 20;
    readonly trap: 25;
    readonly object: 30;
};
export interface ConfigPart {
    /** The part's fields (its own fieldset, no legend needed: the toggle names it) */
    fieldset: HTMLFieldSetElement;
    /** The toggle's label */
    label: string;
    /** Whether the part is in use now (its data is set) */
    on: boolean;
    /** Its toggle's tooltip */
    hint?: string;
}
/**
 * Puts a part in the section with its toggle, in order. Another module adds its own, or midi's lock and trap parts for
 * its holder (`MidiQOL.interactions.locks.configParts`):
 *   MidiQOL.interactions.config.addPart(form, MidiQOL.interactions.config.parts.lock, part, { within: detailsTab });
 */
export declare function addConfigPart(form: HTMLElement, order: number, part: ConfigPart, { within }?: {
    within?: HTMLElement;
}): void;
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
/** The config's form (the app's root may be the form itself) */
export declare const configForm: (html: HTMLElement) => HTMLElement | null;
