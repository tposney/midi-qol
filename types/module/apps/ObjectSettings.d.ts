declare const ApplicationV2: typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default;
/** A document, or an activity (its rules) */
type Settable = {
    uuid: string;
    name?: string | null;
    documentName?: string;
    item?: {
        uuid?: string | null;
    } | null;
    update(changes: object): Promise<unknown>;
};
export declare class ObjectSettings extends ApplicationV2 {
    #private;
    static DEFAULT_OPTIONS: {
        tag: string;
        classes: string[];
        window: {
            icon: string;
            resizable: boolean;
            contentClasses: string[];
        };
        position: {
            width: number;
            height: "auto";
        };
        form: {
            handler: typeof saveSettings;
            submitOnChange: boolean;
            closeOnSubmit: boolean;
        };
    };
    /** The document's window, opened (or brought up) */
    static open(document: Settable, tab?: string): ObjectSettings;
    readonly document: Settable;
    /** The parts whose fields save to another document: their fieldset, that document */
    partDocuments: Map<HTMLElement, Settable>;
    constructor(document: Settable);
    get title(): string;
    _renderHTML(): Promise<HTMLElement>;
    _replaceHTML(result: HTMLElement, content: HTMLElement): void;
    _onClose(options: object): void;
}
/** The window's Save: its fields to the document */
/** The window's Save: its fields to the document, a part's that saves elsewhere to its own document */
declare function saveSettings(this: ObjectSettings, _event: Event, form: HTMLFormElement, formData: {
    object: Record<string, unknown>;
}): Promise<void>;
export declare function registerObjectSettings(): void;
export {};
