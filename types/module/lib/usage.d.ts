type UsableActivity = {
    actor?: Actor.Implementation | null;
    item?: Item.Implementation;
    requiresSpellSlot?: boolean;
    consumption?: {
        spellSlot?: boolean;
        targets?: unknown[];
    };
    consume?(config: object, message: object): Promise<unknown>;
};
export interface UsageOption {
    /** dnd5e's slot key (`spell3`, `pact`) */
    value: string;
    label: string;
    level: number;
    /** No slot left: shown, not chosen */
    disabled: boolean;
}
export interface UsageChoices {
    /** The spell's own level: dnd5e's scaling is the slot's level above it */
    baseLevel: number;
    options: UsageOption[];
    /** The lowest slot left (dnd5e's default) */
    selected?: string;
}
/**
 * The slots an activity may be cast with, as dnd5e's usage dialog offers them; undefined when it spends no slot
 * @param activity the spell's activity
 * @param consume whether a slot is spent (false: the empty ones may be chosen too)
 */
export declare function usageChoices(activity: UsableActivity | undefined, consume?: boolean): UsageChoices | undefined;
/**
 * dnd5e's usage config for a choice: the slot and the scaling it gives
 * @param choices the activity's choices
 * @param slot the slot chosen (its key); none: the default
 * @param consume what else dnd5e spends (its consumption targets); the action is midi's to spend
 */
export declare function usageConfig(choices: UsageChoices, slot?: string | undefined, consume?: {
    resources?: boolean;
}): {
    spell: {
        slot: string | undefined;
    };
    scaling: number;
    consume: {
        spellSlot: boolean;
        resources: boolean;
        action: boolean;
    };
};
/** The level a choice casts at */
export declare function usageLevel(choices: UsageChoices, slot?: string | undefined): number;
/**
 * Spends a usage through dnd5e; false when dnd5e refused (it says why)
 * @param activity the activity used
 * @param config dnd5e's usage config (usageConfig)
 */
export declare function consumeUsage(activity: UsableActivity | undefined, config: object): Promise<boolean>;
export {};
