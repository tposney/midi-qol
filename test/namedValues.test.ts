import { describe, expect, it } from "vitest";
import { isNamedValue, namedValue, withChoiceValues, withNamedValues } from "../src/module/lib/entries/namedValues.js";

const data = { config: { type: "fire", abilities: ["str", "dex"], n: 3, off: "" }, choices: { pick: "cold", "hex.drop": "acid", several: ["a", "b"], nested: { deep: 1 } } };

describe("values an action names", () => {
  it("reads a setting or a choice, a dotted rule id whole", () => {
    expect(isNamedValue("@config.type")).toBe(true);
    expect(isNamedValue("1d6 + @config.n")).toBe(false);
    expect(isNamedValue("choices.pick")).toBe(false);
    expect(namedValue(data, "@config.type")).toBe("fire");
    expect(namedValue(data, "@choices.hex.drop")).toBe("acid");
    expect(namedValue(data, "@choices.nested.deep")).toBe(1);
    expect(namedValue(data, "@choices.none")).toBeUndefined();
    expect(namedValue({}, "@config.type")).toBeUndefined();
    expect(namedValue(data, "fire")).toBe("fire");
  });

  it("puts each value in place of the field that names it", () => {
    const action = { type: "damage", formula: "@config.n", dc: "@config.n", damageType: "@config.type", to: "target", if: "@config.type" };
    const ran = withNamedValues(action, data, key => key === "formula" ? "text" : key === "dc" ? "numeric" : undefined);
    // A formula takes a number as its text, a numeric formula as the number; an action's own fields are never values
    expect(ran).toEqual({ type: "damage", formula: "3", dc: 3, damageType: "fire", to: "target", if: "@config.type" });
    expect(action.damageType).toBe("@config.type");
    // A choice made for each target is no formula: left to the formula's roll data (Magic Missile's darts)
    const darts = { type: "damageChange", multiplier: "@choices.darts" };
    expect(withNamedValues(darts, { choices: { darts: { "Scene.a.Token.b": 3 } } }, () => "numeric")).toBe(darts);
    // Part of a longer formula: left to the formula's roll data
    expect(withNamedValues({ type: "damage", formula: "1d6 + @config.n" }, data, () => "text").formula).toBe("1d6 + @config.n");
  });

  it("leaves out a field whose setting is empty or whose choice was not made", () => {
    expect(withNamedValues({ type: "damage", damageType: "@choices.none", label: "@config.off" }, data)).toEqual({ type: "damage" });
    expect(withNamedValues({ type: "damageChange", damageTypes: "@config.noneChosen" }, { config: { noneChosen: [] } })).toEqual({ type: "damageChange" });
  });

  it("gives a list's item its value or values", () => {
    expect(withNamedValues({ type: "check", ability: ["@config.abilities", "con", "@choices.none"], skill: "@choices.several" }, data))
      .toEqual({ type: "check", ability: ["str", "dex", "con"], skill: ["a", "b"] });
  });

  it("returns the action itself when it names nothing, and never looks inside its branches", () => {
    const action = { type: "save", ability: ["wis"], ifSaved: [{ type: "damage", damageType: "@config.type" }] };
    expect(withNamedValues(action, data)).toBe(action);
  });
});

describe("choices in an effect change's value", () => {
  it("puts a chosen text or number in place, leaves anything else as written", () => {
    expect(withChoiceValues("@choices.pick", data)).toBe("cold");
    expect(withChoiceValues("@choices.hex.drop", data)).toBe("acid");
    expect(withChoiceValues("@choices.nested.deep + 1", data)).toBe("1 + 1");
    expect(withChoiceValues("@choices.several", data)).toBe("@choices.several");
    expect(withChoiceValues("@choices.missing", data)).toBe("@choices.missing");
    expect(withChoiceValues("@choices.pick", {})).toBe("@choices.pick");
  });
});
