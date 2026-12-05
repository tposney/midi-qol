import { describe, expect, it } from "vitest";
import { resultFor, routeRequest, supportsRequest } from "../src/module/services/rollRequests/route.js";
import type { AdapterSupport, RollAdapter, RollRequest, RollTarget } from "../src/module/services/rollRequests/types.js";

const target = (id: string, extra: Partial<RollTarget> = {}): RollTarget =>
  ({ id, actorUuid: `Actor.${id}`, roller: { kind: "player", userId: "u1" }, mode: "normal", ...extra });

const request = (extra: Partial<RollRequest> = {}): RollRequest => ({
  id: "r1", kind: "save", choices: { abilities: ["dex"] }, dc: 15, showDC: true, messageMode: "public", timeoutMs: 0,
  cause: { label: "Fireball" }, tags: {}, targets: [], ...extra
});

const ANY: AdapterSupport = { kinds: "any", choices: "many", tools: true, hiddenDC: true };
const adapter = (supports: Partial<AdapterSupport> = {}, claims?: RollAdapter["claims"]): RollAdapter =>
  ({ supports: { ...ANY, ...supports }, ...(claims ? { claims } : {}), send: (_request, targets) => targets.map(() => ({ answer: null })) });

const never = () => false;

describe("supportsRequest", () => {
  it("checks the kind", () => {
    expect(supportsRequest({ ...ANY, kinds: ["save"] }, request())).toBe(true);
    expect(supportsRequest({ ...ANY, kinds: ["check"] }, request())).toBe(false);
    expect(supportsRequest(ANY, request({ kind: "my-module.sanity" }))).toBe(true);
  });
  it("one choice only", () => {
    expect(supportsRequest({ ...ANY, choices: "one" }, request())).toBe(true);
    expect(supportsRequest({ ...ANY, choices: "one" }, request({ choices: { abilities: ["dex", "con"] } }))).toBe(false);
    expect(supportsRequest({ ...ANY, choices: "one" }, request({ choices: { skills: ["ath"], tools: ["thief"] } }))).toBe(false);
  });
  it("tools", () => {
    expect(supportsRequest({ ...ANY, tools: false }, request({ kind: "tool", choices: { tools: ["thief"] } }))).toBe(false);
    expect(supportsRequest({ ...ANY, tools: false }, request({ kind: "skill", choices: { skills: ["ath"] } }))).toBe(true);
  });
  it("a hidden DC", () => {
    expect(supportsRequest({ ...ANY, hiddenDC: false }, request({ showDC: false }))).toBe(false);
    expect(supportsRequest({ ...ANY, hiddenDC: false }, request({ showDC: true }))).toBe(true);
    expect(supportsRequest({ ...ANY, hiddenDC: false }, request({ showDC: false, dc: undefined }))).toBe(true);
  });
});

describe("routeRequest", () => {
  it("sends each target to its setting's adapter, batched, in order", () => {
    const a = target("a", { adapter: "chat" }), b = target("b", { adapter: "player" }), c = target("c", { adapter: "chat" });
    const routed = routeRequest(request({ targets: [a, b, c] }), new Map([["chat", adapter()], ["player", adapter()]]), never);
    expect(routed.batches.get("chat")).toEqual([a, c]);
    expect(routed.batches.get("player")).toEqual([b]);
    expect(routed.automatic).toEqual([]);
  });
  it("no adapter, or an auto roller: the automatic roll", () => {
    const a = target("a"), b = target("b", { adapter: "chat", roller: { kind: "auto" } });
    const routed = routeRequest(request({ targets: [a, b] }), new Map([["chat", adapter()]]), never);
    expect(routed.automatic).toEqual([a, b]);
    expect(routed.fallbacks).toEqual([]);
  });
  it("an adapter that is missing or can't say the request falls back, with the reason", () => {
    const a = target("a", { adapter: "monks" }), b = target("b", { adapter: "gone" });
    const req = request({ kind: "tool", choices: { tools: ["thief"] }, targets: [a, b] });
    const routed = routeRequest(req, new Map([["monks", adapter({ tools: false })]]), never);
    expect(routed.automatic).toEqual([a, b]);
    expect(routed.fallbacks).toEqual([{ target: a, adapter: "monks", reason: "unsupported" }, { target: b, adapter: "gone", reason: "unavailable" }]);
  });
  it("a module's claim wins over the settings, only when it supports the request", () => {
    const a = target("a", { adapter: "chat" }), b = target("b", { adapter: "chat" });
    const claims = (_r: RollRequest, t: RollTarget) => t.id === "a";
    const adapters = new Map([["chat", adapter()], ["mine", adapter({}, claims)]]);
    const routed = routeRequest(request({ targets: [a, b] }), adapters, (_id, ad, t) => !!ad.claims?.(request(), t));
    expect(routed.batches.get("mine")).toEqual([a]);
    expect(routed.batches.get("chat")).toEqual([b]);
    const narrow = new Map([["chat", adapter()], ["mine", adapter({ kinds: ["check"] }, claims)]]);
    expect(routeRequest(request({ targets: [a, b] }), narrow, (_id, ad, t) => !!ad.claims?.(request(), t)).batches.get("chat")).toEqual([a, b]);
  });
  it("a claim takes an auto roller's target too", () => {
    const a = target("a", { roller: { kind: "auto" } });
    const routed = routeRequest(request({ targets: [a] }), new Map([["mine", adapter({}, () => true)]]), () => true);
    expect(routed.batches.get("mine")).toEqual([a]);
  });
});

describe("resultFor", () => {
  const decide = ({ total, dc }: { total: number, dc: number }) => total >= dc;
  const roll = (total: number, natural = 10, extra = {}) => ({ total, d20: { total: natural }, ...extra }) as unknown as Roll;
  it("decides success against the DC", () => {
    expect(resultFor({ targetId: "a", how: "adapter", adapter: "chat" }, roll(15), 15, decide))
      .toMatchObject({ targetId: "a", total: 15, natural: 10, success: true, how: "adapter", adapter: "chat" });
    expect(resultFor({ targetId: "a", how: "auto" }, [roll(9), roll(20)], 15, decide)).toMatchObject({ total: 9, success: false });
  });
  it("passes criticals to the decision", () => {
    const seen: unknown[] = [];
    resultFor({ targetId: "a", how: "auto" }, roll(5, 20, { isCritical: true }), 15, q => { seen.push(q); return true; });
    expect(seen).toEqual([{ total: 5, dc: 15, critical: true, fumble: false }]);
  });
  it("a roll with no d20 (a fixed number) is never asked for its criticals", () => {
    const fixed = { total: 1, get isCritical(): boolean { throw new Error("no d20"); }, get isFumble(): boolean { throw new Error("no d20"); } } as unknown as Roll;
    expect(resultFor({ targetId: "a", how: "auto" }, fixed, 15, decide)).toMatchObject({ total: 1, success: false });
  });
  it("no DC: no success; no roll: nothing decided", () => {
    expect(resultFor({ targetId: "a", how: "auto" }, roll(12), undefined, decide).success).toBeUndefined();
    expect(resultFor({ targetId: "a", how: "fallback" }, null, 15, decide)).toEqual({ targetId: "a", roll: null, rolls: [], how: "fallback" });
  });
});
