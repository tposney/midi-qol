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
    if?: string;
    do: Action[];
}
export interface OvertimeConversion {
    entries: ConvertedEntry[];
    problems: string[];
}
/**
 * The entries for one spec. `counts`: its saveCount / failCount parsed (utils parseCountAction). `id`: the entries' id
 * stem. A spec the entries can't say in full is still converted, with what was left out in `problems`.
 */
export declare function overtimeAsEntries(fields: Record<string, string>, counts?: {
    save?: OvertimeCount;
    fail?: OvertimeCount;
}, id?: string): OvertimeConversion;
export {};
