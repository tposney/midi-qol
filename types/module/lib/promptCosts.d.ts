import type { Activity } from "../../globals.js";
import type { BonusCost } from "../services/rollBonuses/rules.js";
/** The pools a row draws on, by key (`<owner>|<kind>.<name>`): how much it takes and how much is left */
export type PromptPools = Record<string, {
    amount: number;
    left: number;
}>;
export interface PromptCost {
    badges: string[];
    reaction: boolean;
    pools: PromptPools;
}
/** A row's pools as its data attribute; none: no attribute */
export declare const poolsAttr: (pools: PromptPools | undefined) => string | undefined;
type Owner = Actor.Implementation | null | undefined;
/** How many of an action kind the creature has left (its economy budget); 1 when there is no creature to ask */
export declare function actionsLeft(owner: Owner, kind: string): number;
/** The pool of an action kind for a creature: one of it taken */
export declare const actionPool: (owner: Owner, kind: string, amount?: number) => PromptPools;
/** A row a prompt shows for another part (a failed save's reactions in its bonus prompt) */
export interface PromptRow {
    id: string;
    label: string;
    img?: string;
    tooltip?: string;
    badges: string[]; /** Its pools (poolsAttr) */
    pools?: string;
    checked?: boolean;
    standingKey?: string;
    standingLabel?: string;
    choice?: string;
    choices?: {
        value: string;
        label: string;
    }[];
}
/** Rows shown in a bonus prompt for another part: what was ticked comes back in `chosen` (undefined: not answered) */
export interface PromptResponses {
    rows: PromptRow[];
    chosen?: string[];
    shown?: boolean;
}
/**
 * A bonus's declared cost (rollBonuses) as badges and pools
 * @param cost its cost: each resource's amount and what is available
 * @param owner whose resources pay for it
 */
export declare function bonusCostBadges(cost: BonusCost | undefined, owner?: Owner): PromptCost;
/**
 * A reaction activity's cost: its activation, its uses or its item's, a spell's slot level
 * @param usedAs the activation it is taken with, when not its own: a reaction prompt's rows are reactions (an
 *   opportunity attack's Action attack, a readied action), so they draw on the reaction, not the Action
 */
export declare function activityCostBadges(activity: Activity, { usedAs }?: {
    usedAs?: string;
}): PromptCost;
/**
 * An offer's declared cost
 * @param cost the actions it takes
 * @param owner whose actions
 */
export declare function offerCostBadges(cost: {
    actions?: Partial<Record<string, number>>;
} | undefined, owner?: Owner): PromptCost;
/**
 * Rows drawing on one pool (`data-pools`) can be ticked together only while the pool covers them: ticking one that
 * doesn't fit unticks the earlier ones on that pool (one that can't be paid at all stays unticked). A row is drawn as
 * one of a choice (`midi-qol-pick-one`, a radio button's look, still clearable) when no two rows fit a pool it draws
 * on, and dimmed while another row has taken what it needs. For any prompt whose inputs carry `data-pools`.
 * @param element the prompt
 */
export declare function wirePools(element: HTMLElement): void;
/** @deprecated wirePools */
export declare const wirePickOne: typeof wirePools;
export {};
