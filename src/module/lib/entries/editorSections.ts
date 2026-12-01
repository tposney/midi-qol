import { Registry } from "../../api/registry.js";
/*
 * Panes other modules add to the entry editor (MidiQOL.entries.registerEditorSection): a template drawn at the end of
 * the item view, with fields the editor's Save writes.
 *
 * A pane's inputs are named `<id>.<field>`: the editor reads them into the pane's `values` as they change, counts a
 * pane whose values differ from what it first drew as unsaved, and on Save hands them to `save`.
 *
 * Pure: no Foundry.
 */

/** What a pane is told about the open editor */
export interface EditorSectionView {
  /** The item open (an overlay drawn as the item it makes: that item, in memory); none for an effect on an actor */
  item: unknown;
  /** The document being edited: the item, one of its activities or effects */
  document: unknown;
  /** "item", "activity" or "effect" */
  home: string;
  /** An overlay open: the overlay item and its base */
  overlay?: { item: unknown, base?: unknown };
  editable: boolean;
  /** The pane's fields as edited (by field name, without the pane's id) */
  values: Record<string, unknown>;
}

/** What a pane's buttons get: the view, and the pane drawn again (after changing `values`) */
export interface EditorSectionHandle extends EditorSectionView {
  render(): void;
}

export interface EditorSection {
  /** Letters, digits, "-" and "_": the prefix of its inputs' names */
  id: string;
  label: string;
  /** A Handlebars template's path: drawn with what `context` returns, and `values`, `editable`, `id` */
  template: string;
  /** The template's data; nothing: the pane isn't drawn for what is open */
  context?(view: EditorSectionView): object | undefined | Promise<object | undefined>;
  /** What is wrong with the values as edited: shown, and Save waits */
  problem?(view: EditorSectionView): string | undefined;
  /**
   * The editor's Save, when the pane's values changed. An update it returns is the item's (the document's for an
   * effect on an actor), made by the editor: for an overlay that is how the change reaches the overlay.
   */
  save?(view: EditorSectionView): object | void | Promise<object | void>;
  /** Panes are listed higher priority first, then in the order registered (default 0) */
  priority?: number;
  /** Its buttons (`data-action`), by action name */
  actions?: Record<string, (event: Event, target: HTMLElement, handle: EditorSectionHandle) => void | Promise<void>>;
}

const sections = new Registry<EditorSection>();
const ID = /^[\w-]+$/;

export function registerEditorSection(section: EditorSection): void {
  if (!section || !ID.test(section.id ?? "")) throw new Error(`midi-qol | registerEditorSection: "${section?.id}" is not an id (letters, digits, - and _)`);
  if (typeof section.template !== "string" || !section.template) throw new Error(`midi-qol | registerEditorSection: "${section.id}" has no template`);
  sections.set(section.id, { ...section, label: section.label || section.id }, { priority: section.priority });
}

export function unregisterEditorSection(id: string): boolean {
  return sections.delete(id);
}

/** The registered panes, higher priority first, then in the order registered */
export function editorSections(): EditorSection[] {
  return sections.entries().map(entry => entry.value);
}

/** A form's data that is a pane's: its fields by name, the pane's id taken off */
export function sectionValues(id: string, data: Record<string, unknown>): Record<string, unknown> | undefined {
  const prefix = `${id}.`;
  const own = Object.entries(data).filter(([key]) => key.startsWith(prefix));
  return own.length ? Object.fromEntries(own.map(([key, value]) => [key.slice(prefix.length), value])) : undefined;
}
