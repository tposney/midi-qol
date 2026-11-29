import type { EntryHome, EntryWho } from "./types.js";
type Who = EntryWho | "self";
/** A who as the engine collects by it: self is the owner of an item's entry, the bearer of an effect's */
export declare function engineWho<T extends Who | Who[] | undefined>(who: T, home: EntryHome): T;
/** A who as it is stored and shown */
export declare function storedWho<T extends Who | Who[] | undefined>(who: T): T;
/** A creature an action names (`to`, `for`, `by`), as it is stored and shown */
export declare function storedCreature(id: string): string;
/** A who given as its name ("owner"), as it is stored and shown */
export declare function storedWhoName(who: string): string;
export {};
