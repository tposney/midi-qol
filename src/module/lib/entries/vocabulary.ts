import { MODULE_ID } from "../../../midi-qol.js";
import { register } from "../../api/services.js";
import { createConditionData, evalCondition } from "../../utils.js";
import { registerTag, unregisterTags, type TagValue } from "../tags.js";
import { conditionProblem, splitTop, type ConditionPhraseDef } from "./conditionPhrases.js";
import type { RecognisedTrigger } from "./editorServices.js";
import type { TriggerGroup } from "./sentences.js";
import type { Entry, EntryHome } from "./types.js";

/*
 * Vocabularies: terms a module or the world adds to what conditions and entries can say, as data
 * (~/Documents/midi-next-sentences-review-2026-11-27.md, 4a). A module names its document in its manifest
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
export interface Vocabulary { label?: string, facts?: VocabularyFact[], triggers?: VocabularyTrigger[] }
export interface LoadedVocabulary { source: string, label: string, facts: string[], triggers: string[], problems: string[] }

export const VOCABULARY_SETTING = "Vocabulary";
const WORLD = "world";
const NAME = /^[A-Za-z_]\w*(\.[A-Za-z_]\w*)+$/;
const BUILDER_GROUPS = new Set(["use", "target", "result"]);

const loaded = new Map<string, LoadedVocabulary>();
const phrases = new Map<string, { fact: VocabularyFact, group: string }[]>();
const triggers = new Map<string, VocabularyTrigger[]>();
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
  const record: LoadedVocabulary = { source, label, facts: [], triggers: [], problems: [] };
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
      compute: context => factValue(fact, context.data ?? createConditionData({ workflow: context.workflow, target: context.target, actor: context.workflow.actor }))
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
  phrases.set(source, own);
  loaded.set(source, record);
  if (record.problems.length) console.warn(`${MODULE_ID} | vocabulary ${source}`, record.problems);
  return record;
}

export function unloadVocabulary(source: string): void {
  unregisterTags(vocabularyTagSource(source));
  phrases.delete(source);
  triggers.delete(source);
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
      .map(t => ({ event: t.of, who: t.who ?? "", ...(t.if ? { if: t.if } : {}), label: text(t.when, t.id) }))
  })).filter(group => group.choices.length);
}

/** The term whose event and who are the entry's and whose condition is one of the entry's (the one saying most) */
function recognise(entry: Entry, home: EntryHome): RecognisedTrigger | undefined {
  if (typeof entry.on !== "string") return undefined;
  const who = typeof entry.who === "string" ? entry.who : entry.who === undefined ? "" : undefined;
  const pieces = typeof entry.if === "string" ? splitTop(entry.if, "&&") : [];
  let best: { term: VocabularyTrigger, at: number } | undefined;
  for (const term of [...triggers.values()].flat()) {
    if (term.of !== entry.on || (term.who ?? "") !== who || (term.homes && !term.homes.includes(home))) continue;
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

export function registerVocabularySetting(): void {
  game.settings?.register(MODULE_ID, VOCABULARY_SETTING as never, {
    scope: "world", config: false, type: Object, default: {},
    onChange: (value: unknown) => { loadVocabulary(WORLD, value, text("midi-qol.Vocabulary.World", WORLD)); }
  } as never);
}

/** Every active module's vocabulary (its manifest's `flags.midi-qol.vocabulary`), then the world's */
export async function loadVocabularies(): Promise<void> {
  register("entryWording", "midi-qol.vocabulary", { conditions: factPhrases }, { label: "Midi-QOL: vocabularies" });
  register("entryTriggers", "midi-qol.vocabulary", { groups: triggerGroups, recognise }, { label: "Midi-QOL: vocabularies" });
  for (const module of game.modules ?? []) {
    if (!module.active) continue;
    const named = foundry.utils.getProperty(module, `flags.${MODULE_ID}.vocabulary`) as unknown;
    if (!named) continue;
    try {
      const document = typeof named === "string" ? await foundry.utils.fetchJsonWithTimeout(`modules/${module.id}/${named}`) as unknown : named;
      loadVocabulary(module.id, document, module.title);
    } catch (err) {
      loaded.set(module.id, { source: module.id, label: module.title, facts: [], triggers: [], problems: [`not read: ${err instanceof Error ? err.message : String(err)}`] });
    }
  }
  loadVocabulary(WORLD, worldVocabulary(), text("midi-qol.Vocabulary.World", WORLD));
}
