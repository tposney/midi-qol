import { describe, expect, it } from "vitest";
import { actionKindsOf, movementBudget } from "../src/module/services/economy/movementRules.js";

describe("movement budget", () => {
  it("allows a speed per dash, never below nothing remaining", () => {
    expect(movementBudget(10, 30, 0)).toEqual({ allowed: 30, remaining: 20 });
    expect(movementBudget(40, 30, 1)).toEqual({ allowed: 60, remaining: 20 });
    expect(movementBudget(70, 30, 1)).toEqual({ allowed: 60, remaining: 0 });
    expect(movementBudget(0, 0, 2)).toEqual({ allowed: 0, remaining: 0 });
  });
  it("recognises a Dash or Disengage by the activity's identifier or name, or its item's when it is the only one", () => {
    expect(actionKindsOf({ name: "Dash" })).toEqual(["dash"]);
    expect(actionKindsOf({ identifier: "disengage", name: "Use" })).toEqual(["disengage"]);
    const only = { system: { identifier: "dash", activities: { size: 1 } } } as any;
    expect(actionKindsOf({ name: "Use", item: only })).toEqual(["dash"]);
    const several = { system: { identifier: "cunning-action", activities: { size: 3 } } } as any;
    expect(actionKindsOf({ name: "Hide", item: several })).toEqual([]);
    expect(actionKindsOf({ name: "Disengage", item: several })).toEqual(["disengage"]);
    expect(actionKindsOf(undefined)).toEqual([]);
    // dnd5e 6.1's shared effects: Step of the Wind (Focus Point) applies both
    const effects = [{ uuid: "Compendium.dnd5e.effects.ActiveEffect.DovP6Uo8YmIohHeK" }, { uuid: "Compendium.dnd5e.effects.ActiveEffect.XoEv3BmHKAGLFX3m" }];
    expect(actionKindsOf({ name: "Step of the Wind (Focus Point)", effects }).sort()).toEqual(["dash", "disengage"]);
  });
});
