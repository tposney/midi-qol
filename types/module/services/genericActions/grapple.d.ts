/** The tokens the creature is grappling (midi's grapples) */
export declare function grappledBy(token: TokenDocument.Implementation): TokenDocument.Implementation[];
/** 8 + Strength modifier + proficiency bonus */
export declare function grappleDC(actor: Actor.Implementation): number;
/**
 * Ends the creature's grapple on it (its Grappled; the grappler's Grappling goes with it). Through the actor's effect
 * queue: a grappler's move drags the creature, and both moves may end it at once
 */
export declare function endGrapple(actor: Actor.Implementation): Promise<void>;
/** Extra feet per foot of dragging: flags.midi-qol.movement.dragCost, default 1, never below 0 (override 0: Fast Wrestler) */
export declare function dragCostOf(actor: Actor.Implementation | null | undefined): number;
/** The creatures whose drag costs the grappler extra: those it grapples, unless Tiny or two sizes smaller */
export declare function costlyDrags(token: TokenDocument.Implementation): TokenDocument.Implementation[];
/** Extra feet per foot of the token's own move for the creatures it drags (0 when none costs extra) */
export declare function dragCostFor(token: TokenDocument.Implementation): number;
export declare function registerGrappleGenericActions(): void;
