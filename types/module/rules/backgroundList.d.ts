export interface BackgroundList<T> {
    /** What was last stored; starts a build when it is older than the interval */
    get(): T;
    /** A build now (whatever the stored one's age), unless one is running: resolves with what is stored when it ends */
    refresh(force?: boolean): Promise<T>;
}
export declare function backgroundList<T>(options: {
    initial: T;
    work: () => Generator<void, T, void>;
    schedule: (step: (remaining?: () => number) => void) => void;
    now: () => number;
    interval: number;
    slice: number;
}): BackgroundList<T>;
