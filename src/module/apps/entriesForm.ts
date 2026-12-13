import { i18n } from "../../midi-qol.js";
import { moreFields } from "../lib/entries/actionExtensions.js";
import { setEditedItem } from "../lib/entries/actionModels.js";
import { actionModel, actionLabel, registeredActionKeys } from "../lib/entries/engine.js";
import { actionFields, entryFields, setOfferedEvents, whoFields } from "../lib/entries/entryModel.js";
import { verbTerms } from "../lib/entries/editorServices.js";
import { actionText, conditionInWords, entrySentence, sentenceScope, type SentenceContext } from "../lib/entries/sentences.js";
import type { Entry, EntryAction, EntryHome } from "../lib/entries/types.js";
import { ConditionEditor } from "./ConditionEditor.js";
import { ConditionBuilder } from "./ConditionBuilder.js";
import { NO_FORM, at, button, empty, esc, fieldAt, fieldset, foldUnlessSet, groupsOf, isObj, jsonGroup, moveButtons, readBy, readInput, say, store, tag, type Fields, type Obj, type OwnChoice, withMore } from "./entriesFields.js";
import { sentenceBody, sentenceLine } from "./entriesSentence.js";
import { parseRuleText } from "../lib/entries/ruleText.js";

/*
 * A document's entries edited in place, drawn from data models: the entry's own fields (entryFields) and each action's
 * model (actionModels.ts). Host-independent: `get` reads the stored list, `set` saves the whole list (the host's sheet
 * then draws again). Its inputs belong to no form (`form` names a form that doesn't exist), so the host sheet's own
 * submit never sees them; a change is read by the field it came from and saved at once. A value no field can show
 * (another shape, an action with no model) is edited as JSON; keys a model doesn't name are kept.
 *
 * Two layouts of the same fields (`view.layout`): sentences (the first shown) and the form. As sentences each rule and
 * action reads in words until clicked; an opened action with a template (sentenceTemplates.ts) has its inputs in the sentence, its
 * other fields under it.
 */

/** What a list of actions is drawn with: the rule's own choice (fields of its kind offer it), the layout, whose words */
interface Draw { own: OwnChoice | undefined, view: EntriesView, context: SentenceContext }

/** How a host's entries are shown; the host keeps it between draws */
/** `more`: the More folds the reader opened, by where their action is */
export interface EntriesView { layout?: "form" | "sentence", open?: string, more?: Set<string> }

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
  /** The item's settings (lib/entries/config.ts configSchema): drawn first, a change saved by `save` */
  settings?: { fields: Fields, values(): Obj, save(key: string, value: unknown): Promise<unknown> };
}

/** Actions whose then / else run on their result */
const BRANCHING = new Set(["save", "check", "use", "tally", "ask", "grantAttacks", "move", "opportunityAttack", "retarget"]);

const isAction = (action: unknown): action is Obj & EntryAction => isObj(action) && typeof action.type === "string";

const isEntry = (entry: Obj): entry is Obj & Entry => typeof entry.id === "string" && Array.isArray(entry.do);

/** A vocabulary's verb in the type list: choosing it writes its actions in place */
const VERB = "verb:";

function typeSelect(path: string, selected?: string): string {
  const keys = registeredActionKeys().sort((a, b) => actionLabel(a).localeCompare(actionLabel(b)));
  const verbs = verbTerms().map(verb => `<option value="${VERB}${esc(verb.id)}">${esc(verb.label)}</option>`).join("");
  const unknown = selected && !keys.includes(selected) ? `<option value="${esc(selected)}" selected>${esc(selected)}</option>` : "";
  const prompt = selected ? "" : `<option value="">${esc(i18n("midi-qol.Entries.Form.AddAction"))}</option>`;
  return `<select data-entries-type="${path}" form="${NO_FORM}" aria-label="${esc(i18n("midi-qol.Entries.Form.ActionType"))}">${prompt}${unknown}${keys.map(k => `<option value="${k}" ${k === selected ? "selected" : ""}>${esc(actionLabel(k))}</option>`).join("")}${verbs}</select>`;
}

/** A list of actions: each a fieldset of its fields, its branches or rows under it; a select at the end adds one */
function actionList(list: unknown[], listPath: string, draw: Draw): HTMLElement {
  const { own, view, context } = draw;
  const wrapper = document.createElement("div");
  wrapper.className = "midi-qol-entries-actions";
  list.forEach((action, j) => {
    const path = `${listPath}.${j}`;
    const type = isObj(action) && typeof action.type === "string" ? action.type : undefined;
    const fields = isObj(action) ? actionFields(type) : undefined;
    const sentences = view.layout === "sentence";
    // As sentences, an action reads in words until opened
    const words = sentences && view.open !== path && isAction(action)
      ? `${actionText(action, context)}${action.if ? ` ${i18n("midi-qol.Sentence.If")} ${conditionInWords(action.if)}` : ""}` : undefined;
    const closed = words !== undefined;
    const done = sentences ? button("close", "fa-check", {}, "midi-qol.Entries.Form.Done") : "";
    const set = closed ? sentenceLine(path, words)
      : fieldset("midi-qol-entries-action", `${typeSelect(path, type ?? "")}${moveButtons("move", { path })}${button("remove", "fa-trash", { path }, "midi-qol.Entries.Form.Remove")}${done}`);
    if (closed) wrapper.classList.add("midi-qol-entries-read");
    else if (fields && isObj(action)) set.append(...(sentences ? sentenceBody(fields, action, path, own, view.more ??= new Set()) : withMore(fields, action, path, own, moreFields(type ?? ""), view.more ??= new Set())));
    else set.append(jsonGroup("midi-qol.Entries.Form.Json", action, { entriesAt: listPath, entriesField: String(j) }));
    if (isObj(action)) {
      for (const branch of ["then", "else"] as const) {
        const nested = action[branch];
        if (!BRANCHING.has(type ?? "") && !Array.isArray(nested)) continue;
        if (closed && !(Array.isArray(nested) && nested.length)) continue;
        const sub = fieldset("midi-qol-entries-branch", esc(i18n(`midi-qol.EntryEditor.Branch.${branch}`)));
        sub.append(actionList(Array.isArray(nested) ? nested : [], `${path}.${branch}`, draw));
        set.append(foldUnlessSet(sub, nested));
      }
      if (type === "table") set.append(...tableRows(action, path, draw));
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
function tableRows(table: Obj, path: string, draw: Draw): HTMLElement[] {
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
    set.append(rangeGroup, labelGroup, actionList(Array.isArray(data.do) ? data.do : [], `${path}.rows.${k}.do`, draw));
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
  // Sentences first; an editor's pane (one rule, opened from its sentence) is the form
  shown.layout ??= host.single ? "form" : "sentence";
  const context: SentenceContext = { home: host.home, activities: host.activities, effects: host.effects, parent: host.conditionParent ?? null };
  const sentences = shown.layout === "sentence";
  const root = document.createElement("div");
  root.className = "midi-qol-entries";
  if (!host.single) {
    const bar = document.createElement("div");
    bar.className = "midi-qol-entries-layout";
    bar.innerHTML = button("layout", sentences ? "fa-list" : "fa-align-left", {}, sentences ? "midi-qol.Entries.Form.AsForm" : "midi-qol.Entries.Form.AsSentences");
    root.append(bar);
  }
  if (host.settings && Object.keys(host.settings.fields).length) {
    const set = fieldset("midi-qol-entries-settings", esc(i18n("midi-qol.Entries.Form.Settings")));
    set.append(...groupsOf(host.settings.fields, host.settings.values(), "settings", "", undefined));
    root.append(set);
  }
  stored.forEach((entry, i) => {
    if (sentences) sentenceScope(entry, context);
    const sentence = isEntry(entry) ? entrySentence(entry, context) : undefined;
    const lines = sentence?.lines.map(line => line.parts.map(part => part.text).join(" ")) ?? [];
    // One rule (an editor's pane, which names it): its label only; else unnamed, its sentence's first line names it, not an id no one wrote
    const name = host.single ? (typeof entry.label === "string" ? entry.label : "") : [entry.label, lines[0], entry.id].find(v => typeof v === "string" && v) ?? String(i + 1);
    // As sentences: the rule's when, condition, choice and options in words until opened; its actions' words are its
    const read = sentences ? sentence : undefined;
    const closed = !!read && shown.open !== String(i);
    const head = closed ? lines.slice(0, entry.choose ? 2 : 1).join("; ") : "";
    const said = read?.options ? `${head} (${read.options})` : head;
    // Closed and unnamed: its title is its sentence, opened by a click
    const titled = closed && !(typeof entry.label === "string" && entry.label) && !!lines.length;
    const done = sentences ? button("close", "fa-check", {}, "midi-qol.Entries.Form.Done") : "";
    const controls = host.single ? "" : `${moveButtons("moveEntry", { index: String(i) })}${button("removeEntry", "fa-trash", { index: String(i) }, "midi-qol.Entries.Form.Remove")}${done}`;
    const title = titled ? `<a data-entries-action="open" data-path="${i}">${esc(said)}</a>` : esc(String(name));
    const card = fieldset("midi-qol-entries-entry", `${title}${controls}`);
    const choose = isObj(entry.choose) ? entry.choose : undefined;
    const own: OwnChoice | undefined = choose && typeof entry.id === "string"
      ? { kind: typeof choose.kind === "string" ? choose.kind : undefined, id: entry.id, label: typeof choose.label === "string" ? choose.label : undefined } : undefined;
    // `on` is a list in the form, one event stored as a string; who has its own groups (one, or a list)
    const { who: _who, ...fields } = entryFields();
    const names = Object.keys(fields);
    // In the order the rule's sentence reads: when, if, what is asked and what it costs; its actions; then who and the rest
    const WHEN = ["on", "distance"], ASKED = ["if", "choose", "offer", "cost"];
    const pick = (keys: string[]) => Object.fromEntries(keys.filter(k => k in fields).map(k => [k, fields[k]]));
    const drawn = { ...entry, on: [entry.on ?? []].flat() };
    const actions = actionList(Array.isArray(entry.do) ? entry.do : [], `${i}.do`, { own, view: shown, context });
    if (closed) card.append(...(titled ? [] : [sentenceLine(String(i), said)]), actions);
    else {
      // The form says the rule it makes first (a pane's host says it itself)
      if (!host.single && lines.length) {
        const preview = document.createElement("div");
        preview.className = "midi-qol-entries-preview";
        preview.textContent = lines.join(" ");
        card.append(preview);
      }
      card.append(...groupsOf(pick(WHEN), drawn, String(i), "", own), ...groupsOf(pick(ASKED), drawn, String(i), "", own), actions,
        // An object's rules (a door's) are about the object: no who
        ...(host.home === "object" ? [] : whoGroups(entry, i)), ...groupsOf(pick(names.filter(k => !WHEN.includes(k) && !ASKED.includes(k))), drawn, String(i), "", own));
    }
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
      // Its condition and label stay; its branches where the new type has them, its rows while it is a table
      const keep = isObj(was) ? { ...(was.if ? { if: was.if } : {}), ...(was.label ? { label: was.label } : {}),
        ...(BRANCHING.has(type) ? { ...(Array.isArray(was.then) ? { then: was.then } : {}), ...(Array.isArray(was.else) ? { else: was.else } : {}) } : {}),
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
      if (control.dataset.entriesCondition === "build") new ConditionBuilder({ value: input.value, label: host.label ?? "", parent, onSubmit }).render({ force: true });
      else new ConditionEditor({ value: input.value, key: input.name, label: i18n("midi-qol.EntryEditor.Field.if"), parent, onSubmit, onCancel: () => { } }).render({ force: true });
      return;
    }
    const { entriesAction: action, path = "", index = "", dir = "0", row = "", who = "", at: where = "", key = "", item = "" } = control.dataset;
    const parts = path.split(".");
    const list = path ? at(stored, parts.slice(0, -1).join(".")) : undefined;
    const j = Number(parts[parts.length - 1]);
    const entry = stored[Number(index)];
    // The layout, and which sentence is open: drawn again, nothing saved
    if (action === "layout" || action === "open" || action === "close") {
      if (action === "layout") shown.layout = sentences ? "form" : "sentence";
      if (action === "open") shown.open = path;
      else delete shown.open;
      return mountEntries(container, host);
    }
    const swap = (items: unknown[], from: number, step: number) => {
      const to = from + step;
      if (to < 0 || to >= items.length) return false;
      [items[from], items[to]] = [items[to], items[from]];
      return true;
    };
    // What was open may no longer be where it was
    if (action === "removeEntry" || action === "moveEntry" || action === "remove" || action === "move" || action === "removeRow") delete shown.open; shown.more?.clear();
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
