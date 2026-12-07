import { type ServiceChoice } from "../api/services.js";
export interface ServiceOption {
    id: string;
    label: string;
    available: boolean;
}
export interface ServiceChoiceRow {
    id: string;
    description: string;
    chosen: string;
    options: ServiceOption[];
}
/** A rule as src/rules/registry.ts lists it */
export interface ListedRule {
    id: string;
    setting: string;
    service: string;
    label: string;
    on: boolean;
    settings: {
        key: string;
        type: string;
        label: string;
        hint?: string;
        choices?: Record<string, unknown>;
        default?: unknown;
        value?: unknown;
        field?: unknown;
    }[];
}
/** A declared setting as a form field: `field` its schema field (drawn by Foundry's form group), `save` its declared storage */
export interface ServiceSettingRow {
    name: string;
    key: string;
    field: unknown;
    value: unknown;
    save: (value: unknown) => Promise<unknown> | unknown;
}
/**
 * One of a service's providers or contributors. `available`: its module active, its rule on; `inUse`: a contributor that is
 * available, a single service's provider that answers. `copies`: the controls on other tabs that switch or shape it (an
 * optional rule's settings, what it says it is set by), each drawn again here as a working copy. `settings`: its own, while in use
 */
export interface ServiceMember {
    id: string;
    label: string;
    available: boolean;
    inUse: boolean;
    copies: string[];
    settings?: ServiceSettingRow[];
}
export interface ServiceBlock {
    /** `label`: its heading (its description when it has no shorter name) */
    id: string;
    kind: string;
    label: string;
    description: string;
    /** The step of a use it is asked at ("other": none); `firstOfStep`: its block opens that step's group */
    step: string;
    firstOfStep: boolean;
    /** A single service the table chooses for: the form's own choice */
    choice?: {
        name: string;
        chosen: string;
        options: ServiceOption[];
    };
    /** The controls on other tabs that choose for it or shape it, each drawn again here as a working copy */
    copies: string[];
    /** Chosen by a setting this tab has no copy of */
    ownSetting: boolean;
    /** The service's own settings (they apply whichever provider answers) */
    settings?: ServiceSettingRow[];
    members: ServiceMember[];
}
/** A module's rule in the Rules tab: its declared settings, each a control named midiRule.<rule>.<setting> */
export interface DeclaredRuleRow {
    id: string;
    label: string;
    index: number;
    settings: {
        name: string;
        key: string;
        type: string;
        label: string;
        hint?: string;
        choices?: Record<string, unknown>;
        value: unknown;
        field?: unknown;
    }[];
}
type Stored = Record<string, ServiceChoice | undefined>;
/** The single services the table chooses a provider for */
export declare function serviceChoiceRows(stored?: Stored): ServiceChoiceRow[];
/** The rules another module declared: those whose setting is not one of midi's own (`own`) */
export declare function declaredRuleRows(rules: readonly ListedRule[], own: (setting: string) => boolean): DeclaredRuleRow[];
/** A step's place in a use; a service with none comes last */
export declare const stepOrder: (step: string | undefined) => number;
/**
 * Every service with its providers or contributors, each in use or not, in the order of a use. What a setting on
 * another tab governs has a working copy of that setting's control: a service or provider says which (`setBy`), and a
 * contributor that is an optional rule (src/rules/registry.ts) has its rule's settings (midi's own: optionalRules.<key>;
 * a module's: the Rules tab's rows for it).
 * @param rules the optional rules as the registry lists them
 * @param own whether a rule's setting is one of midi's own
 * @param stored the table's stored provider choices
 */
export declare function serviceBlocks(rules: readonly ListedRule[], own: (setting: string) => boolean, stored?: Stored): ServiceBlock[];
/**
 * The tab's provider choices as stored: a provider per chosen service (blank: none stored). Services the form does
 * not show keep what was stored.
 * @param chosen service id to provider id, from the form
 */
export declare function storedServiceChoices<T extends ServiceChoice>(chosen: Record<string, string | undefined>, before?: Record<string, T | undefined>): Record<string, T>;
export {};
