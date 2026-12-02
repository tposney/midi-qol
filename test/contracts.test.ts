import { describe, expect, it, vi } from "vitest";
import { defineFact, definePoint, factsApi, factsDelivered, intercept, interceptionApi, onFact } from "../src/module/api/contracts.js";

describe("facts", () => {
  it("are delivered after the raiser goes on, in the order raised, with a frozen payload", async () => {
    const fact = defineFact<{ n: number }>("test.fact.order", "a test");
    const heard: number[] = [];
    onFact<{ n: number }>("test.fact.order", "a", payload => { heard.push(payload.n); expect(Object.isFrozen(payload)).toBe(true); });
    fact.raise({ n: 1 });
    fact.raise({ n: 2 });
    expect(heard).toEqual([]);
    await factsDelivered();
    expect(heard).toEqual([1, 2]);
  });
  it("a handler that throws or rejects doesn't stop the others; one that never settles holds nothing up", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const fact = defineFact<{ n: number }>("test.fact.fail", "a test");
    const heard: string[] = [];
    onFact("test.fact.fail", "throws", () => { throw new Error("x"); });
    onFact("test.fact.fail", "rejects", () => Promise.reject(new Error("y")));
    onFact("test.fact.fail", "hangs", () => new Promise(() => undefined));
    onFact("test.fact.fail", "last", () => void heard.push("last"));
    fact.raise({ n: 1 });
    await factsDelivered();
    await Promise.resolve();
    expect(heard).toEqual(["last"]);
    expect(warn).toHaveBeenCalledTimes(2);
    warn.mockRestore();
  });
  it("registering an id again replaces it; the returned function stops hearing; nobody listening is cheap to see", async () => {
    const fact = defineFact<{ n: number }>("test.fact.replace", "a test");
    expect(fact.heard).toBe(false);
    const heard: string[] = [];
    onFact("test.fact.replace", "a", () => void heard.push("first"));
    const off = onFact("test.fact.replace", "a", () => void heard.push("second"));
    expect(fact.heard).toBe(true);
    fact.raise({ n: 1 });
    await factsDelivered();
    expect(heard).toEqual(["second"]);
    off();
    expect(fact.heard).toBe(false);
  });
  it("a handler may register before the fact is declared; only declared facts are listed", async () => {
    const heard: number[] = [];
    onFact<{ n: number }>("test.fact.late", "a", payload => void heard.push(payload.n));
    expect(factsApi.list().some(f => f.id === "test.fact.late")).toBe(false);
    defineFact<{ n: number }>("test.fact.late", "declared later").raise({ n: 7 });
    await factsDelivered();
    expect(heard).toEqual([7]);
    expect(factsApi.list().find(f => f.id === "test.fact.late")?.description).toBe("declared later");
  });
});

describe("interception points", () => {
  it("run handlers higher priority first, each waited for, and return the context they changed", async () => {
    const point = definePoint<{ value: number, seen: string[] }>("test.point.order", "a test");
    intercept<{ value: number, seen: string[] }>("test.point.order", "low", context => { context.seen.push("low"); context.value *= 2; });
    intercept<{ value: number, seen: string[] }>("test.point.order", "high", async context => { await Promise.resolve(); context.seen.push("high"); context.value += 1; }, { priority: 10 });
    const context = await point.run({ value: 1, seen: [] });
    expect(context.seen).toEqual(["high", "low"]);
    expect(context.value).toBe(4);
  });
  it("stop at a handler that stops the point; a handler that throws is reported and the next runs", async () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const point = definePoint<{ cancelled: boolean, seen: string[] }>("test.point.stop", "a test", { stopped: context => context.cancelled });
    intercept<{ cancelled: boolean, seen: string[] }>("test.point.stop", "throws", () => { throw new Error("x"); }, { priority: 3 });
    intercept<{ cancelled: boolean, seen: string[] }>("test.point.stop", "cancels", context => { context.seen.push("cancels"); context.cancelled = true; }, { priority: 2 });
    intercept<{ cancelled: boolean, seen: string[] }>("test.point.stop", "after", context => void context.seen.push("after"), { priority: 1 });
    const context = await point.run({ cancelled: false, seen: [] });
    expect(context.seen).toEqual(["cancels"]);
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });
  it("say whether anything intercepts, and are listed with what they are about", () => {
    const point = definePoint<object>("test.point.listed", "about a test");
    expect(point.intercepted).toBe(false);
    const off = interceptionApi.register("test.point.listed", "a", () => undefined);
    expect(point.intercepted).toBe(true);
    off();
    expect(point.intercepted).toBe(false);
    expect(interceptionApi.list().find(p => p.id === "test.point.listed")?.description).toBe("about a test");
  });
});

describe("placed facts", () => {
  it("a handler runs where its place says, by default the gm's", async () => {
    let me = "gm";
    const fact = defineFact<{ owner: string }>("test.fact.placed", "a test", { here: (place, payload) => place === "all" || (place === "owner" ? payload.owner === me : place === me) });
    const ran: string[] = [];
    onFact("test.fact.placed", "default", () => { ran.push("default"); });
    onFact("test.fact.placed", "owner", () => { ran.push("owner"); }, { on: "owner" });
    onFact("test.fact.placed", "all", () => { ran.push("all"); }, { on: "all" });
    fact.raise({ owner: "player" });
    await factsDelivered();
    expect(ran).toEqual(["default", "all"]);
    me = "player";
    ran.length = 0;
    fact.raise({ owner: "player" });
    await factsDelivered();
    expect(ran).toEqual(["owner", "all"]);
    expect(factsApi.list().find(f => f.id === "test.fact.placed")?.placed).toBe(true);
    expect(factsApi.list().find(f => f.id === "test.fact.order")?.placed).toBeUndefined();
  });
});
