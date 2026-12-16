import type { Entry } from "./types.js";
import type { ConfigField } from "./config.js";
export * from "./sources.js";
export interface RoleMatch {
    type?: string;
    name?: string;
    status?: string;
    identifier?: string;
    id?: string;
}
export interface Rule {
    identifier: string;
    rules?: "2014" | "2024";
    type?: string;
    /** Only an item with all of these activities (ids): one creature's version of the item, whatever its actor is called */
    hasActivities?: string[];
    /**
     * Only these items: an item's id, or `<actor id>.<item id>` for one creature's (an item copied between creatures keeps
     * its id); an Adventure import keeps both
     */
    itemIds?: string[];
    /** Only an item with all of these activities (ids): the ones an overlay's changes set fields of. Not a narrowing */
    needsActivities?: string[];
    entries?: Entry[];
    activities?: {
        match: RoleMatch;
        entries: Entry[];
    }[];
    /** An effect's role: its entries, and midi flags the effect is read as having (`inside`: carried.ts) */
    effects?: {
        match: RoleMatch;
        entries: Entry[];
        flags?: Record<string, unknown>;
    }[];
    /** The automation's settings (lib/entries/config.ts), when the item has none of its own */
    config?: ConfigField[];
}
interface Registered {
    source: string;
    rule: Rule;
    /** Whether it applies to an item at all (an overlay's: overlays on for the item) */
    appliesTo?: (item: ItemLike) => boolean;
}
/** The sources with a rule registered */
export declare function ruleSources(): string[];
/** Called when the aliases change (overlays.ts: what overlays added to the world's items is looked at again) */
export declare function onAliasesChanged(listener: () => void): void;
/**
 * Registers a source's aliases, in place of those it registered before
 * @param source who provides them: a module's id, or "world"
 * @param table other identifier -> the identifier its rules are filed under
 * @returns a function that takes them away
 */
export declare function registerAliases(source: string, table: Record<string, string>): () => void;
/** The identifier an identifier is an alias of, if any */
export declare function aliasOf(identifier: string | undefined): string | undefined;
/** The identifiers an item's rules and overlays are looked up under: its own, then the one it is an alias of */
export declare function ruleIdentifiers(item: ItemLike | undefined | null): string[];
export declare function registerRule(source: string, rule: Rule, { appliesTo }?: {
    appliesTo?: (item: ItemLike) => boolean;
}): () => void;
export declare function hasRules(): boolean;
type ItemLike = Item.Implementation;
export interface RuleScope {
    rules?: string;
    type?: string;
    hasActivities?: string[];
    itemIds?: string[];
    needsActivities?: string[];
}
/** The activities a rule (an overlay) needs that the item lacks: an item of its identifier built another way (an older copy) */
export declare function missingActivities(scope: RuleScope | undefined, item: ItemLike): string[];
/** Whether a rule's (an overlay's) scope fits the item, and the item has the activities it needs */
export declare function scopeFits(scope: RuleScope | undefined, item: ItemLike): boolean;
/** Whether a rule (an overlay) is for the item but the item lacks an activity it needs */
export declare function scopeMisfits(scope: RuleScope | undefined, item: ItemLike): boolean;
/** A scope for some items only (by their activities or ids): it stands over its source's general one */
export declare const isNarrowed: (scope: RuleScope | undefined) => boolean;
/** A leftover identifier (a copy's `feature`, `new-item`) is matched only by a rule or overlay narrowed to the item */
export declare const identifierMatchable: (identifier: string, scope: RuleScope | undefined) => boolean;
/** Of a priority-ordered list, the one that stands: the last, or its source's last one narrowed to the item's activities */
export declare function standing<T extends {
    source: string;
}>(list: readonly T[], narrowed: (entry: T) => boolean): T | undefined;
/** What automates the item instead of a registered rule, if anything (its own entries, a macro, CAT, CPR) */
export declare function automatedBy(item: ItemLike): string | undefined;
/** The rule for an item (the last registered that matches), unless something else automates it */
export declare function ruleFor(item: ItemLike | undefined | null): Registered | undefined;
/** A registered rule the item's other automation keeps from applying: the rule's source, and what automates the item */
export declare function unusedRuleFor(item: ItemLike | undefined | null): {
    source: string;
    by: string;
} | undefined;
/** Whether a document (an activity or effect) fills a role */
export declare function matchesRole(document: {
    type?: string;
    name?: string;
    statuses?: Set<string>;
    identifier?: string;
    id?: string | null;
}, match: RoleMatch): boolean;
/** The item an effect belongs to: its parent (a transfer effect), else the item its origin names (an applied one) */
export declare function itemOfEffect(effect: ActiveEffect.Implementation): ItemLike | undefined;
/** The creature type of the creature whose item made the effect (a Vampire's charm: undead) */
export declare function effectCreatorType(effect: ActiveEffect.Implementation): string | undefined;
/** A midi flag of an effect: its own, else what its item's rule says of its role (an overlay's effect of that name) */
export declare function effectFlag(effect: ActiveEffect.Implementation, key: string): unknown;
/**
 * For MidiQOL.rules.for(item): the rule automating it and its source, or what automates it instead
 * @param item the item asked about
 */
export declare function describeRuleFor(item: ItemLike): {
    source: string;
    identifier: string;
    alias?: string;
} | {
    automatedBy: string;
} | undefined;
export interface OverlayFlag {
    identifier: string;
    rules?: "2014" | "2024";
    type?: string;
    hasActivities?: string[];
    itemIds?: string[];
    version?: string;
    /** The base it was saved against (save as overlay): a base changed since is reported */
    base?: {
        uuid: string;
        modifiedTime?: number;
    };
    /**
     * Fields of the item, or of an activity the base has, that the overlay changes: applied to the item as the changes
     * of the overlay's marker enchantment (dnd5e's own: `system.<path>`, `system.activities.<id>.<path>`, `name`)
     */
    changes?: OverlayChange[];
    /** What of the base item the overlay takes away: its activities (by type and name), effects and enchantments (by name) */
    removes?: OverlayRemoval[];
}
export interface OverlayChange {
    key: string;
    value: string;
    type?: string;
    /** An activity's field: the item need not have that activity (the overlay names several versions' activities) */
    optional?: boolean;
}
/**
 * The activities (ids) an item must have for the overlay to apply to it: those its changes set fields of, but for
 * a change marked optional and the activities the overlay brings itself
 */
export declare function overlayNeeds(overlay: ItemLike): string[];
/** An overlay's scope: its flag's, with the activities its changes need */
export declare function overlayScope(overlay: ItemLike): RuleScope | undefined;
export interface OverlayRemoval {
    kind: "activity" | "effect";
    name: string; /** An activity's type */
    type?: string; /** The effect is an enchantment (for its wording) */
    enchantment?: boolean;
    /** The base part's id: matched by it when given (two parts of one type and name, an unnamed pair of saves, are told apart) */
    id?: string;
}
/** An overlay item as a rule: its entries, its activities' (by type and name), its effects' (by id: the base effect's for one that adds to it) */
export declare function ruleFromOverlay(item: ItemLike): Rule | undefined;
/**
 * For the TroubleShooter: what automates each of the actor's items (a rule's source, or another automation)
 * @param actor the actor whose items are reported
 */
export declare function rulesReport(actor: Actor.Implementation): {
    item: string;
    identifier?: string;
    rule?: string;
    automatedBy?: string;
}[];
export declare const rulesApi: {
    report: typeof rulesReport;
    register: typeof registerRule;
    for: typeof describeRuleFor;
    /** Other identifiers of the same items: `register(source, { <other identifier>: <identifier> })`, `of(identifier)`, `registered()` by source */
    aliases: {
        register: typeof registerAliases;
        of: typeof aliasOf;
        registered: () => {
            [k: string]: {
                [x: string]: string;
            };
        };
    };
    sources: () => {
        source: string;
        identifier: string;
        rules: "2014" | "2024" | undefined;
        type: string | undefined;
    }[];
};
