import { i18n, MODULE_ID } from "../../midi-qol.js";
import { actionProblems, registeredEvents } from "../lib/entries/engine.js";
import type { Entry, EntryHome } from "../lib/entries/types.js";
import { onUseString, parseOnUse } from "../lib/entries/activityCard.js";
import { entryRoot, type EntryDocument, type Home, type Draft, changesOf, isActivity, entriesOfDocument, type EditorState } from "./entryEditorState.js";
import { sectionsDirty } from "./entryEditorSections.js";
import { cardUpdate, targetingUpdates, weaponUpdates, areaUpdates, basicsUpdatesOf } from "./entryEditorCard.js";

/* The entry editor's homes and drafts: read from the item, what changed, the sheet's header: functions of its state (entryEditorState.ts) */

/** The item's (or the document's) homes and entries as stored, `document`'s home the one being edited */
export function load(ed: EditorState, document: EntryDocument) {
  ed.root = entryRoot(document);
  const root = ed.root;
  const activities = [...((root?.system as { activities?: Iterable<EntryDocument> } | undefined)?.activities ?? [])];
  const documents: EntryDocument[] = root ? [root as unknown as EntryDocument, ...activities, ...[...root.effects] as unknown as EntryDocument[]] : [document];
  const same = (a: EntryDocument, b: EntryDocument) => a === b || (!!a.uuid && a.uuid === b.uuid);
  if (!documents.some(d => same(d, document))) documents.push(document);
  ed.homes = documents.map(d => homeOf(ed, d));
  if (root) {
    const stored = String(foundry.utils.getProperty(root, "_source.flags.midi-qol.onUseMacroName") ?? "");
    ed.onUse = { rows: parseOnUse(stored), stored: onUseString(parseOnUse(stored)) };
  }
  relabelActivities(ed);
  ed.at = Math.max(0, ed.homes.findIndex(home => same(home.document, document)));
}

/** A document's home: its entries as stored (drafts), and the activity's card, the item's settings, an effect's changes */
export function homeOf(ed: EditorState, d: EntryDocument): Home {
  {
    const kind: EntryHome = isActivity(d) ? "activity" : d instanceof ActiveEffect ? "effect" : "item";
    const entries = entriesOfDocument(d);
    const choices = kind === "activity" ? JSON.stringify((d as { midiChoices?: unknown[] }).midiChoices ?? [], null, 2) : undefined;
    const values = kind === "item" ? foundry.utils.deepClone((d.getFlag?.(MODULE_ID, "config") ?? {}) as Record<string, unknown>) : undefined;
    const spec = kind === "item" ? JSON.stringify(d.getFlag?.(MODULE_ID, "configSpec") ?? [], null, 2) : undefined;
    const home: Home = {
      document: d, kind, stored: JSON.stringify(entries), choices, choicesStored: choices, ...(kind === "activity" ? { card: {} } : {}),
      ...(values && spec !== undefined ? { settings: { values, stored: JSON.stringify(values), spec, specStored: spec } } : {}),
      ...(d instanceof ActiveEffect ? { changes: changesOf(d) } : {}),
      label: kind === "item" ? i18n("midi-qol.EntryEditor.Home.item") : game.i18n?.format(`midi-qol.EntryEditor.Home.${kind}`, { name: d.name ?? "" }) ?? d.name ?? "",
      drafts: entries.map(entry => ({ entry, raw: { do: JSON.stringify(entry.do ?? [], null, 2), choose: entry.choose ? JSON.stringify(entry.choose, null, 2) : "" }, problems: [] }))
    };
    for (const draft of home.drafts) draft.problems = problemsOf(ed, draft, home.drafts);
    return home;
  }
}

/** Activities titled by what they do (one an area runs by that), named by their own name or, with none, the item's */
export function relabelActivities(ed: EditorState) {
  const root = ed.root;
  const activities = ed.homes.filter(h => h.kind === "activity").map(h => h.document);
  type AreaOwner = { regionBehavior?: { enabled?: boolean, rules?: { action: string, targetId: string }[] } };
  const runByArea = new Set(activities.flatMap(a => {
    const rb = (a as AreaOwner).regionBehavior;
    return rb?.enabled ? (rb.rules ?? []).filter(r => r.action === "useActivity").map(r => r.targetId) : [];
  }));
  // Activities are titled by what they do, named by their own name or, when they have none, the item's
  for (const home of ed.homes) {
    if (home.kind !== "activity") continue;
    const a = home.document as { id?: string | null, identifier?: string, name?: string | null, _source?: { name?: string } };
    const name = a._source?.name || root?.name || a.name || "";
    home.runByArea = runByArea.has(a.id ?? "") || runByArea.has(a.identifier ?? "");
    home.label = game.i18n?.format(home.runByArea ? "midi-qol.EntryEditor.Home.activityRunByArea" : "midi-qol.EntryEditor.Home.activity", { name }) ?? home.label;
  }
}

/** Whether anything differs from what was read */
export function dirty(ed: EditorState): boolean {
  return ed.homes.some(h => h.choices !== h.choicesStored || JSON.stringify(h.drafts.map(d => entryForSave(d))) !== h.stored
    || Object.keys(cardUpdate(ed, h)).length > 0
    || (!!h.settings && (JSON.stringify(h.settings.values) !== h.settings.stored || h.settings.spec !== h.settings.specStored))
    || (!!h.changes && JSON.stringify(h.changes.rows) !== h.changes.stored)
    || (!!h.card?.target && (Object.keys(targetingUpdates(ed, h).activity).length > 0 || Object.keys(targetingUpdates(ed, h).item).length > 0))
    || (!!h.card?.area && Object.keys(areaUpdates(ed, h).activity).length > 0)
    || ((!!h.card?.basics || !!h.card?.basicsExtra) && (Object.keys(basicsUpdatesOf(ed, h).activity).length > 0 || Object.keys(basicsUpdatesOf(ed, h).item).length > 0)))
    || (!!ed.onUse && onUseString(ed.onUse.rows) !== ed.onUse.stored)
    || Object.keys(sheetUpdate(ed)).length > 0
    || sectionsDirty(ed)
    || ed.homes.some(h => h.removed)
    || ed.homes.some(h => Object.keys(weaponUpdates(ed, h)).length > 0);
}

export function homeKind(ed: EditorState): EntryHome {
  return ed.homes[ed.at].kind;
}

/** What a home's entries are about by default: an enchantment's are its enchanted item's (its uses), not a bearer's */
export function subject(ed: EditorState, h: Home = ed.homes[ed.at]): EntryHome {
  return h.kind === "effect" && (h.document as { type?: string }).type === "enchantment" ? "item" : h.kind;
}

/** A button's home (`data-home`) becomes the home being edited */
export function goHome(ed: EditorState, target: HTMLElement) {
  const at = Number(target.dataset.home ?? ed.at);
  if (!ed.homes[at] || at === ed.at) return;
  ed.at = at;
  ed.selected = 0;
  ed.picker = undefined;
  ed.expanded = false;
}

export function draftOf(ed: EditorState, entry: Entry): Draft {
  const draft: Draft = { entry, raw: { do: JSON.stringify(entry.do ?? [], null, 2), choose: entry.choose ? JSON.stringify(entry.choose, null, 2) : "" }, problems: [] };
  draft.problems = problemsOf(ed, draft);
  return draft;
}

export function problemsOf(ed: EditorState, draft: Draft, drafts: Draft[] = ed.drafts): string[] {
  const problems: string[] = [];
  const entry = draft.entry;
  if (!entry.id?.trim()) problems.push(i18n("midi-qol.EntryEditor.Problem.Id"));
  if (drafts.some(other => other !== draft && other.entry.id === entry.id)) problems.push(i18n("midi-qol.EntryEditor.Problem.DuplicateId"));
  const known = new Set(registeredEvents().map(e => e.id));
  const on = Array.isArray(entry.on) ? entry.on : entry.on ? [entry.on] : [];
  if (!on.length) problems.push(i18n("midi-qol.EntryEditor.Problem.Event"));
  for (const id of on) if (!known.has(id)) problems.push(game.i18n?.format("midi-qol.EntryEditor.Problem.UnknownEvent", { id }) ?? id);
  try { problems.push(...actionProblems(JSON.parse(draft.raw.do || "[]"))); }
  catch (err) { problems.push(`do: ${(err as Error).message}`); }
  if (draft.raw.choose.trim()) {
    try { JSON.parse(draft.raw.choose); } catch (err) { problems.push(`choose: ${(err as Error).message}`); }
  }
  return problems;
}

/** The item whose activities an entry may name (the activity's item, the item, an effect's item) */
export function editedItem(ed: EditorState): Item.Implementation | undefined {
  if (ed.root) return ed.root;
  if (isActivity(ed.document)) return ed.document.item;
  if (ed.document instanceof Item) return ed.document as Item.Implementation;
  const parent = (ed.document as { parent?: unknown }).parent;
  return parent instanceof Item ? parent as Item.Implementation : undefined;
}

/** The entry as it is saved: its JSON fields parsed, empty fields left out */
export function entryForSave(draft: Draft): Entry {
  const entry: Entry = { ...draft.entry };
  try { entry.do = JSON.parse(draft.raw.do || "[]"); } catch { /* kept as it was */ }
  if (draft.raw.choose.trim()) { try { entry.choose = JSON.parse(draft.raw.choose); } catch { /* kept */ } }
  else delete entry.choose;
  for (const key of ["label", "if", "offer", "activity", "group"] as const) if (!entry[key]) delete entry[key];
  if (!entry.stacks) delete entry.stacks;
  if (!entry.limit?.per) delete entry.limit;
  if (entry.who === undefined) delete entry.who;
  return entry;
}

export function readSheetHead(ed: EditorState, data: Record<string, unknown>) {
  if (!ed.sheet || !ed.root) return;
  if (typeof data.sheetName === "string") ed.sheetEdits.name = data.sheetName;
  if (typeof data.img === "string" && data.img) ed.sheetEdits.img = data.img;
  if (typeof data.sheetDescription === "string") ed.sheetEdits.description = data.sheetDescription;
}

/** The item update for the header's edits (only what changed) */
export function sheetUpdate(ed: EditorState): Record<string, unknown> {
  const item = ed.root;
  if (!item) return {};
  const description = String(foundry.utils.getProperty(item, "system.description.value") ?? "");
  const update: Record<string, unknown> = {};
  if (ed.sheetEdits.name !== undefined && ed.sheetEdits.name.trim() && ed.sheetEdits.name !== item.name) update.name = ed.sheetEdits.name.trim();
  if (ed.sheetEdits.img !== undefined && ed.sheetEdits.img !== item.img) update.img = ed.sheetEdits.img;
  if (ed.sheetEdits.description !== undefined && ed.sheetEdits.description !== description) update["system.description.value"] = ed.sheetEdits.description;
  return update;
}

/** The sheet's header: the item's image, name and description (as edited) */
export async function sheetHeadContext(ed: EditorState) {
  const item = ed.root;
  if (!ed.sheet || !item) return undefined;
  const description = ed.sheetEdits.description ?? String(foundry.utils.getProperty(item, "system.description.value") ?? "");
  const enriched = await foundry.applications.ux.TextEditor.implementation.enrichHTML(description, { relativeTo: item, rollData: item.getRollData() });
  return { name: ed.sheetEdits.name ?? item.name, img: ed.sheetEdits.img ?? item.img, description, enriched };
}
