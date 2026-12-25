declare const PlayerView_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class PlayerView extends PlayerView_base {
    #private;
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: {
        body: {
            template: string;
            scrollable: string[];
        };
    };
    constructor({ panel, messageIds }?: {
        panel?: foundry.applications.api.ApplicationV2;
        messageIds?: string[];
    });
    get viewer(): User.Implementation | undefined;
    _prepareContext(options: any): Promise<{
        users: {
            id: string;
            name: string;
            selected: boolean;
        }[];
        cards: {
            id: string;
        }[];
        hasViewer: boolean;
        viewerName: string;
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    }>;
    _onRender(context: any, options: any): Promise<void>;
    _onClose(options: any): Promise<void>;
}
export {};
