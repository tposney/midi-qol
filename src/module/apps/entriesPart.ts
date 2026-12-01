import { i18n, MODULE_ID } from "../../midi-qol.js";
import { CONFIG_PARTS, registerConfigPart } from "../services/interactions/configSection.js";
import { canEditEntries } from "./entryEditorState.js";
import { mountEntries } from "./entriesForm.js";

/*
 * An item's or effect's rules (`flags.midi-qol.entries`) edited in its Midi QOL settings window, the same form as an
 * activity's Rules tab: midi's own window, whichever sheet the document uses. Saved as edited; the window draws again
 * when the document changes.
 */

type RulesDocument = (Item.Implementation | ActiveEffect.Implementation) & { update(data: object): Promise<unknown> };

const rulesDocument = (doc: unknown): doc is RulesDocument => doc instanceof Item || doc instanceof ActiveEffect;

function hasRules(doc: RulesDocument): boolean {
  const list: unknown = foundry.utils.getProperty(doc, `flags.${MODULE_ID}.entries`);
  return Array.isArray(list) && list.length > 0;
}

function itemOf(doc: RulesDocument): Item.Implementation | undefined {
  if (doc instanceof Item) return doc;
  return doc.parent instanceof Item ? doc.parent : undefined;
}

export function registerEntriesPart() {
  registerConfigPart("midi-qol.rules", {
    order: CONFIG_PARTS.rules + 1,
    // Only where there are rules: an item with nothing of midi's gets no settings button (a first rule: the events view)
    applies: doc => rulesDocument(doc) && canEditEntries(doc) && hasRules(doc),
    build: doc => {
      if (!rulesDocument(doc)) return undefined;
      const fieldset = document.createElement("fieldset");
      const item = itemOf(doc);
      const stored = (): unknown => foundry.utils.getProperty(doc, `flags.${MODULE_ID}.entries`);
      mountEntries(fieldset, {
        home: doc instanceof ActiveEffect ? "effect" : "item",
        get: stored,
        set: entries => doc.update({ [`flags.${MODULE_ID}.entries`]: entries }),
        // @ts-expect-error no dnd5e-types
        activities: [...(item?.system.activities ?? [])].map((a: { id: string, name?: string }) => ({ id: a.id, name: a.name })),
        effects: (item?.effects.contents ?? []).map(e => ({ id: e.id ?? "", name: e.name })),
        conditionParent: doc.parent instanceof Actor ? doc.parent : item?.parent instanceof Actor ? item.parent : item ?? null,
        actor: doc.parent instanceof Actor ? doc.parent : item?.parent instanceof Actor ? item.parent : null
      });
      const list = stored();
      return { fieldset, label: i18n("midi-qol.ActivitySheetTabs.rules"), on: Array.isArray(list) && list.length > 0, toggle: false };
    }
  });
}
