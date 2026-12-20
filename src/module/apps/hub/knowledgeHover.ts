import { MODULE_ID } from "../../../midi-qol.js";
import { hubSetting } from "./layout.js";
import { creatureKnowledge } from "../../lib/creatureKnowledge.js";
import { knowledgeChips } from "./recordViews.js";
import { escape } from "./sections.js";

/*
 * Hovering a creature that isn't the party's (not a character, not player-owned) shows what the party knows about it (midi's creature
 * knowledge, as the asking user may know it), as chips under the token, at the hub's size; gone while the token's HUD
 * is open. A user setting.
 */

export const KNOWN_HOVER_SETTING = "knownOnHover";

let card: HTMLElement | undefined;
let pending: number | undefined;
const remove = () => { window.clearTimeout(pending); pending = undefined; card?.remove(); card = undefined; };
/** Shown once the pointer rests on the token, so a pass over it on the way back to the hub shows nothing */
const HOVER_INTENT_MS = 350;
const overHub = () => !!document.querySelector("#midi-qol-hub:hover");

export function registerKnowledgeHover() {
  hubSetting(KNOWN_HOVER_SETTING, "KnownOnHover", Boolean, true, { onChange: () => remove() });
  Hooks.on("hoverToken", (token: Token.Implementation, hovered: boolean) => {
    remove();
    if (hovered) pending = window.setTimeout(() => { pending = undefined; if (!overHub()) show(token); }, HOVER_INTENT_MS);
  });
  // The pointer on the hub: no card (the canvas may still count the token as hovered)
  document.addEventListener("pointerover", event => {
    if (card && (event.target as HTMLElement | null)?.closest?.("#midi-qol-hub")) remove();
  });
  // The token's HUD (a right click) takes its place: the chips would cover the HUD's bar inputs
  Hooks.on("renderTokenHUD", () => remove());
  Hooks.on("canvasPan", () => remove());
  Hooks.on("canvasTearDown", () => remove());
}

function show(token: Token.Implementation) {
  remove();
  if (game.settings?.get(MODULE_ID, KNOWN_HOVER_SETTING as never) === false) return;
  // Not a player's character, nor any character: the party knows its own
  if (token.actor?.hasPlayerOwner || (token.actor?.type as string | undefined) === "character" || !token.document.uuid) return;
  const hud = canvas?.hud?.token;
  if (hud?.rendered && hud.object === token) return;
  const known = creatureKnowledge(token.document.uuid);
  const chips = known ? knowledgeChips(known) : [];
  if (!chips.length) return;
  card = document.createElement("div");
  card.className = "midi-known-hover";
  card.innerHTML = chips.map(chip => `<span class="midi-hub-chip">${escape(chip)}</span>`).join("");
  // Under the token, centred, where it is on screen
  const { x, y } = canvas!.clientCoordinatesFromCanvas({ x: token.x + token.w / 2, y: token.y + token.h });
  card.style.left = `${x}px`;
  card.style.top = `${y + 4}px`;
  document.body.append(card);
  // Over the hub: above the token instead
  const hub = document.getElementById("midi-qol-hub")?.getBoundingClientRect();
  const r = card.getBoundingClientRect();
  if (hub?.height && r.bottom > hub.top && r.top < hub.bottom && r.right > hub.left && r.left < hub.right) {
    const top = canvas!.clientCoordinatesFromCanvas({ x: token.x, y: token.y }).y;
    card.style.top = `${Math.max(0, top - r.height - 4)}px`;
  }
}
