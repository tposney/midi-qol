import type { Activity } from "../../globals.js";
export type UsesDirection = "both" | "into" | "out";
export type ElevatedPoint = {
    x: number;
    y: number;
    elevation?: number;
};
/** Whether an activity is one a "harmful" barrier stops: an attack, a save or damage (not healing) */
export declare function isHarmfulActivity(activity: Activity | undefined | null): boolean;
/** Whether the line from one point to another crosses the region's boundary (passes through it) */
export declare function crosses(region: RegionDocument.Implementation, from: ElevatedPoint, to: ElevatedPoint): boolean;
/** A token's centre at its elevation */
export declare function pointOf(token: TokenDocument.Implementation): ElevatedPoint;
export declare function inside(region: RegionDocument.Implementation, point: ElevatedPoint): boolean;
/**
 * The barrier that stops a use by `from` (a token, or a point: an area's origin) reaching `to`, if any. `activity`:
 * the use's, for a "harmful" barrier (unknown: treated as harmful).
 */
export declare function useBarrierBetween(from: TokenDocument.Implementation | ElevatedPoint | undefined, to: TokenDocument.Implementation | undefined, activity?: Activity | null): RegionDocument.Implementation | undefined;
/** Whether a use's line from one point to another crosses the area: one end inside and the other out, or through it */
export declare function crossesArea(region: RegionDocument.Implementation, from: ElevatedPoint, to: ElevatedPoint): boolean;
