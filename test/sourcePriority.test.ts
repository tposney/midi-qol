import { describe, expect, it } from "vitest";
import { byPriority, declareSourcePriority, defaultSourcePriority } from "../src/module/lib/entries/sources.js";

const sources = (list: { source: string }[]) => list.map(e => e.source);

describe("rule and overlay sources", () => {
  it("default by kind: the world's items, compendiums the GM marked, modules; a module's own when it declares one", () => {
    declareSourcePriority("midi-qol-content", 100);
    expect(["world", "world:world.mine", "some-module", "midi-qol-content"].map(defaultSourcePriority)).toEqual([400, 300, 200, 100]);
  });

  it("the highest priority is last (the one that stands), whatever the order registered", () => {
    const priority = (source: string) => ({ a: 200, b: 100, world: 400 }[source] ?? 0);
    expect(sources(byPriority([{ source: "world" }, { source: "a" }, { source: "b" }], priority))).toEqual(["b", "a", "world"]);
    expect(sources(byPriority([{ source: "b" }, { source: "world" }, { source: "a" }], priority))).toEqual(["b", "a", "world"]);
  });

  it("equal priorities: the source whose id sorts first stands, in either order registered", () => {
    const same = () => 200;
    expect(sources(byPriority([{ source: "alpha" }, { source: "beta" }], same)).at(-1)).toBe("alpha");
    expect(sources(byPriority([{ source: "beta" }, { source: "alpha" }], same)).at(-1)).toBe("alpha");
  });

  it("one source's rules keep the order registered (the later stands)", () => {
    const list = [{ source: "a", n: 1 }, { source: "a", n: 2 }];
    expect(byPriority(list, () => 200).map(e => e.n)).toEqual([1, 2]);
  });
});
