/*
 * The settings panel's Overview: each feature as a row with a few levels in plain words, and profiles (a level for each
 * core row). A level is the values it gives the settings behind it (lib/settingsTable.ts keys); the row shows the level
 * the settings are at, or "custom" when they match none. The Overview only reads and sets the panel's own controls:
 * nothing is stored before Save. test/settingsFeatures.test.ts: every value names a setting, every core row has a
 * level in every built-in profile, every row opens a section that exists.
 */
export type LevelValue = string | number | boolean | readonly string[];
export interface FeatureLevel { id: string, label: string, values: Readonly<Record<string, LevelValue>> }
export interface SettingsFeature {
  id: string;
  label: string;
  /** The section its settings are in ("<tab>:<section id>"), opened by the row's arrow */
  section: string;
  levels: readonly FeatureLevel[];
  /** Part of how automated the table is: a profile gives it a level */
  core?: boolean;
}
export interface SettingsProfile { id: string, label: string, levels: Readonly<Record<string, string>> }

const L = "midi-qol.Overview.Level";
const OR = "optionalRules";
const onOff = (key: string, off: LevelValue = false, on: LevelValue = true): FeatureLevel[] =>
  [{ id: "off", label: `${L}.off`, values: { [key]: off } }, { id: "on", label: `${L}.on`, values: { [key]: on } }];

export const SETTINGS_FEATURES: readonly SettingsFeature[] = [
  { id: "gmRolls", label: "midi-qol.Overview.Feature.gmRolls", section: "rolls:rolling", core: true, levels: [
    { id: "byHand", label: `${L}.byHand`, values: { gmAutoAttack: false, gmAutoDamage: "none", gmAutoFastForward: [], gmRemoveButtons: "off" } },
    { id: "automatic", label: `${L}.automatic`, values: { gmAutoAttack: true, gmAutoDamage: "onHit", gmAutoFastForward: ["attack", "damage"], gmRemoveButtons: "all" } }] },
  { id: "playerRolls", label: "midi-qol.Overview.Feature.playerRolls", section: "rolls:rolling", core: true, levels: [
    { id: "byHand", label: `${L}.byHand`, values: { autoRollAttack: false, autoRollDamage: "none", autoFastForward: [], removeButtons: "off" } },
    { id: "automatic", label: `${L}.automatic`, values: { autoRollAttack: true, autoRollDamage: "onHit", autoFastForward: ["attack", "damage"], removeButtons: "all" } }] },
  { id: "hits", label: "midi-qol.Hits", section: "workflow:hits", core: true, levels: onOff("autoCheckHit", "none", "all") },
  { id: "saves", label: "midi-qol.Saves", section: "workflow:saves", core: true, levels: [
    { id: "off", label: `${L}.off`, values: { autoCheckSaves: "none", rollNPCSaves: "none", rollNPCLinkedSaves: "none" } },
    { id: "on", label: `${L}.on`, values: { autoCheckSaves: "all", rollNPCSaves: "auto", rollNPCLinkedSaves: "auto" } }] },
  { id: "damage", label: "midi-qol.Damage", section: "workflow:damage", core: true, levels: [
    { id: "off", label: `${L}.off`, values: { autoApplyDamage: "none" } },
    { id: "card", label: `${L}.cardOnly`, values: { autoApplyDamage: "noCard" } },
    { id: "apply", label: `${L}.applied`, values: { autoApplyDamage: "yesCard" } }] },
  { id: "effects", label: "midi-qol.Overview.Feature.effects", section: "workflow:special", core: true, levels: onOff("autoItemEffects", "off", "applyRemove") },
  // What players see (not in a profile): midi's own settings only; dnd5e's apply too where stricter
  { id: "playersSee", label: "midi-qol.Config.Tabs.playersSee", section: "playersSee:gmRolls", levels: [
    { id: "all", label: `${L}.all`, values: { gmAttackDisplay: "full", gmDamageDisplay: "full", gmAttackDsn: "show", gmDamageDsn: "show",
      hitResults: "all", saveResults: "dice", playerDamageCard: "npcplayerresults", showReactionAttackRoll: "allCrit" } },
    { id: "resultsOnly", label: `${L}.resultsOnly`, values: { gmAttackDisplay: "hitMissCrit", gmDamageDisplay: "totalOnly", gmAttackDsn: "ghost", gmDamageDsn: "ghost",
      hitResults: "hideAC", saveResults: "outcome", playerDamageCard: "playerresults", showReactionAttackRoll: "none" } },
    { id: "hidden", label: `${L}.hidden`, values: { gmAttackDisplay: "hidden", gmDamageDisplay: "hidden", gmAttackDsn: "none", gmDamageDsn: "none",
      hitResults: "none", saveResults: "gm", playerDamageCard: "none", showReactionAttackRoll: "none" } }] },
  { id: "concentration", label: "midi-qol.Config.Tabs.concentration", section: "combat:concentration", levels: [
    { id: "off", label: `${L}.off`, values: { removeConcentration: false, singleConcentrationRoll: false } },
    { id: "on", label: `${L}.on`, values: { removeConcentration: true, singleConcentrationRoll: true } }] },
  { id: "reactions", label: "midi-qol.Config.Tabs.reactions", section: "combat:reactions", levels: [
    { id: "off", label: `${L}.off`, values: { doReactions: "none", gmDoReactions: "none" } },
    { id: "players", label: `${L}.players`, values: { doReactions: "all", gmDoReactions: "none" } },
    { id: "all", label: `${L}.playersAndGM`, values: { doReactions: "all", gmDoReactions: "all" } }] },
  { id: "economy", label: "midi-qol.Config.Section.economy", section: "combat:economy", levels: [
    { id: "off", label: `${L}.off`, values: { enforceActions: "displayOnly", enforceReactions: "none", enforceBonusActions: "none" } },
    { id: "on", label: `${L}.enforced`, values: { enforceActions: "all", enforceReactions: "all", enforceBonusActions: "all" } }] },
  { id: "multiattack", label: "midi-qol.Config.Box.multiattack", section: "combat:multiattack", levels: onOff("multiattack") },
  { id: "legendary", label: "midi-qol.Config.Box.legendary", section: "combat:legendary", levels: [
    { id: "off", label: `${L}.off`, values: { legendaryActions: false, lairActions: false } },
    { id: "on", label: `${L}.on`, values: { legendaryActions: true, lairActions: true } }] },
  { id: "undo", label: "midi-qol.Config.Section.undo", section: "combat:undo", levels: onOff("undoWorkflow") },
  { id: "movement", label: "midi-qol.Config.Box.movement", section: "movement:movement", levels: [
    { id: "off", label: `${L}.off`, values: { enforceMovement: "none" } },
    { id: "shown", label: `${L}.shown`, values: { enforceMovement: "displayOnly" } },
    { id: "enforced", label: `${L}.enforced`, values: { enforceMovement: "enforce" } }] },
  { id: "opportunityAttacks", label: "midi-qol.Config.Box.opportunityAttacks", section: "movement:opportunityAttacks", levels: onOff("opportunityAttacks", "none", "prompt") },
  { id: "genericActions", label: "midi-qol.Config.Box.genericActions", section: "genericActions:genericActions", levels: onOff("genericActions") },
  { id: "clickToAttack", label: "midi-qol.ClickToAttack.Name", section: "movement:clickToAttack", levels: onOff("clickToAttack") },
  { id: "flanking", label: "midi-qol.Flanking", section: "rules:flanking", levels: [
    { id: "off", label: `${L}.off`, values: { [`${OR}.checkFlanking`]: "off" } },
    { id: "advantage", label: `${L}.advantage`, values: { [`${OR}.checkFlanking`]: "advonly" } }] },
  { id: "activeDefence", label: "midi-qol.Config.Section.activeDefence", section: "rules:activeDefence", levels: onOff(`${OR}.activeDefence`) }
];

const P = "midi-qol.Overview.Profile";
/** How automated the table is: a level for each core row. Nothing else is changed (table rules, what players see) */
export const SETTINGS_PROFILES: readonly SettingsProfile[] = [
  { id: "fullAuto", label: `${P}.fullAuto`, levels: { gmRolls: "automatic", playerRolls: "automatic", hits: "on", saves: "on", damage: "apply", effects: "on" } },
  { id: "playersRoll", label: `${P}.playersRoll`, levels: { gmRolls: "automatic", playerRolls: "byHand", hits: "on", saves: "on", damage: "apply", effects: "on" } },
  { id: "byHand", label: `${P}.byHand`, levels: { gmRolls: "byHand", playerRolls: "byHand", hits: "off", saves: "off", damage: "off", effects: "off" } }
];

/** The lang keys of a feature's and a built-in profile's hint (test/settingsFeatures.test.ts: each has one) */
export const featureHint = (featureId: string) => `midi-qol.Overview.Hint.${featureId}`;
export const profileHint = (profileId: string) => `midi-qol.Overview.ProfileHint.${profileId}`;

/** Two values as a setting holds them: a list whatever its order, a number whether typed or stored */
export function sameValue(a: unknown, b: unknown): boolean {
  const list = (v: unknown) => v instanceof Set ? [...v] : Array.isArray(v) ? v : undefined;
  const la = list(a), lb = list(b);
  if (la || lb) return !!la && !!lb && la.length === lb.length && [...la].map(String).sort().join("\u0000") === [...lb].map(String).sort().join("\u0000");
  if (typeof a === "boolean" || typeof b === "boolean") return !!a === !!b && (typeof a === typeof b || a === "true" || a === "false" || b === "true" || b === "false" || a == null || b == null);
  return String(a ?? "") === String(b ?? "");
}

/** The level a feature's settings are at (`read` gives a setting's value), undefined: custom */
export function levelOf(feature: SettingsFeature, read: (key: string) => unknown): string | undefined {
  return feature.levels.find(level => Object.entries(level.values).every(([key, value]) => sameValue(read(key), value)))?.id;
}

/** The profile the core rows match, undefined: none */
export function profileOf(profiles: readonly SettingsProfile[], level: (featureId: string) => string | undefined): string | undefined {
  return profiles.find(profile => Object.entries(profile.levels).every(([featureId, levelId]) => level(featureId) === levelId))?.id;
}
