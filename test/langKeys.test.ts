import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// A key written twice in en.json keeps only its last text: a second meaning silently replaces the first (2026-11-26:
// Entries.Field.rollAs, the roll action's name and the use action's roll-as)
describe("en.json keys", () => {
  it("no key has two different texts", () => {
    const seen = new Map<string, string>();
    const clashes: string[] = [];
    const stack: string[] = [];
    for (const line of readFileSync("lang/en.json", "utf8").split("\n")) {
      const open = /^\s*"((?:[^"\\]|\\.)+)":\s*\{\s*(\},?)?\s*$/.exec(line);
      if (open) { if (!open[2]) stack.push(open[1]); continue; }
      const m = /^\s*"((?:[^"\\]|\\.)+)":\s*("(?:[^"\\]|\\.)*")/.exec(line);
      if (m) {
        const key = [...stack, m[1]].join(".");
        if (seen.has(key) && seen.get(key) !== m[2]) clashes.push(key);
        seen.set(key, m[2]);
        continue;
      }
      if (/^\s*\},?\s*$/.test(line) && stack.length) stack.pop();
    }
    expect(seen.size).toBeGreaterThan(1000);
    expect(clashes).toEqual([]);
  });
});

// Foundry expands dotted keys into nested objects, so a key that is a text and also the start of longer keys
// ("Objects.Field.material" and "Objects.Field.material.wood") loses one of them: the label or every option shows as
// its raw key (2026-11-29, the object presets)
describe("lang keys: a text is never also a group", () => {
  const leaves = (node: unknown, prefix: string, out: Set<string>) => {
    for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
      const path = prefix ? `${prefix}.${key}` : key;
      if (value && typeof value === "object") leaves(value, path, out);
      else out.add(path);
    }
    return out;
  };
  for (const file of readdirSync("lang").filter(f => f.endsWith(".json"))) {
    it(file, () => {
      const paths = leaves(JSON.parse(readFileSync(`lang/${file}`, "utf8")), "", new Set());
      const clashes = [...paths].filter(p => p.split(".").some((_, i, parts) => i > 0 && paths.has(parts.slice(0, i).join("."))));
      expect(clashes).toEqual([]);
    });
  }
});
