export interface Point {
    x: number;
    y: number;
}
/**
 * The last straight run of `path` (in order; the last point is where the mover is now) toward `target`: its start and
 * end, or undefined (no movement, or the last run doesn't point toward the target). `slack`: how far a point may stray
 * from the line (a grid path's steps); `cone`: the most the run's direction may differ from the target's (radians).
 */
export declare function straightRunToward(path: Point[], target: Point, { slack, cone }: {
    slack: number;
    cone?: number;
}): {
    start: Point;
    end: Point;
} | undefined;
/** Feet (scene units) the mover last moved in a straight line toward the target, ending where it is now; 0 when none */
export declare function chargeToward(mover: TokenDocument.Implementation | null | undefined, target: TokenDocument.Implementation | null | undefined): number;
