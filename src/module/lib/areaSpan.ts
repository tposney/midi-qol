import { segmentCrossesRect, type Segment } from "./barrierGeometry.js";

/*
 * A cone and a creature's space, pure (no Foundry globals). A cone is as wide as its distance from its point, so a
 * creature right at the point can fill the cone's whole width with little of its own space inside: its centre misses,
 * and so does a test by share of its space.
 */

export interface ConeFacts { type?: string, x?: number, y?: number, radius?: number, angle?: number, rotation?: number, curvature?: string }

/** A cone's two straight sides, each from its point outwards (a flat-ended cone's sides are longer than its length) */
export function coneSides({ x = 0, y = 0, radius = 0, angle = 0, rotation = 0, curvature }: ConeFacts): [Segment, Segment] {
  const half = angle * Math.PI / 360;
  const length = curvature === "flat" && Math.cos(half) > 0 ? radius / Math.cos(half) : radius;
  const side = (direction: number): Segment => [x, y, x + Math.cos(direction) * length, y + Math.sin(direction) * length];
  const axis = rotation * Math.PI / 180;
  return [side(axis - half), side(axis + half)];
}

/** Whether a cone spans a space: both its sides pass through the space, so the space fills the cone's width there */
export function coneSpansRect(cone: ConeFacts, rect: { x: number, y: number, width: number, height: number }): boolean {
  if (!(cone.radius && cone.angle) || cone.angle >= 180) return false;
  return coneSides(cone).every(side => segmentCrossesRect(side, rect));
}
