import { MODULE_ID } from "../../midi-qol.js";
import { barrierSegments, sideBand, type BarrierSide, type BarrierTrace, type ShapeFacts } from "../lib/barrierGeometry.js";

const { StringField, BooleanField, NumberField } = foundry.data.fields;

/*
 * A barrier: the area stops creatures, sight, light or sound crossing it (Wall of Force, Wall of Stone, a dome).
 *
 * The region gets real Wall documents, made by the active GM while the behaviour is active: along a line's axis, on a
 * ring's circle, or around the area's outline (lib/barrierGeometry.ts). Each wall carries the region's uuid
 * (`flags.midi-qol.barrier`) and its levels. They are made again when the region's boundary changes and removed when
 * the behaviour goes (disabled, deleted, or its region deleted). Being documents, every client, the lighting and any
 * module that reads walls see the same barrier; a movement wall is total cover under midi's "walls block" rule.
 *
 * One side may affect those near it (Wall of Fire's hot side, `side`, `sideDepth`, `sideActivityUuid`): the GM keeps a
 * second region beside the walls, shown to everyone, whose rule uses the activity on a creature ending its turn there.
 * It is made, made again and removed with the walls.
 *
 * `uses` / `usesDirection`: uses stopped crossing its boundary, with or without walls (lib/barrierUses.ts).
 *
 * Not here: a barrier for some creatures only, or one that moves with its caster (a wall redrawn at every step is the
 * wrong tool).
 */

type Region = RegionDocument.Implementation & { polygons?: { points: number[] }[], levels?: Iterable<string> };
type Flags = Record<string, { barrier?: string } | undefined>;

const SENSES = ["none", "limited", "normal"] as const;
const sense = (value: string) => value === "normal" ? CONST.EDGE_SENSE_TYPES.NORMAL : value === "limited" ? CONST.EDGE_SENSE_TYPES.LIMITED : CONST.EDGE_SENSE_TYPES.NONE;
const DIRECTIONS: Record<string, number> = { both: CONST.EDGE_DIRECTIONS.BOTH, left: CONST.EDGE_DIRECTIONS.LEFT, right: CONST.EDGE_DIRECTIONS.RIGHT };

/** The walls a region's barrier made */
export function barrierWalls(region: Region): WallDocument.Implementation[] {
  const scene = region.parent;
  if (!scene || !region.uuid) return [];
  return scene.walls.filter(wall => (wall.flags as Flags)[MODULE_ID]?.barrier === region.uuid);
}

/** The area beside a region's barrier that one of its sides affects */
export function barrierSideRegions(region: Region): RegionDocument.Implementation[] {
  const scene = region.parent;
  if (!scene || !region.uuid) return [];
  return scene.regions.filter(other => (other.flags as Flags)[MODULE_ID]?.barrier === region.uuid);
}

/** What the outline reads of core's restricted regions (Foundry 14 RegionDocument; review on Foundry upgrades) */
interface Rect { clone(): Rect; enlarge(other: Rect): Rect; fit(other: Rect): Rect; ceil(): Rect }
interface RestrictedRegion {
  restriction?: { enabled: boolean, type: string, priority: number };
  _source: { levels?: string[] };
  shapes: { origin: { x: number, y: number }, bounds: Rect }[];
  _createClipperPolyTree(shapes: unknown[], constraints: (number[] | undefined)[]): unknown;
}
type WallEdge = { object?: { document?: { flags?: Flags } } };
type Sweep = { create(origin: { x: number, y: number }, config: Record<string, unknown>): { points: number[] } };

/** Core's sweep for a restriction type, blocked by every wall but a barrier's */
const unbarredSweeps = new Map<string, Sweep>();
function unbarredSweep(type: string): Sweep | undefined {
  const known = unbarredSweeps.get(type);
  if (known) return known;
  type Base = new (...args: never[]) => { _testEdgeInclusion(edge: WallEdge, edgeTypes: object): boolean };
  const Backend = (CONFIG.Canvas.polygonBackends as unknown as Record<string, Base | undefined>)[type];
  if (!Backend) return undefined;
  class Unbarred extends Backend {
    _testEdgeInclusion(edge: WallEdge, edgeTypes: object): boolean {
      return !edge.object?.document?.flags?.[MODULE_ID]?.barrier && super._testEdgeInclusion(edge, edgeTypes);
    }
  }
  const sweep = Unbarred as unknown as Sweep;
  unbarredSweeps.set(type, sweep);
  return sweep;
}

/**
 * The region's polygons as core clips a restricted region by walls, but by no barrier's walls. Clipped by its own, the
 * outline moves with the walls traced from it, so each redraw made different walls and set off core's boundary event
 * again, endlessly. Core's RegionDocument#_computeShapeConstraints without them (review on Foundry upgrades).
 */
function outlinePolygons(region: Region): number[][] {
  const own = () => (region.polygons ?? []).map(polygon => polygon.points);
  const doc = region as unknown as RestrictedRegion;
  const restriction = doc.restriction;
  const levels = doc._source.levels ?? [];
  const scene = region.parent as unknown as { levels?: { get(id: string): { isView?: boolean } | undefined }, dimensions: { rect: Rect } } | null;
  const level = levels.length === 1 ? scene?.levels?.get(levels[0]) : undefined;
  // Unrestricted, or not constrained by core either: no walls in its outline
  if (!restriction?.enabled || !scene || !level?.isView) return own();
  const { type, priority } = restriction;
  const sweep = unbarredSweep(type);
  if (!sweep) return own();
  const groups = new Map<string, { origin: { x: number, y: number }, box: Rect, indices: number[] }>();
  doc.shapes.forEach((shape, i) => {
    const origin = { x: Math.round(shape.origin.x), y: Math.round(shape.origin.y) };
    const key = `${origin.x},${origin.y}`;
    const group = groups.get(key);
    if (group) { group.box.enlarge(shape.bounds); group.indices.push(i); }
    else groups.set(key, { origin, box: shape.bounds.clone(), indices: [i] });
  });
  const effects = canvas?.effects as unknown as { testInsideDarkness(p: object, o: object): boolean, testInsideLight(p: object, o: object): boolean };
  const constraints: (number[] | undefined)[] = doc.shapes.map(() => undefined);
  for (const { origin, box, indices } of groups.values()) {
    const edgeTypes: Record<string, boolean> = { wall: true, outerBounds: true };
    const config: Record<string, unknown> = { type, level, priority, edgeTypes, boundingBox: box.fit(scene.dimensions.rect).ceil(), useThreshold: true };
    let suppressed = false;
    if (type === "light" || type === "sight") {
      suppressed = effects.testInsideDarkness(origin, { condition: (source: { priority: number }) => priority <= source.priority });
      edgeTypes.source = true;
    } else if (type === "darkness") {
      suppressed = effects.testInsideLight(origin, { condition: (source: { priority: number }) => priority < source.priority });
      edgeTypes.source = true;
    }
    if (suppressed) config.radius = 0;
    const points = sweep.create(origin, config).points;
    for (const i of indices) constraints[i] = points;
  }
  const PolygonTree = (foundry.data as unknown as { PolygonTree: { fromClipperPolyTree(tree: unknown): { polygons: { points: number[] }[] } } }).PolygonTree;
  return PolygonTree.fromClipperPolyTree(doc._createClipperPolyTree(doc.shapes, constraints)).polygons.map(polygon => polygon.points);
}

/** What each region's barrier last drew (its walls' and side's data), by region uuid */
const lastDrawn = new Map<string, string>();

/** One region's wall work at a time: a create and a redraw must not cross (walls made twice, or left behind) */
const queues = new Map<string, Promise<unknown>>();
function queued(region: Region, work: () => Promise<unknown>): Promise<unknown> {
  const key = region.uuid ?? "";
  const next = (queues.get(key) ?? Promise.resolve()).then(work).catch(err => console.warn(`midi-qol | barrier walls of ${region.name}`, err));
  queues.set(key, next);
  void next.finally(() => { if (queues.get(key) === next) queues.delete(key); });
  return next;
}

// @ts-expect-error fvtt-types RegionBehaviorType generic constraints
export class MidiRegionBarrierBehaviorType extends foundry.data.regionBehaviors.RegionBehaviorType {

  static LOCALIZATION_PREFIXES = [`BEHAVIOR.TYPES.${MODULE_ID}.regionBarrier`, "BEHAVIOR.TYPES.base"];

  static defineSchema() {
    const lp = `BEHAVIOR.TYPES.${MODULE_ID}.regionBarrier.FIELDS`;
    const choices = (key: string, values: readonly string[]) => Object.fromEntries(values.map(value => [value, `${lp}.${key}.choices.${value}`]));
    return {
      move: new BooleanField({ initial: true, label: `${lp}.move.label`, hint: `${lp}.move.hint` }),
      sight: new StringField({ required: true, blank: false, initial: "none", choices: choices("sense", SENSES), label: `${lp}.sight.label`, hint: `${lp}.sight.hint` }),
      sound: new StringField({ required: true, blank: false, initial: "none", choices: choices("sense", SENSES), label: `${lp}.sound.label` }),
      direction: new StringField({ required: true, blank: false, initial: "both", choices: choices("direction", Object.keys(DIRECTIONS)), label: `${lp}.direction.label`, hint: `${lp}.direction.hint` }),
      trace: new StringField({ required: true, blank: false, initial: "auto", choices: choices("trace", ["auto", "axis", "outline", "middle"]), label: `${lp}.trace.label`, hint: `${lp}.trace.hint` }),
      side: new StringField({ required: true, blank: false, initial: "none", choices: choices("side", ["none", "left", "right", "inside", "outside"]), label: `${lp}.side.label`, hint: `${lp}.side.hint` }),
      sideDepth: new NumberField({ initial: 0, min: 0, label: `${lp}.sideDepth.label` }),
      sideActivityUuid: new StringField({ initial: "", blank: true, label: `${lp}.sideActivityUuid.label` }),
      sourceItemUuid: new StringField({ initial: "", blank: true }),
      sourceActorUuid: new StringField({ initial: "", blank: true }),
      castLevel: new NumberField({ initial: 0, integer: true, min: 0 }),
      uses: new StringField({ required: true, blank: false, initial: "none", choices: choices("uses", ["none", "harmful", "all"]), label: `${lp}.uses.label`, hint: `${lp}.uses.hint` }),
      usesDirection: new StringField({ required: true, blank: false, initial: "both", choices: choices("usesDirection", ["both", "into", "out"]), label: `${lp}.usesDirection.label` }),
      objectAC: new NumberField({ initial: 0, min: 0 }),
      objectHP: new NumberField({ initial: 0, min: 0 })
    };
  }

  declare move: boolean;
  declare sight: string;
  declare sound: string;
  declare direction: string;
  declare trace: BarrierTrace;
  declare side: BarrierSide;
  declare sideDepth: number;
  declare sideActivityUuid: string;
  declare sourceItemUuid: string;
  declare sourceActorUuid: string;
  declare castLevel: number;
  declare uses: string;
  declare usesDirection: string;
  declare objectAC: number;
  declare objectHP: number;

  /** The wall data for the region as it is now */
  _wallData(): WallDocument.CreateData[] {
    const region = (this as unknown as { region: Region }).region;
    const shapes: ShapeFacts[] = region.shapes.map(shape => {
      const s = shape as unknown as ShapeFacts;
      return { type: s.type, x: s.x, y: s.y, length: s.length, rotation: s.rotation, radius: s.radius };
    });
    const polygons = outlinePolygons(region);
    const levels = Array.from(region.levels ?? []);
    // Midi QOL World's record of an object that can be attacked: each wall breaks alone at 0 hit points
    const object = this.objectAC > 0 && this.objectHP > 0 ? { ac: this.objectAC, hp: { value: this.objectHP, max: this.objectHP }, onZero: "destroy" } : undefined;
    // A barrier to uses only: no walls
    if (!this.move && this.sight === "none" && this.sound === "none") return [];
    return barrierSegments(shapes, polygons, this.trace).map(c => ({
      c,
      move: this.move ? CONST.WALL_MOVEMENT_TYPES.NORMAL : CONST.WALL_MOVEMENT_TYPES.NONE,
      // What stops sight stops light with it (a wall of stone casts a shadow)
      sight: sense(this.sight), light: sense(this.sight), sound: sense(this.sound),
      dir: DIRECTIONS[this.direction] ?? CONST.EDGE_DIRECTIONS.BOTH,
      ...(levels.length ? { levels } : {}),
      flags: { [MODULE_ID]: { barrier: region.uuid }, ...(object ? { "midi-qol-world": { interactable: { object } } } : {}) }
    })) as unknown as WallDocument.CreateData[];
  }

  /** The region beside the walls that the chosen side affects, as the barrier's region is now (none without a side) */
  _sideData(): RegionDocument.CreateData | undefined {
    if (this.side === "none" || !(this.sideDepth > 0) || !this.sideActivityUuid) return undefined;
    const region = (this as unknown as { region: Region }).region;
    const px = this.sideDepth * (region.parent?.dimensions?.distancePixels ?? 1);
    const side = this.side;
    const shapes = (region.shapes as unknown as (ShapeFacts & { width?: number })[]).flatMap((shape): object[] => {
      if (shape.type === "line" && (side === "left" || side === "right")) return [{ type: "polygon", points: sideBand(shape, px, side, shape.width ?? 0) }];
      if (shape.radius === undefined) return [];
      if (side === "inside") return [{ type: "circle", x: shape.x ?? 0, y: shape.y ?? 0, radius: shape.radius }];
      if (side === "outside") return [{ type: "ring", x: shape.x ?? 0, y: shape.y ?? 0, radius: shape.radius, innerWidth: 0, outerWidth: px }];
      return [];
    });
    if (!shapes.length) return undefined;
    const source = region._source as unknown as { color?: string, elevation?: object, levels?: string[] };
    return {
      name: `${region.name}: ${game.i18n?.localize(`BEHAVIOR.TYPES.${MODULE_ID}.regionBarrier.sideName`) ?? "side"}`,
      color: source.color, shapes, elevation: source.elevation, levels: source.levels ?? [],
      visibility: CONST.REGION_VISIBILITY.ALWAYS, highlightMode: "coverage",
      flags: { [MODULE_ID]: { barrier: region.uuid } },
      behaviors: [{
        type: `${MODULE_ID}.regionActivity`, name: region.name,
        system: { sourceItemUuid: this.sourceItemUuid, sourceActorUuid: this.sourceActorUuid, castLevel: this.castLevel,
          rules: [{ trigger: "turnEnd", action: "useActivity", targetUuid: this.sideActivityUuid }],
          dispositionFilter: 0, excludeSource: false, oncePerTurn: true, activationEntry: false }
      }]
    } as unknown as RegionDocument.CreateData;
  }

  /** The region's walls made again from its shapes (none left when the behaviour is no longer active) */
  _redraw(active: boolean, onlyIfChanged = false): Promise<unknown> {
    const region = (this as unknown as { region: Region }).region;
    return queued(region, async () => {
      const scene = region.parent;
      if (!scene) return;
      // Core's boundary event also follows its own writes (`_shapeConstraints`, recomputed whenever a wall changes, these
      // walls included): redrawing walls that come out the same would start it again, endlessly
      const drawn = active && scene.regions.has(region.id!) ? JSON.stringify([this._wallData(), this._sideData()]) : undefined;
      if (onlyIfChanged && drawn !== undefined && drawn === lastDrawn.get(region.uuid ?? "")) return;
      if (drawn === undefined) lastDrawn.delete(region.uuid ?? ""); else lastDrawn.set(region.uuid ?? "", drawn);
      const old = barrierWalls(region).map(wall => wall.id!);
      if (old.length) await scene.deleteEmbeddedDocuments("Wall", old);
      const oldSides = barrierSideRegions(region).map(side => side.id!);
      if (oldSides.length) await scene.deleteEmbeddedDocuments("Region", oldSides);
      // Gone meanwhile (the spell ended as it was being drawn): nothing to make
      if (!active || !scene.regions.has(region.id!)) return;
      const data = this._wallData();
      if (data.length) await scene.createEmbeddedDocuments("Wall", data);
      const side = this._sideData();
      if (side) await scene.createEmbeddedDocuments("Region", [side]);
    });
  }

  static async _onActivated(this: MidiRegionBarrierBehaviorType): Promise<void> {
    if (game.user?.isActiveGM) await this._redraw(true);
  }

  static async _onDeactivated(this: MidiRegionBarrierBehaviorType): Promise<void> {
    if (game.user?.isActiveGM) await this._redraw(false);
  }

  static async _onRegionBoundary(this: MidiRegionBarrierBehaviorType): Promise<void> {
    const behavior = (this as unknown as { behavior: { active?: boolean, disabled?: boolean } }).behavior;
    if (game.user?.isActiveGM && !behavior.disabled) await this._redraw(true, true);
  }

  static events = {
    [CONST.REGION_EVENTS.BEHAVIOR_ACTIVATED]: this._onActivated,
    [CONST.REGION_EVENTS.BEHAVIOR_DEACTIVATED]: this._onDeactivated,
    [CONST.REGION_EVENTS.REGION_BOUNDARY]: this._onRegionBoundary
  };

  /**
   * Walls must not outlive their region: a deleted region's go with it (its behaviours are deleted, not deactivated,
   * with it), and at ready any left by a removal no GM was there for are cleared.
   */
  static registerHooks() {
    Hooks.on("deleteRegion", (region: RegionDocument.Implementation) => {
      lastDrawn.delete(region.uuid ?? "");
      if (!game.user?.isActiveGM) return;
      // Queued behind the deactivation the delete also fires, which usually leaves nothing to do
      void queued(region, async () => {
        const ids = barrierWalls(region).map(wall => wall.id!);
        if (ids.length) await region.parent?.deleteEmbeddedDocuments("Wall", ids);
        const sides = barrierSideRegions(region).map(side => side.id!);
        if (sides.length) await region.parent?.deleteEmbeddedDocuments("Region", sides);
      });
    });
    Hooks.once("ready", () => {
      if (!game.user?.isActiveGM) return;
      for (const scene of game.scenes ?? []) {
        const orphans = scene.walls.filter(wall => {
          const uuid = (wall.flags as Flags)[MODULE_ID]?.barrier;
          return !!uuid && !scene.regions.some(region => region.uuid === uuid);
        }).map(wall => wall.id!);
        if (orphans.length) void scene.deleteEmbeddedDocuments("Wall", orphans).catch(err => console.warn("midi-qol | barrier walls", err));
        const sides = scene.regions.filter(region => {
          const uuid = (region.flags as Flags)[MODULE_ID]?.barrier;
          return !!uuid && !scene.regions.some(other => other.uuid === uuid);
        }).map(region => region.id!);
        if (sides.length) void scene.deleteEmbeddedDocuments("Region", sides).catch(err => console.warn("midi-qol | barrier sides", err));
      }
    });
  }
}
