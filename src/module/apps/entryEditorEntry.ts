import { i18n } from "../../midi-qol.js";
import { actionKeyOf, actionSchema, registeredActionKeys, type ActionAspect, type ActionField } from "../lib/entries/engine.js";
import { creatureLabel, knownCreature } from "../lib/entries/creatureWords.js";
import type { EntryAction } from "../lib/entries/types.js";
import { choiceName } from "../lib/entries/sentences.js";
import { ACTIVITY_REF } from "../lib/entries/activityActions.js";
import { rowsOf, locateAction, CUSTOM, APPLIED, isPlain, shownValue, parsedValue, getByPath, deleteByPath, setByPath, optionLabel, type FieldOption } from "./entryEditorFields.js";
import { verbTerms, optionList } from "../lib/entries/editorServices.js";
import { type Draft, VERB_KIND, BRANCHING, CONDITION_FIELD, type EditorState } from "./entryEditorState.js";
import { editedItem, entryForSave } from "./entryEditorHomes.js";

/* The entry editor's an entry's pane: its action cards, its choice: functions of its state (entryEditorState.ts) */

/** The parsed action list, or undefined while its JSON doesn't parse */
export function actionsOf(draft: Draft): EntryAction[] | undefined {
  try {
    const list = JSON.parse(draft.raw.do || "[]");
    return Array.isArray(list) ? list : undefined;
  } catch { return undefined; }
}

/**
 * M32d step 2 (and the follow-up): each action as a card, its nested then / else actions (a save's or check's) as
 * cards under it, each card's path its place (`0`, `0_then_1`); an action without a schema is its own JSON
 */
/** The entry's own choice as parsed from its JSON: its key (the entry's id) and its name for the actions' For / To lists */
export function choiceOf(ed: EditorState, draft: Draft): { declaration: Record<string, unknown>, id: string, name: string } | undefined {
  let declaration: unknown;
  try { declaration = draft.raw.choose ? JSON.parse(draft.raw.choose) : undefined; } catch { return undefined; }
  if (!declaration || typeof declaration !== "object" || Array.isArray(declaration)) return undefined;
  const id = entryForSave(draft).id ?? "";
  const record = declaration as Record<string, unknown>;
  return { declaration: record, id, name: choiceName(record.label) ?? id };
}

/** A choice of one of a dnd5e list: the list its options are of */
export const CHOICE_LISTS: Record<string, string> = { damageType: "damageTypes", ability: "abilities", skill: "skills", creatureType: "creatureTypes" };
/** A choice's listed options as values (an option may be { value, label }) */
export const choiceValues = (options: unknown): string[] =>
  (Array.isArray(options) ? options : []).map(o => typeof o === "string" ? o : String((o as { value?: unknown })?.value ?? "")).filter(Boolean);

/** The choice's fields: what is chosen, its label, how many, how long it is kept */
export function choiceContext(ed: EditorState, draft: Draft) {
  const choice = choiceOf(ed, draft)?.declaration ?? {};
  const kind = typeof choice.kind === "string" ? choice.kind : "";
  const keep = (choice.keep as { per?: string } | undefined)?.per ?? "";
  const option = (value: string, label: string, selected: boolean) => ({ value, label, selected });
  return {
    has: !!kind,
    kinds: ["", "targets", "option", "conditions", "damageType", "ability", "skill", "creatureType", "number", "allocate"].map(k => option(k, i18n(`midi-qol.EntryEditor.ChoiceKind.${k || "none"}`), k === kind)),
    isConditions: kind === "conditions",
    // Which of the list may be chosen (none ticked: all of it); an option choice's own values
    listOptions: CHOICE_LISTS[kind] ? optionList(CHOICE_LISTS[kind]).map(o => option(o.value, o.label, choiceValues(choice.options).includes(o.value))) : undefined,
    isOption: kind === "option",
    optionsText: choiceValues(choice.options).join(", "),
    from: Array.isArray(choice.from) ? choice.from.join(", ") : "",
    label: typeof choice.label === "string" ? choice.label : "",
    min: choice.min ?? "", max: choice.max ?? "",
    keeps: ["", "turn", "round"].map(k => option(k, i18n(`midi-qol.EntryEditor.ChoiceKeep.${k || "use"}`), k === keep))
  };
}

/** A value that says something: not unset, empty, false or an empty list / object */
function filled(value: unknown): boolean {
  return !(value === undefined || value === null || value === "" || value === false || (Array.isArray(value) && !value.length)
    || (typeof value === "object" && !Array.isArray(value) && !Object.keys(value as object).length));
}
const under = (field: ActionField, aspect: ActionAspect) => field.path === aspect.path || field.path.startsWith(`${aspect.path}.`);
/** A card's "which thing" selects are named by the thing's place in its schema's list; the one that adds a thing */
export const ASPECT_NEW = "new";

/** The optional fields shown though empty: chosen from an "Add an option" list, for the entry now in the pane */
export function revealedOf(ed: EditorState, draft: Draft | undefined): Set<string> {
  if (ed.revealedFor !== draft) { ed.revealed.clear(); ed.revealedFor = draft; }
  return ed.revealed;
}

/** The entry's own optional fields (how it is offered, its storage): each shown when in use or chosen; `add`: the others, to choose from */
export function paneOptions(ed: EditorState, draft: Draft) {
  const entry = draft.entry;
  const revealed = revealedOf(ed, draft);
  const used: Record<string, boolean> = {
    offer: !!entry?.offer, activity: !!entry?.activity, cost: !!entry?.cost, limit: !!entry?.limit,
    group: !!(entry?.group || entry?.groupLimit || entry?.stacks), on: false, id: false
  };
  const shown: Record<string, boolean> = {};
  const add: { value: string, label: string }[] = [];
  for (const [id, inUse] of Object.entries(used)) {
    shown[id] = inUse || revealed.has(`pane|${id}`);
    if (!shown[id]) add.push({ value: `pane|${id}`, label: i18n(`midi-qol.EntryEditor.Field.${id}`) });
  }
  return { shown, add };
}

export function actionCards(ed: EditorState, draft: Draft) {
  const list = actionsOf(draft);
  if (!list) return undefined;
  // The For / To lists offer the entry's own choice by name
  const own = choiceOf(ed, draft);
  ed.cardsChoice = own && typeof own.declaration.kind === "string" && own.id ? { id: own.id, name: own.name, kind: own.declaration.kind } : undefined;
  // A vocabulary's verbs after midi's kinds: choosing one writes its actions in place
  const kinds = [...registeredActionKeys().sort().map(key => ({ value: key, label: actionSchema(key).label })),
    ...verbTerms().map(verb => ({ value: `${VERB_KIND}${verb.id}`, label: verb.label }))];
  const cards: object[] = [];
  const revealed = revealedOf(ed, draft);
  const optionOf = (path: string, field: ActionField) => `act|${path}|${field.path}`;
  const walk = (actions: EntryAction[], prefix: string | undefined, depth: number, branch?: string) => {
    actions.forEach((action, i) => {
      const path = prefix === undefined ? `${i}` : `${prefix}_${branch}_${i}`;
      const key = action && typeof action === "object" ? actionKeyOf(action) : undefined;
      const { schema } = key ? actionSchema(key) : { schema: undefined };
      const branches = !!key && BRANCHING.has(key);
      const hasBranches = !!action && typeof action === "object" && ("then" in action || "else" in action);
      const all = schema && (branches || !hasBranches) ? [...schema.fields, CONDITION_FIELD] : undefined;
      // Its main field and the fields in use; the others in the form but not shown until chosen from "Add an option"
      const inUse = (field: ActionField) => filled(getByPath(action, field.path));
      // An action of separate things: each one in use is a "which" select and its fields; one more select adds a thing
      const things = all ? schema?.aspects ?? [] : [];
      const used = things.filter(aspect => filled(getByPath(action, aspect.path)));
      const option = (aspect: ActionAspect, selected: boolean) => ({ value: aspect.path, label: i18n(aspect.label), selected });
      const free = things.filter(aspect => !used.includes(aspect));
      const aspects = used.map(aspect => ({
        name: `act.${path}.aspect.${things.indexOf(aspect)}`,
        options: [option(aspect, true), ...free.map(a => option(a, false))],
        fields: all!.filter(field => under(field, aspect)).map(field => fieldContext(ed, path, field, action, key))
      }));
      const aspectAdd = free.length ? { name: `act.${path}.aspect.${ASPECT_NEW}`, first: !used.length, options: free.map(a => option(a, false)) } : undefined;
      const plain = all?.filter(field => !things.some(aspect => under(field, aspect)));
      const shown = plain?.filter((field, n) => (n === 0 && !things.length) || inUse(field) || revealed.has(optionOf(path, field)));
      const fields = shown?.map(field => fieldContext(ed, path, field, action, key));
      const more = plain?.filter(field => !shown!.includes(field)).map(field => ({ ...fieldContext(ed, path, field, action, key), option: optionOf(path, field) }));
      cards.push({
        path, key, depth, form: !!fields, aspects, aspectAdd, indent: depth * 16, branchLabel: i === 0 && (branch === "then" || branch === "else") ? i18n(`midi-qol.EntryEditor.Branch.${branch}`) : undefined,
        first: i === 0, last: i === actions.length - 1, canBranch: branches && !!fields, canAddRow: key === "table" && !!fields,
        kinds: kinds.map(k => ({ ...k, selected: k.value === key })), fields, more, json: fields ? undefined : JSON.stringify(action, null, 2)
      });
      if (fields && branches) for (const b of ["then", "else"] as const) {
        const nested = (action as Record<string, unknown>)[b];
        if (Array.isArray(nested) && nested.length) walk(nested as EntryAction[], path, depth + 1, b);
      }
      // A table's rows: each its own card (range, text), its actions as cards under it
      if (fields && key === "table") (rowsOf(action) ?? []).forEach((row, k) => {
        cards.push({ row: true, path, k, number: k + 1, indent: (depth + 1) * 16, name: `act.${path}.row.${k}`, min: row.range?.[0] ?? "", max: row.range?.[1] ?? row.range?.[0] ?? "", label: row.label ?? "" });
        walk(Array.isArray(row.do) ? row.do : [], path, depth + 2, `row${k}`);
      });
    });
  };
  walk(list, undefined, 0);
  return cards;
}

/** The choices of a field shown as a select; undefined for the others */
export function fieldOptions(ed: EditorState, field: ActionField): FieldOption[] | undefined {
  // Who an action is for / goes to: the use's target, yourself, the attacker, or the entry's choice of targets
  // A field's own labelled list (the use action's targets) before the shared who words
  if ((field.path === "for" || field.path === "to") && typeof field.options !== "function") {
    const listed = field.type === "select" && Array.isArray(field.options) ? field.options as string[] : ["", "target", "self", "source"];
    const own = ed.cardsChoice?.kind === "targets" ? ed.cardsChoice : undefined;
    return [...listed.map(v => ({ value: v, label: !v ? i18n("midi-qol.EntryEditor.Default") : knownCreature(v) ? creatureLabel(v) : optionLabel(field.path, v) })),
      ...(own ? [{ value: own.id, label: creatureLabel("choice", { name: own.name }) }] : [])];
  }
  switch (field.type) {
    case "select":
    case "multiselect": {
      const options = field.options;
      if (typeof options === "function") return [...options()];
      // What the entry's own choice picked, where the field takes one
      const chosen = field.choice && ed.cardsChoice?.kind === field.choice
        ? [{ value: `@choices.${ed.cardsChoice.id}`, label: i18n("midi-qol.EntryEditor.Chosen").replace("{name}", ed.cardsChoice.name) }] : [];
      if (options && "list" in options) return [...chosen, ...(options.include ?? []).map(value => ({ value, label: i18n(`midi-qol.Entries.Option.${value}`) })), ...optionList(options.list)];
      return (options ?? []).map(v => ({ value: v, label: v ? optionLabel(field.path, v) : i18n("midi-qol.EntryEditor.Default") }));
    }
    case "activity": return activityOptions(ed);
    case "tristate": return [{ value: "true", label: i18n("Yes") }, { value: "false", label: i18n("No") }];
    case "effectRef": {
      const effects = [...(editedItem(ed)?.effects ?? [])].map(e => ({ value: e.name, label: e.name }));
      const statuses = CONFIG.statusEffects.filter(s => s.id && !effects.some(e => e.value === s.id))
        .map(s => ({ value: s.id, label: `${i18n(s.name ?? s.id)} (${i18n("midi-qol.EntryEditor.Status")})` }));
      return [...effects, ...statuses, { value: APPLIED, label: i18n("midi-qol.EntryEditor.AppliedByItem") }];
    }
    default: return undefined;
  }
}

export function fieldContext(ed: EditorState, path: string, field: ActionField, action: EntryAction, key: string | undefined) {
  const value = getByPath(action, field.path);
  const name = `act.${path}.f.${field.path}`;
  if (field.type === "rollSpec") return { name, label: field.label, type: field.type, rollSpec: rollSpecContext(ed, name, value, key === "check") };
  if (field.type === "multiselect") {
    const chosen = [value ?? []].flat().map(String);
    const options = fieldOptions(ed, field) ?? [];
    // A value the list doesn't know (an old custom type) stays chosen and shown
    const unknown = chosen.filter(v => !options.some(o => o.value === v)).map(v => ({ value: v, label: `${v} ?` }));
    return { name, label: field.label, type: "multiselect", options: [...options, ...unknown].map(o => ({ ...o, selected: chosen.includes(o.value) })) };
  }
  const options = fieldOptions(ed, field);
  const shown = shownValue(field, value, options);
  const widget = options ? "select" : shown.custom ? "text" : ["boolean", "number", "condition"].includes(field.type) ? field.type : "text";
  return {
    name, label: field.label, type: widget, custom: shown.custom,
    value: options ? undefined : shown.text,
    checked: shown.text === true,
    options: options ? [...(options.some(o => o.value === "") ? [] : [{ value: "", label: i18n("midi-qol.EntryEditor.Default") }]), ...options,
      ...(shown.custom ? [{ value: CUSTOM, label: `${i18n("midi-qol.EntryEditor.Custom")}: ${JSON.stringify(value)}` }] : [])]
      .map(o => ({ ...o, selected: o.value === shown.text })) : undefined
  };
}

export function activityOptions(ed: EditorState): { value: string, label: string }[] {
  const activities = [...((editedItem(ed)?.system as { activities?: Iterable<{ id: string, name?: string }> } | undefined)?.activities ?? [])];
  return activities.map(a => ({ value: `${ACTIVITY_REF}${a.id}`, label: a.name ?? a.id }));
}

/** A save's or check's what: the applying activity's (saves), one of the item's activities, or ability / skill / DC */
export function rollSpecContext(ed: EditorState, name: string, value: unknown, check: boolean) {
  const mode = typeof value === "string" && value.startsWith(ACTIVITY_REF) ? "activity"
    : value && typeof value === "object" ? "custom" : check ? "custom" : "applying";
  const spec = value && typeof value === "object" ? value as { ability?: string | string[], skill?: string | string[], dc?: unknown } : {};
  const config = (CONFIG as unknown as { DND5E?: { abilities?: Record<string, { label?: string }>, skills?: Record<string, { label?: string }> } }).DND5E ?? {};
  const ability = [spec.ability ?? []].flat()[0] ?? "";
  const skill = [spec.skill ?? []].flat()[0] ?? "";
  const modes = [...(check ? [] : ["applying"]), "activity", "custom"];
  return {
    modeName: `${name}.mode`, activityName: `${name}.activity`, abilityName: `${name}.ability`, skillName: `${name}.skill`, dcName: `${name}.dc`,
    check, custom: mode === "custom", activity: mode === "activity",
    modes: modes.map(m => ({ value: m, label: i18n(`midi-qol.EntryEditor.RollSpec.${m}`), selected: m === mode })),
    activities: activityOptions(ed).map(o => ({ ...o, value: o.value.slice(ACTIVITY_REF.length), selected: value === o.value })),
    abilities: Object.entries(config.abilities ?? {}).map(([k, v]) => ({ value: k, label: i18n(v.label ?? k), selected: k === ability })),
    skills: [{ value: "", label: "—", selected: !skill }, ...Object.entries(config.skills ?? {}).map(([k, v]) => ({ value: k, label: i18n(v.label ?? k), selected: k === skill }))],
    dc: spec.dc ?? ""
  };
}

/**
 * The cards' fields read back into the action list. Only a field whose widget was changed is written: what a widget
 * can't show (a formula in a number, a list of abilities) and keys the card doesn't name stay as they are stored.
 */
export function readActionCards(ed: EditorState, draft: Draft, data: Record<string, unknown>) {
  const list = actionsOf(draft);
  if (!list) return;
  const paths = new Set(Object.keys(data).filter(k => k.startsWith("act.")).map(k => k.split(".")[1]));
  for (const path of paths) {
    const at = locateAction(list, path);
    if (!at) continue;
    const action = at.list[at.index] as Record<string, unknown>;
    const json = data[`act.${path}.json`];
    if (typeof json === "string") {
      try { at.list[at.index] = JSON.parse(json); } catch { draft.problems.push(`do[${path}]: JSON`); }
      continue;
    }
    const key = actionKeyOf(action);
    const kind = data[`act.${path}.kind`];
    // A new kind: a fresh action of that kind (its condition and label kept)
    if (typeof kind === "string" && kind.startsWith(VERB_KIND)) {
      const verb = verbTerms().find(v => v.id === kind.slice(VERB_KIND.length));
      if (verb) at.list.splice(at.index, 1, ...verb.make());
      continue;
    }
    if (typeof kind === "string" && kind && kind !== key) {
      const initial = actionSchema(kind).schema?.initial;
      at.list[at.index] = { ...(action.if ? { if: action.if as string } : {}), ...(action.label ? { label: action.label } : {}), [kind]: initial === undefined ? "" : foundry.utils.deepClone(initial) };
      continue;
    }
    const schema = key ? actionSchema(key).schema : undefined;
    // What the widgets showed: the action before any of this card's fields is written (two fields can share a key)
    const before = foundry.utils.deepClone(action);
    // A thing switched to another, taken away (the blank choice) or added: the old one's value goes, the new one starts at its initial
    (schema?.aspects ?? []).forEach((aspect, n) => {
      const chosen = data[`act.${path}.aspect.${n}`];
      if (typeof chosen !== "string" || chosen === aspect.path) return;
      deleteByPath(action, aspect.path);
      const next = schema!.aspects!.find(a => a.path === chosen);
      if (next && !filled(getByPath(action, next.path))) setByPath(action, next.path, foundry.utils.deepClone(next.initial));
    });
    const added = schema?.aspects?.find(a => a.path === data[`act.${path}.aspect.${ASPECT_NEW}`]);
    if (added && !filled(getByPath(action, added.path))) setByPath(action, added.path, foundry.utils.deepClone(added.initial));
    for (const field of [...(schema?.fields ?? []), CONDITION_FIELD]) {
      const name = `act.${path}.f.${field.path}`;
      if (field.type === "rollSpec") { readRollSpec(ed, action, field, name, data, key === "check"); continue; }
      if (field.type === "multiselect") {
        if (!(name in data)) continue;
        const chosen = ([] as unknown[]).concat(data[name] ?? []).map(String).filter(Boolean);
        if (JSON.stringify(chosen) === JSON.stringify([getByPath(before, field.path) ?? []].flat().map(String))) continue;
        if (chosen.length) setByPath(action, field.path, chosen);
        else deleteByPath(action, field.path);
        continue;
      }
      if (!(name in data) && field.type !== "boolean") continue;
      const shown = shownValue(field, getByPath(before, field.path), fieldOptions(ed, field));
      const submitted = field.type === "boolean" ? !!data[name] : String(data[name] ?? "");
      if (submitted === shown.text) continue;
      const value = typeof submitted === "boolean" ? submitted : parsedValue(field, submitted, shown.custom);
      const nothing = value === undefined || value === false && field.type === "boolean" || (Array.isArray(value) && !value.length);
      if (!nothing) setByPath(action, field.path, value);
      // the action's own key stays (end: true and the like are its value)
      else if (field.path === key) action[key] = value ?? "";
      else deleteByPath(action, field.path);
    }
    // A table's row cards: the range and text of each, where changed
    if (key === "table") (rowsOf(action) ?? []).forEach((row, k) => {
      const name = `act.${path}.row.${k}`;
      if (!(`${name}.min` in data)) return;
      const min = Number(data[`${name}.min`]), max = Number(data[`${name}.max`] ?? min);
      if (Number.isFinite(min) && Number.isFinite(max) && (row.range?.[0] !== min || (row.range?.[1] ?? row.range?.[0]) !== max)) row.range = [min, Math.max(min, max)];
      const label = String(data[`${name}.label`] ?? "");
      if (label !== (row.label ?? "")) row.label = label;
    });
  }
  draft.raw.do = JSON.stringify(list, null, 2);
}

/** A save's or check's what, read back: only the parts changed (other abilities or keys of a spec are kept) */
export function readRollSpec(ed: EditorState, action: Record<string, unknown>, field: ActionField, name: string, data: Record<string, unknown>, check: boolean) {
  if (!(`${name}.mode` in data)) return;
  const stored = getByPath(action, field.path);
  const was = rollSpecContext(ed, name, stored, check);
  const wasMode = was.custom ? "custom" : was.activity ? "activity" : "applying";
  const text = (part: string) => String(data[`${name}.${part}`] ?? "");
  const mode = text("mode");
  if (mode !== wasMode) {
    const value = mode === "applying" ? "applying" : mode === "activity" ? `${ACTIVITY_REF}${text("activity")}`
      : { ability: text("ability"), ...(text("skill") ? { skill: text("skill") } : {}), dc: Number.isNumeric(text("dc")) ? Number(text("dc")) : text("dc") };
    return void setByPath(action, field.path, value);
  }
  if (mode === "activity") {
    if (`${ACTIVITY_REF}${text("activity")}` !== stored) setByPath(action, field.path, `${ACTIVITY_REF}${text("activity")}`);
    return;
  }
  if (mode !== "custom") return;
  const spec: Record<string, unknown> = isPlain(stored) ? { ...stored } : {};
  const selected = (options: { value: string, selected: boolean }[]) => options.find(o => o.selected)?.value ?? "";
  let changed = false;
  if (text("ability") !== selected(was.abilities)) { spec.ability = text("ability"); changed = true; }
  if (check && text("skill") !== selected(was.skills)) {
    if (text("skill")) spec.skill = text("skill"); else delete spec.skill;
    changed = true;
  }
  if (text("dc") !== String(was.dc)) { spec.dc = Number.isNumeric(text("dc")) ? Number(text("dc")) : text("dc"); changed = true; }
  if (changed) setByPath(action, field.path, spec);
}
