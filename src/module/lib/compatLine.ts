/*
 * Compatibility line: midi-next (first release 14.20.0) stands in for midi-qol 14.7 to 14.9, so it keeps their
 * deprecations with their since/until. An internal world setting names the release of those whose state it matches. A
 * deprecation warns while the line is before its `until`; at or past it the deprecated thing is gone, as in that release.
 * What that line ends in 14.8.0 and 14.9.0 ends in midi-next in 14.22.0 (INHERITED_UNTIL: what its warnings show).
 * Deprecations new to midi-next are dated from 14.20.0: the line never reaches their `until`, so they warn until
 * their code is removed in that release (docs/Deprecations-2026-12-03.md).
 */

/** The releases before midi-next that it can match, oldest first */
export const COMPATIBILITY_LINES = ["14.7.0", "14.8.0", "14.9.0"] as const;
export type CompatibilityLine = typeof COMPATIBILITY_LINES[number];
const DEFAULT_LINE: CompatibilityLine = "14.7.0";
const SETTING = "compatibilityLine";

let line: CompatibilityLine = DEFAULT_LINE;

/** At init, before anything reads the line (token set mode, deprecations): a change takes effect on reload */
export function setupCompatibilityLine(): void {
  game.settings.register("midi-qol", SETTING, {
    scope: "world", type: String, config: false, default: DEFAULT_LINE, requiresReload: true
  });
  const stored = game.settings.get("midi-qol", SETTING) as string;
  line = (COMPATIBILITY_LINES as readonly string[]).includes(stored) ? stored as CompatibilityLine : DEFAULT_LINE;
}

/** The release whose deprecation state midi-next matches */
export function compatibilityLine(): CompatibilityLine {
  return line;
}

/** For tests: the line for this session only (not stored) */
export function setCompatibilityLineForSession(value: CompatibilityLine): void {
  line = value;
}

/** A deprecation whose `until` the line has reached: gone, as in that release. Later and undated untils never are. */
export function isRemoved(until: string | undefined): boolean {
  if (!until || !/^14\.\d+\.\d+$/.test(until)) return false;
  return !foundry.utils.isNewerVersion(until, line);
}

/**
 * A deprecated thing being used: warns (Foundry's compatibility warning) while the line is before its `until` and
 * returns true; returns false, without a warning, once the line has reached it: the caller then acts as that release
 * does (a getter gives undefined, a function throws, a setter does nothing).
 */
export function deprecation(message: string, options: { since: string, until?: string, once?: boolean, details?: string }): boolean {
  if (isRemoved(options.until)) return false;
  foundry.utils.logCompatibilityWarning(message, { ...options, until: shownUntil(options.until) });
  return true;
}

/**
 * midi-next's releases, as deprecations name them (docs/Deprecations-2026-12-03.md, "Planned midi-next releases"):
 * `first` is the `since` of what midi-next deprecates; the others are when each group goes.
 */
export const RELEASES = Object.freeze({
  first: "14.20.0",
  /** The step hooks no installed module was found using */
  unusedHooks: "14.21.0",
  /** The old spellings, ports, and what the 14.7 line ends in 14.8.0 and 14.9.0 */
  renames: "14.22.0",
  /** The hooks and options modules use */
  usedHooks: "14.24.0"
});

/** The midi-next release that ends what the 14.7 line ends in 14.8.0 and 14.9.0 */
export const INHERITED_UNTIL = RELEASES.renames;

/**
 * The `until` a warning shows. A deprecation inherited from the 14.7 line keeps that line's `until` in the code (it
 * is what the compatibility line is compared with), but in midi-next it goes in INHERITED_UNTIL, so that is shown.
 */
export function shownUntil(until: string | undefined): string | undefined {
  return until && /^14\.[89]\.0$/.test(until) ? INHERITED_UNTIL : until;
}

/** What a removed function throws: its name and what replaces it */
export function removedError(what: string, until: string, instead: string): Error {
  return new Error(`midi-qol | ${what} was removed in ${until}: ${instead}`);
}
