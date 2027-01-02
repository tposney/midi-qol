import type { EntryAction } from "./types.js";
/** What an action rolled, which names its branches */
export type Rolled = "save" | "check" | "attack";
/** Every key that holds a branch */
export declare const BRANCH_KEYS: readonly string[];
/** The branch keys an action of a type takes (every branch key with no type) */
export declare function branchKeys(type?: string): string[];
/** An action's branches that are lists, by key */
export declare function branchesOf(action: unknown): [string, EntryAction[]][];
/** The branch a result picks: of the pair its roll names (the action's own roll when the result names none) */
export declare function branchFor(action: EntryAction, key: string | undefined, result: {
    success?: boolean;
    rolled?: Rolled;
    hit?: boolean;
} | void): EntryAction[] | undefined;
