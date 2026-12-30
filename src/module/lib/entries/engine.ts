import { sameGiver } from "./givenEntries.js";
import { responsibleHere } from "../responsible.js";
import { tokenFor } from "../tokenResolver.js";
import { trace } from "../../api/trace.js";
import { defineOwnFact, definePoint } from "../../api/contracts.js";
import { extendAction } from "./actionExtensions.js";
import { entryControlsFor } from "../../services/promptControls/service.js";
import { MODULE_ID } from "../../../midi-qol.js";
import { Registry } from "../../api/registry.js";
import type { Workflow } from "../../Workflow.js";
import type { DamageChange, DamageStage } from "../../services/damageModifiers/rules.js";
import type { RollModifier } from "../../services/rollModifiers/service.js";
import { scalingOf } from "../usage.js";
import type { Activity } from "../../../globals.js";
import { conditionHelpers, createConditionData, getConcentrationEffect, creatureRollDataKeys, DEPRECATED_CONDITION_NAMES, itemConditionView, evalCondition, expireEffects, hasUsedReaction, setReactionUsed } from "../../utils.js";
import { bareAmong, CREATURE_NAMES, CREATURE_ONLY_NAMES, DEFAULT_CREATURE_KEYS, formulaRefs, formulaTexts, missingAt, ruleReads, RULE_REPORT, ruleReportOf, settingUses, textReads, unknownAmong,
  RULE_NAMES, VIEW_NAMES, type RuleRead, type RuleReport } from "./bareNames.js";
import { configSpec, effectOf, entryItem, fieldPath, type ConfigField } from "./config.js";
import { getDistance } from "../../services/distance/service.js";
import { rulesDocumentOf } from "../rulesDocument.js";
import { meleeReach } from "../../services/economy/reach.js";
import { updateDocument } from "../../GMAction.js";
import { addTally, tallyValues, type TallyRecord } from "./limits.js";
import { currentKept, keepRecord, keepStamp, limitKey, limitStamp, selectGroups, spendStoredLimit, withinLimit, type CombatPosition, type KeptRecord, type StoredLimit } from "./limits.js";
import type { Entry, EntryAction, EntryHome, EntryWho, FoundEntry } from "./types.js";
import { isEntry, isEntryAction } from "./types.js";
import { BRANCH_KEYS, branchFor, branchKeys, branchesOf, type Rolled } from "./branches.js";
import { modelFields } from "./modelFields.js";
import { namedValue, withNamedValues } from "./namedValues.js";
import { loadedVocabularies, registerVocabulary } from "./vocabulary.js";
import { editorSections, registerEditorSection, unregisterEditorSection } from "./editorSections.js";
import { activityEntries, entriesOfDocument, entryHomeOf, registerEntryHome, restrictEntryEditing, setEntryHomesListener } from "./homes.js";
import { engineWho, olderWho } from "./names.js";
import { documentRulesInWords } from "./rulesSummary.js";
import { registerTriggers, triggersFor } from "./triggerTypes.js";
import { addEconomy, addOriginFacts, entryConditionExtras } from "./conditionData.js";
import { MIDI_EVENT_FIELDS, type EventFields } from "./eventFields.js";
import { hasRules, matchesRole, ruleFor } from "./rules.js";
import { choiceSourceNames, askEntryChoice, askEntryChoicesTogether, emptyMulti, nothingToChoose as noChoices, targetShare, type ChoiceDeclaration, type ChoiceSubjects, type ChoiceValue } from "../choices.js";
import { askOfferChoices, offerName, offeredScaling, canPay, costAllows, editToggles, listToggles, offerOption, payEntryConsumption, payEntryPools, refundEntryPools, setToggle, spendEntryCost, toggleOn, type PoolReceipt } from "./offers.js";
import { belongsToItem, isSpellFollowUp, useCause } from "../useCause.js";
import { takenSinceTurn } from "../takenSinceTurn.js";
import { isAreaEvent } from "./regionRuleEntries.js";
import { applyingActivity, effectSource, effectSourceActor, effectSourceItem } from "../effectSource.js";

/*
 * The entry engine. An event is raised with the actor it is about; the engine collects the entries for it by `who` from their homes (the use's activity and item, the
 * actor's items, its applied effects), keeps those whose `if` holds and whose limit allows, one per group unless they
 * stack, and runs each one's actions in order: every action is a registered handler (a contribution to a service or a
 * step change) with its own `if`, and an action with a result runs a branch on it (branches.ts: a save's `ifSaved` /
 * `ifFailed`, otherwise `then` / `else`).
 * State, point-in-time only: an effect's counts on the effect (`flags.midi-qol.entryState`), per-turn and per-round
 * limits on the actor (`flags.midi-qol.entryLimits`, stamped with the combat, round and turn: lib/entries/limits.ts),
 * per-use limits in memory on the use.
 * Offers: ask, reaction (an ask costing the reaction) and toggle (lib/entries/offers.ts).
 */

export interface EventContext {
  /** The creature the event is raised for: whose rules answer (the bearer at its turn, the user of a use, the roller of a roll) */
  actor: Actor.Implementation;
  workflow?: Workflow;
  activity?: Activity;
  item?: Item.Implementation;
  /**
   * Who does what the event is about (`source` in conditions and actions): the use's user when absent and there is
   * a use; none without one (eventSource)
   */
  source?: TokenDocument.Implementation | Actor.Implementation;
  /** Who it is done to, or who it happens to (`target`): the attacked or damaged creature, the anchor, the creature in an area */
  target?: TokenDocument.Implementation;
  /** What the target took by type and in all, its damage applied (`damaged`): `taken` in conditions */
  taken?: Record<string, number>;
  /** The event's own data, `event` in conditions */
  event?: Record<string, unknown>;
  combat?: Combat.Implementation | null;
  /** The turn the event belongs to when the combat has moved on from it (a turn's end): "this turn" in limits and counts */
  turnOf?: { round: number, turn: number };
  /** Only the entries on this document (an effect's uuid): MidiQOL.doOverTimeEffect for one effect */
  only?: string;
  /**
   * An event every client is told of (a world fact): only the entries of creatures this client is responsible for
   * (lib/responsible.ts), so each item, activity and effect is run once, by its owner's client
   */
  mine?: boolean;
  /** Given by a caller that wants what the rules' macros returned (a use's on-use lines): each result, in order */
  results?: unknown[];
  /**
   * A quiet use (lib/useCause.ts) and the event is its user's: of the user's rules, only those belonging to this item
   * (its uuid) answer. Other creatures' rules about it are not the user's and answer as ever
   */
  quiet?: string;
  /**
   * Which offers run (a reaction event, lib/entries/responseEvents.ts): "automatic" the always and toggle entries
   * (the asks go in the reaction prompt), "asks" the plain asks (no reaction prompt was shown) and the near holders'
   * asks and reactions, "near" only those (the creature's own were in its reaction prompt). "casting": only the
   * entries chosen as the use started (use.configure after dnd5e's usage dialog). All when absent.
   */
  offers?: "automatic" | "asks" | "near" | "casting";
  /** damaging / healing of damage applied outside a use (applyTokenDamage): the rules' damage changes are gathered here */
  damageChanges?: { stage: DamageStage, change: DamageChange }[];
  /** roll.preRoll: the modifiers the rule's actions add to the roll being made */
  rollModifiers?: RollModifier[];
  /** The creatures whose damaging / healing rules are running: damage they deal doesn't raise those creatures' again (no loop) */
  damageChain?: readonly string[];
}

/** A value that may name what an entry's choice picked ("@choices.<id>"): the pick, else the value as it is */
export function chosenOr(run: ActionRun, value: unknown): unknown {
  return typeof value === "string" && value.startsWith("@choices.") ? foundry.utils.getProperty(run.conditionData, value.slice(1)) : value;
}

/** The rule's holder ("self"): the creature the rule was found on, else the event's actor */
export const holderOf = (run: Pick<ActionRun, "found" | "context">) => run.found.actor ?? run.context.actor;

export interface ActionRun {
  /** The event the entry runs at */
  eventId: string;
  action: EntryAction;
  found: FoundEntry;
  context: EventContext;
  conditionData: Record<string, unknown>;
  /** The handler this one was registered over (a module adding to an action midi has: World's `show` of scene documents) */
  base?: ActionHandler;
}

/**
 * An action's result: `success` picks the branch. A roll names its own pair (`rolled`: a save `ifSaved` / `ifFailed`,
 * a check `ifPassed` / `ifFailed`, an attack `ifHit` / `ifMissed`); anything else picks `then` (true) or `else` (false)
 */
/** `didNothing`: the action did not happen (a use refused or aborted): it doesn't count as run, nor do its branches */
export type ActionResult = { success?: boolean, rolled?: Rolled, hit?: boolean, didNothing?: boolean } | void;
export type ActionHandler = (run: ActionRun) => ActionResult | Promise<ActionResult>;

/** A number an action made, kept as `rolls.<name>` for the entry's later actions; its rolls' dice for `dice.faces(name)` */
export function keepRoll(run: Pick<ActionRun, "conditionData">, name: string, total: number, rolls?: Roll.Any[]): void {
  ((run.conditionData.rolls ??= {}) as Record<string, number>)[name] = total;
  const made = (run.conditionData.dice as { made?: unknown } | undefined)?.made;
  if (rolls?.length && made instanceof Map) made.set(name, rolls);
}

/**
 * An event's words, said once for every place it is shown. Each a lang key or text; one not given is read from
 * `midi-qol.Event.<id>.label` / `.sentence` / `.step`.
 */
export interface EventWording {
  /** In a list: "Is hit" */
  label?: string;
  /** As a trigger, `{s}` its subject: "{s} is hit" */
  sentence?: string;
  /** Leading a step of a use: "on a hit" */
  step?: string;
  /** The picker's group: use, rolls, happens, does, movement, time, other; the advanced ones: pointUse, pointTarget, pointStep, pointOther, fact */
  group?: string;
  /** false: never offered as a trigger (a use's own steps) */
  offered?: false;
  /** The event is a reaction's (its rules are part of how the creature reacts: reactionOffers) */
  reaction?: true;
  /** What `{s}` is: a use, or a creature (the default) */
  about?: "use" | "creature";
  /** Only for entries that live here */
  only?: EntryHome;
}
export interface EventRecord { id: string, label: string, sentence?: string, step?: string, group?: string, about: "use" | "creature", only?: EntryHome, offered?: false, reaction?: true }

export interface EventDefinition {
  label?: string;
  wording?: EventWording;
  /** What it gives its rules (source, target, event fields), for the reference and the editor */
  fields?: EventFields;
  /** Collects the entries for the event; the default collects by `who` (this, owner, bearer) */
  collect?: (context: EventContext, eventId: string) => FoundEntry[];
}

const events = new Registry<EventDefinition>();

/** The words a sentence is made of, given to an action's sentence */
export interface ActionWords {
  /** A lang key's text, its places filled */
  say(key: string, data?: Record<string, unknown>): string;
  has(key: string): boolean;
  /** A formula with midi's references in words */
  formula(value: unknown): string;
  /** A creature an action names ("target", "self", an entry's choice), or the fallback's when it names none */
  creature(id: unknown, fallback: string): string;
  /** A CONFIG.DND5E table's label for an id ("damageTypes", "fire") */
  label(table: string, id: unknown): string;
  /** Kinds of roll: "attack rolls or saves" */
  rolls(value: unknown): string;
  /** One of the item's activities by its reference */
  activity(ref: unknown): string;
  /** A save or check: "a DC 15 Dexterity save" */
  rollSpec(action: Record<string, unknown>, check: boolean): string;
  /** A choice (an entry's `choose`, an `ask` action): what is picked, by its kind, and what from ("" when it lists none) */
  choice(choice: Record<string, unknown>): { what: string, from: string };
  or(items: string[]): string;
  and(items: string[]): string;
  /** The entry runs at a use's events: what it does goes to the use's targets by default */
  atUse: boolean;
}
/** An action in words; undefined leaves it to the action's label */
export type ActionSentence = (action: Record<string, unknown>, words: ActionWords, context: { home: EntryHome, activities?: { id: string, name?: string }[] }) => string | undefined;

/** An action's data model: its own fields, which the entries form draws (lib/entries/actionModels.ts for midi's) */
export type ActionModel = typeof foundry.abstract.DataModel<foundry.data.fields.DataSchema, null>;
type ActionMeta = { label?: string, sentence?: ActionSentence, model?: ActionModel, initial?: Record<string, unknown>,
  /** The action takes the creature's reaction (an opportunity attack) */
  reaction?: boolean,
  /** Which of its sentence templates says it (sentenceTemplates.ts): "kind", "level?,maxLevel?"... */
  variants?: string,
  /** The lang keys its sentence templates are under, when not midi's own (a module's: "my-module.Template.myAction") */
  templates?: string };
const actions = new Registry<ActionHandler, ActionMeta>();
const CONTROL_KEYS = new Set(["if", "then", "else"]);

export function registerEvent(id: string, definition: EventDefinition = {}): () => void {
  events.set(id, definition);
  return () => { events.delete(id); };
}

/** What an event gives its rules: its registration's, else midi's own table (eventFields.ts) */
export function eventFields(id: string): EventFields | undefined {
  return events.get(id)?.value?.fields ?? MIDI_EVENT_FIELDS[id];
}

const eventWordings = new Map<string, EventWording>();
/** The words of events registered elsewhere (midi's own: eventVocabulary.ts), in the order the picker lists them */
export function describeEvents(wordings: Readonly<Record<string, EventWording>>): void {
  for (const [id, wording] of Object.entries(wordings)) eventWordings.set(id, wording);
}

function eventRecordOf(id: string, definition: EventDefinition | undefined): EventRecord {
  const wording = { ...eventWordings.get(id), ...definition?.wording };
  const word = (name: "label" | "sentence" | "step") => {
    for (const key of [wording[name], `midi-qol.Event.${id}.${name}`]) {
      if (!key) continue;
      if (game.i18n?.has(key)) return game.i18n.localize(key);
      if (key === wording[name]) return key;
    }
    return undefined;
  };
  const sentence = word("sentence");
  return {
    id, label: word("label") ?? (sentence ? labelOf(sentence) : undefined) ?? definition?.label ?? id, sentence, step: word("step"), group: wording.group,
    about: wording.about ?? "creature", only: wording.only, ...(wording.offered === false ? { offered: false as const } : {}),
    ...(wording.reaction ? { reaction: true as const } : {})
  };
}

/** A list label from a sentence, for an event given only one: "{s} is opened" → "It is opened" */
function labelOf(sentence: string): string {
  const text = sentence.replace(/\{s\}/g, game.i18n?.localize("midi-qol.Creature.it.sentence") ?? "it").trim();
  return text.charAt(0).toLocaleUpperCase() + text.slice(1);
}

/** An event's words, registered or not */
export function eventRecord(id: string): EventRecord {
  return eventRecordOf(id, events.get(id)?.value);
}

/**
 * An action: its handler, and optionally its data model (`model`, the entries form's fields; `initial`, a new action's
 * values), its words (a `sentence` function, or sentence templates in its lang file: `templates` their keys, `variants`
 * which of them says it; sentenceTemplates.ts) and its label. Its stored form is `{ type: key, ...its fields }`.
 * @param key the action's type, as stored in a rule's actions
 * @param handler runs the action; its result's `success` picks the action's branch (`then` or `else`; with `rolled`, the roll's own pair). Registered over an action
 *   that exists, it takes its place and is given that one as `run.base` (what it returns puts the first back)
 * @param options `priority`: its order among the registered actions (higher first); `label`; `sentence`; `model`; `initial`; `variants`; `templates`; `reaction`: it takes the creature's reaction
 */
export function registerAction(key: string, handler: ActionHandler, options: { priority?: number, label?: string, sentence?: ActionSentence, model?: ActionModel, initial?: Record<string, unknown>, variants?: string, templates?: string, reaction?: boolean } = {}): () => void {
  const previous = actions.get(key);
  const base = previous?.value;
  actions.set(key, base ? run => handler({ ...run, base }) : handler, { priority: options.priority ?? previous?.priority }, { label: options.label, sentence: options.sentence ?? actionSentences.get(key),
    model: options.model, initial: options.initial, variants: options.variants, templates: options.templates, reaction: options.reaction });
  return () => {
    if (previous) actions.set(key, previous.value, { priority: previous.priority }, previous.meta);
    else actions.delete(key);
  };
}

const actionSentences = new Map<string, ActionSentence>();
/** The sentences of actions registered elsewhere (midi's own: actionSentences.ts) */
export function describeActions(sentences: Readonly<Record<string, ActionSentence>>): void {
  for (const [key, sentence] of Object.entries(sentences)) actionSentences.set(key, sentence);
}
export function actionSentence(key: string): ActionSentence | undefined {
  return actions.get(key)?.meta.sentence ?? actionSentences.get(key);
}

/** A model for an action already registered (midi's own: actionModels.ts) */
export function setActionModel(key: string, model: ActionModel, initial?: Record<string, unknown>, variants?: string): void {
  const entry = actions.get(key);
  if (!entry) return;
  entry.meta.model = model;
  if (initial) entry.meta.initial = initial;
  if (variants) entry.meta.variants = variants;
}

/** An action's model and a new action's values (its type set) */
export function actionModel(key: string): { model?: ActionModel, initial: Record<string, unknown>, variants?: string, templates?: string } {
  const meta = actions.get(key)?.meta;
  return { model: meta?.model, initial: { type: key, ...foundry.utils.deepClone(meta?.initial ?? {}) }, variants: meta?.variants, templates: meta?.templates };
}

/** An action's name: its lang key `midi-qol.Entries.Action.<key>`, else the label it was registered with, else its key */
export function actionLabel(key: string): string {
  const meta = actions.get(key)?.meta;
  const i18nKey = `midi-qol.Entries.Action.${key}`;
  return game.i18n?.has(i18nKey) ? game.i18n.localize(i18nKey) : meta?.label ?? key;
}

/** The registered action an action object names (its highest-priority key) */
export function actionKeyOf(action: EntryAction): string | undefined { return actionKey(action); }

/** A rule that is part of how its creature reacts: on a reaction's event, or doing something that takes the reaction (in its branches too) */
export function isReactionRule(entry: { on?: unknown, do?: unknown }): boolean {
  if ([entry.on ?? []].flat().some(id => typeof id === "string" && eventRecord(id).reaction)) return true;
  const takes = (list: unknown): boolean => Array.isArray(list) && list.some(action => {
    if (!action || typeof action !== "object") return false;
    const key = actionKey(action as EntryAction);
    return (!!key && !!actions.get(key)?.meta.reaction) || branchesOf(action).some(([, list]) => takes(list));
  });
  return takes(entry.do);
}

/** The registered events (id and label) and action keys, for the entry editor */
export function registeredEvents(): EventRecord[] {
  const order = [...eventWordings.keys()];
  const at = (id: string) => { const index = order.indexOf(id); return index < 0 ? order.length : index; };
  return events.entries().map(entry => eventRecordOf(entry.id, entry.value)).sort((a, b) => at(a.id) - at(b.id));
}

export function registeredActionKeys(): string[] {
  return actions.entries().map(entry => entry.id).filter(id => !CONTROL_KEYS.has(id));
}

/** What is wrong with an action list (not a list, an action naming no registered action), for the editor */
export function actionProblems(list: unknown): string[] {
  if (!Array.isArray(list)) return ["the actions must be a list"];
  const problems: string[] = [];
  const check = (action: unknown, where: string) => {
    if (!action || typeof action !== "object" || Array.isArray(action)) { problems.push(`${where}: not an action`); return; }
    const type = (action as { type?: unknown }).type;
    if (typeof type !== "string" || !actionKey(action as EntryAction)) problems.push(`${where}: ${typeof type === "string" ? `no registered action "${type}"` : "no type"}`);
    for (const branch of BRANCH_KEYS) {
      const nested = (action as Record<string, unknown>)[branch];
      if (nested !== undefined) {
        if (!Array.isArray(nested)) problems.push(`${where}.${branch}: must be a list`);
        else nested.forEach((n, i) => check(n, `${where}.${branch}[${i}]`));
      }
    }
  };
  list.forEach((action, i) => check(action, `do[${i}]`));
  return problems;
}

/** The handler an action names: of its keys that are registered actions, the highest priority (save before damage) */
function actionKey(action: EntryAction): string | undefined {
  return typeof action?.type === "string" && actions.get(action.type) && !CONTROL_KEYS.has(action.type) ? action.type : undefined;
}

/* Homes */

export function entriesOf(source: unknown): Entry[] {
  return Array.isArray(source) ? source.filter(isEntry) : [];
}

const olderWhoWarned = new Set<string>();
const defaultWho = (home: EntryHome): EntryWho => home === "effect" ? { is: "bearer" } : home === "actor" ? { is: "owner" } : { is: "this" };

/** A list of whos (an `action` entry: the bearer or someone near) is collected as its home's default; its taker is checked against the list */
function found(entry: Entry, home: EntryHome, document: FoundEntry["document"], actor: Actor.Implementation | undefined): FoundEntry {
  // Stored names (self) as the engine collects by them
  if (olderWho(entry.who) && !olderWhoWarned.has(entry.id)) {
    olderWhoWarned.add(entry.id);
    console.warn(`midi-qol | entry ${entry.id}: who "owner" / "bearer" is now "self" (the rule doesn't run)`);
  }
  const own = engineWho(entry.who, home);
  if (own !== entry.who) {
    const read = otherForms.has(entry);
    entry = sameGiver(entry, { ...entry, who: own });
    if (read) otherForms.add(entry);
  }
  const who = Array.isArray(entry.who) ? defaultWho(home) : entry.who ?? defaultWho(home);
  return { entry, home, document, who, actor };
}

/** An item's entries count while it is in use: equipped where that matters, attuned where it needs attunement */
function itemInUse(item: Item.Implementation): boolean {
  const system = item.system as { equipped?: boolean, attunement?: string, attuned?: boolean };
  if (["weapon", "equipment"].includes(item.type) && system.equipped === false) return false;
  if (system.attunement === "required" && !system.attuned) return false;
  return true;
}

/** An enchantment dnd5e applies to its item (on the item, transferring), not switched off or suppressed */
type Enchantment = ActiveEffect.Implementation & { isAppliedEnchantment?: boolean, active?: boolean };
export const activeEnchantment = (effect: ActiveEffect.Implementation) => !!(effect as Enchantment).isAppliedEnchantment && (effect as Enchantment).active !== false;

/**
 * An enchantment's entries are its item's while it is on it (a spell that enchants a weapon, an infusion): about the
 * uses of the enchanted item, or its owner at other events, as the item's own are. Its own (`flags.midi-qol.entries`),
 * else a registered rule's for the item whose activity applied it, by the enchantment's role. Their counts and limits
 * are kept on the enchantment and go with it.
 */
function enchantmentEntries(item: Item.Implementation, actor: Actor.Implementation | undefined): FoundEntry[] {
  const list: FoundEntry[] = [];
  for (const effect of item.effects) {
    if (!activeEnchantment(effect)) continue;
    const own = entriesOf(effect.getFlag(MODULE_ID, "entries"));
    if (!own.length && hasRules()) {
      const applying = (applyingActivity(effect) as { item?: Item.Implementation } | undefined)?.item;
      const registered = applying && applying !== item ? ruleFor(applying) : undefined;
      const fromRule = (registered?.rule.effects ?? []).filter(role => matchesRole(effect, role.match)).flatMap(role => entriesOf(role.entries));
      list.push(...fromRule.map(entry => ({ ...found(entry, "item", effect, actor), source: registered!.source })));
    }
    list.push(...own.map(entry => found(entry, "item", effect, actor)));
  }
  return list;
}

/** The creature's own entries (on the actor): about the creature, whatever it uses */
export function actorOwnEntries(actor: Actor.Implementation): FoundEntry[] {
  return entriesOf(foundry.utils.getProperty(actor, `flags.${MODULE_ID}.entries`)).map(entry => found(entry, "actor", actor, actor));
}

/** An item's own entries and its activities', or a registered rule's for its identifier when it has none */
function itemEntries(item: Item.Implementation, actor: Actor.Implementation | undefined): FoundEntry[] {
  const list = entriesOf(item.getFlag(MODULE_ID, "entries")).map(entry => found(entry, "item", item, actor));
  list.push(...enchantmentEntries(item, actor));
  // @ts-expect-error no dnd5e-types
  for (const activity of item.system.activities ?? []) list.push(...activityEntryList(activity).map(entry => found(entry, "activity", activity, actor)));
  const registered = hasRules() ? ruleFor(item) : undefined;
  if (registered) {
    const { rule, source } = registered;
    list.push(...entriesOf(rule.entries).map(entry => ({ ...found(entry, "item", item, actor), source })));
    // @ts-expect-error no dnd5e-types
    for (const activity of item.system.activities ?? []) {
      for (const role of rule.activities ?? []) if (matchesRole(activity, role.match)) list.push(...entriesOf(role.entries).map(entry => ({ ...found(entry, "activity", activity, actor), source })));
    }
  }
  return list;
}

/**
 * Every entry an item has, wherever it comes from: its own, its activities', its active enchantments', its effects'
 * (what they do once applied), and a registered rule's or overlay's for any of them (`source`). What
 * MidiQOL.entries.of(item) reports, and what anything asking "does this item have entries for X" reads: the item's
 * flags alone miss an overlay's, which are never written to the item.
 */
export function allItemEntries(item: Item.Implementation): FoundEntry[] {
  const actor = item.actor ?? undefined;
  const list = itemEntries(item, actor);
  for (const effect of item.effects) {
    if ((effect.type as string) === "enchantment") continue;
    list.push(...effectEntries(effect, actor));
  }
  return list;
}

/** An item's entries as MidiQOL.entries.of(item) reports them */
export interface ItemEntryView {
  id: string;
  /** Its events */
  on: string[];
  home: EntryHome;
  /** The document holding it (the item, an activity, an effect) */
  document: string;
  who: EntryWho;
  /** Offered how (ask, reaction, toggle...); absent: automatic */
  offer?: string;
  /** The activity it names as its cost, if any */
  activity?: string;
  /** "own" (stored on the item), else the rule's or overlay's source */
  source: string;
  entry: Entry;
}

export function itemEntryViews(item: Item.Implementation): ItemEntryView[] {
  return allItemEntries(item).map(f => ({
    id: f.entry.id, on: [f.entry.on].flat().filter((on): on is string => typeof on === "string"), home: f.home,
    document: documentUuid(f.document), who: f.who,
    ...(f.entry.offer ? { offer: f.entry.offer } : {}), ...(typeof f.entry.activity === "string" ? { activity: f.entry.activity } : {}),
    source: f.source ?? "own", entry: f.entry
  }));
}

/** Other forms read as entries on an activity (Trigger Activity): id → reader */
const activityReaders = new Registry<(activity: Activity) => Entry[]>();

export function registerActivityEntryReader(id: string, reader: (activity: Activity) => Entry[]): () => void {
  activityReaders.set(id, reader);
  invalidateEntryHomes();
  return () => { activityReaders.delete(id); invalidateEntryHomes(); };
}

/**
 * Entries read from another form (Trigger Activity, OverTime): their texts are that form's, read with its data, bare
 * names and all, never checked as a rule's
 */
const otherForms = new WeakSet<Entry>();
export const readFromOtherForm = (entry: Entry): boolean => otherForms.has(entry);
function asOtherForm(entries: Entry[]): Entry[] {
  for (const entry of entries) otherForms.add(entry);
  return entries;
}

/** An activity's own entries and those its other forms are read as */
function activityEntryList(activity: Activity): Entry[] {
  const list = entriesOf(activityEntries(activity));
  for (const reader of activityReaders.entries()) {
    try {
      list.push(...asOtherForm(reader.value(activity)));
    } catch (err) {
      console.warn(`midi-qol | entry reader ${reader.id} failed for ${activity.name}`, err);
    }
  }
  return list;
}

/** Other forms read as entries on an effect (OverTime): id → reader */
const effectReaders = new Registry<(effect: ActiveEffect.Implementation, actor: Actor.Implementation) => Entry[]>();

export function registerEffectEntryReader(id: string, reader: (effect: ActiveEffect.Implementation, actor: Actor.Implementation) => Entry[]): () => void {
  effectReaders.set(id, reader);
  invalidateEntryHomes();
  return () => { effectReaders.delete(id); invalidateEntryHomes(); };
}

function effectEntries(effect: ActiveEffect.Implementation, actor: Actor.Implementation | undefined): FoundEntry[] {
  const own = entriesOf(effect.getFlag(MODULE_ID, "entries"));
  const list = own.map(entry => found(entry, "effect", effect, actor));
  // A registered rule's entries for this effect's role, through the item it belongs to or was applied by
  const registered = hasRules() && !own.length ? ruleFor(effectSourceItem(effect)) : undefined;
  for (const role of registered?.rule.effects ?? []) {
    if (matchesRole(effect, role.match)) list.push(...entriesOf(role.entries).map(entry => ({ ...found(entry, "effect", effect, actor), source: registered!.source })));
  }
  // Readers need the bearer (an item's effect not yet applied has none)
  if (actor) for (const reader of effectReaders.entries()) {
    try {
      list.push(...asOtherForm(reader.value(effect, actor)).map(entry => found(entry, "effect", effect, actor)));
    } catch (err) {
      console.warn(`midi-qol | entry reader ${reader.id} failed for ${effect.name}`, err);
    }
  }
  return list;
}

const listens = (entry: Entry, eventId: string) => [entry.on].flat().includes(eventId);

/**
 * An effect's own entries for an event, run for its bearer: `ended` (the effect was deleted or disabled), from
 * the effect as it was. Conditions, limits and costs as any event; never asked.
 */
export async function runEffectEvent(eventId: string, effect: ActiveEffect.Implementation, actor: Actor.Implementation, event: Record<string, unknown> = {}): Promise<EntryRunResult[]> {
  // What happens to the effect happens to its bearer: the target
  const target = tokenFor(actor) ?? undefined;
  const context: EventContext = { actor, ...(target ? { target } : {}), event: { ...event, effect } };
  const results: EntryRunResult[] = [];
  for (const f of effectEntries(effect, actor).filter(f => listens(f.entry, eventId))) {
    const conditionData = conditionDataFor(f, context);
    const refused = await refusal(f, context, conditionData);
    if (refused) { noteCheck(eventId, f, refused, undefined, refused === "condition" ? conditionData : undefined); continue; }
    const result = await takeEntry(eventId, f, context, conditionData);
    noteCheck(eventId, f, "ran", result.actions, conditionData);
    results.push(result);
  }
  return results;
}

/*
 * Responders: for each event, the uuids of the items and effects that may answer it, across the world. A document is
 * added when its creature is prepared (an unlinked token's creature too), so the registry is complete without any
 * search; adding again changes nothing. It only says who may answer: at an event the candidates of the creature it
 * is about are read from the documents themselves, and one that is gone or no longer answers is dropped then. An
 * event nobody has a rule for is known at once.
 */

const responders = new Map<string, Set<string>>();
/** Prepared since last read: their documents are added before the next lookup (never inside the preparation) */
const pendingActors = new Set<Actor.Implementation>();
let pendingAll = false;
let flushQueued = false;

/** The creature was prepared (patching.ts), or something of its changed */
export function entryHolderPrepared(actor: Actor.Implementation | null | undefined): void {
  if (!actor) return;
  pendingActors.add(actor);
  if (flushQueued) return;
  flushQueued = true;
  queueMicrotask(flushResponders);
}

function addResponder(uuid: string | null | undefined, entries: FoundEntry[]) {
  addResponderEvents(uuid, entries.map(f => f.entry));
}

const eventWatchers = new Set<(eventId: string) => void>();
/** Told each event a rule names, once, as the registry first learns of it (those already known at once) */
export function watchEventsNamed(watcher: (eventId: string) => void): () => void {
  eventWatchers.add(watcher);
  for (const eventId of responders.keys()) watcher(eventId);
  return () => void eventWatchers.delete(watcher);
}

function addResponderEvents(uuid: string | null | undefined, entries: readonly { on?: unknown }[]) {
  if (!uuid) return;
  for (const entry of entries) {
    for (const on of [entry.on].flat()) {
      if (typeof on !== "string") continue;
      let set = responders.get(on);
      if (!set) {
        responders.set(on, set = new Set());
        for (const watcher of eventWatchers) watcher(on);
      }
      set.add(uuid);
    }
  }
}

/*
 * Objects: a document of an entry home (a module's placeables and what else it keeps rules on) is on the registry too,
 * by its own uuid, added as it is prepared like any other (patching.ts wraps each kind's preparation). For that its
 * home must be registered before the world's documents are prepared: at init. A home registered later gets one pass
 * over what is already loaded.
 */

const OBJECT_DOCUMENTS = ["Wall", "Tile", "Region", "AmbientLight", "AmbientSound", "Token", "Drawing", "Note", "MeasuredTemplate"] as const;
let pendingObjects = false;

function addObjectResponder(document: unknown) {
  if (!entryHomeOf(document)) return;
  addResponderEvents((document as { uuid?: string | null }).uuid, entriesOfDocument(document as never));
}

/** A document that may be a home's (a wall, tile, region, item...) was prepared */
export function entryObjectPrepared(document: unknown): void {
  try { addObjectResponder(document); } catch (err) { console.warn("midi-qol | object rules not registered", err); }
}

/** The kinds of scene document whose preparation is watched for objects */
export const OBJECT_DOCUMENT_NAMES: readonly string[] = OBJECT_DOCUMENTS;

/** A home was registered. After the world's documents were prepared (later than init): those already loaded are added in one pass */
export function entryHomesChanged(): void {
  if (!game.scenes) return;
  pendingObjects = true;
  if (flushQueued) return;
  flushQueued = true;
  queueMicrotask(flushResponders);
}

setEntryHomesListener(entryHomesChanged);

function addLoadedObjects() {
  for (const scene of game.scenes ?? []) {
    for (const collection of Object.values(scene.collections) as Iterable<unknown>[]) {
      for (const document of collection) addObjectResponder(document);
    }
  }
  for (const item of game.items ?? []) addObjectResponder(item);
}

/**
 * The documents of entry homes that answer the event, read from them; `under`: a scene's (or any parent's) only (MidiQOL.entries.objectsAnswering)
 * @param eventId the event's id
 * @param under a scene or other parent: only the documents whose uuid is under its uuid
 */
export function objectsAnswering(eventId: string, under?: { uuid?: string | null }): foundry.abstract.Document.Any[] {
  if (pendingAll || pendingObjects || pendingActors.size) flushResponders();
  const set = responders.get(eventId);
  if (!set?.size) return [];
  const prefix = under?.uuid ? `${under.uuid}.` : "";
  const list: foundry.abstract.Document.Any[] = [];
  for (const uuid of set) {
    if (!uuid.startsWith(prefix)) continue;
    const document = fromUuidSync(uuid, { strict: false });
    if (!(document instanceof foundry.abstract.Document)) { set.delete(uuid); continue; }
    if (!entryHomeOf(document)) continue;
    if (entriesOfDocument(document as never).some(entry => listens(entry, eventId))) list.push(document);
    // No longer answers as an object; an item's own rules may still (linksFor decides)
    else if (!(document instanceof Item)) set.delete(uuid);
  }
  return list;
}

/*
 * Other things an item answers, beside its rules' events: a reader gives the keys (a reaction that names a trigger:
 * services/responses/provider.ts), and the item is on the registry under each, added as it is prepared like its
 * rules. keyResponders gives the candidates; whoever asks checks each and says when one no longer answers.
 */
const keyReaders = new Map<string, (item: Item.Implementation) => readonly string[]>();
export function registerResponderKeys(id: string, reader: (item: Item.Implementation) => readonly string[]): void {
  keyReaders.set(id, reader);
  invalidateEntryHomes();
}
/** The uuids on the registry under a key (the live set: delete a uuid found not to answer) */
export function keyResponders(key: string): Set<string> | undefined {
  if (pendingAll || pendingObjects || pendingActors.size) flushResponders();
  return responders.get(key);
}

function addActorResponders(actor: Actor.Implementation) {
  try {
    addResponder(actor.uuid, actorOwnEntries(actor));
    for (const item of actor.items) {
      addResponder(item.uuid, itemEntries(item, actor));
      addObjectResponder(item);
      for (const reader of keyReaders.values()) addResponderEvents(item.uuid, reader(item).map(on => ({ on })));
    }
    for (const effect of actor.allApplicableEffects()) addResponder(effect.uuid, effectEntries(effect, actor));
  } catch (err) {
    console.warn(`midi-qol | rules of ${actor.name} not registered`, err);
  }
}

function flushResponders() {
  flushQueued = false;
  if (pendingObjects) {
    pendingObjects = false;
    pendingAll = true;
    try { addLoadedObjects(); } catch (err) { console.warn("midi-qol | object rules not registered", err); }
  }
  if (pendingAll) {
    pendingAll = false;
    // Rules that come from code changed: every loaded creature's documents are read again (no preparation)
    for (const actor of game.actors ?? []) pendingActors.add(actor);
    for (const token of canvas?.scene?.tokens ?? []) if (token.actor) pendingActors.add(token.actor);
  }
  if (!pendingActors.size) return;
  const actors = [...pendingActors];
  pendingActors.clear();
  for (const actor of actors) addActorResponders(actor);
}

interface EventLinks { items: FoundEntry[], effects: FoundEntry[], near: FoundEntry[] }
const NO_LINKS: EventLinks = Object.freeze({ items: [], effects: [], near: [] }) as EventLinks;

/** The creature's items in use and applied effects that answer the event, from the registry's candidates */
function linksFor(actor: Actor.Implementation, eventId: string): EventLinks {
  if (pendingAll || pendingActors.size) flushResponders();
  const set = responders.get(eventId);
  if (!set?.size || !actor.uuid) return NO_LINKS;
  const prefix = `${actor.uuid}.`;
  const items: FoundEntry[] = [];
  const effects: FoundEntry[] = [];
  let applied: ActiveEffect.Implementation[] | undefined;
  for (const uuid of set) {
    if (!uuid.startsWith(prefix)) continue;
    const document = fromUuidSync(uuid, { strict: false });
    let found: FoundEntry[] = [];
    if (document instanceof Item) {
      found = itemEntries(document, actor).filter(f => listens(f.entry, eventId));
      if (found.length && itemInUse(document)) items.push(...found);
    } else if (document instanceof ActiveEffect) {
      found = effectEntries(document, actor).filter(f => listens(f.entry, eventId));
      if (found.length && (applied ??= actor.appliedEffects).includes(document)) effects.push(...found);
    }
    // Gone, or no longer answers this event (an item that is also an object may still, as one)
    if (!found.length && !(document instanceof Item && entryHomeOf(document) && entriesOfDocument(document as never).some(entry => listens(entry, eventId)))) set.delete(uuid);
  }
  if (!items.length && !effects.length) return NO_LINKS;
  // As a search of the creature would find them: in its items' and applied effects' order
  if (items.length > 1) {
    const order = new Map(actor.items.contents.map((item, index) => [item as unknown, index]));
    items.sort((a, b) => (order.get(itemOfFound(a)) ?? 0) - (order.get(itemOfFound(b)) ?? 0));
  }
  if (effects.length > 1 && applied) effects.sort((a, b) => applied.indexOf(a.document as ActiveEffect.Implementation) - applied.indexOf(b.document as ActiveEffect.Implementation));
  return { items, effects, near: [...items, ...effects].filter(f => f.who.is === "near") };
}

/** The item a found entry is on: itself, its activity's, its enchantment's */
function itemOfFound(f: FoundEntry): unknown {
  const document = f.document as { item?: unknown, parent?: unknown };
  return document instanceof Item ? document : document.item ?? document.parent;
}

/** Every entry of the creature's items in use and applied effects, read from them (no registry) */
function searchActorEntries(actor: Actor.Implementation): { items: FoundEntry[], effects: FoundEntry[] } {
  const items: FoundEntry[] = [];
  const effects: FoundEntry[] = [];
  for (const item of actor.items) if (itemInUse(item)) items.push(...itemEntries(item, actor));
  for (const effect of actor.appliedEffects) effects.push(...effectEntries(effect, actor));
  return { items, effects };
}

/** A link as MidiQOL.entries.listening reports it: the document that answers, by uuid */
export interface EntryLink { id: string, home: EntryHome, uuid: string, who: EntryWho, source: string }

/**
 * What of the creature's answers which event: its items in use and applied effects (MidiQOL.entries.listening)
 * @param actor the creature
 * @param eventId only this event; every event when not given
 */
export function actorListening(actor: Actor.Implementation, eventId?: string): Record<string, EntryLink[]> {
  const { items, effects } = searchActorEntries(actor);
  const result: Record<string, EntryLink[]> = {};
  for (const f of [...actorOwnEntries(actor), ...items, ...effects]) {
    for (const on of [f.entry.on].flat()) {
      if (typeof on !== "string" || (eventId && on !== eventId)) continue;
      (result[on] ??= []).push({ id: f.entry.id, home: f.home, uuid: documentUuid(f.document), who: f.who, source: f.source ?? "own" });
    }
  }
  return result;
}

/**
 * The registry itself: per event, the uuids of the items and effects that may answer it, anywhere in the world (MidiQOL.entries.responders)
 * @param eventId only this event; every event when not given
 */
export function eventResponders(eventId?: string): Record<string, string[]> {
  if (pendingAll || pendingActors.size) flushResponders();
  const result: Record<string, string[]> = {};
  for (const [event, set] of responders) if (set.size && (!eventId || event === eventId)) result[event] = [...set];
  return result;
}

/**
 * The registry against a search of the creature (tests): each event either would find, with what differs. Empty when
 * the registry answers as a search does.
 * @param actor the creature searched
 */
export function auditResponders(actor: Actor.Implementation): string[] {
  const searched = searchActorEntries(actor);
  const own = actorOwnEntries(actor);
  const key = (f: FoundEntry) => `${documentUuid(f.document)}#${f.entry.id}`;
  const events = new Set<string>([...responders.keys(), ...[...own, ...searched.items, ...searched.effects].flatMap(f => [f.entry.on].flat()).filter((on): on is string => typeof on === "string")]);
  const problems: string[] = [];
  for (const eventId of events) {
    const expected = [...searched.items, ...searched.effects].filter(f => listens(f.entry, eventId)).map(key);
    const links = linksFor(actor, eventId);
    const got = [...links.items, ...links.effects].map(key);
    if (expected.join("|") !== got.join("|")) problems.push(`${actor.name} ${eventId}: a search finds [${expected.join(", ")}], the registry [${got.join(", ")}]`);
    // The creature's own rules are read from the actor each time; the registry only needs to know the event is named
    const named = own.some(f => listens(f.entry, eventId));
    if (named && !responders.get(eventId)?.has(actor.uuid ?? "")) problems.push(`${actor.name} ${eventId}: its own rule names the event, the registry doesn't have the actor under it`);
  }
  return problems;
}

/** An actor's applied effects' entries for an event, whatever their who */
export function actorEffectEntries(actor: Actor.Implementation, eventId: string): FoundEntry[] {
  return [...linksFor(actor, eventId).effects];
}

/**
 * An item's entry with no `who` is about the uses of that item at a use event (`use.*`), and about its owner at any
 * other (attacked, damaging, a roll, a turn): Lucky's disadvantage, a reaction item's offer
 */
export function itemEntryIsOwners(f: FoundEntry, eventId: string): boolean {
  return f.who.is === "owner" || (f.home === "item" && f.entry.who === undefined && !/^(point:)?use\./.test(eventId));
}

/** By who: the use's own entries (this), the actor's items (owner), its applied effects (bearer) */
function collectByWho(context: EventContext, eventId: string): FoundEntry[] {
  const { actor } = context;
  const list: FoundEntry[] = [];
  const own = context.activity?.item ?? context.item;
  if (own) list.push(...itemEntries(own, actor).filter(f => f.who.is === "this" && !itemEntryIsOwners(f, eventId) && (f.home !== "activity" || f.document === context.activity)));
  // The use's ammunition: its rules about its own use are about the use it is spent in
  const ammunition = context.workflow?.ammunition;
  if (ammunition instanceof Item && ammunition !== own) list.push(...itemEntries(ammunition, actor).filter(f => f.who.is === "this" && f.home !== "activity" && !itemEntryIsOwners(f, eventId)));
  // Activities added to the use (the item's own other activity, the ammunition's, one a bonus added): each one's own
  // rules are about the use it rides, at every step from when it is added
  for (const added of addedToUse(context)) {
    list.push(...itemEntries(added.item, actor).filter(f => f.who.is === "this" && f.home === "activity" && (f.document as { id?: string }).id === added.activity && !itemEntryIsOwners(f, eventId)));
  }
  const links = linksFor(actor, eventId);
  // The creature's own first, then its items' in their order, then its effects'
  list.push(...actorOwnEntries(actor).filter(f => f.who.is === "owner"));
  list.push(...links.items.filter(f => itemEntryIsOwners(f, eventId)), ...links.effects.filter(f => f.who.is === "bearer"));
  list.push(...appliedEffectEntries(context, eventId, "origin"));
  list.push(...standInObjectEntries(context));
  return list.filter(f => listens(f.entry, eventId));
}

/** The use's added activities whose own rules ride it: each one's id among them, its item and its activity's id (never the activity used) */
function addedToUse(context: EventContext): { id: string, item: Item.Implementation, activity: string }[] {
  const workflow = context.workflow;
  if (!workflow || !context.activity || context.actor !== workflow.actor) return [];
  const used = context.activity as { id?: string, item?: { uuid?: string } };
  return workflow.addedActivities.flatMap(added => {
    const activity = added.resolve() as { id?: string, item?: Item.Implementation } | null | undefined;
    if (!activity?.id || !activity.item || (activity.id === used.id && activity.item.uuid === used.item?.uuid)) return [];
    return [{ id: added.id, item: activity.item, activity: activity.id }];
  });
}

/** A stand-in's object (a door attacked through its token: the document its actor's data names, lib/rulesDocument.ts): the object's own rules are its bearer's */
function standInObjectEntries(context: EventContext): FoundEntry[] {
  const object = rulesDocumentOf(context.actor);
  if (!object || object === context.actor) return [];
  return entriesOfDocument(object as never).map(entry => ({ entry, home: "object" as const, document: object, who: { is: "owner" as const }, actor: context.actor }));
}

/**
 * Who does what the event is about: the raiser's `source`, else the use's user (its token when it has one); none
 * without a use, so `source` is never the rule's own creature by default
 */
export function eventSource(context: EventContext): TokenDocument.Implementation | Actor.Implementation | undefined {
  if (context.source) return context.source;
  const workflow = context.workflow;
  if (!workflow?.actor) return undefined;
  const token = workflow.token as { document?: TokenDocument.Implementation } | TokenDocument.Implementation | undefined;
  return (token instanceof TokenDocument ? token : token?.document) ?? workflow.actor;
}

/* Near: entries with `who: { within, of, filter }` on the creatures around the one the event is about */

/** The token a event is about: its target, the use's token, else the actor's first on the viewed scene */
function eventToken(context: EventContext): TokenDocument.Implementation | undefined {
  if (context.target) return context.target;
  const useToken = context.workflow?.token as { document?: TokenDocument.Implementation } | TokenDocument.Implementation | undefined;
  if (useToken && context.workflow?.actor === context.actor) return useToken instanceof TokenDocument ? useToken : useToken.document;
  return tokenFor(context.actor);
}

/** A creature's reach: the longest of its melee attacks (services/economy/reach.ts, as opportunity attacks measure it) */
const reachOf = (actor: Actor.Implementation) => meleeReach(actor);

function nearEntries(context: EventContext, eventId: string): FoundEntry[] {
  const about = eventToken(context);
  const scene = about?.parent;
  if (!about || !scene) return [];
  const list: FoundEntry[] = [];
  for (const holderToken of scene.tokens) {
    const holder = holderToken.actor;
    if (!holder) continue;
    // The holder's own (on the actor), then its items' and effects'
    for (const f of [...actorOwnEntries(holder).filter(own => own.who.is === "near" && listens(own.entry, eventId)), ...linksFor(holder, eventId).near]) {
      const who = f.who;
      if (who.is !== "near") continue;
      let from: TokenDocument.Implementation | undefined = holderToken;
      if (who.of === "origin") {
        const origin = f.document instanceof ActiveEffect ? effectSourceActor(f.document) : undefined;
        from = tokenFor(origin, { scene, near: about });
      } else if (who.of !== "bearer" && who.of !== "self") {
        // "self" is the bearer (the entry's own creature), as `who: { is: "self" }` is
        console.warn(`midi-qol | entry ${f.entry.id}: who.of "${who.of}" is not supported (bearer, self or origin)`);
        continue;
      }
      if (!from) continue;
      const within = who.within === "reach" ? reachOf(holder) : Number(who.within);
      const distance = from === about ? 0 : getDistance(from, about, { wallsBlock: false });
      if (distance < 0 || distance > within) continue;
      list.push({ ...f, near: { creature: (about.actor ?? context.actor) as Actor.Implementation, token: about, distance } });
    }
  }
  return list;
}

/**
 * The entries a event would run for this context, before conditions and limits (MidiQOL.entries.collect)
 * @param eventId the event's id
 * @param context who and what the event is about: its `actor`, and its use, target and filters (`only`, `mine`, `quiet`) if any
 */
export function collectEntries(eventId: string, context: EventContext): FoundEntry[] {
  const definition = events.get(eventId)?.value;
  const list = (definition?.collect ?? collectByWho)(context, eventId);
  if (!definition?.collect) list.push(...nearEntries(context, eventId));
  let found = context.only ? list.filter(f => documentUuid(f.document) === context.only) : list;
  // Higher priority first; equal ones keep the order found (the use's own, the actor's, its items, its effects)
  if (found.some(f => f.entry.priority)) found = found.map((f, at) => ({ f, at })).sort((a, b) => (b.f.entry.priority ?? 0) - (a.f.entry.priority ?? 0) || a.at - b.at).map(({ f }) => f);
  if (context.quiet) found = found.filter(f => !!f.near || (f.actor ?? context.actor) !== context.actor
    || belongsToItem(context.quiet, f.document instanceof ActiveEffect ? effectSourceItem(f.document)?.uuid ?? documentUuid(f.document) : documentUuid(f.document)));
  return context.mine ? found.filter(f => responsibleHere(f.actor ?? context.actor)) : found;
}

/** An item's entries offered as a use starts (its own, its activities', or its rule's) */
export function itemCastingEntries(item: Item.Implementation, actor: Actor.Implementation | undefined): FoundEntry[] {
  return itemEntries(item, actor).filter(f => f.entry.offer === "casting");
}

/** The actor's entries offered as toggles (its items in use and applied effects), for the sheet's Toggles control */
export function actorToggleEntries(actor: Actor.Implementation): FoundEntry[] {
  const { items, effects } = searchActorEntries(actor);
  return [...items, ...effects].filter(f => f.entry.offer === "toggle");
}

/** An entry runs if its `who` filter (a near entry's) and its `if` hold */
export async function entryHolds(f: FoundEntry, conditionData: Record<string, unknown>): Promise<boolean> {
  const filter = f.who.is === "near" ? f.who.filter : undefined;
  return await holds(filter, conditionData) && await holds(f.entry.if, conditionData);
}

/**
 * Why a rule can't be taken now: its condition fails or its choice has nothing to offer, its limit is spent, its cost
 * can't be paid (`free`: paid for already, a kept choice or one chosen at casting: only its condition); undefined: it can
 */
async function refusal(f: FoundEntry, context: EventContext, conditionData: Record<string, unknown>, free = false): Promise<"condition" | "limit" | "cost" | undefined> {
  if (!await entryHolds(f, conditionData) || nothingToChoose(f, context, conditionData)) return "condition";
  if (free) return undefined;
  if (!limitAllows(f, context)) return "limit";
  // Its lowest scaling value on offer is what must be payable (a level 1 slot gone, a level 2 one left)
  const scales = await offeredScaling(f, conditionData);
  if (scales && !scales.selected) return "cost";
  return await canPay(f, scales ? Number(scales.selected) - 1 : 0) ? undefined : "cost";
}

/** Rules that come from code changed (a rule, an overlay or a reader registered or removed): loaded creatures are registered again */
export function invalidateEntryHomes(): void {
  pendingAll = true;
  if (flushQueued) return;
  flushQueued = true;
  queueMicrotask(flushResponders);
}

/** An item or effect changed: its creature is registered again (its preparation says so too; a change that reaches none is caught here) */
export function watchEntryHomes() {
  const actorOf = (document: unknown): Actor.Implementation | null | undefined => {
    let at = document as { parent?: unknown } | null | undefined;
    while (at && !(at instanceof Actor)) at = at.parent as { parent?: unknown } | null | undefined;
    return at as Actor.Implementation | null | undefined;
  };
  for (const hook of ["createItem", "updateItem", "createActiveEffect", "updateActiveEffect", "updateActor"] as const)
    Hooks.on(hook, (document: unknown) => entryHolderPrepared(actorOf(document)));

}



/**
 * Entries on the effects this actor's uses applied, on the combat's creatures (with no combat, the viewed scene's):
 * `who` "bearer" at the origin's own events (its turn), "origin" at any event of the origin's (`who: { is: "origin" }`)
 */
function appliedEffectEntries(context: EventContext, eventId: string, who: "bearer" | "origin"): FoundEntry[] {
  if (pendingAll || pendingActors.size) flushResponders();
  if (!responders.get(eventId)?.size) return [];
  const combat = context.combat ?? game.combat;
  const bearers = combat ? combat.combatants.map(c => c.actor) : (canvas?.scene?.tokens.map(t => t.actor) ?? []);
  const list: FoundEntry[] = [];
  for (const bearer of new Set(bearers)) {
    if (!bearer) continue;
    for (const f of linksFor(bearer, eventId).effects) {
      if (f.who.is === who && effectSourceActor(f.document as ActiveEffect.Implementation) === context.actor) list.push(f);
    }
  }
  return list;
}

const collectForOrigin = (context: EventContext, eventId: string) => appliedEffectEntries(context, eventId, "bearer");

/* State */

function combatPosition(context: EventContext): CombatPosition | undefined {
  const combat = context.combat ?? game.combat;
  if (!combat?.started || !combat.id) return undefined;
  return { id: combat.id, round: context.turnOf?.round ?? combat.round ?? 0, turn: context.turnOf?.turn ?? combat.turn ?? 0 };
}

const documentUuid = (document: FoundEntry["document"]) => (document as { uuid?: string }).uuid ?? "";

/**
 * An effect's state for an entry: its counts (saves, fails, stages) and uses
 * @param effect the effect holding the rule
 * @param entryId the rule's id
 */
export function entryState(effect: ActiveEffect.Implementation, entryId: string): Record<string, number> {
  const state = effect.getFlag(MODULE_ID, "entryState") as Record<string, Record<string, number>> | undefined;
  return { ...(state?.[entryId] ?? {}) };
}

export async function setEntryState(effect: ActiveEffect.Implementation, entryId: string, state: Record<string, number>): Promise<void> {
  await updateDocument(effect, { [`flags.${MODULE_ID}.entryState.${entryId}`]: state });
}

const useLimits = new WeakMap<object, Map<string, number>>();
/** The groups a use has taken an entry of */
const groupsUsed = new WeakMap<object, Map<string, number>>();
/** offer "casting": the entries chosen as the use started (their limit keys), paid then */
const castingChosen = new WeakMap<object, Set<string>>();
const castingKey = (f: FoundEntry) => limitKey(documentUuid(f.document), f.entry.id);

function countGroup(workflow: object, group: string) {
  const used = groupsUsed.get(workflow) ?? new Map<string, number>();
  used.set(group, (used.get(group) ?? 0) + 1);
  groupsUsed.set(workflow, used);
}

/** The creatures an entry's choice is about: the event's own target when it has one, else the use's targets */
function choiceSubjects(context: EventContext): ChoiceSubjects {
  return context.target?.actor ? [context.target.actor] : undefined;
}

/** A choice of ticked boxes with nothing to offer (no condition present, no item passing its filter): nothing for the entry to do */
function nothingToChoose(f: FoundEntry, context: EventContext, conditionData: Record<string, unknown>): boolean {
  return !!f.entry.choose && !!context.workflow && noChoices(entryChoiceDeclaration(f, conditionData), context.workflow, choiceSubjects(context));
}

/** How many of a group a use may take: the largest `groupLimit` among the entries on offer (1 when none says) */
async function groupLimits(list: readonly { entry: Entry, conditionData: Record<string, unknown> }[]): Promise<Map<string, number>> {
  const limits = new Map<string, number>();
  for (const { entry, conditionData } of list) {
    if (!entry.group) continue;
    let limit = 1;
    if (typeof entry.groupLimit === "number") limit = entry.groupLimit;
    else if (typeof entry.groupLimit === "string") limit = Number(await evalCondition(entry.groupLimit, conditionData, { errorReturn: 1, async: true })) || 1;
    limits.set(entry.group, Math.max(limits.get(entry.group) ?? 1, limit));
  }
  return limits;
}

/** The room left in a group this use */
function groupRoom(limits: Map<string, number>, context: EventContext): (group: string) => number {
  const used = context.workflow ? groupsUsed.get(context.workflow) : undefined;
  return group => (limits.get(group) ?? 1) - (used?.get(group) ?? 0);
}

type LimitHolder = Actor.Implementation | PlaceableDocument;
type PlaceableDocument = { getFlag(scope: string, key: string): unknown, parent: unknown, uuid: string, isOwner: boolean, update(data: object): Promise<unknown> };
/** Where an entry's counts are kept: an object's on the object, any other's on its creature */
function limitHolder(f: FoundEntry): LimitHolder | undefined {
  return f.home === "object" ? f.document as PlaceableDocument : f.actor;
}
function storedLimits(holder: LimitHolder | undefined): StoredLimit[] {
  const stored = (holder as { getFlag?(scope: string, key: string): unknown } | undefined)?.getFlag?.(MODULE_ID, "entryLimits");
  return Array.isArray(stored) ? stored : [];
}
/** An entry holder's counts written (an object's through the GM when the user can't) */
async function setStoredLimits(holder: LimitHolder, records: StoredLimit[]) {
  return updateDocument(holder, { [`flags.${MODULE_ID}.entryLimits`]: records });
}

export function limitAllows(f: FoundEntry, context: EventContext): boolean {
  const limit = f.entry.limit;
  if (!limit) return true;
  const key = limitKey(documentUuid(f.document), f.entry.id);
  const max = limit.max ?? 1;
  switch (limit.per) {
    case "use": return !context.workflow || (useLimits.get(context.workflow)?.get(key) ?? 0) < max;
    case "effect": return !(f.document instanceof ActiveEffect) || (entryState(f.document, f.entry.id).used ?? 0) < max;
    default: {
      const records = storedLimits(limitHolder(f));
      return withinLimit(limit, records.find(record => record.key === key), limitStamp(limit.per, combatPosition(context), game.time?.worldTime ?? 0));
    }
  }
}

export async function spendEntryLimit(f: FoundEntry, context: EventContext): Promise<void> {
  const limit = f.entry.limit;
  if (!limit) return;
  const key = limitKey(documentUuid(f.document), f.entry.id);
  switch (limit.per) {
    case "use": {
      if (!context.workflow) return;
      const counts = useLimits.get(context.workflow) ?? new Map<string, number>();
      counts.set(key, (counts.get(key) ?? 0) + 1);
      useLimits.set(context.workflow, counts);
      return;
    }
    case "effect": {
      // An entry that ended its own effect has nothing left to count on
      if (!(f.document instanceof ActiveEffect) || !(f.document.parent as Actor.Implementation | null)?.effects?.has(f.document.id ?? "")) return;
      const state = entryState(f.document, f.entry.id);
      return setEntryState(f.document, f.entry.id, { ...state, used: (state.used ?? 0) + 1 });
    }
    default: {
      const combat = combatPosition(context);
      const worldTime = game.time?.worldTime ?? 0;
      const stamp = limitStamp(limit.per, combat, worldTime);
      const holder = limitHolder(f);
      if (!stamp || !holder) return;
      await setStoredLimits(holder, spendStoredLimit(storedLimits(holder), key, stamp, combat, worldTime));
    }
  }
}

/** A choice's keep period (choose.keep: { per: "turn" | "round" }) */
function keepPer(f: FoundEntry): "turn" | "round" | undefined {
  const per = ((f.entry.choose as { keep?: { per?: unknown } } | undefined)?.keep)?.per;
  return per === "turn" || per === "round" ? per : undefined;
}

function storedKept(actor: Actor.Implementation | undefined): KeptRecord[] {
  const stored = actor?.getFlag(MODULE_ID, "keptChoices");
  return Array.isArray(stored) ? stored : [];
}

const useItemUuid = (context: EventContext) => context.workflow?.item?.uuid ?? context.item?.uuid ?? undefined;

/** A kept choice being asked for (entry and item): another use of that item waits for its answer rather than asking too */
const pendingKeeps = new Map<string, { promise: Promise<void>, use: object | undefined }>();
function keepKeyOf(f: FoundEntry, context: EventContext): string | undefined {
  const item = useItemUuid(context);
  return keepPer(f) && item ? `${limitKey(documentUuid(f.document), f.entry.id)}|${item}` : undefined;
}

/** The entry's choice kept from earlier for this use's item, while its period lasts */
export function keptChoice(f: FoundEntry, context: EventContext): { value: unknown } | undefined {
  const per = keepPer(f);
  const item = useItemUuid(context);
  if (!per || !item || !f.actor) return undefined;
  return currentKept(storedKept(f.actor), limitKey(documentUuid(f.document), f.entry.id), item, keepStamp(per, combatPosition(context), game.time.worldTime));
}

/** Keep a choice just made, for its period */
async function keepChoice(f: FoundEntry, context: EventContext, value: unknown): Promise<void> {
  const per = keepPer(f);
  const item = useItemUuid(context);
  if (!per || !item || !f.actor) return;
  const combat = combatPosition(context);
  const time = game.time.worldTime;
  const record: KeptRecord = { key: limitKey(documentUuid(f.document), f.entry.id), stamp: keepStamp(per, combat, time), item, value };
  const current = [keepStamp("turn", combat, time), keepStamp("round", combat, time)];
  await updateDocument(f.actor, { [`flags.${MODULE_ID}.keptChoices`]: keepRecord(storedKept(f.actor), record, current) });
}

/* Running */

/** The use's targets as condition data: each target's actor data with its name, uuid and statuses */
function targetsData(workflow: Workflow): Record<string, unknown>[] {
  const documents = (workflow.targets as { documents?: TokenDocument.Implementation[] } | undefined)?.documents ?? [];
  return documents.map(token => {
    const actor = token.actor;
    if (!actor) return { name: token.name, uuid: token.uuid };
    const data = actor.getRollData() as Record<string, unknown>;
    return { attributes: data.attributes, abilities: data.abilities, details: data.details, traits: data.traits,
      name: token.name, uuid: token.uuid, actorUuid: actor.uuid, statuses: [...actor.statuses] };
  });
}

const currentStamps = (context: EventContext) => {
  const combat = combatPosition(context), time = game.time.worldTime;
  return { turn: keepStamp("turn", combat, time), round: keepStamp("round", combat, time) };
};

function storedTallies(actor: Actor.Implementation | undefined): TallyRecord[] {
  const stored = actor?.getFlag(MODULE_ID, "tallies");
  return Array.isArray(stored) ? stored : [];
}

/**
 * A creature's count for this turn (or round) changed (the `counter` action kept on a creature)
 * @returns its new value
 */
export async function changeCreatureCount(actor: Actor.Implementation, context: EventContext, key: string, per: unknown, change: (had: number) => number): Promise<number> {
  const stamps = currentStamps(context);
  const stamp = per === "round" ? stamps.round : stamps.turn;
  const stored = storedTallies(actor);
  const had = stored.find(r => r.key === key && r.stamp === stamp)?.value ?? 0;
  const value = change(had);
  await updateDocument(actor, { [`flags.${MODULE_ID}.tallies`]: addTally(stored, key, stamp, value - had, [stamps.turn, stamps.round]) });
  return value;
}

/** Whether an action's field holds a condition, by its model (a module's own action's too); undefined: not a field of its model */
function conditionFieldOf(key: string, holder: Record<string, unknown>): boolean | undefined {
  if (typeof holder.type !== "string") return undefined;
  const fields = actions.get(holder.type)?.meta.model?.schema.fields as Record<string, unknown> | undefined;
  return fields && key in fields ? fields[key] instanceof modelFields().ConditionField : undefined;
}

interface RuleProblem { at: string, /** As written: `@prof`, `sefl`, `entry.origin` */ reference: string, /** What to write in its place; none: the rule's data has no such name */ instead?: string, /** A name conditions read before 14.20 */ old?: boolean }

/**
 * What a rule's texts read that its data does not have: a creature's name read bare, a name that is none of a rule's,
 * and the same in the text of a setting the rule's data evaluates (`config.<key>`: bareNames.ts settingUses)
 * @param creatureKeys the keys of a creature's roll data
 * @param settingValues a setting's texts: its value for the rule's creature, or every value it declares
 * @param data the rule's data, when it runs: a name it has is known
 */
function ruleNameProblems(entry: unknown, creatureKeys: readonly string[], settingValues: (key: string) => unknown[], data?: Record<string, unknown>): RuleProblem[] {
  const helpers = conditionHelpers();
  const creature = new Set([...creatureKeys, ...DEFAULT_CREATURE_KEYS, ...CREATURE_ONLY_NAMES]);
  const sources = choiceSourceNames();
  // Helpers, Math's (the evaluator's fallback), a choice's option document; a creature's is reported as bare, and a
  // name conditions read before 14.20 with what it is now (a helper of the name stands: canSee(a, b))
  const old = (name: string) => name in DEPRECATED_CONDITION_NAMES && !(name in helpers) && !RULE_NAMES.includes(name) && !CREATURE_NAMES.includes(name) && !creature.has(name);
  const known = (name: string) => !old(name) && (name in helpers || name in Math || sources.includes(name) || creature.has(name) || (!!data && name in data));
  const problems = (reads: RuleRead[]): RuleProblem[] => [
    ...bareAmong(reads, creatureKeys).map(bare => ({ at: bare.at, reference: `${bare.ref ? "@" : ""}${bare.name}`, instead: bare.instead })),
    ...unknownAmong(reads, known).map(read => ({ at: read.at, reference: `${read.ref ? "@" : ""}${read.name}`, ...(old(read.name) ? { instead: DEPRECATED_CONDITION_NAMES[read.name], old: true } : {}) }))];
  const found = problems(ruleReads(entry, conditionFieldOf));
  const seen = new Set<string>();
  for (const use of settingUses(entry, conditionFieldOf)) for (const value of settingValues(use.key)) {
    if (typeof value !== "string" || seen.has(`${use.key}|${use.condition}|${value}`)) continue;
    seen.add(`${use.key}|${use.condition}|${value}`);
    found.push(...problems(textReads(value, use.condition, `config.${use.key}`)));
  }
  return found;
}

/** The settings of this key whose value may be a formula or a condition: not one of the item's parts (an id) nor a checkbox */
function textSettings(spec: readonly ConfigField[], key: string): ConfigField[] {
  return spec.filter(field => !!field && (field.key === key || fieldPath(field) === key) && !["activity", "effect", "checkbox"].includes(field.type));
}

/**
 * What a document's rules read that a rule's data does not have (MidiQOL.entries.problems; the same a rule reports when
 * it first runs): by the keys of every creature type's roll data in the world
 * @param settings the document's settings (its configSpec, or the item): their defaults and byCreature values are read
 */
export function nameProblems(entries: unknown, settings?: unknown): string[] {
  if (!Array.isArray(entries)) return [];
  for (const actor of game.actors ?? []) creatureRollDataKeys(actor);
  const spec = (Array.isArray(settings) ? settings : settings instanceof Item ? configSpec(settings) : []) as ConfigField[];
  const declared = (key: string) => textSettings(spec, key).flatMap(field => [field.default, ...Object.values(field.byCreature ?? {})]);
  return entries.flatMap((entry, index) => ruleNameProblems(entry, creatureRollDataKeys(), declared)
    .map(p => `rule ${index + 1}.${p.at}: ${p.reference} ${p.instead ? `${p.old ? "is an old name" : "is a creature's"}: write ${p.instead}` : "is not a name a rule's data has"}`));
}

const reportedRules = new Set<string>();

/** A rule's fault told once a session for each kind: a console error and an error notification naming its document, the rule and the references */
function reportRule(f: FoundEntry, kind: string, lead: string, lines: string[], references: string[]): void {
  const key = `${documentUuid(f.document)}#${f.entry.id}#${kind}`;
  if (reportedRules.has(key)) return;
  reportedRules.add(key);
  const name = (f.document as { name?: string | null }).name ?? documentUuid(f.document);
  console.error(`midi-qol | ${name} (${documentUuid(f.document)}): rule "${f.entry.id}" ${lead} ${lines.join("; ")}`);
  ui.notifications?.error(game.i18n?.format("DND5E.FormulaMissingReferenceWarn", { property: `"${f.entry.id}"`, name, references: [...new Set(references)].join(", ") })
    ?? `${name} ${f.entry.id}: ${references.join(", ")}`, { console: false });
}

/**
 * A rule that reads what its data does not have is reported when it first comes up: a creature's data read bare, a
 * name that is none of a rule's (bareNames.ts), in its own texts and in its settings'. Each resolves to nothing.
 */
function reportNames(f: FoundEntry, bearer: Actor.Implementation | undefined, data: Record<string, unknown>): void {
  const key = `${documentUuid(f.document)}#${f.entry.id}`;
  if (reportedRules.has(key)) return;
  reportedRules.add(key);
  if (otherForms.has(f.entry)) return;
  let found: RuleProblem[];
  try {
    const spec = configSpec(entryItem(f));
    // A setting its item declares as a part or a checkbox holds no text; one it does not declare is read as it is
    const value = (setting: string) => spec.some(field => field.key === setting || fieldPath(field) === setting) && !textSettings(spec, setting).length ? [] : [namedValue(data, `@config.${setting}`)];
    found = ruleNameProblems(f.entry, creatureRollDataKeys(bearer), value, data);
  } catch { return; }
  if (!found.length) return;
  reportRule(f, "names", "reads what a rule's data does not have. In a rule every creature is named (self, source, target, origin, near); a bare or unknown name "
    + "is nothing (undefined in a condition, 0 in a formula). Write:", found.map(p => `${p.at}: ${p.reference} -> ${p.instead ?? "(no such name in a rule)"}`),
  found.map(p => `${p.at.startsWith("config.") ? `${p.at}: ` : ""}${p.reference} (${p.instead ?? "?"})`));
}

const judged = new Map<string, boolean>();
/** Whether any document type's schema holds a path, or reaches a field that holds anything (not a plain schema) */
function schemaHolds(models: Record<string, { schema?: foundry.data.fields.SchemaField.Any } | undefined>, path: readonly string[]): boolean {
  return Object.values(models).some(model => {
    let field: unknown = model?.schema;
    for (const name of path) {
      if (!(field instanceof foundry.data.fields.SchemaField)) return true;
      field = (field.fields as Record<string, unknown>)[name];
      if (!field) return false;
    }
    return true;
  });
}

/**
 * Whether a name a creature's or an item's view lacks is one no creature (item) has, so an author's slip: not a key of
 * any type's data, by the types' schemas (a field that holds anything may hold it) and the world's documents
 * (`details.level` on a monster, `attributes.ac.equippedArmor` with no armor are merely absent here)
 */
function noSuchName(kind: "Actor" | "Item", path: readonly string[], extras: readonly string[]): boolean {
  const key = `${kind}|${path.join(".")}`;
  let none = judged.get(key);
  if (none === undefined) {
    const documents: Iterable<{ system: object }> = (kind === "Actor" ? game.actors : game.items) ?? [];
    const models = CONFIG[kind].dataModels as Record<string, { schema?: foundry.data.fields.SchemaField.Any }>;
    // Under a name that is no type's stored field (classes, scale, flags: made as the data is prepared) anything may be
    const stored = Object.values(models).some(model => path[0] in (model?.schema?.fields ?? {}));
    none = (path.length === 1 ? !extras.includes(path[0]) : stored) && !schemaHolds(models, path) && ![...documents].some(doc => foundry.utils.hasProperty(doc.system, path.join(".")));
    judged.set(key, none);
  }
  return none;
}

const ITEM_VIEW_NAMES = ["flags", "name", "magicAvailable", "actionType"];

/**
 * A formula's references to what a creature's or an item's view does not have (`@self.attributes.hp.vlaue`,
 * `@item.uses.vlaue`, `@entry.item.uses.vlaue`): each still resolves to 0. Only under a view the data has at this event, and
 * only a name no creature (item) has; what is merely absent here is not one
 */
export function missingReferences(formula: string, data: Record<string, unknown>): string[] {
  const missing: string[] = [];
  for (const [head, ...path] of formulaRefs(formula)) {
    if (!path.length) continue;
    const item = head === "item" || (head === "entry" && path[0] === "item");
    if (!item && !CREATURE_NAMES.includes(head)) continue;
    const under = head === "entry" ? path.slice(1) : path;
    const view = head === "entry" ? (data.entry as { item?: unknown } | undefined)?.item : data[head];
    const at = missingAt(view, under);
    if (at < 0) continue;
    const upTo = under.slice(0, at + 1);
    if (noSuchName(item ? "Item" : "Actor", upTo, item ? ITEM_VIEW_NAMES : [...VIEW_NAMES, ...creatureRollDataKeys()]))
      missing.push(`@${[head, ...(head === "entry" ? ["item"] : []), ...upTo].join(".")}`);
  }
  return missing;
}

/** A rule's data tells of what goes wrong as it is read: a condition that throws (utils evalCondition), a formula's reference to nothing */
function reporterFor(f: FoundEntry): RuleReport {
  return (kind, reference, detail) => {
    // A name the rule's data lacks was told of already: what it throws is the same fault
    if (kind === "throws" && reportedRules.has(`${documentUuid(f.document)}#${f.entry.id}#names`)) return;
    if (kind === "throws") reportRule(f, kind, "has a condition that fails (it reads as false):", [`${reference}: ${detail ?? ""}`], [`${reference}: ${detail ?? ""}`]);
    else reportRule(f, kind, "has a formula that refers to what its data does not have (it is 0):", [reference], [reference]);
  };
}

/** The formulas of an action about to run (a setting's formula in place) and of a formula being filled: references to nothing are reported */
function checkFormulas(texts: readonly string[], data: Record<string, unknown>): void {
  const report = ruleReportOf(data);
  if (!report) return;
  const missing = [...new Set(texts.filter(text => text.includes("@")).flatMap(text => missingReferences(text, data)))];
  if (missing.length) report("missing", missing.join(", "));
}

/** Whoever holds an effect: its actor, or its item's */
function sustainerOf(effect: ActiveEffect.Implementation | undefined): Actor.Implementation | undefined {
  const holder = effect?.parent instanceof Item ? effect.parent.actor : effect?.parent;
  return holder instanceof Actor ? holder : undefined;
}

/**
 * The effect the entry's thing depends on (dnd5e's `flags.dnd5e.dependentOn`): the entry's own effect or item, the
 * event's area, else its creature's token (a summoned creature). Ending it ends what depends on it; whoever holds it
 * is the entry's `sustainer`
 */
export function dependedOn(f: FoundEntry, context: EventContext): ActiveEffect.Implementation | undefined {
  const region: unknown = context.event?.region;
  const area = typeof region === "string" && region ? fromUuidSync(region, { strict: false }) : undefined;
  const holder = f.actor ?? context.actor;
  for (const document of [f.document, entryItem(f), area, holder ? tokenFor(holder) : undefined]) {
    const uuid: unknown = document ? foundry.utils.getProperty(document, "flags.dnd5e.dependentOn") : undefined;
    const effect = typeof uuid === "string" && uuid ? fromUuidSync(uuid, { strict: false }) : undefined;
    if (effect instanceof ActiveEffect) return effect;
  }
  return undefined;
}

const appliedWarned = new Set<string>();
/**
 * `applied(ref)`: how many creatures have the effect of the rule's item named (its id or its name) from this casting
 * (Conjure Elemental: the spirit holds no one). Read from what the casting's own effect keeps (the caster's
 * concentration on it, else the effect that lasts its duration and ends its area), not from the scene's creatures;
 * 0, with a warning, for a casting that has no such effect.
 */
function appliedFor(f: FoundEntry, context: EventContext) {
  return (ref: string): number => {
    const item = entryItem(f);
    const casting = dependedOn(f, context) ?? getConcentrationEffect(f.actor ?? context.actor, item);
    if (!casting) {
      if (!appliedWarned.has(f.entry.id)) console.warn(`midi-qol | entry ${f.entry.id}: applied(${JSON.stringify(ref)}): ${item?.name ?? "its item"} has no concentration or duration effect to ask`);
      appliedWarned.add(f.entry.id);
      return 0;
    }
    const id = effectOf(item, ref, f.entry.settings)?.id ?? ref;
    // dnd5e's list of what ends with an effect
    const kept = (casting as { getDependents?: () => unknown[] }).getDependents?.() ?? [];
    return kept.filter(d => d instanceof ActiveEffect && (effectSource(d).effectId === id || d.name === ref)).length;
  };
}

/**
 * A rule's data: what its conditions and its actions' formulas read (`x` in a condition is `@x` in a formula). The
 * use's, the rule's and the event's by their bare names (bareNames.ts RULE_NAMES); every creature by its name only.
 */
export function conditionDataFor(f: FoundEntry, context: EventContext): Record<string, unknown> {
  const effect = f.document instanceof ActiveEffect ? f.document : undefined;
  const bearer = f.actor ?? context.actor;
  const { extra, entry } = entryConditionExtras(f, context, effect ? applyingActivity(effect) : undefined, effect ? effectSourceActor(effect) : undefined);
  const source = eventSource(context);
  const carried: unknown = effect ? foundry.utils.getProperty(effect, `flags.${MODULE_ID}.rolls`) : undefined;
  const data = createConditionData({
    rule: true,
    workflow: context.workflow, actor: bearer, activity: context.activity, item: context.item,
    ...(context.target ? { target: context.target } : {}),
    // The creature that has the entry, and whose use applied its effect
    ...(f.actor ? { self: f.actor } : {}), ...(effect ? { origin: effectSourceActor(effect), effect } : {}),
    ...(source ? { source } : {}),
    // A near rule's creature (the one beside its holder): `near`
    ...(f.near ? { near: f.near.token } : {}),
    sustainer: sustainerOf(dependedOn(f, context)),
    extraData: {
      // Named even when the event has none, so a condition can ask (`source?.isAlly`)
      ...(source ? {} : { source: undefined }), ...(context.target ? {} : { target: undefined }),
      ...extra,
      // An applied effect's rules read the numbers the rule that applied it had (the effect action), under a use's own
      ...(carried && typeof carried === "object" ? { rolls: { ...carried, ...((extra.rolls ?? {}) as Record<string, number>) } } : {}),
      takenSinceTurn: takenSinceTurn(bearer),
      applied: appliedFor(f, context),
      // The counter action's counts by name: the creature's for this turn or round, the event's area's, the rule's own on its effect
      counts: { ...tallyValues(storedTallies(bearer), Object.values(currentStamps(context))),
        ...((context.event?.area as { counts?: Record<string, number> } | undefined)?.counts ?? {}), ...(effect ? entryState(effect, f.entry.id) : {}) },
      event: context.event ?? {},
      // The use's targets (a condition about any of them: "a target is missing hit points")
      ...(context.workflow ? { targets: targetsData(context.workflow) } : {}),
      entry: { ...entry, id: f.entry.id, self: documentUuid(f.document), home: f.home, counts: effect ? entryState(effect, f.entry.id) : {} },
      // At an event about one target, an allocation reads as that target's share (createConditionData does it for the use's)
      choices: targetShare((effect?.getFlag(MODULE_ID, "choices") as Record<string, unknown> | undefined) ?? context.workflow?.choices ?? context.workflow?.workflowOptions?.choices
        ?? (context.event?.choices as Record<string, unknown> | undefined) ?? {}, context.target?.uuid)
    }
  });
  // The rule's own item as it is now (`item` is the use's, its copy for the use: a charge spent shows here first):
  // made when first read
  const held = entryItem(f);
  const own = held?.actor?.items.get(held.id ?? "") ?? held;
  let ownView: Record<string, unknown> | undefined;
  if (own && data.entry) Object.defineProperty(data.entry, "item", { enumerable: true, configurable: true,
    get: () => ownView ??= itemConditionView(own, f.home === "activity" ? f.document as Activity : undefined) });
  addEconomy(data, bearer);
  if (effect) addOriginFacts(data, effect, applyingActivity(effect), effectSourceActor(effect));
  Object.defineProperty(data, RULE_REPORT, { value: reporterFor(f), enumerable: true, writable: true, configurable: true });
  reportNames(f, bearer, data);
  return data;
}

/**
 * A formula with its references filled from a rule's data (`@self.prof`, `@rolls.<as>`, `@origin.dc`): for a formula
 * rolled where the rule's data is not (the use's damage roll, a roll's bonus, an effect's tick). A name the data
 * lacks is 0; `keep`: heads left as written (`bonus`: filled when the bonus is taken).
 */
export function ruleFormula(formula: string, data: Record<string, unknown>, keep: readonly string[] = []): string {
  checkFormulas([formula], data);
  return formula.replace(/@([a-z.0-9_-]+)/gi, (written, path: string) => keep.includes(path.split(".")[0]) ? written : Roll.replaceFormulaData(written, data, { missing: "0" }));
}

/**
 * The rule's data with one of the use's targets as `target` (an action run for each of them, at an event about none):
 * what the rule's actions made so far (`rolls.<as>`, their dice) goes with it
 */
export function targetDataFor(run: Pick<ActionRun, "found" | "context" | "conditionData">, target: TokenDocument.Implementation): Record<string, unknown> {
  const data = conditionDataFor(run.found, { ...run.context, target });
  for (const key of ["rolls", "dice"]) if (run.conditionData[key]) data[key] = run.conditionData[key];
  return data;
}

export async function holds(expression: string | undefined, conditionData: Record<string, unknown>): Promise<boolean> {
  if (!expression) return true;
  return !!await evalCondition(expression, conditionData, { errorReturn: false, async: true });
}

export interface EntryRunResult { entry: string, document: string, actions: string[] }

/**
 * What became of an entry when its event came up on this client: it ran (the actions that did), or why not; the
 * choices its use had made. Told as the hook `midi-qol.entryChecked` (the entry editor's "last runs" keeps them).
 */
export interface EntryCheck {
  at: number;
  event: string;
  entry: string;
  /** The document holding the entry; for an applied effect also its name and origin (the item's own copy differs) */
  document: string;
  name?: string;
  origin?: string;
  outcome: "ran" | "condition" | "limit" | "cost" | "declined";
  actions?: string[];
  /** The use's choices as the entry saw them: choices[<id>] */
  choices?: Record<string, unknown>;
}

function noteCheck(eventId: string, f: FoundEntry, outcome: EntryCheck["outcome"], actions?: string[], conditionData?: Record<string, unknown>) {
  const document = f.document as { uuid?: string | null, name?: string | null, origin?: string | null };
  const choices = conditionData?.choices as Record<string, unknown> | undefined;
  const check: EntryCheck = { at: Date.now(), event: eventId, entry: f.entry.id, document: document.uuid ?? "", outcome,
    ...(f.document instanceof ActiveEffect ? { name: document.name ?? "", origin: document.origin ?? "" } : {}), ...(actions ? { actions } : {}),
    ...(choices && Object.keys(choices).length ? { choices: { ...choices } } : {}) };
  Hooks.callAll("midi-qol.entryChecked", check);
}

/** Run a list of actions for an entry (a table row's, an action's branch): the keys that ran are added to `ran` */
export async function runActions(list: readonly EntryAction[], run: Omit<ActionRun, "action">, ran: string[]): Promise<void> {
  for (const action of list.filter(isEntryAction)) {
    // An entry at several events: an action with `on` runs at that one only
    if (typeof action.on === "string" && action.on !== run.eventId) continue;
    // At a use's event (no one target), an action to the use's `targets` with a condition is run for each target its
    // condition holds for, as that one `target`, its condition and values read with it (Ensnaring Strike: Large or larger)
    const targets = perTargetRun(action, run);
    if (targets) {
      for (const target of targets) {
        const context = { ...run.context, target };
        const conditionData = targetDataFor(run, target);
        if (await holds(action.if, conditionData)) await runAction({ ...action, to: "target" }, { ...run, context, conditionData }, ran);
      }
      continue;
    }
    if (!await holds(action.if, run.conditionData)) continue;
    await runAction(action, run, ran);
  }
}

function perTargetRun(action: EntryAction, run: Omit<ActionRun, "action">): TokenDocument.Implementation[] | undefined {
  if (run.context.target || !run.context.workflow || !action.if || action.to !== "targets") return undefined;
  return (run.context.workflow.targets as { documents?: TokenDocument.Implementation[] } | undefined)?.documents ?? [];
}

/** What a handler at the `rule.action` point is given: the action about to run, changeable for this run */
export interface ActionInterception {
  readonly type: string;
  /** A copy of the stored action: what it is changed to is what runs (its branches too) */
  action: EntryAction;
  readonly eventId: string;
  readonly entry: Entry;
  /** The document holding the rule */
  readonly document: FoundEntry["document"];
  readonly actor: Actor.Implementation | undefined;
  readonly context: EventContext;
  readonly cancelled: boolean;
  /** The action doesn't run (nor its branches) */
  cancel(): void;
}
/** The `rule.action.ran` fact: the action as it ran and its result */
export interface ActionRan extends Omit<ActionInterception, "cancelled" | "cancel"> {
  /** What its handler returned: true picked its success branch (`then`, `ifSaved`, `ifPassed`, `ifHit`), false the other */
  success: boolean | undefined;
  /** The use the rule ran in, when it ran in one: its card, and its workflow's id (as every fact's links) */
  messageUuid?: string;
  workflowId?: string;
}

/** What a handler may be narrowed to (`about`): the document holding the rule, and the creature it belongs to */
const RULE_ROLES = {
  holder: (about: Pick<ActionInterception, "document">) => about.document?.uuid,
  actor: (about: Pick<ActionInterception, "actor">) => about.actor?.uuid
};

const actionPoint = definePoint<ActionInterception>("rule.action",
  "A rule's action is about to run. A handler may change the action's values for this run (context.action) or cancel it.", { stopped: context => context.cancelled, roles: RULE_ROLES });
const actionRan = defineOwnFact<ActionRan>("rule.action.ran", "A rule's action ran: the action as it ran, the rule it belongs to and its result.", { roles: RULE_ROLES });

async function runAction(stored: EntryAction, run: Omit<ActionRun, "action">, ran: string[]): Promise<void> {
  let action = stored;
  const about = () => ({ type: String(action.type), eventId: run.eventId, entry: run.found.entry, document: run.found.document, actor: run.found.actor, context: run.context });
  if (actionPoint.intercepted) {
    let cancelled = false;
    const context: ActionInterception = { ...about(), action: foundry.utils.deepClone(stored), get cancelled() { return cancelled; }, cancel: () => { cancelled = true; } };
    await actionPoint.run(context);
    if (cancelled || !isEntryAction(context.action)) return;
    action = context.action;
  }
  const key = actionKey(action);
  const handler = key ? actions.get(key)?.value : undefined;
  if (!key || !handler) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: no action ${String(action.type)}`);
    return;
  }
  // A field that names a setting or a choice ("@config.<key>", "@choices.<id>") runs with its value
  const fields = actions.get(key)?.meta.model?.schema.fields as Record<string, { extra?: { numeric?: boolean } }> | undefined;
  action = withNamedValues(action, run.conditionData, field => fields?.[field] instanceof modelFields().FormulaField ? (fields[field].extra?.numeric ? "numeric" : "text") : undefined);
  checkFormulas(formulaTexts(action, conditionFieldOf).map(found => found.text), run.conditionData);
  let result: ActionResult;
  try {
    result = await handler({ ...run, action });
  } catch (err) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: action ${key} failed`, err);
    return;
  }
  if (result?.didNothing) return;
  ran.push(key);
  const success = result?.success;
  if (actionRan.heard) {
    const workflow = run.context.workflow;
    actionRan.raise({ ...about(), action, success, ...(workflow?.itemCardUuid ? { messageUuid: workflow.itemCardUuid } : {}), ...(workflow?.id ? { workflowId: workflow.id } : {}) });
  }
  const branch = branchFor(action, key, result);
  if (branch) await runActions(branch, run, ran);
}

/**
 * Run a event's entries for this context (MidiQOL.entries.run): what ran, in order
 * @param eventId the event's id
 * @param context who and what the event is about: its `actor`, and its use, target and event data if any; `offers` limits which offers run
 */
export async function runEvent(eventId: string, context: EventContext): Promise<EntryRunResult[]> {
  return (await judgeEvent(eventId, context)).run();
}

/** An event's rules judged, not yet acted on: `run` acts on those that passed, `discard` gives them up */
export interface JudgedEvent { run(): Promise<EntryRunResult[]>, discard(): void }

/**
 * The event's rules found and judged now (their offers, limits and conditions, on things as they stand); `run` acts
 * on those that passed, whenever it is called. One of `run` and `discard` must follow.
 */
export async function judgeEvent(eventId: string, context: EventContext): Promise<JudgedEvent> {
  trace("rules", eventId);
  type Candidate = { found: FoundEntry, conditionData: Record<string, unknown>, entry: Entry, ask: boolean, kept?: { value: unknown }, prepaid?: boolean };
  const candidates: Candidate[] = [];
  // Keep choices being asked: this use's own asks, released once taken or declined
  const asking: (() => void)[] = [];
  const discard = () => { for (const release of asking.splice(0)) release(); };
  try {
  for (const f of collectEntries(eventId, context)) {
    const offer = f.entry.offer ?? "always";
    // Chosen as the use started: its limit, cost and group were taken then
    const prepaid = offer === "casting" && !!context.workflow && !!castingChosen.get(context.workflow)?.has(castingKey(f));
    if (context.offers === "casting" && !prepaid) continue;
    // Another use of this item is asking for this choice (an area's saves for several creatures at once): its answer first
    const keepKey = f.entry.choose ? keepKeyOf(f, context) : undefined;
    const pending = keepKey ? pendingKeeps.get(keepKey) : undefined;
    if (pending && pending.use !== context.workflow) await pending.promise;
    // A choice kept from earlier (choose.keep): taken again by itself, already paid for
    const kept = f.entry.choose ? keptChoice(f, context) : undefined;
    if (keepKey && !kept && (offer === "ask" || offer === "reaction") && !pendingKeeps.has(keepKey)) {
      let release!: () => void;
      pendingKeeps.set(keepKey, { promise: new Promise<void>(resolve => { release = resolve; }), use: context.workflow });
      asking.push(() => { pendingKeeps.delete(keepKey); release(); });
    }
    // Not chosen at casting: only a choice kept from a use that was runs
    if (offer === "casting" && !prepaid && !kept) continue;
    if (kept && context.offers && context.offers !== "automatic") continue;
    const ask = (offer === "ask" || offer === "reaction") && !kept;
    if (context.offers === "automatic" && ask) continue;
    // A near holder's ask or reaction (Arrow-Catching Shield) is never in this creature's reaction prompt: asked of the holder
    const nearOffer = ask && !!f.actor && f.actor !== context.actor;
    if (context.offers === "asks" && offer !== "ask" && !nearOffer) continue;
    if (context.offers === "near" && !nearOffer) continue;
    if (offer === "toggle" && !toggleOn(f)) continue;
    // A reaction offer is asked as `ask` and costs the reaction: not offered once it is used
    if (offer === "reaction" && (!f.actor || hasUsedReaction(f.actor))) continue;
    const conditionData = conditionDataFor(f, context);
    const refused = await refusal(f, context, conditionData, !!kept || prepaid);
    if (refused) { noteCheck(eventId, f, refused, undefined, refused === "condition" ? conditionData : undefined); continue; }
    candidates.push({ found: f, conditionData, entry: f.entry, ask, ...(kept ? { kept } : {}), ...(prepaid ? { prepaid } : {}) });
  }
  } catch (err) { discard(); throw err; }
  return { discard, run: async () => {
  try {
  const results: EntryRunResult[] = [];
  // A group is one entry per use, across the use's events (Metamagic: one option per spell), unless it stacks
  const room = groupRoom(await groupLimits(candidates), context);
  const grouped = (c: Candidate) => !!c.entry.group && !c.entry.stacks && !c.prepaid;
  const open = candidates.filter(c => !grouped(c) || room(c.entry.group!) > 0);
  const paidFor = open.filter(c => c.prepaid);
  const automatic = selectGroups(open.filter(c => !c.ask && !c.prepaid), room);
  const taken = new Map<string, number>();
  for (const c of automatic) if (grouped(c)) taken.set(c.entry.group!, (taken.get(c.entry.group!) ?? 0) + 1);
  const left = (group: string) => room(group) - (taken.get(group) ?? 0);
  const asked = await chooseAsked(eventId, open.filter(c => c.ask && (!grouped(c) || left(c.entry.group!) > 0)), context);
  const chosen = [...paidFor, ...automatic, ...selectGroups(asked, left)];
  for (const candidate of open) if (candidate.ask && !chosen.includes(candidate)) noteCheck(eventId, candidate.found, "declined");
  // The entries' own choices, in one form when several are taken here
  if (context.workflow) {
    const choosing: ChoiceDeclaration[] = [];
    for (const { found: f, conditionData, kept } of chosen)
      if (f.entry.choose && !kept && await holds(f.entry.choose.if as string | undefined, conditionData)) choosing.push(entryChoiceDeclaration(f, conditionData));
    await askEntryChoicesTogether(choosing, context.workflow, choiceSubjects(context));
  }
  for (const { found: f, conditionData, kept, prepaid } of chosen) {
    const result = await takeEntry(eventId, f, context, conditionData, kept, prepaid);
    noteCheck(eventId, f, "ran", result.actions, conditionData);
    results.push(result);
  }
  return results;
  } finally { discard(); }
  } };
}


/** An entry's own choice as a declaration; the rule's condition data in scope for its filter and selected */
const entryChoiceDeclaration = (f: FoundEntry, scope?: Record<string, unknown>) =>
  ({ label: f.entry.label ?? f.entry.id, kind: "option", ...f.entry.choose, id: f.entry.id, scope }) as ChoiceDeclaration;

/**
 * Run an entry that was chosen (or runs by itself): its actions, then what taking it spends: its limit, its cost, the
 * reaction for a reaction offer, its group for the use. A reaction prompt's offer (lib/entries/responseEvents.ts) is
 * taken this way.
 */
export async function takeEntry(eventId: string, f: FoundEntry, context: EventContext, conditionData: Record<string, unknown>, kept?: { value: unknown }, prepaid?: boolean): Promise<EntryRunResult> {
  const ran: string[] = [];
  const free = !!kept || !!prepaid;
  // A kept choice (choose.keep) was paid for when it was made; one chosen at casting, then
  // Its activity's consumption scaling (charges): the value its offer's row chose, read by its actions as `scaling`
  const scales = await offeredScaling(f, conditionData);
  const scaling = scales ? Math.max(0, (Number((conditionData.offer as { scaling?: unknown } | undefined)?.scaling ?? scales.selected) || 1) - 1) : undefined;
  if (scaling !== undefined) conditionData.scaling = scalingOf(scaling);
  if (!free && !await payEntryConsumption(f, scaling)) return { entry: f.entry.id, document: documentUuid(f.document), actions: ran };
  const pools = free ? [] : await payEntryPools(f);
  if (pools === false) return { entry: f.entry.id, document: documentUuid(f.document), actions: ran };
  // Its own choice, asked as it is taken (or kept from earlier) and kept on the use as choices[<entry id>]; closed, it is not taken
  if (f.entry.choose && context.workflow && await holds(f.entry.choose.if as string | undefined, conditionData)) {
    const value = kept ? kept.value as ChoiceValue : await askEntryChoice(entryChoiceDeclaration(f, conditionData), context.workflow, choiceSubjects(context), f.entry.label);
    // Closed, or nothing ticked: the entry is not taken
    if (value === undefined || emptyMulti(entryChoiceDeclaration(f), value)) {
      await refundEntryPools(pools);
      return { entry: f.entry.id, document: documentUuid(f.document), actions: ran };
    }
    if (!kept) await keepChoice(f, context, value);
    context.workflow.setChoice(f.entry.id, value);
    const choices = (conditionData.choices ?? {}) as Record<string, unknown>;
    conditionData.choices = { ...choices, [f.entry.id]: value };
  }
  await runActions(f.entry.do, { eventId: eventId, found: f, context, conditionData }, ran);
  if (ran.length) {
    if (!free) {
      await spendEntryLimit(f, context);
      await spendEntryCost(f);
      if (f.entry.offer === "reaction" && f.actor) await setReactionUsed(f.actor);
    }
    if (f.entry.group && !f.entry.stacks && context.workflow && !prepaid) countGroup(context.workflow, f.entry.group);
  } else await refundEntryPools(pools);
  return { entry: f.entry.id, document: documentUuid(f.document), actions: ran };
}

/**
 * The ask and reaction offers a event has for its creature, not yet run (a reaction prompt's): their conditions,
 * limits, costs and groups checked; reaction offers only while `reactionLeft`.
 */
export async function offerableEntries(eventId: string, context: EventContext, reactionLeft: boolean): Promise<{ found: FoundEntry, conditionData: Record<string, unknown> }[]> {
  const list: { found: FoundEntry, conditionData: Record<string, unknown> }[] = [];
  for (const f of collectEntries(eventId, context)) {
    const offer = f.entry.offer ?? "always";
    if (offer !== "ask" && offer !== "reaction") continue;
    if (offer === "reaction" && !reactionLeft) continue;
    // Someone else's (near) entry is asked of its holder, not in this creature's prompt
    if (f.actor && f.actor !== context.actor) continue;
    const conditionData = conditionDataFor(f, context);
    if (f.entry.group && !f.entry.stacks && groupRoom(await groupLimits([{ entry: f.entry, conditionData }]), context)(f.entry.group) <= 0) continue;
    if (await refusal(f, context, conditionData)) continue;
    list.push({ found: f, conditionData });
  }
  return list;
}

/*
 * offer "casting" (lib/entries/castingOffers.ts): entries chosen as a use starts, in dnd5e's usage dialog, and run at
 * their own events as taken. Choosing pays: the limit, the cost, the group's room.
 */

export interface CastingOffer { key: string, found: FoundEntry, conditionData: Record<string, unknown>, groupLimit: number, allowed: boolean }

/** The casting offers this use has: the actor's entries with offer "casting" whose condition holds as the use starts */
export async function castingOffers(context: EventContext): Promise<CastingOffer[]> {
  const { actor } = context;
  // An effect's repeat (Slow's turn-end save) is no casting: nothing is chosen as it starts. An area's or a chain's use
  // is part of its cast (Careful Spell at Spirit Guardians' first save), asked once there
  if (context.workflow && useCause(context.workflow) === "overTime") return [];
  // Nor is an action a spell gives once cast (Sense Magic): no Metamagic for it
  if (context.workflow && isSpellFollowUp(context.workflow)) return [];
  const own = context.activity?.item ?? context.item;
  const all: FoundEntry[] = [];
  if (own) all.push(...itemEntries(own, actor));
  const searched = searchActorEntries(actor);
  all.push(...searched.items.filter(f => !own || itemOfFound(f) !== own), ...searched.effects);
  const events = new Set(all.filter(f => f.entry.offer === "casting").flatMap(f => [f.entry.on].flat()));
  const seen = new Set<string>();
  const list: (Omit<CastingOffer, "groupLimit"> )[] = [];
  for (const eventId of events) {
    for (const f of collectEntries(eventId, context)) {
      if (f.entry.offer !== "casting" || seen.has(castingKey(f)) || (f.actor && f.actor !== actor)) continue;
      seen.add(castingKey(f));
      const conditionData = conditionDataFor(f, context);
      // Offered though it can't be paid for (shown, not allowed); a choice kept from earlier this turn runs by itself
      const refused = await refusal(f, context, conditionData);
      if ((refused && refused !== "cost") || (f.entry.choose && keptChoice(f, context))) continue;
      list.push({ key: castingKey(f), found: f, conditionData, allowed: !refused });
    }
  }
  const limits = await groupLimits(list.map(o => ({ entry: o.found.entry, conditionData: o.conditionData })));
  return list.map(o => ({ ...o, groupLimit: o.found.entry.group ? limits.get(o.found.entry.group) ?? 1 : Infinity }));
}

/**
 * The casting offers a use chose: paid (pools given back by the returned refund, a consuming activity's not), their
 * limits spent, their groups counted; from then on they run at their events. Undefined when one can't be paid.
 */
export async function acceptCasting(offers: readonly CastingOffer[], context: EventContext): Promise<{ refund(): Promise<void> } | undefined> {
  const workflow = context.workflow;
  if (!workflow) return undefined;
  const receipts: PoolReceipt[] = [];
  const refund = async () => { for (const receipt of receipts.splice(0)) await refundEntryPools(receipt); };
  const chosen = castingChosen.get(workflow) ?? new Set<string>();
  for (const { found: f, key } of offers) {
    const pools = costAllows(f) && await payEntryConsumption(f) ? await payEntryPools(f) : false;
    if (pools === false) {
      await refund();
      for (const o of offers) chosen.delete(o.key);
      return undefined;
    }
    receipts.push(pools);
    await spendEntryLimit(f, context);
    await spendEntryCost(f);
    if (f.entry.group && !f.entry.stacks) countGroup(workflow, f.entry.group);
    chosen.add(key);
  }
  castingChosen.set(workflow, chosen);
  return { refund };
}

/** What an offer at a use's event is about, in words for its prompt: the roll just made (its total and dice) */
function offerDetail(eventId: string, context: EventContext): string | undefined {
  const workflow = context.workflow;
  const say = (key: string, data: Record<string, string>) => game.i18n?.format(`midi-qol.Entries.Offer.${key}`, data) ?? "";
  // An event about another creature (a movement event's): which one, its source or else its target
  const creature = [eventSource(context), context.target].find(c => !!c && (c instanceof Actor ? c : c.actor) !== context.actor);
  if (!workflow) return creature?.name ? say("Creature", { name: creature.name }) : undefined;
  const dice = (roll: Roll) => roll.dice.map(die => `${die.number}d${die.faces}: ${die.results.filter(r => r.active).map(r => r.result).join(", ")}`).join("; ");
  if (eventId === "use.damageRolled" || eventId === "use.damageRoll") {
    const rolls = (workflow.damageRolls ?? []) as Roll[];
    if (!rolls.length) return undefined;
    return say("Damage", { item: workflow.item?.name ?? "", total: String(rolls.reduce((sum, roll) => sum + (roll.total ?? 0), 0)), dice: rolls.map(dice).filter(Boolean).join("; ") });
  }
  if (["use.missed", "use.hit", "use.attack"].includes(eventId) && workflow.attackRoll) {
    const roll = workflow.attackRoll as Roll;
    return say(eventId === "use.missed" ? "Missed" : "Attack", { item: workflow.item?.name ?? "", total: String(roll.total ?? ""), dice: dice(roll) });
  }
  // An event at one target: which, and the attack against it
  if (context.target?.name) {
    const roll = workflow.attackRoll as Roll | undefined;
    const hit = roll ? workflow.hitTargets.has(context.target) : undefined;
    return roll ? say(hit ? "TargetHit" : "TargetMissed", { name: context.target.name, item: workflow.item?.name ?? "", total: String(roll.total ?? "") })
      : say("Creature", { name: context.target.name });
  }
  return undefined;
}

/** The ask offers taken: each actor's owner asked once for the event; an option's controls' values (promptControls) as `offer` */
async function chooseAsked<T extends { found: FoundEntry, conditionData?: Record<string, unknown> }>(eventId: string, list: T[], context?: EventContext): Promise<T[]> {
  if (!list.length) return [];
  const byActor = new Map<Actor.Implementation, { candidate: T, key: string }[]>();
  list.forEach((candidate, index) => {
    const actor = candidate.found.actor;
    if (!actor) return;
    const entries = byActor.get(actor) ?? [];
    if (!entries.length) byActor.set(actor, entries);
    entries.push({ candidate, key: `o${index}` });
  });
  const taken: T[] = [];
  for (const [actor, entries] of byActor) {
    // What is offered, not the event: one entry's item (its row names the rule), else the event's
    const title = `${actor.name}: ${entries.length === 1 ? entryItem(entries[0].candidate.found)?.name ?? offerName(entries[0].candidate.found) : events.get(eventId)?.value.label ?? eventId}`;
    const options = await Promise.all(entries.map(async ({ candidate, key }) => {
      const controls = context && candidate.conditionData
        ? await entryControlsFor({ eventId, entry: candidate.found.entry, found: candidate.found, context, conditionData: candidate.conditionData }) : [];
      return { ...offerOption(candidate.found, key), ...(controls.length ? { controls } : {}) };
    }));
    const answer = await askOfferChoices(actor, title, options, context ? offerDetail(eventId, context) : undefined, context?.workflow?.actor === actor);
    const keys = new Set(answer.keys);
    for (const e of entries) if (keys.has(e.key) && answer.values[e.key] && e.candidate.conditionData) e.candidate.conditionData.offer = answer.values[e.key];
    taken.push(...entries.filter(e => keys.has(e.key)).map(e => e.candidate));
  }
  return taken;
}
/* midi's built-in actions */

/** The fields of an `ask` action that make up its choice (as an entry's `choose` has them) */
const ASK_FIELDS = ["kind", "label", "source", "table", "options", "multi", "radio", "filter", "selected", "ask", "default", "min", "max", "from", "total", "each", "upTo", "random"] as const;

/**
 * `{ type: "ask", id, kind?, label?, options?, ... }`: the player picks when the action runs (an entry's own `choose`
 * is asked as the entry is taken: this one after what came before it, a failed save's "then you may"). Its choice's
 * fields are `choose`'s, beside its `type`. Kept on the use as choices[<id>] for the actions after it; closed: nothing
 * picked, the action fails (its `else` runs).
 */
async function askAction(run: ActionRun) {
  const action = run.action as Record<string, unknown>;
  const id = action.id;
  const workflow = run.context.workflow;
  if (typeof id !== "string" || !id || !workflow) return { success: false };
  const spec = Object.fromEntries(ASK_FIELDS.filter(k => action[k] !== undefined).map(k => [k, action[k]]));
  const label = (spec.label as string | undefined) || run.found.entry.label || id;
  // Its filter reads the rule's data, as a rule's own choose does
  const value = await askEntryChoice({ kind: "option", ...spec, label, id, scope: run.conditionData } as ChoiceDeclaration, workflow, choiceSubjects(run.context), label);
  if (value === undefined) return { success: false };
  workflow.setChoice(id, value);
  run.conditionData.choices = { ...((run.conditionData.choices ?? {}) as Record<string, unknown>), [id]: value };
  return { success: true };
}

export function registerMidiEntryActions() {
  registerAction("ask", askAction);
  registerEvent("turnStart", { label: "The bearer's turn starts" });
  registerEvent("turnEnd", { label: "The bearer's turn ends" });
  registerEvent("roundStart", { label: "A round starts (for each creature in the combat)" });
  registerEvent("combatStart", { label: "The combat starts (for each creature in it)" });
  registerEvent("combatEnd", { label: "The combat ends (for each creature in it)" });
  registerEvent("originTurnStart", { label: "The turn of the creature whose use applied the effect starts", collect: collectForOrigin });
  registerEvent("originTurnEnd", { label: "The turn of the creature whose use applied the effect ends", collect: collectForOrigin });
  /**
   * `{ type: "end" }`: the effect holding the rule ends, as an expiry (DAE's Expiry Mode applies); at an area's event, a
   * rule of the activity that placed it ends that area (Glyph of Warding, spent); else nothing
   */
  registerAction("end", async ({ found: f, context, eventId }) => {
    if (!(f.document instanceof ActiveEffect)) {
      const region = typeof context.event?.region === "string" ? fromUuidSync(context.event.region, { strict: false }) : undefined;
      if (region instanceof RegionDocument && isAreaEvent(eventId)) await region.delete();
      return;
    }
    const actor = f.document.parent instanceof Actor ? f.document.parent : f.actor;
    if (actor) await expireEffects(actor, [f.document], { "expiry-reason": `midi-qol:entry:${f.entry.id}` });
  });
}

export const entriesApi = {
  registerEvent, registerAction,
  /** The keys holding an action's branches: a type's own (save: ifSaved, ifFailed), or every one with no type (branches.ts) */
  branchKeys,
  /** Fields added to an action another owner registered, with their part of its sentence (actionExtensions.ts) */
  extendAction,
  /** A module's documents that hold entries (an object's record): read and saved there by the entry editor */
  registerHome: registerEntryHome,
  /** Keep some documents' rules to the GM (a carried container's): homes.ts */
  restrictEditing: restrictEntryEditing,
  /** Adds events to the triggers the editor offers for a type: actor, actor.<type>, object, object.<type> */
  registerTriggers,
  /** The triggers offered for a type */
  triggersFor,
  /**
   * A registered home's document's rules in words, one line each (an object's config)
   * @param document the document whose rules are put in words
   */
  inWords: (document: foundry.abstract.Document.Any) => documentRulesInWords(document),
  /** A module's terms in one call: its events' and actions' words, its recipes, and its facts, triggers and verbs */
  registerVocabulary, vocabularies: loadedVocabularies,
  /** A pane in the entry editor: a template at the end of the item view, its fields saved by the editor's Save */
  registerEditorSection, unregisterEditorSection, editorSections,
  /** What of a creature's (items, activities, effects, by uuid) answers which event */
  listening: actorListening,
  /** The registry: per event, the uuids of the items and effects that may answer it, anywhere in the world */
  responders: eventResponders,
  /** The registry checked against a search of the creature: what differs (tests) */
  audit: auditResponders,
  /** The documents of entry homes (a module's objects) that answer an event, optionally one scene's */
  objectsAnswering,
  collect: collectEntries, run: runEvent, state: entryState, toggles: listToggles, setToggle, editToggles,
  events: () => events.entries().map(entry => entry.id),
  /**
   * Every entry an item has, an overlay's included (`source`)
   * @param item the item whose rules are listed
   */
  of: (item: Item.Implementation) => itemEntryViews(item),
  /**
   * The events an item's entries are on
   * @param item the item whose rules are read
   */
  eventsOf: (item: Item.Implementation) => [...new Set(itemEntryViews(item).flatMap(view => view.on))],
  actions: () => actions.entries().map(entry => entry.id),
  /** midi's field classes for an action's model (registerAction's `model`): formulas, lists, combos, conditions... */
  fields: () => modelFields()
};
