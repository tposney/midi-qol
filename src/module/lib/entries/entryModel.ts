import { i18n } from "../../../midi-qol.js";
import { actorItemUsesChoices, itemActivityChoices } from "./actionModels.js";
import { actionModel, nameProblems, registeredEvents } from "./engine.js";
import { BRANCH_KEYS, branchKeys } from "./branches.js";
import { fits, modelFields, shaped } from "./modelFields.js";
import { creatureLabel } from "./creatureWords.js";
import { extensionGroups } from "./actionExtensions.js";
import { choiceKinds, choiceSources } from "../choices.js";

/*
 * A rule's own fields as a schema (what it is called, when, for whom, its condition, choice, cost and limits), beside
 * its actions' models (actionModels.ts): what the entries form draws and reads a rule with. Made when first asked
 * for (Foundry's field classes exist only after init).
 */

type Field = foundry.data.fields.DataField.Any;
type Fields = foundry.data.fields.DataSchema;

const say = (key: string) => i18n(key);
const has = (key: string) => !!game.i18n?.has(key);
const opt = { required: false, blank: true } as const;
const F = (key: string) => `midi-qol.EntryEditor.Field.${key}`;
/** A select's choices worded from `midi-qol.EntryEditor.<prefix>.<value>`, else the value */
const words = (prefix: string, values: string[]) => () => Object.fromEntries(values.map(v => [v, has(`midi-qol.EntryEditor.${prefix}.${v}`) ? say(`midi-qol.EntryEditor.${prefix}.${v}`) : v]));


/** The events the rule being drawn may be on (a host's own list: an object's triggers); none: every registered event */
let offeredEvents: Set<string> | undefined;
export function setOfferedEvents(events: readonly string[] | undefined): void { offeredEvents = events ? new Set(events) : undefined; }

let entrySchema: Fields | undefined;

/**
 * A choice's fields: an entry's `choose` (which adds `keep` and `if`) and the `ask` action (which adds its `id`) share
 * them, so a choice asked as a rule is taken and one asked by an action offer the same
 */
export function choiceFields(): Fields {
  const f = foundry.data.fields;
  const { FormulaField, ListField, SelectField, ConditionField } = modelFields();
  return {
    kind: new SelectField({ ...opt, label: "midi-qol.EntryEditor.Choice.kind" }, { choices: () => Object.fromEntries(choiceKinds().map(k => [k.id, k.label])) }),
    label: new f.StringField({ ...opt, label: F("label") }),
    source: new SelectField({ ...opt, label: "midi-qol.EntryEditor.Choice.source" }, { choices: () => words("ChoiceSource", choiceSources())() }),
    table: new f.StringField({ ...opt, label: "midi-qol.EntryEditor.Choice.table" }),
    multi: new f.BooleanField({ required: false, label: "midi-qol.EntryEditor.Choice.multi" }),
    radio: new f.BooleanField({ required: false, label: "midi-qol.EntryEditor.Choice.radio" }),
    filter: new ConditionField({ ...opt, label: "midi-qol.EntryEditor.Choice.filter" }),
    selected: new ConditionField({ ...opt, label: "midi-qol.EntryEditor.Choice.selected" }),
    ask: new SelectField({ ...opt, label: "midi-qol.EntryEditor.Choice.ask" }, { choices: words("ChoiceAsk", ["subject"]) }),
    options: new ListField({ ...opt, label: "midi-qol.EntryEditor.Choice.options" }, { labelled: true }),
    from: new ListField({ ...opt, label: "midi-qol.EntryEditor.Choice.from" }),
    min: new f.NumberField({ required: false, nullable: true, label: "midi-qol.EntryEditor.Choice.min" }),
    max: new FormulaField({ ...opt, label: "midi-qol.EntryEditor.Choice.max" }, { numeric: true }),
    total: new FormulaField({ ...opt, label: "midi-qol.Entries.Form.ChoiceTotal" }),
    each: new FormulaField({ ...opt, label: "midi-qol.Entries.Form.ChoiceEach" }),
    upTo: new f.BooleanField({ required: false, label: "midi-qol.Entries.Form.ChoiceUpTo" }),
    unseen: new f.BooleanField({ required: false, label: "midi-qol.Entries.Form.ChoiceUnseen" }),
    random: new FormulaField({ ...opt, label: "midi-qol.Entries.Form.ChoiceRandom" }, { numeric: true }),
  };
}

/** The fields of an entry itself */
export function entryFields(): Fields {
  if (entrySchema) return entrySchema;
  const f = foundry.data.fields;
  const { FormulaField, ListField, ManyField, SelectField, ConditionField } = modelFields();
  const group = (label: string, fields: Fields) => new f.SchemaField(fields, { required: false, label });
  const events = () => Object.fromEntries(registeredEvents().filter(e => !offeredEvents || offeredEvents.has(e.id)).map(e => [e.id, { label: e.label, group: say(`midi-qol.Entries.EventGroup.${e.group ?? "other"}`) }]));
  entrySchema = {
    label: new f.StringField({ ...opt, label: F("label") }),
    description: new f.StringField({ ...opt, label: "midi-qol.Entries.Form.Description" }),
    on: new f.SetField(new f.StringField({ blank: false, choices: events }), { required: false, label: F("on") }),
    who: group(F("who"), whoFields()),
    if: new ConditionField({ ...opt, label: F("if") }),
    choose: group(F("choose"), {
      ...choiceFields(),
      keep: new f.BooleanField({ required: false, label: "midi-qol.EntryEditor.Choice.keep" }),
      if: new ConditionField({ ...opt, label: F("if") })
    }),
    offer: new SelectField({ ...opt, label: F("offer") }, { choices: words("Offer", ["always", "ask", "reaction", "toggle", "casting"]) }),
    when: new SelectField({ ...opt, label: "midi-qol.Entries.Field.when" }, { choices: words("When", ["failure", "success"]) }),
    activity: new SelectField({ ...opt, label: F("activity") }, { choices: itemActivityChoices }),
    scalingIf: new ConditionField({ ...opt, label: F("scalingIf") }),
    // The item's settings scope the rule reads (`config.*`, `@config.*`, an activity named by a setting): two rules alike but for it
    settings: new f.StringField({ ...opt, label: F("settings") }),
    cost: group(F("cost"), {
      amount: new FormulaField({ ...opt, label: F("costAmount") }, { numeric: true }),
      from: new ManyField({ ...opt, label: "midi-qol.Entries.Form.CostFrom" }, { choices: actorItemUsesChoices, list: true }),
      label: new f.StringField({ ...opt, label: F("label") })
    }),
    limit: group(F("limit"), {
      per: new SelectField({ ...opt, label: "midi-qol.Entries.Form.LimitPer" }, { choices: words("Limit", ["turn", "round", "combat", "use", "effect", "day", "total"]) }),
      max: new f.NumberField({ required: false, nullable: true, integer: true, min: 1, label: "midi-qol.Entries.Form.LimitMax" })
    }),
    group: new f.StringField({ ...opt, label: F("group") }),
    groupLimit: new FormulaField({ ...opt, label: F("groupLimit") }, { numeric: true }),
    stacks: new f.BooleanField({ required: false, label: F("stacks") }),
    priority: new f.NumberField({ required: false, nullable: true, integer: true, label: F("priority") }),
    distance: group(F("distance"), {
      within: new FormulaField({ ...opt, label: "midi-qol.EntryEditor.Field.within" }, { numeric: true }),
      of: new SelectField({ ...opt, label: "midi-qol.EntryEditor.Field.of" }, { choices: () => ({ origin: creatureLabel("origin") }) })
    }),
    id: new f.StringField({ ...opt, label: F("id") })
  };
  return entrySchema;
}

let whoSchema: Fields | undefined;

/** One who: whose events (this use, self, origin) or someone near */
export function whoFields(): Fields {
  if (whoSchema) return whoSchema;
  const { FormulaField, SelectField, ConditionField } = modelFields();
  const who = (v: string) => has(`midi-qol.Creature.${v}.who`) ? say(`midi-qol.Creature.${v}.who`) : creatureLabel(v);
  whoSchema = {
    is: new SelectField({ ...opt, label: "midi-qol.EntryEditor.Field.who" }, { choices: () => Object.fromEntries(["this", "self", "origin", "near"].map(v => [v, who(v)])) }),
    within: new FormulaField({ ...opt, label: "midi-qol.EntryEditor.Field.within" }, { numeric: true }),
    of: new SelectField({ ...opt, label: "midi-qol.EntryEditor.Field.of" }, { choices: () => ({ self: creatureLabel("self"), origin: creatureLabel("origin") }) }),
    filter: new ConditionField({ ...opt, label: "midi-qol.EntryEditor.Field.filter" })
  };
  return whoSchema;
}

let conditionField: Field | undefined;

const ifField = (): Field => conditionField ??= new (modelFields().ConditionField)({ required: false, blank: true, label: "midi-qol.EntryEditor.Field.if" });

/**
 * An action's fields: its model's, the condition every action may have (before its label, else last), and what
 * extensions add (each a group under its id; one named as a field of the model is left out)
 */
export function actionFields(type: unknown): Fields | undefined {
  const model = typeof type === "string" ? actionModel(type).model : undefined;
  if (!model) return undefined;
  // The condition first, after the action's type: what most often decides how a rule reads
  const fields: [string, Field][] = [["if", ifField()], ...Object.entries(model.schema.fields)];
  const added = extensionGroups(type as string).filter(([id]) => !fields.some(([name]) => name === id));
  return Object.fromEntries([...fields, ...added]);
}

/**
 * What in a document's rules its schema can't hold: a rule that is not one, an action of no registered type, a value
 * its field can't show, a creature's data read without naming the creature and a name a rule's data does not have
 * (MidiQOL.entries.problems). Keys a model doesn't name are a module's own and are not reported.
 * @param entries the document's stored rules: a list; undefined or null has no problems
 * @param settings the document's settings (its `flags.midi-qol.configSpec`, or the item): a setting text a rule's data
 *   evaluates is read too, each default and byCreature value
 */
export function ruleProblems(entries: unknown, settings?: unknown): string[] {
  if (!Array.isArray(entries)) return entries === undefined || entries === null ? [] : ["the rules must be a list"];
  const problems: string[] = [];
  const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
  const values = (fields: Fields, source: Record<string, unknown>, where: string) => {
    for (const [name, declared] of Object.entries(fields)) {
      const value = source[name];
      if (value === undefined || value === null) continue;
      const field = shaped(declared, value);
      if (!fits(field, value)) problems.push(`${where}.${name}: not a value this field holds`);
      else if (field instanceof foundry.data.fields.SchemaField && isObj(value)) values(field.fields, value, `${where}.${name}`);
    }
  };
  const actions = (list: unknown, where: string) => {
    if (list === undefined) return;
    if (!Array.isArray(list)) return void problems.push(`${where}: must be a list`);
    list.forEach((action, j) => {
      const here = `${where}[${j}]`;
      if (!isObj(action)) return void problems.push(`${here}: not an action`);
      const fields = actionFields(action.type);
      if (!fields) problems.push(`${here}: ${typeof action.type === "string" ? `no registered action "${action.type}"` : "no type"}`);
      else values(fields, action, here);
      const takes = typeof action.type === "string" ? branchKeys(action.type) : BRANCH_KEYS;
      for (const branch of BRANCH_KEYS) {
        if (action[branch] === undefined) continue;
        if (!takes.includes(branch)) problems.push(`${here}.${branch}: ${String(action.type)} takes ${takes.join(" / ")}`);
        actions(action[branch], `${here}.${branch}`);
      }
      if (Array.isArray(action.rows)) action.rows.forEach((row, k) => { if (isObj(row)) actions(row.do, `${here}.rows[${k}].do`); });
    });
  };
  entries.forEach((entry, i) => {
    const here = `rule ${i + 1}`;
    if (!isObj(entry)) return void problems.push(`${here}: not a rule`);
    if (typeof entry.id !== "string" || !entry.id) problems.push(`${here}: no id`);
    // One event is stored as itself, a who as one or a list: the form's own shapes for them
    const { on: _on, who: _who, ...fields } = entryFields();
    values(fields, entry, here);
    for (const who of [entry.who ?? []].flat()) if (isObj(who)) values(whoFields(), who, `${here}.who`); else problems.push(`${here}.who: not a who`);
    actions(entry.do, `${here}.do`);
  });
  problems.push(...nameProblems(entries, settings));
  return problems;
}
