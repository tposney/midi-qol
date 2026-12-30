import { MODULE_ID } from "../../../midi-qol.js";
import { markerIcons, markerStates } from "./ledger.js";

/*
 * A spent reaction and bonus action shown where core shows status icons. Core draws icons only for effects, and the
 * markers are the ledger's, not effects:
 *  - on the token and in its combat tracker row, added to the icons core is drawing (Token#_drawEffects,
 *    CombatTracker#_prepareTurnContext wraps: a hook comes after core has laid them out or built the row, and would
 *    copy its layout and tooltip; a Foundry request for status icons without an effect would retire both);
 *  - lit in the token HUD (renderTokenHUD).
 */

/** Token#_drawEffects: the markers drawn after the token's effect icons */
async function drawTokenMarkers(this: Token.Implementation, wrapped: () => Promise<void>) {
  await wrapped();
  const icons = markerIcons(this.actor);
  if (!icons.length) return;
  await Promise.all(icons.map(icon => this._drawEffect(icon.img, null)));
  this.renderFlags.set({ refreshEffects: true });
}

/** CombatTracker#_prepareTurnContext: the markers in a combatant's row, after its effect icons, and in its tooltip */
async function trackerMarkers(this: { _formatEffectsTooltip(effects: { img: string, name: string }[]): string },
  wrapped: (...args: unknown[]) => Promise<{ effects?: { icons: { img: string, name: string }[], tooltip: string } }>, combat: unknown, combatant: Combatant.Implementation, index: unknown) {
  const turn = await wrapped(combat, combatant, index);
  const markers = markerIcons(combatant.actor);
  if (!markers.length || !turn.effects) return turn;
  turn.effects.icons.push(...markers);
  turn.effects.tooltip = this._formatEffectsTooltip(turn.effects.icons);
  return turn;
}

/** renderTokenHUD: a marker lit while spent; none for a token in no running combat */
function lightHudMarkers(hud: { actor?: Actor.Implementation | null }, html: HTMLElement) {
  for (const { status, spent } of markerStates(hud.actor)) {
    const control = html.querySelector(`.effect-control[data-status-id="${status}"]`);
    if (!control) continue;
    if (spent === undefined) control.remove();
    else control.classList.toggle("active", spent);
  }
}

export function setupMarkerDisplay() {
  globalThis.libWrapper.register(MODULE_ID, "foundry.canvas.placeables.Token.prototype._drawEffects", drawTokenMarkers, "WRAPPER");
  globalThis.libWrapper.register(MODULE_ID, "foundry.applications.sidebar.tabs.CombatTracker.prototype._prepareTurnContext", trackerMarkers, "WRAPPER");
  Hooks.on("renderTokenHUD", lightHudMarkers);
}
