import { describe, expect, it } from "vitest";
import { overtimeAsEntries } from "../src/module/lib/entries/overtimeConvert.js";

describe("an OverTime spec as rules", () => {
  it("damage each turn", () => {
    const { entries, problems } = overtimeAsEntries({ turn: "start", damageRoll: "2d6", damageType: "fire", label: "Burning" });
    expect(problems).toEqual([]);
    expect(entries).toEqual([{ id: "overtime", on: "turnStart", label: "Burning", do: [{ type: "damage", formula: "2d6", damageType: "fire", perStack: true, label: "Burning" }] }]);
  });
  it("a save each turn ends it; damage on a failure, half on a save; a formula DC kept", () => {
    const { entries, problems } = overtimeAsEntries({ turn: "end", saveAbility: "con", saveDC: "@attributes.spelldc", damageRoll: "1d8 * @stackCount", damageType: "poison", saveDamage: "halfdamage", saveMagic: "true", damageBeforeSave: "true" });
    expect(problems).toEqual([]);
    expect(entries).toEqual([{ id: "overtime", on: "turnEnd", do: [{ type: "save", ability: "con", dc: "@attributes.spelldc", magic: true,
      damage: "1d8 * @stackCount", damageType: "poison", onSave: "half", damageFirst: true, ifSaved: [{ type: "end" }] }] }]);
  });
  it("counts: three saves end it, three fails apply an effect and make it permanent; consecutive counts reset", () => {
    const { entries } = overtimeAsEntries({ saveAbility: "con|wis", saveDC: "15", applyCondition: "!statuses.has('prone')" },
      { save: { count: 3, mode: "remove", consecutive: true }, fail: { count: 3, mode: "permanent", consecutive: false, effectSpec: "petrified" } });
    expect(entries[0].if).toBe("!statuses.has('prone')");
    expect(entries[0].do).toEqual([{ type: "save", ability: ["con", "wis"], dc: 15,
      ifSaved: [{ type: "count", counts: "saves", max: 3, mode: "remove" }],
      ifFailed: [{ type: "count", counts: "fails", max: 3, mode: "permanent", replacement: "petrified", reset: 3 }] }]);
  });
  it("a skill check, its card, a removal condition", () => {
    const { entries, problems } = overtimeAsEntries({ rollType: "skill", saveAbility: "ath|acr", saveDC: "12", chatFlavor: "\"Struggles\"", rollMode: "gmroll", killAnim: "true", macro: "ItemMacro", allowIncapacitated: "1", removeCondition: "!effects.some(e => e.name === 'Web')" });
    expect(problems).toEqual([]);
    expect(entries[0].do).toEqual([{ type: "check", skill: ["ath", "acr"], dc: 12, flavor: "Struggles", rollMode: "gmroll", killAnim: true, macro: "ItemMacro", incapacitated: true, ifPassed: [{ type: "end" }] },
      { type: "end", if: "!effects.some(e => e.name === 'Web')" }]);
  });
  it("an action save: the bearer's action, the damage still each turn", () => {
    const { entries } = overtimeAsEntries({ actionSave: "roll", saveAbility: "str", saveDC: "13", damageRoll: "1d6", damageType: "piercing", label: "Ensnared" }, {}, "ot2");
    expect(entries.map(e => [e.id, e.on])).toEqual([["ot2-action", "action"], ["ot2", "turnStart"]]);
    expect(entries[0].do).toEqual([{ type: "save", ability: "str", dc: 13, label: "Ensnared", ifSaved: [{ type: "end" }] }]);
    expect(entries[1].do).toEqual([{ type: "damage", formula: "1d6", damageType: "piercing", perStack: true, label: "Ensnared" }]);
  });
  it("what it can't say is reported", () => {
    expect(overtimeAsEntries({ saveAbility: "con", damageRoll: "1d4" }).problems).toEqual(["a save or check needs saveAbility and saveDC: only its damage is kept"]);
    expect(overtimeAsEntries({ damageRoll: "1d4", autoRollDamage: "false", itemName: "X" }).problems).toEqual(["autoRollDamage=false: a rule's tick always rolls by itself", "itemName=X: not used"]);
    expect(overtimeAsEntries({ turn: "end" })).toEqual({ entries: [], problems: ["nothing to do each turn"] });
  });
});
