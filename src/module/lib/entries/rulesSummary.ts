import { MODULE_ID } from "../../../midi-qol.js";
import type { Activity } from "../../../globals.js";
import { allItemEntries, entriesOf } from "./engine.js";
import { entrySentence } from "./sentences.js";
import type { Entry, EntryHome } from "./types.js";
import { entriesOfDocument, entryHomeOf } from "./homes.js";
import { applyingActivity } from "../effectSource.js";

/* A document's entries in words, for the sheets that have no place for them (the system's item, activity and effect sheets) */

export interface RulesGroup { label: string, /** What holds these rules (the item, an activity, an effect) */ uuid: string, effect: boolean, rules: { id: string, lines: { indent: number, text: string }[], options: string }[] }
type Holder = { uuid?: string, name?: string | null };
type Held = { entry: Entry, home: EntryHome, document: Holder };

/**
 * An item's entries grouped by what holds them (the item, each activity, each effect and enchantment), an activity's or
 * an effect's own, a module's object's. A registered rule's or overlay's count as the document's; an enchantment not yet applied (the
 * enchanting item's own copy) is read from its flags, as it will be once applied.
 */
export function rulesInWords(document: Item.Implementation | ActiveEffect.Implementation | Activity | foundry.abstract.Document.Any): RulesGroup[] {
  // A module's object: its own rules
  if (document instanceof foundry.abstract.Document && !(document instanceof Item) && !(document instanceof ActiveEffect)) {
    const rules = entriesOfDocument(document as never).map(entry => {
      const sentence = entrySentence(entry, { home: "object" });
      return { id: entry.id, lines: sentence.lines.map(line => ({ indent: line.indent, text: line.parts.map(p => p.text).join(" ").replace(/\s+/g, " ").trim() })), options: sentence.options };
    });
    return rules.length ? [{ label: "", uuid: document.uuid ?? "", effect: false, rules }] : [];
  }
  const item = document instanceof Item ? document : document instanceof ActiveEffect ? (document.parent instanceof Item ? document.parent : undefined) : document.item as Item.Implementation | undefined;
  const held: Held[] = item ? allItemEntries(item).map(f => ({ entry: f.entry, home: f.home, document: f.document as Holder })) : [];
  const effects = item ? [...item.effects] : document instanceof ActiveEffect ? [document] : [];
  for (const effect of effects) {
    if (held.some(h => h.document.uuid === effect.uuid)) continue;
    const home: EntryHome = (effect.type as string) === "enchantment" ? "item" : "effect";
    held.push(...entriesOf(effect.getFlag(MODULE_ID, "entries")).map(entry => ({ entry, home, document: effect as Holder })));
  }
  // @ts-expect-error no dnd5e-types
  const activities: { id: string, name?: string }[] = [...(item?.system.activities ?? [])].map(a => ({ id: a.id, name: a.name }));
  const named = (item?.effects.contents ?? []).map(e => ({ id: e.id ?? "", name: e.name }));
  const groups = new Map<string, RulesGroup>();
  for (const h of held) {
    if (!(document instanceof Item) && h.document.uuid !== document.uuid) continue;
    const key = h.document.uuid ?? "";
    // An enchantment another item put here says whose it is
    const from = h.document instanceof ActiveEffect ? applyingActivity(h.document)?.item : undefined;
    const name = from && from !== item ? `${h.document.name} (${from.name})` : h.document.name ?? "";
    if (!groups.has(key)) groups.set(key, { uuid: key, label: h.document.uuid === item?.uuid ? "" : name, effect: h.document instanceof ActiveEffect, rules: [] });
    const sentence = entrySentence(h.entry, { home: h.home, activities, effects: named, parent: item ?? null });
    groups.get(key)!.rules.push({ id: h.entry.id, lines: sentence.lines.map(line => ({ indent: line.indent, text: line.parts.map(p => p.text).join(" ").replace(/\s+/g, " ").trim() })), options: sentence.options });
  }
  return [...groups.values()];
}

/** A module's document's entries (an object's rules) in words: one line per rule */
export function documentRulesInWords(document: foundry.abstract.Document.Any): string[] {
  const home: EntryHome = entryHomeOf(document) ? "object" : document instanceof Actor ? "actor" : "item";
  return entriesOfDocument(document as never).map(entry => entrySentence(entry, { home }).lines
    .map(line => line.parts.map(p => p.text).join(" ")).join(" ").replace(/\s+/g, " ").trim());
}
