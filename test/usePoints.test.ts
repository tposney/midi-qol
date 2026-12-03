import { describe, expect, it } from "vitest";
import { intercept, interceptionApi } from "../src/module/api/contracts.js";
import { addUseAdapter, atUsePass, declareUsePoint, runTargetPass, runUsePass, runUsePoint, TARGET_PASSES, USE_ORDER, USE_PASSES, type TargetPoint, type UsePassPoint, type UsePoint } from "../src/module/steps/usePoints.js";
import type { Workflow } from "../src/module/Workflow.js";

const workflow = {} as Workflow;
const log: string[] = [];
let hookAnswer: boolean | undefined;
addUseAdapter("t.onUse", USE_ORDER.onUse, ({ pass }) => { log.push(`onUse:${pass}`); });
addUseAdapter("t.rules", USE_ORDER.rules, ({ pass, inline }) => { if (!inline) log.push(`rules:${pass}`); });
addUseAdapter("t.hooks", USE_ORDER.hooks, context => { log.push(`hooks:${context.pass}`); if (hookAnswer === false) context.cancel(); });

describe("the points of a use", () => {
  it("a declared point is listed and runs midi's handlers in their order, then a default handler", async () => {
    declareUsePoint("pre", "Alpha");
    expect(interceptionApi.list().some(point => point.id === "use.preAlpha")).toBe(true);
    const off = intercept<UsePoint>("use.preAlpha", "t.author", ({ step, phase }) => { log.push(`author:${phase}:${step}`); });
    log.length = 0;
    expect(await runUsePoint(workflow, "pre", "my.alpha", "Alpha")).toBe(true);
    expect(log).toEqual(["onUse:preAlpha", "rules:preAlpha", "hooks:preAlpha", "author:pre:my.alpha"]);
    off();
  });

  it("a handler sits between midi's by priority", async () => {
    const off = intercept<UsePoint>("use.preAlpha", "t.early", () => { log.push("early"); }, { priority: USE_ORDER.rules + 1 });
    log.length = 0;
    await runUsePoint(workflow, "pre", "my.alpha", "Alpha");
    expect(log).toEqual(["onUse:preAlpha", "early", "rules:preAlpha", "hooks:preAlpha"]);
    off();
  });

  it("the hooks' false cancels; a cancel stops the handlers after it", async () => {
    const off = intercept<UsePoint>("use.preAlpha", "t.after", () => { log.push("after"); });
    hookAnswer = false;
    log.length = 0;
    expect(await runUsePoint(workflow, "pre", "my.alpha", "Alpha")).toBe(false);
    expect(log).toEqual(["onUse:preAlpha", "rules:preAlpha", "hooks:preAlpha"]);
    hookAnswer = undefined;
    off();
    const first = intercept<UsePoint>("use.preAlpha", "t.first", context => { context.cancel(); }, { priority: USE_ORDER.onUse + 1 });
    log.length = 0;
    expect(await runUsePoint(workflow, "pre", "my.alpha", "Alpha")).toBe(false);
    expect(log).toEqual([]);
    first();
  });

  it("a point not declared yet is declared when it runs, with midi's handlers; an adapter added later reaches it", async () => {
    log.length = 0;
    await runUsePoint(workflow, "post", "my.beta", "Beta", true);
    expect(log).toEqual(["onUse:postBeta", "hooks:postBeta"]);
    addUseAdapter("t.late", 0, () => { log.push("late"); });
    log.length = 0;
    await runUsePoint(workflow, "post", "my.beta", "Beta");
    expect(log).toEqual(["onUse:postBeta", "rules:postBeta", "hooks:postBeta", "late"]);
  });
});

describe("the onUse passes as points", () => {
  it("every pass is declared, with what it is about", () => {
    const listed = new Map(interceptionApi.list().map(point => [point.id, point.description]));
    for (const [pass, description] of Object.entries(USE_PASSES)) expect(listed.get(`use.${pass}`)).toBe(description);
  });

  it("the pass itself is a handler: others run before or after it by priority, and see what it is about", async () => {
    const seen: string[] = [];
    const before = intercept<UsePassPoint>("use.preSave", "t.before", () => { seen.push("before"); }, { priority: USE_ORDER.onUse + 1 });
    const after = intercept<UsePassPoint>("use.preSave", "t.after", ({ pass, data }) => { seen.push(`after:${pass}:${data.n}`); });
    expect(await runUsePass(workflow, "preSave", () => { seen.push("own"); }, { n: 1 })).toBe(true);
    expect(seen).toEqual(["before", "own", "after:preSave:1"]);
    before(); after();
  });

  it("the pass or a handler cancels; what comes after doesn't run", async () => {
    const seen: string[] = [];
    const after = intercept<UsePassPoint>("use.preTeleport", "t.after", () => { seen.push("after"); });
    expect(await runUsePass(workflow, "preTeleport", point => { seen.push("own"); point.cancel(); })).toBe(false);
    const first = intercept<UsePassPoint>("use.preTeleport", "t.first", point => { point.cancel(); }, { priority: USE_ORDER.onUse + 1 });
    expect(await runUsePass(workflow, "preTeleport", () => { seen.push("own again"); })).toBe(false);
    expect(seen).toEqual(["own"]);
    first(); after();
  });
});

describe("what happens to a target, as points", () => {
  const target = { actor: { name: "Orc" } } as unknown as TokenDocument.Implementation;

  it("every target pass is declared; a handler is given the target and runs around the target's macros", async () => {
    const listed = new Map(interceptionApi.list().map(point => [point.id, point.description]));
    for (const [pass, description] of Object.entries(TARGET_PASSES)) expect(listed.get(`target.${pass}`)).toBe(description);
    const seen: string[] = [];
    const before = intercept<TargetPoint>("target.isHit", "t.before", () => { seen.push("before"); }, { priority: USE_ORDER.onUse + 1 });
    const after = intercept<TargetPoint>("target.isHit", "t.after", context => { seen.push(`after:${context.pass}:${(context.actor as { name?: string } | null)?.name}:${context.target === target}`); });
    expect(await runTargetPass(workflow, "isHit", target, () => { seen.push("macros"); })).toBe(true);
    expect(seen).toEqual(["before", "macros", "after:isHit:Orc:true"]);
    before(); after();
  });
});

// Stage J: the hook called beside a pass's macros is a handler of the pass's point, before the macros
describe("a pass's hook", () => {
  it("runs before the pass's macros and after midi's own work there; a default handler after both", async () => {
    const order: string[] = [];
    const offs = [
      atUsePass("preCheckHits", "t.midi", () => { order.push("midi"); }),
      intercept<UsePassPoint>("use.preCheckHits", "t.author", () => { order.push("author"); })
    ];
    expect(await runUsePass(workflow, "preCheckHits", () => { order.push("macros"); }, {}, () => { order.push("hook"); })).toBe(true);
    expect(order).toEqual(["midi", "hook", "macros", "author"]);
    offs.forEach(off => off());
  });

  it("a hook that cancels stops the macros; without a hook the point runs as before", async () => {
    const order: string[] = [];
    expect(await runUsePass(workflow, "preItemRoll", () => { order.push("macros"); }, {}, point => { order.push("hook"); point.cancel(); })).toBe(false);
    expect(await runUsePass(workflow, "preItemRoll", () => { order.push("macros"); })).toBe(true);
    expect(order).toEqual(["hook", "macros"]);
  });
});
