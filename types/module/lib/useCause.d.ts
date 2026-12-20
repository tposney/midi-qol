import type { Workflow } from "../Workflow.js";
export type UseCause = "direct" | "reaction" | "triggered" | "chain" | "overTime" | "area";
export declare function useCause(workflow: Workflow): UseCause;
/** Whether the use is the casting of a spell */
export declare function isCasting(workflow: Workflow): boolean;
/**
 * Whether its user chose a spell's slotless activity: an action the spell gives once cast (Detect Magic's Sense Magic,
 * Call Lightning's strike), not a casting. A slotless activity another use launched (an area's save, Ice Knife's
 * explosion) is part of a cast and is not this.
 */
export declare function isSpellFollowUp(workflow: Workflow): boolean;
export interface QuietProfile {
    /** The use's onUse passes (`use.<pass>`) whose macros are not called */
    blocked: readonly string[];
    /** Whether the macros of the steps' passes (pre<Step> / post<Step>) are called */
    stepMacros: boolean;
    /** Whether the actor's onUse macros are among those called (false: the used item's only) */
    actorMacros: boolean;
    /** Whether the rules of the user's other items and effects answer the use's events (false: the used item's own only) */
    otherRules: boolean;
}
export declare const QUIET_PROFILES: Readonly<Record<string, QuietProfile>>;
/** A profile's name in QUIET_PROFILES ("others", "all"), or "" for a use that isn't quiet */
export type UseQuiet = string;
type Quietable = Pick<Workflow, "workflowOptions">;
/** The use's quiet profile name: "" when it isn't quiet */
export declare function useQuiet(workflow: Quietable): UseQuiet;
export declare function quietProfile(workflow: Quietable): QuietProfile;
/** Whether a pass's onUse macros are called for this use; `step`: a step's pass (pre<Step> / post<Step>) */
export declare function runsMacros(workflow: Quietable, pass: string, step?: boolean): boolean;
/** The target passes whose macros are not called, by the use option that says so */
export declare const TARGET_BLOCKED: Readonly<Record<string, readonly string[] | "all">>;
/** Whether the targets' onUse macros for a pass are called for this use (their points run either way) */
export declare function runsTargetMacros(workflow: Quietable, pass: string): boolean;
/** Whether a rule's holder belongs to the used item: the item, its activities or its own effects (uuids under the item's). An effect it applied: give its item's uuid (lib/entries/rules.ts itemOfEffect) */
export declare function belongsToItem(itemUuid: string | null | undefined, holderUuid: string | null | undefined): boolean;
/** A use in plain terms, the same on every client: who, what with, its ids, whether it is quiet. What a target's handler and a use fact are both given */
export interface UseInPlainTerms {
    /** The use's id: its card's uuid once the card exists */
    id?: string;
    /** Its key and every id it has had: what `about: { use }` is matched against */
    ids?: string[];
    actorUuid?: string;
    tokenUuid?: string;
    itemUuid?: string;
    activityUuid?: string;
    /** A quiet use: its profile ("others", "all"); absent when it isn't */
    quiet?: string;
}
export declare function describeUse(workflow: Workflow): UseInPlainTerms;
/** The roles of a use, read from wherever a subject keeps it in plain terms (a fact's payload, a target point's `use`) */
export declare function useRoles<S>(of: (subject: S) => UseInPlainTerms | undefined): {
    actor: (subject: S) => string | undefined;
    token: (subject: S) => string | undefined;
    item: (subject: S) => string | undefined;
    activity: (subject: S) => string | undefined;
    use: (subject: S) => string | string[] | undefined;
};
export {};
