/*
 * What players see, split from what midi does (2026-12-21). Auto check hit, Auto check saves and Player damage card each
 * mixed the two in one list. Each keeps its key and its "none" / "all" values (CAT checks for "not none" and fixes to
 * "all"). What players see moves to midi settings of its own: Hit results, Save results, Player damage buttons. Where
 * dnd5e has a setting for the same thing (attack roll and challenge visibility) the stricter of the two applies, so
 * dnd5e's settings are never changed.
 *
 * Pure: it reads the values it is given and returns what to change, so the stored settings, each saved profile and an
 * imported file all go through it, and a value already in the new form is left alone (running it twice changes nothing).
 */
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

const STRICTNESS: readonly AttackRollVisibility[] = ["none", "hideAC", "all"];
/** The stricter of two attack roll visibilities (an unknown value counts as "all") */
export function stricterAttackVisibility(a: unknown, b: AttackRollVisibility): AttackRollVisibility {
  const rank = (v: unknown) => { const i = STRICTNESS.indexOf(v as AttackRollVisibility); return i < 0 ? STRICTNESS.length - 1 : i; };
  return STRICTNESS[Math.min(rank(a), rank(b))];
}

/** Auto check saves' old visibility levels, as Save results */
const SAVE_RESULTS: Record<string, SaveResults> = { allNoRoll: "outcome", all: "total", allShow: "dice", whisper: "gm", gmOnly: "gm" };
const DAMAGE_BUTTONS: Record<string, string> = { playerbuttons: "playerresults", npcplayerbuttons: "npcplayerresults" };

/** Auto check hit's old visibility levels, as Hit results */
const HIT_RESULTS: Record<string, HitResults> = { whisper: "none", gmOnly: "hideTargets" };

/** @param values the settings by key (ConfigSettings, a saved profile's values or an imported file's configSettings) */
export function migratePlayersSee(values: Readonly<Record<string, unknown>>): PlayersSeeMigration {
  const result: PlayersSeeMigration = { values: {}, changes: [] };
  const set = (key: string, value: unknown) => {
    if (values[key] === value) return;
    result.values[key] = value;
    result.changes.push([key, String(values[key] ?? ""), String(value)]);
  };

  // "all" and "none" are already the new form: Hit results' default is "all" (dnd5e's then decides)
  const hit = values.autoCheckHit;
  if (typeof hit === "string" && HIT_RESULTS[hit]) {
    set("autoCheckHit", "all");
    set("hitResults", HIT_RESULTS[hit]);
  }

  const saves = values.autoCheckSaves;
  // "all" (all see the result and total) and "none" are already the new form: Save results' default is "total"
  if (typeof saves === "string" && saves !== "all" && SAVE_RESULTS[saves]) {
    set("autoCheckSaves", "all");
    set("saveResults", SAVE_RESULTS[saves]);
  }

  const card = values.playerDamageCard;
  if (typeof card === "string" && DAMAGE_BUTTONS[card]) {
    set("playerDamageCard", DAMAGE_BUTTONS[card]);
    set("playerDamageButtons", true);
  }
  return result;
}
