import type { Workflow } from "../Workflow.js";
import type { Activity } from "../../globals.js";
import type { TableResultChoice } from "./tables.js";
import { type FormOption } from "./askOwner.js";
export type ChoiceKind = "damageType" | "option" | "ability" | "skill" | "creatureType" | "number" | "allocate" | "targets" | "conditions";
export type ChoiceValue = string | number | string[] | Record<string, number> | TableResultChoice;
export interface ChoiceDeclaration {
    id: string;
    label?: string;
    kind: ChoiceKind;
    options?: (string | {
        value: string;
        label?: string;
        img?: string;
    })[];
    /** Options from the use: the damage parts' types; the activity's effects (the chosen one is the one applied) */
    source?: "partTypes" | "effects";
    default?: ChoiceValue;
    min?: number;
    max?: number | string;
    /** conditions: the conditions that may be chosen (all of dnd5e's when absent); offered are those the creatures have */
    from?: string[];
    /** allocate: a formula over the activity's roll data ("2 + @item.level") */
    total?: string;
    /** allocate: each target's starting share, a formula with that target's roll data as @target (Mass Heal: its missing
     * hit points), taken in target order up to the total; none: the whole total on the first target */
    each?: string;
    /** allocate: the shares may add up to less than the total (Mass Heal's "up to 700") */
    upTo?: boolean;
    /** Kept per actor (declared, not read: every list-like choice can be remembered by the player) */
    remember?: "standing";
}
/** One stored answer (a list: ids may have dots, which an update reads as a path) */
export interface StoredChoice {
    id: string;
    value: ChoiceValue;
}
/** The creatures a choice is about, when not the use's targets (an entry at one target's event) */
export type ChoiceSubjects = readonly (Actor.Implementation | null | undefined)[] | undefined;
/**
 * A `conditions` choice's options: of `from` (dnd5e's conditions when it gives none), those a creature it is about
 * has now. The answer is a list of status ids, at most `max` (any number when absent).
 */
export declare function conditionChoices(declaration: Pick<ChoiceDeclaration, "from">, workflow: Workflow, subjects?: ChoiceSubjects): {
    value: string;
    label: string;
}[];
/** The activity's declarations that are well formed */
export declare function choiceDeclarations(activity: Activity | undefined | null): ChoiceDeclaration[];
/** An option; `img` shown beside its label in the choice's list (a damage type's icon, an effect's) */
type Option = FormOption;
/** The options of a list-like choice */
export declare function choiceOptions(declaration: ChoiceDeclaration, workflow: Workflow, subjects?: ChoiceSubjects): Option[];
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
