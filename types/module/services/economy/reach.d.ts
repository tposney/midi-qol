import type { Activity } from "../../../globals.js";
/** The longest reach of the creature's melee attacks (equipped weapons, natural weapons, a feature's attack); 5 ft at least */
export declare function meleeReach(actor: Actor.Implementation | null | undefined): number;
export declare function meleeAttacks(item: Item.Implementation): Activity[];
