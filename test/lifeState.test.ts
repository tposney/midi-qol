import { describe, expect, it } from "vitest";
import { register, setServiceProblemReporter, unregister } from "../src/module/api/services.js";
import { defineLifeStateService, lifeDownMarker, lifeIsDown } from "../src/module/services/lifeState/service.js";
import { defineOutcomeServices, saveOutcomeAnswer, saveOutcomeOverride } from "../src/module/services/outcomeRules/service.js";

const actor = {} as Actor.Implementation;
const status = { id: "dead" } as CONFIG.StatusEffect;

describe("lifeState service", () => {
  defineLifeStateService();
  it("asks the highest priority provider; with none, nobody is down", () => {
    expect(lifeIsDown(actor)).toBe(false);
    expect(lifeDownMarker(actor)).toBeUndefined();
    register("lifeState", "t.low", { isDown: () => false, downMarker: () => undefined }, { priority: 0 });
    register("lifeState", "t.high", { isDown: () => true, downMarker: () => ({ status, defeated: true }) }, { priority: 10 });
    try {
      expect(lifeIsDown(actor)).toBe(true);
      expect(lifeDownMarker(actor)).toEqual({ status, defeated: true });
    } finally { unregister("lifeState", "t.low"); unregister("lifeState", "t.high"); }
  });

  it("a provider that throws answers not down and no marker, and is reported", () => {
    const problems: string[] = [];
    setServiceProblemReporter((serviceId, _provider, message) => problems.push(`${serviceId}: ${message}`));
    register("lifeState", "t.throws", { isDown: () => { throw new Error("x"); }, downMarker: () => { throw new Error("y"); } });
    try {
      expect(lifeIsDown(actor)).toBe(false);
      expect(lifeDownMarker(actor)).toBeUndefined();
      expect(problems).toEqual(["lifeState: isDown failed", "lifeState: downMarker failed"]);
    } finally { unregister("lifeState", "t.throws"); }
  });
});

describe("saveOutcome answers", () => {
  it("the first answer, highest priority first, with its saver kind; the target reaches the contributor", () => {
    defineOutcomeServices();
    const target = { uuid: "Scene.s.Token.t" } as TokenDocument.Implementation;
    register("saveOutcome", "t.low", { for: () => ({ success: false }) }, { priority: 0 });
    register("saveOutcome", "t.high", { for: (q: { target?: TokenDocument.Implementation }) => q.target === target ? { success: true, saver: "super" as const } : undefined }, { priority: 10 });
    try {
      const query = { total: 5, dc: 15, critical: false, fumble: false };
      expect(saveOutcomeAnswer({ ...query, target })).toEqual({ success: true, saver: "super" });
      expect(saveOutcomeAnswer(query)).toEqual({ success: false });
      expect(saveOutcomeOverride({ ...query, target })).toBe(true);
    } finally { unregister("saveOutcome", "t.low"); unregister("saveOutcome", "t.high"); }
  });
});
