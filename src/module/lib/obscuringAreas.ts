import { MODULE_ID } from "../../midi-qol.js";
import { testAsObserver } from "./hiding.js";

/**
 * Heavily obscured areas (Fog Cloud, Stinking Cloud, Sleet Storm, Web): a region flagged `flags.midi-qol.obscures`
 * ({ seeThrough: detection mode ids }) blocks every other detection mode's line of sight into, out of and through it.
 * The test is core's own (`DetectionMode#testVisibility`), so tokens on the canvas and midi's visibility rules (canSee,
 * seesPoint, unseen attacker and target) agree. The ground inside stays visible: only what is in the area is hidden.
 * An activity's `regionObscures` sets the flag on the area it places (activities/regions.ts). Tested in 2D, on the
 * region's level only as core's region shape is.
 */

export const OBSCURES_FLAG = "obscures";

interface Area { tree: { testPoint(p: Canvas.Point): boolean, polygons: readonly PIXI.Polygon[] }, bounds: PIXI.Rectangle, seeThrough: Set<string> }

let cached: { scene: Scene.Implementation, areas: Area[] } | undefined;

/** The scene's obscuring areas, rebuilt after any region change */
function areas(): Area[] {
  const scene = canvas?.scene;
  if (!scene) return [];
  if (cached?.scene === scene) return cached.areas;
  const found: Area[] = [];
  for (const region of scene.regions) {
    const flag = region.getFlag(MODULE_ID, OBSCURES_FLAG as never) as { seeThrough?: string[] } | undefined;
    if (!flag) continue;
    const tree = (region as unknown as { polygonTree: Area["tree"] & { bounds: PIXI.Rectangle } }).polygonTree;
    found.push({ tree, bounds: tree.bounds, seeThrough: new Set(flag.seeThrough ?? []) });
  }
  cached = { scene, areas: found };
  return found;
}

/** Whether a line of sight from `from` to `to` with this detection mode enters an obscuring area it can't see through */
export function obscuredSight(from: Canvas.Point, to: Canvas.Point, modeId: string): boolean {
  for (const area of areas()) {
    if (area.seeThrough.has(modeId)) continue;
    if (!(area.bounds as PIXI.Rectangle & { lineSegmentIntersects(a: Canvas.Point, b: Canvas.Point, o: object): boolean })
      .lineSegmentIntersects(from, to, { inside: true })) continue;
    if (area.tree.testPoint(from) || area.tree.testPoint(to)) return true;
    for (const polygon of area.tree.polygons) {
      const points = polygon.points;
      for (let i = 0; i < points.length; i += 2) {
        const j = (i + 2) % points.length;
        if (foundry.utils.lineSegmentIntersects(from, to, { x: points[i], y: points[i + 1] }, { x: points[j], y: points[j + 1] })) return true;
      }
    }
  }
  return false;
}

export function initObscuringAreas() {
  // midi's one wrapper of it: a test point behind an obscuring area is not one this mode can see, and the test runs as
  // the vision source's token for the per-observer hidden status (lib/hiding.ts); core's test is otherwise unchanged
  globalThis.libWrapper.register(MODULE_ID, "foundry.canvas.perception.DetectionMode.prototype.testVisibility",
    function (this: { id: string }, wrapped: Function, visionSource: { data?: { x: number, y: number }, object?: unknown }, mode: unknown, config: { tests: { point: Canvas.Point }[] }) {
      const origin = visionSource?.data;
      const seen = origin && config?.tests && areas().length ? { ...config, tests: config.tests.filter(test => !obscuredSight(origin, test.point, this.id)) } : config;
      return testAsObserver(visionSource, () => wrapped(visionSource, mode, seen));
    }, "WRAPPER");
  const changed = (region: RegionDocument.Implementation) => {
    if (region.parent !== cached?.scene) return;
    cached = undefined;
    canvas?.perception?.update({ refreshVision: true });
  };
  Hooks.on("createRegion", changed);
  Hooks.on("updateRegion", changed);
  Hooks.on("deleteRegion", changed);
  Hooks.on("canvasInit", () => { cached = undefined; });
}
