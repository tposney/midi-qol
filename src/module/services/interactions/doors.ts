import { MODULE_ID } from "../../../midi-qol.js";
import { tokenFor } from "../../lib/tokenResolver.js";
import { configSettings } from "../../settings.js";
import { lockData, lockFieldset, lockableFor, registerLockable, triggerTrap, type LockData, type LockState } from "./locks.js";

/*
 * M8d (4): doors, locks and traps (user, 2026-11-23), with the Doors and object interactions setting. Doors are midi's
 * holder of the shared lock and trap model (locks.ts): the data is a midi flag on the wall (flags.midi-qol.door),
 * edited in the wall's config; the state is the door's own (ds). Opening the door, however it is opened (an
 * interaction, the door control), sets off an armed trap on the creature that opened it, on the active GM.
 */

export const DOOR_LOCK = "midi-qol.door";
const STATES = () => CONST.WALL_DOOR_STATES;
const enabled = () => configSettings.objectInteractions === true;
const isDoor = (wall: unknown): wall is WallDocument.Implementation => wall instanceof WallDocument && ((wall as WallDocument.Implementation).door ?? 0) > 0;

export function doorData(wall: WallDocument.Implementation): LockData {
  const def = lockableFor(DOOR_LOCK);
  return def ? lockData(def, wall) : {};
}

const DS_STATE = (ds: number | null | undefined): LockState => ds === STATES().OPEN ? "open" : ds === STATES().LOCKED ? "locked" : "closed";
const STATE_DS = (state: LockState) => state === "open" ? STATES().OPEN : state === "locked" ? STATES().LOCKED : STATES().CLOSED;

/** Who opened the door: the token the interaction named, else that user's token nearest the door within 10 ft */
function openerOf(wall: WallDocument.Implementation, userId: string, options: { midiOpener?: string }): TokenDocument.Implementation | undefined {
  if (options.midiOpener) return tokenFor(options.midiOpener);
  const user = game.users?.get(userId);
  const scene = wall.parent;
  if (!user || !scene) return undefined;
  const [x0, y0, x1, y1] = wall.c;
  const mid = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  const size = scene.grid.size;
  const near = scene.tokens.filter(t => !!t.actor && (user.isGM ? true : t.actor.testUserPermission(user, "OWNER")))
    .map(t => ({ t, d: Math.hypot(t._source.x + (t.width * size) / 2 - mid.x, t._source.y + (t.height * size) / 2 - mid.y) / size * scene.grid.distance }))
    .filter(e => e.d <= 10).sort((a, b) => a.d - b.d);
  return near[0]?.t as TokenDocument.Implementation | undefined;
}

/** A door opened (any way): its armed trap goes off, on the active GM */
function onUpdateWall(wall: WallDocument.Implementation, changes: { ds?: number }, options: { midiOpener?: string }, userId: string) {
  if (!enabled() || !game.user?.isActiveGM || changes.ds !== STATES().OPEN || !isDoor(wall)) return;
  const trap = doorData(wall).trap;
  if (!trap || trap.disarmed) return;
  void triggerTrap(DOOR_LOCK, wall, openerOf(wall, userId, options)).catch(err => console.error("midi-qol | door trap", err));
}

export function registerDoorInteractions() {
  const door = (key: string) => `midi-qol.Interactions.Door.${key}`;
  registerLockable(DOOR_LOCK, {
    kind: "door", dataPath: `flags.${MODULE_ID}.door`, holds: isDoor, enabled, triggersOnOpen: true, stateFields: ["ds"],
    all: scene => scene.walls.contents.filter(isDoor),
    state: wall => DS_STATE((wall as WallDocument.Implementation).ds),
    stateChanges: (_wall, state) => ({ ds: STATE_DS(state) }),
    text: { open: door("open"), close: door("close"), unlock: door("unlock"), lock: door("lock"), pick: door("pick"), force: door("force"),
      findTrap: door("findTrap"), disarm: door("disarm"), trapFound: door("trapFound"), trapLabel: door("trapLabel") }
  });
  Hooks.on("updateWall", (wall, changes, options, userId) => onUpdateWall(wall, changes as never, options as never, userId));
  Hooks.on("renderWallConfig", (app, html) => onRenderWallConfig(app as never, html as HTMLElement));
}

/** The door's lock and trap fields in the wall's config (after the door configuration), saved with its form */
function onRenderWallConfig(app: { document?: WallDocument.Implementation }, html: HTMLElement) {
  const wall = app.document;
  if (!enabled() || !wall || !isDoor(wall)) return;
  const body = html.querySelector(".standard-form.scrollable") ?? html.querySelector("form");
  if (!body || body.querySelector(`[data-midi-lock="${DOOR_LOCK}"]`)) return;
  const fieldset = lockFieldset(DOOR_LOCK, wall);
  if (!fieldset) return;
  const doorFieldset = Array.from(body.querySelectorAll("fieldset")).find(f => f.querySelector("[name='door']"));
  if (doorFieldset) doorFieldset.after(fieldset);
  else body.append(fieldset);
}
