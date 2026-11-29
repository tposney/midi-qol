declare const HiddenGroundCueConfig_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class HiddenGroundCueConfig extends HiddenGroundCueConfig_base {
    #private;
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: {
        body: {
            template: string;
        };
    };
    _prepareContext(options: any): Promise<{
        entries: {
            field: import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.Any;
            value: never;
            disabled: boolean;
        }[];
        occlude: {
            name: string;
            value: boolean;
        } | undefined;
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    }>;
}
export {};
