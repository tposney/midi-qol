/**
 * Heavily obscured areas (Fog Cloud, Stinking Cloud, Sleet Storm, Web): a region flagged `flags.midi-qol.obscures`
 * ({ seeThrough: detection mode ids }) blocks every other detection mode's line of sight into, out of and through it.
 * The test is core's own (`DetectionMode#testVisibility`), so tokens on the canvas and midi's visibility rules (canSee,
 * seesPoint, unseen attacker and target) agree. The ground inside stays visible: only what is in the area is hidden.
 * An activity's `regionObscures` sets the flag on the area it places (activities/regions.ts). Tested in 2D, on the
 * region's level only as core's region shape is.
 */
export declare const OBSCURES_FLAG = "obscures";
/** Whether a line of sight from `from` to `to` with this detection mode enters an obscuring area it can't see through */
export declare function obscuredSight(from: Canvas.Point, to: Canvas.Point, modeId: string): boolean;
export declare function initObscuringAreas(): void;
