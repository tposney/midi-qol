export interface EffectFacts {
    id: string;
    statuses: readonly string[];
    hasChanges: boolean;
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
/**
 * @param ridersOf the statuses a status brings with it (dnd5e's riders)
 * @param whole    end every effect that carries the condition, whatever else it does
 */
export declare function planConditionRemoval(effects: readonly EffectFacts[], statusId: string, ridersOf: (status: string) => readonly string[], whole?: boolean): ConditionRemoval;
/** Of `from`, the conditions any of the creatures has (in `from`'s order) */
export declare function conditionsPresent(from: readonly string[], statusSets: readonly Iterable<string>[]): string[];
