import { describe, expect, it } from "vitest";
import { branchFor } from "../src/module/lib/entries/branches.js";
import type { EntryAction } from "../src/module/lib/entries/types.js";

const swallow = [{ type: "effect" }], other = [{ type: "end" }];
const use = (branches: object) => ({ type: "use", ...branches }) as unknown as EntryAction;

describe("branchFor: a use whose attack also had a save", () => {
  it("is judged by the hit when the action has only hit / miss branches", () => {
    expect(branchFor(use({ ifHit: swallow }), "use", { success: false, rolled: "save", hit: true })).toBe(swallow);
    expect(branchFor(use({ ifHit: swallow, ifMissed: other }), "use", { hit: false })).toBe(other);
    expect(branchFor(use({ ifHit: swallow }), "use", { hit: false })).toBeUndefined();
  });
  it("is judged by the save when the action has a branch for it", () => {
    expect(branchFor(use({ ifHit: swallow, ifFailed: other }), "use", { success: false, rolled: "save", hit: true })).toBe(other);
    expect(branchFor(use({ ifHit: swallow, ifFailed: other }), "use", { success: true, rolled: "save", hit: true })).toBeUndefined();
  });
  it("an attack with no save is unchanged", () => {
    expect(branchFor(use({ ifHit: swallow }), "use", { success: true, rolled: "attack", hit: true })).toBe(swallow);
    expect(branchFor(use({ ifHit: swallow }), "use", { success: false, rolled: "attack", hit: false })).toBeUndefined();
  });
});
