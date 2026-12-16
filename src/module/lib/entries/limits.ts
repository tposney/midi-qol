/*
 * An entry's limit and group, pure (no Foundry globals). A per-turn or per-round limit is a count stamped with
 * the combat, round and turn it was spent in: a stale stamp counts as zero and is dropped on the next write, so the
 * record resets when the turn or round does. Outside combat per-turn and per-round limits don't apply (as no action
 * is charged outside combat). Per combat: once in each combat, and once outside any until the next one starts.
 */
import type { EntryLimit } from "./types.js";

export interface CombatPosition { id: string, round: number, turn: number }
export interface LimitRecord { stamp: string, count: number }
/** As stored on the actor: an array, which an update replaces whole (stale records go in the same write) */
export type StoredLimit = LimitRecord & { key: string };

/** The stamp a limit's count is kept under now; undefined: the limit doesn't apply now (turn/round outside combat) */
export function limitStamp(per: EntryLimit["per"], combat: CombatPosition | undefined, worldTime = 0): string | undefined {
  switch (per) {
    case "turn": return combat ? `${combat.id}:${combat.round}:${combat.turn}` : undefined;
    case "round": return combat ? `${combat.id}:${combat.round}` : undefined;
    case "combat": return `combat:${combat?.id ?? "none"}`;
    case "day": return `day:${Math.floor(worldTime / 86400)}`;
    default: return per;
  }
}

/** How many times the entry was taken under this stamp */
export function usedUnder(record: LimitRecord | undefined, stamp: string): number {
  return record && record.stamp === stamp ? record.count : 0;
}

/** May the entry run again (max defaults to 1)? */
export function withinLimit(limit: EntryLimit | undefined, record: LimitRecord | undefined, stamp: string | undefined): boolean {
  if (!limit || stamp === undefined) return true;
  return usedUnder(record, stamp) < (limit.max ?? 1);
}

/** The record after one more use under this stamp */
export function spendLimit(record: LimitRecord | undefined, stamp: string): LimitRecord {
  return { stamp, count: usedUnder(record, stamp) + 1 };
}

/** The stored records whose stamp is still current (this turn's, this round's, this combat's, today's, or a total) */
export function pruneLimits(records: readonly StoredLimit[], combat: CombatPosition | undefined, worldTime = 0): StoredLimit[] {
  const current = new Set([limitStamp("turn", combat), limitStamp("round", combat), limitStamp("combat", combat), limitStamp("day", combat, worldTime), "total"].filter(Boolean));
  return records.filter(record => current.has(record.stamp));
}

/** The stored records after one more use of `key` under `stamp` (pruned to the current combat event) */
export function spendStoredLimit(records: readonly StoredLimit[], key: string, stamp: string, combat: CombatPosition | undefined, worldTime = 0): StoredLimit[] {
  const kept = pruneLimits(records, combat, worldTime).filter(record => record.key !== key);
  return [...kept, { key, ...spendLimit(records.find(record => record.key === key), stamp) }];
}

/** The key of an entry on a document */
export function limitKey(documentUuid: string, entryId: string): string {
  return `${documentUuid}#${entryId}`;
}

/**
 * A group's entries per event, unless they stack: the first `room(group)` of a group in order are kept (one by default),
 * and later entries of that group only if they say `stacks` (Empowered Spell combines with another Metamagic). Entries
 * with no group all run.
 */
export function selectGroups<T extends { entry: { group?: string, stacks?: boolean } }>(found: readonly T[], room: (group: string) => number = () => 1): T[] {
  const taken = new Map<string, number>();
  return found.filter(({ entry }) => {
    if (!entry.group || entry.stacks) return true;
    const count = taken.get(entry.group) ?? 0;
    if (count >= room(entry.group)) return false;
    taken.set(entry.group, count + 1);
    return true;
  });
}

/*
 * A choice kept beyond its use (`choose.keep: { per }`): kept under the same stamp as a limit of that period, for the
 * item it was made for, and taken again while the stamp is current. Outside combat a turn or round is "until world
 * time moves on" (Careful Spell's protected creatures for an area's saves out of combat).
 */
export interface KeptRecord { key: string, stamp: string, item: string, value: unknown }

export function keepStamp(per: "turn" | "round", combat: CombatPosition | undefined, worldTime: number): string {
  return limitStamp(per, combat) ?? `time:${worldTime}`;
}

/** The kept value for `key` and `item` under the current stamp */
export function currentKept(records: readonly KeptRecord[], key: string, item: string, stamp: string): { value: unknown } | undefined {
  const record = records.find(r => r.key === key && r.item === item && r.stamp === stamp);
  return record ? { value: record.value } : undefined;
}

/** The records after keeping `record`: stale ones (not under a current stamp) dropped, the entry's earlier one replaced */
export function keepRecord(records: readonly KeptRecord[], record: KeptRecord, current: readonly string[]): KeptRecord[] {
  return [...records.filter(r => r.key !== record.key && current.includes(r.stamp)), record];
}

/*
 * A creature's count (the `counter` action kept on a creature): a running total for the turn or round it was added in,
 * read in conditions as `counts.<name>` (0 once that turn or round has passed). "30 damage or more in a single turn from a
 * creature inside it".
 */
export interface TallyRecord { key: string, stamp: string, value: number }

/** The records after adding to a tally: stale ones dropped, a total under another stamp started again */
export function addTally(records: readonly TallyRecord[], key: string, stamp: string, amount: number, current: readonly string[]): TallyRecord[] {
  const kept = records.filter(r => current.includes(r.stamp));
  const had = kept.find(r => r.key === key && r.stamp === stamp)?.value ?? 0;
  return [...kept.filter(r => r.key !== key), { key, stamp, value: had + amount }];
}

/** Every current tally by name */
export function tallyValues(records: readonly TallyRecord[], current: readonly string[]): Record<string, number> {
  return Object.fromEntries(records.filter(r => current.includes(r.stamp)).map(r => [r.key, r.value]));
}
