/*
 * A value that is costly to work out (a list read from every actor and compendium index), kept and worked out again in
 * the background: `get` never waits, it gives what was last stored (the initial value until a first build ends) and
 * asks for a new build when the stored one is older than `interval`. A build is `work`, a generator that yields
 * between small pieces; it is run a slice at a time by `schedule` (idle time: a slice lasts while `remaining()` says
 * there is time left, else `slice` ms), one build at a time. Nothing can pre-empt a slice, so the pieces must be small.
 */
export interface BackgroundList<T> {
  /** What was last stored; starts a build when it is older than the interval */
  get(): T;
  /** A build now (whatever the stored one's age), unless one is running: resolves with what is stored when it ends */
  refresh(force?: boolean): Promise<T>;
}

export function backgroundList<T>(options: {
  initial: T, work: () => Generator<void, T, void>, schedule: (step: (remaining?: () => number) => void) => void, now: () => number, interval: number, slice: number
}): BackgroundList<T> {
  let stored = options.initial;
  let builtAt = Number.NEGATIVE_INFINITY;
  let building: Promise<T> | undefined;
  const refresh = (force = false): Promise<T> => {
    if (building) return building;
    if (!force && options.now() - builtAt < options.interval) return Promise.resolve(stored);
    building = new Promise<T>(resolve => {
      const run = options.work();
      const end = () => { builtAt = options.now(); building = undefined; resolve(stored); };
      const step = (remaining?: () => number) => {
        const until = options.now() + options.slice;
        try {
          do {
            const next = run.next();
            if (next.done) { stored = next.value; return end(); }
          } while (remaining ? remaining() > 1 : options.now() < until);
        } catch { return end(); }
        options.schedule(step);
      };
      options.schedule(step);
    });
    return building;
  };
  return { get: () => { void refresh(); return stored; }, refresh };
}
