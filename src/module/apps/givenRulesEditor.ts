import { i18n } from "../../midi-qol.js";
import { isEntry, type Entry } from "../lib/entries/types.js";
import { mountEntries, type EntriesView } from "./entriesForm.js";
import { formatRuleText, parseRuleText } from "../lib/entries/ruleText.js";

/*
 * The rules an effect's change gives (`flags.midi-qol.entries`, the rules as rule text: lib/entries/ruleText.ts), edited in the same form as any
 * rules: sentences or fields. Opened from the change's edit button in the effect's sheet; what it returns is the
 * change's new value.
 */

/** The rules a change's value holds; undefined: it is not rules */
export function givenRulesOf(value: unknown): Entry[] | undefined {
  let read = value;
  if (typeof read === "string") {
    if (!read.trim()) return [];
    try { read = parseRuleText(read); } catch { return undefined; }
  }
  const list = Array.isArray(read) ? read : [read];
  return list.every(isEntry) ? list : undefined;
}

/** A change's value for the rules: one rule as itself, several as a list */
export const givenRulesValue = (rules: Entry[]): string => formatRuleText(rules.length === 1 ? rules[0] : rules);

export async function editGivenRules(currentValue: unknown, effect: ActiveEffect.Implementation): Promise<string | null> {
  let rules = givenRulesOf(currentValue);
  if (!rules) {
    ui.notifications?.warn(i18n("midi-qol.Entries.Given.NotRules"));
    return null;
  }
  const item = effect.parent instanceof Item ? effect.parent : undefined;
  const actor = effect.parent instanceof Actor ? effect.parent : item?.parent instanceof Actor ? item.parent : null;
  const view: EntriesView = {};
  const mount = (container: HTMLElement) => mountEntries(container, {
    view,
    // An enchantment's rules are its item's, any other effect's its creature's
    home: (effect.type as string) === "enchantment" ? "item" : "actor",
    get: () => rules,
    set: async entries => { rules = entries; mount(container); },
    // @ts-expect-error no dnd5e-types
    activities: [...(item?.system.activities ?? [])].map((a: { id: string, name?: string, identifier?: string }) => ({ id: a.id, name: a.name, identifier: a.identifier })),
    effects: (item?.effects.contents ?? []).map(e => ({ id: e.id ?? "", name: e.name })),
    conditionParent: actor ?? item ?? null,
    actor,
    label: effect.name
  });
  const result = await foundry.applications.api.DialogV2.wait({
    window: { title: `${i18n("midi-qol.Entries.Given.Title")}: ${effect.name}`, resizable: true },
    position: { width: 640 },
    content: `<div class="midi-qol-given-rules"></div>`,
    buttons: [
      { action: "save", label: i18n("midi-qol.Entries.Given.Save"), icon: "fa-solid fa-floppy-disk", default: true },
      { action: "cancel", label: i18n("Cancel"), icon: "fa-solid fa-xmark" }
    ],
    render: (_event, dialog) => {
      const container = dialog.element.querySelector<HTMLElement>(".midi-qol-given-rules");
      if (container) mount(container);
    },
    rejectClose: false
  });
  return result === "save" ? givenRulesValue(rules) : null;
}
