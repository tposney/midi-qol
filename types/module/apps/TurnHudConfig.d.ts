export type SettingConfig = {
    namespace: string;
    key: string;
    scope: string;
    name?: string;
    hint?: string;
    type?: unknown;
    choices?: Record<string, string>;
    range?: {
        min?: number;
        max?: number;
        step?: number;
    };
    default?: unknown;
    input?: unknown;
};
/** A form field for a registered setting, as core's SettingsConfig builds one */
export declare function fieldFor(setting: SettingConfig): import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.Any;
export declare function settingConfig(key: string): SettingConfig | undefined;
/** A setting the user may change here: registered, and world settings only for the GM; for another user (the GM), not
 * a client setting (kept in that user's browser) */
export declare function editable(setting: SettingConfig | undefined, userId?: string): setting is SettingConfig;
/** A setting's value for the user being edited */
export declare function settingValue(setting: SettingConfig, userId: string): unknown;
declare const TurnHudConfig_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class TurnHudConfig extends TurnHudConfig_base {
    #private;
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    static PARTS: {
        body: {
            template: string;
            scrollable: string[];
        };
    };
    _prepareContext(options: any): Promise<{
        usersField: (import("fvtt-types/src/foundry/common/data/fields.mjs").SetField<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField<{
            readonly required: true;
            readonly choices: {
                [k: string]: string;
            };
        }, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly required: true;
            readonly choices: {
                [k: string]: string;
            };
        }>>, {
            initial: "";
        }>>, string, string>, import("fvtt-types/src/foundry/common/data/fields.mjs").ArrayField.DefaultOptions, import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly required: true;
            readonly choices: {
                [k: string]: string;
            };
        }>>, {
            initial: "";
        }>>, string, import("fvtt-types/src/foundry/common/data/fields.mjs").SetField.AssignmentType<import("fvtt-types/src/foundry/common/data/fields.mjs").DataField.DerivedAssignmentType<string, import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/utils/index.mjs").SimpleMerge<import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.DefaultOptionsWhenChoicesProvided, import("fvtt-types/src/foundry/common/data/fields.mjs").StringField.MergedOptions<{
            readonly required: true;
            readonly choices: {
                [k: string]: string;
            };
        }>>, {
            initial: "";
        }>>, import("fvtt-types/src/foundry/common/data/fields.mjs").ArrayField.DefaultOptions>, Set<string>, string, string[]> & {
            name: string;
            label: string;
            hint: string;
        }) | undefined;
        others: string[];
        users: {
            id: string;
            name: string;
        }[];
        columns: number;
        groups: {
            id: string;
            label: string;
            rows: Record<string, unknown>[];
        }[];
        hudTabs: {
            active: boolean;
            id: string;
            label: string;
            icon: string | undefined;
            entries: {
                label: string;
                hint: string;
                cells: Record<string, unknown>[];
            }[];
            tools: {
                index: number;
                label: string;
                hint: string;
                icon: string;
                button: string;
            }[];
        }[];
        credits: (string | undefined)[];
        ownSettings: {
            index: number;
            label: string;
        }[];
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    }>;
}
export declare function openTurnHudConfig(): undefined;
export declare function showHudSwitcher(anchor: HTMLElement): void;
/** init: the keybinding (next combat HUD), the switcher on the hotbar (the window's button is Player settings: settings.ts) */
export declare function registerTurnHudConfig(): void;
export {};
