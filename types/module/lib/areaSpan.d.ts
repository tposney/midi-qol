import { type Segment } from "./barrierGeometry.js";
export interface ConeFacts {
    type?: string;
    x?: number;
    y?: number;
    radius?: number;
    angle?: number;
    rotation?: number;
    curvature?: string;
}
/** A cone's two straight sides, each from its point outwards (a flat-ended cone's sides are longer than its length) */
export declare function coneSides({ x, y, radius, angle, rotation, curvature }: ConeFacts): [Segment, Segment];
/** Whether a cone spans a space: both its sides pass through the space, so the space fills the cone's width there */
export declare function coneSpansRect(cone: ConeFacts, rect: {
    x: number;
    y: number;
    width: number;
    height: number;
}): boolean;
