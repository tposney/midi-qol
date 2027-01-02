import { Workflow } from "../../Workflow.js";
import type { Activity } from "../../../globals.js";
import type { DamageChange, DamageStage } from "../../services/damageModifiers/rules.js";
import type { EntryAction } from "./types.js";
import { type ActionRun, type EventContext } from "./engine.js";
/** A event raised by a use (its contributions go to the use) */
export declare function isUseEvent(eventId: string): boolean;
/** The context of a use event: the user's */
export declare function useContext(workflow: Workflow, event?: Record<string, unknown>): EventContext;
/** The context of the user's event about one target (use.target.*): the use's own entries run, the target as `target` */
export declare function useTargetContext(workflow: Workflow, target: TokenDocument.Implementation, event?: Record<string, unknown>): EventContext;
/** The context of a target event: the target's rules run (it is the actor), the use's user the source */
export declare function targetContext(workflow: Workflow, target: TokenDocument.Implementation, event?: Record<string, unknown>): EventContext | undefined;
/** The user's event of a quiet use: only the used item's own rules among the user's answer it */
export declare function quietUseContext(workflow: Workflow, eventId: string, context: EventContext): EventContext;
/** The step pass hook: raise the events of this pass (Workflow's engine host) */
export declare function raiseUseEvents(workflow: Workflow, prePost: "pre" | "post", step: string | undefined): Promise<void>;
/**
 * A spell cast outside a use's own preamble (one added to another activity's use, lib/addedCast.ts): the `casts`
 * event, then the reactions to a spell being cast
 * @param workflow the use as the spell's casting
 */
export declare function raiseCast(workflow: Workflow): Promise<void>;
/** `use.configure`: before the use's checks and targeting; false when an entry aborted it */
export declare function raiseUseConfigure(workflow: Workflow, usage: object): Promise<boolean>;
/**
 * `damaged`: a creature's damage was applied. `event.damage` is `{ rolled, applied }` by type, as at `damaging`,
 * `event.total` the damage in all and `event.hpLost` the hit points it cost; `taken` what it took by type. With a use (its
 * damage, applied as the GM reports it) the use's context, its user the source; without one (dnd5e's card, a midi
 * damage card's buttons, another module's applyDamage) the creature's alone, with no source
 * @param entry the damage list's entry (calculatedDamages: applied by type; damages: rolled; totalDamage; hpDamage)
 */
export declare function raiseDamaged(target: TokenDocument.Implementation | undefined, entry: Record<string, unknown>, workflow?: Workflow): Promise<void>;
/**
 * `damaging` / `healing` for damage applied outside a use (applyTokenDamage): the creature's own context (the target),
 * whoever deals it the source; `damage` (worked out only when it has rules for it) becomes `event.damage`. Returns the
 * damage changes its rules made. A creature already in `chain` (its rules dealt this damage, however indirectly) is not asked again
 */
export declare function raiseDamaging(target: TokenDocument.Implementation, eventId: "damaging" | "healing", event: Record<string, unknown>, damage: () => unknown, chain?: readonly string[], source?: TokenDocument.Implementation | Actor.Implementation): Promise<NonNullable<EventContext["damageChanges"]>>;
/** The lowest critical threshold the use's rules give its attack against a target, with why */
export declare function criticalThresholdFor(workflow: Workflow, targetUuid: string | null | undefined): {
    value: number;
    label: string;
    source: string;
} | undefined;
/** An older word for a creature, where one is still written: reported with the word that names it now */
export declare function olderWord(entryId: string, word: unknown): boolean;
/** The id of the choice of creatures a word names (`choices.<id>`) */
export declare const choiceOf: (word: unknown) => string | undefined;
/**
 * The creatures a word names, wherever an action names one (`to`, `by`), as conditions name them: "self" the rule's
 * holder; "source" who does what the event is about (the use's user, the mover, the taker of an action rule...);
 * "target" who it is done to or happens to (nobody, with a warning, at an event with none); "targets", "hitTargets",
 * "missedTargets", "failedSaves", "saveTargets" the use's; "origin" whoever applied the rule's effect; "roller" the creature making the roll (a roll's events); "inside" the
 * creatures inside the holder (a near rule's creature is the event's source or target); "choices.<id>" those a choice of targets picked.
 */
export declare function actorsFor(spec: unknown, run: ActionRun, fallback: "self" | "target"): Actor.Implementation[];
/** Their tokens, each the one nearest `near` (a creature with several) */
export declare function tokensFor(spec: unknown, run: ActionRun, fallback: "self" | "target", near: TokenDocument.Implementation | null | undefined): TokenDocument.Implementation[];
export declare function withActivityModifiers<T>(run: ActionRun, activityUuid: string, actorUuids: string[], use: () => Promise<T>): Promise<T>;
/** Damage or healing dealt at once outside a use (a feature's turn start, a death): to `to`, else the bearer */
export declare function dealNow(run: ActionRun, healing: boolean): Promise<void>;
/** `{ type: "damage" | "heal", formula, damageType? | healingType?, to? }` at a use event: damage the use deals (its damage step), to the target or every target hit */
export declare function useDamageAction(run: ActionRun, healing: boolean): Promise<void>;
/** A damage change for the event's target (a transfer: what moves to another creature or a pool): the use's, or damage applied outside one */
export declare function addTargetDamageChange(run: ActionRun, targetUuid: string, stage: DamageStage, change: DamageChange): void;
/** The AC change waiting for the target (and cleared) */
export declare function takeACChange(workflow: Workflow, target: TokenDocument.Implementation): number;
/** The target's save as entries at saveFailed / saveSucceeded changed it (a reroll), taken once */
export declare function takeSaveRoll(workflow: Workflow, target: TokenDocument.Implementation): Roll | undefined;
/** What a roll's rules are given (roll.preRoll, roll.preResult, roll.postResult: modifiers and bonuses alike) */
export interface RollEventQuery {
    actor: Actor.Implementation;
    workflow?: Workflow;
    activity?: Activity;
    item?: Item.Implementation;
    kind: string;
    ability?: string;
    skill?: string;
    tool?: string;
    /** The roll's single target (an attack's) */
    target?: TokenDocument.Implementation;
    /** The effect a save or check is against (a uuid) */
    against?: string;
    /** Before the roll: its mode as it stands */
    mode?: string;
}
/**
 * A roll's event contexts: `collect` to find its rules by (a near rule measures from the roller), `condition` to
 * evaluate them with. The source is the use's user, else the roller; the target the roll's target, else the roller
 * when the use is someone else's (a save against a spell: the caster does it to the saver)
 */
export declare function rollEventContexts(query: RollEventQuery): {
    collect: EventContext;
    condition: EventContext;
};
export declare const rollRuleRunning: (key: string) => boolean;
export declare function runRollRule(key: string, run: () => Promise<void>): Promise<void>;
/** A modifier among the actions, or in a branch of one */
export declare const hasModifier: (list: readonly EntryAction[]) => boolean;
export declare function registerUseEvents(): void;
