/*
 * M9 (plan section 11, user 2026-11-29): one "Midi QOL Interactions" section in a placeable's config. A row of
 * toggles at its top (Hidden, Lock, Trap, Breakable...), one per part; a part's fields show only while its toggle is
 * on, and turning it off clears them, so a plain door shows one line. Parts keep their order (hidden 10, lock 20,
 * trap 25, breakable 30; access 15) whichever render hook adds its part first; a module's part takes its own order number.
 */

export const CONFIG_PARTS = { search: 10, access: 15, lock: 20, trap: 25, object: 30 } as const;

export interface ConfigPart {
  /** The part's fields (its own fieldset, no legend needed: the toggle names it) */
  fieldset: HTMLFieldSetElement;
  /** The toggle's label */
  label: string;
  /** Whether the part is in use now (its data is set) */
  on: boolean;
  /** Its toggle's tooltip */
  hint?: string;
}

/** The section in this config form: placed after the door settings on a wall, else at the end of the sheet's body (or of
 * `within`: an item sheet's details tab) */
function sectionOf(form: HTMLElement, within?: HTMLElement): HTMLFieldSetElement {
  const existing = form.querySelector<HTMLFieldSetElement>("fieldset[data-midi-interactions]");
  if (existing) return existing;
  const section = document.createElement("fieldset");
  section.dataset.midiInteractions = "true";
  section.className = "midi-qol-interactions";
  const legend = document.createElement("legend");
  legend.textContent = game.i18n?.localize("midi-qol.Interactions.Config.legend") ?? "Midi QOL Interactions";
  const toggles = document.createElement("div");
  toggles.className = "midi-qol-part-toggles";
  section.append(legend, toggles);
  const doorFieldset = Array.from(form.querySelectorAll("fieldset")).find(f => f.querySelector("[name='door']"));
  const body = within ?? form.querySelector(".tab[data-group='sheet']") ?? form.querySelector(".standard-form.scrollable") ?? form.querySelector(".scrollable");
  const footer = form.querySelector("footer.form-footer");
  if (doorFieldset) doorFieldset.after(section);
  else if (body) body.append(section);
  else if (footer) footer.before(section);
  else form.append(section);
  return section;
}

/** Empties a part's named fields (turned off: saved empty, so its data goes) */
function clearFields(fieldset: HTMLElement) {
  for (const el of Array.from(fieldset.querySelectorAll<HTMLElement & { name?: string, value?: unknown, checked?: boolean }>("[name]"))) {
    if (el instanceof HTMLInputElement && el.type === "checkbox") el.checked = false;
    else if (el instanceof HTMLSelectElement) el.value = "";
    else if (Array.isArray(el.value)) el.value = [];
    else el.value = "";
  }
}

/**
 * Puts a part in the section with its toggle, in order. Another module adds its own, or midi's lock and trap parts for
 * its holder (`MidiQOL.interactions.locks.configParts`):
 *   MidiQOL.interactions.config.addPart(form, MidiQOL.interactions.config.parts.lock, part, { within: detailsTab });
 */
export function addConfigPart(form: HTMLElement, order: number, part: ConfigPart, { within }: { within?: HTMLElement } = {}) {
  const section = sectionOf(form, within);
  const { fieldset } = part;
  fieldset.dataset.midiPartOrder = String(order);
  fieldset.classList.add("midi-qol-part");
  // The toggle's name heads the part, so an open part says what it is
  if (!fieldset.querySelector(":scope > legend")) {
    const legend = document.createElement("legend");
    legend.textContent = part.label;
    fieldset.prepend(legend);
  }
  fieldset.hidden = !part.on;
  const after = Array.from(section.querySelectorAll<HTMLFieldSetElement>(":scope > fieldset[data-midi-part-order]"))
    .find(other => Number(other.dataset.midiPartOrder) > order);
  if (after) after.before(fieldset);
  else section.append(fieldset);

  const toggles = section.querySelector<HTMLElement>(":scope > .midi-qol-part-toggles")!;
  const label = document.createElement("label");
  label.className = "checkbox";
  label.dataset.midiPartOrder = String(order);
  if (part.hint) label.dataset.tooltip = part.hint;
  const box = document.createElement("input");
  box.type = "checkbox";
  box.checked = part.on;
  box.dataset.midiPartToggle = String(order);
  box.addEventListener("change", () => {
    fieldset.hidden = !box.checked;
    if (!box.checked) clearFields(fieldset);
  });
  label.append(box, document.createTextNode(` ${part.label}`));
  const next = Array.from(toggles.children).find(other => Number((other as HTMLElement).dataset.midiPartOrder) > order);
  if (next) next.before(label);
  else toggles.append(label);
}

/** A compact row: one label, several labelled inputs side by side */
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

/** A status line under a part (what has happened to it), with an optional reset button */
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

/** The config's form (the app's root may be the form itself) */
export const configForm = (html: HTMLElement): HTMLElement | null => html.matches("form") ? html : html.querySelector("form");
