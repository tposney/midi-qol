import { i18n } from "../../midi-qol.js";
import { fits, recordList, shaped } from "../lib/entries/modelFields.js";
import { actionModel, actionLabel } from "../lib/entries/engine.js";
import { branchKeys } from "../lib/entries/branches.js";
import { actionFields, entryFields, whoFields } from "../lib/entries/entryModel.js";
import { templateOf } from "../lib/entries/sentences.js";
import { shows, type TemplatePiece } from "../lib/entries/sentenceTemplates.js";
import { button, esc, fieldAt, inputFor, isObj, jsonGroup, moveButtons, type Field, type Fields, type Obj, type OwnChoice } from "./entriesFields.js";

/*
 * The rules as an outline of their stored JSON, and the one way they are edited: each rule and action a block of rows,
 * one per key it has, in its stored order, a key's name beside its field's own input (a condition's builder and editor,
 * a combo's suggestions, the rule's own choice). A rule always shows `on`, `if` and `do`, an action the keys its type
 * starts with; any other key is added from the block's list of the keys it lacks (`data-entries-add`) and unset by its
 * ×. A key no field knows, or a value its field can't show, is its JSON. A block's head holds what names it (a rule's
 * id, an action's type) and folds it to one line of its keys (`view.closed`). A key holding a block (actions, a group, a
 * list of records) has it under it. The inputs are tagged as entriesFields.ts says, and saved by the rules form.
 */

/** Where the outline keeps its folds and the keys added but not yet given a value */
export interface OutlineView { closed?: Set<string>, adding?: Set<string> }

/** What a sentence drawer is given: the action, its template, and its fields' own inputs by name (none: no such field, or a value it can't show) */
export interface InlineContext {
  action: Obj;
  pieces: TemplatePiece[];
  shows(pieces: TemplatePiece[]): boolean;
  input(name: string): { element: HTMLElement, label: string } | undefined;
}

/** Draws an opened action as its sentence with its inputs in it; `drawn`: the keys it placed (the outline draws the rest) */
export type SentenceDrawer = (context: InlineContext) => { line: HTMLElement, drawn: string[] } | undefined;

let sentenceDrawer: SentenceDrawer | undefined;

/** A module's drawer of an opened action's sentence (the authoring module's inline editing); undefined removes it */
export function setSentenceDrawer(drawer: SentenceDrawer | undefined): void {
  sentenceDrawer = drawer;
}

/** What drawing a block needs from the rules form */
export interface OutlineDraw {
  view: OutlineView;
  /** The choices of the rules shown and of the item's other rules (fields of their kind offer them) */
  own?: OwnChoice[];
  /** An action type select (the rules form's, with the vocabulary's verbs) */
  typeSelect(path: string, selected?: string, keys?: boolean): string;
  /** The rows of a table action (the rules form's) */
  tableRows(table: Obj, path: string): HTMLElement[];
  /** An activity's or effect's name, by id (a folded action's line) */
  nameOf(key: string, value: string): string | undefined;
  /** Actions whose branches run on their result */
  branching: ReadonlySet<string>;
  /** An opened action's sentence drawn by the registered drawer (rules shown as sentences) */
  inline?: boolean;
  /** Rows named by their field's label, not their key (an item's settings) */
  labels?: boolean;
}

/** A rule's keys always shown, unset or not */
const RULE_SHOWN = ["on", "if", "do"];

const labelOf = (field: Field | undefined, key: string) => field?.label ? i18n(field.label) : key;

const element = (className: string, ...children: (HTMLElement | string)[]) => {
  const div = document.createElement("div");
  div.className = className;
  for (const child of children) if (typeof child === "string") div.insertAdjacentHTML("beforeend", child); else div.append(child);
  return div;
};

/** One key's row: its name (its label as the tooltip, or the other way), its content, and × to unset it; `nested`: the content under the name */
function row(key: string, label: string, content: HTMLElement | HTMLElement[], draw: OutlineDraw, unset?: { at: string, key: string }, nested = false): HTMLElement {
  const name = document.createElement("span");
  name.className = "midi-qol-outline-key";
  name.textContent = draw.labels ? label : key;
  if (label !== key) name.dataset.tooltip = draw.labels ? key : label;
  return element(`midi-qol-outline-row${nested ? " midi-qol-outline-nested" : ""}${draw.labels ? " midi-qol-outline-labelled" : ""}`, name,
    element("midi-qol-outline-value", ...[content].flat()),
    element("midi-qol-outline-unset", unset ? button("unset", "fa-xmark", unset, "midi-qol.Entries.Form.Remove") : ""));
}

/** A list of records, each its rows with a button removing it, then a button adding one (a list of who, an examine's results) */
function records(items: unknown[], rows: (item: Obj, k: number) => HTMLElement[], remove: (k: number) => string, add: string): HTMLElement {
  return element("midi-qol-outline-block", ...items.map((item, k) => element("midi-qol-outline-record", remove(k), ...rows(isObj(item) ? item : {}, k))), ...(add ? [element("", add)] : []));
}

/**
 * The rows of a stored object's keys: those it has in their stored order, `shown` keys it lacks placed among them, and
 * any being added; a nested object or list as a block under its key; then the list of the keys it lacks
 * @param where the object's path in the rules; `prefix` the path within it of a nested object's keys ("near.")
 * @param extra a key's own content, when it has one (a rule's actions, an action's branches)
 * @param skip keys drawn elsewhere (a rule's id in its head, what a sentence placed), by their path within `where`
 */
function rowsOf(fields: Fields, source: Obj, where: string, prefix: string, shown: string[], draw: OutlineDraw, extra?: (key: string) => HTMLElement | HTMLElement[] | undefined, skip: string[] = []): HTMLElement[] {
  const rows: HTMLElement[] = [];
  // Settings: the schema's keys alone (a scoped one's is its path, "scope.key")
  const keys = draw.labels ? [] : [...new Set([...Object.keys(source), ...Object.keys(fields).filter(key => draw.view.adding?.has(`${where}|${prefix}${key}`))])];
  // A shown key it lacks: after the shown key before it (first, when that is the first), so the order reads as written
  shown.forEach((key, n) => { if (!keys.includes(key)) keys.splice((n ? keys.indexOf(shown[n - 1]) : -1) + 1, 0, key); });
  for (const key of keys) {
    const path = prefix + key;
    if (skip.includes(path)) continue;
    const value: unknown = key in source ? source[key] : foundry.utils.getProperty(source, key);
    const unset = shown.includes(key) ? undefined : { at: where, key: path };
    const field = fields[key] ? shaped(fields[key], value) : undefined;
    const label = labelOf(field, key);
    const group = field instanceof foundry.data.fields.SchemaField ? field.fields as Fields : undefined;
    const list = field ? recordList(field) : undefined;
    const block = extra?.(key)
      ?? (group ? element("midi-qol-outline-block", ...rowsOf(group, isObj(value) ? value : {}, where, `${path}.`, [], draw, undefined, skip)) : undefined)
      ?? (list ? records(Array.isArray(value) ? value : [], (record, k) => rowsOf(list.fields, record, where, `${path}.${k}.`, Object.keys(list.fields), draw),
        k => button("removeItem", "fa-trash", { at: where, key: path, item: String(k) }, "midi-qol.Entries.Form.Remove"),
        button("addItem", "fa-plus", { at: where, key: path }, "midi-qol.Entries.Form.AddItem")) : undefined);
    if (block) rows.push(row(key, label, block, draw, unset, true));
    else if (!field || (value !== undefined && !fits(field, value))) rows.push(row(key, label, jsonGroup(label, value, { entriesAt: where, entriesField: path }), draw, unset));
    else rows.push(row(key, label, inputFor(field, value, where, path, draw.own), draw, unset));
  }
  // The keys it lacks, to add: the list's prompt names the first of them
  const lacking = Object.keys(fields).filter(key => !keys.includes(key) && !skip.includes(prefix + key));
  if (lacking.length) {
    const options = lacking.map(key => `<option value="${esc(key)}">${esc(key)}${labelOf(fields[key], key) !== key ? ` — ${esc(labelOf(fields[key], key))}` : ""}</option>`).join("");
    rows.push(element("midi-qol-outline-add", `<select data-entries-add="${esc(where)}" data-entries-prefix="${esc(prefix)}" aria-label="${esc(i18n("midi-qol.Entries.Form.AddItem"))}" data-tooltip="midi-qol.Entries.Form.AddItem">`
      + `<option value="">+ ${esc(lacking.slice(0, 3).join(", "))}${lacking.length > 3 ? "…" : ""}</option>${options}</select>`));
  }
  return rows;
}

/** A value in a folded block's line: short, an activity or effect by its name */
function brief(key: string, value: unknown, draw: OutlineDraw): string {
  if (value === undefined || value === null || value === "") return "";
  if (Array.isArray(value)) return value.map(v => isObj(v) ? (typeof v.type === "string" ? v.type : "{…}") : String(v)).join(", ");
  if (isObj(value)) return `{ ${Object.entries(value).map(([k, v]) => `${k}: ${isObj(v) || Array.isArray(v) ? "…" : String(v)}`).join(", ")} }`;
  const text = (typeof value === "string" ? draw.nameOf(key, value) : undefined) ?? String(value);
  return text.length > 48 ? `${text.slice(0, 46)}…` : text;
}

/**
 * A block (a rule, an action): its head (the fold; open, what names it, edited there; folded, its name and one line of
 * its keys as the JSON has them; its controls) and, open, its body
 */
function block(className: string, path: string, source: unknown, named: { name: string, tooltip: string, input: HTMLElement, skip: string[] }, controls: string, draw: OutlineDraw, body: () => HTMLElement[]): HTMLElement {
  const folded = !!draw.view.closed?.has(path);
  const said = folded && isObj(source) ? Object.entries(source).filter(([key]) => !named.skip.includes(key)).map(([key, value]) => [key, brief(key, value, draw)]).filter(([, text]) => text)
    .map(([key, text]) => `<span class="midi-qol-outline-key">${esc(key)}</span> ${esc(text)}`).join("  ") : "";
  const name = folded ? ` <span class="midi-qol-outline-name"${named.tooltip ? ` data-tooltip="${esc(named.tooltip)}"` : ""}>${esc(named.name)}</span>` : "";
  const head = element("midi-qol-outline-head", `<a data-entries-action="fold" data-path="${esc(path)}"><i class="fa-solid fa-chevron-${folded ? "right" : "down"}" inert></i>${name}</a>`,
    ...(folded ? [] : [element("midi-qol-outline-naming", named.input)]), `<span class="midi-qol-outline-line">${said}</span><span class="midi-qol-outline-controls">${controls}</span>`);
  return element(className, head, ...(folded ? [] : [element("midi-qol-outline-body", ...body())]));
}

/** A list of actions: each a block of its keys (its branches and a table's rows nested); a type select adds one */
export function outlineActions(list: unknown[], listPath: string, draw: OutlineDraw): HTMLElement {
  const actions = list.map((action, j) => {
    const path = `${listPath}.${j}`;
    const type = isObj(action) && typeof action.type === "string" ? action.type : "";
    const fields = isObj(action) ? actionFields(type) : undefined;
    const typed = element("", draw.typeSelect(path, type, true)).firstElementChild as HTMLElement;
    const controls = `${moveButtons("move", { path })}${button("remove", "fa-trash", { path }, "midi-qol.Entries.Form.Remove")}`;
    return block("midi-qol-outline-action", path, action, { name: type || "?", tooltip: type ? actionLabel(type) : "", input: typed, skip: ["type"] }, controls, draw, () => {
      if (!fields || !isObj(action)) return [jsonGroup("midi-qol.Entries.Form.Json", action, { entriesAt: listPath, entriesField: String(j) })];
      // Its sentence with its inputs in it, where a drawer is registered and can say it; the outline draws the other keys
      const pieces = draw.inline && sentenceDrawer ? templateOf(action) : undefined;
      const inline = pieces ? sentenceDrawer?.({ action, pieces, shows: part => shows(part, name => foundry.utils.getProperty(action, name)), input: name => {
        const field = fieldAt(fields, name, action);
        const value: unknown = foundry.utils.getProperty(action, name);
        if (!field || field instanceof foundry.data.fields.SchemaField || recordList(field) || !fits(field, value)) return undefined;
        return { element: inputFor(field, value, path, name, draw.own), label: i18n(field.label || name) };
      } }) : undefined;
      // Its type's starting keys always; its branches (branches.ts) are keys of the actions that branch
      const branches = draw.branching.has(type) ? branchKeys(type) : [];
      const all: Fields = { ...fields, ...Object.fromEntries(branches.map(branch => [branch, new foundry.data.fields.ArrayField(new foundry.data.fields.ObjectField(), { label: `midi-qol.EntryEditor.Branch.${branch}` })])) };
      const { type: _type, ...rest } = action;
      return [...(inline ? [inline.line] : []), ...rowsOf(all, rest, path, "", Object.keys(actionModel(type).initial).filter(key => key !== "type" && key in fields), draw, key => {
        if (key === "rows" && type === "table") return draw.tableRows(action, path);
        const nested = action[key];
        return branches.includes(key) ? outlineActions(Array.isArray(nested) ? nested : [], `${path}.${key}`, draw) : undefined;
      }, inline?.drawn)];
    });
  });
  return element("midi-qol-outline-actions", ...actions, element("midi-qol-outline-add", draw.typeSelect(`${listPath}.${list.length}`, undefined, true)));
}

/**
 * A rule's block: the rows of its keys, its actions under `do`, its who one or a list (an action rule's takers)
 * @param options `single`: no controls moving or removing it; `object`: no who (an object's rules are about it); `done`: a control closing it
 */
export function outlineRule(entry: Obj, i: number, draw: OutlineDraw, options: { single: boolean, object: boolean, done: boolean }): HTMLElement {
  const path = String(i);
  const controls = `${options.single ? "" : `${moveButtons("moveEntry", { index: path })}${button("removeEntry", "fa-trash", { index: path }, "midi-qol.Entries.Form.Remove")}`}`
    + (options.done ? button("close", "fa-check", {}, "midi-qol.Entries.Form.Done") : "");
  const fields: Fields = { ...Object.fromEntries(Object.entries(entryFields()).filter(([key]) => key !== "who" || !options.object)), do: new foundry.data.fields.ArrayField(new foundry.data.fields.ObjectField()) };
  const name = [entry.id, entry.label].find((v): v is string => typeof v === "string" && !!v) ?? String(i + 1);
  return block("midi-qol-outline-rule", path, entry, { name, tooltip: typeof entry.label === "string" ? entry.label : "", input: inputFor(fields.id, entry.id, path, "id", undefined), skip: ["id", "label"] }, controls, draw, () => {
    // `on` is drawn as a list, one event stored as itself
    const drawn = { ...entry, ...(entry.on !== undefined ? { on: [entry.on].flat() } : {}) };
    return rowsOf(fields, drawn, path, "", RULE_SHOWN, draw, key => {
      if (key === "do") return outlineActions(Array.isArray(entry.do) ? entry.do : [], `${path}.do`, draw);
      // An action rule may have several takers: one more is added by a button, and a list of them is records
      const addWho = key === "who" && [entry.on ?? []].flat().includes("action") ? button("addWho", "fa-user-plus", { index: path }, "midi-qol.Entries.Form.AddWho") : "";
      if (key !== "who" || (!addWho && !Array.isArray(entry.who))) return undefined;
      return records(Array.isArray(entry.who) ? entry.who : [entry.who], (one, k) => rowsOf(whoFields(), one, Array.isArray(entry.who) ? `${path}.who.${k}` : path, Array.isArray(entry.who) ? "" : "who.", [], draw),
        k => Array.isArray(entry.who) ? button("removeWho", "fa-trash", { index: path, who: String(k) }, "midi-qol.Entries.Form.Remove") : "", addWho);
    }, ["id"]);
  });
}

/** An object's fields as rows named by their labels, all shown (an item's settings) */
export function outlineFields(fields: Fields, values: Obj, where: string, draw: OutlineDraw): HTMLElement[] {
  return rowsOf(fields, values, where, "", Object.keys(fields), { ...draw, labels: true });
}
