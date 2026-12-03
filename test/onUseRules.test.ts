import { describe, expect, it } from "vitest";
import { onUseLines, onUseRules, onUseText } from "../src/module/lib/entries/onUseRules.js";

const passes = { use: ["preItemRoll", "preAttackRoll", "postActiveEffects"], target: ["preAttack", "isHit", "isSaveFailure"], renamed: { isPreAttacked: "preAttack", isSaveFail: "isSaveFailure" } };

describe("on-use macro tables as rules", () => {
  it("reads the stored text: a pass in brackets, none is postActiveEffects", () => {
    expect(onUseLines("[preAttackRoll]ItemMacro, Flourish,[isHit]ItemMacro.Compendium.x.y")).toEqual([
      { option: "preAttackRoll", macroName: "ItemMacro" }, { option: "postActiveEffects", macroName: "Flourish" }, { option: "isHit", macroName: "ItemMacro.Compendium.x.y" }]);
  });

  it("an item's line is a rule at the pass's point, about uses of the item, the macro told its pass and OnUse", () => {
    const { rules, problems } = onUseRules([{ option: "preattackroll", macroName: "Flourish" }], passes, "item");
    expect(problems).toEqual([]);
    expect(rules).toEqual([{ id: "onUse.0", on: "point:use.preAttackRoll", who: { is: "this" }, do: [{ type: "macro", name: "Flourish", tag: "OnUse", pass: "preAttackRoll" }] }]);
  });

  it("an actor's use pass is about any use by the creature; a target pass about the creature, told TargetOnUse", () => {
    const { rules } = onUseRules([{ option: "preItemRoll", macroName: "A" }, { option: "isHit", macroName: "B" }], passes, "actor");
    expect(rules.map(rule => [rule.on, rule.who.is, rule.do[0].tag])).toEqual([["point:use.preItemRoll", "self", "OnUse"], ["point:target.isHit", "self", "TargetOnUse"]]);
  });

  it("an old target pass name runs at today's point and is still what the macro is told", () => {
    const { rules } = onUseRules([{ option: "isPreAttacked", macroName: "B" }, { option: "isSaveFail", macroName: "C" }], passes, "actor");
    expect(rules.map(rule => [rule.on, rule.do[0].pass])).toEqual([["point:target.preAttack", "isPreAttacked"], ["point:target.isSaveFailure", "isSaveFail"]]);
  });

  it("all is every use pass; a blank name the item's own macro; the order is the table's", () => {
    const { rules } = onUseRules([{ option: "all", macroName: "" }, { option: "preAttackRoll", macroName: "B" }], passes, "item");
    expect(rules[0].on).toEqual(["point:use.preItemRoll", "point:use.preAttackRoll", "point:use.postActiveEffects"]);
    expect(rules[0].do[0]).toEqual({ type: "macro", name: "ItemMacro", tag: "OnUse", ownMacro: true });
    expect(rules.map(rule => rule.id)).toEqual(["onUse.0", "onUse.1"]);
  });

  it("a pass that doesn't exist is reported, not made a rule", () => {
    const { rules, problems } = onUseRules([{ option: "preNothing", macroName: "X" }], passes, "item");
    expect(rules).toEqual([]);
    expect(problems).toEqual(["preNothing: not a pass (X)"]);
  });

  it("what converts and what stays: a target's pass on an item and a pass that isn't one stay in the table", () => {
    const lines = onUseLines("[preAttackRoll]A,[isHit]B,[damageBonus]C,[postActiveEffects]D");
    const { rules, problems, converted } = onUseRules(lines, passes, "item");
    expect(converted).toEqual([0, 3]);
    expect(rules.map(rule => rule.id)).toEqual(["onUse.0", "onUse.3"]);
    expect(problems).toHaveLength(2);
    expect(onUseText(lines.filter((_line, index) => !converted.includes(index)))).toBe("[isHit]B,[damageBonus]C");
  });
});
