import { type DistanceOptions, type UnmeasurableReason } from "./service.js";
export declare function unmeasurable(t1: unknown, t2: unknown): Exclude<UnmeasurableReason, "blocked"> | undefined;
/** midi's measurement: the "midi-qol" provider of the distance service */
export declare function midiDistance(t1: any, t2: any, options?: DistanceOptions): number;
/** Height difference between two tokens by volume: 0 if their elevation ranges overlap, else the gap plus one grid unit */
export declare function computeTokenHeightDifference(token1: Token, token2: Token): number;
/**
 * Combines a horizontal distance with a height difference by the diagonal rule: the shorter is the diagonal part,
 * the remainder straight.
 */
export declare function combineDistanceWithHeight(distance: number, heightDifference: number): number;
/**
 * Shortest distance between two tokens of any size. -1 when walls block; UNMEASURABLE_DISTANCE (Infinity) when they
 * can't be measured (measureTokens says why).
 * @param t1 the token measured from (a Token, TokenDocument or uuid); its actor's `ignoreWalls` flag is read
 * @param t2 the token measured to
 * @param options `wallsBlock`: -1 when walls block; `includeCover`: include cover calculations; `includeElevation`: count the height difference (default: the setting)
 */
export declare function computeDistance(t1: any, t2: any, options?: {
    wallsBlock?: boolean;
    includeCover?: boolean;
    includeElevation?: boolean;
}): number;
export declare function computePerimeterDistance(t1: any, t2: any, options?: DistanceOptions): number;
export declare function midiMeasureDistances(segments: {
    ray: Ray;
}[], options?: any): number[];
