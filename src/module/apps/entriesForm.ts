import { i18n } from "../../midi-qol.js";
import { setEditedItem } from "../lib/entries/actionModels.js";
import { actionModel, actionLabel, registeredActionKeys } from "../lib/entries/engine.js";
import { actionFields, entryFields, setOfferedEvents, whoFields } from "../lib/entries/entryModel.js";
import { verbTerms } from "../lib/entries/editorServices.js";
import { actionText, conditionInWords, entrySentence, sentenceScope, type SentenceContext } from "../lib/entries/sentences.js";
import type { Entry, EntryAction, EntryHome } from "../lib/entries/types.js";
import { BRANCH_KEYS, branchKeys, branchesOf } from "../lib/entries/branches.js";
import { ConditionEditor } from "./ConditionEditor.js";
import { ConditionBuilder } from "./ConditionBuilder.js";
import { NO_FORM, at, button, empty, esc, fieldAt, fieldset, isObj, moveButtons, readBy, readInput, say, store, tag, type Fields, type Obj, type OwnChoice } from "./entriesFields.js";
import { outlineActions, outlineFields, outlineRule, type OutlineDraw, type OutlineView } from "./entriesOutline.js";
import { parseRuleText } from "../lib/entries/ruleText.js";

/*
 * A document's entries edited in place, drawn from data models: the entry's own fields (entryFields) and each action's
 * model (actionModels.ts). Host-independent: `get` reads the stored list, `set` saves the whole list (the host's sheet
 * then draws again). Its inputs belong to no form (`form` names a form that doesn't exist), so the host sheet's own
 * submit never sees them; a change is read by the field it came from and saved at once. A value no field can show
 * (another shape, an action with no model) is edited as JSON; keys a model doesn't name are kept.
 *
 * Read as sentences (the first shown): each rule and action in words. Edited as the outline of their stored JSON
 * (entriesOutline.ts): the rule whose sentence is clicked opens as its outline; the other layout shows every rule so.
 */

/**
 * How a host's entries are shown; the host keeps it between draws. `open`: what was clicked in the sentences (its rule
 * is the one opened); the outline's folds and keys being added (OutlineView). "form" is the outline's old name.
 */
export interface EntriesView extends OutlineView { layout?: "outline" | "form" | "sentence", open?: string, focusNext?: { at?: string, field?: string, type?: string } }

export interface EntriesHost {
  /** The stored list (the host's source data) */
  get(): unknown;
  set(entries: Entry[]): Promise<unknown>;
  home: EntryHome;
  /** The activities and effects of the item edited (activity and effect fields' choices) */
  activities?: { id: string, name?: string, identifier?: string }[];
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
  /** The events a rule here may be on (an object's triggers); none: every registered event. A rule's own stay offered */
  events?: readonly string[];
  view?: EntriesView;
  /** Called with the drawn rules after every draw (a host adding its own controls to them: the editor module's inspector) */
  arranged?(root: HTMLElement): void;
  /** The item's rules not shown here (another home's; the others, when one is shown): a rule here may name their choices */
  otherRules?(): unknown[];
  /** The item's settings (lib/entries/config.ts configSchema): drawn first, a change saved by `save` */
  settings?: { fields: Fields, values(): Obj, save(key: string, value: unknown): Promise<unknown> };
}

/** The choices rules make: each rule's own (`choose`, kept under the rule's id) and its ask actions' (under their own id) */
function ruleChoices(rules: unknown[]): OwnChoice[] {
  const found = new Map<string, OwnChoice>();
  const add = (id: unknown, spec: Obj) => {
    if (typeof id !== "string" || !id || found.has(id)) return;
    found.set(id, { id, kind: typeof spec.kind === "string" ? spec.kind : "option", label: typeof spec.label === "string" ? spec.label : undefined });
  };
  const asks = (actions: unknown) => {
    if (!Array.isArray(actions)) return;
    for (const action of actions) {
      if (!isObj(action)) continue;
      if (action.type === "ask") add(action.id, action);
      for (const [, branch] of branchesOf(action)) asks(branch);
    }
  };
  for (const rule of rules) {
    if (!isObj(rule)) continue;
    if (isObj(rule.choose)) add(rule.id, rule.choose);
    asks(rule.do);
  }
  return [...found.values()];
}

/** The width midi's rules window is given for the outline */
const OUTLINE_WIDTH = 820;

/** Actions whose branches (branches.ts) run on their result */
const BRANCHING = new Set(["save", "check", "use", "counter", "ask", "grantAttacks", "move", "opportunityAttack", "retarget"]);

const isAction = (action: unknown): action is Obj & EntryAction => isObj(action) && typeof action.type === "string";

const isEntry = (entry: Obj): entry is Obj & Entry => typeof entry.id === "string" && Array.isArray(entry.do);

/** A vocabulary's verb in the type list: choosing it writes its actions in place */
const VERB = "verb:";

function typeSelect(path: string, selected?: string, byKey = false): string {
  const keys = registeredActionKeys().sort((a, b) => byKey ? a.localeCompare(b) : actionLabel(a).localeCompare(actionLabel(b)));
  const text = (k: string) => byKey ? `${k} — ${actionLabel(k)}` : actionLabel(k);
  const verbs = verbTerms().map(verb => `<option value="${VERB}${esc(verb.id)}">${esc(verb.label)}</option>`).join("");
  const unknown = selected && !keys.includes(selected) ? `<option value="${esc(selected)}" selected>${esc(selected)}</option>` : "";
  const prompt = selected ? "" : `<option value="">${esc(i18n("midi-qol.Entries.Form.AddAction"))}</option>`;
  return `<select data-entries-type="${path}" form="${NO_FORM}" aria-label="${esc(i18n("midi-qol.Entries.Form.ActionType"))}">${prompt}${unknown}${keys.map(k => `<option value="${k}" ${k === selected ? "selected" : ""}>${esc(text(k))}</option>`).join("")}${verbs}</select>`;
}

/** A rule's or an action's words, opening its rule by a click */
function sentenceLine(path: string, words: string): HTMLElement {
  const line = document.createElement("div");
  line.className = "midi-qol-entries-line";
  line.innerHTML = `<a data-entries-action="open" data-path="${esc(path)}">${esc(words)}</a>`;
  return line;
}

/** A list of actions in words, their branches' and a table's rows' actions under them */
function actionLines(list: unknown[], listPath: string, context: SentenceContext): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "midi-qol-entries-actions midi-qol-entries-read";
  const under = (legend: string, actions: unknown, path: string) => {
    if (!Array.isArray(actions) || !actions.length) return;
    const set = fieldset("midi-qol-entries-branch", esc(legend));
    set.append(actionLines(actions, path, context));
    wrapper.append(set);
  };
  list.forEach((action, j) => {
    const path = `${listPath}.${j}`;
    wrapper.append(sentenceLine(path, isAction(action) ? `${actionText(action, context)}${action.if ? ` ${i18n("midi-qol.Sentence.If")} ${conditionInWords(action.if)}` : ""}` : JSON.stringify(action)));
    if (!isObj(action)) return;
    for (const branch of BRANCH_KEYS) under(i18n(`midi-qol.EntryEditor.Branch.${branch}`), action[branch], `${path}.${branch}`);
    (Array.isArray(action.rows) ? action.rows : []).forEach((row, k) => { if (isObj(row)) under(`${rowTitle(row)} ${typeof row.label === "string" ? row.label : ""}`, row.do, `${path}.rows.${k}.do`); });
  });
  return wrapper;
}

const rowTitle = (row: Obj) => {
  const range = Array.isArray(row.range) ? row.range : [];
  return say("midi-qol.Entries.Form.Row", { range: `${range[0] ?? "?"}–${range[1] ?? range[0] ?? "?"}` });
};

/** A table's rows to edit: each its range, text and actions (the outline's); a button adds one */
function tableRows(table: Obj, path: string, actions: (list: unknown[], listPath: string) => HTMLElement): HTMLElement[] {
  const rows = Array.isArray(table.rows) ? table.rows : [];
  const out: HTMLElement[] = rows.map((row, k) => {
    const data = isObj(row) ? row : {};
    const set = fieldset("midi-qol-entries-row", `${esc(rowTitle(data))}${button("removeRow", "fa-trash", { path, row: String(k) }, "midi-qol.Entries.Form.Remove")}`);
    const group = (label: string, value: string, data: Record<string, string>) => {
      const made = foundry.applications.fields.createFormGroup({ label: i18n(label), input: foundry.applications.fields.createTextInput({ name: `${NO_FORM}.${data.entriesField}`, value }) });
      tag(made, { entriesAt: `${path}.rows.${k}`, ...data });
      return made;
    };
    set.append(group("midi-qol.Entries.Form.Range", (Array.isArray(data.range) ? data.range : []).join("-"), { entriesField: "range", entriesRange: "1" }),
      group("midi-qol.Entries.Field.label", String(data.label ?? ""), { entriesField: "label" }), actions(Array.isArray(data.do) ? data.do : [], `${path}.rows.${k}.do`));
    return set;
  });
  const add = document.createElement("div");
  add.innerHTML = button("addRow", "fa-plus", { path }, "midi-qol.Entries.Form.AddRow");
  return [...out, add];
}

/** Which fields read the object at a path: an entry's, a who's (in a list), or its action's */
function fieldsFor(where: string, target: Obj): Fields | undefined {
  if (!where.includes(".")) return entryFields();
  if (/^\d+\.who\.\d+$/.test(where)) return whoFields();
  return actionFields(target.type);
}

/**
 * The entries of one document, edited in `container`
 * @param container the element the editor is drawn in
 * @param host reads and stores the list (`get`, `set`) and says what the editor offers
 */
export function mountEntries(container: HTMLElement, host: EntriesHost): void {
  container.querySelector(":scope > .midi-qol-entries")?.remove();
  const read = host.get();
  const stored: Obj[] = Array.isArray(read) ? read.filter(isObj).map(entry => foundry.utils.deepClone(entry)) : [];
  const actorItems = (host.actor?.items.contents ?? []).map(item => {
    const identifier = foundry.utils.getProperty(item, "system.identifier");
    const uses = Number(foundry.utils.getProperty(item, "system.uses.max")) > 0;
    return { identifier: typeof identifier === "string" && identifier ? identifier : item.name.slugify({ strict: true }), name: item.name, uses };
  });
  setEditedItem({ activities: host.activities ?? [], effects: host.effects ?? [], actorItems });
  setOfferedEvents(host.events ? [...host.events, ...stored.flatMap(entry => [entry.on ?? []].flat().filter((e): e is string => typeof e === "string"))] : undefined);
  const shown = host.view ??= {};
  // Sentences first; an editor's pane (one rule, opened from its sentence) is the outline
  shown.layout ??= host.single ? "outline" : "sentence";
  const context: SentenceContext = { home: host.home, activities: host.activities, effects: host.effects, parent: host.conditionParent ?? null };
  const sentences = shown.layout === "sentence";
  const names: Record<string, Record<string, string>> = {
    activity: Object.fromEntries((host.activities ?? []).flatMap(a => [[a.id, a.name ?? a.id], ...(a.identifier ? [[a.identifier, a.name ?? a.identifier]] : [])])),
    what: Object.fromEntries((host.effects ?? []).map(e => [e.id, e.name ?? e.id]))
  };
  const root = document.createElement("div");
  root.className = "midi-qol-entries";
  if (!host.single) {
    const bar = document.createElement("div");
    bar.className = "midi-qol-entries-layout";
    bar.innerHTML = button("layout", sentences ? "fa-list" : "fa-align-left", {}, sentences ? "midi-qol.Entries.Form.AsForm" : "midi-qol.Entries.Form.AsSentences");
    root.append(bar);
  }
  const choices = ruleChoices([...stored, ...(host.otherRules?.() ?? [])]);
  const drawFor = (own?: OwnChoice[]): OutlineDraw => {
    const draw: OutlineDraw = { view: shown, own, typeSelect, branching: BRANCHING, inline: sentences, nameOf: (key, value) => names[key]?.[value],
      tableRows: (table, path) => tableRows(table, path, (rows, rowsPath) => outlineActions(rows, rowsPath, draw)) };
    return draw;
  };
  if (host.settings && Object.keys(host.settings.fields).length) {
    const set = fieldset("midi-qol-entries-settings midi-qol-outline-rule", esc(i18n("midi-qol.Entries.Form.Settings")));
    set.append(...outlineFields(host.settings.fields, host.settings.values(), "settings", drawFor()));
    root.append(set);
  }
  stored.forEach((entry, i) => {
    // As sentences, the rule with what was clicked is the one opened
    if (!sentences || shown.open?.split(".")[0] === String(i)) {
      root.append(outlineRule(entry, i, drawFor(choices), { single: !!host.single, object: host.home === "object", done: sentences }));
      return;
    }
    sentenceScope(entry, context);
    const sentence = isEntry(entry) ? entrySentence(entry, context) : undefined;
    const lines = sentence?.lines.map(line => line.parts.map(part => part.text).join(" ")) ?? [];
    // The rule's when, condition, choice and options in words; named by its label, else by them (not an id no one wrote)
    const head = lines.slice(0, entry.choose ? 2 : 1).join("; ");
    const said = sentence?.options ? `${head} (${sentence.options})` : head || String(entry.id ?? i + 1);
    const labelled = typeof entry.label === "string" && !!entry.label;
    const controls = `${moveButtons("moveEntry", { index: String(i) })}${button("removeEntry", "fa-trash", { index: String(i) }, "midi-qol.Entries.Form.Remove")}`;
    const card = fieldset("midi-qol-entries-entry midi-qol-outline-rule", `${labelled ? esc(String(entry.label)) : `<a data-entries-action="open" data-path="${i}">${esc(said)}</a>`}${controls}`);
    card.append(...(labelled ? [sentenceLine(String(i), said)] : []), actionLines(Array.isArray(entry.do) ? entry.do : [], `${i}.do`, context));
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
    // A key added to an outline block: shown, its input focused, nothing stored until it has a value
    const adding = input.dataset.entriesAdd;
    if (adding !== undefined) {
      const key = readInput(input);
      if (typeof key !== "string" || !key) return;
      const field = `${input.dataset.entriesPrefix ?? ""}${key}`;
      (shown.adding ??= new Set()).add(`${adding}|${field}`);
      shown.focusNext = { at: adding, field };
      return mountEntries(container, host);
    }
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
      // Its condition and label stay; its branches where the new type has them, its rows while it is a table
      const keep = isObj(was) ? { ...(was.if ? { if: was.if } : {}), ...(was.label ? { label: was.label } : {}),
        ...(BRANCHING.has(type) ? Object.fromEntries(branchesOf(was).filter(([branch]) => branchKeys(type).includes(branch))) : {}),
        ...(type === "table" && Array.isArray(was.rows) ? { rows: was.rows } : {}) } : {};
      list[index] = { ...actionModel(type).initial, ...keep };
      shown.open = typePath;
      return save();
    }
    const where = input.dataset.entriesAt;
    const key = input.dataset.entriesField;
    if (where === undefined || !key) return;
    // The item's settings: read by their schema, saved by the host
    const settings = where === "settings" ? host.settings : undefined;
    const target = settings ? settings.values() : at(stored, where);
    let value = readInput(input);
    if (input.dataset.entriesJson) {
      try { value = String(value).trim() ? parseRuleText(String(value)) : undefined; }
      catch (err) { return void ui.notifications?.error(say("midi-qol.Entries.Form.BadJson", { message: err instanceof Error ? err.message : String(err) })); }
    } else if (input.dataset.entriesRange) {
      const [min, max] = String(value).split(/[-–]/).map(n => Number(n.trim()));
      value = Number.isFinite(min) ? [min, Number.isFinite(max) ? Math.max(min, max) : min] : undefined;
    } else if (isObj(target)) {
      value = readBy(fieldAt(settings ? settings.fields : fieldsFor(where, target), key, target), value);
      // One event is stored as itself; a rule keeps an id (a blank one is not taken)
      if (key === "on" && Array.isArray(value) && value.length === 1) value = value[0];
      if (key === "id" && where === String(Number(where)) && empty(value)) return;
    }
    if (Array.isArray(target)) {
      if (value === undefined) target.splice(Number(key), 1);
      else target[Number(key)] = value;
    } else if (isObj(target)) store(target, key, value);
    else return;
    return settings ? settings.save(key, value) : save();
  });

  root.addEventListener("click", async event => {
    const control = event.target instanceof Element ? event.target.closest<HTMLElement>("[data-entries-action], [data-entries-condition]") : null;
    if (!control) return;
    event.preventDefault();
    event.stopPropagation();
    if (control.dataset.entriesCondition !== undefined) {
      const input = control.parentElement?.querySelector("textarea");
      const { entriesAt: where, entriesField: key } = input?.dataset ?? {};
      if (!input || where === undefined || !key) return;
      // Saved to the rules as they are when it is submitted: this form may have been drawn again (and changed) meanwhile
      const onSubmit = async (value: string) => {
        const read = host.get();
        const fresh: Obj[] = Array.isArray(read) ? read.filter(isObj).map(entry => foundry.utils.deepClone(entry)) : [];
        const target = at(fresh, where);
        if (!isObj(target)) return;
        store(target, key, value.trim());
        await host.set(fresh.filter(isEntry));
      };
      const parent = host.conditionParent ?? null;
      // A rule's condition: the phrases and names its events give
      const shown = host.get();
      const rule = Array.isArray(shown) ? shown[Number(where.split(".")[0])] : undefined;
      const scope = [isObj(rule) ? rule.on : []].flat().filter((on): on is string => typeof on === "string");
      if (control.dataset.entriesCondition === "build") new ConditionBuilder({ value: input.value, label: host.label ?? "", parent, scope, onSubmit }).render({ force: true });
      else new ConditionEditor({ value: input.value, key: input.name, label: i18n("midi-qol.EntryEditor.Field.if"), parent, scope, onSubmit, onCancel: () => { } }).render({ force: true });
      return;
    }
    const { entriesAction: action, path = "", index = "", dir = "0", row = "", who = "", at: where = "", key = "", item = "" } = control.dataset;
    const parts = path.split(".");
    const list = path ? at(stored, parts.slice(0, -1).join(".")) : undefined;
    const j = Number(parts[parts.length - 1]);
    const entry = stored[Number(index)];
    // The layout, and which sentence is open: drawn again, nothing saved
    if (action === "fold") {
      const closed = shown.closed ??= new Set();
      if (!closed.delete(path)) closed.add(path);
      return mountEntries(container, host);
    }
    if (action === "unset") {
      const target = at(stored, where);
      if (!isObj(target)) return;
      store(target, key, undefined);
      shown.adding?.delete(`${where}|${key}`);
      return save();
    }
    if (action === "layout" || action === "open" || action === "close") {
      if (action === "layout") shown.layout = sentences ? "outline" : "sentence";
      // What was clicked is where its rule opens: an action's type, unfolded
      if (action === "open") {
        shown.open = path;
        shown.closed?.delete(path);
        if (path.includes(".")) shown.focusNext = { type: path };
      } else delete shown.open;
      return mountEntries(container, host);
    }
    const swap = (items: unknown[], from: number, step: number) => {
      const to = from + step;
      if (to < 0 || to >= items.length) return false;
      [items[from], items[to]] = [items[to], items[from]];
      return true;
    };
    // What was open may no longer be where it was
    if (action === "removeEntry" || action === "moveEntry") delete shown.open;
    if (action?.startsWith("remove") || action?.startsWith("move")) { shown.closed?.clear(); shown.adding?.clear(); }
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
        const now = Array.isArray(entry.who) ? entry.who : entry.who ? [entry.who] : [{ is: "self" }];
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
  // The outline needs room: midi's rules window is widened for it (never narrowed)
  if (root.querySelector(".midi-qol-outline-body")) {
    const element = container.closest<HTMLElement>(".midi-qol-object-settings");
    const app = element ? foundry.applications.instances.get(element.id) : undefined;
    if (app && (app.position.width as number | undefined ?? 0) < OUTLINE_WIDTH) app.setPosition({ width: OUTLINE_WIDTH });
  }
  const { at: where, field, type } = shown.focusNext ?? host.focus ?? {};
  delete shown.focusNext;
  const focused = type !== undefined ? root.querySelector<HTMLElement>(`[data-entries-type="${CSS.escape(type)}"]`)
    : where !== undefined && field ? root.querySelector<HTMLElement>(`[data-entries-at="${CSS.escape(where)}"][data-entries-field="${CSS.escape(field)}"]`) : null;
  focused?.scrollIntoView({ block: "center" });
  focused?.focus();
  // After the focus: a host replacing the focused field's control takes it over
  host.arranged?.(root);
}
