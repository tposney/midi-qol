import { configSettings } from "../settings.js";
import { SETTINGS_FEATURES, SETTINGS_PROFILES, featureHint, levelOf, profileHint, profileOf, type LevelValue } from "./settingsFeatures.js";

/*
 * The Overview's rows for other modules (MidiQOL.settings.overview; the setup wizard asks them): each feature with its
 * levels and the level the stored settings are at, the built-in profiles, and setting levels. Labels are lang keys.
 */
export interface OverviewFeature {
  id: string;
  label: string;
  /** What the feature does and what its levels mean, in a sentence or two (a lang key) */
  hint: string;
  /** "<tab>:<section id>" of the Table settings, for MidiQOL.settings.overview.open */
  section: string;
  core: boolean;
  levels: { id: string, label: string, values: Readonly<Record<string, LevelValue>> }[];
  /** The level the settings are at; undefined: they match none (custom) */
  level: string | undefined;
}
export interface OverviewProfile { id: string, label: string, /** What the table is like with it (a lang key) */ hint: string, levels: Record<string, string>, current: boolean }

const read = (key: string): unknown => foundry.utils.getProperty(configSettings, key);
const levelNow = (featureId: string) => {
  const feature = SETTINGS_FEATURES.find(f => f.id === featureId);
  return feature ? levelOf(feature, read) : undefined;
};

export function overviewFeatures(): OverviewFeature[] {
  return SETTINGS_FEATURES.map(f => ({
    id: f.id, label: f.label, hint: featureHint(f.id), section: f.section, core: !!f.core,
    levels: f.levels.map(l => ({ id: l.id, label: l.label, values: l.values })), level: levelOf(f, read)
  }));
}

export function overviewProfiles(): OverviewProfile[] {
  const now = profileOf(SETTINGS_PROFILES, levelNow);
  return SETTINGS_PROFILES.map(p => ({ id: p.id, label: p.label, hint: profileHint(p.id), levels: { ...p.levels }, current: p.id === now }));
}

/**
 * Sets features to levels ({ featureId: levelId }), saved at once (a GM); returns the features it changed
 * @param levels the level to set per feature id; unknown features and levels are skipped
 */
export async function applyOverviewLevels(levels: Record<string, string>): Promise<string[]> {
  if (!game.user?.isGM) return [];
  const next: Record<string, unknown> = { ...configSettings, optionalRules: { ...configSettings.optionalRules } };
  const changed: string[] = [];
  for (const [featureId, levelId] of Object.entries(levels)) {
    const level = SETTINGS_FEATURES.find(f => f.id === featureId)?.levels.find(l => l.id === levelId);
    if (!level || levelNow(featureId) === levelId) continue;
    for (const [key, value] of Object.entries(level.values)) foundry.utils.setProperty(next, key, Array.isArray(value) ? [...value] : value);
    changed.push(featureId);
  }
  if (changed.length) await game.settings?.set("midi-qol", "ConfigSettings", next as never);
  return changed;
}
