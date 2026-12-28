import { defineService, entries, register, reportServiceProblem } from "../../api/services.js";
import { optionAdditions } from "./actionExtensions.js";
import type { Entry, EntryAction, EntryHome } from "./types.js";
import type { ActionWords } from "./engine.js";
import type { SentenceContext, TriggerGroup } from "./sentences.js";
import type { Recipe } from "./recipes.js";
import type { ConditionPhraseDef } from "./conditionPhrases.js";
import { backgroundList } from "../../rules/backgroundList.js";

/*
 * The entry editor's vocabulary as contributor services, so modules extend what it offers and how it reads entries the
 * way they extend the rest of midi (MidiQOL.services.register / wrap). Higher priority is asked first.
 *
 *   entryWording   how an action or event reads in the sentence view (the first answer wins; midi's own last), and
 *                  the phrases conditions are read and built from (every contributor's, lib/entries/conditionPhrases.ts)
 *   entryTriggers  groups of triggers the sentence view's picker offers (after midi's, before "more")
 *   entryOptions   named option lists fields pick from (`options: { list: "damageTypes" }`); every contributor's values
 *                  for a list are merged, so a module adds to midi's lists as well as making its own; a condition
 *                  builder passes the document it edits (`lists({ parent })`: the item whose rules' choices it lists)
 *   entryRecipes   recipes offered where an entry is added
 *
 *   MidiQOL.services.register("entryWording", "my-module", {
 *     action: (action, key) => key === "myAction" ? `summon ${action.myAction.count} wolves` : undefined
 *   });
 *   MidiQOL.services.register("entryOptions", "my-module", { lists: () => ({ damageTypes: [{ value: "sonic", label: "Sonic" }] }) });
 */

export interface FieldOption { value: string, label: string }

export interface EntryWordingContributor {
  /** An action in words, or undefined to leave it to others */
  action?(action: EntryAction, key: string | undefined, context: SentenceContext): string | undefined;
  /** An event in words; `subject` is who it happens to, already worded ("the bearer", "this activity") */
  event?(eventId: string, subject: string, home: EntryHome): string | undefined;
  /** Verbs: named runs of actions (a vocabulary's), offered where an action is chosen and read back by name */
  verbs?(): readonly VerbTerm[];
  /** Condition phrases: known shapes of condition, worded, with places to fill */
  conditions?(): readonly ConditionPhraseDef[];
}
/** An entry's trigger read as a named term: its words, its step lead-in, and what of the entry's condition it doesn't say */
export interface RecognisedTrigger { label: string, step?: string, rest: string }
export interface VerbTerm {
  id: string;
  /** In the list of what an action can be */
  label: string;
  /** Its actions, with its places at their defaults */
  make(): EntryAction[];
  /** The actions from `at` on read as this verb: its words and how many actions it says */
  read(actions: readonly EntryAction[], at: number, words: ActionWords): { text: string, count: number } | undefined;
}
export interface EntryTriggersContributor {
  groups(home: EntryHome, registered: readonly string[]): readonly TriggerGroup[];
  /** A term that says the entry's event, who and part of its condition at once (a vocabulary's trigger) */
  recognise?(entry: Entry, home: EntryHome): RecognisedTrigger | undefined;
}
/** What a list is asked for: the document whose rules are being edited, when the asker has one */
export interface EntryOptionsContext { parent?: Actor | Item | null }
export interface EntryOptionsContributor {
  lists(context?: EntryOptionsContext): Record<string, readonly FieldOption[]>;
}
export interface EntryRecipesContributor {
  recipes(home: EntryHome): readonly Recipe[];
}

declare module "../../api/services.js" {
  interface MidiServices {
    entryWording: EntryWordingContributor;
    entryTriggers: EntryTriggersContributor;
    entryOptions: EntryOptionsContributor;
    entryRecipes: EntryRecipesContributor;
  }
}

export function defineEntryServices() {
  defineService<EntryWordingContributor>("entryWording", { kind: "contributors", label: "midi-qol.Services.Name.entryWording", description: "midi-qol.Services.About.entryWording", failed: { verbs: () => [], conditions: () => [] } });
  defineService<EntryTriggersContributor>("entryTriggers", { kind: "contributors", label: "midi-qol.Services.Name.entryTriggers", description: "midi-qol.Services.About.entryTriggers", failed: { groups: () => [] } });
  defineService<EntryOptionsContributor>("entryOptions", { kind: "contributors", label: "midi-qol.Services.Name.entryOptions", description: "midi-qol.Services.About.entryOptions", failed: { lists: () => ({}) } });
  defineService<EntryRecipesContributor>("entryRecipes", { kind: "contributors", label: "midi-qol.Services.Name.entryRecipes", description: "midi-qol.Services.About.entryRecipes", failed: { recipes: () => [] } });
}

/** Each contributor asked in turn (highest priority first); a failing one is reported and skipped */
export function ask<P, R>(serviceId: string, call: (provider: P) => R | undefined): { id: string, result: R }[] {
  const answers: { id: string, result: R }[] = [];
  let list: { id: string, provider: P }[];
  try { list = entries<P>(serviceId); } catch { return answers; }
  for (const { id, provider } of list) {
    try {
      const result = call(provider);
      if (result !== undefined) answers.push({ id, result });
    } catch (err) { reportServiceProblem(serviceId, id, "failed and is skipped", err); }
  }
  return answers;
}

export function contributedActionText(action: EntryAction, key: string | undefined, context: SentenceContext): string | undefined {
  return ask<EntryWordingContributor, string>("entryWording", p => p.action?.(action, key, context))[0]?.result;
}

export function contributedEventText(eventId: string, subject: string, home: EntryHome): string | undefined {
  return ask<EntryWordingContributor, string>("entryWording", p => p.event?.(eventId, subject, home))[0]?.result;
}

let phraseDefs: { key: string, defs: ConditionPhraseDef[], scoped: Map<string, ConditionPhraseDef[]> } | undefined;

/**
 * Every contributor's condition phrases (the first of an id kept); the same array while they are the same. `scope`:
 * where the condition is, a rule's event ids or ["activity"] (an activity's or item's own condition): phrases only for
 * other places are left out, and older spellings (`also`) are read only in an activity's. No scope: all of them.
 */
export function conditionPhraseDefs(scope?: readonly string[]): ConditionPhraseDef[] {
  const seen = new Map<string, ConditionPhraseDef>();
  for (const { result } of ask<EntryWordingContributor, readonly ConditionPhraseDef[]>("entryWording", p => p.conditions?.()))
    for (const def of result) if (def?.id && typeof def.pattern === "string" && !seen.has(def.id)) seen.set(def.id, def);
  const defs = [...seen.values()];
  const key = defs.map(d => `${d.id}\u0000${d.pattern}\u0000${d.label}`).join("\u0001");
  if (phraseDefs?.key !== key) phraseDefs = { key, defs, scoped: new Map() };
  if (!scope) return phraseDefs.defs;
  const scopeKey = scope.join(",");
  let scoped = phraseDefs.scoped.get(scopeKey);
  if (!scoped) {
    const activity = scope.includes("activity");
    scoped = phraseDefs.defs.filter(def => !def.only || def.only.some(where => scope.includes(where)))
      .map(def => def.also && !activity ? { ...def, also: undefined } : def);
    phraseDefs.scoped.set(scopeKey, scoped);
  }
  return scoped;
}

export function verbTerms(): VerbTerm[] {
  return ask<EntryWordingContributor, readonly VerbTerm[]>("entryWording", p => p.verbs?.()).flatMap(a => [...a.result]);
}

export function recognisedTrigger(entry: Entry, home: EntryHome): RecognisedTrigger | undefined {
  return ask<EntryTriggersContributor, RecognisedTrigger>("entryTriggers", p => p.recognise?.(entry, home))[0]?.result;
}

export function contributedTriggerGroups(home: EntryHome, registered: readonly string[]): TriggerGroup[] {
  return ask<EntryTriggersContributor, readonly TriggerGroup[]>("entryTriggers", p => p.groups(home, registered)).flatMap(a => [...a.result]);
}

/**
 * A named list: every contributor's values, the first label for a value kept
 * @param listId the list's name (damageTypes, a module's own)
 * @param context the document being edited, for lists that depend on it
 */
export function optionList(listId: string, context?: EntryOptionsContext): FieldOption[] {
  const seen = new Map<string, FieldOption>();
  for (const { result } of ask<EntryOptionsContributor, readonly FieldOption[]>("entryOptions", p => p.lists(context)[listId]))
    for (const option of result) if (!seen.has(option.value)) seen.set(option.value, option);
  // What vocabularies add (a value a contributor already has keeps the contributor's label)
  for (const option of optionAdditions(listId)) if (!seen.has(option.value)) seen.set(option.value, option);
  return [...seen.values()];
}

export function contributedRecipes(home: EntryHome): Recipe[] {
  return ask<EntryRecipesContributor, readonly Recipe[]>("entryRecipes", p => p.recipes(home)).flatMap(a => [...a.result]);
}

/** dnd5e's config lists, by name */
const CONFIG_LISTS: Record<string, string> = {
  damageTypes: "damageTypes", healingTypes: "healingTypes", activationTypes: "activityActivationTypes", spellSchools: "spellSchools",
  abilities: "abilities", skills: "skills", conditions: "conditionTypes", creatureTypes: "creatureTypes"
};

/**
 * What a creature can be (a condition's `kinds`) beyond dnd5e's creature types: the subtypes, custom types and species
 * of the world's actors, by name. Swept in the background from every world actor, in the browser's idle time (a few
 * actors a slice, so nothing else waits for it), at most once a minute, and only when the list is asked for; what was
 * last swept is what is offered meanwhile (nothing until a first sweep ends). A browser with no idle callbacks
 * (Safari) is never swept: there the list is dnd5e's types.
 */
const idleSweeps = () => typeof requestIdleCallback === "function";
const creatureKindsBeyondTypes = backgroundList<string[]>({
  initial: [], interval: 60000, slice: 4, now: () => performance.now(),
  // In idle time, or after 250 ms at the latest (a page that is never idle would never sweep): then a slice's worth
  schedule: step => { requestIdleCallback(deadline => step(deadline.didTimeout ? undefined : () => deadline.timeRemaining()), { timeout: 250 }); },
  *work() {
    const found = new Set<string>();
    const add = (value: unknown) => { for (const word of typeof value === "string" ? value.split(",") : []) if (word.trim()) found.add(word.trim().toLocaleLowerCase()); };
    for (const actor of game.actors ?? []) {
      // @ts-expect-error no dnd5e-types
      const details: { type?: { subtype?: string, custom?: string }, race?: { name?: string } | string } | undefined = actor.system?.details;
      add(details?.type?.subtype);
      add(details?.type?.custom);
      add(typeof details?.race === "string" ? details.race : details?.race?.name);
      yield;
    }
    return [...found].sort();
  }
});
/** A sweep now (a test that has just made a creature); resolves with what is stored when it ends */
export const refreshCreatureKinds = (): Promise<string[]> => idleSweeps() ? creatureKindsBeyondTypes.refresh(true) : Promise.resolve([]);

/** dnd5e's creature types, then what else the world's actors are (as last swept: never waited for) */
function creatureKindOptions(types: FieldOption[]): FieldOption[] {
  const title = (word: string) => word.replace(/(^|[\s-])\p{L}/gu, letter => letter.toLocaleUpperCase());
  const known = new Set(types.map(type => type.value));
  const swept = idleSweeps() ? creatureKindsBeyondTypes.get() : [];
  return [...types, ...swept.filter(value => !known.has(value)).map(value => ({ value, label: title(value) }))];
}

/** midi's own contributors: dnd5e's lists and statuses */
export function registerMidiEntryContributors() {
  register("entryOptions", "midi-qol.lists", {
    lists: () => {
      const dnd5e = CONFIG.DND5E as unknown as Record<string, Record<string, { label?: string } | string> | undefined>;
      const lists: Record<string, FieldOption[]> = {};
      for (const [name, key] of Object.entries(CONFIG_LISTS))
        lists[name] = Object.entries(dnd5e[key] ?? {}).map(([value, data]) => ({ value, label: game.i18n?.localize(typeof data === "string" ? data : data.label ?? value) ?? value }));
      // A macro to run: the item's or activity's own, or a world macro
      lists.macros = [{ value: "ItemMacro", label: game.i18n?.localize("midi-qol.Entries.Macro.item") ?? "ItemMacro" },
        { value: "ActivityMacro", label: game.i18n?.localize("midi-qol.Entries.Macro.activity") ?? "ActivityMacro" },
        ...[...(game.macros ?? [])].filter(m => m.type === "script").map(m => ({ value: m.name, label: m.name })).sort((a, b) => a.label.localeCompare(b.label))];
      lists.statuses = CONFIG.statusEffects.filter(s => s.id).map(s => ({ value: s.id, label: game.i18n?.localize(s.name ?? s.id) ?? s.id }));
      // Read from the world's actors and species: worked out only when asked for
      Object.defineProperty(lists, "creatureKinds", { enumerable: true, get: () => creatureKindOptions(lists.creatureTypes) });
      return lists;
    }
  }, { label: "Midi-QOL: dnd5e's lists" });
}
