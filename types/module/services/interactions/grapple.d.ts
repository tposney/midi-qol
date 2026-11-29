/** The tokens the creature is grappling (midi's grapples) */
export declare function grappledBy(token: TokenDocument.Implementation): TokenDocument.Implementation[];
/** 8 + Strength modifier + proficiency bonus */
export declare function grappleDC(actor: Actor.Implementation): number;
/** Ends the creature's grapple on it (its Grappled; the grappler's Grappling goes with it) */
export declare function endGrapple(actor: Actor.Implementation): Promise<void>;
/**
 * The extra feet each foot of dragging costs the creature: flags.midi-qol.movement.dragCost, 1 by default (2024 rules), a number
 * features change with an ordinary effect change (override 0: no extra cost; the Grappler feat's Fast Wrestler, a
 * monk's feature). Never below 0.
 */
export declare function dragCostOf(actor: Actor.Implementation | null | undefined): number;
/** The creatures whose drag costs the grappler extra: those it grapples, unless Tiny or two sizes smaller */
export declare function costlyDrags(token: TokenDocument.Implementation): TokenDocument.Implementation[];
/** Extra feet per foot of the token's own move for the creatures it drags (0 when none costs extra) */
export declare function dragCostFor(token: TokenDocument.Implementation): number;
export declare function registerGrappleInteractions(): void;
