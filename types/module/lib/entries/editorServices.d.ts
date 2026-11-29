import type { Entry, EntryAction, EntryHome } from "./types.js";
import type { ActionWords } from "./engine.js";
import type { SentenceContext, TriggerGroup } from "./sentences.js";
import type { Recipe } from "./recipes.js";
import { type ActivityCardModel, type ActivityData, type CardText, type Targeting } from "./activityCard.js";
import type { ConditionPhraseDef } from "./conditionPhrases.js";
export interface FieldOption {
    value: string;
    label: string;
}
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
export interface RecognisedTrigger {
    label: string;
    step?: string;
    rest: string;
}
export interface VerbTerm {
    id: string;
    /** In the list of what an action can be */
    label: string;
    /** Its actions, with its places at their defaults */
    make(): EntryAction[];
    /** The actions from `at` on read as this verb: its words and how many actions it says */
    read(actions: readonly EntryAction[], at: number, words: ActionWords): {
        text: string;
        count: number;
    } | undefined;
}
export interface EntryTriggersContributor {
    groups(home: EntryHome, registered: readonly string[]): readonly TriggerGroup[];
    /** A term that says the entry's event, who and part of its condition at once (a vocabulary's trigger) */
    recognise?(entry: Entry, home: EntryHome): RecognisedTrigger | undefined;
}
export interface EntryOptionsContributor {
    lists(): Record<string, readonly FieldOption[]>;
}
export interface ActivityCardsContributor {
    /** Activity types it reads ("*": any) */
    types: readonly string[];
    card(data: ActivityData, text: CardText): ActivityCardModel | undefined;
    /** Its own fields for the card, in place of midi's (the activity as it will be saved) */
    fields?(data: ActivityData): readonly CardField[];
    /** The activity update for its fields' values (paths relative to the activity; only what changed) */
    update?(data: ActivityData, values: Record<string, unknown>): Record<string, unknown>;
}
/** A contributed card field: `name` is its key in the values `update` is given */
export interface CardField {
    name: string;
    label: string;
    type: "text" | "number" | "select" | "checkbox";
    value: unknown;
    options?: readonly FieldOption[];
}
export interface EntryRecipesContributor {
    recipes(home: EntryHome): readonly Recipe[];
}
/** One change of an effect, as Foundry 14 stores them (system.changes) */
export interface EffectChange {
    key: string;
    type: string;
    value: string;
    phase?: string;
}
/** A common effect: its changes (and statuses) for the value of its one optional parameter */
export interface EffectPresetDef {
    id: string;
    label: string;
    /** Where it is listed: movement, defence, rolls, or a module's own */
    group?: string;
    param?: {
        label: string;
        type: "number" | "formula" | "select";
        list?: string;
        default?: string;
    };
    changes(value: string): readonly EffectChange[];
    statuses?: readonly string[];
}
export interface EffectPresetsContributor {
    presets(): readonly EffectPresetDef[];
}
/** A targeting preset: recognised after midi's own; picking it starts from its defaults; the listed fields edit it */
export interface TargetPresetDef {
    id: string;
    label: string;
    matches(t: Targeting): boolean;
    defaults(current: Targeting): Targeting;
    text(t: Targeting, say: CardText["say"]): string;
    fields?: readonly ("count" | "range" | "size" | "width" | "who" | "shape")[];
    shapes?: readonly string[];
}
export interface TargetPresetsContributor {
    presets(): readonly TargetPresetDef[];
}
/** Something "Add what it does" makes: activities (with _id) and item effects, made at once on the item */
export interface AddKindDef {
    id: string;
    label: string;
    hint?: string;
    make(context: {
        item: Item.Implementation;
        spell: boolean;
        randomID(): string;
    }): {
        activities: readonly Record<string, unknown>[];
        effects?: readonly Record<string, unknown>[];
    };
}
export interface AddKindsContributor {
    kinds(item: Item.Implementation): readonly AddKindDef[];
}
/** A field of the basics line: its value read from the activity, worded on the line, saved by its update */
export interface BasicsFieldDef {
    id: string;
    label: string;
    type: "text" | "number" | "select" | "checkbox";
    options?: readonly FieldOption[];
    read(activity: object): unknown;
    /** Its words on the basics line (nothing: not shown) */
    text?(value: unknown, activity: object): string | undefined;
    /** The update for a new value: paths on the activity and on its item */
    update(value: unknown, activity: object): {
        activity?: Record<string, unknown>;
        item?: Record<string, unknown>;
    };
}
export interface BasicsFieldsContributor {
    fields(activity: object): readonly BasicsFieldDef[];
}
declare module "../../api/services.js" {
    interface MidiServices {
        entryWording: EntryWordingContributor;
        entryTriggers: EntryTriggersContributor;
        entryOptions: EntryOptionsContributor;
        activityCards: ActivityCardsContributor;
        entryRecipes: EntryRecipesContributor;
        effectPresets: EffectPresetsContributor;
        targetPresets: TargetPresetsContributor;
        addKinds: AddKindsContributor;
        basicsFields: BasicsFieldsContributor;
    }
}
export declare function defineEntryEditorServices(): void;
export declare function contributedActionText(action: EntryAction, key: string | undefined, context: SentenceContext): string | undefined;
export declare function contributedEventText(eventId: string, subject: string, home: EntryHome): string | undefined;
/** Every contributor's condition phrases (the first of an id kept); the same array while they are the same */
export declare function conditionPhraseDefs(): ConditionPhraseDef[];
export declare function verbTerms(): VerbTerm[];
export declare function recognisedTrigger(entry: Entry, home: EntryHome): RecognisedTrigger | undefined;
export declare function contributedTriggerGroups(home: EntryHome, registered: readonly string[]): TriggerGroup[];
/** A named list: every contributor's values, the first label for a value kept */
export declare function optionList(listId: string): FieldOption[];
/** The contributor for an activity type: the first that reads it, else the first that reads any */
export declare function activityCardContributor(type: string): {
    id: string;
    provider: ActivityCardsContributor;
} | undefined;
/** The card for an activity, from its contributor */
export declare function contributedActivityCard(data: ActivityData, text: CardText): ActivityCardModel | undefined;
export declare function effectPresetDefs(): EffectPresetDef[];
export declare function targetPresetDefs(): TargetPresetDef[];
export declare function addKindDefs(item: Item.Implementation): AddKindDef[];
export declare function basicsFieldDefs(activity: object): BasicsFieldDef[];
export declare function contributedRecipes(home: EntryHome): Recipe[];
/** midi's own contributors: dnd5e's lists and statuses, and the activity card for any type */
export declare function registerMidiEditorContributors(): void;
