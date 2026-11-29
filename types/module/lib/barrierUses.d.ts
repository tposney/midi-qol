import type { Activity } from "../../globals.js";
export type UsesDirection = "both" | "into" | "out";
export type ElevatedPoint = {
    x: number;
    y: number;
    elevation?: number;
};
/** Whether an activity is one a "harmful" barrier stops: an attack, a save or damage (not healing) */
export declare function isHarmfulActivity(activity: Activity | undefined | null): boolean;
/**
 * The barrier that stops a use by `from` (a token, or a point: an area's origin) reaching `to`, if any. `activity`:
 * the use's, for a "harmful" barrier (unknown: treated as harmful).
 */
export declare function useBarrierBetween(from: TokenDocument.Implementation | ElevatedPoint | undefined, to: TokenDocument.Implementation | undefined, activity?: Activity | null): RegionDocument.Implementation | undefined;
/** Whether a token is inside a barrier to uses (the creatures a Protective Field shelters) */
export declare function insideUseBarrier(token: TokenDocument.Implementation, region: RegionDocument.Implementation): boolean;
