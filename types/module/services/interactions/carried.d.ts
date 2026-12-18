import { type Spot } from "../../lib/carryGeometry.js";
export declare const INSIDE_FLAG = "inside";
type Effect = ActiveEffect.Implementation;
/** The tokens inside this one */
export declare function insideOf(token: TokenDocument.Implementation): TokenDocument.Implementation[];
/** The token this one is inside, if any */
export declare function insideWhom(token: TokenDocument.Implementation): TokenDocument.Implementation | undefined;
/**
 * Whether `token` fits in the room left inside `carrier`: the carrier's space less those inside it (a Gelatinous Cube's
 * "one Large creature or up to four Medium or Small creatures")
 */
export declare function fitsInside(token: TokenDocument.Implementation, carrier: TokenDocument.Implementation): boolean;
/** One is inside the other, or both inside the same creature (a swallowed creature's total cover is against those outside) */
export declare function sharesInside(a: TokenDocument.Implementation, b: TokenDocument.Implementation): boolean;
/** The token centred in the carrier's space, at its elevation */
export declare function placeInside(token: TokenDocument.Implementation, carrier: TokenDocument.Implementation): Promise<boolean>;
/**
 * A random unoccupied space within `feet` of the token that a medium creature reaches from it without crossing a wall
 * (a summon "in a random unoccupied space within 60 feet"): its top-left corner, or undefined when none is free
 */
export declare function randomFreeSpot(around: TokenDocument.Implementation, feet: number): Spot | undefined;
/** The token on the nearest free space next to the carrier (nearest to where it is, else the carrier's sides first) */
export declare function placeBeside(token: TokenDocument.Implementation, carrier: TokenDocument.Implementation): Promise<boolean>;
/** Whether a token is partly in an area: some of its spaces in it, some not (not fully contained) */
export declare function partlyInside(token: TokenDocument.Implementation, region: RegionDocument.Implementation): boolean;
/** The token on the nearest unoccupied space wholly outside the area (Protective Field: those not fully in it) */
export declare function placeOutside(token: TokenDocument.Implementation, region: RegionDocument.Implementation): Promise<boolean>;
/** The status a creature inside has: Engulfed (an engulf item's), else Swallowed */
export declare function insideStatus(effect: Effect): "swallowed" | "engulfed";
export declare function registerCarried(): void;
export {};
