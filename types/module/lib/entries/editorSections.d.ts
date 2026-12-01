/** What a pane is told about the open editor */
export interface EditorSectionView {
    /** The item open (an overlay drawn as the item it makes: that item, in memory); none for an effect on an actor */
    item: unknown;
    /** The document being edited: the item, one of its activities or effects */
    document: unknown;
    /** "item", "activity" or "effect" */
    home: string;
    /** An overlay open: the overlay item and its base */
    overlay?: {
        item: unknown;
        base?: unknown;
    };
    editable: boolean;
    /** The pane's fields as edited (by field name, without the pane's id) */
    values: Record<string, unknown>;
}
/** What a pane's buttons get: the view, and the pane drawn again (after changing `values`) */
export interface EditorSectionHandle extends EditorSectionView {
    render(): void;
}
export interface EditorSection {
    /** Letters, digits, "-" and "_": the prefix of its inputs' names */
    id: string;
    label: string;
    /** A Handlebars template's path: drawn with what `context` returns, and `values`, `editable`, `id` */
    template: string;
    /** The template's data; nothing: the pane isn't drawn for what is open */
    context?(view: EditorSectionView): object | undefined | Promise<object | undefined>;
    /** What is wrong with the values as edited: shown, and Save waits */
    problem?(view: EditorSectionView): string | undefined;
    /**
     * The editor's Save, when the pane's values changed. An update it returns is the item's (the document's for an
     * effect on an actor), made by the editor: for an overlay that is how the change reaches the overlay.
     */
    save?(view: EditorSectionView): object | void | Promise<object | void>;
    /** Panes are listed higher priority first, then in the order registered (default 0) */
    priority?: number;
    /** Its buttons (`data-action`), by action name */
    actions?: Record<string, (event: Event, target: HTMLElement, handle: EditorSectionHandle) => void | Promise<void>>;
}
export declare function registerEditorSection(section: EditorSection): void;
export declare function unregisterEditorSection(id: string): boolean;
/** The registered panes, higher priority first, then in the order registered */
export declare function editorSections(): EditorSection[];
/** A form's data that is a pane's: its fields by name, the pane's id taken off */
export declare function sectionValues(id: string, data: Record<string, unknown>): Record<string, unknown> | undefined;
