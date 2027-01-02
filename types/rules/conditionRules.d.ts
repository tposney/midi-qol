export type ConditionChange = {
    key: string;
    type: string;
    value: string;
};
/**
 * What a condition does under the rule: changes added to its effect as it is created (given the creature's uuid) and the
 * DAE special durations that end it. Registered by status id: midi's, a module's own status, or a replacement of midi's.
 */
export interface ConditionRule {
    changes?: (context: {
        actorUuid: string;
        effect: ActiveEffect.Implementation;
    }) => ConditionChange[];
    specialDuration?: string[];
}
export declare function registerConditionRule(status: string, rule: ConditionRule): void;
/** MidiQOL.optionalRules.conditions: the rules applied to a condition (by status id) when Apply condition rules is on */
export declare const conditionRulesApi: {
    register: typeof registerConditionRule;
    get: (status: string) => ConditionRule | undefined;
    remove: (status: string) => boolean;
    list: () => string[];
};
export declare function conditionAttackModes(actor: Actor.Implementation): void;
/**
 * The conditions that set an ability roll mode field through dnd5e's condition effects (as `hasConditionEffect`), for
 * naming them in the advantage attribution, e.g. abilities.str.attack.roll.mode → [{ mode: -1, name: "Poisoned" }].
 */
export declare function conditionModeSources(actor: Actor.Implementation, field: string): {
    mode: 1 | -1;
    name: string;
}[];
export declare const CONDITION_RULES: string;
export declare function initConditionRules(): void;
