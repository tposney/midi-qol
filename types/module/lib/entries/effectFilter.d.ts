export interface EffectFilter {
    spell?: boolean;
    maxLevel?: number;
    check?: boolean;
    statuses?: readonly string[];
    fromTypes?: readonly string[];
    changes?: readonly string[];
}
export interface EffectFacts {
    statuses: readonly string[];
    changeKeys: readonly string[];
    /** A spell made it: its level (cast, else base) when known, and whether the spell is instantaneous */
    spell?: {
        level?: number;
        instantaneous?: boolean;
    };
    /** The creature type of the creature that made it */
    originType?: string;
    /** The creature's own concentration marker */
    concentration?: boolean;
    /** An item's effect on its holder (a transfer effect) */
    fromOwnItem?: boolean;
}
export type EffectVerdict = {
    verdict: "end";
} | {
    verdict: "check";
    level: number;
} | {
    verdict: "ask";
} | {
    verdict: "keep";
};
export declare function judgeEffect(facts: EffectFacts, filter: EffectFilter): EffectVerdict;
/** Whether `what` is a filter (not a status, an effect's name, or `{ origin }`) */
export declare function isEffectFilter(what: unknown): what is EffectFilter;
