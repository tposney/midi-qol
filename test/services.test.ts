import { describe, expect, it } from "vitest";
import { activeProviderId, all, defineModuleService, defineService, entries, get, isProvider, providers, register, reportServiceProblem, setServiceChoices, setServiceProblemReporter, unregister, unwrap, wrap } from "../src/module/api/services.js";
import { hookCalls } from "./setup.js";

type Answer = () => string;
let n = 0;
const fresh = (kind: "single" | "contributors" = "single", selector?: () => string | undefined) => {
  const id = `test.service${++n}`;
  defineService<Answer>(id, { kind, description: "test", selector });
  return id;
};

describe("single services", () => {
  it("uses the highest priority available provider", () => {
    const id = fresh();
    register<Answer>(id, "midi", () => "midi");
    register<Answer>(id, "other", () => "other", { priority: 10 });
    expect(get<Answer>(id)?.()).toBe("other");
    expect(isProvider(id, "other")).toBe(true);
  });

  it("skips providers that are unavailable or whose check throws", () => {
    const id = fresh();
    register<Answer>(id, "midi", () => "midi");
    register<Answer>(id, "absent", () => "absent", { priority: 10, available: () => false });
    register<Answer>(id, "broken", () => "broken", { priority: 20, available: () => { throw new Error("no module"); } });
    expect(activeProviderId(id)).toBe("midi");
    expect(providers(id).map(p => [p.id, p.available, p.active])).toEqual([["midi", true, true], ["absent", false, false], ["broken", false, false]]);
  });

  it("follows the selector, and has no provider when the selected one is unavailable", () => {
    let chosen: string | undefined = "midi";
    const id = fresh("single", () => chosen);
    register<Answer>(id, "midi", () => "midi");
    register<Answer>(id, "other", () => "other", { priority: 10, available: () => false });
    expect(get<Answer>(id)?.()).toBe("midi");
    chosen = "other";
    expect(get<Answer>(id)).toBeUndefined();
    chosen = undefined;
    expect(get<Answer>(id)?.()).toBe("midi");
  });

  it("re-resolves when the selector's value changes without a registration (settings changed in memory)", () => {
    let chosen = "a";
    const id = fresh("single", () => chosen);
    register<Answer>(id, "a", () => "a");
    register<Answer>(id, "b", () => "b");
    expect(get<Answer>(id)?.()).toBe("a");
    chosen = "b";
    expect(get<Answer>(id)?.()).toBe("b");
  });

  it("applies wrappers in registration order, replaces a wrapper by id, and unwraps", () => {
    const id = fresh();
    register<Answer>(id, "midi", () => "midi");
    wrap<Answer>(id, "x", next => () => `x(${next()})`);
    wrap<Answer>(id, "y", next => () => `y(${next()})`);
    expect(get<Answer>(id)?.()).toBe("y(x(midi))");
    wrap<Answer>(id, "x", next => () => `X(${next()})`);
    expect(get<Answer>(id)?.()).toBe("X(y(midi))");
    unwrap(id, "y");
    expect(get<Answer>(id)?.()).toBe("X(midi)");
  });

  it("drops the cache and announces a change when a provider is added or removed", () => {
    const id = fresh();
    register<Answer>(id, "midi", () => "midi");
    expect(get<Answer>(id)?.()).toBe("midi");
    const before = hookCalls.length;
    register<Answer>(id, "other", () => "other", { priority: 1 });
    expect(get<Answer>(id)?.()).toBe("other");
    unregister(id, "other");
    expect(get<Answer>(id)?.()).toBe("midi");
    expect(hookCalls.slice(before)).toEqual([
      { hook: "midi-qol.servicesChanged", args: [id] },
      { hook: "midi-qol.servicesChanged", args: [id] },
    ]);
  });
});

describe("contributor services", () => {
  it("returns every available contributor, highest priority first", () => {
    const id = fresh("contributors");
    register<Answer>(id, "low", () => "low", { priority: -1 });
    register<Answer>(id, "midi", () => "midi");
    register<Answer>(id, "off", () => "off", { available: () => false });
    register<Answer>(id, "high", () => "high", { priority: 5 });
    expect(all<Answer>(id).map(p => p())).toEqual(["high", "midi", "low"]);
  });

  it("entries() gives each available contributor with its id, highest priority first", () => {
    const id = fresh("contributors");
    register<Answer>(id, "low", () => "low", { priority: -1 });
    register<Answer>(id, "off", () => "off", { available: () => false });
    register<Answer>(id, "high", () => "high", { priority: 5 });
    expect(entries<Answer>(id).map(e => [e.id, e.provider()])).toEqual([["high", "high"], ["low", "low"]]);
  });

  it("refuses get(), which is for single services", () => {
    const id = fresh("contributors");
    expect(() => get(id)).toThrow(/use all\(\)/);
  });
});

describe("definitions", () => {
  it("refuses a second definition and an unknown service", () => {
    const id = fresh();
    expect(() => defineService(id, { kind: "single", description: "again" })).toThrow(/already defined/);
    expect(() => get("test.nothing")).toThrow(/no service/);
  });
  it("a module defines its own service under its prefix; midi's ids are refused", () => {
    const service = defineModuleService<Answer>("test-module.loot", { kind: "single", description: "a module's" });
    service.register("test-module.own", () => "own");
    expect(get<Answer>("test-module.loot")?.()).toBe("own");
    expect(() => defineModuleService("loot", { kind: "single", description: "no prefix" })).toThrow(/prefix/);
    expect(() => defineModuleService("midi-qol.loot", { kind: "single", description: "midi's" })).toThrow(/prefix/);
  });
});

describe("wrappers: priority, no provider, failures", () => {
  it("a higher priority wrapper is outermost whatever the registration order", () => {
    const id = fresh();
    register<Answer>(id, "midi", () => "midi");
    wrap<Answer>(id, "outer", next => () => `outer(${next()})`, { priority: 10 });
    wrap<Answer>(id, "inner", next => () => `inner(${next()})`);
    expect(get<Answer>(id)?.()).toBe("outer(inner(midi))");
  });

  it("a whenAbsent wrapper answers when no provider is selected; others are not called", () => {
    const id = fresh("single", () => "none");
    register<Answer>(id, "midi", () => "midi");
    wrap<Answer>(id, "plain", next => () => `plain(${next()})`);
    expect(get<Answer>(id)).toBeUndefined();
    // Innermost (lower priority) so the plain wrapper has something to wrap
    wrap<Answer | undefined>(id, "own", next => () => `own(${next?.() ?? "nothing"})`, { whenAbsent: true, priority: -1 });
    expect(get<Answer>(id)?.()).toBe("plain(own(nothing))");
  });

  it("a wrapper that throws is skipped and reported", () => {
    const id = fresh();
    const problems: string[] = [];
    setServiceProblemReporter((serviceId, providerId, message) => problems.push(`${serviceId}|${providerId}|${message}`));
    register<Answer>(id, "midi", () => "midi");
    wrap<Answer>(id, "broken", () => { throw new Error("no"); });
    expect(get<Answer>(id)?.()).toBe("midi");
    expect(problems).toEqual([`${id}|broken|its wrapper failed and is skipped`]);
    reportServiceProblem("s", "p", "m");
    expect(problems).toHaveLength(2);
  });
});

describe("the table's choices", () => {
  it("a single service with no selector uses the chosen provider while it is available, else the highest priority", () => {
    const id = fresh();
    let available = true;
    register<Answer>(id, "midi", () => "midi");
    register<Answer>(id, "other", () => "other", { priority: 10 });
    register<Answer>(id, "adapter", () => "adapter", { priority: 5, available: () => available });
    setServiceChoices(serviceId => serviceId === id ? { provider: "midi" } : undefined);
    expect(get<Answer>(id)?.()).toBe("midi");
    setServiceChoices(serviceId => serviceId === id ? { provider: "adapter" } : undefined);
    expect(get<Answer>(id)?.()).toBe("adapter");
    available = false;
    setServiceChoices(serviceId => serviceId === id ? { provider: "adapter" } : undefined);
    expect(get<Answer>(id)?.()).toBe("other");
    setServiceChoices(() => undefined);
    expect(get<Answer>(id)?.()).toBe("other");
  });

  it("a service's own selector comes before the table's choice", () => {
    const id = fresh("single", () => "midi");
    register<Answer>(id, "midi", () => "midi");
    register<Answer>(id, "other", () => "other");
    setServiceChoices(() => ({ provider: "other" }));
    expect(get<Answer>(id)?.()).toBe("midi");
    setServiceChoices(() => undefined);
  });

  it("a reader that throws is as no choice", () => {
    const id = fresh();
    register<Answer>(id, "midi", () => "midi");
    setServiceChoices(() => { throw new Error("settings not ready"); });
    expect(get<Answer>(id)?.()).toBe("midi");
    setServiceChoices(() => undefined);
  });
});

describe("a provider that throws", () => {
  type Asker = { ask(n: number): number, list(): number[] };
  const reported = () => {
    const problems: string[] = [];
    setServiceProblemReporter((serviceId, providerId, message) => problems.push(`${serviceId} | ${providerId}: ${message}`));
    return problems;
  };

  it("a single service's provider falls back to midi's own, and is reported", () => {
    const id = fresh();
    const problems = reported();
    register<Asker>(id, "midi-qol", { ask: n => n + 1, list: () => [1] });
    register<Asker>(id, "other", { ask: () => { throw new Error("boom"); }, list: () => [2] }, { priority: 10 });
    expect(get<Asker>(id)?.ask(1)).toBe(2);
    expect(get<Asker>(id)?.list()).toEqual([2]);
    expect(problems).toEqual([`${id} | other: ask failed`]);
  });

  it("a promise that rejects falls back too", async () => {
    const id = fresh();
    const problems = reported();
    register<{ ask(): Promise<string> }>(id, "midi-qol", { ask: async () => "midi" });
    register<{ ask(): Promise<string> }>(id, "other", { ask: async () => { throw new Error("later"); } }, { priority: 10 });
    await expect(get<{ ask(): Promise<string> }>(id)?.ask()).resolves.toBe("midi");
    expect(problems).toEqual([`${id} | other: ask failed`]);
  });

  it("a callable provider that throws falls back to midi's own", () => {
    const id = fresh();
    reported();
    register<Answer>(id, "midi-qol", () => "midi");
    register<Answer>(id, "other", () => { throw new Error("boom"); }, { priority: 10 });
    expect(get<Answer>(id)?.()).toBe("midi");
  });

  it("a contributor that throws gives the service's declared empty answer, else undefined", () => {
    const id = `test.service${++n}`;
    defineService<Asker>(id, { kind: "contributors", description: "test", failed: { list: () => [] } });
    const problems = reported();
    register<Asker>(id, "other", { ask: () => { throw new Error("a"); }, list: () => { throw new Error("l"); } });
    const [contributor] = all<Asker>(id);
    expect(contributor.list()).toEqual([]);
    expect(contributor.ask(1)).toBeUndefined();
    expect(entries<Asker>(id)[0].provider.list()).toEqual([]);
    expect(problems).toEqual([`${id} | other: list failed`, `${id} | other: ask failed`, `${id} | other: list failed`]);
  });

  it("midi's own provider is not guarded: its failure is midi's to see", () => {
    const id = fresh();
    register<Answer>(id, "midi-qol", () => { throw new Error("midi bug"); });
    expect(() => get<Answer>(id)?.()).toThrow("midi bug");
  });
});
