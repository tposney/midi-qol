import type { EntryLimit } from "./types.js";
export interface CombatPosition {
    id: string;
    round: number;
    turn: number;
}
export interface LimitRecord {
    stamp: string;
    count: number;
}
/** As stored on the actor: an array, which an update replaces whole (stale records go in the same write) */
export type StoredLimit = LimitRecord & {
    key: string;
};
/** The stamp a limit's count is kept under now; undefined: the limit doesn't apply now (turn/round outside combat) */
export declare function limitStamp(per: EntryLimit["per"], combat: CombatPosition | undefined, worldTime?: number): string | undefined;
/** How many times the entry was taken under this stamp */
export declare function usedUnder(record: LimitRecord | undefined, stamp: string): number;
/** May the entry run again (max defaults to 1)? */
export declare function withinLimit(limit: EntryLimit | undefined, record: LimitRecord | undefined, stamp: string | undefined): boolean;
/** The record after one more use under this stamp */
export declare function spendLimit(record: LimitRecord | undefined, stamp: string): LimitRecord;
/** The stored records whose stamp is still current (this turn's, this round's, this combat's, today's, or a total) */
export declare function pruneLimits(records: readonly StoredLimit[], combat: CombatPosition | undefined, worldTime?: number): StoredLimit[];
/** The stored records after one more use of `key` under `stamp` (pruned to the current combat event) */
export declare function spendStoredLimit(records: readonly StoredLimit[], key: string, stamp: string, combat: CombatPosition | undefined, worldTime?: number): StoredLimit[];
/** The key of an entry on a document */
export declare function limitKey(documentUuid: string, entryId: string): string;
/**
 * A group's entries per event, unless they stack: the first `room(group)` of a group in order are kept (one by default),
 * and later entries of that group only if they say `stacks` (Empowered Spell combines with another Metamagic). Entries
 * with no group all run.
 */
export declare function selectGroups<T extends {
    entry: {
        group?: string;
        stacks?: boolean;
    };
}>(found: readonly T[], room?: (group: string) => number): T[];
export interface KeptRecord {
    key: string;
    stamp: string;
    item: string;
    value: unknown;
}
export declare function keepStamp(per: "turn" | "round", combat: CombatPosition | undefined, worldTime: number): string;
/** The kept value for `key` and `item` under the current stamp */
export declare function currentKept(records: readonly KeptRecord[], key: string, item: string, stamp: string): {
    value: unknown;
} | undefined;
/** The records after keeping `record`: stale ones (not under a current stamp) dropped, the entry's earlier one replaced */
export declare function keepRecord(records: readonly KeptRecord[], record: KeptRecord, current: readonly string[]): KeptRecord[];
export interface TallyRecord {
    key: string;
    stamp: string;
    value: number;
}
/** The records after adding to a tally: stale ones dropped, a total under another stamp started again */
export declare function addTally(records: readonly TallyRecord[], key: string, stamp: string, amount: number, current: readonly string[]): TallyRecord[];
/** Every current tally by name */
export declare function tallyValues(records: readonly TallyRecord[], current: readonly string[]): Record<string, number>;
