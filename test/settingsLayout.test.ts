import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { MIDI_SETTINGS } from "../src/module/lib/settingsTable.js";
import { SETTINGS_SECTIONS, SETTINGS_TABS, SETTINGS_WINDOWS, type SettingRowLayout } from "../src/module/lib/settingsLayout.js";

// The settings panel is drawn from the layout: a setting with a row is in one section, and only one
const rowOf = (row: string | SettingRowLayout): SettingRowLayout => typeof row === "string" ? { key: row } : row;
const placed = SETTINGS_SECTIONS.flatMap(s => [...s.rows.map(rowOf).flatMap(r => r.key ? [r.key] : []), ...(s.pairs ?? []).flat()]);
const partFile = (part: string) => new URL(`../templates/apps/ConfigPanel/rows/${part.replace(/[^A-Za-z0-9]/g, "_")}.hbs`, import.meta.url);

describe("settings layout", () => {
  it("every section is on a tab, or in a window of its own", () => {
    expect(SETTINGS_SECTIONS.filter(s => ![...SETTINGS_TABS, ...SETTINGS_WINDOWS].includes(s.tab as never)).map(s => s.id)).toEqual([]);
  });
  it("a setting is placed once", () => {
    expect(placed.filter((key, i) => placed.indexOf(key) !== i)).toEqual([]);
  });
  it("every placed key is a setting the panel can draw", () => {
    expect(placed.filter(key => !MIDI_SETTINGS[key] || (!MIDI_SETTINGS[key].control && !MIDI_SETTINGS[key].part))).toEqual([]);
  });
  it("every setting with a control is placed; one drawn by a part is placed, or its part is", () => {
    const parts = new Set(SETTINGS_SECTIONS.flatMap(s => s.rows.map(rowOf)).map(r => r.part ?? (r.key ? MIDI_SETTINGS[r.key]?.part : undefined)).filter(Boolean));
    const missing = Object.entries(MIDI_SETTINGS).filter(([key, entry]) => entry.control ? !placed.includes(key) : entry.part ? !parts.has(entry.part) : false).map(([key]) => key);
    expect(missing).toEqual([]);
  });
  it("a setting's tab is its group", () => {
    const tabOf = new Map(SETTINGS_SECTIONS.flatMap(s => [...s.rows.map(rowOf).flatMap(r => r.key ? [r.key] : []), ...(s.pairs ?? []).flat()].map(key => [key, s.tab] as const)));
    expect([...tabOf].filter(([key, tab]) => MIDI_SETTINGS[key]?.group !== tab).map(([key]) => key)).toEqual([]);
  });
  it("shownWhen names settings with a control (or a row of its own: dnd5e's settings); \"!\" for while it is off", () => {
    const first = [...SETTINGS_SECTIONS.map(s => s.shownWhen), ...SETTINGS_SECTIONS.flatMap(s => s.rows.map(rowOf).map(r => r.shownWhen))]
      .flatMap(names => (names ?? "").split(",").map(n => n.trim().replace(/^!/, "")).filter(Boolean));
    const rowParts = new Set(SETTINGS_SECTIONS.flatMap(s => s.rows.map(rowOf).map(r => r.part)).filter(Boolean));
    expect(first.filter(key => !MIDI_SETTINGS[key]?.control && !MIDI_SETTINGS[key]?.part && !rowParts.has(key))).toEqual([]);
  });
  it("every part has its template", () => {
    const parts = [...new Set([...Object.values(MIDI_SETTINGS).map(e => e.part), ...SETTINGS_SECTIONS.flatMap(s => s.rows.map(rowOf).map(r => r.part))].filter((p): p is string => !!p))];
    expect(parts.filter(part => !existsSync(partFile(part)))).toEqual([]);
  });
});
