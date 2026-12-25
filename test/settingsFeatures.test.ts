import { describe, expect, it } from "vitest";
import { MIDI_SETTINGS } from "../src/module/lib/settingsTable.js";
import { SETTINGS_SECTIONS } from "../src/module/lib/settingsLayout.js";
import { SETTINGS_FEATURES, SETTINGS_PROFILES, featureHint, levelOf, profileHint, profileOf, sameValue } from "../src/module/lib/settingsFeatures.js";
import en from "../lang/en.json";

describe("settings overview", () => {
  it("every level's values name settings the panel draws", () => {
    const keys = SETTINGS_FEATURES.flatMap(f => f.levels.flatMap(l => Object.keys(l.values)));
    expect(keys.filter(key => !MIDI_SETTINGS[key]?.control && !MIDI_SETTINGS[key]?.part)).toEqual([]);
  });
  it("every row opens a section that exists", () => {
    const sections = new Set(SETTINGS_SECTIONS.map(s => `${s.tab}:${s.id}`));
    expect(SETTINGS_FEATURES.filter(f => !sections.has(f.section)).map(f => f.id)).toEqual([]);
  });
  it("a built-in profile gives every core row a level it has, and only core rows", () => {
    const core = SETTINGS_FEATURES.filter(f => f.core);
    for (const profile of SETTINGS_PROFILES) {
      expect(core.filter(f => !f.levels.some(l => l.id === profile.levels[f.id])).map(f => `${profile.id}:${f.id}`)).toEqual([]);
      expect(Object.keys(profile.levels).filter(id => !core.some(f => f.id === id))).toEqual([]);
    }
  });
  it("every row and built-in profile has a hint in the lang file", () => {
    const keys = [...SETTINGS_FEATURES.map(f => featureHint(f.id)), ...SETTINGS_PROFILES.map(p => profileHint(p.id))];
    expect(keys.filter(key => !(en as Record<string, unknown>)[key])).toEqual([]);
  });
  it("a row's levels differ, so the settings are at one of them at most", () => {
    for (const feature of SETTINGS_FEATURES) for (const level of feature.levels) {
      const read = (key: string) => level.values[key];
      expect(levelOf(feature, read)).toBe(level.id);
    }
  });
  it("values are compared as settings hold them", () => {
    expect(sameValue(["damage", "attack"], new Set(["attack", "damage"]))).toBe(true);
    expect(sameValue([], undefined)).toBe(false);
    expect(sameValue("30", 30)).toBe(true);
    expect(sameValue(true, "always")).toBe(false);
    expect(sameValue(false, undefined)).toBe(true);
  });
  it("the profile is the one whose levels all match", () => {
    const at: Record<string, string> = { ...SETTINGS_PROFILES[1].levels };
    expect(profileOf(SETTINGS_PROFILES, id => at[id])).toBe(SETTINGS_PROFILES[1].id);
    at.damage = "card";
    expect(profileOf(SETTINGS_PROFILES, id => at[id])).toBeUndefined();
  });
});
