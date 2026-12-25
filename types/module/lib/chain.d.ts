import type { Activity } from "../../globals.js";
/** What a chain carries from one use to the next (workflowOptions.chain) */
export interface ChainState {
    /** Tokens the chain has taken (every use's targets) */
    taken: string[];
    /** Triggered uses so far */
    leaps: number;
    /** The most triggered uses (evaluated by the chain's first use) */
    limit: number;
}
export type NearDisposition = "any" | "enemy" | "ally";
/** What a trigger does (Trigger Activity's fields; an entry's `{ type: "use", activity }` action) */
export interface TriggerSpec {
    /** The activity: "this" (the use's own), an id or identifier on the triggering activity's item, else a UUID */
    activity: string;
    /** self, targets, hitTargets, missedTargets, failedSaves, saveTargets, near, retarget */
    to?: string;
    /** self, firstTarget, firstHitTarget, firstMissedTarget, firstSaveTarget, firstFailedSaveTarget */
    rollAs?: string;
    /** A condition (the first target as target) */
    condition?: string;
    consume?: boolean;
    configure?: boolean;
    /** The most triggered uses along a chain (a formula); absent: once */
    chain?: string;
    /** `max`: how many (a formula; "all": every one, none picked); `of: "target"`: around the use's first target, hit or
     * missed (default: its first hit, else its first target); `withTarget`: that creature is one of them (Ice Knife's burst) */
    near?: {
        within?: number;
        max?: string;
        disposition?: NearDisposition;
        of?: "self" | "target";
        withTarget?: boolean;
    };
    /** Explicit targets (an entry's `to: "target"`: its event's target) */
    targetUuids?: string[];
    /** Near: around this token instead of the use's first hit or target */
    anchor?: string;
    /** A summon activity's creatures created at these places, not placed by the user */
    placements?: {
        x: number;
        y: number;
        elevation?: number;
    }[];
    /** The attack and damage rolls' ability ("spellcasting": the triggering spell's): True Strike's weapon attack */
    ability?: string;
    /**
     * A rule's `use` action: the rule's data, which `condition`, `chain` and `near.max` read; given a target (the
     * condition's: the first one the activity goes to) when the rule's event has none. Absent: Trigger Activity's own
     * settings, read with the use's data
     */
    data?: (target?: TokenDocument.Implementation) => Record<string, unknown>;
}
/** The activity a trigger names: "this" (the triggering activity), on its item by id, then identifier, else by UUID */
export declare function resolveTriggerActivity(from: Activity | undefined, ref: string): Promise<Activity | undefined>;
export interface NearQuery {
    anchor: TokenDocument.Implementation;
    /** Feet from the anchor */
    within: number;
    /** Disposition relative to `source` */
    disposition?: NearDisposition;
    source?: TokenDocument.Implementation | null;
    /** Token UUIDs never offered (the anchor, the source and what the chain took are always left out) */
    exclude?: Iterable<string>;
    /** Only these (the triggered activity's target condition) */
    filter?: (token: TokenDocument.Implementation) => boolean;
}
/** A chain's limit or a near count: a formula over the data given (a rule's; Trigger Activity's: the activity's roll data); 0 when it can't be read */
export declare function evaluateChainLimit(formula: string | undefined, data: Record<string, unknown>): number;
/** The tokens within `within` of the anchor that may be chosen, nearest first */
export declare function nearCandidates(query: NearQuery): TokenDocument.Implementation[];
/**
 * Up to `max` of the candidates: asked when the actor has a player owner (the nearest ticked), else the nearest.
 * Undefined when the dialog was closed (none taken).
 */
export declare function pickNearTargets(candidates: TokenDocument.Implementation[], max: number, { actor, label }: {
    actor?: Actor.Implementation | null;
    label: string;
}): Promise<TokenDocument.Implementation[] | undefined>;
