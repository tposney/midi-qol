import { describe, expect, it } from "vitest";
import { formatRuleText, parseRuleText } from "../src/module/lib/entries/ruleText.js";

const halt = { id: "halt", on: "use.target.hit", who: { is: "self" }, if: "tags.use.reaction === 'isOpportunity'",
  do: [{ type: "effect", mode: "apply", what: "B0d2x2p98X9D3vRh", to: "target" }] };

describe("formatRuleText", () => {
  it("leaves plain-name keys unquoted and quotes the rest", () => {
    expect(formatRuleText({ on: "hit", "flags.midi-qol.x": 1, "a-b": true })).toBe(`{ on: "hit", "flags.midi-qol.x": 1, "a-b": true }`);
  });
  it("keeps what fits on one line", () => {
    expect(formatRuleText({ who: { is: "self" }, do: [] })).toBe(`{ who: { is: "self" }, do: [] }`);
  });
  it("breaks what doesn't fit, keeping short parts inline", () => {
    expect(formatRuleText(halt, { width: 90 })).toBe([
      "{",
      `  id: "halt",`,
      `  on: "use.target.hit",`,
      `  who: { is: "self" },`,
      `  if: "tags.use.reaction === 'isOpportunity'",`,
      `  do: [{ type: "effect", mode: "apply", what: "B0d2x2p98X9D3vRh", to: "target" }]`,
      "}"
    ].join("\n"));
    expect(formatRuleText(halt, { width: 60 })).toContain(`  do: [\n    {\n      type: "effect",`);
  });
  it("writes all on one line with an infinite width", () => {
    expect(formatRuleText([halt, halt], { width: Infinity })).not.toContain("\n");
  });
  it("leaves out undefined members as JSON does, and escapes strings", () => {
    expect(formatRuleText({ a: undefined, b: "say \"hi\"\n" })).toBe(`{ b: "say \\"hi\\"\\n" }`);
  });
  it("gives nothing for undefined", () => {
    expect(formatRuleText(undefined)).toBe("");
  });
});

describe("parseRuleText", () => {
  it("reads strict JSON", () => {
    expect(parseRuleText(JSON.stringify(halt))).toEqual(halt);
  });
  it("reads its own text back at any width", () => {
    for (const width of [20, 60, 100, Infinity]) expect(parseRuleText(formatRuleText([halt, { n: -1.5e2, ok: false, none: null }], { width }))).toEqual([halt, { n: -150, ok: false, none: null }]);
  });
  it("reads unquoted keys, single quotes, trailing commas and comments", () => {
    const text = `[
      // Sentinel's halt
      { id: 'halt', on: "use.target.hit", /* who */ who: { is: 'self', }, do: [ { type: "end" }, ], },
    ]`;
    expect(parseRuleText(text)).toEqual([{ id: "halt", on: "use.target.hit", who: { is: "self" }, do: [{ type: "end" }] }]);
  });
  it("reads escapes in either quote", () => {
    expect(parseRuleText(`{ a: 'it\\'s', b: "\\u0041\\t" }`)).toEqual({ a: "it's", b: "A\t" });
  });
  it("reads number keys and signed numbers", () => {
    expect(parseRuleText(`{ 1: +2, x: .5 }`)).toEqual({ 1: 2, x: 0.5 });
  });
  it("names the line and column of a mistake", () => {
    expect(() => parseRuleText(`{\n  on: hit\n}`)).toThrow(/"hit" \(a text value needs quotes\) at line 2, column 7/);
    expect(() => parseRuleText(`{ on: "hit" `)).toThrow(/Expected "," or "}"/);
    expect(() => parseRuleText(`{ on: "hit" } x`)).toThrow(/after the end/);
    expect(() => parseRuleText(`{ on: "hit`)).toThrow(/Unclosed string/);
  });
  it("never runs code", () => {
    expect(() => parseRuleText(`{ a: alert(1) }`)).toThrow(SyntaxError);
  });
});
