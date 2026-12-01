import { configSettings } from "../module/settings.js";
type OptionalRules = typeof configSettings.optionalRules;
export type RuleSetting = keyof OptionalRules;
/**
 * A setting a rule declares. midi's rules keep their values in ConfigSettings.optionalRules (`key` its key there); a
 * module's rule supplies `get` and `set` for its own storage.
 */
export interface RuleSettingSpec {
    key: string;
    type: "boolean" | "number" | "string";
    /** Lang keys */
    label: string;
    hint?: string;
    /** For a select: value → label (or Foundry's select options) */
    choices?: Record<string, unknown>;
    default?: unknown;
    get?(): unknown;
    set?(value: unknown): Promise<void>;
}
export interface RuleInfo {
    /** The provider id: midi-qol.rule.<setting>, or a part of a rule (midi-qol.rule.hiddenAdvantage.perceptive) */
    id: string;
    /** midi's: its key in the Optional rules settings; a module's: any name */
    setting: RuleSetting | string;
    /** The service its provider is registered with; "policy": a setting of one of midi's own mechanics (it asks the rule,
     * so it can be switched off, not replaced) */
    service: string;
    /** A lang key (or text): midi's is its switch setting's name */
    label: string;
    /** The rule's settings, the switch first */
    settings?: RuleSettingSpec[];
    /** A mechanic (incapacitated, raging): "nothing" is also off */
    mechanic?: boolean;
}
/** The rule's configured value */
export declare function ruleValue<K extends RuleSetting>(setting: K): OptionalRules[K] | undefined;
/** The rule is on: its value set ("none", "off", 0, false: off) */
export declare function ruleOn(setting: RuleSetting): boolean;
/** A mechanic's value is set ("nothing" is also off) */
export declare function mechanicOn(setting: RuleSetting): boolean;
export declare const ruleId: (setting: RuleSetting, part?: string) => string;
/** Recorded as midi's (for rules.list); the rule file registers its provider itself */
export declare function declareRule(info: RuleInfo): RuleInfo;
/** A rule's provider is registered and available (a module may have replaced or removed it) */
export declare function ruleActive(id: string): boolean;
/** A rule setting's value: its own getter, else midi's stored optional rules */
export declare function ruleSettingValue(spec: RuleSettingSpec): unknown;
/** Sets a rule setting (the GM's: midi's are world settings): its own setter, else midi's stored optional rules */
export declare function setRuleSetting(ruleIdOrSetting: string, key: string, value: unknown): Promise<void>;
export declare const optionalRulesApi: {
    /** The rules with their state and their settings' current values (for a configuration panel) */
    list: () => {
        on: boolean;
        registered: boolean;
        available: boolean;
        settings: {
            value: unknown;
            key: string;
            type: "boolean" | "number" | "string";
            /** Lang keys */
            label: string;
            hint?: string;
            /** For a select: value → label (or Foundry's select options) */
            choices?: Record<string, unknown>;
            default?: unknown;
            get?(): unknown;
            set?(value: unknown): Promise<void>;
        }[];
        /** The provider id: midi-qol.rule.<setting>, or a part of a rule (midi-qol.rule.hiddenAdvantage.perceptive) */
        id: string;
        /** midi's: its key in the Optional rules settings; a module's: any name */
        setting: RuleSetting | string;
        /** The service its provider is registered with; "policy": a setting of one of midi's own mechanics (it asks the rule,
         * so it can be switched off, not replaced) */
        service: string;
        /** A lang key (or text): midi's is its switch setting's name */
        label: string;
        /** A mechanic (incapacitated, raging): "nothing" is also off */
        mechanic?: boolean;
    }[];
    /** A module's rule: its provider registered by the module; declared here for the list and the panel */
    declare: (info: RuleInfo) => RuleInfo;
    undeclare: (id: string) => void;
    set: typeof setRuleSetting;
    on: typeof ruleOn;
    active: typeof ruleActive;
};
export {};
