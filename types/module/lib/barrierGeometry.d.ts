export type Segment = [number, number, number, number];
export interface ShapeFacts {
    type: string;
    x?: number;
    y?: number;
    length?: number;
    rotation?: number;
    radius?: number;
}
export type BarrierTrace = "auto" | "axis" | "outline" | "middle";
/** A line shape's axis: from its origin, its length along its rotation (degrees) */
export declare function lineAxis({ x, y, length, rotation }: ShapeFacts): Segment;
/**
 * Whether a segment passes through a rectangle's inside (Liang-Barsky). `inset` shrinks the rectangle, so a segment
 * along its edge (a wall on the grid line between two spaces) is in neither.
 */
export declare function segmentCrossesRect([x0, y0, x1, y1]: Segment, rect: {
    x: number;
    y: number;
    width: number;
    height: number;
}, inset?: number): boolean;
export type BarrierSide = "none" | "left" | "right" | "inside" | "outside";
/**
 * The band beside a line that one of its sides affects, as a polygon's points: `depth` out from the axis on that side
 * (left and right as seen along the line), and the line's own half thickness on the other, so the wall itself is in it.
 */
export declare function sideBand({ x, y, length, rotation }: ShapeFacts, depth: number, side: "left" | "right", thickness?: number): number[];
/** A circle as `count` segments */
export declare function circleSegments({ x, y, radius }: ShapeFacts, count?: number): Segment[];
/**
 * A closed polygon's edges (`[x0, y0, x1, y1, ...]`). A polygon of more than `max` edges (a circle's approximation) is
 * thinned evenly to `max`: walls are documents, and a hundred short ones for one dome are too many.
 */
export declare function polygonSegments(flat: readonly number[], max?: number): Segment[];
/**
 * The segments for an area. `auto`: every shape a line → their axes; a ring among them → its circle; else the outline.
 * @param polygons the area's polygons, each `[x0, y0, x1, y1, ...]` (the region's own, after its holes, clipped by walls other than barriers')
 */
export declare function barrierSegments(shapes: readonly ShapeFacts[], polygons: readonly (readonly number[])[], trace?: BarrierTrace, max?: number): Segment[];
