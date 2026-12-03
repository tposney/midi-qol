import { afterEach, describe, expect, it } from "vitest";
import { compatibilityWarnings } from "./setup.js";
import { belongsToItem, QUIET_PROFILES, quietProfile, runsMacros, runsTargetMacros, useQuiet } from "../src/module/lib/useCause.js";

// A quiet use: automation launched it, and the user's other automation stays out of it
const use = (workflowOptions: object) => ({ workflowOptions }) as Parameters<typeof useQuiet>[0];

describe("quiet uses", () => {
  afterEach(() => { compatibilityWarnings.length = 0; });

  it("workflowOptions.quiet says how quiet; anything else is not quiet", () => {
    expect(useQuiet(use({}))).toBe("");
    expect(useQuiet(use({ quiet: "others" }))).toBe("others");
    expect(useQuiet(use({ quiet: "all" }))).toBe("all");
    expect(useQuiet(use({ quiet: true }))).toBe("");
    expect(compatibilityWarnings).toEqual([]);
  });

  it("the old options still work, with a warning naming the new one; the new option wins", () => {
    expect(useQuiet(use({ noOnUseMacro: true }))).toBe("all");
    expect(useQuiet(use({ onlyOnUseItemMacros: true }))).toBe("others");
    expect(useQuiet(use({ noOnUseMacro: false }))).toBe("");
    expect(compatibilityWarnings.map(w => w.message).join(" ")).toMatch(/noOnUseMacro is now quiet: "all".*onlyOnUseItemMacros is now quiet: "others"/);
    expect(compatibilityWarnings[0].options).toMatchObject({ since: "14.20.0", until: "14.24.0" });
    compatibilityWarnings.length = 0;
    expect(useQuiet(use({ quiet: "others", noOnUseMacro: true }))).toBe("others");
    expect(compatibilityWarnings).toEqual([]);
  });

  it("what a quiet use leaves out is looked up in one table, by the option's value", () => {
    expect(Object.keys(QUIET_PROFILES)).toEqual(["", "others", "all"]);
    // Not quiet: everything runs
    expect(runsMacros(use({}), "preAttackRoll")).toBe(true);
    expect(runsMacros(use({}), "preStart", true)).toBe(true);
    expect(quietProfile(use({}))).toMatchObject({ actorMacros: true, otherRules: true });
    // others: every pass still calls macros, but only the used item's; the user's other rules stay out
    expect(runsMacros(use({ quiet: "others" }), "preAttackRoll")).toBe(true);
    expect(quietProfile(use({ quiet: "others" }))).toMatchObject({ actorMacros: false, otherRules: false, stepMacros: true });
    // all: the passes noOnUseMacro always left out, and the steps' passes
    expect(runsMacros(use({ quiet: "all" }), "preAttackRoll")).toBe(false);
    expect(runsMacros(use({ quiet: "all" }), "postActiveEffects")).toBe(false);
    expect(runsMacros(use({ quiet: "all" }), "preStart", true)).toBe(false);
    expect(runsMacros(use({ noOnUseMacro: true }), "preCheckHits")).toBe(false);
    // The four it never left out
    for (const pass of ["preTargeting", "preItemRoll", "preDamageRollConfig", "preDamageApplication"]) expect(runsMacros(use({ quiet: "all" }), pass)).toBe(true);
    // A name that isn't a profile is not quiet
    expect(runsMacros(use({ quiet: "nonsense" }), "preAttackRoll")).toBe(true);
  });

  // Review finding: the two old options together must not bring the actor's macros back
  it("both old options together: noOnUseMacro's passes, and the actor's macros out of the rest", () => {
    const both = use({ noOnUseMacro: true, onlyOnUseItemMacros: true });
    expect(runsMacros(both, "preAttackRoll")).toBe(false);
    expect(runsMacros(both, "preItemRoll")).toBe(true);
    expect(quietProfile(both).actorMacros).toBe(false);
    expect(quietProfile(use({ noOnUseMacro: true })).actorMacros).toBe(true);
    expect(quietProfile(use({ quiet: "all", onlyOnUseItemMacros: true })).actorMacros).toBe(true);
  });

  it("the targets' macros are left out by their own option, for every target pass", () => {
    expect(runsTargetMacros(use({}), "isHit")).toBe(true);
    expect(runsTargetMacros(use({ noTargetOnUseMacro: true }), "isHit")).toBe(false);
    expect(runsTargetMacros(use({ quiet: "all" }), "isHit")).toBe(true);
  });

  it("a rule belongs to the used item when it is on the item, its activities or its effects (an applied effect is asked by its item's uuid)", () => {
    const item = "Actor.a.Item.sword";
    expect(belongsToItem(item, item)).toBe(true);
    expect(belongsToItem(item, `${item}.Activity.x`)).toBe(true);
    expect(belongsToItem(item, `${item}.ActiveEffect.e`)).toBe(true);
    expect(belongsToItem(item, "Actor.a.ActiveEffect.e")).toBe(false);
    expect(belongsToItem(item, "Actor.a.Item.swordsman")).toBe(false);
    expect(belongsToItem(undefined, item)).toBe(false);
  });
});
