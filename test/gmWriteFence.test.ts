import { describe, expect, it } from "vitest";
import { gmMayUpdate } from "../src/module/lib/gmWriteFence.js";

describe("GM write fence", () => {
  it("allows any field of the listed document types", () => {
    expect(gmMayUpdate("Actor", { "system.attributes.death.success": 0 })).toBe(true);
    expect(gmMayUpdate("Token", { hidden: true, elevation: 10 })).toBe(true);
  });

  it("refuses document types it doesn't list", () => {
    expect(gmMayUpdate("User", { role: 4 })).toBe(false);
    expect(gmMayUpdate("Scene", { active: true })).toBe(false);
  });

  it("allows only the named fields of a region or placeable, nested or dotted", () => {
    expect(gmMayUpdate("Region", { "flags.midi-qol.areaState": { hits: 1 } })).toBe(true);
    expect(gmMayUpdate("Region", { flags: { "midi-qol": { entryLimits: [] } } })).toBe(true);
    expect(gmMayUpdate("placeable", { "flags.midi-qol.entryLimits": [{ key: "a", stamp: "s", count: 1 }] })).toBe(true);
    expect(gmMayUpdate("Region", { "flags.midi-qol.areaState": {}, "shapes": [] })).toBe(false);
    expect(gmMayUpdate("placeable", { "flags.midi-qol.areaState": {} })).toBe(false);
    expect(gmMayUpdate("Region", { "flags.midi-qol.areaStateX": 1 })).toBe(false);
  });

  it("names a field by its deletion or replacement operator", () => {
    expect(gmMayUpdate("Region", { "flags.midi-qol.-=areaState": null })).toBe(true);
    expect(gmMayUpdate("Region", { "flags.midi-qol.==entryLimits": [] })).toBe(true);
    expect(gmMayUpdate("Region", { "-=flags": null })).toBe(false);
  });
});
