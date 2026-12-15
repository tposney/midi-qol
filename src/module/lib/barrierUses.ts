import { MODULE_ID } from "../../midi-qol.js";
import type { Activity } from "../../globals.js";

/*
 * A barrier to uses: a region whose barrier behaviour has `uses` stops uses
 * crossing its boundary. A use is stopped between a creature (or an area's origin) on one side and a target on the
 * other: `usesDirection` "both", "into" (from outside to inside) or "out" (from inside to outside); with "both", also a
 * use whose line passes through the area (a thin wall between them). `uses`: "all", "harmful" (an attack, a save or
 * damage: Shield of the Cavalier's Protective Field lets healing through).
 *
 * What a stopped use does to that target: nothing. It is total cover whatever midi's cover settings
 * (utils hasCoverTotal: targeting refused, an attack misses, an aura's damage held back), and an area placed outside
 * leaves out those inside (area targeting).
 */

export type UsesDirection = "both" | "into" | "out";
export type ElevatedPoint = { x: number, y: number, elevation?: number };

interface UseBarrier { region: RegionDocument.Implementation, uses: string, direction: UsesDirection }

type BarrierSystem = { uses?: string, usesDirection?: string };
type Behavior = { type: string, active?: boolean, disabled?: boolean, system: BarrierSystem };

/** The scene's active barriers to uses */
function useBarriers(scene: Scene.Implementation | null | undefined): UseBarrier[] {
  if (!scene) return [];
  const found: UseBarrier[] = [];
  for (const region of scene.regions) {
    for (const behavior of region.behaviors as unknown as Iterable<Behavior>) {
      if (behavior.type !== `${MODULE_ID}.regionBarrier` || behavior.disabled || behavior.active === false) continue;
      const uses = behavior.system.uses ?? "none";
      if (uses === "none") continue;
      const direction = (["into", "out"].includes(behavior.system.usesDirection ?? "") ? behavior.system.usesDirection : "both") as UsesDirection;
      found.push({ region, uses, direction });
    }
  }
  return found;
}

/** Whether an activity is one a "harmful" barrier stops: an attack, a save or damage (not healing) */
export function isHarmfulActivity(activity: Activity | undefined | null): boolean {
  const type = (activity as { type?: string } | undefined)?.type;
  if (!type) return true;
  return ["attack", "save", "damage"].includes(type);
}

/** Whether the line from one point to another crosses the region's boundary (passes through it) */
export function crosses(region: RegionDocument.Implementation, from: ElevatedPoint, to: ElevatedPoint): boolean {
  const polygons = (region as unknown as { polygons?: { points: number[] }[] }).polygons ?? [];
  return polygons.some(({ points }) => points.some((_v, i) => i % 2 === 0 && foundry.utils.lineSegmentIntersects(from, to,
    { x: points[i], y: points[i + 1] }, { x: points[(i + 2) % points.length], y: points[(i + 3) % points.length] })));
}

/** A token's centre at its elevation */
export function pointOf(token: TokenDocument.Implementation): ElevatedPoint {
  const size = token.parent?.grid.size ?? canvas?.grid?.size ?? 100;
  return { x: token.x + (token.width * size) / 2, y: token.y + (token.height * size) / 2, elevation: token.elevation ?? 0 };
}

export function inside(region: RegionDocument.Implementation, point: ElevatedPoint): boolean {
  return (region as unknown as { testPoint(p: { x: number, y: number, elevation: number }): boolean })
    .testPoint({ x: point.x, y: point.y, elevation: point.elevation ?? 0 });
}

/**
 * The barrier that stops a use by `from` (a token, or a point: an area's origin) reaching `to`, if any. `activity`:
 * the use's, for a "harmful" barrier (unknown: treated as harmful).
 */
export function useBarrierBetween(from: TokenDocument.Implementation | ElevatedPoint | undefined, to: TokenDocument.Implementation | undefined, activity?: Activity | null): RegionDocument.Implementation | undefined {
  if (!from || !to || from === to) return undefined;
  const scene = to.parent;
  if (from instanceof TokenDocument && from.parent !== scene) return undefined;
  const origin = from instanceof TokenDocument ? pointOf(from) : from;
  const target = pointOf(to);
  for (const barrier of useBarriers(scene)) {
    if (barrier.uses === "harmful" && activity && !isHarmfulActivity(activity)) continue;
    const a = inside(barrier.region, origin), b = inside(barrier.region, target);
    if (a === b) {
      if (barrier.direction === "both" && !a && crosses(barrier.region, origin, target)) return barrier.region;
      continue;
    }
    if (barrier.direction === "both" || (barrier.direction === "into" ? b : a)) return barrier.region;
  }
  return undefined;
}

/** Whether a use's line from one point to another crosses the area: one end inside and the other out, or through it */
export function crossesArea(region: RegionDocument.Implementation, from: ElevatedPoint, to: ElevatedPoint): boolean {
  const a = inside(region, from), b = inside(region, to);
  return a !== b || (!a && crosses(region, from, to));
}
