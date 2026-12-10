declare const ApplicationV2: typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default;
export declare class MidiHub extends ApplicationV2 {
    #private;
    static DEFAULT_OPTIONS: {
        classes: string[];
        window: {
            frame: boolean;
            positioned: boolean;
        };
        position: {};
    };
    token: TokenDocument.Implementation | undefined;
    /** The drawer is open: a tab other than the bar, or a cost filter */
    get drawerOpen(): boolean;
    closeDrawer(): void;
    /** Popped out as a window (the user's choice) */
    static get windowed(): boolean;
    static get instance(): MidiHub;
    /** The hub when one is shown */
    static get shown(): MidiHub | undefined;
    /** Docked <-> window: this hub closed and discarded, one made in the other mode for the same token */
    static switchMode(): Promise<void>;
    get actor(): Actor.Implementation | undefined;
    show(token: TokenDocument.Implementation | undefined): Promise<void>;
    _prepareContext(): Promise<Record<string, unknown>>;
    _renderHTML(): Promise<string>;
    _replaceHTML(result: string, content: HTMLElement): void;
    /** After a redraw: the layout and turn card applied; docked, fitted to its space; a window, the interface's colour
     * scheme (as core's pop-outs) */
    _onRender(context: object, options: object): Promise<void>;
    _onFirstRender(context: object, options: object): Promise<void>;
    _onClose(options: object): Promise<void>;
}
/** Re-render on a change to the shown creature's model */
export declare function setupHubRefresh(): void;
export {};
