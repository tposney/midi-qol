import { i18n } from "../../midi-qol.js";
import { actorItemUsesChoices, setEditedItem } from "../lib/entries/actionModels.js";
import { actionModel, actionLabel, registeredActionKeys, registeredEvents } from "../lib/entries/engine.js";
import { isShaped, modelFields, readsItself } from "../lib/entries/modelFields.js";
import { creatureLabel } from "../lib/entries/creatureWords.js";
import { verbTerms } from "../lib/entries/editorServices.js";
import type { Entry, EntryHome } from "../lib/entries/types.js";
import { ConditionEditor } from "./ConditionEditor.js";
import { ConditionBuilder } from "./ConditionBuilder.js";

/*
 * A document's entries edited in place, drawn from data models: the entry's own fields (entryFields) and each action's
 * model (actionModels.ts). Host-independent: `get` reads the stored list, `set` saves the whole list (the host's sheet
 * then draws again). Its inputs belong to no form (`form` names a form that doesn't exist), so the host sheet's own
 * submit never sees them; a change is read by the field it came from and saved at once. A value no field can show
 * (another shape, an action with no model) is edited as JSON; keys a model doesn't name are kept.
 */

export interface EntriesHost {
  /** The stored list (the host's source data) */
  get(): unknown;
  set(entries: Entry[]): Promise<unknown>;
  home: EntryHome;
  /** The activities and effects of the item edited (activity and effect fields' choices) */
  activities?: { id: string, name?: string }[];
  effects?: { id: string, name?: string }[];
  /** The document a condition's builder reads its data from */
  conditionParent?: Actor.Implementation | Item.Implementation | null;
  /** One rule shown (an editor's pane): no buttons adding, removing or moving rules */
  single?: boolean;
  /** The input to focus once drawn: a stored value's place (`at`, `field`), or an action's type (`type`: its path) */
  focus?: { at?: string, field?: string, type?: string };
  /** What the rules are on (the condition builder's title) */
  label?: string;
  /** The actor whose items item fields offer (the edited item's owner) */
  actor?: Actor.Implementation | null;
}

type Field = foundry.data.fields.DataField.Any;
type Fields = foundry.data.fields.DataSchema;
type Obj = Record<string, unknown>;
interface OwnChoice { kind?: string, id: string, label?: string }

const NO_FORM = "midi-qol-entries";
/** Actions whose then / else run on their result */
const BRANCHING = new Set(["save", "check", "use", "tally", "ask", "grantAttacks", "move", "opportunityAttack", "retarget"]);
const CHOICE_KINDS = ["option", "damageType", "ability", "skill", "creatureType", "number", "allocate", "targets", "conditions"];
const isObj = (v: unknown): v is Obj => !!v && typeof v === "object" && !Array.isArray(v);
const say = (key: string, data?: Record<string, string>) => data ? game.i18n?.format(key, data) ?? key : i18n(key);
const has = (key: string) => !!game.i18n?.has(key);
const empty = (v: unknown) => v === undefined || v === null || v === "" || (typeof v === "number" && Number.isNaN(v))
  || (Array.isArray(v) && !v.length) || (isObj(v) && !Object.keys(v).length);
const esc = (text: string) => foundry.utils.escapeHTML(text);

let entrySchema: Fields | undefined;
/** The fields of an entry itself */
function entryFields(): Fields {
  if (entrySchema) return entrySchema;
  const f = foundry.data.fields;
  const { FormulaField, ListField, ManyField, SelectField, ConditionField } = modelFields();
  const opt = { required: false, blank: true } as const;
  const F = (key: string) => `midi-qol.EntryEditor.Field.${key}`;
  const words = (prefix: string, values: string[]) => () => Object.fromEntries(values.map(v => [v, has(`midi-qol.EntryEditor.${prefix}.${v}`) ? say(`midi-qol.EntryEditor.${prefix}.${v}`) : v]));
  const group = (label: string, fields: Fields) => new f.SchemaField(fields, { required: false, label });
  const events = () => Object.fromEntries(registeredEvents().map(e => [e.id, { label: e.label, group: say(`midi-qol.Entries.EventGroup.${e.group ?? "other"}`) }]));
  entrySchema = {
    label: new f.StringField({ ...opt, label: F("label") }),
    description: new f.StringField({ ...opt, label: "midi-qol.Entries.Form.Description" }),
    on: new f.SetField(new f.StringField({ blank: false, choices: events }), { required: false, label: F("on") }),
    who: group(F("who"), whoFields()),
    if: new ConditionField({ ...opt, label: F("if") }),
    choose: group(F("choose"), {
      kind: new SelectField({ ...opt, label: "midi-qol.EntryEditor.Choice.kind" }, { choices: words("ChoiceKind", CHOICE_KINDS) }),
      label: new f.StringField({ ...opt, label: F("label") }),
      options: new ListField({ ...opt, label: "midi-qol.EntryEditor.Choice.options" }),
      from: new ListField({ ...opt, label: "midi-qol.EntryEditor.Choice.from" }),
      min: new f.NumberField({ required: false, nullable: true, label: "midi-qol.EntryEditor.Choice.min" }),
      max: new FormulaField({ ...opt, label: "midi-qol.EntryEditor.Choice.max" }, { numeric: true }),
      total: new FormulaField({ ...opt, label: "midi-qol.Entries.Form.ChoiceTotal" }),
      keep: group("midi-qol.EntryEditor.Choice.keep", { per: new SelectField({ ...opt, label: "midi-qol.Entries.Form.LimitPer" }, { choices: words("Limit", ["turn", "round"]) }) }),
      if: new ConditionField({ ...opt, label: F("if") })
    }),
    offer: new SelectField({ ...opt, label: F("offer") }, { choices: words("Offer", ["always", "ask", "reaction", "toggle", "casting"]) }),
    activity: new SelectField({ ...opt, label: F("activity") }, { choices: () => Object.fromEntries(currentActivities.map(a => [a.id, a.name || a.id])) }),
    cost: group(F("cost"), {
      amount: new FormulaField({ ...opt, label: F("costAmount") }, { numeric: true }),
      from: new ManyField({ ...opt, label: "midi-qol.Entries.Form.CostFrom" }, { choices: actorItemUsesChoices, list: true }),
      label: new f.StringField({ ...opt, label: F("label") })
    }),
    limit: group(F("limit"), {
      per: new SelectField({ ...opt, label: "midi-qol.Entries.Form.LimitPer" }, { choices: words("Limit", ["turn", "round", "use", "effect", "day", "total"]) }),
      max: new f.NumberField({ required: false, nullable: true, integer: true, min: 1, label: "midi-qol.Entries.Form.LimitMax" })
    }),
    group: new f.StringField({ ...opt, label: F("group") }),
    groupLimit: new FormulaField({ ...opt, label: F("groupLimit") }, { numeric: true }),
    stacks: new f.BooleanField({ required: false, label: F("stacks") }),
    id: new f.StringField({ ...opt, label: F("id") })
  };
  return entrySchema;
}

let whoSchema: Fields | undefined;
/** One who: whose events (this use, self, origin) or someone near */
function whoFields(): Fields {
  if (whoSchema) return whoSchema;
  const { FormulaField, SelectField, ConditionField } = modelFields();
  const opt = { required: false, blank: true } as const;
  const who = (v: string) => has(`midi-qol.Creature.${v}.who`) ? say(`midi-qol.Creature.${v}.who`) : creatureLabel(v);
  whoSchema = {
    is: new SelectField({ ...opt, label: "midi-qol.EntryEditor.Field.who" }, { choices: () => Object.fromEntries(["this", "self", "origin", "near"].map(v => [v, who(v)])) }),
    within: new FormulaField({ ...opt, label: "midi-qol.EntryEditor.Field.within" }, { numeric: true }),
    of: new SelectField({ ...opt, label: "midi-qol.EntryEditor.Field.of" }, { choices: () => ({ self: creatureLabel("self"), origin: creatureLabel("origin") }) }),
    filter: new ConditionField({ ...opt, label: "midi-qol.EntryEditor.Field.filter" })
  };
  return whoSchema;
}

let currentActivities: { id: string, name?: string }[] = [];

let conditionField: Field | undefined;
const ifField = (): Field => conditionField ??= new (modelFields().ConditionField)({ required: false, blank: true, label: "midi-qol.EntryEditor.Field.if" });

/** An action's fields: its model's, and the condition every action may have (before its label, else last) */
function actionFields(type: unknown): Fields | undefined {
  const model = typeof type === "string" ? actionModel(type).model : undefined;
  if (!model) return undefined;
  const own = Object.entries(model.schema.fields);
  const at = own.findIndex(([name]) => name === "label");
  const fields: [string, Field][] = at < 0 ? [...own, ["if", ifField()]] : [...own.slice(0, at), ["if", ifField()], ...own.slice(at)];
  return Object.fromEntries(fields);
}

/** A list field whose elements are records: their schema */
function recordList(field: Field): foundry.data.fields.SchemaField.Any | undefined {
  return field instanceof foundry.data.fields.ArrayField && field.element instanceof foundry.data.fields.SchemaField ? field.element : undefined;
}

/** The field to draw for a stored value: the field, or the one it is drawn as for a value of another shape */
const shaped = (field: Field, value: unknown): Field => (isShaped(field) ? field.shapeOf(value) : undefined) ?? field;

/** Whether a stored value is one the field's input can show */
function fits(field: Field, value: unknown): boolean {
  if (value === undefined) return true;
  if (readsItself(field)) return field.fits(value);
  if (field instanceof foundry.data.fields.SchemaField) return isObj(value);
  if (recordList(field)) return Array.isArray(value) && value.every(isObj);
  if (field instanceof foundry.data.fields.SetField) return Array.isArray(value) && value.every(v => typeof v === "string");
  if (field instanceof foundry.data.fields.BooleanField) return typeof value === "boolean";
  if (field instanceof foundry.data.fields.NumberField) return typeof value === "number";
  if (field instanceof foundry.data.fields.StringField) return typeof value === "string";
  return false;
}

/** The object or list at a path in the entries ("2.do.0.then.1") */
function at(root: unknown, path: string): unknown {
  let here = root;
  for (const key of path ? path.split(".") : []) here = Array.isArray(here) ? here[Number(key)] : isObj(here) ? here[key] : undefined;
  return here;
}

/** One group's inputs: where their value is stored and which field reads it */
function tag(element: Element, data: Record<string, string>) {
  const inputs = element.matches("[name]") ? [element] : Array.from(element.querySelectorAll("[name]"));
  for (const input of inputs) {
    input.setAttribute("form", NO_FORM);
    if (input instanceof HTMLElement) Object.assign(input.dataset, data);
  }
}

function jsonGroup(label: string, value: unknown, data: Record<string, string>): HTMLElement {
  const group = foundry.applications.fields.createFormGroup({
    label: i18n(label), input: foundry.applications.fields.createTextareaInput({ name: `${NO_FORM}.json`, value: JSON.stringify(value, null, 1) })
  });
  tag(group, { ...data, entriesJson: "1" });
  return group;
}

/** The rule's own choice a field offers, when it is of the field's kind */
function ownChoiceOption(field: Field, own: OwnChoice | undefined): Record<string, string> {
  const kind = readsItself(field) ? field.extra.choiceKind : undefined;
  if (!kind || !own || own.kind !== kind) return {};
  const name = own.label ?? own.id;
  return kind === "targets" ? { [own.id]: creatureLabel("choice", { name }) } : { [`@choices.${own.id}`]: say("midi-qol.EntryEditor.Chosen", { name }) };
}

const asElement = (input: HTMLElement | HTMLElement[] | HTMLCollection): HTMLElement => {
  if (input instanceof HTMLElement) return input;
  const div = document.createElement("div");
  div.append(...Array.from(input));
  return div;
};

/** A schema's form groups for a stored object; a value its field can't show is edited as JSON */
function groupsOf(fields: Fields, source: Obj, where: string, prefix: string, own: OwnChoice | undefined): HTMLElement[] {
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
      groups.push(set);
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
      groups.push(set);
      continue;
    }
    const extra = ownChoiceOption(field, own);
    // A rule's own choice is offered beside the field's choices (midi's fields read their extra choices from `choices`)
    const input = readsItself(field) && Object.keys(extra).length
      ? withChoices(field, extra, () => field.toInput({ name: `${NO_FORM}.${key}`, value }))
      : field.toInput({ name: `${NO_FORM}.${key}`, value });
    const group = foundry.applications.fields.createFormGroup({ label: i18n(label), input: asElement(input) });
    tag(group, { entriesAt: where, entriesField: key });
    groups.push(group);
  }
  return groups;
}

/** Draws a midi field with more choices than its own, for this input only */
function withChoices<T>(field: { extra: { choices?: () => Record<string, string> } }, more: Record<string, string>, draw: () => T): T {
  const own = field.extra.choices;
  field.extra.choices = () => ({ ...own?.(), ...more });
  try { return draw(); } finally { field.extra.choices = own; }
}

const button = (action: string, icon: string, data: Record<string, string>, tooltip: string) =>
  `<button type="button" class="unbutton control-button" data-entries-action="${action}" ${Object.entries(data).map(([k, v]) => `data-${k}="${esc(v)}"`).join(" ")} data-tooltip="${tooltip}" aria-label="${esc(i18n(tooltip))}"><i class="fa-solid ${icon}" inert></i></button>`;
const moveButtons = (action: string, data: Record<string, string>) =>
  button(action, "fa-arrow-up", { ...data, dir: "-1" }, "midi-qol.Entries.Form.Up") + button(action, "fa-arrow-down", { ...data, dir: "1" }, "midi-qol.Entries.Form.Down");

/** A vocabulary's verb in the type list: choosing it writes its actions in place */
const VERB = "verb:";

function typeSelect(path: string, selected?: string): string {
  const keys = registeredActionKeys().sort((a, b) => actionLabel(a).localeCompare(actionLabel(b)));
  const verbs = verbTerms().map(verb => `<option value="${VERB}${esc(verb.id)}">${esc(verb.label)}</option>`).join("");
  const unknown = selected && !keys.includes(selected) ? `<option value="${esc(selected)}" selected>${esc(selected)}</option>` : "";
  const prompt = selected ? "" : `<option value="">${esc(i18n("midi-qol.Entries.Form.AddAction"))}</option>`;
  return `<select data-entries-type="${path}" form="${NO_FORM}" aria-label="${esc(i18n("midi-qol.Entries.Form.ActionType"))}">${prompt}${unknown}${keys.map(k => `<option value="${k}" ${k === selected ? "selected" : ""}>${esc(actionLabel(k))}</option>`).join("")}${verbs}</select>`;
}

function fieldset(className: string, legend: string): HTMLFieldSetElement {
  const set = document.createElement("fieldset");
  set.className = className;
  set.innerHTML = `<legend>${legend}</legend>`;
  return set;
}

/** A list of actions: each a fieldset of its fields, its branches or rows under it; a select at the end adds one */
function actionList(list: unknown[], listPath: string, own: OwnChoice | undefined): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "midi-qol-entries-actions";
  list.forEach((action, j) => {
    const path = `${listPath}.${j}`;
    const type = isObj(action) && typeof action.type === "string" ? action.type : undefined;
    const fields = isObj(action) ? actionFields(type) : undefined;
    const set = fieldset("midi-qol-entries-action", `${typeSelect(path, type ?? "")}${moveButtons("move", { path })}${button("remove", "fa-trash", { path }, "midi-qol.Entries.Form.Remove")}`);
    if (fields && isObj(action)) set.append(...groupsOf(fields, action, path, "", own));
    else set.append(jsonGroup("midi-qol.Entries.Form.Json", action, { entriesAt: listPath, entriesField: String(j) }));
    if (isObj(action)) {
      for (const branch of ["then", "else"] as const) {
        const nested = action[branch];
        if (!BRANCHING.has(type ?? "") && !Array.isArray(nested)) continue;
        const sub = fieldset("midi-qol-entries-branch", esc(i18n(`midi-qol.EntryEditor.Branch.${branch}`)));
        sub.append(actionList(Array.isArray(nested) ? nested : [], `${path}.${branch}`, own));
        set.append(sub);
      }
      if (type === "table") set.append(...tableRows(action, path, own));
    }
    wrapper.append(set);
  });
  const add = document.createElement("div");
  add.className = "midi-qol-entries-add";
  add.innerHTML = typeSelect(`${listPath}.${list.length}`);
  wrapper.append(add);
  return wrapper;
}

/** A table's rows: each its range, text and actions; a button adds one */
function tableRows(table: Obj, path: string, own: OwnChoice | undefined): HTMLElement[] {
  const rows = Array.isArray(table.rows) ? table.rows : [];
  const out: HTMLElement[] = rows.map((row, k) => {
    const data = isObj(row) ? row : {};
    const range = Array.isArray(data.range) ? data.range : [];
    const set = fieldset("midi-qol-entries-row", `${esc(say("midi-qol.Entries.Form.Row", { range: `${range[0] ?? "?"}–${range[1] ?? range[0] ?? "?"}` }))}${button("removeRow", "fa-trash", { path, row: String(k) }, "midi-qol.Entries.Form.Remove")}`);
    const rangeGroup = foundry.applications.fields.createFormGroup({ label: i18n("midi-qol.Entries.Form.Range"),
      input: foundry.applications.fields.createTextInput({ name: `${NO_FORM}.range`, value: range.join("-") }) });
    tag(rangeGroup, { entriesAt: `${path}.rows.${k}`, entriesField: "range", entriesRange: "1" });
    const labelGroup = foundry.applications.fields.createFormGroup({ label: i18n("midi-qol.Entries.Field.label"),
      input: foundry.applications.fields.createTextInput({ name: `${NO_FORM}.label`, value: String(data.label ?? "") }) });
    tag(labelGroup, { entriesAt: `${path}.rows.${k}`, entriesField: "label" });
    set.append(rangeGroup, labelGroup, actionList(Array.isArray(data.do) ? data.do : [], `${path}.rows.${k}.do`, own));
    return set;
  });
  const add = document.createElement("div");
  add.innerHTML = button("addRow", "fa-plus", { path }, "midi-qol.Entries.Form.AddRow");
  return [...out, add];
}

/** An entry's who: one, or a list (an action rule's takers), each its own fields */
function whoGroups(entry: Obj, i: number): HTMLElement[] {
  const on = [entry.on ?? []].flat();
  const addButton = button("addWho", "fa-user-plus", { index: String(i) }, "midi-qol.Entries.Form.AddWho");
  if (!Array.isArray(entry.who)) {
    const groups = groupsOf({ who: entryFields().who }, entry, String(i), "", undefined);
    if (on.includes("action")) {
      const add = document.createElement("div");
      add.innerHTML = addButton;
      groups.push(add);
    }
    return groups;
  }
  const set = fieldset("midi-qol-entries-sub", `${esc(i18n("midi-qol.EntryEditor.Field.who"))}${addButton}`);
  entry.who.forEach((who, k) => {
    const one = fieldset("midi-qol-entries-who", button("removeWho", "fa-trash", { index: String(i), who: String(k) }, "midi-qol.Entries.Form.Remove"));
    one.append(...groupsOf(whoFields(), isObj(who) ? who : {}, `${i}.who.${k}`, "", undefined));
    set.append(one);
  });
  return [set];
}

function readInput(input: Element): unknown {
  if (input instanceof HTMLInputElement && input.type === "checkbox") return input.checked;
  if (input instanceof HTMLSelectElement && input.multiple) return Array.from(input.selectedOptions).map(o => o.value);
  const value: unknown = "value" in input ? input.value : undefined;
  return value instanceof Set ? Array.from(value) : value;
}

/** The field a path names in a stored object's fields ("near.within"), drawn for the value stored there */
function fieldAt(fields: Fields | undefined, key: string, stored: Obj): Field | undefined {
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
function readBy(field: Field | undefined, raw: unknown): unknown {
  if (!field) return raw;
  if (readsItself(field)) return field.read(raw);
  if (field instanceof foundry.data.fields.SetField) return [raw ?? []].flat().map(String).filter(Boolean);
  const value: unknown = field.clean(raw);
  return value instanceof Set ? Array.from(value) : value;
}

/** Sets or removes a value by path; a parent left empty goes too */
function store(target: Obj, key: string, value: unknown) {
  if (!empty(value)) return void foundry.utils.setProperty(target, key, value);
  const parts = key.split(".");
  const chain: Obj[] = [target];
  for (const part of parts.slice(0, -1)) {
    const next = chain[chain.length - 1][part];
    if (!isObj(next)) return;
    chain.push(next);
  }
  delete chain[chain.length - 1][parts[parts.length - 1]];
  for (let n = parts.length - 2; n >= 0; n--) if (!Object.keys(chain[n + 1]).length) delete chain[n][parts[n]];
}

/** Which fields read the object at a path: an entry's, a who's (in a list), or its action's */
function fieldsFor(where: string, target: Obj): Fields | undefined {
  if (!where.includes(".")) return entryFields();
  if (/^\d+\.who\.\d+$/.test(where)) return whoFields();
  return actionFields(target.type);
}

/** The entries of one document, edited in `container` */
export function mountEntries(container: HTMLElement, host: EntriesHost): void {
  container.querySelector(":scope > .midi-qol-entries")?.remove();
  const read = host.get();
  const stored: Obj[] = Array.isArray(read) ? read.filter(isObj).map(entry => foundry.utils.deepClone(entry)) : [];
  currentActivities = host.activities ?? [];
  const actorItems = (host.actor?.items.contents ?? []).map(item => {
    const identifier = foundry.utils.getProperty(item, "system.identifier");
    const uses = Number(foundry.utils.getProperty(item, "system.uses.max")) > 0;
    return { identifier: typeof identifier === "string" && identifier ? identifier : item.name.slugify({ strict: true }), name: item.name, uses };
  });
  setEditedItem({ activities: currentActivities, effects: host.effects ?? [], actorItems });
  const root = document.createElement("div");
  root.className = "midi-qol-entries";
  stored.forEach((entry, i) => {
    // One rule (an editor's pane, which names it): its label only; a branch's rule has an id no one wrote
    const name = host.single ? (typeof entry.label === "string" ? entry.label : "") : [entry.label, entry.id].find(v => typeof v === "string" && v) ?? String(i + 1);
    const controls = host.single ? "" : `${moveButtons("moveEntry", { index: String(i) })}${button("removeEntry", "fa-trash", { index: String(i) }, "midi-qol.Entries.Form.Remove")}`;
    const card = fieldset("midi-qol-entries-entry", `${esc(String(name))}${controls}`);
    const choose = isObj(entry.choose) ? entry.choose : undefined;
    const own: OwnChoice | undefined = choose && typeof entry.id === "string"
      ? { kind: typeof choose.kind === "string" ? choose.kind : undefined, id: entry.id, label: typeof choose.label === "string" ? choose.label : undefined } : undefined;
    // `on` is a list in the form, one event stored as a string; who has its own groups (one, or a list), after the events
    const { who: _who, ...fields } = entryFields();
    const names = Object.keys(fields);
    const split = names.indexOf("on") + 1;
    const pick = (keys: string[]) => Object.fromEntries(keys.map(k => [k, fields[k]]));
    const shown = { ...entry, on: [entry.on ?? []].flat() };
    card.append(...groupsOf(pick(names.slice(0, split)), shown, String(i), "", own),
      // An object's rules (a door's) are about the object: no who
      ...(host.home === "object" ? [] : whoGroups(entry, i)), ...groupsOf(pick(names.slice(split)), shown, String(i), "", own));
    card.append(actionList(Array.isArray(entry.do) ? entry.do : [], `${i}.do`, own));
    root.append(card);
  });
  if (!host.single) {
    const add = document.createElement("div");
    add.innerHTML = button("addEntry", "fa-plus", {}, "midi-qol.Entries.Form.AddEntry");
    root.append(add);
  }
  // Each stored entry is an object with an id and actions: what the host keeps
  const save = async () => { await host.set(stored.filter((e): e is Obj & Entry => typeof e.id === "string" && Array.isArray(e.do))); };

  root.addEventListener("change", async event => {
    event.stopPropagation();
    const input = event.target;
    if (!(input instanceof HTMLElement)) return;
    // A new action, or an action's type changed: that type's initial values, its condition and label kept
    const typePath = input.dataset.entriesType;
    if (typePath !== undefined) {
      const type = readInput(input);
      if (typeof type !== "string" || !type) return;
      const parts = typePath.split(".");
      let list = at(stored, parts.slice(0, -1).join("."));
      // The first action of a branch: its list made
      const parent = at(stored, parts.slice(0, -2).join("."));
      if (list === undefined && isObj(parent)) list = parent[parts[parts.length - 2]] = [];
      if (!Array.isArray(list)) return;
      const index = Number(parts[parts.length - 1]);
      const was: unknown = list[index];
      if (type.startsWith(VERB)) {
        const verb = verbTerms().find(v => v.id === type.slice(VERB.length));
        if (verb) list.splice(index, 1, ...verb.make());
        return save();
      }
      const keep = isObj(was) ? { ...(was.if ? { if: was.if } : {}), ...(was.label ? { label: was.label } : {}) } : {};
      list[index] = { ...actionModel(type).initial, ...keep };
      return save();
    }
    const where = input.dataset.entriesAt;
    const key = input.dataset.entriesField;
    if (where === undefined || !key) return;
    const target = at(stored, where);
    let value = readInput(input);
    if (input.dataset.entriesJson) {
      try { value = String(value).trim() ? JSON.parse(String(value)) : undefined; }
      catch (err) { return void ui.notifications?.error(say("midi-qol.Entries.Form.BadJson", { message: err instanceof Error ? err.message : String(err) })); }
    } else if (input.dataset.entriesRange) {
      const [min, max] = String(value).split(/[-–]/).map(n => Number(n.trim()));
      value = Number.isFinite(min) ? [min, Number.isFinite(max) ? Math.max(min, max) : min] : undefined;
    } else if (isObj(target)) {
      value = readBy(fieldAt(fieldsFor(where, target), key, target), value);
      // One event is stored as itself; a rule keeps an id (a blank one is not taken)
      if (key === "on" && Array.isArray(value) && value.length === 1) value = value[0];
      if (key === "id" && where === String(Number(where)) && empty(value)) return;
    }
    if (Array.isArray(target)) {
      if (value === undefined) target.splice(Number(key), 1);
      else target[Number(key)] = value;
    } else if (isObj(target)) store(target, key, value);
    else return;
    return save();
  });

  root.addEventListener("click", async event => {
    const control = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-entries-action], [data-entries-condition]") : null;
    if (!control) return;
    event.preventDefault();
    event.stopPropagation();
    if (control.dataset.entriesCondition !== undefined) {
      const input = control.parentElement?.querySelector("textarea");
      if (!input) return;
      const onSubmit = (value: string) => { input.value = value; input.dispatchEvent(new Event("change", { bubbles: true })); };
      const parent = host.conditionParent ?? null;
      if (control.dataset.entriesCondition === "build") new ConditionBuilder({ value: input.value, label: host.label ?? "", parent, onSubmit }).render({ force: true });
      else new ConditionEditor({ value: input.value, key: input.name, label: i18n("midi-qol.EntryEditor.Field.if"), parent, onSubmit, onCancel: () => { } }).render({ force: true });
      return;
    }
    const { entriesAction: action, path = "", index = "", dir = "0", row = "", who = "", at: where = "", key = "", item = "" } = control.dataset;
    const parts = path.split(".");
    const list = path ? at(stored, parts.slice(0, -1).join(".")) : undefined;
    const j = Number(parts[parts.length - 1]);
    const entry = stored[Number(index)];
    const swap = (items: unknown[], from: number, step: number) => {
      const to = from + step;
      if (to < 0 || to >= items.length) return false;
      [items[from], items[to]] = [items[to], items[from]];
      return true;
    };
    switch (action) {
      case "addEntry": {
        let id = "rule";
        for (let n = 2; stored.some(e => e.id === id); n++) id = `rule${n}`;
        stored.push({ id, on: host.home === "effect" ? "turnStart" : "use.hit", do: [] });
        break;
      }
      case "removeEntry": stored.splice(Number(index), 1); break;
      case "moveEntry": if (!swap(stored, Number(index), Number(dir))) return; break;
      case "remove": if (!Array.isArray(list)) return; list.splice(j, 1); break;
      case "move": if (!Array.isArray(list) || !swap(list, j, Number(dir))) return; break;
      case "addWho": {
        if (!entry) return;
        const now = Array.isArray(entry.who) ? entry.who : entry.who ? [entry.who] : [{ is: host.home === "effect" ? "bearer" : "self" }];
        entry.who = [...now, { is: "near", within: "reach", of: "self" }];
        break;
      }
      case "removeWho": {
        if (!entry || !Array.isArray(entry.who)) return;
        entry.who.splice(Number(who), 1);
        if (entry.who.length === 1) entry.who = entry.who[0];
        else if (!entry.who.length) delete entry.who;
        break;
      }
      case "addRow": {
        const table = at(stored, path);
        if (!isObj(table)) return;
        const rows: unknown[] = Array.isArray(table.rows) ? table.rows : (table.rows = []);
        const last = rows[rows.length - 1];
        const lastRange: unknown[] = isObj(last) && Array.isArray(last.range) ? last.range : [];
        rows.push({ range: [Number(lastRange[lastRange.length - 1] ?? 0) + 1, Number(lastRange[lastRange.length - 1] ?? 0) + 1], label: "", do: [] });
        break;
      }
      case "addItem":
      case "removeItem": {
        const target = at(stored, where);
        if (!isObj(target)) return;
        const list: unknown = foundry.utils.getProperty(target, key);
        const items: unknown[] = Array.isArray(list) ? list : [];
        if (action === "addItem") items.push({});
        else items.splice(Number(item), 1);
        store(target, key, items);
        break;
      }
      case "removeRow": {
        const table = at(stored, path);
        if (!isObj(table) || !Array.isArray(table.rows)) return;
        table.rows.splice(Number(row), 1);
        break;
      }
      default: return;
    }
    return save();
  });
  container.append(root);
  const { at: where, field, type } = host.focus ?? {};
  const focused = type !== undefined ? root.querySelector<HTMLElement>(`[data-entries-type="${CSS.escape(type)}"]`)
    : where !== undefined && field ? root.querySelector<HTMLElement>(`[data-entries-at="${CSS.escape(where)}"][data-entries-field="${CSS.escape(field)}"]`) : null;
  focused?.scrollIntoView({ block: "center" });
  focused?.focus();
}
