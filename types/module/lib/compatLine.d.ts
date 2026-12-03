/** The releases before midi-next that it can match, oldest first */
export declare const COMPATIBILITY_LINES: readonly ["14.7.0", "14.8.0", "14.9.0"];
export type CompatibilityLine = typeof COMPATIBILITY_LINES[number];
/** At init, before anything reads the line (token set mode, deprecations): a change takes effect on reload */
export declare function setupCompatibilityLine(): void;
/** The release whose deprecation state midi-next matches */
export declare function compatibilityLine(): CompatibilityLine;
/** For tests: the line for this session only (not stored) */
export declare function setCompatibilityLineForSession(value: CompatibilityLine): void;
/** A deprecation whose `until` the line has reached: gone, as in that release. Later and undated untils never are. */
export declare function isRemoved(until: string | undefined): boolean;
/**
 * A deprecated thing being used: warns (Foundry's compatibility warning) while the line is before its `until` and
 * returns true; returns false, without a warning, once the line has reached it: the caller then acts as that release
 * does (a getter gives undefined, a function throws, a setter does nothing).
 */
export declare function deprecation(message: string, options: {
    since: string;
    until?: string;
    once?: boolean;
    details?: string;
}): boolean;
/**
 * midi-next's releases, as deprecations name them (docs/Deprecations-2026-12-03.md, "Planned midi-next releases"):
 * `first` is the `since` of what midi-next deprecates; the others are when each group goes.
 */
export declare const RELEASES: Readonly<{
    readonly first: "14.20.0";
    /** The step hooks no installed module was found using */
    readonly unusedHooks: "14.21.0";
    /** The old spellings, ports, and what the 14.7 line ends in 14.8.0 and 14.9.0 */
    readonly renames: "14.22.0";
    /** The hooks and options modules use */
    readonly usedHooks: "14.24.0";
}>;
/** The midi-next release that ends what the 14.7 line ends in 14.8.0 and 14.9.0 */
export declare const INHERITED_UNTIL: "14.22.0";
/**
 * The `until` a warning shows. A deprecation inherited from the 14.7 line keeps that line's `until` in the code (it
 * is what the compatibility line is compared with), but in midi-next it goes in INHERITED_UNTIL, so that is shown.
 */
export declare function shownUntil(until: string | undefined): string | undefined;
/** What a removed function throws: its name and what replaces it */
export declare function removedError(what: string, until: string, instead: string): Error;
