import { i18n, MODULE_ID } from "../../midi-qol.js";
import { overlayItemFor, overlayModeOf, overlaysOn, type OverlayMode } from "../lib/entries/overlays.js";
import { canEditEntries } from "../lib/entries/homes.js";
import { CONFIG_PARTS, registerConfigPart } from "../services/genericActions/configSection.js";

/*
 * An item an overlay matches: in its Midi QOL settings, the overlay's name and whether it applies to this item
 * (the world's default, enabled, disabled).
 */

const overlayOf = (doc: unknown) => doc instanceof Item && doc.parent instanceof Actor ? overlayItemFor(doc) : undefined;

export function registerOverlayPart() {
  registerConfigPart("midi-qol.overlay", { order: CONFIG_PARTS.rules - 1,
    applies: doc => !!overlayOf(doc),
    build: doc => {
      const overlay = overlayOf(doc);
      if (!overlay || !(doc instanceof Item)) return undefined;
      const world = i18n(overlaysOn() ? "midi-qol.OverlayItems.On" : "midi-qol.OverlayItems.Off");
      const options = [{ value: "default", label: i18n("midi-qol.OverlayItems.Default").replace("{world}", world) },
        { value: "enable", label: i18n("midi-qol.OverlayItems.Enable") }, { value: "disable", label: i18n("midi-qol.OverlayItems.Disable") }];
      const select = foundry.applications.fields.createSelectInput({ name: "", value: overlayModeOf(doc), options });
      select.removeAttribute("name");
      select.dataset.midiOverlayMode = "";
      select.disabled = !canEditEntries(doc);
      // Saved as chosen: a flag of the item's, not one of the window's fields
      select.addEventListener("change", () => {
        const mode = select.value as OverlayMode;
        void (mode === "default" ? doc.unsetFlag(MODULE_ID, "overlayMode") : doc.setFlag(MODULE_ID, "overlayMode", mode));
      });
      const fieldset = document.createElement("fieldset");
      fieldset.append(foundry.applications.fields.createFormGroup({ label: overlay.name, hint: i18n("midi-qol.OverlayItems.Item"), input: select }));
      return { fieldset, label: i18n("midi-qol.OverlayItems.Name"), on: true, toggle: false };
    }
  });
}
