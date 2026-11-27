import { editorSections, sectionValues, type EditorSection, type EditorSectionView } from "../lib/entries/editorSections.js";
import type { EditorState } from "./entryEditorState.js";

/* The entry editor's panes from other modules (lib/entries/editorSections.ts): functions of its state (entryEditorState.ts) */

export const SECTION_PART = "section-";
export const SECTION_TEMPLATE = "modules/midi-qol/templates/apps/EntryEditor/editorSection.hbs";

const held = (ed: EditorState, id: string) => (ed.sections[id] ??= { values: {} });

export function sectionView(ed: EditorState, section: EditorSection, editable: boolean): EditorSectionView {
  const home = ed.homes[ed.at];
  return {
    item: ed.root, document: home.document, home: home.kind, editable, values: held(ed, section.id).values,
    ...(ed.overlay ? { overlay: { item: ed.overlay.item, base: ed.overlay.base } } : {})
  };
}

/** The panes' fields from the form as it stands; `baseline`: a pane read for the first time is as it was drawn */
export function readSections(ed: EditorState, data: Record<string, unknown>, baseline = false): void {
  for (const section of editorSections()) {
    const values = sectionValues(section.id, data);
    if (!values) continue;
    const own = held(ed, section.id);
    if (baseline) {
      if (own.stored === undefined) own.stored = JSON.stringify(values);
      // Fields drawn since: what was edited stays
      own.values = { ...values, ...own.values };
    } else Object.assign(own.values, values);
  }
}

const changed = (ed: EditorState, id: string) => {
  const own = ed.sections[id];
  return !!own && own.stored !== undefined && JSON.stringify(own.values) !== own.stored;
};

export function sectionsDirty(ed: EditorState): boolean {
  return editorSections().some(section => changed(ed, section.id));
}

function problemOf(ed: EditorState, section: EditorSection, editable: boolean): string | undefined {
  try { return section.problem?.(sectionView(ed, section, editable)) || undefined; }
  catch (err) { console.warn(`midi-qol | editor pane "${section.id}": problem`, err); return undefined; }
}

export function sectionProblems(ed: EditorState): string[] {
  return editorSections().flatMap(section => changed(ed, section.id) ? problemOf(ed, section, true) ?? [] : []);
}

/** A pane's part: its template drawn here, so a pane that fails shows that and the editor goes on */
export async function sectionContext(ed: EditorState, id: string, editable: boolean): Promise<Record<string, unknown>> {
  const section = editorSections().find(s => s.id === id);
  if (!section) return { id, shown: false };
  const view = sectionView(ed, section, editable);
  try {
    const data = section.context ? await section.context(view) : {};
    if (!data) return { id, shown: false };
    const html = await foundry.applications.handlebars.renderTemplate(section.template, { ...data, values: view.values, editable, id });
    return { id, shown: true, label: game.i18n?.localize(section.label) ?? section.label, html, problem: changed(ed, id) ? problemOf(ed, section, editable) : undefined };
  } catch (err) {
    console.warn(`midi-qol | editor pane "${id}"`, err);
    return { id, shown: true, label: section.label, html: "", failed: game.i18n?.format("midi-qol.EntryEditor.Section.Failed", { error: (err as Error).message }) ?? (err as Error).message };
  }
}

/** Each changed pane's save; the updates they return, as one for the editor to make */
export async function saveSections(ed: EditorState): Promise<Record<string, unknown>> {
  const updates: Record<string, unknown> = {};
  for (const section of editorSections()) {
    if (!section.save || !changed(ed, section.id)) continue;
    const update = await section.save(sectionView(ed, section, true));
    if (update && typeof update === "object") Object.assign(updates, update);
    const own = ed.sections[section.id];
    own.stored = JSON.stringify(own.values);
  }
  return updates;
}
