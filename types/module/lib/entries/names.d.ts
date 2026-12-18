import type { EntryHome, EntryWho } from "./types.js";
type Who = EntryWho;
/** Stored who names midi-next wrote before 14.20 (now `self`): such a who matches nobody */
export declare const olderWho: (who: unknown) => boolean;
/** A who as the engine collects by it: self is the owner of an item's entry, the bearer of an effect's (a stored owner or bearer: nobody) */
export declare function engineWho<T extends Who | Who[] | undefined>(who: T, home: EntryHome): T;
/** A who as it is stored and shown */
export declare function storedWho<T extends Who | Who[] | undefined>(who: T): T;
/** A who given as its name ("owner"), as it is stored and shown */
export declare function storedWhoName(who: string): string;
export {};
