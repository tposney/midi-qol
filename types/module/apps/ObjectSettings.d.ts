declare const ApplicationV2: typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default;
type Settable = foundry.abstract.Document.Any & {
    uuid: string;
    name?: string | null;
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
    static open(document: Settable): ObjectSettings;
    readonly document: Settable;
    constructor(document: Settable);
    get title(): string;
    _renderHTML(): Promise<HTMLElement>;
    _replaceHTML(result: HTMLElement, content: HTMLElement): void;
    _onFirstRender(context: object, options: object): Promise<void>;
    _onClose(options: object): void;
}
/** The window's Save: its fields to the document */
declare function saveSettings(this: ObjectSettings, _event: Event, _form: HTMLFormElement, formData: {
    object: Record<string, unknown>;
}): Promise<void>;
export declare function registerObjectSettings(): void;
export {};
