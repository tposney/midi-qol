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
        actions: {
            use: typeof MidiHub.__#409@#onUse;
            hubTab: typeof MidiHub.__#409@#onTab;
            filter: typeof MidiHub.__#409@#onFilter;
            spellLevel: typeof MidiHub.__#409@#onSpellLevel;
            filterMenu: typeof MidiHub.__#409@#onFilterMenu;
            drawerPin: typeof MidiHub.__#409@#onDrawerPin;
            drawerClose: typeof MidiHub.__#409@#onDrawerClose;
            toggleWindow: typeof MidiHub.__#409@#onToggleWindow;
            toggleCollapsed: typeof MidiHub.__#409@#onToggleCollapsed;
            settings: typeof MidiHub.__#409@#onSettings;
        };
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
    /** Called when the hub is minimised or hidden to its tab (setup.ts: requests in its inbox go to their own dialogs) */
    static onHidden: (() => void) | undefined;
    /** Minimised (a window) or hidden to its tab: not where the user looks for requests */
    get hidden(): boolean;
    minimize(): Promise<void>;
    /** Hidden to its tab or shown again (a window: minimised or restored) */
    toggleHidden(): Promise<void>;
    /** After a redraw: the layout and turn card applied; docked, fitted to its space; a window, the interface's colour
     * scheme (as core's pop-outs) */
    _onRender(context: object, options: object): Promise<void>;
    _onFirstRender(context: object, options: object): Promise<void>;
    /** The window's header: Dock at the bottom, beside Close (as core's and dnd5e's header buttons) */
    _renderFrame(options: object): Promise<HTMLElement>;
    _onClose(options: object): Promise<void>;
    /** A section's own action (its data-action); midi's are DEFAULT_OPTIONS.actions. Left button only (core routes
     * auxclick here too: a right-click opens the context menu instead) */
    _onClickAction(event: PointerEvent, target: HTMLElement): Promise<void>;
    /** A number key (the hub's keybindings, a user setting): that bar button, or with Shift that tab; true when it was the hub's */
    pressKey(index: number, tab: boolean): boolean;
}
/** Re-render on a change to the shown creature's model */
export declare function setupHubRefresh(): void;
/**
 * The hub's keys as Foundry keybindings (Configure Controls; registered at init): 1-0 a bar button and Shift+1-0 a tab
 * while the Hub keys setting is on, ahead of core's hotbar keys on the same digits; Escape closes the open drawer
 * (ahead of core's dismiss).
 */
export declare function registerHubKeys(): void;
export {};
