import { describe, expect, it } from "vitest";
import { passedOverChoice } from "../src/module/lib/rollChoice.js";

const choices = [{ value: "str", label: "Strength", modifier: "+0" }, { value: "dex", label: "Dexterity", modifier: "+2" }];
const none = { hasAdvantage: false, hasDisadvantage: false };

describe("passedOverChoice", () => {
  it("the higher bonus has disadvantage", () => {
    expect(passedOverChoice(choices, { str: none, dex: { hasAdvantage: false, hasDisadvantage: true } }, "str")).toEqual({ label: "Dexterity", modifier: "+2", reason: "disadvantage" });
  });
  it("the rolled one has advantage", () => {
    expect(passedOverChoice(choices, { str: { hasAdvantage: true, hasDisadvantage: false }, dex: none }, "str")).toEqual({ label: "Dexterity", modifier: "+2", reason: "advantage" });
  });
  it("the highest bonus rolled: nothing to say", () => {
    expect(passedOverChoice(choices, { str: none, dex: none }, "dex")).toBeUndefined();
  });
  it("a lower bonus with no advantage reason: nothing claimed", () => {
    expect(passedOverChoice(choices, { str: none, dex: none }, "str")).toBeUndefined();
  });
});
