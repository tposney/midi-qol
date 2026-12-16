import { Workflow } from "../../Workflow.js";
import type { DamageChange, DamageStage } from "../../services/damageModifiers/rules.js";
import { type ActionRun, type EventContext } from "./engine.js";
/** A event raised by a use (its contributions go to the use) */
export declare function isUseEvent(eventId: string): boolean;
/** The context of a use event: the user's */
export declare function useContext(workflow: Workflow, event?: Record<string, unknown>): EventContext;
/** The context of the user's event about one target (use.target.*): the use's own entries run, the target as `target` */
export declare function useTargetContext(workflow: Workflow, target: TokenDocument.Implementation, event?: Record<string, unknown>): EventContext;
/** The context of a target event: the target is the actor; the user's use is `event.use` */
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
 * `damaged`: a creature's damage was applied; `event.damage` is its damage entry (`calculatedDamages`: by type). With
 * a use (its damage, applied as the GM reports it) the use's context; without one, the creature's alone (dnd5e's card,
 * a midi damage card's buttons, another module's applyDamage)
 */
export declare function raiseDamaged(target: TokenDocument.Implementation | undefined, damage: Record<string, unknown>, workflow?: Workflow): Promise<void>;
/**
 * `damaging` / `healing` for damage applied outside a use (applyTokenDamage): the creature's own context, whoever deals
 * it as `event.actor`; `damage` (worked out only when it has rules for it) becomes `event.damage`. Returns the damage
 * changes its rules made. A creature already in `chain` (its rules dealt this damage, however indirectly) is not asked again
 */
export declare function raiseDamaging(target: TokenDocument.Implementation, eventId: "damaging" | "healing", event: Record<string, unknown>, damage: () => unknown, chain?: readonly string[]): Promise<NonNullable<EventContext["damageChanges"]>>;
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
 * The creatures a word names, wherever an action names one (`to`, `by`): "self" the rule's holder; "source" the use's
 * user; "target" the one target the event is about (nobody, with a warning, at an event about no one target); "targets",
 * "hitTargets", "missedTargets", "failedSaves", "saveTargets" the use's; "origin" whoever applied the rule's effect;
 * "creature" the creature the event is about; "taker" who takes an action rule; "inside" the creatures inside the
 * holder; "choices.<id>" those a choice of targets picked.
 */
export declare function actorsFor(spec: unknown, run: ActionRun, fallback: "self" | "target"): Actor.Implementation[];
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
export declare function registerUseEvents(): void;
