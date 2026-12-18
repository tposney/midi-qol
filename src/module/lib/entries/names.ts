import type { EntryHome, EntryWho } from "./types.js";

/*
 * The creatures of an entry by the names used everywhere (source, target, self, origin). An entry is stored with
 * `who: { is: "self" }` (the creature that has it: an item's owner, an effect's bearer) and `to` / `for` / `by: "source"`
 * (the creature using the activity). The older names (owner, bearer) are refused, with a warning (tools/entryNames.mjs converts them).
 * Pure: no Foundry.
 */

type Who = EntryWho;

/** Stored who names midi-next wrote before 14.20 (now `self`): such a who matches nobody */
export const olderWho = (who: unknown): boolean => [who ?? []].flat().some(w => {
  const one = w as { is?: unknown, of?: unknown };
  return one.is === "owner" || one.is === "bearer" || (one.is === "near" && one.of === "bearer");
});

/** A who as the engine collects by it: self is the owner of an item's entry, the bearer of an effect's (a stored owner or bearer: nobody) */
export function engineWho<T extends Who | Who[] | undefined>(who: T, home: EntryHome): T {
  if (Array.isArray(who)) return who.map(w => engineWho(w, home)) as T;
  if (!who) return who;
  const one = who as Who;
  if (olderWho(one)) return { is: "none" } as T;
  if (one.is === "self") return { is: home === "effect" ? "bearer" : "owner" } as T;
  if (one.is === "near" && one.of === "self") return { ...one, of: "bearer" } as T;
  return who;
}

/** A who as it is stored and shown */
export function storedWho<T extends Who | Who[] | undefined>(who: T): T {
  if (Array.isArray(who)) return who.map(w => storedWho(w)) as T;
  if (!who) return who;
  const one = who as Who;
  if (one.is === "owner" || one.is === "bearer") return { is: "self" } as T;
  if (one.is === "near" && one.of === "bearer") return { ...one, of: "self" } as T;
  return who;
}

/** A who given as its name ("owner"), as it is stored and shown */
export function storedWhoName(who: string): string {
  return who === "owner" || who === "bearer" ? "self" : who;
}
