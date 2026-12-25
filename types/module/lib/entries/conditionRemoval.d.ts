export interface EffectFacts {
    id: string;
    statuses: readonly string[];
    hasChanges: boolean;
    /** The status this is the condition effect of (dnd5e's own effect for it): its changes are the condition's */
    condition?: string;
    /** The effect this one depends on (a rider's parent), as an id or a uuid */
    dependsOn?: string;
    uuid?: string;
}
export interface ConditionRemoval {
    /** Effects to delete (their dependents go with them) */
    delete: string[];
    /** Effects that stay, with the statuses left to them */
    strip: {
        id: string;
        statuses: string[];
    }[];
}
export declare function planConditionRemoval(effects: readonly EffectFacts[], statusId: string, ridersOf: (status: string) => readonly string[], whole?: boolean): ConditionRemoval;
/** Of `from`, the conditions any of the creatures has (in `from`'s order) */
export declare function conditionsPresent(from: readonly string[], statusSets: readonly Iterable<string>[]): string[];
