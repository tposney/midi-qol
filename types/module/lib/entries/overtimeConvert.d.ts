export interface OvertimeNames {
    /** Whose data a spec's `@name` is: "origin" (an item's effect a use applies, the default) or "self" (a transfer effect, an effect on a creature) */
    caster?: "origin" | "self";
    /** A creature's roll data keys (default: dnd5e's) */
    creatureKeys?: Iterable<string>;
}
/** A spec's condition or formula in a rule's names */
export declare function inRuleNames(text: string, condition: boolean, names?: OvertimeNames): string;
export interface OvertimeCount {
    count: number;
    mode: "remove" | "permanent";
    consecutive: boolean;
    effectSpec?: string;
}
type Action = Record<string, unknown>;
export interface ConvertedEntry {
    id: string;
    on: string;
    label?: string;
    offer?: string;
    if?: string;
    do: Action[];
}
export interface OvertimeConversion {
    entries: ConvertedEntry[];
    problems: string[];
}
/**
 * The entries for one spec. `counts`: its saveCount / failCount parsed (utils parseCountAction). `id`: the entries' id
 * stem. `names`: whose data its `@name` references were. A spec the entries can't say in full is still converted, with
 * what was left out in `problems`.
 */
export declare function overtimeAsEntries(given: Record<string, string>, counts?: {
    save?: OvertimeCount;
    fail?: OvertimeCount;
}, id?: string, names?: OvertimeNames): OvertimeConversion;
export {};
