export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface Spot {
    x: number;
    y: number;
}
/** The inner token centred in the outer one's space */
export declare function insideSpot(outer: Rect, inner: {
    width: number;
    height: number;
}): Spot;
/** Whether the inner token sits where insideSpot puts it (within a pixel) */
export declare function isInside(outer: Rect, inner: Rect): boolean;
export declare const overlaps: (a: Rect, b: Rect) => boolean;
/**
 * The spaces next to the outer token where the inner one fits touching it, a grid step apart, nearest to `prefer`
 * first (default: the outer token's centre, so the sides come before the corners).
 */
export declare function besideSpots(outer: Rect, inner: {
    width: number;
    height: number;
}, step: number, prefer?: Spot): Spot[];
/** The first spot the inner token can take: none of `taken` in it and `allowed` (walls) says yes */
export declare function freeSpot(spots: readonly Spot[], inner: {
    width: number;
    height: number;
}, taken: readonly Rect[], allowed?: (spot: Spot) => boolean): Spot | undefined;
/** The centres of the grid spaces a rect covers (a token's spaces: what "in an area" counts for it) */
export declare function spaceCentres(rect: Rect, step: number): Spot[];
/** Spots around `here` a grid step apart, ring by ring up to `rings` steps away, nearest first */
export declare function ringSpots(here: Spot, step: number, rings: number): Spot[];
