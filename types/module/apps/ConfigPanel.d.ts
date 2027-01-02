/**
 * The Table settings opened (a GM's), at a section ("<tab>:<section id>") when one is named
 * @param section the section shown, as "<tab>:<section id>"
 */
export declare function openSettingsPanel(section?: string): Promise<void>;
declare const ConfigPanel_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class ConfigPanel extends ConfigPanel_base {
    #private;
    configHookId: number | undefined;
    activeTab: string;
    /** Its own Apply is saving */
    applying: boolean;
    /** Unsaved changes: save them, discard them, or stay (the dialog closed) */
    close(options?: Parameters<foundry.applications.api.ApplicationV2["close"]>[0]): Promise<void | this>;
    constructor(options?: any);
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: {
        modules: {
            template: string;
        };
        footer: {
            template: string;
        };
        tabs: {
            template: string;
        };
        overview: {
            template: string;
        };
    };
    static TABS: Record<string, foundry.applications.api.ApplicationV2.TabsConfiguration>;
    get title(): string;
    _prepareContext(options: any): Promise<any>;
    changeTab(tab: any, group: any, options?: any): void;
    _preparePartContext(partId: any, context: any): Promise<import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.RenderContextOf<this>>;
    /** Rows of every tab whose words, key or former tab match; every tab is shown while there is a term */
    _onSearch(term: string): void;
    _onRender(context: any, options: any): Promise<void>;
    selectHover(event: any): void;
    selectHoverOut(event: any): void;
    _preClose(options: any): Promise<void>;
}
/**
 * The authoring settings (how items are written and handled: rules text, the condition editor, macros, overlays, who
 * may edit rules) in a window of their own, drawn and saved as the panel's tabs are.
 */
export declare class AuthoringConfig extends ConfigPanel {
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: typeof ConfigPanel.PARTS;
    static TABS: Record<string, foundry.applications.api.ApplicationV2.TabsConfiguration>;
    get title(): string;
}
export {};
