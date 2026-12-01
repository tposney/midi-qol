import type { EntryHome, EntryWho } from "./types.js";

/*
 * The creatures of an entry by the names used everywhere (source, target, self, origin). An entry is stored with
 * `who: { is: "self" }` (the creature that has it: an item's owner, an effect's bearer) and `to` / `for` / `by: "source"`
 * (the creature using the activity); the older names (owner, bearer, attacker, event.actor) still read the same.
 * Pure: no Foundry.
 */

type Who = EntryWho;

/** A who as the engine collects by it: self is the owner of an item's entry, the bearer of an effect's */
export function engineWho<T extends Who | Who[] | undefined>(who: T, home: EntryHome): T {
  if (Array.isArray(who)) return who.map(w => engineWho(w, home)) as T;
  if (!who) return who;
  const one = who as Who;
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
