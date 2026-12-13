import { type UsageChoices } from "../../lib/usage.js";
import type { Activity } from "../../../globals.js";
import { defineService } from "../../api/services.js";
import type { Workflow } from "../../Workflow.js";
import type { PromptControl, PromptControlType } from "../promptControls/service.js";
import { type BonusCost, type BonusEffect, type BonusPhase, type BonusRollKind, type Outcome } from "./rules.js";
export type { BonusCost, BonusEffect, BonusPhase, BonusRollKind, Outcome } from "./rules.js";
export interface RollBonusQuery {
    kind: BonusRollKind;
    actor: Actor.Implementation;
    token?: TokenDocument.Implementation;
    /** Attack: the target (single target only). */
    target?: TokenDocument.Implementation;
    workflow?: Workflow;
    activity?: Activity;
    item?: Item.Implementation;
    /** mwak, rsak, save, heal... */
    actionType?: string;
    /** Saves and checks: the ability; skills: the skill (when the roll names one). */
    ability?: string;
    skill?: string;
    tool?: string;
    /** dnd5e's roll process, dialog and message config of the roll (live: read, don't keep) */
    rollConfig?: {
        config: object;
        dialog: object;
        message: object;
    };
}
export interface BonusContext {
    query: RollBonusQuery;
    phase: BonusPhase;
    roll: Roll;
    outcome?: Outcome;
    /** What was chosen in the prompt for this bonus */
    selection?: BonusSelection;
}
/** An input shown with a bonus in the prompt (a standard prompt control) */
export type BonusInput = PromptControl & {
    label: string;
    type: PromptControlType;
};
/** What the player chose for a bonus in the prompt */
export interface BonusSelection {
    scaling?: number;
    /** The spell slot chosen (dnd5e's key: `spell3`, `pact`), when the bonus has `usage`; `scaling` is its level */
    usage?: string;
    /** Its inputs' and other prompt controls' values (promptControls), by name */
    inputs: Record<string, unknown>;
    damageType?: string;
    /** Token document uuids picked (targeting) */
    targets: string[];
    /** The roll's dice picked for a "choose" reroll ("die-result" indices into roll.dice; midi's prompt: inputs.dice) */
    dice?: string[];
}
/** configure's answer for a selection: the bonus as it now is */
export interface BonusConfigured {
    effect?: BonusEffect;
    cost?: BonusCost;
    /** The row's label (the formula as configured) */
    label?: string;
    /** Why it can't be taken with this selection */
    disabled?: string;
    /** How many creatures it may pick now (CAT's target scaling) */
    maxTargets?: number;
}
export interface BonusCandidate {
    /** Unique within the contributor; midi prefixes the contributor's id. */
    id: string;
    label: string;
    img?: string;
    phases: readonly BonusPhase[];
    effect: BonusEffect;
    /** False: applied without asking. */
    optional: boolean;
    priority?: number;
    /** Declared costs; a candidate whose cost does not fit what is available is not offered. midi spends them when chosen. */
    cost?: BonusCost;
    /** Its cost is spent only if the roll then succeeds (or fails): Tactical Mind, Peerless Skill, Soul Blades */
    spendIf?: "success" | "failure";
    /** Its onChosen spends the cost itself (as CAT's bonuses do): midi only checks it. */
    spendsOwnCost?: boolean;
    /**
     * Damage only: the bonus is for these targets (token document uuids), not the whole roll. Its formula is rolled when
     * chosen and added to just those targets' damage (the damageModifiers bonus stage); the damage roll is unchanged.
     */
    targets?: readonly string[];
    /** Asked before the bonus is applied (a third party's consent); false or a throw: not applied. */
    approve?: (ctx: BonusContext) => boolean | Promise<boolean>;
    /** An actor whose player is asked (BONUS_APPROVAL_QUERY) before the bonus is applied. */
    approver?: string;
    /** Offered on a natural 1 (attack fumble). */
    onFumble?: boolean;
    /** True, or why it is not offered now. */
    validate?: (ctx: BonusContext) => true | string;
    /** After it was applied: its consumption and side effects. False: its cost could not be paid (an added activity is then not added). */
    onChosen?: (ctx: BonusContext & {
        roll: Roll;
    }) => Promise<void | boolean> | void | boolean;
    /** Its action was spent to no effect (a spell added to a use, countered): what else that uses up (a once-per-turn limit) */
    onWasted?: (ctx: BonusContext) => Promise<void> | void;
    /** Applies the bonus itself, in place of its effect (a macro value, a flag's own behaviour): returns the new roll. */
    apply?: (ctx: BonusContext, rollData: object) => Promise<Roll>;
    /** The prompt's icon for it (HTML), in place of the default die. */
    iconHTML?: string;
    /** Shown with it in the prompt (its tooltip) */
    description?: string;
    /**
     * postResult: on which result it is offered: "failure" (a miss, a failed save), "success" (a hit: a reaction to an
     * enemy's success) or "any". Absent: the roll's after-result ask, which opens on a failure.
     */
    when?: "failure" | "success" | "any";
    /** Whose resources pay for it (an actor uuid), when not the roller's: a bonus spent by someone else */
    spender?: string;
    /** A damage add whose type is chosen when it is taken: the types offered (one: that type) */
    damageTypes?: readonly string[];
    /**
     * Damage: it reacts to the dice rolled, so it is offered after the damage roll. Without it a damage add is
     * chosen before the roll and becomes part of it (dnd5e doubles its dice on a critical, keeps its type).
     */
    needsRoll?: boolean;
    /**
     * A spell's slot, chosen in the prompt from dnd5e's options (lib/usage.ts); the formula reads its level as
     * `@bonus.scaling`. Its `configure` gives the cost for the slot chosen.
     */
    usage?: UsageChoices;
    /** Spent at a level from `min` (default 1) to `max`; the formula reads it as `@bonus.scaling` */
    scaling?: {
        max: number;
        min?: number;
        label?: string;
    };
    /** Inputs shown with it; the formula reads them as `@bonus.inputs.<name>` */
    inputs?: readonly BonusInput[];
    /**
     * The player picks up to `max` creatures: from `candidates` (token document uuids) when given, else those within
     * `range` feet of the roller, by disposition to it
     */
    targeting?: {
        max: number;
        candidates?: readonly string[];
        range?: number;
        disposition?: "ally" | "enemy" | "any";
        self?: boolean;
    };
    /** A spell's bonus: its level (the use card's note names the level it was cast at) */
    spell?: {
        level: number;
    };
    /** The bonus for a selection, asked as the player changes it (CAT's updateScaling and input formulas) */
    configure?: (selection: BonusSelection, ctx: BonusContext) => BonusConfigured | undefined | Promise<BonusConfigured | undefined>;
}
export interface RollBonusContributor {
    /** Roll kinds it may offer bonuses for (a cheap filter); all when omitted. */
    kinds?: readonly BonusRollKind[];
    for(query: RollBonusQuery): readonly BonusCandidate[] | undefined | Promise<readonly BonusCandidate[] | undefined>;
}
declare module "../../api/services.js" {
    interface MidiServices {
        rollBonuses: RollBonusContributor;
    }
}
export declare let rollBonusesService: ReturnType<typeof defineService<RollBonusContributor>>;
/**
 * What rollBonuses reads from a candidate, by version: 1 the base fields; 2 chosen bonuses applied in
 * orderForApplication order, a damage `add` with its own damageType or critical as its own damage roll; 3 `apply`,
 * `iconHTML`, `description`, `when`, `spender`, `damageTypes`; 4 `scaling`, `inputs`, `targeting`, `configure`, the
 * selection on the context, a prompt provider's `ask` answering `{ id, selection }`; 5 the effect kind `rider` (the
 * bonus's own code does the work) is named `custom`, `usage` (a spell's slot chosen in the row), the effect kind
 * `activity` (an activity added to the use), a same-type damage add taken after a critical's roll is doubled as
 * the roll was (critical "never": not), `onChosen` may answer false.
 */
export declare const ROLL_BONUSES_CONTRACT = 5;
/**
 * A bonus's formula as it will be rolled: its level and inputs (`@bonus.*`) and the roll's data filled in, simplified
 * (`(@bonus.scaling + 1)d8` at level 2: `3d8`); as written if it can't be
 * @param formula the bonus's formula
 * @param rollData the roll data its formula is filled from
 * @param selection the level and inputs chosen; none: its lowest level
 * @param scaling the bonus's levels
 */
export declare function shownFormula(formula: string, rollData: object, selection?: Pick<BonusSelection, "scaling" | "inputs">, scaling?: number): string;
/** The level a bonus is taken at without a choice: its slot's (the lowest left), else its lowest */
export declare function defaultScaling(candidate: Pick<BonusCandidate, "scaling" | "usage">): number | undefined;
/** A level, inputs or a configured cost chosen in the bonus prompt: not offered where there is no prompt (before a damage roll) */
export declare function choosesInPrompt(candidate: BonusCandidate): boolean;
/** Whether a candidate is offered for this result after the roll (its `when`) */
export declare function offeredForResult(candidate: {
    when?: "failure" | "success" | "any";
}, phase: BonusPhase, outcome: Outcome | undefined): boolean;
/**
 * The damage type a damage add with several types is taken as: the roller's remembered type while it is one
 * of the types, else asked, with "Remember this choice"
 */
export declare function chooseDamageType(types: readonly string[], label: string, actor?: Actor.Implementation, rememberKey?: string, askAgain?: boolean): Promise<string | undefined>;
export declare function defineRollBonusesService(): void;
/** A contributor's candidate, its id prefixed with the contributor's. */
export type OfferedBonus = BonusCandidate & {
    contributor: string;
    /** The prompt's selection, the bonus already configured for it */
    selection?: BonusSelection;
    /** A flags.midi-qol.optional bonus: its flag (a flag can offer two values, both withdrawn when one is used) and its name */
    flagKey?: string;
    flagLabel?: string;
};
/** Asks every contributor (or only those named) for the roll's candidates for `phase`, keeping those valid now and affordable. */
export declare function collectBonusCandidates(query: RollBonusQuery, phase: BonusPhase, roll: Roll, outcome?: Outcome, only?: readonly string[]): Promise<OfferedBonus[]>;
/**
 * A d20 roll given advantage or disadvantage after it was rolled: a copy whose d20 has a second die (rolled now if it
 * has one) and keeps the higher (advantage) or lower; the other mode already on it cancels to the first die.
 */
export declare function applyRollMode(roll: Roll, mode: "advantage" | "disadvantage"): Promise<Roll>;
/** The roll after one bonus's effect, from the roll data of the use. */
export declare function applyBonusEffect(roll: Roll, effect: BonusEffect, rollData: object, label: string): Promise<Roll>;
/**
 * Spends a declared cost from `actor`: actions through midi's economy markers, item/activity uses, spell slots, an
 * attribute, hit dice. effectCount and oncePer are midi-flag bookkeeping (the flags spend their own); material is not
 * spent (reported).
 */
export declare function spendBonusCost(actor: Actor.Implementation, cost: BonusCost | undefined, label: string): Promise<void>;
/** Whether a `spendIf` bonus's cost is spent now: the roll's result against its target (DC or AC); spent when unknown */
export declare function spendsNow(spendIf: "success" | "failure" | undefined, roll: Roll): boolean;
/** Applies a bonus and runs its onChosen; a failure is reported and leaves the roll unchanged. */
export declare function applyOfferedBonus(bonus: OfferedBonus, ctx: BonusContext, rollData: object): Promise<Roll>;
