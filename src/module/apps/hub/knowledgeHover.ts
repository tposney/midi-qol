import { MODULE_ID } from "../../../midi-qol.js";
import { recordKnowledge } from "../../services/combatRecord/service.js";
import { knowledgeChips } from "./recordViews.js";
import { escape } from "./sections.js";

/*
 * Hovering a creature that isn't the party's shows what the party knows about it (the combatRecord service's
 * knowledge, as the asking user may know it), as chips under the token, at the hub's size. A user setting.
 */

export const KNOWN_HOVER_SETTING = "knownOnHover";

let card: HTMLElement | undefined;
const remove = () => { card?.remove(); card = undefined; };

export function registerKnowledgeHover() {
  game.settings?.register(MODULE_ID, KNOWN_HOVER_SETTING as never, {
    name: "midi-qol.KnownOnHover.Name",
    hint: "midi-qol.KnownOnHover.Hint",
    scope: "user",
    config: false,
    type: Boolean,
    default: true,
    onChange: () => remove()
  } as never);
  Hooks.on("hoverToken", (token: Token.Implementation, hovered: boolean) => {
    if (hovered) show(token);
    else remove();
  });
  Hooks.on("canvasPan", () => remove());
  Hooks.on("canvasTearDown", () => remove());
}

function show(token: Token.Implementation) {
  remove();
  if (game.settings?.get(MODULE_ID, KNOWN_HOVER_SETTING as never) === false) return;
  if (token.actor?.hasPlayerOwner || !token.document.uuid) return;
  const known = recordKnowledge({ subject: token.document.uuid });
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
}
