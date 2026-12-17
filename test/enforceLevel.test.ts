import { describe, expect, it } from "vitest";
import { enforceLevel } from "../src/module/services/economy/enforce.js";

const character = { type: "character" };
const npc = { type: "npc" };

describe("enforceLevel: an Enforce setting for an actor", () => {
  it("none is off, displayOnly shows, for every actor", () => {
    for (const actor of [character, npc]) {
      expect(enforceLevel("none", actor)).toBe("off");
      expect(enforceLevel(undefined, actor)).toBe("off");
      expect(enforceLevel("displayOnly", actor)).toBe("show");
    }
  });
  it("character and all warn; refuseCharacter and refuseAll refuse", () => {
    expect(enforceLevel("character", character)).toBe("warn");
    expect(enforceLevel("character", npc)).toBe("off");
    expect(enforceLevel("all", npc)).toBe("warn");
    expect(enforceLevel("refuseCharacter", character)).toBe("enforce");
    expect(enforceLevel("refuseCharacter", npc)).toBe("off");
    expect(enforceLevel("refuseAll", npc)).toBe("enforce");
  });
});
