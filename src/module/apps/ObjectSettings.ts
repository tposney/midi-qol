import { i18n } from "../../midi-qol.js";
import { rulesTabFor } from "./rulesSummary.js";
import { clearFields, configPartsFor, isOwnSheet, type ConfigPart } from "../services/genericActions/configSection.js";

/*
 * A document's Midi QOL Generic Actions settings (configSection.ts): a tab per registered part, each with its "Use"
 * checkbox, saved to the document by the window's own Save. Opened from the button midi adds to the document's config
 * (or a part's own way in: an item's first rule, from its sheet's header menu).
 */

const { ApplicationV2 } = foundry.applications.api;

/** A document, or an activity (its rules) */
type Settable = { uuid: string, name?: string | null, documentName?: string, item?: { uuid?: string | null } | null, update(changes: object): Promise<unknown> };

export class ObjectSettings extends ApplicationV2 {
  static DEFAULT_OPTIONS = {
    tag: "form",
    classes: ["midi-qol", "midi-qol-object-settings"],
    window: { icon: "fa-solid fa-sliders", resizable: true, contentClasses: ["standard-form"] },
    position: { width: 560, height: "auto" as const },
    form: { handler: saveSettings, submitOnChange: false, closeOnSubmit: true }
  };

  static #open = new Map<string, ObjectSettings>();

  /** The document's window, opened (or brought up) */
  static open(document: Settable, tab?: string): ObjectSettings {
    const app = ObjectSettings.#open.get(document.uuid) ?? new ObjectSettings(document);
    if (tab) app.#tab = tab;
    void app.render({ force: true });
    return app;
  }

  readonly document: Settable;
  #tab: string | undefined;
  #hooks: [`update${foundry.abstract.Document.Type}`, number][] = [];
  /** The parts whose fields save to another document: their fieldset, that document */
  partDocuments = new Map<HTMLElement, Settable>();
  /** The documents shown (the window's and its parts'): any of them changing redraws it */
  #shown = new Set<string>();

  constructor(document: Settable) {
    super({ id: `midi-qol-object-settings-${document.uuid.replace(/\./g, "-")}` });
    this.document = document;
    ObjectSettings.#open.set(document.uuid, this);
  }

  get title(): string {
    const doc = this.document as Settable & { documentName?: string };
    const name = doc.name || i18n(`DOCUMENT.${doc.documentName ?? ""}`);
    return `${i18n("midi-qol.GenericActions.Config.legend")}: ${name}`;
  }

  async _renderHTML(): Promise<HTMLElement> {
    const parts: (ConfigPart & { id: string, order: number })[] = [];
    for (const [id, definition] of configPartsFor(this.document)) {
      try {
        const part = await definition.build(this.document);
        if (part) parts.push({ ...part, id, order: definition.order });
      } catch (err) { console.warn(`midi-qol | config part ${id}`, err); }
    }
    if (!parts.some(p => p.id === this.#tab)) this.#tab = (parts.find(p => p.on) ?? parts[0])?.id;
    this.partDocuments = new Map(parts.filter(p => p.document).map(p => [p.fieldset, p.document as unknown as Settable]));
    // An activity changes with its item
    this.#shown = new Set([this.document.uuid, ...(this.document.item?.uuid ? [this.document.item.uuid] : []), ...[...this.partDocuments.values()].map(d => d.uuid)]);
    this.#watch([this.document, ...this.partDocuments.values()]);
    const root = document.createElement("div");
    const nav = document.createElement("nav");
    nav.className = "sheet-tabs tabs midi-qol-part-tabs";
    const section = document.createElement("section");
    section.className = "midi-qol-generic-actions scrollable";
    section.dataset.midiGenericActions = "true";
    const panels = new Map<string, HTMLElement>();
    const show = (id: string) => {
      this.#tab = id;
      for (const [key, panel] of panels) panel.classList.toggle("active", key === id);
      for (const link of Array.from(nav.children)) link.classList.toggle("active", (link as HTMLElement).dataset.tab === id);
    };
    for (const part of parts) {
      const link = document.createElement("a");
      link.className = "item";
      link.dataset.tab = part.id;
      link.textContent = part.label;
      if (part.hint) link.dataset.tooltip = part.hint;
      link.classList.toggle("midi-qol-part-on", part.on);
      link.addEventListener("click", event => { event.preventDefault(); show(part.id); });
      nav.append(link);

      const panel = document.createElement("div");
      panel.className = "tab midi-qol-part-panel";
      panel.dataset.tab = part.id;
      const { fieldset } = part;
      fieldset.classList.add("midi-qol-part");
      fieldset.dataset.midiPartOrder = String(part.order);
      fieldset.hidden = !part.on;
      const use = document.createElement("label");
      use.className = "checkbox midi-qol-part-use";
      const box = document.createElement("input");
      box.type = "checkbox";
      box.checked = part.on;
      box.dataset.midiPartToggle = String(part.order);
      box.addEventListener("change", () => {
        fieldset.hidden = !box.checked;
        link.classList.toggle("midi-qol-part-on", box.checked);
        if (!box.checked) clearFields(fieldset);
      });
      use.append(box, document.createTextNode(` ${i18n("midi-qol.GenericActions.Config.use").replace("{part}", part.label)}`));
      if (part.hint) panel.append(Object.assign(document.createElement("p"), { className: "hint", textContent: part.hint }));
      if (part.toggle !== false) panel.prepend(use);
      else fieldset.hidden = false;
      panel.append(fieldset);
      panels.set(part.id, panel);
      section.append(panel);
    }
    const footer = document.createElement("footer");
    footer.className = "form-footer";
    const save = document.createElement("button");
    save.type = "submit";
    save.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> ${i18n("SETTINGS.Save")}`;
    footer.append(save);
    root.append(nav, section, footer);
    if (this.#tab) show(this.#tab);
    return root;
  }

  _replaceHTML(result: HTMLElement, content: HTMLElement) {
    // Drawn again (a document changed): the panel stays where the reader had scrolled it
    const scrolled = content.querySelector<HTMLElement>("section.midi-qol-generic-actions")?.scrollTop ?? 0;
    content.replaceChildren(...Array.from(result.childNodes));
    const section = content.querySelector<HTMLElement>("section.midi-qol-generic-actions");
    if (section) section.scrollTop = scrolled;
  }

  /** Drawn again when a document it shows changes (a status line's Repair, another user's save) */
  #watch(documents: Settable[]) {
    for (const name of new Set(documents.map(d => (d.documentName ?? "Item") as foundry.abstract.Document.Type))) {
      const hook = `update${name}` as const;
      if (this.#hooks.some(([watched]) => watched === hook)) continue;
      // A part that saves by itself and draws itself again (rules: `midiQolPart` on its update) leaves the others' unsaved fields alone
      const id = Hooks.on(hook, (doc: { uuid?: string | null }, _changes: unknown, options: object, userId: string) => {
        if ("midiQolPart" in options && options.midiQolPart && userId === game.user?.id) return;
        if (this.rendered && this.#shown.has(doc.uuid ?? "")) void this.render();
      });
      this.#hooks.push([hook, id]);
    }
  }

  _onClose(options: object) {
    super._onClose(options as never);
    for (const [hook, id] of this.#hooks) Hooks.off(hook, id);
    this.#hooks = [];
    ObjectSettings.#open.delete(this.document.uuid);
  }
}

/** The window's Save: its fields to the document */
/** The window's Save: its fields to the document, a part's that saves elsewhere to its own document */
async function saveSettings(this: ObjectSettings, _event: Event, form: HTMLFormElement, formData: { object: Record<string, unknown> }) {
  const own = { ...formData.object };
  // A field showing a preset it doesn't store (data-midi-preset: the value drawn) is saved only when changed
  for (const el of Array.from(form.querySelectorAll<HTMLInputElement | HTMLSelectElement>("[data-midi-preset]"))) {
    if (el.name && el.value === el.dataset.midiPreset) delete own[el.name];
  }
  for (const [fieldset, document] of this.partDocuments) {
    const names = new Set(Array.from(fieldset.querySelectorAll<HTMLElement & { name?: string }>("[name]")).map(el => el.name ?? ""));
    const changes = Object.fromEntries(Object.entries(own).filter(([key]) => names.has(key)));
    for (const key of Object.keys(changes)) delete own[key];
    if (Object.keys(changes).length) await document.update(changes);
  }
  if (Object.keys(own).length) await this.document.update(own);
}

/** Where the button goes in a config: after a wall's door settings, under an item's description, else the end of the body */
function placeButton(html: HTMLElement, row: HTMLElement) {
  const doorFieldset = Array.from(html.querySelectorAll("fieldset")).find(f => f.querySelector("[name='door']"));
  if (doorFieldset) return doorFieldset.after(row);
  const descriptions = html.querySelector(".tab[data-tab='description'] .item-descriptions");
  if (descriptions) return descriptions.after(row);
  const body = html.querySelector(".tab[data-tab='details']") ?? html.querySelector(".tab[data-group='sheet']") ?? html.querySelector(".standard-form.scrollable")
    ?? html.querySelector(".scrollable");
  const footer = html.querySelector("footer.form-footer");
  if (body) body.append(row);
  else if (footer) footer.before(row);
  else html.append(row);
}

/** A document sheet whose document has parts: the button opening its settings, with the parts in use beside it */
function onRenderDocumentSheet(app: { document?: unknown }, html: HTMLElement) {
  const doc = app.document as Settable | undefined;
  // Only the document's own config (a wall's, an item's sheet), not another window about it
  if (!doc?.uuid || !isOwnSheet(app, doc) || html.querySelector("[data-midi-object-settings]")) return;
  // A sheet with a Midi rules tab shows the rules there: the button, in that tab, is for its other parts (a lock, an overlay)
  const rulesTab = rulesTabFor(app, doc);
  const parts = configPartsFor(doc).filter(([, definition]) => (definition.button?.(doc) ?? true) && !(rulesTab && definition.rulesView));
  if (!parts.length) return;
  const row = document.createElement("div");
  row.className = "form-group midi-qol-object-settings-row";
  row.dataset.midiObjectSettings = "true";
  const label = document.createElement("label");
  label.textContent = i18n("midi-qol.GenericActions.Config.legend");
  const fields = document.createElement("div");
  fields.className = "form-fields";
  const button = document.createElement("button");
  button.type = "button";
  button.innerHTML = `<i class="fa-solid fa-sliders"></i> ${i18n("midi-qol.GenericActions.Config.open")}`;
  button.addEventListener("click", event => { event.preventDefault(); ObjectSettings.open(doc); });
  const inUse = document.createElement("span");
  inUse.className = "hint";
  fields.append(button, inUse);
  row.append(label, fields);
  if (rulesTab) rulesTab.append(row);
  else placeButton(html, row);
  void (async () => {
    const on: string[] = [];
    for (const [, definition] of parts) {
      try { const part = await definition.build(doc); if (part?.on) on.push(part.label); } catch { /* shown in the window */ }
    }
    inUse.textContent = on.join(", ");
  })();
}

export function registerObjectSettings() {
  Hooks.on("renderDocumentSheetV2", (app: { document?: unknown }, html: HTMLElement) => onRenderDocumentSheet(app, html));
}
