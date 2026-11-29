import { MODULE_ID } from "../../../midi-qol.js";
import { configSettings } from "../../settings.js";
import { _userInitiatedTarget } from "../../utils.js";
import type { InteractionTarget } from "./registry.js";
import { register } from "../../api/services.js";
import { interactionTarget } from "./objectSurface.js";

/*
 * M9 stage 1b (plan ~/Documents/midi-next-M9-world-interactions-plan-2026-11-29.md, 3e): one world target per user
 * beside core's token targets: a door or wall, a tile, a region. Kept on the user (flags.midi-qol.worldTarget, a uuid),
 * so every client sees it (a reticle in the user's colour) and it survives a reload. T over a door control, a tile or a
 * region targets it as T targets a hovered token; targeting a token (T, the target tool) clears it and the other way
 * round, unless Shift is held. The turn model and the hub offer the world target's interactions when there is one.
 *   MidiQOL.targets.world.set(wall); MidiQOL.targets.world.get(); MidiQOL.targets.world.clear();
 */

const FLAG = "worldTarget";
export type WorldTarget = WallDocument.Implementation | TileDocument.Implementation | RegionDocument.Implementation;
type Ref = WorldTarget | foundry.canvas.placeables.PlaceableObject.Any | string | null | undefined;

const enabled = () => configSettings.interactions !== false;
const documentOf = (ref: Ref): unknown => {
  if (typeof ref === "string") return fromUuidSync(ref);
  return ref instanceof foundry.canvas.placeables.PlaceableObject ? ref.document : ref;
};
export const isWorldTargetable = (doc: unknown): doc is WorldTarget =>
  (doc instanceof WallDocument || doc instanceof TileDocument || doc instanceof RegionDocument) && (doc as { parent?: unknown }).parent instanceof Scene;

/** The user's world target (default: this user's); none when it is gone */
export function worldTarget(user: User.Implementation | null | undefined = game.user): WorldTarget | undefined {
  const uuid = user?.getFlag(MODULE_ID as never, FLAG as never) as string | null | undefined;
  if (!uuid) return undefined;
  const doc = fromUuidSync(uuid);
  return isWorldTargetable(doc) ? doc : undefined;
}

/** Targets it (this user). releaseOthers (default): the user's token targets are released, as T does without Shift */
export async function setWorldTarget(ref: Ref, { releaseOthers = true }: { releaseOthers?: boolean } = {}): Promise<WorldTarget | undefined> {
  const doc = documentOf(ref);
  if (!isWorldTargetable(doc)) return undefined;
  if (releaseOthers && game.user?.targets.size) canvas?.tokens?.setTargets([], { mode: "replace" });
  await game.user?.setFlag(MODULE_ID as never, FLAG as never, doc.uuid as never);
  return doc;
}

export async function clearWorldTarget(): Promise<void> {
  if (game.user?.getFlag(MODULE_ID as never, FLAG as never)) await game.user.setFlag(MODULE_ID as never, FLAG as never, null as never);
}

/** Targets it, or clears it when it is already the target */
export async function toggleWorldTarget(ref: Ref, options: { releaseOthers?: boolean } = {}): Promise<WorldTarget | undefined> {
  const doc = documentOf(ref);
  if (isWorldTargetable(doc) && worldTarget() === doc) { await clearWorldTarget(); return undefined; }
  return setWorldTarget(ref, options);
}

/** midi's interactionTarget service: this user's world target, on the subject's scene */
const targetProvider = {
  target(subject?: TokenDocument.Implementation): InteractionTarget | undefined {
    const world = worldTarget();
    return world && (!subject || world.parent === subject.parent) ? world : undefined;
  }
};

type Box = { x: number, y: number, width: number, height: number };
/** A tile's rectangle: its position is its anchor (Foundry 14: the centre unless changed), not its top left corner */
export function tileBox(tile: TileDocument.Implementation): Box {
  const bounds = (tile.object as { bounds?: Box } | null)?.bounds;
  if (bounds) return { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height };
  const anchor = (tile as unknown as { shape?: { anchorX?: number, anchorY?: number } }).shape ?? tile.texture;
  return { x: tile.x - tile.width * (anchor?.anchorX ?? 0.5), y: tile.y - tile.height * (anchor?.anchorY ?? 0.5), width: tile.width, height: tile.height };
}
const inBox = (point: { x: number, y: number }, box: Box) => point.x >= box.x && point.x <= box.x + box.width && point.y >= box.y && point.y <= box.y + box.height;

/** The world-targetable placeable at a canvas point for this user: a hovered door, the top tile, a region it can see */
export function placeableAt(point: { x: number, y: number }): WorldTarget | undefined {
  const scene = canvas?.scene;
  if (!scene) return undefined;
  const hovered = canvas?.walls?.hover?.document as WallDocument.Implementation | undefined;
  if (hovered && (hovered.door ?? 0) > 0) return hovered;
  const isGM = !!game.user?.isGM;
  const tiles = scene.tiles.contents
    .filter(t => (isGM || !t.hidden) && inBox(point, tileBox(t as TileDocument.Implementation)))
    .sort((a, b) => (b.elevation - a.elevation) || (b.sort - a.sort));
  if (tiles[0]) return tiles[0] as TileDocument.Implementation;
  const regions = scene.regions.contents.filter(r => {
    const visible = (r.object as { isVisible?: boolean } | null)?.isVisible ?? isGM;
    const tree = (r as unknown as { polygonTree?: { testPoint(p: { x: number, y: number }): boolean } }).polygonTree;
    return visible && !!tree?.testPoint(point);
  });
  return regions[0] as RegionDocument.Implementation | undefined;
}

/* The reticles: each active user's world target on this scene, in the user's colour */

const LAYER_NAME = "midiWorldTargets";
let layer: PIXI.Container | undefined;

function boxOf(doc: WorldTarget): Box | undefined {
  const size = canvas?.grid?.size ?? 100;
  if (doc instanceof WallDocument) {
    const [x0, y0, x1, y1] = doc.c;
    const half = size * 0.3;
    return { x: (x0 + x1) / 2 - half, y: (y0 + y1) / 2 - half, width: half * 2, height: half * 2 };
  }
  if (doc instanceof TileDocument) return tileBox(doc);
  const bounds = (doc as unknown as { bounds?: Box }).bounds;
  return bounds ? { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height } : undefined;
}

function drawBrackets(g: PIXI.Graphics, box: Box, inset: number, color: number) {
  const x = box.x - inset, y = box.y - inset, w = box.width + inset * 2, h = box.height + inset * 2;
  const arm = Math.max(8, Math.min(w, h) * 0.25);
  g.lineStyle({ width: 4, color: 0x000000, alpha: 0.5 });
  for (let pass = 0; pass < 2; pass++) {
    if (pass) g.lineStyle({ width: 2, color, alpha: 1 });
    g.moveTo(x, y + arm).lineTo(x, y).lineTo(x + arm, y);
    g.moveTo(x + w - arm, y).lineTo(x + w, y).lineTo(x + w, y + arm);
    g.moveTo(x + w, y + h - arm).lineTo(x + w, y + h).lineTo(x + w - arm, y + h);
    g.moveTo(x + arm, y + h).lineTo(x, y + h).lineTo(x, y + h - arm);
  }
}

/** Redraws every active user's world target reticle on this client */
export function drawWorldTargets(): number {
  if (!canvas?.ready || !canvas.interface) return 0;
  if (!layer || layer.destroyed || layer.parent !== canvas.interface) {
    layer = new PIXI.Container();
    layer.name = LAYER_NAME;
    layer.eventMode = "none";
    canvas.interface.addChild(layer);
  }
  for (const child of layer.removeChildren()) child.destroy();
  if (!enabled()) return 0;
  const byTarget = new Map<WorldTarget, User.Implementation[]>();
  for (const user of game.users ?? []) {
    if (!user.active) continue;
    const target = worldTarget(user);
    if (!target || target.parent !== canvas.scene) continue;
    if ((target as { hidden?: boolean }).hidden && !game.user?.isGM) continue;
    byTarget.set(target, [...(byTarget.get(target) ?? []), user]);
  }
  let drawn = 0;
  for (const [target, users] of byTarget) {
    const box = boxOf(target);
    if (!box) continue;
    const g = new PIXI.Graphics();
    users.forEach((user, i) => drawBrackets(g, box, 4 + i * 6, Number(user.color ?? 0xff9829)));
    layer.addChild(g);
    drawn++;
  }
  return drawn;
}

/* Keeping it current */

const flagChanged = (changes: object) => foundry.utils.hasProperty(changes, `flags.${MODULE_ID}.${FLAG}`);

function onTargetToken(user: User.Implementation, token: { document?: unknown } | undefined, targeted: boolean) {
  // A token the user targets on the canvas (a double right-click, the target tool, a box; T over a token: the
  // keybinding) without Shift clears the world target; a use setting its own targets doesn't, nor does the world
  // target's own stand-in (objects.ts) becoming a target
  if (user !== game.user || !targeted || !worldTarget()) return;
  if (foundry.utils.getProperty(token?.document ?? {}, `flags.${MODULE_ID}.standInFor`)) return;
  const gesture = _userInitiatedTarget;
  const shift = ["ShiftLeft", "ShiftRight"].some(key => game.keyboard?.downKeys.has(key));
  if (gesture && !shift) void clearWorldTarget();
}

function onDeleted(doc: { uuid?: string | null }) {
  if (doc.uuid && game.user?.getFlag(MODULE_ID as never, FLAG as never) === doc.uuid) void clearWorldTarget();
  drawWorldTargets();
}

export function registerWorldTargetKeybinding() {
  game.keybindings?.register(MODULE_ID, "worldTarget", {
    name: "midi-qol.WorldTarget.Key.Name",
    hint: "midi-qol.WorldTarget.Key.Hint",
    editable: [{ key: "KeyT" }],
    reservedModifiers: ["Shift"],
    precedence: CONST.KEYBINDING_PRECEDENCE.PRIORITY,
    onDown: context => {
      if (!canvas?.ready || !enabled()) return false;
      if (!(canvas.activeLayer instanceof foundry.canvas.layers.TokenLayer)) return false;
      // A hovered token is core's to target; without Shift it replaces the world target
      if (canvas.tokens?.hover) {
        if (!context.isShift && !canvas.tokens.hover.isTargeted && worldTarget()) void clearWorldTarget();
        return false;
      }
      const doc = placeableAt(canvas.mousePosition);
      if (!doc) return false;
      void toggleWorldTarget(doc, { releaseOthers: !context.isShift });
      return true;
    }
  });
}

export function setupWorldTargets() {
  register("interactionTarget", "midi-qol.worldTarget", targetProvider, { label: "Midi-QOL: world targets" });
  Hooks.on("updateUser", (user: User.Implementation, changes: object) => {
    if ("active" in changes) drawWorldTargets();
    if (!flagChanged(changes)) return;
    drawWorldTargets();
    Hooks.callAll("midi-qol.worldTargetChanged", user, worldTarget(user));
  });
  Hooks.on("userConnected", () => { drawWorldTargets(); });
  Hooks.on("canvasReady", () => { drawWorldTargets(); });
  Hooks.on("targetToken", (user, token, targeted) => onTargetToken(user as User.Implementation, token as never, targeted));
  for (const type of ["Wall", "Tile", "Region"] as const) {
    Hooks.on(`update${type}`, () => { drawWorldTargets(); });
    Hooks.on(`delete${type}`, (doc: { uuid?: string | null }) => onDeleted(doc));
  }
}

export const worldTargetApi = {
  get: worldTarget,
  set: setWorldTarget,
  clear: clearWorldTarget,
  toggle: toggleWorldTarget,
  at: placeableAt,
  draw: drawWorldTargets,
  interactionTarget
};
