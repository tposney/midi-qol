/*
 * The "Midi QOL Generic Actions" settings of a placeable or an item (a door's lock, trap, breakable, rules...): a window of
 * their own, opened from a button in the document's config. Each module registers its parts once; the window has a
 * tab per part that applies, its "Use" checkbox shows the part's fields, and turning it off clears them when saved.
 * A field drawn with a preset its document doesn't store sets `data-midi-preset` to that value: saved only when changed.
 *   MidiQOL.genericActions.config.registerPart("my-module.lock", { order: MidiQOL.genericActions.config.parts.lock,
 *     label: "Lock", applies: doc => doc instanceof TileDocument, build: doc => ({ fieldset, label: "Lock", on: true }) });
 */

export const CONFIG_PARTS = { search: 10, access: 15, lock: 20, trap: 25, object: 30, rules: 40 } as const;

export interface ConfigPart {
  /** The part's fields (its own fieldset, named for its document's data: saved with the window's form) */
  fieldset: HTMLFieldSetElement;
  /** The tab's label */
  label: string;
  /** Whether the part is in use now (its data is set) */
  on: boolean;
  /** What it is for (the tab's tooltip) */
  hint?: string;
  /** false: no "Use" checkbox, always shown (a part that is a view, an item's automation) */
  toggle?: boolean;
  /** The document its fields are saved to, when not the window's (a ground tile's lock: on its container item) */
  document?: foundry.abstract.Document.Any;
}

export interface ConfigPartDefinition {
  /** Its place among the tabs (CONFIG_PARTS) */
  order: number;
  /** Whether it is offered for this document (and this user) */
  applies(document: unknown): boolean;
  /** Whether the document's own sheet shows the settings button for it (else: wherever it applies) */
  button?(document: unknown): boolean;
  /** Its rules in words or as a form: an item sheet's Midi rules tab shows them, so the button there is for the other parts */
  rulesView?: boolean;
  /** Its fields for the document, built each time the window draws; none: not shown */
  build(document: unknown): ConfigPart | undefined | Promise<ConfigPart | undefined>;
}

const partDefinitions = new Map<string, ConfigPartDefinition>();

/**
 * A part for the settings window; the returned function takes it off again
 * @param id the part's id; registering it again replaces the part
 * @param definition its place among the tabs, the documents it applies to and how its fields are built
 */
export function registerConfigPart(id: string, definition: ConfigPartDefinition): () => void {
  partDefinitions.set(id, definition);
  return () => { partDefinitions.delete(id); };
}

/** The parts that apply to a document, in order */
export function configPartsFor(document: unknown): [string, ConfigPartDefinition][] {
  return [...partDefinitions].filter(([, definition]) => {
    try { return definition.applies(document); }
    catch (err) { console.warn(`midi-qol | config part`, err); return false; }
  }).sort(([, a], [, b]) => a.order - b.order);
}

/** Empties a part's named fields (turned off: saved empty, so its data goes) */
export function clearFields(fieldset: HTMLElement) {
  for (const el of Array.from(fieldset.querySelectorAll<HTMLElement & { name?: string, value?: unknown, checked?: boolean }>("[name]"))) {
    if (el instanceof HTMLInputElement && el.type === "checkbox") el.checked = false;
    else if (el instanceof HTMLSelectElement) el.value = "";
    else if (Array.isArray(el.value)) el.value = [];
    else el.value = "";
  }
}

/**
 * A compact row: one label, several labelled inputs side by side
 * @param label the row's label
 * @param cells the inputs, each alone or as [its caption, the input]
 */
export function compactRow(label: string, ...cells: (HTMLElement | [string, HTMLElement])[]): HTMLElement {
  const group = document.createElement("div");
  group.className = "form-group midi-qol-compact";
  const head = document.createElement("label");
  head.textContent = label;
  const fields = document.createElement("div");
  fields.className = "form-fields";
  for (const cell of cells) {
    if (Array.isArray(cell)) {
      const [text, input] = cell;
      const span = document.createElement("span");
      span.className = "midi-qol-cell";
      const caption = document.createElement("span");
      caption.textContent = text;
      span.append(caption, input);
      fields.append(span);
    } else fields.append(cell);
  }
  group.append(head, fields);
  return group;
}

/**
 * A status line under a part (what has happened to it), with an optional reset button
 * @param text the line's text
 * @param reset the reset button's label and what a click on it does
 */
export function statusLine(text: string, reset?: { label: string, onClick: () => unknown }): HTMLElement {
  const line = document.createElement("p");
  line.className = "hint midi-qol-status";
  line.textContent = text;
  if (reset) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "inline-control";
    button.textContent = reset.label;
    button.addEventListener("click", event => { event.preventDefault(); void reset.onClick(); });
    line.append(" ", button);
  }
  return line;
}

export const numberInput = (name: string, value: unknown, placeholder = "") => {
  const input = document.createElement("input");
  Object.assign(input, { type: "number", name, min: "0", step: "1", value: typeof value === "number" ? String(value) : "", placeholder });
  return input;
};
export const textInput = (name: string, value: unknown, placeholder = "") => {
  const input = document.createElement("input");
  Object.assign(input, { type: "text", name, value: typeof value === "string" ? value : "", placeholder });
  return input;
};
export const checkInput = (name: string, value: unknown) => {
  const input = document.createElement("input");
  Object.assign(input, { type: "checkbox", name, checked: !!value });
  return input;
};


/**
 * Whether an application is one of a document's own sheets that midi adds to (its settings button, its rules in
 * words...): a sheet registered for the document's type (the system's, a module's: whichever is its default or was
 * opened beside it), not another window about the document. A sheet class that wants none of midi's additions says
 * `static midiQolAdditions = false`.
 * @param app the application asked about
 * @param document the document it may be a sheet of
 */
export function isOwnSheet(app: unknown, document: unknown): boolean {
  if (!app || typeof app !== "object" || !(document instanceof foundry.abstract.Document)) return false;
  if ((app.constructor as { midiQolAdditions?: unknown }).midiQolAdditions === false) return false;
  if (app === (document as { sheet?: unknown }).sheet) return true;
  const type = (document as { type?: string }).type ?? "base";
  const registered = (CONFIG as unknown as Record<string, { sheetClasses?: Record<string, Record<string, { cls: abstract new (...args: never[]) => unknown }>> } | undefined>)[document.documentName]?.sheetClasses?.[type] ?? {};
  return Object.values(registered).some(sheet => app instanceof sheet.cls);
}
