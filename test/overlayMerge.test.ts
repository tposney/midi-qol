import { describe, expect, it } from "vitest";
import { readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { changeValue, mergeOverlay } from "../src/module/lib/entries/overlayMerge.js";
import { CONTENT_SRC, hasContent } from "./contentSrc.js";

const files = (dir: string): string[] => readdirSync(dir).flatMap(n => { const p = join(dir, n); return statSync(p).isDirectory() ? files(p) : n.endsWith(".json") ? [p] : []; });
const overlays = hasContent ? files(join(CONTENT_SRC, "overlays")) : [];

const base = {
  name: "Wall", type: "spell", flags: { "midi-qol": { entries: [{ id: "own", on: "use.end", do: [] }] } },
  system: { activities: {
    cast000000000000: { _id: "cast000000000000", type: "utility", name: "Create", range: { units: "ft", value: 120 }, regionBarrier: { enabled: false } },
    other00000000000: { _id: "other00000000000", type: "save", name: "" } } },
  effects: [{ _id: "eff0000000000000", name: "Burning", flags: {} }]
};
const overlay = {
  name: "Wall (overlay)", type: "spell",
  flags: { "midi-qol": { entries: [{ id: "given", on: "use.hit", if: "use.activity.id === 'cast000000000000'", do: [] }], overlay: { identifier: "wall", version: "2", changes: [
    { key: "system.activities.cast000000000000.regionBarrier.enabled", value: "true", type: "override" },
    { key: "system.activities.cast000000000000.range.units", value: "self", type: "override" },
    { key: "system.activities.cast000000000000.regionBarrier.sideDepth", value: "10", type: "override" },
    { key: "system.activities.gone000000000000.range.units", value: "self", type: "override" },
    { key: "name", value: "Wall of Fire", type: "override" }] } } },
  system: { activities: {
    stub000000000000: { _id: "stub000000000000", type: "utility", name: "Create", flags: { "midi-qol": { entries: [{ id: "step", on: "use.targeted", do: [] }] } } },
    side000000000000: { _id: "side000000000000", type: "damage", name: "Side Damage", midiProperties: { automationOnly: true } } } },
  effects: [
    { _id: "eff0000000000000", name: "Burning", flags: { "midi-qol": { overlayRole: true, entries: [{ id: "tick", on: "turnStart", do: [] }] } } },
    { _id: "ovNew00000000000", name: "Scorched", flags: {} }]
};

describe("an overlay merged with its base", () => {
  it("a change's text becomes the value its field takes", () => {
    expect([changeValue("true"), changeValue("false"), changeValue("10"), changeValue("self"), changeValue("[]"), changeValue("-1.5"), changeValue(3)]).toEqual([true, false, 10, "self", [], -1.5, 3]);
  });

  it("changed fields are set and marked with what they were; neither item is touched", () => {
    const before = JSON.stringify([base, overlay]);
    const { merged, marks } = mergeOverlay(base, overlay);
    const cast = (merged.system as any).activities.cast000000000000;
    expect([cast.regionBarrier, cast.range]).toEqual([{ enabled: true, sideDepth: 10 }, { units: "self", value: 120 }]);
    expect(merged.name).toBe("Wall of Fire");
    expect(marks.changes.map(c => [c.home, c.path, c.base, c.value])).toEqual([
      ["cast000000000000", "regionBarrier.enabled", false, true], ["cast000000000000", "range.units", "ft", "self"],
      ["cast000000000000", "regionBarrier.sideDepth", undefined, 10], ["item", "name", "Wall", "Wall of Fire"]]);
    expect(JSON.stringify([base, overlay])).toBe(before);
    expect((merged.flags as any)["midi-qol"].overlay).toBeUndefined();
  });

  it("entries go to the item, the base's activity of the same type and name, the base's effect with the same id; the rest is added", () => {
    const { merged, marks } = mergeOverlay(base, overlay);
    const m = merged as any;
    expect(m.flags["midi-qol"].entries.map((e: any) => e.id)).toEqual(["own", "given"]);
    expect(m.system.activities.cast000000000000.flags["midi-qol"].entries.map((e: any) => e.id)).toEqual(["step"]);
    expect(Object.keys(m.system.activities)).toEqual(["cast000000000000", "other00000000000", "side000000000000"]);
    expect(m.effects.map((e: any) => e.name)).toEqual(["Burning", "Scorched"]);
    expect(m.effects[0].flags["midi-qol"].entries.map((e: any) => e.id)).toEqual(["tick"]);
    expect(marks).toMatchObject({ activities: ["side000000000000"], effects: ["ovNew00000000000"],
      entries: ["item::given", "activity:cast000000000000:step", "effect:eff0000000000000:tick"] });
  });


  it("two parts of the overlay with one name the base lacks are both added (Tactical Planner's two Tactical Plan effects)", () => {
    const twin = { ...overlay, system: { activities: {
      a1: { _id: "a1", type: "utility", name: "Plan" }, a2: { _id: "a2", type: "utility", name: "Plan" } } },
      effects: [{ _id: "self", name: "Tactical Plan", flags: {} }, { _id: "allies", name: "Tactical Plan", flags: {} }] };
    const { merged, marks } = mergeOverlay(base, twin);
    expect((merged as any).effects.map((e: any) => e._id)).toEqual(["eff0000000000000", "self", "allies"]);
    expect(marks.effects).toEqual(["self", "allies"]);
    expect(Object.keys((merged as any).system.activities)).toEqual(["cast000000000000", "other00000000000", "a1", "a2"]);
  });

  it("what the overlay removes is taken from the base: activities by type and name, effects by name; never what it adds", () => {
    const removing = { ...overlay, flags: { "midi-qol": { overlay: { identifier: "wall", version: "3", removes: [
      { kind: "activity", type: "save", name: "" }, { kind: "activity", type: "utility", name: "Other" },
      { kind: "effect", name: "Burning" }, { kind: "effect", name: "Scorched" }] } } } };
    const { merged, marks } = mergeOverlay(base, removing);
    const activities = (merged.system as { activities: Record<string, unknown> }).activities;
    expect(Object.keys(activities).sort()).toEqual(["cast000000000000", "side000000000000"]);
    expect(marks.removed).toEqual({ activities: ["other00000000000"], effects: ["eff0000000000000"] });
    expect((merged.effects as { name: string }[]).map(e => e.name)).toEqual(["Scorched"]);
    expect(Object.keys(base.system.activities)).toContain("other00000000000");
  });
  it("a part the overlay removes is replaced by its own part of that name", () => {
    const replacing = {
      name: "Wall (overlay)", type: "spell",
      flags: { "midi-qol": { overlay: { identifier: "wall", version: "4", removes: [{ kind: "activity", type: "save", name: "" }, { kind: "effect", name: "Burning" }] } } },
      system: { activities: { newSave0000000000: { _id: "newSave0000000000", type: "save", name: "", save: { dc: { formula: "15" } } } } },
      effects: [{ _id: "newBurn000000000", name: "Burning", changes: [{ key: "system.attributes.ac.bonus", value: "-1" }] }]
    };
    const { merged, marks } = mergeOverlay(base, replacing);
    const activities = (merged.system as { activities: Record<string, unknown> }).activities;
    expect(Object.keys(activities).sort()).toEqual(["cast000000000000", "newSave0000000000"]);
    expect(marks.activities).toEqual(["newSave0000000000"]);
    expect(marks.removed).toEqual({ activities: ["other00000000000"], effects: ["eff0000000000000"] });
    expect((merged.effects as { _id: string }[]).map(e => e._id)).toEqual(["newBurn000000000"]);
    expect(marks.effects).toEqual(["newBurn000000000"]);
  });
  it("a removal with an id takes only that part: two unnamed saves are told apart", () => {
    const twoSaves = { ...base, system: { activities: {
      saveA00000000000: { _id: "saveA00000000000", type: "save", name: "" }, saveB00000000000: { _id: "saveB00000000000", type: "save", name: "" } } } };
    const byId = { name: "x", type: "spell", flags: { "midi-qol": { overlay: { identifier: "wall", removes: [{ kind: "activity", type: "save", name: "", id: "saveB00000000000" }] } } }, system: {}, effects: [] };
    const { merged, marks } = mergeOverlay(twoSaves, byId);
    expect(Object.keys((merged.system as { activities: Record<string, unknown> }).activities)).toEqual(["saveA00000000000"]);
    expect(marks.removed.activities).toEqual(["saveB00000000000"]);
  });
  it("a part carried in a base part's place (overlayReplaces) is added there, though another base part has its type and name", () => {
    const twoSaves = { ...base, system: { activities: {
      saveA00000000000: { _id: "saveA00000000000", type: "save", name: "" }, saveB00000000000: { _id: "saveB00000000000", type: "save", name: "" } } } };
    const replacing = { name: "x", type: "spell", effects: [],
      flags: { "midi-qol": { overlay: { identifier: "wall", removes: [{ kind: "activity", type: "save", name: "", id: "saveA00000000000" }] } } },
      system: { activities: { newSave000000000: { _id: "newSave000000000", type: "save", name: "", flags: { "midi-qol": { overlayReplaces: "saveA00000000000" } } } } } };
    const { merged, marks } = mergeOverlay(twoSaves, replacing);
    expect(Object.keys((merged.system as { activities: Record<string, unknown> }).activities).sort()).toEqual(["newSave000000000", "saveB00000000000"]);
    expect(marks.activities).toEqual(["newSave000000000"]);
    expect(marks.removed.activities).toEqual(["saveA00000000000"]);
  });
  it("an overlay with no removals removes nothing", () => {
    expect(mergeOverlay(base, overlay).marks.removed).toEqual({ activities: [], effects: [] });
  });
  it("every overlay in the pack merges with an empty base without losing what it carries", () => {
    for (const file of overlays) {
      const source = JSON.parse(readFileSync(file, "utf8")) as Record<string, unknown>;
      const { merged, marks } = mergeOverlay({ name: "base", type: source.type, system: { activities: {} }, effects: [] }, source);
      const carried = Object.keys((source.system as any)?.activities ?? {}).length;
      expect(Object.keys((merged.system as any).activities).length, file).toBe(carried);
      expect(marks.activities.length, file).toBe(carried);
    }
  });
});
