import type { Activity } from "../../../globals.js";
/**
 * The longest reach of the creature's melee attacks (equipped weapons, natural weapons, a feature's attack); 5 ft at least
 * @param actor the creature; 5 without one
 */
export declare function meleeReach(actor: Actor.Implementation | null | undefined): number;
export declare function meleeAttacks(item: Item.Implementation): Activity[];
