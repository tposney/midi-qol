import type { Workflow } from "../Workflow.js";
import type { Activity } from "../../globals.js";
import type { TableResultChoice } from "./tables.js";
import { type FormOption } from "./askOwner.js";
export type ChoiceKind = string;
export type ChoiceValue = string | number | string[] | Record<string, number> | TableResultChoice;
export interface ChoiceDeclaration {
    id: string;
    label?: string;
    /** A registered kind: its preset fills the fields the declaration leaves out */
    kind?: ChoiceKind;
    /** Where the options come from (a registered source): list, config, items, statuses, targets, effects, partTypes */
    source?: string;
    /** config: the CONFIG.DND5E table ("damageTypes", "abilities") */
    table?: string;
    options?: (string | {
        value: string;
        label?: string;
        img?: string;
    })[];
    /** Ticked boxes: the answer is a list of the ticked options' values */
    multi?: boolean;
    /** One answer shown as radio buttons (every option in view), not a drop-down */
    radio?: boolean;
    /** The source's options offered: a condition, the option in scope (`option`, its document under the source's name) */
    filter?: string;
    /** multi: those ticked to start with, and taken when nobody answers (a condition, as filter) */
    selected?: string;
    /** "subject": the creature the choice is about answers (through its owner), not the user */
    ask?: "subject";
    default?: ChoiceValue;
    min?: number;
    max?: number | string;
    /** statuses: the conditions that may be chosen (all of dnd5e's when absent); offered are those the creatures have */
    from?: string[];
    /** allocate: a formula over the activity's roll data ("2 + @item.level") */
    total?: string;
    /** allocate: each target's starting share, a formula with that target's roll data as @target (Mass Heal: its missing
     * hit points), taken in target order up to the total; none: the whole total on the first target */
    each?: string;
    /** allocate: the shares may add up to less than the total (Mass Heal's "up to 700") */
    upTo?: boolean;
    /** creatures: those the chooser can't see are listed too (Spirit Guardians' "designate creatures", with no sight required) */
    unseen?: boolean;
    /** Nobody is asked: this many of the options (a formula) taken at random; one, unless multi (a list) */
    random?: number | string;
    /** Kept per actor (declared, not read: every list-like choice can be remembered by the player) */
    remember?: "standing";
    /** Not stored: the rule's condition data, in scope for filter and selected */
    scope?: Record<string, unknown>;
}
/** One stored answer (a list: ids may have dots, which an update reads as a path) */
export interface StoredChoice {
    id: string;
    value: ChoiceValue;
}
/** The creatures a choice is about, when not the use's targets (an entry at one target's event) */
export type ChoiceSubjects = readonly (Actor.Implementation | null | undefined)[] | undefined;
/** Who an allocation shares among when not the use's targets (strikes left after a target dropped), and their starting shares */
interface Among {
    targets: TokenDocument.Implementation[];
    start?: number[];
}
/** An option; `img` shown beside its label; `doc` the document it stands for, in scope for filter and selected */
export interface ChoiceOption extends FormOption {
    doc?: unknown;
}
/** What a source, a kind's form and its checks are given: the declaration with its kind's preset filled in */
export interface ChoiceContext {
    declaration: ChoiceDeclaration;
    workflow: Workflow;
    subjects?: ChoiceSubjects;
    among?: Among;
}
export interface ChoiceSourceDefinition {
    /** The options before `filter` */
    options(context: ChoiceContext): ChoiceOption[];
    /** The name an option's `doc` has in filter and selected ("item") */
    as?: string;
}
export interface ChoiceKindDefinition {
    /** Shown in the rule editor (a lang key or text) */
    label?: string;
    /** The fields this kind sets (data): source, table, multi, filter, selected, max... */
    preset?: Partial<Omit<ChoiceDeclaration, "id" | "kind" | "scope">>;
    /** A single pick the player may remember */
    rememberable?: boolean;
    /** A kind with its own form (no options: a number, an allocation): the form row, its answer, its check, its value unanswered */
    form?(context: ChoiceContext, name: string, label: string): string;
    read?(context: ChoiceContext, data: Record<string, unknown>, name: string): ChoiceValue;
    valid?(context: ChoiceContext, value: unknown): boolean;
    fallback?(context: ChoiceContext): ChoiceValue;
}
/** Add (or replace) a source of options */
export declare function registerChoiceSource(id: string, definition: ChoiceSourceDefinition): void;
/** Add (or replace) a kind: a preset of a declaration's fields, or a kind with its own form */
export declare function registerChoiceKind(id: string, definition: ChoiceKindDefinition): void;
export declare const choiceKinds: () => {
    id: string;
    label: string;
}[];
export declare const choiceSources: () => string[];
/** The names sources give an option's document in a filter or selected condition (`token`, `item`, `effect`) */
export declare const choiceSourceNames: () => string[];
/** The declaration with its kind's preset under it (the declaration's own fields win) */
export declare function resolvedDeclaration(declaration: ChoiceDeclaration): ChoiceDeclaration;
/** The activity's declarations that are well formed */
export declare function choiceDeclarations(activity: Activity | undefined | null): ChoiceDeclaration[];
/** The options of a list-like choice, filtered */
export declare function choiceOptions(declaration: ChoiceDeclaration, workflow: Workflow, subjects?: ChoiceSubjects, among?: Among): ChoiceOption[];
/** A multi or list choice has nothing to offer (the rule is then not offered): its source lists nothing that passes */
export declare function nothingToChoose(declaration: ChoiceDeclaration, workflow: Workflow, subjects?: ChoiceSubjects): boolean;
/** A multi choice answered with nothing ticked: the rule is not taken, unless it allows none (min: 0) */
export declare const emptyMulti: (declaration: ChoiceDeclaration, value: unknown) => boolean;
/**
 * A `conditions` choice's options: of `from` (dnd5e's conditions when it gives none), those a creature it is about
 * has now. The answer is a list of status ids, at most `max` (any number when absent).
 */
export declare function conditionChoices(declaration: Pick<ChoiceDeclaration, "from">, workflow: Workflow, subjects?: ChoiceSubjects): {
    value: string;
    label: string;
}[];
/**
 * The choices as one target reads them: an allocation ({ <target uuid>: share }) becomes that target's share (Magic
 * Missile's darts, Mass Heal's hit points); other choices as they are
 */
export declare function targetShare(choices: Record<string, unknown>, targetUuid: string | null | undefined): Record<string, unknown>;
/** A value is one this declaration can take (supplied values are checked, not trusted) */
export declare function validChoice(declaration: ChoiceDeclaration, value: unknown, workflow: Workflow, subjects?: ChoiceSubjects): value is ChoiceValue;
/**
 * An entry's own choice (`choose`), asked when the entry is taken: its value, or undefined when the
 * dialog was closed. `choose.if` (an expression, checked by the caller) says when it is asked at all.
 */
export declare function askEntryChoice(declaration: ChoiceDeclaration, workflow: Workflow, subjects?: ChoiceSubjects, title?: string): Promise<ChoiceValue | undefined>;
/**
 * Share a number of strikes among creatures (Eldritch Blast's beams), asked of the actor's owner with the allocate
 * form: { <token uuid>: strikes }, or undefined when the dialog was closed or timed out
 */
export declare function askAllocation(workflow: Workflow, label: string, total: number, targets: TokenDocument.Implementation[], start: number[]): Promise<Record<string, number> | undefined>;
/**
 * The choices of the entries taken at one event, asked in one form when there are several (Elemental Strike's and
 * Empowered Strikes' damage types); a closed form declines them all
 */
export declare function askEntryChoicesTogether(declarations: ChoiceDeclaration[], workflow: Workflow, subjects?: ChoiceSubjects): Promise<void>;
/**
 * The Choices step's work: the activity's choices answered and stored on the use. False when the user closed the
 * dialog (the use is abandoned).
 */
export declare function resolveChoices(workflow: Workflow): Promise<boolean>;
/** dnd5e's own damage type picks: the first damage roll whose part offered several types */
export declare function rolledDamageTypeChoice(workflow: Workflow): string | undefined;
/** A damage type choice from the parts' types sets the roll's type, as dnd5e's picker would; true if one did */
export declare function applyDamageTypeChoice(workflow: Workflow, rolls: {
    options?: Record<string, unknown>;
}[]): boolean;
/** A damage type given to the use (workflowOptions.damageTypeChoice: a region's cast chose it) for a part that offers it */
export declare function applyGivenDamageType(workflow: Workflow, rolls: {
    options?: Record<string, unknown>;
}[]): boolean;
/** The effect a `source: "effects"` choice chose, if the activity has one answered */
export declare function chosenEffectId(workflow: Workflow): string | undefined;
export {};
