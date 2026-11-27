import type { EntryHome, EntryWho } from "./types.js";

/*
 * The creatures of an entry by the names used everywhere (source, target, self, origin). An entry is stored with
 * `who: "self"` (the creature that has it: an item's owner, an effect's bearer) and `to` / `for` / `by: "source"`
 * (the creature using the activity); what midi-next wrote before (owner, bearer, attacker, event.actor) reads the same.
 *
 * Pure: no Foundry.
 */

type Who = EntryWho | "self";

/** A who as the engine collects by it: self is the owner of an item's entry, the bearer of an effect's */
export function engineWho<T extends Who | Who[] | undefined>(who: T, home: EntryHome): T {
  if (Array.isArray(who)) return who.map(w => engineWho(w, home)) as T;
  if (who === "self") return (home === "effect" ? "bearer" : "owner") as T;
  if (who && typeof who === "object" && who.of === "self") return { ...who, of: "bearer" } as T;
  return who;
}

/** A who as it is stored and shown */
export function storedWho<T extends Who | Who[] | undefined>(who: T): T {
  if (Array.isArray(who)) return who.map(w => storedWho(w)) as T;
  if (who === "owner" || who === "bearer") return "self" as T;
  if (who && typeof who === "object" && who.of === "bearer") return { ...who, of: "self" } as T;
  return who;
}

/** A creature an action names (`to`, `for`, `by`), as it is stored and shown */
export function storedCreature(id: string): string {
  if (id === "attacker" || id === "event.actor") return "source";
  if (id === "bearer") return "self";
  return id;
}

/** A who given as its name ("owner"), as it is stored and shown */
export function storedWhoName(who: string): string {
  return who === "owner" || who === "bearer" ? "self" : who;
}
