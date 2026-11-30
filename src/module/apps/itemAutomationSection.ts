import { canEditEntries, EntryEditor } from "./EntryEditor.js";
import { overlayItemFor, overlayModeOf, overlaysOn, type OverlayMode } from "../lib/entries/overlays.js";
import { i18n } from "../../midi-qol.js";
import { CONFIG_PARTS, registerConfigPart } from "../services/interactions/configSection.js";

/*
 * An item's Automation tab in its Midi QOL settings: midi's automation as entry editor sentences, so an item automated
 * only by entries doesn't look empty, Edit opening the editor. An item an overlay matches shows the overlay and
 * whether it applies, even when it doesn't.
 */

const TEMPLATE = "modules/midi-qol/templates/apps/EntryEditor/itemAutomation.hbs";

type ItemDoc = ConstructorParameters<typeof EntryEditor>[0];
const summaryOf = (item: Item.Implementation) => new EntryEditor(item as unknown as ItemDoc).summary();
const overlayOf = (item: Item.Implementation) => item.parent instanceof Actor ? overlayItemFor(item) : undefined;

async function automationPart(item: Item.Implementation) {
  const summary = summaryOf(item);
  const overlayItem = overlayOf(item);
  if (!summary && !overlayItem) return undefined;
  const world = i18n(overlaysOn() ? "midi-qol.OverlayItems.On" : "midi-qol.OverlayItems.Off");
  const overlay = overlayItem ? {
    name: overlayItem.name, mode: overlayModeOf(item),
    modes: { default: i18n("midi-qol.OverlayItems.Default").replace("{world}", world), enable: i18n("midi-qol.OverlayItems.Enable"), disable: i18n("midi-qol.OverlayItems.Disable") }
  } : undefined;
  const content = await foundry.applications.handlebars.renderTemplate(TEMPLATE, { ...summary, overlay, canEdit: canEditEntries(item) });
  const fieldset = document.createElement("fieldset");
  fieldset.innerHTML = content;
  fieldset.querySelector<HTMLSelectElement>("[data-midi-overlay-mode]")?.addEventListener("change", event => {
    const mode = (event.currentTarget as HTMLSelectElement).value as OverlayMode;
    void (mode === "default" ? item.unsetFlag("midi-qol", "overlayMode") : item.setFlag("midi-qol", "overlayMode", mode));
  });
  fieldset.querySelector("[data-midi-open-entries]")?.addEventListener("click", () => {
    void new EntryEditor(item as unknown as ItemDoc, { view: "sentence" }).render({ force: true });
  });
  return { fieldset, label: i18n("midi-qol.ItemAutomation.Title"), on: true, toggle: false };
}

export function registerItemAutomationSection() {
  registerConfigPart("midi-qol.automation", { order: CONFIG_PARTS.rules,
    applies: doc => doc instanceof Item && (!!summaryOf(doc as Item.Implementation) || !!overlayOf(doc as Item.Implementation)),
    build: doc => automationPart(doc as Item.Implementation) });
}
