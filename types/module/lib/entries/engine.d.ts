import type { Workflow } from "../../Workflow.js";
import type { Activity } from "../../../globals.js";
import type { Entry, EntryAction, EntryHome, EntryWho, FoundEntry } from "./types.js";
import { loadedVocabularies, registerVocabulary } from "./vocabulary.js";
import { editorSections, registerEditorSection, unregisterEditorSection } from "./editorSections.js";
import { registerEntryHome } from "../../apps/entryEditorState.js";
import { registerTriggers, triggersFor } from "./triggerTypes.js";
import { editToggles, listToggles, setToggle } from "./offers.js";
export interface EventContext {
    /** The creature the event is about: the bearer at its turn, the user of a use, the roller of a roll */
    actor: Actor.Implementation;
    workflow?: Workflow;
    activity?: Activity;
    item?: Item.Implementation;
    target?: TokenDocument.Implementation;
    /** The event's own data, `event` in conditions */
    event?: Record<string, unknown>;
    combat?: Combat.Implementation | null;
    /** Only the entries on this document (an effect's uuid): MidiQOL.doOverTimeEffect for one effect */
    only?: string;
    /**
     * Which offers run (a reaction event, lib/entries/responseEvents.ts): "automatic" the always and toggle entries
     * (the asks go in the reaction prompt), "asks" the plain asks (no reaction prompt was shown) and the near holders'
     * asks and reactions, "near" only those (the creature's own were in its reaction prompt). "casting": only the
     * entries chosen as the use started (use.configure after dnd5e's usage dialog). All when absent.
     */
    offers?: "automatic" | "asks" | "near" | "casting";
}
/** A value that may name what an entry's choice picked ("@choices.<id>"): the pick, else the value as it is */
export declare function chosenOr(run: ActionRun, value: unknown): unknown;
export interface ActionRun {
    /** The event the entry runs at */
    eventId: string;
    action: EntryAction;
    found: FoundEntry;
    context: EventContext;
    conditionData: Record<string, unknown>;
}
/** An action's result: `success` picks `then` (true) or `else` (false) */
export type ActionResult = {
    success?: boolean;
} | void;
export type ActionHandler = (run: ActionRun) => ActionResult | Promise<ActionResult>;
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
    /** The picker's group: use, rolls, happens, does, time, other */
    group?: string;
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
}
export interface EventDefinition {
    label?: string;
    wording?: EventWording;
    /** Collects the entries for the event; the default collects by `who` (this, owner, bearer) */
    collect?: (context: EventContext, eventId: string) => FoundEntry[];
}
/**
 * How the entry editor shows an action: its fields by path in the action (`bonus.formula`); keys it doesn't name
 * are kept. An action without a schema is edited as JSON.
 */
export interface ActionField {
    path: string;
    label: string;
    /**
     * rollSpec: a save or check's what (the applying activity's, an activity's of the item, or ability / skill / DC);
     * activity: one of the item's activities ("activity:<id>"); condition: a midi condition (the condition editor);
     * tristate: yes / no / unset (a false that means something); pairs: a map of names to values ("destroyed: +1");
     * effectRef: a status, one of the item's effects, or everything the item applied
     */
    type: "string" | "formula" | "number" | "boolean" | "select" | "multiselect" | "list" | "rollSpec" | "activity" | "condition" | "tristate" | "pairs" | "effectRef";
    /**
     * select / multiselect: its values, a function giving them, or a named list (entryOptions: modules add to it), with
     * `include` values of the field's own before it (worded midi-qol.Entries.Option.<value>)
     */
    options?: readonly string[] | (() => readonly {
        value: string;
        label: string;
    }[]) | {
        list: string;
        include?: readonly string[];
    };
    /** string / formula / pairs: a value that reads as a number is stored as one */
    numeric?: boolean;
    /** select: also takes what the entry's own choice of this kind picked ("@choices.<entry id>": `chosenOr` when it runs) */
    choice?: string;
}
/** `initial`: the action's own value when a card is switched to it (`end: true`, `bonus: { kind: "add" }`) */
export interface ActionSchema {
    fields: readonly ActionField[];
    initial?: unknown;
    /**
     * An action of separate things, any of them optional (Change the use): its card asks which, and shows only the fields
     * at or under each chosen one's `path`; `initial`: the thing's value when chosen
     */
    aspects?: readonly ActionAspect[];
}
export interface ActionAspect {
    path: string;
    label: string;
    initial: unknown;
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
    rollSpec(spec: unknown, check: boolean): string;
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
export declare function registerEvent(id: string, definition?: EventDefinition): () => void;
/** The words of events registered elsewhere (midi's own: eventVocabulary.ts), in the order the picker lists them */
export declare function describeEvents(wordings: Readonly<Record<string, EventWording>>): void;
/** An event's words, registered or not */
export declare function eventRecord(id: string): EventRecord;
export declare function registerAction(key: string, handler: ActionHandler, options?: {
    priority?: number;
    schema?: ActionSchema;
    label?: string;
    sentence?: ActionSentence;
}): () => void;
/** The sentences of actions registered elsewhere (midi's own: actionSentences.ts) */
export declare function describeActions(sentences: Readonly<Record<string, ActionSentence>>): void;
export declare function actionSentence(key: string): ActionSentence | undefined;
/** A schema (and label) for an action already registered (midi's own, attached in one place: actionSchemas.ts) */
export declare function setActionSchema(key: string, schema: ActionSchema, label?: string): void;
export declare function actionSchema(key: string): {
    schema?: ActionSchema;
    label: string;
};
/** The registered action an action object names (its highest-priority key) */
export declare function actionKeyOf(action: EntryAction): string | undefined;
/** The registered events (id and label) and action keys, for the entry editor */
export declare function registeredEvents(): EventRecord[];
export declare function registeredActionKeys(): string[];
/** What is wrong with an action list (not a list, an action naming no registered action), for the editor */
export declare function actionProblems(list: unknown): string[];
export declare function entriesOf(source: unknown): Entry[];
export declare const activeEnchantment: (effect: ActiveEffect.Implementation) => boolean;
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
export declare function registerEffectEntryReader(id: string, reader: (effect: ActiveEffect.Implementation, actor: Actor.Implementation) => Entry[]): () => void;
/**
 * An effect's own entries for an event, run for its bearer: `ended` (the effect was deleted or disabled), from
 * the effect as it was. Conditions, limits and offers as any event.
 */
export declare function runEffectEvent(eventId: string, effect: ActiveEffect.Implementation, actor: Actor.Implementation, event?: Record<string, unknown>): Promise<EntryRunResult[]>;
/** An actor's applied effects' entries for an event, whatever their who */
export declare function actorEffectEntries(actor: Actor.Implementation, eventId: string): FoundEntry[];
/**
 * An item's entry with no `who` is about the uses of that item at a use event (`use.*`), and about its owner at any
 * other (attacked, damaging, a roll, a turn): Lucky's disadvantage, a reaction item's offer
 */
export declare function itemEntryIsOwners(f: FoundEntry, eventId: string): boolean;
/** The entries a event would run for this context, before conditions and limits (MidiQOL.entries.collect) */
export declare function collectEntries(eventId: string, context: EventContext): FoundEntry[];
/** An item's entries offered as a use starts (its own, its activities', or its rule's) */
export declare function itemCastingEntries(item: Item.Implementation, actor: Actor.Implementation | undefined): FoundEntry[];
/** The actor's entries offered as toggles (its items in use and applied effects), for the sheet's Toggles control */
export declare function actorToggleEntries(actor: Actor.Implementation): FoundEntry[];
/** An entry runs if its `who` filter (a near entry's) and its `if` hold */
export declare function entryHolds(f: FoundEntry, conditionData: Record<string, unknown>): Promise<boolean>;
/** The near holders are found again (an item, effect or actor changed; a rule was registered) */
export declare function invalidateEntryHomes(): void;
export declare function watchEntryHomes(): void;
/** The activity that applied an effect (dnd5e's system.origin, DAE's flags.dae.activity), while it still exists */
export declare function applyingActivity(effect: ActiveEffect.Implementation): Activity | undefined;
/** The actor whose use applied an effect */
export declare function originActor(effect: ActiveEffect.Implementation): Actor.Implementation | undefined;
/** An effect's state for an entry: its counts (saves, fails, stages) and uses */
export declare function entryState(effect: ActiveEffect.Implementation, entryId: string): Record<string, number>;
export declare function setEntryState(effect: ActiveEffect.Implementation, entryId: string, state: Record<string, number>): Promise<void>;
export declare function limitAllows(f: FoundEntry, context: EventContext): boolean;
export declare function spendEntryLimit(f: FoundEntry, context: EventContext): Promise<void>;
/** The entry's choice kept from earlier for this use's item, while its period lasts */
export declare function keptChoice(f: FoundEntry, context: EventContext): {
    value: unknown;
} | undefined;
export declare function conditionDataFor(f: FoundEntry, context: EventContext): Record<string, unknown>;
export declare function holds(expression: string | undefined, conditionData: Record<string, unknown>): Promise<boolean>;
export interface EntryRunResult {
    entry: string;
    document: string;
    actions: string[];
}
/**
 * What became of an entry the last times its event came up on this client (the entry editor's "last runs"): it ran
 * (the actions that did), or why not. Kept in memory only, the latest few hundred.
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
}
/** The recorded checks, oldest first */
export declare function entryChecks(): readonly EntryCheck[];
/** Run a list of actions for an entry (a table row's, an action's then/else): the keys that ran are added to `ran` */
export declare function runActions(list: readonly EntryAction[], run: Omit<ActionRun, "action">, ran: string[]): Promise<void>;
/** Run a event's entries for this context (MidiQOL.entries.run): what ran, in order */
export declare function runEvent(eventId: string, context: EventContext): Promise<EntryRunResult[]>;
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
    /** A module's documents that hold entries (an object's record): read and saved there by the entry editor */
    registerHome: typeof registerEntryHome;
    /** Adds events to the triggers the editor offers for a type: actor, actor.<type>, object, object.<type> */
    registerTriggers: typeof registerTriggers;
    /** The triggers offered for a type */
    triggersFor: typeof triggersFor;
    /** A registered home's document's rules in words, one line each (an object's config) */
    inWords: (document: foundry.abstract.Document.Any) => string[];
    /** A module's terms in one call: its events' and actions' words, its recipes, and its facts, triggers and verbs */
    registerVocabulary: typeof registerVocabulary;
    vocabularies: typeof loadedVocabularies;
    /** A pane in the entry editor: a template at the end of the item view, its fields saved by the editor's Save */
    registerEditorSection: typeof registerEditorSection;
    unregisterEditorSection: typeof unregisterEditorSection;
    editorSections: typeof editorSections;
    collect: typeof collectEntries;
    run: typeof runEvent;
    state: typeof entryState;
    toggles: typeof listToggles;
    setToggle: typeof setToggle;
    editToggles: typeof editToggles;
    events: () => string[];
    /** Every entry an item has, an overlay's included (`source`) */
    of: (item: Item.Implementation) => ItemEntryView[];
    /** The events an item's entries are on */
    eventsOf: (item: Item.Implementation) => string[];
    actions: () => string[];
};
