import { describe, expect, it } from "vitest";
import { useConsume } from "../src/module/lib/useConsume.js";

describe("a use's consumption, made complete as it starts", () => {
  it("false: no part spent", () => {
    expect(useConsume({ consume: false })).toEqual({ action: false, bonusAction: false, reaction: false, resources: false, spellSlot: false });
  });
  it("true or nothing given: every part as the use costs", () => {
    for (const consume of [true, undefined]) expect(Object.values(useConsume({ consume })).every(v => v === undefined)).toBe(true);
  });
  it("by part: those named, the rest as the use costs", () => {
    expect(useConsume({ consume: { action: false } })).toMatchObject({ action: false, resources: undefined, spellSlot: undefined, reaction: undefined });
  });
  it("taken as a reaction: the reaction spent, not the action or bonus action, its resources and slot as it costs", () => {
    for (const consume of [true, undefined, false]) {
      const parts = useConsume({ consume, midiOptions: { isReaction: true } });
      expect(parts.reaction).toBe(true);
      expect(parts.action).toBe(false);
      expect(parts.bonusAction).toBe(false);
    }
    expect(useConsume({ consume: true, midiOptions: { isReaction: true } }).spellSlot).toBeUndefined();
  });
  it("taken as a reaction: a part the caller named stays", () => {
    expect(useConsume({ consume: { reaction: false, action: true }, midiOptions: { isReaction: true } })).toMatchObject({ reaction: false, action: true, bonusAction: false });
  });
  it("notAction, notBonusAction, notReaction: that part not spent", () => {
    expect(useConsume({ midiOptions: { workflowOptions: { notAction: true } } }).action).toBe(false);
    expect(useConsume({ midiOptions: { workflowOptions: { notBonusAction: true } } }).bonusAction).toBe(false);
    expect(useConsume({ consume: true, midiOptions: { workflowOptions: { notReaction: true } } }).reaction).toBe(false);
  });
  it("made again (a restarted use): the same", () => {
    const once = useConsume({ consume: false, midiOptions: { isReaction: true } });
    expect(useConsume({ consume: once, midiOptions: { isReaction: true } })).toEqual(once);
  });
});
