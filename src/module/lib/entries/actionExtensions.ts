import { modelFields } from "./modelFields.js";
import { parseTemplate, type TemplatePiece } from "./sentenceTemplates.js";

/*
 * What an author adds to actions they don't own (MidiQOL.entries.extendAction, a vocabulary's `fields` and
 * `templates`).
 *
 * An extension adds fields to an action ("damage", or "*": every action). Their values are kept in the action under
 * the extension's id (`{ type: "damage", formula: "1d6", "my-module": { animation: "fire" } }`), so two authors'
 * fields can't collide and the action's own stay as they are. The entries form draws them as a group; `sentence` is
 * their part of the action's sentence, a template over the extension's own fields ("[ with the {animation}
 * animation]"; sentenceTemplates.ts), a lang key or text. What they do is the author's code: a handler at the
 * `rule.action` point or of the `rule.action.ran` fact (engine.ts) reads `action["my-module"]`.
 *
 * Template overrides reword an action's own sentence: `{ "damage.other": "…" }`, by the action's type and the
 * template's name (other, a variant's, by), a lang key or text.
 *
 * Form hints say which of an action's fields are seldom wanted: `{ damage: { more: ["critical", "x.loud"] } }`. The
 * form draws those under "More", open when one of them is set. Options add choices to a named list (damageTypes,
 * a module's own): `{ "my-list": { loud: "Loud", quiet: "Quiet" } }`.
 *
 * Each is layered by source: the world's wins over a module's, a later module's over an earlier one's, any over
 * midi's own.
 */

type Field = foundry.data.fields.DataField.Any;
type Fields = foundry.data.fields.DataSchema;

export interface ExtensionFieldSpec {
  /** Its input: text (the default), number, check, select (one of `choices`), many (several of them), formula, condition */
  kind?: "text" | "number" | "check" | "select" | "many" | "formula" | "condition";
  /** A lang key or text */
  label?: string;
  hint?: string;
  /** A select's or many's options: value → label (a lang key or text), or the values */
  choices?: Record<string, string> | string[];
}

export interface ActionExtension {
  /** The action it adds to, or "*" */
  of: string;
  /** Where its values are kept in the action: the author's id (letters, digits, - and _) */
  id: string;
  /** The group's label in the form (a lang key or text); its id when not given */
  label?: string;
  /** Its fields as data, or made by the author (MidiQOL.entries.fields() has midi's own classes) */
  fields: Record<string, ExtensionFieldSpec> | (() => Fields);
  /** Its part of the action's sentence */
  sentence?: string;
}

const ID = /^[A-Za-z][\w-]*$/;
/** What every action keeps under its own name (types.ts EntryAction) */
const RESERVED = new Set(["type", "on", "label", "if", "then", "else"]);
const extensions = new Map<string, { extension: ActionExtension, source: string, group?: Field, pieces?: TemplatePiece[] }>();
const say = (text: string) => game.i18n?.has(text) ? game.i18n.localize(text) : text;

/** What is wrong with an extension as data; nothing when it can be used */
export function extensionProblem(extension: unknown): string | undefined {
  const e = extension as Partial<ActionExtension> | undefined;
  if (!e || typeof e !== "object") return "not an object";
  if (typeof e.of !== "string" || !e.of) return "no action (of)";
  if (typeof e.id !== "string" || !ID.test(e.id)) return `its id must be letters, digits, - or _ ("${String(e.id)}")`;
  if (RESERVED.has(e.id)) return `its id can't be "${e.id}": every action has a value of that name`;
  if (typeof e.fields !== "function" && (!e.fields || typeof e.fields !== "object" || !Object.keys(e.fields).length)) return "no fields";
  if (typeof e.fields !== "function") for (const name of Object.keys(e.fields)) if (!/^[A-Za-z_]\w*$/.test(name)) return `field "${name}": a name of letters, digits and _`;
  return undefined;
}

/**
 * Add fields to an action (MidiQOL.entries.extendAction); what it returns takes them away again
 * @param extension the action it adds to, its id, fields and sentence; an invalid one throws
 * @param source who adds it, for layering and removal by source; the extension's id when not given
 */
export function extendAction(extension: ActionExtension, source = extension.id): () => void {
  const problem = extensionProblem(extension);
  if (problem) throw new Error(`midi-qol | extendAction: ${problem}`);
  const key = `${extension.of}:${extension.id}`;
  const entry = { extension, source };
  extensions.set(key, entry);
  return () => { if (extensions.get(key) === entry) extensions.delete(key); };
}

export function removeExtensions(source: string): void {
  for (const [key, entry] of extensions) if (entry.source === source) extensions.delete(key);
}

const of = (type: string) => [...extensions.values()].filter(entry => entry.extension.of === type || entry.extension.of === "*");

function made(spec: ExtensionFieldSpec): Field {
  const f = foundry.data.fields;
  const { FormulaField, ManyField, SelectField, ConditionField } = modelFields();
  const options = { required: false, blank: true, label: spec.label, hint: spec.hint };
  const choices = () => Array.isArray(spec.choices) ? Object.fromEntries(spec.choices.map(value => [value, value]))
    : Object.fromEntries(Object.entries(spec.choices ?? {}).map(([value, label]) => [value, say(label)]));
  switch (spec.kind) {
    case "number": return new f.NumberField({ required: false, nullable: true, label: spec.label, hint: spec.hint });
    case "check": return new f.BooleanField({ required: false, label: spec.label, hint: spec.hint });
    case "select": return new SelectField(options, { choices });
    case "many": return new ManyField(options, { choices, list: true });
    case "formula": return new FormulaField(options);
    case "condition": return new ConditionField(options);
    default: return new f.StringField(options);
  }
}

/** The groups an action's extensions add to its fields, by extension id */
export function extensionGroups(type: string): [string, Field][] {
  return of(type).map(entry => {
    const { extension } = entry;
    entry.group ??= new foundry.data.fields.SchemaField(
      typeof extension.fields === "function" ? extension.fields() : Object.fromEntries(Object.entries(extension.fields).map(([name, spec]) => [name, made(spec)])),
      { required: false, label: extension.label ?? extension.id });
    return [extension.id, entry.group];
  });
}

/** An extension's own field names, as the action's (`animation` → `my-module.animation`) */
const within = (id: string, pieces: TemplatePiece[]): TemplatePiece[] => pieces.map(piece => piece.optional ? { ...piece, optional: within(id, piece.optional) }
  : piece.field ? { ...piece, field: `${id}.${piece.field}` } : piece);

/** What an action's extensions add to its sentence */
export function extensionPieces(type: string): TemplatePiece[] {
  return of(type).flatMap(entry => {
    if (!entry.extension.sentence) return [];
    return entry.pieces ??= within(entry.extension.id, parseTemplate(say(entry.extension.sentence)));
  });
}

/** A field an extension added, by its name in the action (`my-module.animation`) */
export function extensionField(type: string, name: string): Field | undefined {
  const [id, ...rest] = name.split(".");
  const group = extensionGroups(type).find(([key]) => key === id)?.[1];
  return group instanceof foundry.data.fields.SchemaField && rest.length ? group.getField(rest.join(".")) as Field | undefined : undefined;
}

const WORLD = "world";
const overrides = new Map<string, Record<string, string>>();

/** A source's rewordings of actions' sentences: `<type>.<template name>` → a lang key or text */
export function setTemplateOverrides(source: string, templates: Record<string, string> | undefined): void {
  overrides.delete(source);
  if (templates && Object.keys(templates).length) overrides.set(source, templates);
}

/** A template's text where a source rewords it: the world's first, then the latest loaded */
export function templateOverride(type: string, name: string): string | undefined {
  const key = `${type}.${name}`;
  const world = overrides.get(WORLD)?.[key];
  if (world !== undefined) return say(world);
  for (const [source, templates] of [...overrides].reverse()) if (source !== WORLD && templates[key] !== undefined) return say(templates[key]);
  return undefined;
}

/** A value kept per source, read the world's first, then the latest set */
function layered<T>() {
  const bySource = new Map<string, T>();
  return {
    set(source: string, value: T | undefined) { bySource.delete(source); if (value !== undefined) bySource.set(source, value); },
    /** Each source's value, the one that wins first */
    all(): T[] { return [...(bySource.has(WORLD) ? [bySource.get(WORLD) as T] : []), ...[...bySource].reverse().filter(([source]) => source !== WORLD).map(([, value]) => value)]; }
  };
}

export interface ActionFormHints { more?: string[] }
const hints = layered<Record<string, ActionFormHints>>();

/** A source's form hints, by action type */
export function setFormHints(source: string, given: Record<string, ActionFormHints> | undefined): void {
  hints.set(source, given && Object.keys(given).length ? given : undefined);
}

/** The fields of an action drawn under "More": the first source's that says */
export function moreFields(type: string): Set<string> {
  for (const given of hints.all()) if (Array.isArray(given[type]?.more)) return new Set(given[type].more.filter(name => typeof name === "string"));
  return new Set();
}

const options = layered<Record<string, Record<string, string>>>();

/** A source's additions to named option lists: list → value → label (a lang key or text) */
export function setOptionAdditions(source: string, given: Record<string, Record<string, string> | string[]> | undefined): void {
  const lists = Object.fromEntries(Object.entries(given ?? {}).map(([list, values]) => [list, Array.isArray(values) ? Object.fromEntries(values.map(v => [String(v), String(v)])) : values])
    .filter(([, values]) => values && typeof values === "object"));
  options.set(source, Object.keys(lists).length ? lists as Record<string, Record<string, string>> : undefined);
}

/** What sources add to a named list, a value's first label kept */
export function optionAdditions(list: string): { value: string, label: string }[] {
  const seen = new Map<string, string>();
  for (const given of options.all()) for (const [value, label] of Object.entries(given[list] ?? {})) if (!seen.has(value)) seen.set(value, say(String(label)));
  return [...seen].map(([value, label]) => ({ value, label }));
}
