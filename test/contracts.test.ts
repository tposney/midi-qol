import { describe, expect, it, vi } from "vitest";
import { defineFact, definePoint, dropAbout, factsApi, factsDelivered, factPlacesHeard, intercept, interceptionApi, onFact, onHandlersChanged, pointsPlaced, runPlaced } from "../src/module/api/contracts.js";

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

describe("placed interception", () => {
  it("a handler with a place runs only where the point says that place is; the others always", async () => {
    let owner = false;
    const point = definePoint<{ seen: string[] }>("test.point.placed", "a test", { here: place => place !== "owner" || owner });
    const offs = [
      intercept<{ seen: string[] }>("test.point.placed", "plain", c => { c.seen.push("plain"); }),
      intercept<{ seen: string[] }>("test.point.placed", "owner", c => { c.seen.push("owner"); }, { on: "owner", priority: 5 })
    ];
    expect((await point.run({ seen: [] })).seen).toEqual(["plain"]);
    owner = true;
    expect((await point.run({ seen: [] })).seen).toEqual(["owner", "plain"]);
    expect(pointsPlaced("owner")).toContain("test.point.placed");
    // Asked by another client: only the placed ones, and a stop is honoured
    const context = { seen: [] as string[], stop: false };
    intercept<typeof context>("test.point.placed", "owner2", c => { c.seen.push("owner2"); c.stop = true; }, { on: "owner", priority: 9 });
    await runPlaced("test.point.placed", "owner", context, c => c.stop);
    expect(context.seen).toEqual(["owner2"]);
    for (const off of offs) off();
  });
});

// Narrowing (what a hook named with a uuid did), once handlers (Hooks.once) and dropping those that can't run
describe("roles, once and dropping", () => {
  interface Used { item: string, targets: string[], use: string }
  const ROLES = { item: (p: Readonly<Used>) => p.item, target: (p: Readonly<Used>) => p.targets, use: (p: Readonly<Used>) => p.use };

  it("a handler narrowed to a role runs only for that one; every role given must match; a list matches any member", async () => {
    const fact = defineFact<Used>("test.roles.fact", "a test", { roles: ROLES });
    const heard: string[] = [];
    onFact<Used>("test.roles.fact", "sword", p => void heard.push(`sword:${p.use}`), { about: { item: "Item.sword" } });
    onFact<Used>("test.roles.fact", "orc", p => void heard.push(`orc:${p.use}`), { about: { target: "Token.orc" } });
    onFact<Used>("test.roles.fact", "both", p => void heard.push(`both:${p.use}`), { about: { item: "Item.sword", target: "Token.orc" } });
    onFact<Used>("test.roles.fact", "any", p => void heard.push(`any:${p.use}`));
    fact.raise({ item: "Item.sword", targets: ["Token.goblin"], use: "u1" });
    fact.raise({ item: "Item.bow", targets: ["Token.goblin", "Token.orc"], use: "u2" });
    fact.raise({ item: "Item.sword", targets: ["Token.orc"], use: "u3" });
    await factsDelivered();
    expect(heard).toEqual(["sword:u1", "any:u1", "orc:u2", "any:u2", "sword:u3", "orc:u3", "both:u3", "any:u3"]);
    expect(factsApi.list().find(f => f.id === "test.roles.fact")?.roles).toEqual(["item", "target", "use"]);
  });

  it("a role the fact doesn't have is refused; registered before the fact is declared it is reported then", () => {
    defineFact<Used>("test.roles.refused", "a test", { roles: ROLES });
    expect(() => onFact("test.roles.refused", "x", () => undefined, { about: { actor: "Actor.a" } })).toThrow(/no role actor/);
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    onFact("test.roles.late", "x", () => undefined, { about: { actor: "Actor.a" } });
    defineFact<Used>("test.roles.late", "a test", { roles: ROLES });
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
  });

  it("narrowing to nothing is refused, and a queued step that throws doesn't stop the facts after it", async () => {
    const fact = defineFact<Used>("test.roles.empty", "a test", { roles: ROLES });
    expect(() => onFact("test.roles.empty", "x", () => undefined, { about: { use: undefined as unknown as string } })).toThrow(/about\.use must be a uuid/);
    expect(() => factsApi.once("test.roles.empty", () => undefined, { about: { item: "" } })).toThrow(/about\.item/);
    const heard: string[] = [];
    onFact<Used>("test.roles.empty", "a", p => void heard.push(p.use));
    dropAbout(undefined as unknown as string);
    fact.raise({ item: "Item.sword", targets: [], use: "u1" });
    await factsDelivered();
    expect(heard).toEqual(["u1"]);
  });

  it("once: runs the first time it matches, then is gone; its remover takes it out before, and is safe afterwards", async () => {
    const fact = defineFact<Used>("test.once.fact", "a test", { roles: ROLES });
    const heard: string[] = [];
    const stop = factsApi.once<Used>("test.once.fact", p => void heard.push(p.use), { about: { item: "Item.sword" } });
    fact.raise({ item: "Item.bow", targets: [], use: "u1" });
    fact.raise({ item: "Item.sword", targets: [], use: "u2" });
    fact.raise({ item: "Item.sword", targets: [], use: "u3" });
    await factsDelivered();
    expect(heard).toEqual(["u2"]);
    expect(fact.heard).toBe(false);
    stop(); stop();
    const never = factsApi.once<Used>("test.once.fact", p => void heard.push(`never:${p.use}`));
    never();
    fact.raise({ item: "Item.sword", targets: [], use: "u4" });
    await factsDelivered();
    expect(heard).toEqual(["u2"]);
  });

  it("a point's once handler runs once, narrowed, in its place by priority", async () => {
    const point = definePoint<Used & { log: string[] }>("test.once.point", "a test", { roles: ROLES });
    interceptionApi.once<{ log: string[] }>("test.once.point", context => { context.log.push("once"); }, { about: { use: "u1" }, priority: 10 });
    intercept<{ log: string[] }>("test.once.point", "always", context => { context.log.push("always"); });
    const run = async (use: string) => (await point.run({ item: "Item.sword", targets: [], use, log: [] })).log;
    expect(await run("u2")).toEqual(["always"]);
    expect(await run("u1")).toEqual(["once", "always"]);
    expect(await run("u1")).toEqual(["always"]);
  });

  it("dropAbout drops the once handlers narrowed to what is gone (a use, a document and what it holds), after what was already raised; others stay", async () => {
    const fact = defineFact<Used>("test.drop.fact", "a test", { roles: ROLES });
    const heard: string[] = [];
    factsApi.once<Used>("test.drop.fact", p => void heard.push(`ended:${p.use}`), { about: { use: "u1" } });
    factsApi.once<Used>("test.drop.fact", () => void heard.push("never"), { about: { use: "u1", item: "Item.bow" } });
    factsApi.once<Used>("test.drop.fact", () => void heard.push("activity"), { about: { item: "Actor.a.Item.sword.Activity.x" } });
    onFact<Used>("test.drop.fact", "standing", () => void heard.push("standing"), { about: { use: "u1" } });
    fact.raise({ item: "Item.sword", targets: [], use: "u1" });
    dropAbout("u1");
    dropAbout("Actor.a.Item.sword");
    await factsDelivered();
    expect(heard).toEqual(["ended:u1", "standing"]);
    fact.raise({ item: "Item.bow", targets: [], use: "u1" });
    fact.raise({ item: "Actor.a.Item.sword.Activity.x", targets: [], use: "u9" });
    await factsDelivered();
    expect(heard).toEqual(["ended:u1", "standing", "standing"]);
  });

  it("next: resolves with the payload, or with undefined when the wait is dropped or times out", async () => {
    vi.useFakeTimers();
    const fact = defineFact<Used>("test.next.fact", "a test", { roles: ROLES });
    const got = factsApi.next<Used>("test.next.fact", { about: { use: "u1" } });
    const dropped = factsApi.next<Used>("test.next.fact", { about: { use: "u2" } });
    const timed = factsApi.next<Used>("test.next.fact", { about: { use: "u3" }, timeout: 1000 });
    fact.raise({ item: "Item.sword", targets: [], use: "u1" });
    dropAbout("u2");
    await factsDelivered();
    expect((await got)?.use).toBe("u1");
    expect(await dropped).toBeUndefined();
    vi.advanceTimersByTime(1000);
    expect(await timed).toBeUndefined();
    expect(fact.heard).toBe(false);
    vi.useRealTimers();
  });

  it("a once handler that runs, or is stopped, before its timeout leaves no timer behind", async () => {
    vi.useFakeTimers();
    const fact = defineFact<Used>("test.timeout.fact", "a test", { roles: ROLES });
    factsApi.once<Used>("test.timeout.fact", () => undefined, { timeout: 5000 });
    fact.raise({ item: "Item.sword", targets: [], use: "u1" });
    await factsDelivered();
    expect(vi.getTimerCount()).toBe(0);
    const stop = factsApi.once<Used>("test.timeout.fact", () => undefined, { timeout: 5000 });
    expect(vi.getTimerCount()).toBe(1);
    stop();
    expect(vi.getTimerCount()).toBe(0);
    vi.useRealTimers();
  });

  // Review finding: handlers run for another client's point were neither narrowed nor taken
  it("handlers run for a place (another client's point) are narrowed and taken as on the point's own client", async () => {
    definePoint<Used & { log: string[] }>("test.placed.about", "a test", { roles: ROLES, here: () => true });
    intercept<{ log: string[] }>("test.placed.about", "orc", context => { context.log.push("orc"); }, { on: "owner", about: { target: "Token.orc" } });
    interceptionApi.once<{ log: string[] }>("test.placed.about", context => { context.log.push("once"); }, { on: "owner" });
    const run = async (targets: string[]) => { const context = { item: "Item.sword", targets, use: "u1", log: [] as string[] }; await runPlaced("test.placed.about", "owner", context); return context.log; };
    expect(await run(["Token.goblin"])).toEqual(["once"]);
    expect(await run(["Token.goblin"])).toEqual([]);
    expect(await run(["Token.orc"])).toEqual(["orc"]);
  });

  it("the listeners that tell other clients hear only of what they pass on: fact handlers, and point handlers with a place", () => {
    const heard: string[] = [];
    const stop = onHandlersChanged(kind => { heard.push(kind); });
    const second: string[] = [];
    const stopSecond = onHandlersChanged(kind => { second.push(kind); });
    const offFact = onFact("test.listen.fact", "a", () => undefined);
    const offPlain = intercept("test.listen.point", "plain", () => undefined);
    const offPlaced = intercept("test.listen.point", "placed", () => undefined, { on: "owner" });
    expect(heard).toEqual(["fact", "placed"]);
    offFact(); offPlain(); offPlaced();
    expect(heard).toEqual(["fact", "placed", "fact", "placed"]);
    expect(second).toEqual(heard);
    expect(factPlacesHeard().some(key => key.startsWith("test.listen.fact@"))).toBe(false);
    stop(); stopSecond();
    onFact("test.listen.fact", "b", () => undefined)();
    expect(heard).toHaveLength(4);
  });

  it("the facts heard are listed with where each handler runs, leaving out the handlers named", () => {
    defineFact<{ actorUuid: string }>("test.places.fact", "a test", { here: () => true });
    const offs = [
      onFact("test.places.fact", "gm-handler", () => undefined),
      onFact("test.places.fact", "owner-handler", () => undefined, { on: "owner" }),
      onFact("test.places.fact", "rules-handler", () => undefined, { on: "all" })
    ];
    const heard = factPlacesHeard(new Set(["rules-handler"])).filter(key => key.startsWith("test.places.fact@")).sort();
    expect(heard).toEqual(["test.places.fact@gm", "test.places.fact@owner"]);
    expect(factPlacesHeard()).toContain("test.places.fact@all");
    offs.forEach(off => off());
    expect(factPlacesHeard().some(key => key.startsWith("test.places.fact@"))).toBe(false);
  });

  it("a fact that ends what it is about drops the once handlers narrowed to it, heard or not, after delivering to them", async () => {
    const ended = defineFact<Used>("test.ends.fact", "a test", { roles: ROLES, ends: payload => [payload.use] });
    const other = defineFact<Used>("test.ends.other", "a test", { roles: ROLES });
    const heard: string[] = [];
    factsApi.once<Used>("test.ends.other", () => void heard.push("never"), { about: { use: "u1" } });
    ended.raise({ item: "Item.sword", targets: [], use: "u1" });
    other.raise({ item: "Item.sword", targets: [], use: "u1" });
    await factsDelivered();
    expect(heard).toEqual([]);
    expect(other.heard).toBe(false);
    factsApi.once<Used>("test.ends.fact", p => void heard.push(`ended:${p.use}`), { about: { use: "u2" } });
    ended.raise({ item: "Item.sword", targets: [], use: "u2" });
    await factsDelivered();
    expect(heard).toEqual(["ended:u2"]);
  });
});
