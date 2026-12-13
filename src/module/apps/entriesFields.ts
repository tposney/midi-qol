import { i18n } from "../../midi-qol.js";
import { fits, isShaped, readsItself, recordList, shaped } from "../lib/entries/modelFields.js";
import { creatureLabel } from "../lib/entries/creatureWords.js";
import { formatRuleText } from "../lib/entries/ruleText.js";

/*
 * The entries form's inputs: a schema's fields drawn as form groups for a stored object, each input tagged with where
 * its value is stored (`data-entries-at`, the path in the list) and which field reads it (`data-entries-field`), and
 * read back by that field. The inputs belong to no form (`form` names one that doesn't exist), so a host sheet's own
 * submit never sees them.
 */

export type Field = foundry.data.fields.DataField.Any;

export type Fields = foundry.data.fields.DataSchema;

export type Obj = Record<string, unknown>;

export interface OwnChoice { kind?: string, id: string, label?: string }

export const NO_FORM = "midi-qol-entries";

export const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);

export const say = (key: string, data?: Record<string, string>) => data ? game.i18n?.format(key, data) ?? key : i18n(key);

export const has = (key: string) => !!game.i18n?.has(key);

export const empty = (v: unknown) => v === undefined || v === null || v === "" || (typeof v === "number" && Number.isNaN(v))
  || (Array.isArray(v) && !v.length) || (isObj(v) && !Object.keys(v).length);

export const esc = (text: string) => foundry.utils.escapeHTML(text);

/** The object or list at a path in the entries ("2.do.0.then.1") */
export function at(root: unknown, path: string): unknown {
  let here = root;
  for (const key of path ? path.split(".") : []) here = Array.isArray(here) ? here[Number(key)] : isObj(here) ? here[key] : undefined;
  return here;
}

/** One group's inputs: where their value is stored and which field reads it */
export function tag(element: Element, data: Record<string, string>) {
  const inputs = element.matches("[name]") ? [element] : Array.from(element.querySelectorAll("[name]"));
  for (const input of inputs) {
    input.setAttribute("form", NO_FORM);
    if (input instanceof HTMLElement) Object.assign(input.dataset, data);
  }
}

export function jsonGroup(label: string, value: unknown, data: Record<string, string>): HTMLElement {
  const group = foundry.applications.fields.createFormGroup({
    label: i18n(label), input: foundry.applications.fields.createTextareaInput({ name: `${NO_FORM}.json`, value: formatRuleText(value) })
  });
  tag(group, { ...data, entriesJson: "1" });
  return group;
}

/** The rule's own choice a field offers, when it is of the field's kind */
export function ownChoiceOption(field: Field, own: OwnChoice | undefined): Record<string, string> {
  const kind = readsItself(field) ? field.extra.choiceKind : undefined;
  if (!kind || !own || own.kind !== kind) return {};
  const name = own.label ?? own.id;
  return kind === "targets" ? { [own.id]: creatureLabel("choice", { name }) } : { [`@choices.${own.id}`]: say("midi-qol.EntryEditor.Chosen", { name }) };
}

export const asElement = (input: HTMLElement | HTMLElement[] | HTMLCollection): HTMLElement => {
  if (input instanceof HTMLElement) return input;
  const div = document.createElement("div");
  div.append(...Array.from(input));
  return div;
};

/** A schema's form groups for a stored object; a value its field can't show is edited as JSON */
export function groupsOf(fields: Fields, source: Obj, where: string, prefix: string, own: OwnChoice | undefined): HTMLElement[] {
  const groups: HTMLElement[] = [];
  for (const [name, declared] of Object.entries(fields)) {
    const value = source[name];
    const key = `${prefix}${name}`;
    const field = shaped(declared, value);
    const label = field.label || declared.label || name;
    if (!fits(field, value)) { groups.push(jsonGroup(label, value, { entriesAt: where, entriesField: key })); continue; }
    if (field instanceof foundry.data.fields.SchemaField) {
      const set = fieldset("midi-qol-entries-sub", esc(i18n(label)));
      set.append(...groupsOf(field.fields, isObj(value) ? value : {}, where, `${key}.`, own));
      groups.push(foldUnlessSet(set, value));
      continue;
    }
    // A list of records (an examine's results): each its fields, added and removed
    const records = recordList(field);
    if (records) {
      const set = fieldset("midi-qol-entries-sub", `${esc(i18n(label))}${button("addItem", "fa-plus", { at: where, key }, "midi-qol.Entries.Form.AddItem")}`);
      (Array.isArray(value) ? value : []).forEach((record, k) => {
        const one = fieldset("midi-qol-entries-item", button("removeItem", "fa-trash", { at: where, key, item: String(k) }, "midi-qol.Entries.Form.Remove"));
        one.append(...groupsOf(records.fields, isObj(record) ? record : {}, where, `${key}.${k}.`, own));
        set.append(one);
      });
      groups.push(foldUnlessSet(set, value));
      continue;
    }
    groups.push(foundry.applications.fields.createFormGroup({ label: i18n(label), input: inputFor(field, value, where, key, own) }));
  }
  return groups;
}

/** A field's own input for a stored value, saved by the form */
export function inputFor(field: Field, value: unknown, where: string, key: string, own: OwnChoice | undefined): HTMLElement {
  const extra = ownChoiceOption(field, own);
  // A rule's own choice is offered beside the field's choices (midi's fields read their extra choices from `choices`)
  const input = asElement(readsItself(field) && Object.keys(extra).length
    ? withChoices(field, extra, () => field.toInput({ name: `${NO_FORM}.${key}`, value }))
    : field.toInput({ name: `${NO_FORM}.${key}`, value }));
  tag(input, { entriesAt: where, entriesField: key });
  return input;
}

/** Draws a midi field with more choices than its own, for this input only */
export function withChoices<T>(field: { extra: { choices?: () => Record<string, string> } }, more: Record<string, string>, draw: () => T): T {
  const own = field.extra.choices;
  field.extra.choices = () => ({ ...own?.(), ...more });
  try { return draw(); } finally { field.extra.choices = own; }
}

export const button = (action: string, icon: string, data: Record<string, string>, tooltip: string) =>
  `<button type="button" class="unbutton control-button" data-entries-action="${action}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")} data-tooltip="${tooltip}" aria-label="${esc(i18n(tooltip))}"><i class="fa-solid ${icon}" inert></i></button>`;

export const moveButtons = (action: string, data: Record<string, string>) =>
  button(action, "fa-arrow-up", { ...data, dir: "-1" }, "midi-qol.Entries.Form.Up") + button(action, "fa-arrow-down", { ...data, dir: "1" }, "midi-qol.Entries.Form.Down");

/** Whether a stored value holds anything (an object: any of its values) */
export const hasValue = (value: unknown): boolean => value !== undefined && value !== null && value !== "" && value !== false
  && !(Array.isArray(value) && !value.length) && !(isObj(value) && !Object.values(value).some(hasValue));

/** A section with nothing stored, folded under its heading (a chevron opens it) */
export function foldUnlessSet(set: HTMLFieldSetElement, value: unknown): HTMLFieldSetElement {
  if (hasValue(value)) return set;
  set.classList.add("midi-qol-entries-folded");
  const legend = set.querySelector(":scope > legend");
  const toggle = document.createElement("a");
  toggle.className = "midi-qol-entries-fold";
  toggle.innerHTML = `<i class="fa-solid fa-chevron-right"></i>`;
  toggle.addEventListener("click", event => {
    event.preventDefault();
    const folded = set.classList.toggle("midi-qol-entries-folded");
    toggle.innerHTML = `<i class="fa-solid fa-chevron-${folded ? "right" : "down"}"></i>`;
  });
  legend?.prepend(toggle);
  return set;
}

export function fieldset(className: string, legend: string): HTMLFieldSetElement {
  const set = document.createElement("fieldset");
  set.className = className;
  set.innerHTML = `<legend>${legend}</legend>`;
  return set;
}

export function readInput(input: Element): unknown {
  if (input instanceof HTMLInputElement && input.type === "checkbox") return input.checked;
  if (input instanceof HTMLSelectElement && input.multiple) return Array.from(input.selectedOptions).map(o => o.value);
  const value: unknown = "value" in input ? input.value : undefined;
  return value instanceof Set ? Array.from(value) : value;
}

/** The field a path names in a stored object's fields ("near.within"), drawn for the value stored there */
export function fieldAt(fields: Fields | undefined, key: string, stored: Obj): Field | undefined {
  let field: Field | undefined;
  let within: Fields | undefined = fields;
  let value: unknown = stored;
  for (const part of key.split(".")) {
    value = isObj(value) ? value[part] : Array.isArray(value) ? value[Number(part)] : undefined;
    // An index into a list of records: its element's fields read the rest
    const records = field ? recordList(field) : undefined;
    if (records && /^\d+$/.test(part)) { field = records; within = records.fields; continue; }
    const declared = within?.[part];
    field = declared ? shaped(declared, value) : undefined;
    within = field instanceof foundry.data.fields.SchemaField ? field.fields : undefined;
  }
  return field;
}

/** A submitted value read by its field */
export function readBy(field: Field | undefined, raw: unknown): unknown {
  if (!field) return raw;
  if (readsItself(field)) return field.read(raw);
  if (field instanceof foundry.data.fields.SetField) return [raw ?? []].flat().map(String).filter(Boolean);
  const value: unknown = field.clean(raw);
  return value instanceof Set ? Array.from(value) : value;
}

/** Sets or removes a value by path; a parent left empty goes too */
export function store(target: Obj, key: string, value: unknown) {
  if (!empty(value)) return void foundry.utils.setProperty(target, key, value);
  const parts = key.split(".");
  const chain: (Obj | unknown[])[] = [target];
  for (const part of parts.slice(0, -1)) {
    const here = chain[chain.length - 1];
    const next: unknown = Array.isArray(here) ? here[Number(part)] : here[part];
    if (!isObj(next) && !Array.isArray(next)) return;
    chain.push(next);
  }
  const last = chain[chain.length - 1];
  // An element of a list is removed by its own button, never by a blank
  if (Array.isArray(last)) return;
  delete last[parts[parts.length - 1]];
  // An object left empty goes too; a record in a list keeps its place
  for (let n = parts.length - 2; n >= 0; n--) {
    const child = chain[n + 1], parent = chain[n];
    if (Array.isArray(child) || Array.isArray(parent) || Object.keys(child).length) break;
    delete parent[parts[n]];
  }
}

/**
 * An action's field groups with those named in `more` under a "More" fold: open when one of them is set, or while
 * opened by hand (`opened`: the folds the reader opened, by where their action is; the form's own, kept over redraws)
 */
export function withMore(fields: Fields, source: Obj, where: string, own: OwnChoice | undefined, more: ReadonlySet<string>, opened: Set<string>): HTMLElement[] {
  const names = Object.keys(fields);
  const seldom = names.filter(name => more.has(name));
  if (!seldom.length) return groupsOf(fields, source, where, "", own);
  const pick = (list: string[]) => Object.fromEntries(list.map(name => [name, fields[name]]));
  const fold = document.createElement("details");
  fold.className = "midi-qol-entries-more";
  fold.open = opened.has(where) || seldom.some(name => hasValue(source[name]));
  fold.innerHTML = `<summary>${esc(i18n("midi-qol.Entries.Form.More"))}</summary>`;
  fold.addEventListener("toggle", () => { if (fold.open) opened.add(where); else opened.delete(where); });
  fold.append(...groupsOf(pick(seldom), source, where, "", own));
  return [...groupsOf(pick(names.filter(name => !more.has(name))), source, where, "", own), fold];
}
