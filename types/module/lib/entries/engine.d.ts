import { extendAction } from "./actionExtensions.js";
import type { Workflow } from "../../Workflow.js";
import type { DamageChange, DamageStage } from "../../services/damageModifiers/rules.js";
import type { RollModifier } from "../../services/rollModifiers/service.js";
import type { Activity } from "../../../globals.js";
import type { Entry, EntryAction, EntryHome, EntryWho, FoundEntry } from "./types.js";
import { branchKeys, type Rolled } from "./branches.js";
import { loadedVocabularies, registerVocabulary } from "./vocabulary.js";
import { editorSections, registerEditorSection, unregisterEditorSection } from "./editorSections.js";
import { registerEntryHome, restrictEntryEditing } from "./homes.js";
import { registerTriggers, triggersFor } from "./triggerTypes.js";
import { type EventFields } from "./eventFields.js";
import { editToggles, listToggles, setToggle } from "./offers.js";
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
    turnOf?: {
        round: number;
        turn: number;
    };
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
    damageChanges?: {
        stage: DamageStage;
        change: DamageChange;
    }[];
    /** roll.preRoll: the modifiers the rule's actions add to the roll being made */
    rollModifiers?: RollModifier[];
    /** The creatures whose damaging / healing rules are running: damage they deal doesn't raise those creatures' again (no loop) */
    damageChain?: readonly string[];
}
/** A value that may name what an entry's choice picked ("@choices.<id>"): the pick, else the value as it is */
export declare function chosenOr(run: ActionRun, value: unknown): unknown;
/** The rule's holder ("self"): the creature the rule was found on, else the event's actor */
export declare const holderOf: (run: Pick<ActionRun, "found" | "context">) => Actor<"character" | "encounter" | "faction" | "group" | "npc" | "vehicle" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>;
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
export type ActionResult = {
    success?: boolean;
    rolled?: Rolled;
    hit?: boolean;
    didNothing?: boolean;
} | void;
export type ActionHandler = (run: ActionRun) => ActionResult | Promise<ActionResult>;
/** A number an action made, kept as `rolls.<name>` for the entry's later actions; its rolls' dice for `dice.faces(name)` */
export declare function keepRoll(run: Pick<ActionRun, "conditionData">, name: string, total: number, rolls?: Roll.Any[]): void;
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
export interface EventRecord {
    id: string;
    label: string;
    sentence?: string;
    step?: string;
    group?: string;
    about: "use" | "creature";
    only?: EntryHome;
    offered?: false;
    reaction?: true;
}
export interface EventDefinition {
    label?: string;
    wording?: EventWording;
    /** What it gives its rules (source, target, event fields), for the reference and the editor */
    fields?: EventFields;
    /** Collects the entries for the event; the default collects by `who` (this, owner, bearer) */
    collect?: (context: EventContext, eventId: string) => FoundEntry[];
}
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
    choice(choice: Record<string, unknown>): {
        what: string;
        from: string;
    };
    or(items: string[]): string;
    and(items: string[]): string;
    /** The entry runs at a use's events: what it does goes to the use's targets by default */
    atUse: boolean;
}
/** An action in words; undefined leaves it to the action's label */
export type ActionSentence = (action: Record<string, unknown>, words: ActionWords, context: {
    home: EntryHome;
    activities?: {
        id: string;
        name?: string;
    }[];
}) => string | undefined;
/** An action's data model: its own fields, which the entries form draws (lib/entries/actionModels.ts for midi's) */
export type ActionModel = typeof foundry.abstract.DataModel<foundry.data.fields.DataSchema, null>;
export declare function registerEvent(id: string, definition?: EventDefinition): () => void;
/** What an event gives its rules: its registration's, else midi's own table (eventFields.ts) */
export declare function eventFields(id: string): EventFields | undefined;
/** The words of events registered elsewhere (midi's own: eventVocabulary.ts), in the order the picker lists them */
export declare function describeEvents(wordings: Readonly<Record<string, EventWording>>): void;
/** An event's words, registered or not */
export declare function eventRecord(id: string): EventRecord;
/**
 * An action: its handler, and optionally its data model (`model`, the entries form's fields; `initial`, a new action's
 * values), its words (a `sentence` function, or sentence templates in its lang file: `templates` their keys, `variants`
 * which of them says it; sentenceTemplates.ts) and its label. Its stored form is `{ type: key, ...its fields }`.
 * @param key the action's type, as stored in a rule's actions
 * @param handler runs the action; its result's `success` picks the action's branch (`then` or `else`; with `rolled`, the roll's own pair). Registered over an action
 *   that exists, it takes its place and is given that one as `run.base` (what it returns puts the first back)
 * @param options `priority`: its order among the registered actions (higher first); `label`; `sentence`; `model`; `initial`; `variants`; `templates`; `reaction`: it takes the creature's reaction
 */
export declare function registerAction(key: string, handler: ActionHandler, options?: {
    priority?: number;
    label?: string;
    sentence?: ActionSentence;
    model?: ActionModel;
    initial?: Record<string, unknown>;
    variants?: string;
    templates?: string;
    reaction?: boolean;
}): () => void;
/** The sentences of actions registered elsewhere (midi's own: actionSentences.ts) */
export declare function describeActions(sentences: Readonly<Record<string, ActionSentence>>): void;
export declare function actionSentence(key: string): ActionSentence | undefined;
/** A model for an action already registered (midi's own: actionModels.ts) */
export declare function setActionModel(key: string, model: ActionModel, initial?: Record<string, unknown>, variants?: string): void;
/** An action's model and a new action's values (its type set) */
export declare function actionModel(key: string): {
    model?: ActionModel;
    initial: Record<string, unknown>;
    variants?: string;
    templates?: string;
};
/** An action's name: its lang key `midi-qol.Entries.Action.<key>`, else the label it was registered with, else its key */
export declare function actionLabel(key: string): string;
/** The registered action an action object names (its highest-priority key) */
export declare function actionKeyOf(action: EntryAction): string | undefined;
/** A rule that is part of how its creature reacts: on a reaction's event, or doing something that takes the reaction (in its branches too) */
export declare function isReactionRule(entry: {
    on?: unknown;
    do?: unknown;
}): boolean;
/** The registered events (id and label) and action keys, for the entry editor */
export declare function registeredEvents(): EventRecord[];
export declare function registeredActionKeys(): string[];
/** What is wrong with an action list (not a list, an action naming no registered action), for the editor */
export declare function actionProblems(list: unknown): string[];
export declare function entriesOf(source: unknown): Entry[];
export declare const activeEnchantment: (effect: ActiveEffect.Implementation) => boolean;
/** The creature's own entries (on the actor): about the creature, whatever it uses */
export declare function actorOwnEntries(actor: Actor.Implementation): FoundEntry[];
/**
 * Every entry an item has, wherever it comes from: its own, its activities', its active enchantments', its effects'
 * (what they do once applied), and a registered rule's or overlay's for any of them (`source`). What
 * MidiQOL.entries.of(item) reports, and what anything asking "does this item have entries for X" reads: the item's
 * flags alone miss an overlay's, which are never written to the item.
 */
export declare function allItemEntries(item: Item.Implementation): FoundEntry[];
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
export declare function itemEntryViews(item: Item.Implementation): ItemEntryView[];
export declare function registerActivityEntryReader(id: string, reader: (activity: Activity) => Entry[]): () => void;
export declare const readFromOtherForm: (entry: Entry) => boolean;
export declare function registerEffectEntryReader(id: string, reader: (effect: ActiveEffect.Implementation, actor: Actor.Implementation) => Entry[]): () => void;
/**
 * An effect's own entries for an event, run for its bearer: `ended` (the effect was deleted or disabled), from
 * the effect as it was. Conditions, limits and costs as any event; never asked.
 */
export declare function runEffectEvent(eventId: string, effect: ActiveEffect.Implementation, actor: Actor.Implementation, event?: Record<string, unknown>): Promise<EntryRunResult[]>;
/** The creature was prepared (patching.ts), or something of its changed */
export declare function entryHolderPrepared(actor: Actor.Implementation | null | undefined): void;
/** Told each event a rule names, once, as the registry first learns of it (those already known at once) */
export declare function watchEventsNamed(watcher: (eventId: string) => void): () => void;
/** A document that may be a home's (a wall, tile, region, item...) was prepared */
export declare function entryObjectPrepared(document: unknown): void;
/** The kinds of scene document whose preparation is watched for objects */
export declare const OBJECT_DOCUMENT_NAMES: readonly string[];
/** A home was registered. After the world's documents were prepared (later than init): those already loaded are added in one pass */
export declare function entryHomesChanged(): void;
/**
 * The documents of entry homes that answer the event, read from them; `under`: a scene's (or any parent's) only (MidiQOL.entries.objectsAnswering)
 * @param eventId the event's id
 * @param under a scene or other parent: only the documents whose uuid is under its uuid
 */
export declare function objectsAnswering(eventId: string, under?: {
    uuid?: string | null;
}): foundry.abstract.Document.Any[];
export declare function registerResponderKeys(id: string, reader: (item: Item.Implementation) => readonly string[]): void;
/** The uuids on the registry under a key (the live set: delete a uuid found not to answer) */
export declare function keyResponders(key: string): Set<string> | undefined;
/** A link as MidiQOL.entries.listening reports it: the document that answers, by uuid */
export interface EntryLink {
    id: string;
    home: EntryHome;
    uuid: string;
    who: EntryWho;
    source: string;
}
/**
 * What of the creature's answers which event: its items in use and applied effects (MidiQOL.entries.listening)
 * @param actor the creature
 * @param eventId only this event; every event when not given
 */
export declare function actorListening(actor: Actor.Implementation, eventId?: string): Record<string, EntryLink[]>;
/**
 * The registry itself: per event, the uuids of the items and effects that may answer it, anywhere in the world (MidiQOL.entries.responders)
 * @param eventId only this event; every event when not given
 */
export declare function eventResponders(eventId?: string): Record<string, string[]>;
/**
 * The registry against a search of the creature (tests): each event either would find, with what differs. Empty when
 * the registry answers as a search does.
 * @param actor the creature searched
 */
export declare function auditResponders(actor: Actor.Implementation): string[];
/** An actor's applied effects' entries for an event, whatever their who */
export declare function actorEffectEntries(actor: Actor.Implementation, eventId: string): FoundEntry[];
/**
 * An item's entry with no `who` is about the uses of that item at a use event (`use.*`), and about its owner at any
 * other (attacked, damaging, a roll, a turn): Lucky's disadvantage, a reaction item's offer
 */
export declare function itemEntryIsOwners(f: FoundEntry, eventId: string): boolean;
/**
 * Who does what the event is about: the raiser's `source`, else the use's user (its token when it has one); none
 * without a use, so `source` is never the rule's own creature by default
 */
export declare function eventSource(context: EventContext): TokenDocument.Implementation | Actor.Implementation | undefined;
/**
 * The entries a event would run for this context, before conditions and limits (MidiQOL.entries.collect)
 * @param eventId the event's id
 * @param context who and what the event is about: its `actor`, and its use, target and filters (`only`, `mine`, `quiet`) if any
 */
export declare function collectEntries(eventId: string, context: EventContext): FoundEntry[];
/** An item's entries offered as a use starts (its own, its activities', or its rule's) */
export declare function itemCastingEntries(item: Item.Implementation, actor: Actor.Implementation | undefined): FoundEntry[];
/** The actor's entries offered as toggles (its items in use and applied effects), for the sheet's Toggles control */
export declare function actorToggleEntries(actor: Actor.Implementation): FoundEntry[];
/** An entry runs if its `who` filter (a near entry's) and its `if` hold */
export declare function entryHolds(f: FoundEntry, conditionData: Record<string, unknown>): Promise<boolean>;
/** Rules that come from code changed (a rule, an overlay or a reader registered or removed): loaded creatures are registered again */
export declare function invalidateEntryHomes(): void;
/** An item or effect changed: its creature is registered again (its preparation says so too; a change that reaches none is caught here) */
export declare function watchEntryHomes(): void;
/**
 * An effect's state for an entry: its counts (saves, fails, stages) and uses
 * @param effect the effect holding the rule
 * @param entryId the rule's id
 */
export declare function entryState(effect: ActiveEffect.Implementation, entryId: string): Record<string, number>;
export declare function setEntryState(effect: ActiveEffect.Implementation, entryId: string, state: Record<string, number>): Promise<void>;
export declare function limitAllows(f: FoundEntry, context: EventContext): boolean;
export declare function spendEntryLimit(f: FoundEntry, context: EventContext): Promise<void>;
/** The entry's choice as its cast made it: given by the use that launched this one, or by the area this use is of */
export declare function keptChoice(f: FoundEntry, context: EventContext): {
    value: unknown;
} | undefined;
/**
 * A creature's count for this turn (or round) changed (the `counter` action kept on a creature)
 * @returns its new value
 */
export declare function changeCreatureCount(actor: Actor.Implementation, context: EventContext, key: string, per: unknown, change: (had: number) => number): Promise<number>;
/**
 * What a document's rules read that a rule's data does not have (MidiQOL.entries.problems; the same a rule reports when
 * it first runs): by the keys of every creature type's roll data in the world
 * @param settings the document's settings (its configSpec, or the item): their defaults and byCreature values are read
 */
export declare function nameProblems(entries: unknown, settings?: unknown): string[];
/**
 * A formula's references to what a creature's or an item's view does not have (`@self.attributes.hp.vlaue`,
 * `@item.uses.vlaue`, `@entry.item.uses.vlaue`): each still resolves to 0. Only under a view the data has at this event, and
 * only a name no creature (item) has; what is merely absent here is not one
 */
export declare function missingReferences(formula: string, data: Record<string, unknown>): string[];
/**
 * The effect the entry's thing depends on (dnd5e's `flags.dnd5e.dependentOn`): the entry's own effect or item, the
 * event's area, else its creature's token (a summoned creature). Ending it ends what depends on it; whoever holds it
 * is the entry's `sustainer`
 */
export declare function dependedOn(f: FoundEntry, context: EventContext): ActiveEffect.Implementation | undefined;
/**
 * A rule's data: what its conditions and its actions' formulas read (`x` in a condition is `@x` in a formula). The
 * use's, the rule's and the event's by their bare names (bareNames.ts RULE_NAMES); every creature by its name only.
 */
export declare function conditionDataFor(f: FoundEntry, context: EventContext): Record<string, unknown>;
/**
 * A formula with its references filled from a rule's data (`@self.prof`, `@rolls.<as>`, `@origin.dc`): for a formula
 * rolled where the rule's data is not (the use's damage roll, a roll's bonus, an effect's tick). A name the data
 * lacks is 0; `keep`: heads left as written (`bonus`: filled when the bonus is taken).
 */
export declare function ruleFormula(formula: string, data: Record<string, unknown>, keep?: readonly string[]): string;
/**
 * The rule's data with one of the use's targets as `target` (an action run for each of them, at an event about none):
 * what the rule's actions made so far (`rolls.<as>`, their dice) goes with it
 */
export declare function targetDataFor(run: Pick<ActionRun, "found" | "context" | "conditionData">, target: TokenDocument.Implementation): Record<string, unknown>;
export declare function holds(expression: string | undefined, conditionData: Record<string, unknown>): Promise<boolean>;
export interface EntryRunResult {
    entry: string;
    document: string;
    actions: string[];
}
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
/** Run a list of actions for an entry (a table row's, an action's branch): the keys that ran are added to `ran` */
export declare function runActions(list: readonly EntryAction[], run: Omit<ActionRun, "action">, ran: string[]): Promise<void>;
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
/**
 * Run a event's entries for this context (MidiQOL.entries.run): what ran, in order
 * @param eventId the event's id
 * @param context who and what the event is about: its `actor`, and its use, target and event data if any; `offers` limits which offers run
 */
export declare function runEvent(eventId: string, context: EventContext): Promise<EntryRunResult[]>;
/** An event's rules judged, not yet acted on: `run` acts on those that passed, `discard` gives them up */
export interface JudgedEvent {
    run(): Promise<EntryRunResult[]>;
    discard(): void;
}
/**
 * The event's rules found and judged now (their offers, limits and conditions, on things as they stand); `run` acts
 * on those that passed, whenever it is called. One of `run` and `discard` must follow.
 */
export declare function judgeEvent(eventId: string, context: EventContext): Promise<JudgedEvent>;
/**
 * Run an entry that was chosen (or runs by itself): its actions, then what taking it spends: its limit, its cost, the
 * reaction for a reaction offer, its group for the use. A reaction prompt's offer (lib/entries/responseEvents.ts) is
 * taken this way.
 */
export declare function takeEntry(eventId: string, f: FoundEntry, context: EventContext, conditionData: Record<string, unknown>, kept?: {
    value: unknown;
}, prepaid?: boolean): Promise<EntryRunResult>;
/**
 * The ask and reaction offers a event has for its creature, not yet run (a reaction prompt's): their conditions,
 * limits, costs and groups checked; reaction offers only while `reactionLeft`.
 */
export declare function offerableEntries(eventId: string, context: EventContext, reactionLeft: boolean): Promise<{
    found: FoundEntry;
    conditionData: Record<string, unknown>;
}[]>;
export interface CastingOffer {
    key: string;
    found: FoundEntry;
    conditionData: Record<string, unknown>;
    groupLimit: number;
    allowed: boolean;
}
/** The casting offers this use has: the actor's entries with offer "casting" whose condition holds as the use starts */
export declare function castingOffers(context: EventContext): Promise<CastingOffer[]>;
/**
 * The casting offers a use chose: paid (pools given back by the returned refund, a consuming activity's not), their
 * limits spent, their groups counted; from then on they run at their events. Undefined when one can't be paid.
 */
export declare function acceptCasting(offers: readonly CastingOffer[], context: EventContext): Promise<{
    refund(): Promise<void>;
} | undefined>;
export declare function registerMidiEntryActions(): void;
export declare const entriesApi: {
    registerEvent: typeof registerEvent;
    registerAction: typeof registerAction;
    /** The keys holding an action's branches: a type's own (save: ifSaved, ifFailed), or every one with no type (branches.ts) */
    branchKeys: typeof branchKeys;
    /** Fields added to an action another owner registered, with their part of its sentence (actionExtensions.ts) */
    extendAction: typeof extendAction;
    /** A module's documents that hold entries (an object's record): read and saved there by the entry editor */
    registerHome: typeof registerEntryHome;
    /** Keep some documents' rules to the GM (a carried container's): homes.ts */
    restrictEditing: typeof restrictEntryEditing;
    /** Adds events to the triggers the editor offers for a type: actor, actor.<type>, object, object.<type> */
    registerTriggers: typeof registerTriggers;
    /** The triggers offered for a type */
    triggersFor: typeof triggersFor;
    /**
     * A registered home's document's rules in words, one line each (an object's config)
     * @param document the document whose rules are put in words
     */
    inWords: (document: foundry.abstract.Document.Any) => string[];
    /** A module's terms in one call: its events' and actions' words, its recipes, and its facts, triggers and verbs */
    registerVocabulary: typeof registerVocabulary;
    vocabularies: typeof loadedVocabularies;
    /** A pane in the entry editor: a template at the end of the item view, its fields saved by the editor's Save */
    registerEditorSection: typeof registerEditorSection;
    unregisterEditorSection: typeof unregisterEditorSection;
    editorSections: typeof editorSections;
    /** What of a creature's (items, activities, effects, by uuid) answers which event */
    listening: typeof actorListening;
    /** The registry: per event, the uuids of the items and effects that may answer it, anywhere in the world */
    responders: typeof eventResponders;
    /** The registry checked against a search of the creature: what differs (tests) */
    audit: typeof auditResponders;
    /** The documents of entry homes (a module's objects) that answer an event, optionally one scene's */
    objectsAnswering: typeof objectsAnswering;
    collect: typeof collectEntries;
    run: typeof runEvent;
    state: typeof entryState;
    toggles: typeof listToggles;
    setToggle: typeof setToggle;
    editToggles: typeof editToggles;
    events: () => string[];
    /**
     * Every entry an item has, an overlay's included (`source`)
     * @param item the item whose rules are listed
     */
    of: (item: Item.Implementation) => ItemEntryView[];
    /**
     * The events an item's entries are on
     * @param item the item whose rules are read
     */
    eventsOf: (item: Item.Implementation) => string[];
    actions: () => string[];
    /** midi's field classes for an action's model (registerAction's `model`): formulas, lists, combos, conditions... */
    fields: () => import("./modelFields.js").ModelFieldClasses;
};
