import { beforeAll, describe, expect, it } from "vitest";
import { compatibilityWarnings } from "./setup.js";
import { cardWorkflowOptions, encodeWorkflowOptions, inheritableWorkflowOptions, registerWorkflowOptionsSchema } from "../src/module/lib/workflowOptionsCodec.js";

class Activity { constructor(readonly id: string) {} toJSON() { return { id: this.id, huge: "data" }; } }

const getType = (value: unknown) => value === null ? "null" : Array.isArray(value) ? "Array"
  : typeof value === "object" && Object.getPrototypeOf(value) === Object.prototype ? "Object" : typeof value;

// CAT's workflowOptions.cat: any keys (CAT's and CPR's), kept as plain data; live objects stay with the use
describe("a json workflow options namespace", () => {
  beforeAll(() => {
    Object.assign((globalThis as unknown as { foundry: { utils: Record<string, unknown> } }).foundry.utils, { getType });
    registerWorkflowOptionsSchema("cat", "json");
  });
  const options = () => ({ autoRollDamage: "always", cat: {
    masteryCleave: true, grappleEscape: { dc: 13, abilities: ["str", "dex"] }, "divineSmite": { used: true },
    activity: new Activity("a1"), optionalBonusSession: { resolve: () => undefined, offered: 2 }, ratio: Number.NaN } });

  it("carries its plain data and leaves out documents, instances and functions", () => {
    expect(encodeWorkflowOptions(options()).cat).toEqual({
      masteryCleave: true, grappleEscape: { dc: 13, abilities: ["str", "dex"] }, divineSmite: { used: true },
      optionalBonusSession: { offered: 2 }, ratio: null });
  });

  it("is stored on the card without the unregistered-option warning", () => {
    const before = compatibilityWarnings.length;
    expect(cardWorkflowOptions(options()).cat).toMatchObject({ masteryCleave: true });
    expect(compatibilityWarnings.slice(before).filter(w => w.message.includes("workflowOptions.cat"))).toEqual([]);
  });

  it("a triggered use inherits the same plain data; the caller's options are not changed", () => {
    const given = options();
    const inherited = inheritableWorkflowOptions(given);
    expect(inherited.cat).toEqual(encodeWorkflowOptions(given).cat);
    expect(inherited.autoRollDamage).toBe("always");
    expect(given.cat.activity).toBeInstanceOf(Activity);
  });
});
