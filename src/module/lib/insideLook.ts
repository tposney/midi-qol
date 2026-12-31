import { i18n, MODULE_ID } from "../../midi-qol.js";
import { insideWhom } from "../services/genericActions/carried.js";
import { playerControlsInvisibleTokens } from "../settings.js";

/*
 * How a creature inside another (swallowed, engulfed: services/genericActions/carried.ts) is drawn. Only how the token
 * is drawn on each client, nothing stored, so it follows being inside and ends with it:
 *  - users who don't own it don't see its token (it is in the creature's belly: nobody outside targets it);
 *  - its owner and the GM see it (world setting insideGhost) small and faded over the creature it is in, else as it is.
 * The Swallowed / Engulfed status on it is the GM's (carried.ts), so its icon is the token's own status icon.
 */

const GHOST_SCALE = 0.6;
const GHOST_ALPHA = 0.5;

type TokenObject = foundry.canvas.placeables.Token;

function ghostOn(): boolean {
  try { return game.settings?.get(MODULE_ID, "insideGhost") !== false; }
  catch { return true; }
}

const carrierOf = (token: TokenObject) => token.document ? insideWhom(token.document) : undefined;

function isVisibleWrapper(this: TokenObject, wrapped: () => boolean): boolean {
  const visible = wrapped();
  // The deprecated Players control invisible tokens: an owner sees its own
  if (playerControlsInvisibleTokens && game.user && !game.user.isGM && this.actor?.testUserPermission(game.user, "OWNER")) return true;
  if (!visible || this.isPreview || game.user?.isGM || this.document?.isOwner) return visible;
  return !carrierOf(this);
}

/**
 * After core's refresh (the refreshToken hook, in the same call): shrunk once when core resized the mesh, faded once
 * when it set the mesh's alpha, however many of its refreshes ran in the pass
 */
function ghostLook(token: TokenObject, flags: Record<string, boolean>): void {
  const carrier = ghostOn() && token.mesh ? carrierOf(token) : undefined;
  if (!carrier || !token.mesh) return;
  if (flags.refreshSize || flags.refreshMesh) token.mesh.scale.set(token.mesh.scale.x * GHOST_SCALE, token.mesh.scale.y * GHOST_SCALE);
  if (flags.refreshState || flags.refreshMesh) {
    token.mesh.alpha *= GHOST_ALPHA;
    // Drawn over the creature it is in (under it, a larger creature's art would hide it)
    token.mesh.sort = (carrier.sort ?? 0) + 1;
  }
}

/** Redraw a token (its visibility, size and alpha) after it goes in or comes out */
export function redrawInside(token: TokenDocument.Implementation | undefined) {
  const object = token?.object as TokenObject | null | undefined;
  if (!object) return;
  object.renderFlags.set({ refreshVisibility: true, refreshSize: true, refreshMesh: true, refreshState: true });
}

export function registerInsideLookSetting() {
  game.settings?.register(MODULE_ID, "insideGhost", {
    name: i18n("midi-qol.InsideGhost.Name"),
    hint: i18n("midi-qol.InsideGhost.Hint"),
    // The table's, in midi's settings panel (Movement)
    scope: "world",
    config: false,
    type: Boolean,
    default: true,
    onChange: () => { for (const token of canvas?.tokens?.placeables ?? []) if (carrierOf(token)) redrawInside(token.document); }
  });
}

/** How a token inside another is drawn: its visibility (libWrapper, the public isVisible) and its ghost look */
export function setupInsideLook() {
  globalThis.libWrapper.register(MODULE_ID, "foundry.canvas.placeables.Token.prototype.isVisible", isVisibleWrapper, "WRAPPER");
  Hooks.on("refreshToken", ghostLook);
}
