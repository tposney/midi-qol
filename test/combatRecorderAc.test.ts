import { describe, expect, it } from "vitest";
import { narrowAC, narrowHP } from "../src/module/lib/knowledgeRanges.js";

describe("combat recorder: AC from attacks", () => {
  it("narrows: a hit is at most its total, a miss more than its total", () => {
    const range = {};
    narrowAC(range, true, 18);
    narrowAC(range, false, 13);
    narrowAC(range, true, 16);
    expect(range).toEqual({ atLeast: 14, atMost: 16 });
  });
  it("a hit below what misses showed: the AC dropped, the range starts again", () => {
    const range = { atLeast: 41 };
    narrowAC(range, true, 14);
    expect(range).toEqual({ atMost: 14 });
  });
  it("a miss above what hits showed: the AC rose, the range starts again", () => {
    const range = { atLeast: 10, atMost: 14 };
    narrowAC(range, false, 40);
    expect(range).toEqual({ atLeast: 41 });
  });
});

describe("creature knowledge: HP from kills", () => {
  it("a kill: more than the damage before the killing blow, at most that plus the blow", () => {
    expect(narrowHP(undefined, 21, 30)).toEqual({ atLeast: 21, atMost: 30, kills: 1 });
  });
  it("kills that agree narrow the range", () => {
    expect(narrowHP({ atLeast: 21, atMost: 30, kills: 1 }, 25, 40)).toEqual({ atLeast: 25, atMost: 30, kills: 2 });
  });
  it("a kill that contradicts it: the kind's HP varies, the range spans every kill from then on", () => {
    const varied = narrowHP({ atLeast: 21, atMost: 30, kills: 1 }, 41, 50);
    expect(varied).toEqual({ atLeast: 21, atMost: 50, kills: 2, varies: true });
    expect(narrowHP(varied, 25, 28)).toEqual({ atLeast: 21, atMost: 50, kills: 3, varies: true });
  });
});
