import { type LevelValue } from "./settingsFeatures.js";
export interface OverviewFeature {
    id: string;
    label: string;
    /** What the feature does and what its levels mean, in a sentence or two (a lang key) */
    hint: string;
    /** "<tab>:<section id>" of the Table settings, for MidiQOL.settings.overview.open */
    section: string;
    core: boolean;
    levels: {
        id: string;
        label: string;
        values: Readonly<Record<string, LevelValue>>;
    }[];
    /** The level the settings are at; undefined: they match none (custom) */
    level: string | undefined;
}
export interface OverviewProfile {
    id: string;
    label: string; /** What the table is like with it (a lang key) */
    hint: string;
    levels: Record<string, string>;
    current: boolean;
}
export declare function overviewFeatures(): OverviewFeature[];
export declare function overviewProfiles(): OverviewProfile[];
/**
 * Sets features to levels ({ featureId: levelId }), saved at once (a GM); returns the features it changed
 * @param levels the level to set per feature id; unknown features and levels are skipped
 */
export declare function applyOverviewLevels(levels: Record<string, string>): Promise<string[]>;
