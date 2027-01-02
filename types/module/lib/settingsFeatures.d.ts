export type LevelValue = string | number | boolean | readonly string[];
export interface FeatureLevel {
    id: string;
    label: string;
    values: Readonly<Record<string, LevelValue>>;
}
export interface SettingsFeature {
    id: string;
    label: string;
    /** The section its settings are in ("<tab>:<section id>"), opened by the row's arrow */
    section: string;
    levels: readonly FeatureLevel[];
    /** Part of how automated the table is: a profile gives it a level */
    core?: boolean;
}
export interface SettingsProfile {
    id: string;
    label: string;
    levels: Readonly<Record<string, string>>;
}
export declare const SETTINGS_FEATURES: readonly SettingsFeature[];
/** How automated the table is: a level for each core row. Nothing else is changed (table rules, what players see) */
export declare const SETTINGS_PROFILES: readonly SettingsProfile[];
/** The lang keys of a feature's and a built-in profile's hint (test/settingsFeatures.test.ts: each has one) */
export declare const featureHint: (featureId: string) => string;
export declare const profileHint: (profileId: string) => string;
/** Two values as a setting holds them: a list whatever its order, a number whether typed or stored */
export declare function sameValue(a: unknown, b: unknown): boolean;
/** The level a feature's settings are at (`read` gives a setting's value), undefined: custom */
export declare function levelOf(feature: SettingsFeature, read: (key: string) => unknown): string | undefined;
/** The profile the core rows match, undefined: none */
export declare function profileOf(profiles: readonly SettingsProfile[], level: (featureId: string) => string | undefined): string | undefined;
