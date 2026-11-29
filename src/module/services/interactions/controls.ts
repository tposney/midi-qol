import { MODULE_ID } from "../../../midi-qol.js";
import { configSettings } from "../../settings.js";
import { availableInteractions, hasInteractions, runInteraction, type InteractionOffer, type InteractionResult, type InteractionTarget } from "./registry.js";
import { searchFlag, stillHidden } from "./search.js";
import { isWorldTargetable, toggleWorldTarget } from "./worldTarget.js";

/*
 * Using an object from the canvas: a control on each placeable the user's creature has an interaction for, as a door
 * has its control. A click does the one thing that can be done now, or asks which; a right click makes it the user's
 * world target. A door keeps core's control: a player's click on a locked door, or right click on any door, always asks.
 * The creature acting is the user's controlled token, else their character's.
 *   MidiQOL.interactions.use(tile);   // as the click
 */

const LAYER_NAME = "midiObjectControls";
const ICON = "icons/svg/lever.svg";
const COLLECTIONS = ["tiles", "regions", "lights", "sounds", "drawings", "notes"] as const;
type Point = { x: number, y: number };
type Control = PIXI.Container & { midiTarget: InteractionTarget, midiCentre: Point };

const enabled = () => configSettings.interactions !== false;
const say = (key: string) => game.i18n?.localize(key) ?? key;

/** The creature the user acts with: the controlled token, else their character's on this scene */
export function actingToken(): TokenDocument.Implementation | undefined {
  const controlled = canvas?.tokens?.controlled[0]?.document;
  if (controlled) return controlled as TokenDocument.Implementation;
  const character = game.user?.character;
  return canvas?.scene?.tokens.find(t => !!character && t.actor === character) as TokenDocument.Implementation | undefined;
}

/** Asks which of several: a button each (one not possible now is listed with its reason) */
async function choose(offers: InteractionOffer[]): Promise<string | undefined> {
  const doable = offers.filter(o => !o.reason);
  const refused = offers.filter(o => o.reason);
  const escape = foundry.utils.escapeHTML;
  const content = refused.length ? `<ul class="midi-qol-faint">${refused.map(o => `<li>${escape(o.label)}: ${escape(o.reason!)}</li>`).join("")}</ul>` : "";
  if (!doable.length) { ui.notifications?.warn(refused[0]?.reason ?? say("midi-qol.Interactions.Reason.unknown")); return undefined; }
  const picked = await foundry.applications.api.DialogV2.wait({
    window: { title: say("midi-qol.Interactions.Title") }, content, rejectClose: false,
    buttons: doable.map(o => ({ action: o.id, label: o.label, icon: o.icon }))
  } as never);
  return typeof picked === "string" ? picked : undefined;
}

/** The acting creature uses the object: the one thing it can do now, or the user's choice (ask: always the choice) */
export async function useObject(ref: unknown, subject = actingToken(), { ask = false }: { ask?: boolean } = {}): Promise<InteractionResult | undefined> {
  if (!subject) { ui.notifications?.warn(say("midi-qol.Interactions.Use.noToken")); return undefined; }
  const offers = availableInteractions(subject, ref as never);
  const doable = offers.filter(o => !o.reason);
  const id = !ask && doable.length === 1 && offers.length === 1 ? doable[0].id : await choose(offers);
  if (!id) return undefined;
  const result = await runInteraction(id, subject, ref as never);
  if (!result.done && result.reason) ui.notifications?.warn(result.reason);
  return result;
}

/* The controls */

let layer: PIXI.Container | undefined;

/** Whether this user may know the object is there */
function known(doc: InteractionTarget, subject: TokenDocument.Implementation): boolean {
  if (game.user?.isGM) return true;
  if ((doc as { hidden?: boolean }).hidden === true) return false;
  return !(typeof searchFlag(doc as never)?.dc === "number" && stillHidden(doc as never, subject.disposition));
}

const seen = (centre: Point) => !!game.user?.isGM || !canvas?.visibility?.tokenVision || !!canvas.visibility.testVisibility(centre as never, { tolerance: 2 } as never);

function control(doc: InteractionTarget, centre: Point): Control {
  const s = canvas!.dimensions!.uiScale;
  const size = 32 * s;
  const icon = new PIXI.Container() as Control;
  icon.midiTarget = doc;
  icon.midiCentre = centre;
  const bg = icon.addChild(new PIXI.Graphics());
  bg.beginFill(0x000000, 0.5).drawRoundedRect(-2 * s, -2 * s, size + 4 * s, size + 4 * s, 5 * s).endFill();
  const sprite = icon.addChild(new PIXI.Sprite());
  sprite.width = sprite.height = size;
  sprite.alpha = 0.7;
  void foundry.canvas.loadTexture(ICON).then(texture => { if (!icon.destroyed && texture) { sprite.texture = texture as PIXI.Texture; sprite.width = sprite.height = size; } });
  const border = icon.addChild(new PIXI.Graphics());
  border.lineStyle(s, 0xff5500, 0.8).drawRoundedRect(-2 * s, -2 * s, size + 4 * s, size + 4 * s, 5 * s);
  border.visible = false;
  icon.position.set(centre.x - size / 2, centre.y - size / 2);
  icon.eventMode = "static";
  icon.interactiveChildren = false;
  icon.hitArea = new PIXI.Rectangle(-2 * s, -2 * s, size + 4 * s, size + 4 * s);
  icon.cursor = "pointer";
  icon.on("pointerover", () => { border.visible = true; sprite.alpha = 1; })
    .on("pointerout", () => { border.visible = false; sprite.alpha = 0.7; })
    .on("pointerdown", (event: PIXI.FederatedPointerEvent) => {
      if (event.button !== 0) return;
      event.stopPropagation();
      void useObject(doc);
    })
    .on("rightdown", (event: PIXI.FederatedPointerEvent) => {
      event.stopPropagation();
      if (isWorldTargetable(doc)) void toggleWorldTarget(doc);
    });
  return icon;
}

/** Redraws the controls: one on each placeable the acting creature has an interaction for (the token layer only) */
export function drawObjectControls(): number {
  if (!canvas?.ready || !canvas.interface) return 0;
  if (!layer || layer.destroyed || layer.parent !== canvas.interface) {
    layer = new PIXI.Container();
    layer.name = LAYER_NAME;
    layer.eventMode = "passive";
    canvas.interface.addChild(layer);
  }
  for (const child of layer.removeChildren()) child.destroy({ children: true });
  const subject = enabled() && canvas.tokens?.active ? actingToken() : undefined;
  if (!subject || !canvas.scene) return 0;
  for (const name of COLLECTIONS) {
    for (const doc of canvas.scene[name].contents as unknown as InteractionTarget[]) {
      const centre = (doc as { object?: { center?: Point } | null }).object?.center;
      if (!centre || !known(doc, subject) || !hasInteractions(subject, doc)) continue;
      const icon = layer.addChild(control(doc, { x: centre.x, y: centre.y }));
      icon.visible = seen(icon.midiCentre);
    }
  }
  return layer.children.length;
}

/** The drawn controls (tests, macros) */
export const objectControls = (): Control[] => (layer && !layer.destroyed ? layer.children as Control[] : []);

function refreshSeen() {
  for (const icon of objectControls()) icon.visible = seen(icon.midiCentre);
}

let pending: ReturnType<typeof setTimeout> | undefined;
const redraw = () => { clearTimeout(pending); pending = setTimeout(drawObjectControls, 50); };

/* Doors: core's control, with the list for what core's click doesn't do */

type DoorControl = { wall: { document: WallDocument.Implementation } };
function doorAsks(control: DoorControl): boolean {
  const subject = enabled() && !game.user?.isGM && !game.paused ? actingToken() : undefined;
  if (!subject || !hasInteractions(subject, control.wall.document)) return false;
  void useObject(control.wall.document, subject, { ask: true });
  return true;
}
function doorMouseDown(this: DoorControl, wrapped: (event: PIXI.FederatedPointerEvent) => unknown, event: PIXI.FederatedPointerEvent) {
  const locked = event.button === 0 && this.wall.document.ds === CONST.WALL_DOOR_STATES.LOCKED;
  const result = wrapped(event);
  if (locked) doorAsks(this);
  return result;
}
function doorRightDown(this: DoorControl, wrapped: (event: PIXI.FederatedPointerEvent) => unknown, event: PIXI.FederatedPointerEvent) {
  const result = wrapped(event);
  doorAsks(this);
  return result;
}

export function setupObjectControls() {
  const { libWrapper } = globalThis as unknown as { libWrapper: { register(module: string, target: string, fn: unknown, type: string): void } };
  libWrapper.register(MODULE_ID, "foundry.canvas.containers.DoorControl.prototype._onMouseDown", doorMouseDown, "WRAPPER");
  libWrapper.register(MODULE_ID, "foundry.canvas.containers.DoorControl.prototype._onRightDown", doorRightDown, "WRAPPER");
  for (const hook of ["canvasReady", "controlToken", "activateCanvasLayer"]) Hooks.on(hook as never, redraw as never);
  Hooks.on("sightRefresh", refreshSeen);
  for (const type of ["Tile", "Region", "AmbientLight", "AmbientSound", "Drawing", "Note"]) {
    for (const event of ["create", "update", "delete"]) Hooks.on(`${event}${type}` as never, redraw as never);
  }
}
