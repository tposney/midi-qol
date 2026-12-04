import { describe, expect, it } from "vitest";
import { defineService, register, serviceSetting, setServiceSetting } from "../src/module/api/services.js";
import { declaredRuleRows, serviceBlocks, serviceChoiceRows, storedServiceChoices, type ListedRule } from "../src/module/lib/serviceSettings.js";

type Answer = () => string;
defineService<Answer>("settingsTest.engine", { kind: "single", description: "An engine" });
register<Answer>("settingsTest.engine", "midi", () => "midi", { label: "Midi" });
register<Answer>("settingsTest.engine", "adapter", () => "adapter", { label: "Adapter", priority: 10, available: () => false });
defineService<Answer>("settingsTest.lone", { kind: "single", description: "One provider" });
register<Answer>("settingsTest.lone", "midi", () => "midi");
defineService<Answer>("settingsTest.own", { kind: "single", description: "Its own setting", selector: () => "a" });
register<Answer>("settingsTest.own", "a", () => "a");
register<Answer>("settingsTest.own", "b", () => "b");
defineService<Answer>("settingsTest.rules", { kind: "contributors", description: "Rules" });
register<Answer>("settingsTest.rules", "core", () => "core", { label: "Core" });
register<Answer>("settingsTest.rules", "midi-qol.rule.nearbyFoe", () => "foe", { label: "Nearby foe", available: () => false });
register<Answer>("settingsTest.rules", "my-module.rule", () => "mine", { label: "My rule", available: () => false });
register<Answer>("settingsTest.rules", "midi-qol.rule.margin", () => "margin", { label: "Margin" });

const mine = <T extends { id?: string, service?: string }>(rows: T[]) => rows.filter(row => (row.service ?? row.id ?? "").startsWith("settingsTest."));
// midi's own rule settings are keys of its stored optional rules; a module's are whatever it names
const own = (setting: string) => ["nearbyFoe", "areaConeSpan"].includes(setting);
const rules: ListedRule[] = [
  { id: "midi-qol.rule.nearbyFoe", setting: "nearbyFoe", service: "settingsTest.rules", label: "Nearby foe", on: true, settings: [{ key: "nearbyFoe", type: "number", label: "Nearby foe", default: 5, value: 5 }] },
  { id: "my-module.rule", setting: "my-module.rule", service: "settingsTest.rules", label: "My rule", on: false,
    settings: [{ key: "on", type: "boolean", label: "My rule", value: false }, { key: "size", type: "number", label: "Size", hint: "How big", value: 3 }] },
  { id: "midi-qol.rule.policy", setting: "areaConeSpan", service: "policy", label: "A policy", on: true, settings: [{ key: "areaConeSpan", type: "boolean", label: "A policy", value: true }] }
];

describe("the Services tab's rows", () => {
  it("a choice for a single service with several providers and no setting of its own", () => {
    const rows = mine(serviceChoiceRows({ "settingsTest.engine": { provider: "adapter" } }));
    // Not the service with one provider, nor the one with a selector of its own
    expect(rows.map(row => row.id)).toEqual(["settingsTest.engine", "settingsTest.withSettings"]);
    expect(rows[0].chosen).toBe("adapter");
    expect(rows[0].options).toEqual([{ id: "midi", label: "Midi", available: true }, { id: "adapter", label: "Adapter", available: false }]);
    // A stored choice that is no longer registered reads as automatic
    expect(mine(serviceChoiceRows({ "settingsTest.engine": { provider: "gone" } }))[0].chosen).toBe("");
  });

  it("a service's block lists every member with whether it is in use, and the controls that govern each", () => {
    defineService<Answer>("settingsTest.setBy", { kind: "contributors", description: "Set by settings", setBy: ["doThing", "gmDoThing"] });
    register<Answer>("settingsTest.setBy", "plain", () => "plain", { label: "Plain" });
    register<Answer>("settingsTest.setBy", "ranged", () => "ranged", { label: "Ranged", setBy: ["optionalRules.checkRange"] });
    const flanking: ListedRule = { id: "midi-qol.rule.margin", setting: "nearbyFoe", service: "settingsTest.rules", label: "Margin", on: true,
      settings: [{ key: "checkFlanking", type: "string", label: "Flanking", value: "off" }, { key: "flankingBonus", type: "string", label: "Bonus", value: "advantage" }] };
    const blocks = Object.fromEntries(serviceBlocks([...rules, flanking], own, { "settingsTest.engine": { provider: "midi" } })
      .filter(block => block.id.startsWith("settingsTest.")).map(block => [block.id, block]));
    expect(blocks["settingsTest.rules"].members).toEqual([
      { id: "core", label: "Core", available: true, inUse: true, copies: [] },
      // midi's own rule: its setting's control; a module's: the Rules tab's rows for what it declared; every setting of a rule
      { id: "midi-qol.rule.nearbyFoe", label: "Nearby foe", available: false, inUse: false, copies: ["optionalRules.nearbyFoe"] },
      { id: "my-module.rule", label: "My rule", available: false, inUse: false, copies: ["midiRule.0.0", "midiRule.0.1"] },
      { id: "midi-qol.rule.margin", label: "Margin", available: true, inUse: true, copies: ["optionalRules.checkFlanking", "optionalRules.flankingBonus"] }
    ]);
    // What a service or a provider says it is set by
    expect(blocks["settingsTest.setBy"].copies).toEqual(["doThing", "gmDoThing"]);
    expect(blocks["settingsTest.setBy"].members.map(m => [m.id, m.copies])).toEqual([["plain", []], ["ranged", ["optionalRules.checkRange"]]]);
    expect(blocks["settingsTest.engine"].choice).toEqual({ name: "midiServices.settingsTest.engine", chosen: "midi", options: [{ id: "midi", label: "Midi", available: true }, { id: "adapter", label: "Adapter", available: false }] });
    expect(blocks["settingsTest.lone"].choice).toBeUndefined();
    // A single service: only the provider that answers is in use, whatever else is available
    expect(blocks["settingsTest.engine"].members.map(m => [m.id, m.available, m.inUse])).toEqual([["midi", true, true], ["adapter", false, false]]);
    expect(blocks["settingsTest.own"].members.map(m => [m.id, m.available, m.inUse])).toEqual([["a", true, true], ["b", true, false]]);
    // Chosen by a setting the tab has no copy of: it says so
    expect(blocks["settingsTest.own"].ownSetting).toBe(true);
    expect(blocks["settingsTest.engine"].ownSetting).toBe(false);
  });

  it("a module's rule is drawn from the settings it declared; midi's own have rows already", () => {
    const rows = declaredRuleRows(rules, own);
    expect(rows.map(row => row.id)).toEqual(["my-module.rule"]);
    expect(rows[0].settings.map(s => [s.name, s.key, s.type, s.value])).toEqual([["midiRule.0.0", "on", "boolean", false], ["midiRule.0.1", "size", "number", 3]]);
  });
});

describe("settings a service, provider or contributor declares", () => {
  const stores: Record<string, Record<string, unknown>> = { svc: { depth: 2 }, a: { strict: false }, b: { loose: true }, rule: { size: 3 } };
  const declared = (store: string, keys: string[]) => ({ schema: () => Object.fromEntries(keys.map(key => [key, { field: key }])), get: (key: string) => stores[store][key],
    set: (key: string, value: unknown) => { stores[store][key] = value; } });
  defineService<Answer>("settingsTest.withSettings", { kind: "single", description: "Has settings", settings: declared("svc", ["depth"]) });
  register<Answer>("settingsTest.withSettings", "a", () => "a", { label: "A", priority: 10, settings: declared("a", ["strict"]) });
  register<Answer>("settingsTest.withSettings", "b", () => "b", { label: "B", settings: declared("b", ["loose"]) });
  defineService<Answer>("settingsTest.contributing", { kind: "contributors", description: "Contributors with settings" });
  register<Answer>("settingsTest.contributing", "on", () => "on", { label: "On", settings: declared("rule", ["size"]) });
  register<Answer>("settingsTest.contributing", "off", () => "off", { label: "Off", available: () => false, settings: declared("rule", ["size"]) });
  const block = (id: string) => serviceBlocks([], own).find(b => b.id === id)!;

  it("the service's own settings, and those of the provider that answers; not of one that does not", () => {
    const b = block("settingsTest.withSettings");
    expect(b.settings?.map(row => [row.key, row.value])).toEqual([["depth", 2]]);
    expect(b.members.map(m => [m.id, m.settings?.map(row => row.key)])).toEqual([["a", ["strict"]], ["b", undefined]]);
    expect(b.members[0].settings?.[0].field).toEqual({ field: "strict" });
  });

  it("a contributor's settings while it is available", () => {
    expect(block("settingsTest.contributing").members.map(m => [m.id, m.settings?.map(row => row.key)])).toEqual([["on", ["size"]], ["off", undefined]]);
  });

  it("each is a form field of its own, saved through the declared storage", async () => {
    const rows = [block("settingsTest.withSettings"), block("settingsTest.contributing")].flatMap(b => [...(b.settings ?? []), ...b.members.flatMap(m => m.settings ?? [])]);
    expect(new Set(rows.map(row => row.name)).size).toBe(rows.length);
    expect(rows.every(row => /^midiServiceSetting\.\d+\.(\d+|s)\.\w+$/.test(row.name))).toBe(true);
    await rows.find(row => row.key === "strict")!.save(true);
    expect(stores.a.strict).toBe(true);
  });

  it("with no storage of its own, midi keeps the value: the field's initial until something is stored", async () => {
    defineService<Answer>("settingsTest.kept", { kind: "single", description: "Kept by midi", settings: { schema: () => ({ depth: { initial: 4 } }) } });
    register<Answer>("settingsTest.kept", "p", () => "p", { settings: { schema: () => ({ strict: { initial: () => false } }) } });
    expect(serviceSetting("settingsTest.kept", "", "depth")).toBe(4);
    expect(serviceSetting("settingsTest.kept", "p", "strict")).toBe(false);
    const row = block("settingsTest.kept").members[0].settings![0];
    expect(row.value).toBe(false);
    await row.save(true);
    expect(serviceSetting("settingsTest.kept", "p", "strict")).toBe(true);
    await setServiceSetting("settingsTest.kept", "", "depth", 9);
    expect(block("settingsTest.kept").settings?.[0].value).toBe(9);
    // One with its own storage is asked there
    expect(serviceSetting("settingsTest.withSettings", "a", "strict")).toBe(stores.a.strict);
  });

  it("a schema that throws leaves its settings out, not the service", () => {
    defineService<Answer>("settingsTest.broken", { kind: "single", description: "Broken schema", settings: { schema: () => { throw new Error("no fields yet"); }, get: () => 0, set: () => undefined } });
    expect(block("settingsTest.broken").settings).toBeUndefined();
  });
});

describe("the form as stored choices", () => {
  it("a chosen provider is stored; automatic stores nothing", () => {
    expect(storedServiceChoices({ "s.engine": "adapter" })).toEqual({ "s.engine": { provider: "adapter" } });
    expect(storedServiceChoices({ "s.engine": "" }, { "s.engine": { provider: "adapter" } })).toEqual({});
  });

  it("what the form does not show is kept, and so are the settings midi keeps for a service", () => {
    expect(storedServiceChoices({ "s.engine": "midi" }, { "another.service": { provider: "x" } })).toEqual({ "another.service": { provider: "x" }, "s.engine": { provider: "midi" } });
    const kept = { "s.engine": { provider: "adapter", settings: { adapter: { strict: true } } } };
    expect(storedServiceChoices({ "s.engine": "" }, kept)).toEqual({ "s.engine": { settings: { adapter: { strict: true } } } });
  });
});
