export type AttackRollVisibility = "all" | "hideAC" | "none";
export type SaveResults = "dice" | "total" | "outcome" | "gm";
/** midi's Hit results: as dnd5e's attack roll visibility, and "hideTargets" (not even who was attacked) */
export type HitResults = AttackRollVisibility | "hideTargets";
export interface PlayersSeeMigration {
    /** The settings it changed, with their new values */
    values: Record<string, unknown>;
    /** What changed, for the GM's notice: [setting, old value, new value] */
    changes: [string, string, string][];
}
/** The stricter of two attack roll visibilities (an unknown value counts as "all") */
export declare function stricterAttackVisibility(a: unknown, b: AttackRollVisibility): AttackRollVisibility;
/** @param values the settings by key (ConfigSettings, a saved profile's values or an imported file's configSettings) */
export declare function migratePlayersSee(values: Readonly<Record<string, unknown>>): PlayersSeeMigration;
