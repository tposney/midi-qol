import { describe, expect, it } from "vitest";
import { documentReadWarns } from "../src/module/lib/tokenDocumentSet.js";

// TokenDocument#document's deprecation (until 14.9.0): who is told to stop reading member.document (2026-11-29: Item
// Piles' and Sequencer's own `x.document ?? x` probes warned on every token)
const getter = "    at TokenDocument.get (http://h/modules/midi-qol/midi-qol.js:72:21)";
const at = (fn: string, url: string) => `    at ${fn} (${url}:1:1)`;

describe("TokenDocument#document read warnings", () => {
  it("midi's own read warns", () => {
    expect(documentReadWarns(["Error", getter, at("doDamage", "http://h/modules/midi-qol/midi-qol.js")]).warn).toBe(true);
  });
  it("core and dnd5e don't", () => {
    expect(documentReadWarns(["Error", getter, at("x", "http://h/scripts/foundry.mjs")]).warn).toBe(false);
    expect(documentReadWarns(["Error", getter, at("x", "http://h/systems/dnd5e/dnd5e.mjs")]).warn).toBe(false);
  });
  it("another module's own probe doesn't; the same module running under midi does", () => {
    const ownPath = ["Error", getter, at("getDocument", "http://h/modules/item-piles/dist/item-piles.js"), at("_onCreateToken", "http://h/modules/item-piles/dist/item-piles.js"), at("#call", "http://h/scripts/foundry.mjs")];
    expect(documentReadWarns(ownPath).warn).toBe(false);
    const underMidi = ["Error", getter, at("onHit", "http://h/modules/chris-premades/macro.js"), at("callMacro", "http://h/modules/midi-qol/midi-qol.js")];
    expect(documentReadWarns(underMidi).warn).toBe(true);
  });
  it("midi QOL World is another module, not midi", () => {
    expect(documentReadWarns(["Error", getter, at("loot", "http://h/modules/midi-qol-world/scripts/loot.mjs")]).warn).toBe(false);
  });
  it("a macro (no module path) warns; Firefox's stack has no Error line", () => {
    expect(documentReadWarns(["Error", getter, "    at eval (eval at <anonymous>, <anonymous>:3:9)"]).warn).toBe(true);
    expect(documentReadWarns(["get@http://h/modules/midi-qol/midi-qol.js:72:21", "getDocument@http://h/modules/item-piles/dist/item-piles.js:1:1"]).warn).toBe(false);
  });
});
