import { MODULE_ID } from "../../../midi-qol.js";
import { register } from "../../api/services.js";
import { createConditionData, evalCondition } from "../../utils.js";
import { registerTag, unregisterTags, type TagValue } from "../tags.js";
import { conditionProblem, splitTop, type ConditionPhraseDef } from "./conditionPhrases.js";
import type { RecognisedTrigger, VerbTerm } from "./editorServices.js";
import { describeActions, describeEvents, type ActionSentence, type ActionWords, type EventWording } from "./engine.js";
import { registerRecipe, removeRecipes, type Recipe } from "./recipes.js";
import { extendAction, extensionProblem, removeExtensions, setFormHints, setOptionAdditions, setTemplateOverrides, type ActionExtension, type ActionFormHints } from "./actionExtensions.js";
import { storedWhoName } from "./names.js";
import type { TriggerGroup } from "./sentences.js";
import type { Entry, EntryAction, EntryHome } from "./types.js";

/*
 * Vocabularies: terms a module or the world adds to what conditions and entries can say, as data. A module names its
 * document in its manifest
 * (`flags.midi-qol.vocabulary`: a JSON file in the module, or the document itself); the world's is the Vocabulary
 * setting.
 *
 * A fact is a named expression: `{ name: "use.summons", label, value: "use.activity.type === 'summon'" }` gives
 * `tags.use.summons` in conditions (worked out only when read), its phrase in the condition builder and its entry in
 * the expression editor. Wording is a lang key, or text.
 *
 * A trigger names an event with who it is for and a condition: `{ id: "my-module.summons", when: "you summon a
 * creature", of: "use.completed", who: "owner", if: "tags.use.summons" }`. The picker offers it; an entry keeps the
 * event, who and condition themselves and is read back by the trigger's name.
 *
 * A verb names a run of actions with places to fill: `{ id: "my-module.shove", label: "shove {to} {feet} ft",
 * do: [{ type: "move", push: "{feet}", to: "{to}" }], slots: { feet: 10, to: "target" } }`. Offered where an action is
 * chosen; an entry keeps the actions themselves and is read back by the verb's words.
 *
 * Fields add to an action another owner registered: `{ of: "damage", id: "my-module", label: "Animation", fields:
 * { animation: { kind: "select", choices: ["fire", "ice"] } }, sentence: "[ with the {animation} animation]" }`. The
 * form draws them, the sentence says them, the action keeps them under the id; what they do is code at the
 * `rule.action` point. Templates reword an action's own sentence: `{ "damage.other": "hurt {to|target/self} for
 * {formula}" }`. Form hints keep an action's seldom wanted fields under "More": `{ damage: { more: ["critical"] } }`.
 * Options add choices to a named list; recipes are whole rules to start from, as data.
 */

export interface VocabularyFact {
  /** Its name under `tags`: "use.summons" */
  name: string;
  /** Its words as a condition; {is|is not} for its two forms */
  label?: string;
  /** The expression it stands for, read against the condition's own data */
  value: string;
  /** Where the condition builder lists it; its name's first part when that is use, target or result */
  group?: string;
  /** About one target (else: whether its expression mentions `target`) */
  perTarget?: boolean;
}
export interface VocabularyTrigger {
  /** Namespaced: "my-module.summons" */
  id: string;
  /** Its words after "When" */
  when: string;
  /** Its words leading a step of a use ("as it summons") */
  step?: string;
  /** The event it is raised at */
  of: string;
  who?: string;
  if?: string;
  /** Where it is offered (item, activity, effect); everywhere when not given */
  homes?: EntryHome[];
}
export interface VocabularyVerb {
  /** Namespaced: "my-module.shove" */
  id: string;
  /** Its words, with {name} for each place */
  label: string;
  /** Its actions; a value that is "{name}" is a place */
  do: EntryAction[];
  /** Its places' values when it is first added */
  slots?: Record<string, string | number | boolean>;
}
export interface Vocabulary {
  label?: string, facts?: VocabularyFact[], triggers?: VocabularyTrigger[], verbs?: VocabularyVerb[];
  /** Fields added to actions (actionExtensions.ts); `id` where their values are kept, the vocabulary's source when not given */
  fields?: (Omit<ActionExtension, "id"> & { id?: string })[];
  /** Actions' sentences reworded: `<action type>.<template name>` → a lang key or text */
  templates?: Record<string, string>;
  /** Which of an action's fields the form keeps under "More", by action type */
  form?: Record<string, ActionFormHints>;
  /** Choices added to named option lists: list → value → label (a lang key or text), or the values */
  options?: Record<string, Record<string, string> | string[]>;
  /** Whole rules to start from: `entry` the rule (without its id) as data, or made for where it is added */
  recipes?: readonly VocabularyRecipe[];
}
export interface VocabularyRecipe extends Omit<Recipe, "entry" | "homes"> {
  /** Where it is offered; everywhere when not given */
  homes?: readonly EntryHome[];
  entry: Omit<Entry, "id"> | Recipe["entry"];
}
/** What needs code beside the data: registered by a call, not read from a file */
export interface CodeVocabulary extends Vocabulary {
  /** Its events' words, picker group and what each is about, by event id (the events themselves: registerEvent) */
  events?: Readonly<Record<string, EventWording>>;
  /** Its actions' sentences, by action key (the actions themselves: registerAction) */
  actions?: Readonly<Record<string, ActionSentence>>;
}
export interface LoadedVocabulary { source: string, label: string, facts: string[], triggers: string[], verbs: string[], fields: string[], templates: string[], problems: string[], events?: number, actions?: number, recipes?: number }

export const VOCABULARY_SETTING = "Vocabulary";
const WORLD = "world";
const NAME = /^[A-Za-z_]\w*(\.[A-Za-z_]\w*)+$/;
const BUILDER_GROUPS = new Set(["use", "target", "result"]);

const loaded = new Map<string, LoadedVocabulary>();
const phrases = new Map<string, { fact: VocabularyFact, group: string }[]>();
const triggers = new Map<string, VocabularyTrigger[]>();
const verbs = new Map<string, VocabularyVerb[]>();
const recipeIds = new Map<string, string[]>();
const PLACE = /^\{(\w+)\}$/;
/** Places whose value is a creature */
const CREATURE_PLACES = new Set(["to", "for", "by", "who"]);

type Bound = Map<string, unknown>;
/** Whether a stored value is the template's, its places taking whatever is there (the same place, the same value) */
function fits(template: unknown, value: unknown, bound: Bound): boolean {
  const place = typeof template === "string" ? PLACE.exec(template)?.[1] : undefined;
  if (place) {
    if (value === null || typeof value === "object") return false;
    if (bound.has(place)) return bound.get(place) === value;
    bound.set(place, value);
    return true;
  }
  if (Array.isArray(template)) return Array.isArray(value) && value.length === template.length && template.every((t, i) => fits(t, value[i], bound));
  if (template && typeof template === "object") {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const keys = Object.keys(template), other = Object.keys(value);
    return keys.length === other.length && keys.every(key => key in value && fits((template as Record<string, unknown>)[key], (value as Record<string, unknown>)[key], bound));
  }
  return template === value;
}
function filled(template: unknown, slots: Record<string, unknown>): unknown {
  const place = typeof template === "string" ? PLACE.exec(template)?.[1] : undefined;
  if (place) return slots[place] ?? "";
  if (Array.isArray(template)) return template.map(t => filled(t, slots));
  if (template && typeof template === "object") return Object.fromEntries(Object.entries(template).map(([key, value]) => [key, filled(value, slots)]));
  return template;
}

function verbTerm(verb: VocabularyVerb): VerbTerm {
  const label = text(verb.label, verb.id);
  return {
    id: verb.id,
    label: label.replace(/\{\w+\}/g, "…"),
    make: () => filled(verb.do, verb.slots ?? {}) as EntryAction[],
    read: (actions, at, words: ActionWords) => {
      const bound: Bound = new Map();
      if (at + verb.do.length > actions.length || !verb.do.every((template, i) => fits(template, actions[at + i], bound))) return undefined;
      return { count: verb.do.length, text: label.replace(/\{(\w+)\}/g, (_m, name: string) => CREATURE_PLACES.has(name) ? words.creature(bound.get(name), "target") : words.formula(bound.get(name) ?? "")) };
    }
  };
}
const squeeze = (expression: string) => expression.replace(/\s+/g, "");
const reading = new Set<string>();
const text = (key: string | undefined, fallback: string) => key ? game.i18n?.localize(key) ?? key : fallback;

function factValue(fact: VocabularyFact, data: Record<string, unknown>): TagValue {
  // A fact that reads itself has no value
  if (reading.has(fact.name)) return undefined;
  reading.add(fact.name);
  try {
    const value = evalCondition(fact.value, data, { errorReturn: undefined, async: false }) as unknown;
    return typeof value === "number" || typeof value === "string" || value instanceof Set ? value as TagValue : value === undefined ? undefined : !!value;
  } finally { reading.delete(fact.name); }
}

/** A vocabulary's terms registered, replacing what its source gave before */
export function loadVocabulary(source: string, vocabulary: unknown, label = source): LoadedVocabulary {
  unloadVocabulary(source);
  const record: LoadedVocabulary = { source, label, facts: [], triggers: [], verbs: [], fields: [], templates: [], problems: [] };
  const document = vocabulary && typeof vocabulary === "object" ? vocabulary as Vocabulary : {};
  if (typeof document.label === "string") record.label = text(document.label, label);
  const own: { fact: VocabularyFact, group: string }[] = [];
  for (const fact of Array.isArray(document.facts) ? document.facts : []) {
    const name = String(fact?.name ?? "");
    if (!NAME.test(name)) { record.problems.push(`fact "${name}": its name must be two or more words joined by dots (use.summons)`); continue; }
    if (typeof fact.value !== "string" || !fact.value.trim()) { record.problems.push(`fact ${name}: no value`); continue; }
    const problem = conditionProblem(fact.value);
    if (problem) { record.problems.push(`fact ${name}: ${problem}`); continue; }
    const first = name.split(".")[0];
    registerTag(name, {
      group: first, label: text(fact.label, name), kind: "derived", perTarget: fact.perTarget ?? /\btarget\b/.test(fact.value),
      compute: context => factValue(fact, context.data ?? createConditionData({ workflow: context.workflow, target: context.target, actor: context.workflow.actor })),
      fromData: data => factValue(fact, data)
    }, vocabularyTagSource(source));
    own.push({ fact, group: fact.group ?? (BUILDER_GROUPS.has(first) ? first : record.label) });
    record.facts.push(name);
  }
  const terms: VocabularyTrigger[] = [];
  for (const trigger of Array.isArray(document.triggers) ? document.triggers : []) {
    const id = String(trigger?.id ?? "");
    if (!id || typeof trigger.when !== "string" || typeof trigger.of !== "string") { record.problems.push(`trigger "${id}": needs an id, its words (when) and its event (of)`); continue; }
    const problem = typeof trigger.if === "string" ? conditionProblem(trigger.if) : undefined;
    if (problem) { record.problems.push(`trigger ${id}: ${problem}`); continue; }
    terms.push(trigger);
    record.triggers.push(id);
  }
  triggers.set(source, terms);
  const named: VocabularyVerb[] = [];
  for (const verb of Array.isArray(document.verbs) ? document.verbs : []) {
    const id = String(verb?.id ?? "");
    if (!id || typeof verb.label !== "string" || !Array.isArray(verb.do) || !verb.do.length) { record.problems.push(`verb "${id}": needs an id, its words (label) and its actions (do)`); continue; }
    named.push(verb);
    record.verbs.push(id);
  }
  verbs.set(source, named);
  for (const given of Array.isArray(document.fields) ? document.fields : []) {
    const extension = { ...given, id: given?.id ?? source.replace(/[^\w-]/g, "-") } as ActionExtension;
    const problem = extensionProblem(extension);
    if (problem) { record.problems.push(`fields for "${String(given?.of ?? "")}": ${problem}`); continue; }
    extendAction(extension, vocabularyTagSource(source));
    record.fields.push(`${extension.of}:${extension.id}`);
  }
  const templates = document.templates && typeof document.templates === "object" ? Object.fromEntries(Object.entries(document.templates).filter(([, text]) => typeof text === "string")) : {};
  setTemplateOverrides(source, templates);
  record.templates = Object.keys(templates);
  setFormHints(source, document.form && typeof document.form === "object" ? document.form : undefined);
  setOptionAdditions(source, document.options && typeof document.options === "object" ? document.options : undefined);
  const added: string[] = [];
  for (const given of Array.isArray(document.recipes) ? document.recipes : []) {
    const id = String(given?.id ?? "");
    const entry = given?.entry;
    if (!id || !entry || (typeof entry !== "function" && (typeof entry !== "object" || !Array.isArray(entry.do)))) { record.problems.push(`recipe "${id}": needs an id and its rule (entry, with its actions in do)`); continue; }
    registerRecipe({ ...given, id, homes: Array.isArray(given.homes) && given.homes.length ? given.homes : ["item", "activity", "effect", "object"],
      entry: typeof entry === "function" ? entry : () => foundry.utils.deepClone(entry) });
    added.push(id);
  }
  recipeIds.set(source, added);
  if (added.length) record.recipes = added.length;
  phrases.set(source, own);
  loaded.set(source, record);
  if (record.problems.length) console.warn(`${MODULE_ID} | vocabulary ${source}`, record.problems);
  return record;
}

/**
 * A module's vocabulary in one call (MidiQOL.entries.registerVocabulary): the data a file can hold, and what needs
 * code. midi's own goes through here (midiVocabulary.ts).
 * @param source who gives it (a module's id); registering again replaces what the source gave before
 * @param vocabulary its facts, triggers, verbs, fields, templates, form hints, options and recipes, and its events' and actions' words
 * @param label the vocabulary's name as shown; the source when not given, the vocabulary's own `label` over both
 */
export function registerVocabulary(source: string, vocabulary: CodeVocabulary, label = source): LoadedVocabulary {
  const record = loadVocabulary(source, vocabulary, label);
  if (vocabulary.events) { describeEvents(vocabulary.events); record.events = Object.keys(vocabulary.events).length; }
  if (vocabulary.actions) { describeActions(vocabulary.actions); record.actions = Object.keys(vocabulary.actions).length; }
  return record;
}

export function unloadVocabulary(source: string): void {
  unregisterTags(vocabularyTagSource(source));
  removeExtensions(vocabularyTagSource(source));
  setTemplateOverrides(source, undefined);
  setFormHints(source, undefined);
  setOptionAdditions(source, undefined);
  removeRecipes(recipeIds.get(source) ?? []);
  recipeIds.delete(source);
  phrases.delete(source);
  triggers.delete(source);
  verbs.delete(source);
  loaded.delete(source);
}

const vocabularyTagSource = (source: string) => `vocabulary:${source}`;

/** The vocabularies loaded, with what each adds and what was wrong with it (the TroubleShooter) */
export function loadedVocabularies(): LoadedVocabulary[] { return [...loaded.values()]; }

function factPhrases(): ConditionPhraseDef[] {
  return [...phrases.values()].flat().map(({ fact, group }) => ({ id: `fact:${fact.name}`, group, label: text(fact.label, fact.name), pattern: `tags.${fact.name}` }));
}

function triggerGroups(home: EntryHome, registered: readonly string[]): TriggerGroup[] {
  return [...triggers].map(([source, terms]) => ({
    label: loaded.get(source)?.label ?? source,
    choices: terms.filter(t => registered.includes(t.of) && (!t.homes || t.homes.includes(home)))
      .map(t => ({ event: t.of, who: storedWhoName(t.who ?? ""), ...(t.if ? { if: t.if } : {}), label: text(t.when, t.id) }))
  })).filter(group => group.choices.length);
}

/** The term whose event and who are the entry's and whose condition is one of the entry's (the one saying most) */
function recognise(entry: Entry, home: EntryHome): RecognisedTrigger | undefined {
  if (typeof entry.on !== "string") return undefined;
  const one = Array.isArray(entry.who) ? undefined : entry.who;
  const who = one === undefined ? (entry.who === undefined ? "" : undefined) : one.is === "near" ? undefined : storedWhoName(one.is);
  const pieces = typeof entry.if === "string" ? splitTop(entry.if, "&&") : [];
  let best: { term: VocabularyTrigger, at: number } | undefined;
  for (const term of [...triggers.values()].flat()) {
    if (term.of !== entry.on || storedWhoName(term.who ?? "") !== who || (term.homes && !term.homes.includes(home))) continue;
    const at = term.if ? pieces.findIndex(piece => squeeze(piece) === squeeze(term.if!)) : -1;
    if (term.if && at < 0) continue;
    if (!best || (term.if && !best.term.if)) best = { term, at };
  }
  if (!best) return undefined;
  return { label: text(best.term.when, best.term.id), ...(best.term.step ? { step: text(best.term.step, "") } : {}), rest: pieces.filter((_piece, index) => index !== best!.at).join(" && ") };
}

const worldVocabulary = (): unknown => {
  try { return game.settings?.get(MODULE_ID, VOCABULARY_SETTING as never); } catch { return undefined; }
};

export interface VocabularyTermRow { kind: "fact" | "trigger" | "verb", id: string, words: string, stands: string, source: string, from: string, world: boolean }
/** Every loaded term, and what was wrong with each vocabulary (the TroubleShooter) */
export function vocabularyReport(): { terms: VocabularyTermRow[], problems: { from: string, problem: string }[], sources: { from: string, events: number, actions: number, recipes: number, terms: number }[] } {
  const terms: VocabularyTermRow[] = [];
  const from = (source: string) => loaded.get(source)?.label ?? source;
  const row = (kind: VocabularyTermRow["kind"], id: string, words: string, stands: string, source: string) =>
    terms.push({ kind, id, words, stands, source, from: from(source), world: source === WORLD });
  for (const [source, own] of phrases) for (const { fact } of own) row("fact", fact.name, text(fact.label, fact.name), fact.value, source);
  for (const [source, own] of triggers) for (const t of own) row("trigger", t.id, text(t.when, t.id), [t.of, t.who, t.if].filter(Boolean).join(" · "), source);
  for (const [source, own] of verbs) for (const v of own) row("verb", v.id, text(v.label, v.id), JSON.stringify(v.do), source);
  const sources = [...loaded.values()].map(record => ({ from: record.label, events: record.events ?? 0, actions: record.actions ?? 0, recipes: record.recipes ?? 0,
    terms: record.facts.length + record.triggers.length + record.verbs.length }));
  return { terms, sources, problems: [...loaded.values()].flatMap(record => record.problems.map(problem => ({ from: record.label, problem }))) };
}

/** A term taken out of the world's vocabulary */
export async function removeWorldTerm(kind: VocabularyTermRow["kind"], id: string): Promise<void> {
  const current = worldVocabulary();
  const world: Vocabulary = current && typeof current === "object" ? foundry.utils.deepClone(current as Vocabulary) : {};
  if (kind === "fact") world.facts = (world.facts ?? []).filter(f => f.name !== id);
  else if (kind === "trigger") world.triggers = (world.triggers ?? []).filter(t => t.id !== id);
  else world.verbs = (world.verbs ?? []).filter(v => v.id !== id);
  await game.settings?.set(MODULE_ID, VOCABULARY_SETTING as never, world as never);
  loadVocabulary(WORLD, world, text("midi-qol.Vocabulary.World", WORLD));
}

/** A name for a world term from its words: "the target is an orc" → "theTargetIsAnOrc" */
export function termName(words: string): string {
  const parts = words.normalize("NFKD").replace(/[^A-Za-z0-9 ]+/g, " ").trim().split(/\s+/).filter(Boolean);
  const name = parts.map((part, index) => index ? part[0].toUpperCase() + part.slice(1).toLowerCase() : part.toLowerCase()).join("");
  return /^[A-Za-z_]/.test(name) ? name : `term${name}`;
}

/** A term added to the world's vocabulary (the GM's "name this"); one of the same name or id is replaced */
export async function addWorldTerm(term: { fact: VocabularyFact } | { trigger: VocabularyTrigger } | { verb: VocabularyVerb }): Promise<void> {
  const current = worldVocabulary();
  const world: Vocabulary = current && typeof current === "object" ? foundry.utils.deepClone(current as Vocabulary) : {};
  if ("fact" in term) world.facts = [...(world.facts ?? []).filter(f => f.name !== term.fact.name), term.fact];
  else if ("verb" in term) world.verbs = [...(world.verbs ?? []).filter(v => v.id !== term.verb.id), term.verb];
  else world.triggers = [...(world.triggers ?? []).filter(t => t.id !== term.trigger.id), term.trigger];
  await game.settings?.set(MODULE_ID, VOCABULARY_SETTING as never, world as never);
  // The setting's own change does this on every client; here before the caller reads it back
  loadVocabulary(WORLD, world, text("midi-qol.Vocabulary.World", WORLD));
}

/** The words a GM gives something they name; undefined when they give none */
export async function askTermWords(title: string, hint: string): Promise<string | undefined> {
  const data = await foundry.applications.api.DialogV2.input({
    window: { title },
    content: `<p>${foundry.utils.escapeHTML(hint)}</p><input type="text" name="words" autofocus>`,
    rejectClose: false
  });
  const words = (data as Record<string, unknown> | null | undefined)?.words;
  return typeof words === "string" && words.trim() ? words.trim() : undefined;
}

export function registerVocabularySetting(): void {
  game.settings?.register(MODULE_ID, VOCABULARY_SETTING as never, {
    scope: "world", config: false, type: Object, default: {},
    onChange: (value: unknown) => { loadVocabulary(WORLD, value, text("midi-qol.Vocabulary.World", WORLD)); }
  } as never);
}

/** Every active module's vocabulary (its manifest's `flags.midi-qol.vocabulary`), then the world's */
export async function loadVocabularies(): Promise<void> {
  register("entryWording", "midi-qol.vocabulary", { conditions: factPhrases, verbs: () => [...verbs.values()].flat().map(verbTerm) }, { label: "midi-qol.Services.Member.vocabularies" });
  register("entryTriggers", "midi-qol.vocabulary", { groups: triggerGroups, recognise }, { label: "midi-qol.Services.Member.vocabularies" });
  for (const module of game.modules ?? []) {
    if (!module.active) continue;
    const named = foundry.utils.getProperty(module, `flags.${MODULE_ID}.vocabulary`) as unknown;
    if (!named) continue;
    try {
      const document = typeof named === "string" ? await foundry.utils.fetchJsonWithTimeout(`modules/${module.id}/${named}`) as unknown : named;
      loadVocabulary(module.id, document, module.title);
    } catch (err) {
      loaded.set(module.id, { source: module.id, label: module.title, facts: [], triggers: [], verbs: [], fields: [], templates: [], problems: [`not read: ${err instanceof Error ? err.message : String(err)}`] });
    }
  }
  loadVocabulary(WORLD, worldVocabulary(), text("midi-qol.Vocabulary.World", WORLD));
}
