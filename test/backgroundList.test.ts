import { describe, expect, it } from "vitest";
import { backgroundList } from "../src/module/rules/backgroundList.js";

function setup(pieces: number) {
  let clock = 0, builds = 0;
  const queue: (() => void)[] = [];
  const list = backgroundList<string[]>({
    initial: ["types"], interval: 60000, slice: 4, now: () => clock, schedule: step => { queue.push(step); },
    *work() { builds++; for (let i = 0; i < pieces; i++) { clock += 3; yield; } return ["types", `built${builds}`]; }
  });
  const idle = () => queue.shift()?.();
  return { list, idle, queued: () => queue.length, builds: () => builds, advance: (ms: number) => { clock += ms; } };
}

describe("a list kept and rebuilt in the background", () => {
  it("get never waits: the initial value until a build ends, then what it built", () => {
    const { list, idle, queued } = setup(5);
    expect(list.get()).toEqual(["types"]);
    expect(queued()).toBe(1);
    idle();
    expect(list.get()).toEqual(["types"]);
    // 3 ms pieces in 4 ms slices: two pieces a slice
    let slices = 1;
    while (queued()) { idle(); slices++; }
    expect(slices).toBeGreaterThan(2);
    expect(list.get()).toEqual(["types", "built1"]);
  });
  it("one build at a time, and no more often than the interval", () => {
    const { list, idle, queued, builds, advance } = setup(1);
    list.get(); list.get();
    void list.refresh(true);
    while (queued()) idle();
    expect(builds()).toBe(1);
    list.get();
    expect(queued()).toBe(0);
    advance(61000);
    list.get();
    while (queued()) idle();
    expect(builds()).toBe(2);
    expect(list.get()).toEqual(["types", "built2"]);
  });
  it("a slice lasts while the scheduler says there is idle time left", () => {
    let pieces = 0, left = 0;
    const queue: ((remaining?: () => number) => void)[] = [];
    const list = backgroundList<number>({ initial: 0, interval: 1, slice: 1000, now: () => 0, schedule: step => { queue.push(step); },
      *work() { for (let i = 0; i < 10; i++) { pieces++; left -= 4; yield; } return pieces; } });
    list.get();
    left = 10;
    queue.shift()!(() => left);
    expect(pieces).toBe(3);
    left = 100;
    queue.shift()!(() => left);
    expect(list.get()).toBe(10);
  });
  it("refresh(true) builds now and resolves with what it built", async () => {
    const { list, idle, queued } = setup(1);
    while (queued()) idle();
    const done = list.refresh(true);
    while (queued()) idle();
    expect(await done).toEqual(["types", "built1"]);
  });
});
