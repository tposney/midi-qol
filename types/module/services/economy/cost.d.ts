import type { Workflow } from "../../Workflow.js";
import type { Activity } from "../../../globals.js";
import { type BudgetKindId } from "./ledger.js";
/** What a use costs: midi's three kinds, and any registered kind a cost contributor charges */
export interface UseCost {
    action: number;
    bonus: number;
    reaction: number;
    [kind: string]: number;
}
export interface CostQuery {
    activity: Activity;
    actor: Actor.Implementation;
    workflow?: Workflow;
    /** The cost so far (midi's base, then earlier contributors) */
    cost: UseCost;
}
/** Returns the cost to use instead, or undefined to leave it */
export type CostContributor = (query: CostQuery) => UseCost | undefined;
export declare function registerCostContributor(id: string, contributor: CostContributor, options?: {
    priority?: number;
}): () => void;
/**
 * What `activity` costs `actor` (MidiQOL.economy.cost)
 * @param activity the activity used
 * @param workflow the use's workflow, when there is one: its actor is the one charged
 */
export declare function cost(activity: Activity, workflow?: Workflow): UseCost;
/** Features that set the Attack action's attacks, by identifier (the most of those the actor has) */
export declare const ATTACK_FEATURES: Record<string, number>;
/** The Attack action's attacks: flags.midi-qol.actions.attacksMax, else what the actor's features give (Extra Attack), else 1 */
export declare function attacksMax(actor: Actor.Implementation): number;
/** Whether the use is a weapon attack (the kind the Attack action's attacks count) */
export declare function isWeaponAttack(activity: Activity | undefined, workflow?: Workflow): boolean;
/** Whether an attack with `item` needs no new action: one of the Attack action's is left, or a granted attack allows it */
export declare function attackAvailable(actor: Actor.Implementation, item: Item.Implementation | undefined): boolean;
/** The weapon attacks made this turn (the turn window's `attacks` counter) */
export declare function attacksMade(actor: Actor.Implementation): number;
export interface AttackGrant {
    kind: BudgetKindId;
    count: number;
    filter: string;
    spends?: BudgetKindId;
}
export declare function grantAttacks(actor: Actor.Implementation, grant: AttackGrant): Promise<void>;
/**
 * The granted attacks open on the actor's windows
 * @param actor the actor whose windows are read
 */
export declare function grantedAttacks(actor: Actor.Implementation): (AttackGrant & {
    key: string;
})[];
/** Whether a grant's filter allows an attack with this item */
export declare function grantAllows(filter: string, item: Item.Implementation | undefined | null): boolean;
/** Charge the use's cost on the ledger; returns what was charged */
export declare function chargeUse(workflow: Workflow): Promise<UseCost>;
/** Spends one Attack action attack outside a use (Grapple, Shove): one left on the turn window, else the action */
export declare function spendAttack(actor: Actor.Implementation): Promise<void>;
/** Whether the actor has an attack left this turn (one left on the turn window, or its action) */
export declare function canAttack(actor: Actor.Implementation): boolean;
export declare const costContributorsApi: {
    register: typeof registerCostContributor;
    entries: () => string[];
};
