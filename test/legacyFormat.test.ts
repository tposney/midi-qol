import { describe, expect, it } from "vitest";
import { isLegacyEntries, migrateAction, migrateEntry, migrateWho } from "../src/module/lib/entries/legacyFormat.js";

describe("the old entry format", () => {
  it("moves an action's key into its type and its value into named fields", () => {
    expect(migrateAction({ damage: "2d6", type: "fire", to: "self" })).toEqual({ type: "damage", formula: "2d6", damageType: "fire", to: "self" });
    expect(migrateAction({ heal: "1d4", type: "temphp" })).toEqual({ type: "heal", formula: "1d4", healingType: "temphp" });
    expect(migrateAction({ move: { push: 10, from: "user" }, to: "target" })).toEqual({ type: "move", push: 10, from: "user", to: "target" });
    expect(migrateAction({ bonus: { kind: "add", formula: "1d4" }, rolls: ["attack"] })).toEqual({ type: "bonus", kind: "add", formula: "1d4", rolls: ["attack"] });
    expect(migrateAction({ end: true })).toEqual({ type: "end" });
    expect(migrateAction({ transfer: { to: "origin", type: "none" } })).toEqual({ type: "transfer", to: "origin", damageType: "none" });
    expect(migrateAction({ change: { damageType: { to: "force" }, range: "@value * 2" } })).toEqual({ type: "change", retype: { to: "force" }, range: "@value * 2" });
    expect(migrateAction({ enchant: "longsword", effect: "Flame" })).toEqual({ type: "enchant", item: "longsword", profile: "Flame" });
    expect(migrateAction({ table: { id: "t", rows: [{ range: [1, 2], do: [{ end: true }] }] } }))
      .toEqual({ type: "table", id: "t", rows: [{ range: [1, 2], do: [{ type: "end" }] }] });
    expect(migrateAction({ state: { type: 1 } })).toEqual({ type: "state", values: { type: 1 } });
  });

  it("reads saves and checks by what they roll, keeping their branches", () => {
    expect(migrateAction({ save: "applying", then: [{ end: true }] })).toEqual({ type: "save", applying: true, then: [{ type: "end" }] });
    expect(migrateAction({ check: { ability: "str", skill: "ath", dc: 12 }, by: "attacker" })).toEqual({ type: "check", ability: "str", skill: "ath", dc: 12, by: "attacker" });
    expect(migrateAction({ save: "activity:abc", damage: "1d6", type: "cold" })).toEqual({ type: "save", activity: "abc", damage: "1d6", damageType: "cold" });
    expect(migrateAction({ use: "activity:this", to: "target" })).toEqual({ type: "use", activity: "this", to: "target" });
    expect(migrateAction({ use: "Burning" })).toEqual({ type: "use", overtime: "Burning" });
  });

  it("leaves a flat action as it is, including a save's damage field", () => {
    const flat = { type: "save", ability: "con", dc: 15, damage: "2d6", damageType: "fire" };
    expect(migrateAction(flat)).toBe(flat);
    expect(migrateAction({ type: "myModule.thing", value: 1 }, ["myModule.thing"])).toEqual({ type: "myModule.thing", value: 1 });
  });

  it("makes who an object", () => {
    expect(migrateWho("self")).toEqual({ is: "self" });
    expect(migrateWho({ within: "reach", of: "self" })).toEqual({ is: "near", within: "reach", of: "self" });
    expect(migrateWho(["self", { within: 5, of: "bearer" }])).toEqual([{ is: "self" }, { is: "near", within: 5, of: "bearer" }]);
    expect(migrateWho({ is: "origin" })).toEqual({ is: "origin" });
  });

  it("converts whole entries and says whether any were old", () => {
    const old = [{ id: "a", on: "hit", who: "self", do: [{ damage: "1d6" }] }];
    expect(isLegacyEntries(old)).toBe(true);
    const converted = old.map(entry => migrateEntry(entry));
    expect(converted).toEqual([{ id: "a", on: "hit", who: { is: "self" }, do: [{ type: "damage", formula: "1d6" }] }]);
    expect(isLegacyEntries(converted)).toBe(false);
  });
});
