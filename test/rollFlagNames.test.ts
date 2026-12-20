import { describe, expect, it } from "vitest";
import { advantageFlagNames, failSuccessFlags } from "../src/module/lib/rollFlagNames.js";

describe("advantageFlagNames: a roll's advantage flags from its scopes", () => {
  it("names the four kinds for every scope, in the order given", () => {
    const names = advantageFlagNames(["all", "attack.all", "attack.mwak"]);
    expect(names.advantageFlags).toEqual(["advantage.all", "advantage.attack.all", "advantage.attack.mwak"]);
    expect(names.disadvantageFlags).toEqual(["disadvantage.all", "disadvantage.attack.all", "disadvantage.attack.mwak"]);
    expect(names.noAdvantageFlags).toEqual(["noAdvantage.all", "noAdvantage.attack.all", "noAdvantage.attack.mwak"]);
    expect(names.noDisadvantageFlags).toEqual(["noDisadvantage.all", "noDisadvantage.attack.all", "noDisadvantage.attack.mwak"]);
  });
  it("leaves out an empty scope (no ability, no school)", () => {
    expect(advantageFlagNames(["all", undefined, false, ""]).advantageFlags).toEqual(["advantage.all"]);
  });
  it("gives no grants flags unless grants scopes are given", () => {
    expect(advantageFlagNames(["all"]).sourceAdvantageFlags).toBeUndefined();
  });
  it("names the opponent's grants for the grants scopes, every kind with the widest scope", () => {
    const names = advantageFlagNames(["all", "save.dex"], ["all", "save.all", undefined]);
    expect(names.sourceAdvantageFlags).toEqual(["grants.advantage.all", "grants.advantage.save.all"]);
    expect(names.sourceDisadvantageFlags).toEqual(["grants.disadvantage.all", "grants.disadvantage.save.all"]);
    expect(names.sourceNoAdvantageFlags).toEqual(["grants.noAdvantage.all", "grants.noAdvantage.save.all"]);
    expect(names.sourceNoDisadvantageFlags).toEqual(["grants.noDisadvantage.all", "grants.noDisadvantage.save.all"]);
  });
});

describe("failSuccessFlags: a roll's fail and success flags", () => {
  it("names fail and success for every scope, with the roll fields and no min/max lists", () => {
    expect(failSuccessFlags(["all", "ability.all", undefined, "save.school.evo"], ["abilities.dex.save.roll"])).toEqual({
      failFlags: ["fail.all", "fail.ability.all", "fail.save.school.evo"],
      successFlags: ["success.all", "success.ability.all", "success.save.school.evo"],
      maxFlags: [], minFlags: [], fieldPaths: ["abilities.dex.save.roll"]
    });
  });
  it("with no scopes only the roll fields apply", () => {
    expect(failSuccessFlags([], ["abilities.str.check.roll"]).failFlags).toEqual([]);
  });
});
