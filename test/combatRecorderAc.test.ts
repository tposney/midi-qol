import { describe, expect, it } from "vitest";
import { narrowAC } from "../src/plugins/combatRecorder.js";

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
