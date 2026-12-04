import { describe, expect, it } from "vitest";
import { coneSides, coneSpansRect } from "../src/module/lib/areaSpan.js";
import { combineAreaTargets, type AreaTargetRule, type AreaTargetsProvider, type AreaTargetsQuery } from "../src/module/services/areaTargets/service.js";

// A 15 ft cone (width = length: 53.13 degrees) pointing along +x from the origin, on 100 px squares
const cone = { type: "cone", x: 0, y: 0, radius: 300, angle: 53.13, rotation: 0 };
// A medium creature's space touching the cone's point, straight ahead, moved sideways by `off` squares, `gap` px away
const space = (off: number, gap = 0) => ({ x: gap, y: off * 100 - 50, width: 100, height: 100 });

describe("a cone's point and a creature's space", () => {
  it("a cone's sides run from its point at half its angle either side of its direction", () => {
    const [left, right] = coneSides(cone);
    expect(left.slice(0, 2)).toEqual([0, 0]);
    expect(left[3]).toBeCloseTo(-right[3]);
    expect(Math.hypot(left[2], left[3])).toBeCloseTo(300);
    expect(right[3] / right[2]).toBeCloseTo(0.5, 3);
  });

  it("a flat-ended cone's sides reach its far edge", () => {
    const [, right] = coneSides({ ...cone, curvature: "flat" });
    expect(right[2]).toBeCloseTo(300);
  });

  it("a creature at the point fills the cone's width until it is half a square off the cone's line", () => {
    expect(coneSpansRect(cone, space(0))).toBe(true);
    expect(coneSpansRect(cone, space(0.25))).toBe(true);
    expect(coneSpansRect(cone, space(0.4))).toBe(true);
    expect(coneSpansRect(cone, space(0.6))).toBe(false);
    expect(coneSpansRect(cone, space(-0.4))).toBe(true);
  });

  it("a gap narrows what counts: at a fifth of a square away, 0.3 off still does and 0.45 does not", () => {
    expect(coneSpansRect(cone, space(0.3, 20))).toBe(true);
    expect(coneSpansRect(cone, space(0.45, 20))).toBe(false);
  });

  it("a creature beside the cone further along does not span it; one as wide as the cone there does", () => {
    expect(coneSpansRect(cone, { x: 200, y: 60, width: 100, height: 100 })).toBe(false);
    expect(coneSpansRect(cone, { x: 200, y: -150, width: 100, height: 300 })).toBe(true);
  });

  it("the space behind the point is not spanned, nor is anything by a shape that is no cone", () => {
    expect(coneSpansRect(cone, { x: -100, y: -50, width: 100, height: 100 })).toBe(false);
    expect(coneSpansRect({ ...cone, radius: 0 }, space(0))).toBe(false);
    expect(coneSpansRect({ ...cone, angle: 180 }, space(0))).toBe(false);
  });
});

describe("area targeting: the provider's answer, then the rules", () => {
  const query = { candidates: [{ id: "a" }, { id: "b" }, { id: "c" }] } as unknown as AreaTargetsQuery;
  const ids = (set: Set<string>) => [...set].sort();
  const own: AreaTargetsProvider = { contains: () => ["a", "b"] };

  it("the provider in use answers; when it can't, midi's own does", () => {
    expect(ids(combineAreaTargets({ contains: () => ["a"] }, own, [], query))).toEqual(["a"]);
    expect(ids(combineAreaTargets({ contains: () => undefined }, own, [], query))).toEqual(["a", "b"]);
    expect(ids(combineAreaTargets(own, own, [], query))).toEqual(["a", "b"]);
    expect(ids(combineAreaTargets(undefined, undefined, [], query))).toEqual([]);
  });

  it("an empty answer is an answer", () => {
    expect(ids(combineAreaTargets({ contains: () => [] }, own, [], query))).toEqual([]);
  });

  it("rules add and remove, the highest priority last; only candidates are ever in the answer", () => {
    const base: AreaTargetsProvider = { contains: () => ["a", "zz"] };
    const adds: AreaTargetRule = { adjust: (_q, inside) => ({ add: inside.has("a") ? ["b", "not-a-candidate"] : [] }) };
    const removes: AreaTargetRule = { adjust: () => ({ remove: ["b"] }) };
    expect(ids(combineAreaTargets(base, own, [adds], query))).toEqual(["a", "b"]);
    // removes is the higher priority: it runs after adds
    expect(ids(combineAreaTargets(base, own, [removes, adds], query))).toEqual(["a"]);
    // the other way round the addition stands
    expect(ids(combineAreaTargets(base, own, [adds, removes], query))).toEqual(["a", "b"]);
  });

  it("a provider or rule that throws is reported and passed over", () => {
    const problems: string[] = [];
    const broken: AreaTargetsProvider = { contains: () => { throw new Error("x"); } };
    const brokenRule: AreaTargetRule = { adjust: () => { throw new Error("y"); } };
    const result = combineAreaTargets(broken, { contains: () => ["c"] }, [brokenRule], query, message => problems.push(message));
    expect(ids(result)).toEqual(["c"]);
    expect(problems).toHaveLength(2);
  });
});
