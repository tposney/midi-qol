export interface SettingRowLayout {
    key?: string;
    part?: string;
    /** One of midi's own game settings (not a key of the stored config): drawn from its registration, saved as that setting */
    setting?: string;
    /** A button opening a window that holds settings of its own (apps/ConfigPanel.ts SETTINGS_OPENERS) */
    open?: string;
    shownWhen?: string;
    when?: string;
    unless?: string;
}
export interface SettingSectionLayout {
    tab: string;
    id: string;
    /** Its heading (a lang key) */
    label?: string;
    note?: string;
    rows: readonly (string | SettingRowLayout)[];
    /** A table of the same setting for the GM and for players: [GM's key, players' key] */
    pairs?: readonly (readonly [string, string])[];
    shownWhen?: string;
    when?: string;
    unless?: string;
}
/** Sections drawn in a window of their own (Configure Settings: midi-qol, Authoring), not a tab of the panel */
export declare const SETTINGS_WINDOWS: readonly ["authoring"];
/** The tabs, in order; overview (lib/settingsFeatures.ts) and modules have templates of their own */
export declare const SETTINGS_TABS: readonly ["overview", "rolls", "playersSee", "workflow", "measurement", "rules", "genericActions", "concentration", "reactions", "combat", "movement", "chat", "services", "modules"];
export declare const SETTINGS_SECTIONS: readonly SettingSectionLayout[];
