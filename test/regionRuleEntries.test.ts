import { describe, expect, it } from "vitest";
import { AREA_EVENTS, isAreaEvent, onArea, regionRulesAsEntries } from "../src/module/lib/entries/regionRuleEntries.js";

describe("an area's rules in their first form, read as entries", () => {
  it("each trigger is its area event, each action its rule action on the creature in the area", () => {
    expect(regionRulesAsEntries([
      { trigger: "entry", action: "useActivity", targetId: "burn" },
      { trigger: "turnStart", action: "applyEffect", targetId: "effect0000000001" },
      { trigger: "exit", action: "removeEffect", targetId: "effect0000000001" },
      { trigger: "turnEnd", action: "useActivity", targetId: "burn" }
    ])).toEqual([
      { id: "region.0", on: "area.entered", do: [{ type: "use", activity: "burn" }] },
      { id: "region.1", on: "area.turnStart", do: [{ type: "effect", mode: "apply", what: "effect0000000001", to: "target" }] },
      { id: "region.2", on: "area.left", do: [{ type: "effect", mode: "remove", what: "effect0000000001", to: "target" }] },
      { id: "region.3", on: "area.turnEnd", do: [{ type: "use", activity: "burn" }] }
    ]);
  });
  it("a rule with no target, or a trigger or action it doesn't know, is left out; the others keep their place's id", () => {
    expect(regionRulesAsEntries([
      { trigger: "entry", action: "useActivity", targetId: "" },
      { trigger: "midnight", action: "useActivity", targetId: "burn" },
      { trigger: "entry", action: "dance", targetId: "burn" },
      { trigger: "entry", action: "useActivity", targetId: "burn" }
    ]).map(entry => entry.id)).toEqual(["region.3"]);
    expect(regionRulesAsEntries(undefined)).toEqual([]);
    expect(regionRulesAsEntries(null)).toEqual([]);
  });
  it("the area's events are told from others, alone or among an entry's several", () => {
    expect(Object.values(AREA_EVENTS).every(isAreaEvent)).toBe(true);
    expect(isAreaEvent("turnStart")).toBe(false);
    expect(isAreaEvent(undefined)).toBe(false);
    expect(onArea({ on: ["use.hit", "area.left"] })).toBe(true);
    expect(onArea({ on: "use.hit" })).toBe(false);
  });
});
