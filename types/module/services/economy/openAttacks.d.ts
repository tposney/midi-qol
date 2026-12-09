import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import { type BudgetKindId } from "./ledger.js";
export interface OpenAttack {
    /** What opened it: the Attack action (Extra Attack), a granted set (Flurry of Blows, the Light property), a Multiattack */
    source: "attackAction" | "granted" | "multiattack";
    /** The window it is on */
    kind: BudgetKindId;
    /** Attacks left; null when the source doesn't count them (a Multiattack plan without a count) */
    count: number | null;
    /** Which attacks it allows: weapon, unarmed, light, an item identifier (attackAction and granted) */
    filter?: string;
    /** Activity uuids it allows next (multiattack) */
    activities?: string[];
    /** A further kind each attack spends (the Light property's bonus action) */
    spends?: BudgetKindId;
}
/**
 * The creature's open attacks, in the order they pay: a Multiattack's plan, granted attacks, then the Attack action's
 * @param actor the creature
 */
export declare function openAttacks(actor: Actor.Implementation): OpenAttack[];
/** Whether an open attack allows this activity (and what it spends is still there) */
export declare function allows(open: OpenAttack, activity: Activity, actor: Actor.Implementation, workflow?: Workflow): boolean;
/**
 * The open attack that pays for this attack, if any (MidiQOL.economy.attackCoveredBy)
 * @param actor the attacker
 * @param activity the attack
 * @param workflow its use, when there is one
 */
export declare function attackCoveredBy(actor: Actor.Implementation, activity: Activity, workflow?: Workflow): OpenAttack | undefined;
