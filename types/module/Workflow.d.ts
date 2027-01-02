import type { LedgerSnapshot } from "./services/economy/ledger.js";
import type { UseConsume } from "./lib/useConsume.js";
import { type ChainState, type UseSpec } from "./lib/chain.js";
import type { CardActionHandler } from "./activities/cardActions.js";
import type { RangeCheckResult } from "./services/range/service.js";
import { type FixedDice } from "./lib/fixedDice.js";
import { type StepContext } from "./steps/steps.js";
import type { RollTarget } from "./services/rollRequests/types.js";
import { PendingSaves } from "./services/rollRequests/pending.js";
import { type AssembledSteps, type StepChangeInput } from "./steps/assembly.js";
import { TeleportOption } from "./activities/teleport.js";
import { TokenDocumentSet } from "./lib/tokenDocumentSet.js";
import { AddedActivity, type AddedOptions } from "./lib/addedActivities.js";
import type { TagSnapshot } from "./lib/tags.js";
import { type ChoiceValue } from "./lib/choices.js";
import { type WaitChoiceSpec } from "./lib/playerWaits.js";
import { type ReactionResult, getOrCreateTokenForActor, type TriggerFacts } from "./utils.js";
import { type OnUseTable } from "./lib/onUseTable.js";
import { type DamageContribution as ServiceDamageContribution } from "./services/damageContributions/service.js";
import { type CompletionPass } from "./steps/stepHooks.js";
import { type BonusCandidate, type OfferedBonus, type RollBonusQuery } from "./services/rollBonuses/service.js";
import { type MidiCardSection, type SectionName } from "./ChatClasses/UsageCardMessage.js";
import { Activity, ActivitySave, ActivityCheck, DamageDescription, DamageListEntry, TokenOrDocument, DND5ETargetDescriptor, CombinedTargetDescriptor, QueueSaveRollOptions, SaveDetails, ProcessTargetSaveContext, RollProcessConfig, RollDialogConfig } from "../globals.js";
import { AnyMutableObject, AnyObject, EmptyObject, InexactPartial } from "fvtt-types/utils";
import Token = foundry.canvas.placeables.Token;
import { DamageRules, mergeDamageRules } from "./lib/damageRules.js";
import { RollModifierTracker, type AdvantageAttributionMap, type AdvantageAttributionType } from "./lib/RollModifierTracker.js";
export declare const shiftOnlyEvent: {
    shiftKey: boolean;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    type: string;
};
/** Sentinel value for attackTotal before any attack roll has been made. */
export declare const minAttackTotal = -100;
export type AttributionType = AdvantageAttributionType;
export type AttributionMap = Partial<Record<AttributionType, Record<string, string>>>;
export interface AttributionEntry {
    type: AttributionType;
    /** Source identifier (e.g., "invisible", "flanking", "magicResistance") */
    source: string;
    /** Human-readable display name for tooltips */
    displayName: string;
}
export interface DamageDescriptionObject extends Omit<DamageDescription, 'properties'> {
    properties: string[];
}
export declare function damageDetailToObject(damageDetail?: DamageDescription[]): DamageDescriptionObject[];
type DamageBonusMacroSingleResult = {
    damageRoll?: string;
    flavor?: string;
    damageType?: string;
};
type DamageBonusMacroResult = DamageBonusMacroSingleResult[] | DamageBonusMacroSingleResult;
/** Where a step goes: a step id (`"midi-qol.WaitForSaves"`), or for old callers a state method */
export type WorkflowState = undefined | string | StateMethod;
/** A step's `WorkflowState_<name>` method */
export type StateMethod = () => Promise<WorkflowState>;
/** What a suspended workflow is woken by (Workflow#resume) */
export type WorkflowEvent = "attackRolled" | "damageRolled" | "noDamage" | "utilityRolled";
export type WorkflowOutcome = "ok" | "allMissed" | "invalid" | "split" | "manualSaves" | "cancelled" | "aborted" | "failed";
/** A step a use ran (its trace) */
export interface TraceStep {
    step: string;
    /** The step it went on to (midi-qol.Suspend while it waits) */
    next?: string;
    at: number;
    ms: number;
    /** The step changes that acted on it, with who made them */
    changes?: {
        kind: string;
        step: string;
        source?: string;
        layer: string;
    }[];
}
/** A reason the attack roll shows: flanking, a target-granted bonus, or a roll bonus added to the formula (rollBonuses preRoll) */
export interface AttackModifier {
    kind: "flanking" | "flanked" | "granted" | "bonus";
    label: string;
    value?: string;
    advantage?: boolean;
    disadvantage?: boolean;
    /** The image shown for it (a contributor's); else one by kind */
    img?: string;
}
/** What midi's step modules (workflowSteps/) use of a workflow's internals. Not part of MidiQOL's API. */
export interface WorkflowStepHost {
    damageButtonText(): string;
    setOtherConsumption(consumed: object | false, scaling?: number | false): void;
    targetsUpdate(): Record<string, unknown>;
    fileFinished(): void;
}
export declare function workflowStepHost(workflow: Workflow): WorkflowStepHost;
/** A use held for the GM at a hold point (lib/holds.ts) */
export interface UseHold {
    /** "attack" | "saves" | "damage" | "effects" */
    point: string;
    /** "gm": the GM's hold; "confirm": the Confirm Roll Button's (the player may release it when the setting allows) */
    kind: string;
    /** When it was held (ms) */
    since: number;
    /** What the hold keeps (a deferred use: the concentration it holds) */
    data?: Record<string, unknown>;
}
/** The GM's change to one target's outcome at a hold */
export interface GmTargetEdit {
    /** The target's TokenDocument uuid */
    uuid: string;
    hit?: boolean;
    saved?: boolean;
    /** Damage this target takes: scaled by `multiplier`, then `amount` added (negative reduces) */
    multiplier?: number;
    amount?: number;
}
/**
 * The GM's changes to a use's outcome at a hold. A list per target, not an object keyed by uuid: a card update
 * reads the dots in a key as a path
 */
export interface GmEdits {
    critical?: boolean;
    targets?: GmTargetEdit[];
}
/** A redirection of the use (lib/entries/redirection.ts) */
export interface UseRedirection {
    /** TokenDocument uuids: the target redirected, and the new one (none: dropped, or at a hit, missed) */
    from: string;
    to?: string;
    /** What did it (the entry's label) */
    label: string;
    /** The event it happened at */
    at: string;
}
/**
 * A card roll button's handler, for anyone who may press it: pressed on another user's card whose use waits for that
 * roll, the roll is that use's (Workflow.askAuthorToRoll); otherwise the handler runs as it always did.
 */
export declare function authorRolls(kind: "attack" | "damage" | "utility", mode: string, handler: CardActionHandler): CardActionHandler;
/**
 * One use of an activity as midi runs it: its targets, rolls, saves, damage and effects, taken through the steps of its
 * flow, with its chat card recording its state.
 */
export declare class Workflow {
    #private;
    WorkflowState_Suspend: StateMethod;
    WorkflowState_NoAction: StateMethod;
    WorkflowState_Start: StateMethod;
    WorkflowState_AwaitTemplate: StateMethod;
    WorkflowState_TemplatePlaced: StateMethod;
    WorkflowState_AoETargetConfirmation: StateMethod;
    WorkflowState_Choices: StateMethod;
    WorkflowState_RollTable: StateMethod;
    WorkflowState_ValidateRoll: StateMethod;
    WorkflowState_PreambleComplete: StateMethod;
    WorkflowState_WaitForAttackRoll: StateMethod;
    WorkflowState_AttackRollComplete: StateMethod;
    WorkflowState_WaitForDamageRoll: StateMethod;
    WorkflowState_ConfirmRoll: StateMethod;
    WorkflowState_RollConfirmed: StateMethod;
    WorkflowState_DamageRollStarted: StateMethod;
    WorkflowState_DamageRollComplete: StateMethod;
    WorkflowState_WaitForUtilityRoll: StateMethod;
    WorkflowState_UtilityRollComplete: StateMethod;
    WorkflowState_WaitForSaves: StateMethod;
    WorkflowState_SavesComplete: StateMethod;
    WorkflowState_AllRollsComplete: StateMethod;
    WorkflowState_ApplyDynamicEffects: StateMethod;
    WorkflowState_RollFinished: StateMethod;
    WorkflowState_Cleanup: StateMethod;
    WorkflowState_Completed: StateMethod;
    WorkflowState_Abort: StateMethod;
    WorkflowState_Cancel: StateMethod;
    /** The workflows in memory, by id: a new Map on each read (one that has been collected is rebuilt by getWorkflow) */
    static get workflows(): Map<string, Workflow>;
    /**
     * Whether a workflow is filed weakly (finished, or Use Weak References), for tests
     * @param id the workflow's id
     */
    static heldWeakly(id: string): boolean;
    static clearWorkflows(): void;
    /**
     * Removed this session (removeWorkflow): its card may stay, but the use is not rebuilt or waited on
     * @param id the workflow's id
     */
    static wasRemoved(id: string | null | undefined): boolean;
    static addWorkflow(workflow: Workflow): void;
    static setUse(activity: Activity, workflow: Workflow): void;
    /**
     * The workflow of the use `activity` belongs to: the activity a use's hooks and macros are given (midi's or dnd5e's
     * copy for that use). For a use before its card exists, on the client running it; after that, getWorkflow(cardUuid).
     * @param activity the use's own copy of the activity; none finds nothing
     */
    static workflowFor(activity: Activity | undefined | null): Workflow | undefined;
    /**
     * The use a template of `activity` is placed for: its workflow's id (its card's uuid) and card
     * @param activity the use's own copy of the activity
     */
    static templateWorkflowFlags(activity: Activity): {
        workflowId?: string;
        itemCardUuid?: string;
    };
    /**
     * This user's use of `activity` stopped for that roll, the most recent if several: a roll started without a use (a
     * sheet button, a macro, another module) is its roll, as the card's button would make it (attack, damage and utility
     * alike). Matched before the roll, so midi's advantage, bonuses, ammunition
     * and pre-roll macros apply. Not while a roll dialog is open for the actor: that roll is already under way.
     * @param activity the activity being rolled, matched by uuid
     * @param kind which roll the use must be waiting for
     */
    static awaitingRoll(activity: {
        uuid?: string | null;
    }, kind: "attack" | "damage" | "utility"): Workflow | undefined;
    /**
     * The item's workflow that is executing now (a macro inside its use), the most recently filed if several
     * @param item the item whose use is looked for, matched by uuid
     */
    static runningFor(item: Item.Implementation): Workflow | undefined;
    /**
     * The usage card of the actor's workflow that is executing now, if any: an item use started from inside it (a macro
     * spending a resource item, a triggered activity) belongs to that card. The most recently added one wins.
     * @param actor the actor whose executing workflow is looked for, matched by uuid
     */
    static executingCardFor(actor: Actor.Implementation): ChatMessage.Implementation | undefined;
    /**
     * Delete an aborted workflow's card. Usage cards of other workflows linked to it (a nested use that is the real
     * result, e.g. CPR's grapple handing off to CAT) are moved to the card's own origin first, so they survive the
     * linked-card cascade.
     * @param card the aborted workflow's usage card; none does nothing
     */
    static deleteAbortedCard(card: ChatMessage.Implementation | undefined): Promise<void>;
    /**
     * Count the workflow as executing while `fn` runs: a roll from a card button happens outside performState.
     * @param fn the work to run, with the use's fixed dice; its result is returned
     */
    whileExecuting<T>(fn: () => Promise<T>): Promise<T>;
    static dropReadOnlyCopy(id: string | null): void;
    /**
     * The workflow of a card: the one in memory, for any user. Otherwise for the card's author the live workflow rebuilt
     * from the card; for another user a read-only copy rebuilt from the card: it does not run or write, and is never
     * updated: when the card changes it is discarded, and the next call builds a new one. With `readOnly` false another
     * user gets a live rebuild, which runs and writes the card alongside the author's (warned). A use before its card
     * exists: Workflow.workflowFor(activity).
     * @param id the workflow's id: its card's uuid
     * @param readOnly false gives another user's card a live rebuild instead of a read-only copy
     */
    static getWorkflow(id?: string | null, readOnly?: boolean): Workflow | undefined;
    /**
     * A card's workflow to read: the one in memory, else a read-only copy (whoever the author, ended or not)
     * @param id the card's uuid
     */
    static cardView(id: string): Workflow | undefined;
    /**
     * The workflow a card's damage button rolls for: the one in memory, else for a completed use a read-only copy (its
     * re-roll reads it). False while that workflow is running, after saying so.
     * @param message the usage card the button is on
     */
    static forDamageButton(message: ChatMessage.Implementation | undefined): Workflow | undefined | false;
    /**
     * Damage rolled again for a completed use, as dnd5e rolls another damage message: a damage-only workflow on its own
     * card, with the use's targets, hits and saves, and its own undo; the use and its card are left as they are.
     * @param first the completed use's workflow
     * @param activity the activity whose damage is rolled
     * @param config dnd5e's damage roll config; its `event` becomes the new workflow's
     * @param dialog dnd5e's roll dialog config, passed to rollDamage
     * @param message dnd5e's roll message config, passed to rollDamage
     */
    static rerollDamage(first: Workflow, activity: Activity, config: Record<string, any>, dialog: Record<string, any>, message: Record<string, any>): Promise<void | Roll<EmptyObject>[]>;
    /**
     * midi's own lookup: the workflow in memory, or rebuilt from its card for the card's author; never a read-only copy
     * @param id the workflow's id: its card's uuid
     */
    static findWorkflow(id?: string | null): Workflow | undefined;
    /** @deprecated workflows are not found by activity uuid: Workflow.workflowFor(activity) during a use, getWorkflow(cardUuid) after */
    static getWorkflowByActivityUuid(_activityUuid?: string): Workflow | undefined;
    static deleteWorkflow(id: string | null): void;
    /**
     * The workflow of a card, rebuilt from it after a reload. Only for the card's author, whose client ran the workflow
     * (elsewhere it would be a second copy of one still running), unless `readOnly` (a copy that does not run or write) or
     * `anyAuthor` (a live second copy: getWorkflow warns). Never one removed this session. Only workflow classes built like
     * Workflow itself.
     * @param chatCardUuid the usage card's uuid
     * @param options `readOnly`: a copy for any user that does not run or write; `anyAuthor`: a live copy for a user who is not the author
     */
    static fromChatCardUuid(chatCardUuid: string, options?: {
        readOnly?: boolean;
        anyAuthor?: boolean;
    }): Workflow | undefined;
    /**
     * A change to a card; `workflow.chatCard` includes it at once. During a run the use's card (its own, or the one it
     * adds to) is written where a result is shown, a person is waited on and as the run ends; outside one (a card button,
     * the hub's answer), or for another card, nothing else will, so it is written now and waited for.
     */
    performThrottledUpdate(chatCard: ChatMessage.Implementation, updates: ChatMessage.UpdateData): Promise<void>;
    /** The card's changes so far written now: a person or another client is about to look at it */
    flushCardWrites(): Promise<void>;
    /**
     * Write one section of the card (system.midi.sections), with the workflow's rolls
     * @param name the section's name
     * @param section the section's new content
     * @param extraUpdates other card updates written in the same update
     */
    setCardSection(name: SectionName, section: MidiCardSection, extraUpdates?: Record<string, unknown>): Promise<void>;
    get itemCardUuid(): string | undefined;
    set itemCardUuid(uuid: string | null | undefined);
    /** A copy of another user's workflow (getWorkflow): it does not run or write the card */
    readOnly: boolean;
    /** A workflow keeps its state on its own card, the one it is registered under; never on another workflow's card */
    get ownsCard(): boolean;
    /** The targets roll a defence instead of the attack being checked against AC (ActiveDefenceWorkflow) */
    get useActiveDefence(): boolean;
    get actor(): Actor.Implementation;
    /** @deprecated the same flag as `aborted` */
    get abort(): boolean;
    set abort(value: boolean | undefined);
    token: Token.Implementation | undefined;
    get workflowOptions(): WorkflowOptions;
    set workflowOptions(given: WorkflowOptions);
    /**
     * Call the use a critical or a fumble, whatever its roll: the attack's (every target's), or the damage's of a use
     * with no attack roll (a rider started by a critical hit)
     * @param as which: critical, fumble
     */
    callAs(as: {
        critical?: boolean;
        fumble?: boolean;
    }): void;
    get needItemCard(): boolean;
    get activity(): Activity;
    set activity(activity: Activity);
    /**
     * The activity a card button runs for this use. A button runs the activity dnd5e finds from the card, the original:
     * when it is the workflow's own activity (same uuid), the workflow's copy is kept and run (a macro's modified copy
     * stays the use's); another activity becomes the workflow's.
     * @param activity the activity dnd5e found from the card
     */
    activityFor<T extends Activity>(activity: T): T;
    get item(): Item.Implementation;
    set item(item: Item.Implementation);
    get speaker(): ChatMessage.SpeakerData;
    set speaker(speaker: ChatMessage.SpeakerData);
    get attackingToken(): Token | undefined;
    get attackingTokenDocument(): TokenDocument.Implementation | undefined;
    get tokenUuid(): string | null | undefined;
    /** The using token's TokenDocument: what the workflow's token sets hold (workflow.token stays the placeable) */
    get tokenDocument(): TokenDocument.Implementation | undefined;
    get targets(): TokenDocumentSet;
    set targets(targets: Set<TokenOrDocument>);
    /** The targets that see / sense the actor; `tokenCanSee` / `tokenCanSense`: the targets the actor sees / senses */
    targetsCanSee: Set<Token.Implementation>;
    targetsCanSense: Set<Token.Implementation>;
    tokenCanSee: Set<Token.Implementation>;
    tokenCanSense: Set<Token.Implementation>;
    /** The use's templates (regions): replace the array to change it, a change in place isn't stored */
    get templateUuids(): string[];
    /**
     * The use's choices (lib/choices.ts) by id: those the Choices step stored, and dnd5e's own damage type pick
     * (`damageType`, read from the rolls) unless the activity declares a choice of that id
     */
    get choices(): Record<string, ChoiceValue>;
    setChoice(id: string, value: ChoiceValue): void;
    /**
     * The choices of the cast this use is part of that go with it (choose.keep: Careful Spell's protected creatures), by
     * rule id: those the use that launched it gave it, and its own. A use it launches is given them; a new cast has none
     */
    get castChoices(): Record<string, unknown>;
    setCastChoice(id: string, value: unknown): void;
    /** Where the use is held for the GM (lib/holds.ts), stored on its card; undefined when it isn't */
    get hold(): UseHold | undefined;
    set hold(hold: UseHold | undefined);
    /** The hold points released (the hold step, run again, goes on) */
    get holdsReleased(): readonly string[];
    releaseHoldPoint(point: string): void;
    /** The GM's changes to the outcome (lib/holds.ts) */
    get gmEdits(): GmEdits;
    set gmEdits(edits: GmEdits);
    /** The use's redirections, in order: a target replaced by another (`to`), or dropped / missed (`to` absent) */
    get redirections(): readonly UseRedirection[];
    /**
     * `from` is replaced by `to` in the use (dropped from it when absent), and the change recorded
     * @param from the target redirected away from
     * @param to the new target; none drops `from`
     * @param record the redirection's `label` (what did it) and `at` (the event)
     */
    redirect(from: TokenDocument.Implementation, to: TokenDocument.Implementation | undefined, record: Omit<UseRedirection, "from" | "to">): void;
    /**
     * A redirection recorded without changing the targets (a hit turned into a miss: Mirror Image's duplicate)
     * @param record the redirection, appended to the use's list
     */
    noteRedirection(record: UseRedirection): void;
    /**
     * The use has no further effect on these creatures: dropped from its targets (redirect), the card noting why
     * @param targets the creatures
     * @param label what did it: the note's reason and the redirection's label
     * @param at the point it happened at
     */
    dropTargets(targets: readonly TokenDocument.Implementation[], label: string, at: string): Promise<void>;
    /** Dropped from the use (dropTargets, a redirection to nobody): redirected away and no longer among its targets */
    isDropped(target: TokenDocument.Implementation): boolean;
    /**
     * The user's targets read again during the use (between rolls), keeping the use's redirections: a target dropped or
     * replaced stays out, its replacement stays in
     */
    rereadTargets(): Set<TokenOrDocument>;
    /** Snapshot tags fixed at the use's resolution (lib/tags.ts) */
    get tagSnapshots(): readonly TagSnapshot[];
    recordTagSnapshot(snapshot: TagSnapshot): void;
    set templateUuids(templateUuids: string[]);
    expectedTemplateCount: number;
    get templateUuid(): string;
    set templateUuid(templateUuid: string);
    get template(): MeasuredTemplateDocument.Implementation | RegionDocument.Implementation | undefined;
    set template(template: MeasuredTemplateDocument.Implementation | RegionDocument.Implementation | undefined);
    get templateId(): string | undefined;
    /** When the use started, the actor was a combatant (of any combat) */
    get inCombat(): boolean;
    set inCombat(inCombat: boolean);
    /** When the use started, it was the actor's turn in a started combat */
    get isTurn(): boolean;
    set isTurn(isTurn: boolean);
    AoO: boolean;
    /** Each target's damage record from the damage application */
    get damageList(): DamageListEntry[];
    set damageList(damageList: DamageListEntry[]);
    /** Each target's damage entries, one per list */
    get targetDamage(): Record<string, DamageListEntry[]> | undefined;
    set targetDamage(targetDamage: Record<string, DamageListEntry[]> | undefined);
    saveDisplayFlavor: string | undefined;
    get id(): string | undefined;
    /** The use's own key, from its start to its end: what to narrow a handler to (`about: { use: workflow.key }`) before its card, and so its id, exists */
    readonly key: string;
    /** Its key and every id it has had: what a handler narrowed to the use may have been given */
    get ids(): string[];
    set id(id: string | null | undefined);
    get uuid(): string;
    suspended: boolean;
    get currentStep(): string | undefined;
    /** The current step's method: compatible with comparing against `workflow.WorkflowState_<name>` */
    get currentAction(): StateMethod | undefined;
    set currentAction(currentAction: WorkflowState | string);
    /**
     * A step's id from a step id or a workflow state method (`this.WorkflowState_<name>`, as callers pass it)
     * @param state a step id, a state method or a state method's name
     */
    static stepIdOf(state: WorkflowState | string | undefined): string | undefined;
    /**
     * The method that runs a step on this workflow (its class's override, if it has one)
     * @param id the step's id
     */
    methodForStep(id: string | undefined): StateMethod | undefined;
    /** The flow this workflow follows (steps/flows.ts) */
    get flowId(): string;
    static flowId: string;
    /**
     * The state a workflow rebuilt from `card` waits in, worked out from the card: what has been placed, rolled and
     * confirmed. Undefined for a card with no workflow.
     * @param card the usage card
     */
    static cardResumePoint(card: ChatMessage.Implementation | undefined): string | undefined;
    /**
     * The attack's critical: against the target being checked while its hit is worked out, then against any target it hit
     * (the damage's, while damage is one roll for every target), else the roll's own. Setting it decides for every target.
     */
    get isCritical(): boolean;
    set isCritical(isCritical: boolean);
    /** The attack's fumble: against the target being checked, then against any target, else the roll's own */
    get isFumble(): boolean;
    set isFumble(isFumble: boolean);
    /** Whether the attack hit: a target hit, or with hits not checked the attack roll's own result */
    get isHit(): boolean;
    /** Whether the attack was a glancing blow on a target (Challenge Mode Armor: at least its EC, not above its AC) */
    get isHitEC(): boolean;
    /** A damage-only workflow's damage is its other damage (shown and stored as other damage), not its main damage */
    useOther: boolean;
    /** A damage roll on its own (rerollDamage, DamageOnlyWorkflow): targets, hits and saves given; no effects or use-level passes */
    get damageOnly(): boolean;
    set damageOnly(damageOnly: boolean);
    /** dnd5e 6.1's attacker ignore/downgrade rules from the use's damage rolls, applied to every target's damage */
    get damageRules(): DamageRules | undefined;
    /**
     * Add a damage roll's rules (`rollConfig.applicationOptions`) to the use's
     * @param applicationOptions the roll's `ignore` and `downgrade` rules
     */
    addDamageRules(applicationOptions: Parameters<typeof mergeDamageRules>[0]): void;
    /** The use's damage is rolled anew: its rules are that roll's, not an earlier roll's as well */
    clearDamageRules(): void;
    /** The attack's d20 result (-1 with no attack roll, or none counting as a d20) */
    get d20AttackRoll(): number;
    set d20AttackRoll(value: number);
    get hitTargets(): TokenDocumentSet;
    set hitTargets(hitTargets: Set<TokenOrDocument> | undefined);
    get hitTargetsEC(): TokenDocumentSet;
    set hitTargetsEC(hitTargetsEC: Set<TokenOrDocument> | undefined);
    /** The use's added activities, in order: those whose activity the use has */
    get addedActivities(): AddedActivity[];
    /**
     * A save per added activity: the use rolls one save (its own, else its first saving added activity's); every other
     * added activity with a save or check has it rolled here by the targets it applies to, each roll a row of a note in
     * the card's saves section (as a rule's save action is: lib/entries/rollNotes.ts), their owners asked through the
     * request core. Its damage and effects then follow its own results.
     */
    rollAddedSaves(): Promise<void>;
    /** The targets for whom an added activity's damage takes the place of the base damage part (settleBaseReplaced) */
    get baseReplaced(): string[];
    /**
     * Replace mode, once the other damage is rolled and each added activity's targets are known: for the targets a
     * replacing added activity's damage applies to, the base damage part is not dealt (the item's other parts and bonus
     * damage are, as dnd5e's own replacement by an ammunition's base damage leaves them). Kept on the card and noted on it.
     */
    settleBaseReplaced(): Promise<void>;
    /**
     * The use's own damage for a target: without the base damage part where an added activity's damage takes its place
     * @param token the target
     */
    damageDetailFor(token: TokenOrDocument): DamageDescription[];
    /**
     * One of the use's added activities, by id ("own", "ammunition", "added:<activity uuid>"); the own other activity's
     * for an id the use doesn't have
     * @param id its id
     */
    addedActivity(id: string): AddedActivity;
    /** The use's damage roll has rolled (or deferred) its added activities' damage: one added later rolls its own */
    otherDamageSettled: boolean;
    /**
     * Adds an activity to this use (lib/addedActivities.ts): its damage is rolled with the use's other damage, and its
     * use condition, save and effects apply to the use's targets. Nothing is spent here: its cost is the caller's.
     * @param activity the activity, of any of the actor's items
     * @param options its label, the level or scaling it is added at, "never" for no critical, `cast` for a spell cast by it
     * @returns the added activity (the one already there when added before)
     */
    addActivity(activity: Activity, options?: AddedOptions): Promise<AddedActivity | undefined>;
    get otherDamageMatches(): TokenDocumentSet | undefined;
    set otherDamageMatches(matches: Set<TokenOrDocument> | undefined);
    /** The targets the ammunition's damage applies to: hit targets passing its own use condition. */
    get ammunitionDamageMatches(): TokenDocumentSet | undefined;
    set ammunitionDamageMatches(matches: Set<TokenOrDocument> | undefined);
    /**
     * What a successful save does to each kind of damage, before Super Saver (applySaves adds that per damage entry).
     * One save is rolled per use: the other activity's and the ammunition's damage follow it only when it is their
     * own, else take it in full; with neither having it, other damage follows the activity's save as before.
     */
    damageSaveMultipliers(): {
        defaultDamage: number;
        bonusDamage: number;
        otherDamage: number;
        ammunition: number;
    };
    /**
     * What a successful save does to an added activity's damage: the use's one save halves (or whatever it does to) its
     * damage only when the save is its own; with no added activity having one, as the activity's save does
     * @param added the added activity
     */
    addedSaveMultiplier(added: AddedActivity): number;
    /**
     * A target's other damage: the other activity's where its condition matched the target, the ammunition's where the
     * ammunition's did, each with its own save multiplier.
     * @param token the target
     */
    otherDamageFor(token: TokenOrDocument): DamageDescription[];
    /** Drop the other activity's damage (its use was declined), keeping the ammunition's. */
    dropOtherActivityDamage(): void;
    get attackRoll(): Roll | undefined;
    set attackRoll(attackRoll: Roll | undefined);
    /** The value the attack's d20 counts as (a minimum or maximum applied) */
    get diceRoll(): number;
    set diceRoll(value: number);
    get attackTotal(): number;
    set attackTotal(value: number);
    get attackRollCount(): number;
    set attackRollCount(attackRollCount: number);
    get attackRollModifierTracker(): RollModifierTracker;
    /** Alias for attackRollModifierTracker */
    get tracker(): RollModifierTracker;
    /** Whether the attack is a critical against this target (its grants, threshold and the rules applied) */
    criticalAgainst(target: TokenOrDocument | string): boolean;
    /** Whether the attack is a fumble against this target */
    fumbleAgainst(target: TokenOrDocument | string): boolean;
    /** The attack's outcome against a target: hit (against AC, EC), critical, fumble, and what decided its critical/fumble */
    outcomeFor(target: TokenOrDocument | string): {
        hit: boolean;
        hitEC: boolean;
        critical: boolean;
        fumble: boolean;
        attribution: AdvantageAttributionMap;
    };
    /** Each target's critical and fumble forgotten, to be decided again (an active defence's rolls decide them) */
    protected resetAttackOutcomes(): void;
    /** The target whose hit a subclass is working out (undefined when done): the use's critical is its own meanwhile */
    protected setCheckingTarget(uuid: string | undefined): void;
    /** A subclass's decision of the critical and fumble against one target (an active defence roll) */
    protected decideForTarget(uuid: string, outcome: {
        critical: boolean;
        fumble: boolean;
    }, source: string, label: string): void;
    /** The targets the attack is a critical against, as last decided */
    get criticalHits(): TokenDocumentSet;
    /** The targets the attack is a fumble against, as last decided */
    get fumbleAttacks(): TokenDocumentSet;
    /** Effective advantage / disadvantage: true, false when suppressed, undefined with no sources */
    get advantage(): boolean | undefined;
    get disadvantage(): boolean | undefined;
    /**
     * Backward compatibility setters. `true` adds one source, `false` clears the side's sources (suppression is
     * kept), `undefined` resets the whole advantage state.
     */
    set advantage(value: boolean | undefined);
    set disadvantage(value: boolean | undefined);
    get noAdvantage(): boolean;
    set noAdvantage(value: boolean | undefined);
    get noDisadvantage(): boolean;
    set noDisadvantage(value: boolean | undefined);
    get targetDescriptors(): Array<CombinedTargetDescriptor> | undefined;
    set targetDescriptors(targetDescriptors: Array<DND5ETargetDescriptor>);
    /** @deprecated since 14.20.0: never set by midi. Setting it warns; rolls/damage.ts still reads it until 14.21.0 */
    get noAutoAttack(): boolean | undefined;
    set noAutoAttack(value: boolean | undefined);
    hitDisplayData: Record<string, {
        ac?: number;
        acClass: string;
        acDisplay?: string;
        acTooltip?: string;
        actorUuid?: string | null;
        attackBonus?: number;
        attackTotal?: number;
        attackType?: string;
        baseAc?: number;
        acIcons?: Array<{
            img?: string;
            icon?: string;
            tooltip?: string;
            cssClass: string;
            useDnd5eIcon?: boolean;
        }>;
        gmName: string;
        hitClass: string;
        hitResultNumeric?: string;
        hitString?: string;
        hitStyle?: string;
        hitSymbol?: string;
        img: string;
        isHit: boolean;
        targetClass: string;
        showAC: boolean;
        target: TokenOrDocument;
        uuid: string;
    }> | undefined;
    saveDisplayData: {
        gmName: string;
        img: string;
        targetClass: string;
        target: TokenOrDocument;
        saveSymbol: string;
        saveTotalClass: string;
        saveToolTipClass?: string;
        rollTotal: string;
        rollDetail: string;
        rollHTML: string;
        id: string;
        adv?: boolean;
        modifierTracker?: RollModifierTracker;
        attributionTooltip?: string;
        hasAttribution?: boolean;
        coverLabel?: string;
        saveTooltip?: string;
        saveClass: string;
    }[] | undefined;
    get utilityRoll(): Roll | undefined;
    set utilityRoll(roll: Roll | undefined);
    get damageRoll(): Roll | undefined;
    set damageRoll(roll: Roll | undefined);
    set bonusDamageRoll(roll: Roll | undefined);
    get bonusDamageRoll(): Roll | undefined;
    get otherDamageRoll(): Roll | undefined;
    set otherDamageRoll(roll: Roll | undefined);
    get otherActivity(): Activity | null | undefined;
    /**
     * The other activity if there is one, otherwise the ammunition's. Used where the question is
     * "does the extra activity have a save/check", which decides how otherEffectTargets is derived —
     * ammunition effects share that collection, so its save must count when the item has no other
     * activity of its own.
     */
    get otherActivityOrAmmunition(): any;
    /**
     * Check if an activity has a valid save configuration (save with abilities, or check with ability/associated)
     */
    protected hasValidSaveOrCheck(activity: Activity | null | undefined): boolean;
    get activityHasSave(): boolean;
    get saveActivity(): Activity | undefined;
    /** The save behind the other damage: the item's own other activity's, else the ammunition's. */
    get otherSaveActivity(): Activity | undefined;
    get saveActivityDetails(): ActivitySave | ActivityCheck | undefined;
    get saveItem(): Item<import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "weapon" | "equipment" | "consumable" | "tool" | "loot" | "renown" | "race" | "background" | "class" | "subclass" | "spell" | "feat" | "container" | "backpack" | "facility">;
    /** The card's rolls */
    get rolls(): Roll[];
    get damageRolls(): Roll[];
    set damageRolls(damageRolls: Roll[]);
    get bonusDamageRolls(): Roll[] | undefined;
    set bonusDamageRolls(bonusDamageRolls: Roll[] | undefined);
    get otherDamageRolls(): Roll[] | undefined;
    set otherDamageRolls(otherDamageRolls: Roll[] | undefined);
    get utilityRolls(): Roll[];
    set utilityRolls(utilityRolls: Roll[] | undefined);
    get damageTotal(): number;
    set damageTotal(value: number);
    rawDamageDetail: DamageDescription[];
    rawOtherDamageDetail: DamageDescription[];
    rawBonusDamageDetail: DamageDescription[];
    damageDetail: DamageDescription[];
    otherDamageDetail: DamageDescription[];
    bonusDamageDetail: DamageDescription[];
    get damageRollCount(): number;
    set damageRollCount(damageRollCount: number);
    defaultDamageType: string;
    effectsAlreadyExpired: string[];
    /** @deprecated since 14.6.9: has no effect (use workflowOptions.autoRollDamage, or return false from preDamageRollConfig) */
    get noAutoDamage(): undefined;
    set noAutoDamage(_value: boolean | undefined);
    /**
     * Set when MidiActivityMixin suppressed dnd5e's concentration so it can be started after the
     * workflow's checks pass. Carries what Activity#use would have used. Cleared once begun.
     */
    get deferredConcentration(): {
        scaling?: number;
        end?: string;
    } | undefined;
    set deferredConcentration(deferred: {
        scaling?: number;
        end?: string;
    } | undefined);
    get saves(): TokenDocumentSet;
    set saves(saves: Set<TokenOrDocument> | undefined);
    get superSavers(): TokenDocumentSet;
    set superSavers(superSavers: Set<TokenOrDocument> | undefined);
    get semiSuperSavers(): TokenDocumentSet;
    set semiSuperSavers(semiSuperSavers: Set<TokenOrDocument> | undefined);
    get failedSaves(): TokenDocumentSet;
    set failedSaves(failedSaves: Set<TokenOrDocument> | undefined);
    get fumbleSaves(): TokenDocumentSet;
    set fumbleSaves(fumbleSaves: Set<TokenOrDocument> | undefined);
    get criticalSaves(): TokenDocumentSet;
    set criticalSaves(criticalSaves: Set<TokenOrDocument> | undefined);
    /** The targets whose save was rolled with advantage, from their save rows (a new set each read) */
    get advantageSaves(): TokenDocumentSet;
    /** @deprecated since 14.20.0: has no effect (read from each target's save) */
    set advantageSaves(_advantageSaves: Set<TokenOrDocument> | undefined);
    /** The targets whose save was rolled with disadvantage, from their save rows (a new set each read) */
    get disadvantageSaves(): TokenDocumentSet;
    /** @deprecated since 14.20.0: has no effect (read from each target's save) */
    set disadvantageSaves(_disadvantageSaves: Set<TokenOrDocument> | undefined);
    /** The actors (uuid) that took a reaction during this use: none is offered them again in it, in combat or not */
    reactedThisUse: Set<string>;
    /** The Choices step has run: areas placed before it wait for it (their first entries read the choices) */
    choicesAsked: boolean;
    /** The saves this use waits for, by token uuid (the rollRequests adapters' and the chat card's answers) */
    pendingSaves: PendingSaves;
    /**
     * The use's on-use macro lines (lib/onUseTable.ts): the item's, a blank name its own macro, then its actor's unless
     * the use's quiet profile leaves them out (which passes call them is runsMacros). As they were when first asked for
     */
    get useLines(): OnUseTable;
    /** The ammunition's lines, a blank name its ammunition activity's macro, else its own */
    get ammunitionLines(): OnUseTable;
    /** @deprecated since 14.20.0: on-use macro lines are read as rules; a read-only view of them until 14.22.0 */
    get onUseMacros(): OnUseTable | undefined;
    /** @deprecated since 14.20.0: a copy of the tracker's attribution as "${type}:${source}" strings */
    get attackAdvAttribution(): Set<string>;
    set attackAdvAttribution(_value: Set<string>);
    /** @deprecated since 14.20.0: the tracker's attribution (workflow.tracker.attribution) */
    get attackAttribution(): AttributionMap;
    /** Why each target's save had advantage, disadvantage or another modifier, by token uuid (a new map each read) */
    get saveAttribution(): Record<string, AttributionMap>;
    /** @deprecated since 14.20.0: has no effect (each target's save records its own) */
    set saveAttribution(_saveAttribution: Record<string, AttributionMap>);
    /** A target's save as processed: its total, advantage mode and why, cover, and whether it saved */
    saveOutcomeFor(target: TokenOrDocument | string): {
        total?: number | null;
        mode?: number | null;
        attribution: AttributionMap;
        cover?: string;
        saved: boolean;
    } | undefined;
    /** @deprecated since 14.6.9: has no effect (each optional rule follows its own setting) */
    get noOptionalRules(): boolean | undefined;
    set noOptionalRules(_value: boolean | undefined);
    undoData: UndoData | undefined;
    get bonusDamageFlavor(): string;
    get chatCard(): ChatMessage.Implementation;
    get itemCardId(): string | undefined;
    get damageFlavor(): string;
    get itemId(): string;
    get needTemplate(): boolean;
    get itemUuid(): string | undefined;
    get otherDamageFlavor(): string;
    get useCondition(): string;
    get effectActivationCondition(): string;
    get hasSave(): boolean;
    get otherUseCondition(): string | undefined;
    get otherEffectActivationCondition(): string | undefined;
    get shouldRollDamage(): boolean;
    /** The id of the concentration effect this use began, from the usage card. */
    get concentrationId(): string | undefined;
    get spellLevel(): number;
    get workflowType(): string;
    setTargets(targets: Set<TokenOrDocument>): void;
    ammunition: Item.Implementation | undefined;
    /** An activity carried by the loaded ammunition. Independent of otherActivity — both can run. */
    ammunitionActivity: any | undefined;
    systemCard: boolean | undefined;
    aborted: boolean;
    /** What the economy ledger charged for this use (chargeUse): handed back if the use is aborted */
    chargedCost?: Record<string, number>;
    /** What the use spends, as it started (lib/useConsume.ts): the economy checks and the charge read it */
    consume?: UseConsume;
    /** Why the use failed (Workflow#fail): it stopped as an abort does, its card kept and marked with this */
    failure: {
        reason: string;
    } | undefined;
    workflowName: string | undefined;
    forceApplyEffects: boolean;
    /** How the use ended up, for the stages after it: "ok" unless one of the genuine early exits or every target missed */
    outcome: WorkflowOutcome;
    longRangeAttack: boolean | undefined;
    get preSelectedTargets(): TokenDocumentSet;
    set preSelectedTargets(tokens: Set<TokenOrDocument>);
    postSummonHookId: number | undefined;
    summonedCreatures: TokenDocument.Implementation[] | undefined;
    transformedActorUuids: string[] | undefined;
    /** A teleport activity's moves: dnd5e's TeleportMovementResult list (token, plan, moved). */
    teleportResults: {
        token: Token.Implementation;
        plan: unknown;
        moved: boolean;
    }[] | undefined;
    transformedActors: Actor.Implementation[] | undefined;
    saveResults: Roll[] | undefined;
    stateTransitionCount: number | undefined;
    /** Running performState calls: above 0 while the workflow executes, 0 when it is paused, finished or failed. */
    executingStates: number;
    maxTransitionCount: number;
    selfTargeted: boolean | undefined;
    workflowStartTime: number | undefined;
    /** Targets from an emanation with no template */
    get rangeTargeting(): boolean;
    /** Targets from a template that auto-targets */
    get tempTargetConfirmation(): boolean;
    whisperAttackCard: boolean | undefined;
    get effectTargets(): TokenDocumentSet | undefined;
    set effectTargets(tokens: Set<TokenOrDocument> | undefined);
    otherDamageConfig: RollProcessConfig | undefined;
    otherDamageDialog: RollDialogConfig | undefined;
    activationMatches: TokenDocumentSet | undefined;
    activationFails: TokenDocumentSet | undefined;
    get otherActivationMatches(): TokenDocumentSet | undefined;
    set otherActivationMatches(tokens: TokenDocumentSet | undefined);
    get otherActivationFails(): TokenDocumentSet | undefined;
    set otherActivationFails(tokens: TokenDocumentSet | undefined);
    get otherEffectTargets(): TokenDocumentSet | undefined;
    set otherEffectTargets(tokens: Set<TokenOrDocument> | undefined);
    get effectTargetsOnSave(): TokenDocumentSet | undefined;
    set effectTargetsOnSave(tokens: Set<TokenOrDocument> | undefined);
    get otherEffectTargetsOnSave(): TokenDocumentSet | undefined;
    set otherEffectTargetsOnSave(tokens: Set<TokenOrDocument> | undefined);
    get otherDamageTotal(): number | undefined;
    set otherDamageTotal(value: number | undefined);
    get bonusDamageTotal(): number | undefined;
    set bonusDamageTotal(value: number | undefined);
    needsHitTargetsDisplayed: boolean;
    conditionData: any | undefined;
    /** The target whose granted attack bonus is already in the attack roll, so checkHits doesn't add it again. */
    grantedAttackBonusInRollUuid: string | null | undefined;
    /** The attack's advantage and disadvantage reasons that carry an image (rollModifiers contributors), shown on its roll */
    attackReasons: AttackModifier[];
    macroPass: string | undefined;
    tag: string | undefined;
    activeDefenceDC: number | undefined;
    /** What the damage calculation applied that the card shows, by token uuid (set once it has run) */
    midiTargetDetail: Record<string, {
        uncannyDodge?: unknown;
        uncannyDodgeIcon?: unknown;
    }> | undefined;
    /** Per-target SaveDetails for attribution tracking */
    targetSaveDetails: Record<string, SaveDetails> | undefined;
    /** Save rolls by target uuid, from targetSaveDetails */
    get tokenSaves(): Record<string, Roll> | undefined;
    /**
     * A target's save roll (a Token, TokenDocument or token uuid); undefined until it has rolled
     * @param token the target, or its token uuid
     */
    saveRoll(token: TokenOrDocument | string): Roll | undefined;
    saveDC: number | undefined;
    saveDetails: SaveDetails | undefined;
    damageItem: DamageListEntry | undefined;
    challengeModeScale: Record<string, number> | undefined;
    activeDefenceRolls: Record<string, Roll> | undefined;
    flavor: string | undefined;
    attackMode: string | undefined;
    itemUsesReaction: boolean | undefined;
    itemUsesBonusAction: boolean | undefined;
    /** The use options offered and paid (services/useOptions) */
    useOptions: import("./services/useOptions/registry.js").UseOptionsState | undefined;
    /** The bonus action and reaction checks, deferred until after dnd5e's usage dialog (useChecks.economyChecks) */
    deferredEconomy: {
        options: import("./activities/useChecks.js").EconomyCheckOptions;
        usage: import("../globals.js").ActivityUseConfiguration;
    } | undefined;
    /** The range check's answer (its attacking token a TokenDocument, as the range contract carries) */
    rangeDetails: RangeCheckResult | undefined;
    sequenceId?: string;
    targetACModifiers: Map<string, number>;
    rollOptions: WorkflowRollOptions;
    castData: {
        castLevel?: number;
        /** The applying save's DC, recorded on the effects the use applies (appliedCastData) */
        saveDC?: number;
    } | undefined;
    constructor(actor: Actor.Implementation | null, activity: Activity | null, speaker: ChatMessage.SpeakerData | null, targets: Set<TokenOrDocument> | TokenOrDocument[] | null, options?: WorkflowConstructorOptions);
    /** Each target's sight, as setupCanSeeSense decided it, on its record (a point-in-time fact) */
    recordSight(): void;
    someEventKeySet(): boolean | undefined;
    someAutoRollEventKeySet(): boolean | undefined;
    static removeItemCardButtons(itemCardUuid: string | null | undefined, { removeAllButtons, removeConfirmButtons, removeAllDnd5eButtons, removeDnd5eSaveButtons, finished }?: {
        removeAllButtons?: boolean | undefined;
        removeConfirmButtons?: boolean | undefined;
        removeAllDnd5eButtons?: boolean | undefined;
        removeDnd5eSaveButtons?: boolean | undefined;
        finished?: boolean | undefined;
    }): Promise<void>;
    static removeWorkflow(id: string | undefined): Promise<void>;
    static get stateTable(): Record<string, WorkflowState>;
    /**
     * The pre/post hooks and onUse passes of midi's engine-run steps (steps/steps.ts), as the item sheet lists them; not
     * the inline reaction steps, which fire none
     */
    static get stateHooks(): Record<string, string>;
    static get allHooks(): Record<string, string>;
    static get allMacroPasses(): Record<string, string>;
    callHooksForAction(prePost: ("pre" | "post"), action: WorkflowState | string): Promise<boolean | undefined>;
    callOnUseMacrosForAction(prePost: ("pre" | "post"), action: WorkflowState | string): Promise<(DamageBonusMacroResult | any)[]>;
    static nameForState(state: WorkflowState | string): string;
    nameForState(state: WorkflowState | string): string;
    /**
     * Wake a suspended workflow; without an event it re-runs the state it waits in
     * @param event what happened (a roll made, or no damage to roll): decides the next state
     */
    resume(event?: WorkflowEvent): Promise<void>;
    /** A step is awaiting a roll it started: the roll's resume is the step's answer */
    get inStepRoll(): boolean;
    /**
     * Start a roll and wait for it inside the step (an auto roll). The roll's resume(event) answers the step instead of
     * resuming the workflow; the step goes on to `stateAfter(event)`, or waits (Suspend) when the roll was cancelled.
     * @param roll starts the roll; awaited
     * @internal
     */
    rollInStep(roll: () => unknown): Promise<WorkflowState>;
    /**
     * Where a suspended workflow goes when `event` arrives: by the state it waits in, else that state again
     * @param event the roll made, or no damage to roll
     */
    stateAfter(event: WorkflowEvent): WorkflowState;
    /** @deprecated since 14.6.9: use resume(event) */
    unSuspend(context?: WorkflowContext): Promise<void>;
    /** The Choices step has stored the choices: the areas waiting for them get their behaviours */
    attachAreasAwaitingChoices(): Promise<void>;
    processPlacedTemplates(templates: (MeasuredTemplateDocument | RegionDocument)[], activity?: Activity): Promise<boolean>;
    /**
     * A person drives this use, so its template's targets are shown as the player's. Not a
     * use given its targets, one started by completeActivityUse or attack per target (a sequence), a trap or over-time.
     */
    get showsTargetsToUser(): boolean;
    /** The use's targets were worked out from its templates (auto-target), not left to the player's selection */
    templateTargetsComputed: boolean;
    /**
     * The template's targets are the use's, worked out directly; the player sees them only when they drive the use
     * @param activity the activity whose template targeting applies; the workflow's when omitted
     */
    selectAllTemplateTargets(activity?: Activity): void;
    setupTemplateCleanup(templateDocument: MeasuredTemplateDocument | RegionDocument.Implementation): Promise<boolean>;
    renderAttributionTooltip(): Promise<string>;
    /**
     * Run the workflow from `newState` (a step id or a state method) until it suspends or ends. On each move to a new
     * step: the old step's post pass and hook, then the new step's pre pass and hook (either can cancel or abort).
     * @param newState the step to start from: a step id or a state method
     */
    performState(newState: WorkflowState | string): Promise<void>;
    /** The current run has ended and its last card write landed (at once when none is running): its card is written */
    whenRunEnds(): Promise<void>;
    /**
     * This use's changes to its flow (steps/assembly.ts): the global changes whose `when` applies and its call's
     * (`workflowOptions.steps`), worked out when it first runs a step and stored on the card for a rebuild.
     */
    get assembledSteps(): AssembledSteps;
    /** The steps this use ran, in order (lib/useTrace.ts builds the whole trace from it and the outcome) */
    get trace(): readonly TraceStep[];
    /**
     * An inline step (a reaction trigger: steps.ts `inline`): `own` is what it does; the use's changes apply. Inserted
     * steps fire their pre/post hooks and passes; their results are ignored (no branching from here).
     * @param id the inline step's id
     * @param own the step's own work; its result is returned unless the step is removed
     * @param extra added to the context given to modules' steps
     */
    runInlineStep<T>(id: string, own: () => Promise<T>, extra?: Partial<StepContext>): Promise<T | undefined>;
    /**
     * Ask a trigger of this use's target with the use's own options (the named triggers: isTargeted, isCrit, isFumble; askReactionsStep decides whether anyone is asked)
     * @param target the target the trigger is about
     * @param triggerType the reaction trigger's name
     * @param triggeringRoll the roll that caused the trigger, if any
     * @param options `noProvokeReaction`: nobody is asked
     */
    askNamedReaction(target: TokenOrDocument, triggerType: string, triggeringRoll: Roll | null | undefined, options?: {
        noProvokeReaction?: boolean;
    }): Promise<ReactionResult>;
    /**
     * A reaction trigger: the reaction step for `triggerType` (REACTION_STEPS), whose default asks the target (doReactions)
     * @param target the creature the trigger is about: a token, or its uuid
     * @param triggerTokenUuid the uuid of the token that caused the trigger
     * @param triggeringRoll the roll that caused the trigger, if any
     * @param triggerType the reaction trigger's name
     * @param options passed to doReactions; `ownReactions: false` skips the target's own reactions
     */
    askReactionsStep(target: TokenOrDocument | string, triggerTokenUuid: string | null | undefined, triggeringRoll: Roll | null | undefined, triggerType: string, options?: any): Promise<ReactionResult>;
    get postAttackRollState(): WorkflowState;
    /**
     * The workflow waits for its player to roll (a card button, or the roll dialog auto-roll opened): let the GM roll for
     * them, with the choices the roll dialog offers. Not for a GM's own use.
     * @param kind the roll waited for: decides the choices the GM is given
     */
    waitOnPlayerRoll(kind: "attack" | "damage" | "utility"): void;
    /**
     * A roll dialog is opening for the player although the step expected the roll fast-forwarded (a thrown weapon's
     * attack mode, ammunition, a roll key, an activity forcing it, a choice of damage types): the GM sees the wait as
     * for any player roll. Called where each roll's dialog decision is final (rolls/attack, damage, formula). True when
     * it raised the wait: the roll then ends it once made (the step is not one that suspends for the roll, so the
     * use's next move doesn't).
     * @param kind the roll whose dialog is opening
     */
    ensureRollWait(kind: "attack" | "damage" | "utility"): boolean;
    /** The roll is made, or no longer expected: the wait is no longer shown. The use itself is unchanged. */
    endRollWait(): void;
    /**
     * Ends the roll waits of uses left unrolled: a deleted card, another use by the actor (not a turn change).
     * @param matches which waiting workflows' waits end; all of them when omitted
     */
    static endRollWaits(matches?: (workflow: Workflow) => boolean): void;
    /** Undone while running or waiting: the undo deals with its card (deletes or marks it) */
    get undone(): boolean;
    /**
     * On the client running it: the use was undone while still running or waiting (a roll not made, a save not rolled).
     * It stops: nothing more is rolled or applied for it, nobody is asked or waited for on its behalf, and the prompts it
     * opened close. Without this an undone use carried on (a pending save timed out and its damage was applied).
     * False when the use isn't in memory here or has already finished.
     * @param id the undone workflow's id: its card's uuid
     */
    static stopUndone(id: string): Promise<boolean>;
    /** The use is called off while it waits for a roll: cancelled as its card's cancel does, and its roll dialog closed */
    cancelWaitingUse(): Promise<void>;
    /**
     * A roll button pressed on another user's card (a GM on a player's): if that user's use of the card waits for the
     * roll, their client makes it, as the GM's choice on the player's wait does. A roll made here would be a second use
     * or a loose roll, and the author's use would wait for ever. For GMs and owners of the card's actor; false when the
     * author is away or their use isn't waiting for that roll (the caller goes on as before).
     * @param card the usage card whose button was pressed
     * @param kind the roll the button makes
     * @param mode the roll dialog button to press: normal, advantage, disadvantage or critical
     */
    static askAuthorToRoll(card: ChatMessage.Implementation | undefined | null, kind: "attack" | "damage" | "utility", mode: string): Promise<boolean>;
    /**
     * On the author's client: this client's use of the card, if it waits for that roll, makes it
     * @param options `cardUuid`: the usage card; `kind`: the roll to make; `mode`: the roll dialog button to press
     */
    static rollWaitingUse({ cardUuid, kind, mode }: {
        cardUuid: string;
        kind: "attack" | "damage" | "utility";
        mode: string;
    }): boolean;
    /**
     * Roll for the player as their roll dialog would: press its button when it is open, else roll without it.
     * @param kind the roll to make
     * @param mode the dialog button's action: normal, advantage, disadvantage or critical
     */
    rollForPlayer(kind: "attack" | "damage" | "utility", mode: string): Promise<void>;
    get healingAdjustedDamageTotal(): number | undefined;
    get healingAdjustedBonusDamageTotal(): number | undefined;
    get healingAdjustedOtherDamageTotal(): number | undefined;
    get saveTargetsDisplayed(): boolean | undefined;
    get allOtherEffectTargets(): TokenDocumentSet | undefined;
    /** The ammunition as it was when its last piece was spent and deleted (on the card); older cards' flag is still read */
    get spentAmmunitionData(): Item.CreateData | undefined;
    set spentAmmunitionData(data: Item.CreateData | undefined);
    /** The pieces of ammunition the use's attacks have spent (on the card) */
    get ammunitionSpent(): number;
    set ammunitionSpent(pieces: number);
    /** What the other activity's use consumed, false when declined or skipped, undefined until settled (on the card) */
    get otherConsumed(): object | false | undefined;
    /** The scaling the other activity was used at, when it was chosen */
    get otherScaling(): number | undefined;
    /**
     * The other activity's cost as a bonus of the use's damage roll (services/rollBonuses/otherActivityCost.ts): offered
     * while it is undecided, asked (not spent automatically), affordable, and the other activity applies to a target hit
     */
    otherCostBonus(): Promise<BonusCandidate | undefined>;
    /**
     * The other activity's cost, once the use hits: spent automatically where that is configured; else asked as a row of
     * the bonus prompt (with the damage roll's bonuses when it was offered there, else now by itself). False: not used.
     */
    checkOtherActivityConsumption(): Promise<boolean>;
    /** The targets each added activity's damage applies to, by its own use condition. */
    buildOtherDamageMatches(): Promise<void>;
    /**
     * The other damage roll deferred for the own other activity's cost
     * @param withoutOwn the own other activity is not used (declined, or it applies to no target): only the others' damage
     */
    rollDeferredOtherDamage(withoutOwn?: boolean): Promise<void>;
    /**
     * The activity and item, as dnd5e's concentration effect records them, for midi's caster-side template, summon and
     * transform effects (which, like it, keep the item as their origin).
     */
    casterEffectSource(): {
        activity: {
            type: string;
            id: string;
            uuid: string;
        };
        item: {
            type: import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "weapon" | "equipment" | "consumable" | "tool" | "loot" | "renown" | "race" | "background" | "class" | "subclass" | "spell" | "feat" | "container" | "backpack" | "facility";
            id: string;
            uuid: string;
        };
    };
    /**
     * A Convenient Effects effect's source, recorded as dnd5e and DAE record an applied effect's.
     * @param effectData the effect's data, changed in place
     * @param concentrationUuid the use's concentration effect, the origin when there is one
     */
    recordEffectOrigin(effectData: ActiveEffect.CreateData, concentrationUuid: string | undefined): void;
    /**
     * An activity's statuses (midiProperties.statuses) for `token`, applied as the condition itself and tied to
     * concentration as its effects are: those marked onSave, or the others.
     * @param activity the activity whose statuses are applied
     * @param token the target that gets them
     * @param onSave true applies the statuses marked onSave, false the others
     */
    applyActivityStatuses(activity: Activity | undefined, token: TokenOrDocument, onSave: boolean): Promise<void>;
    /** effectsSelectTargets has run: its target sets are set for the steps after it */
    effectTargetsSelected(): asserts this is this & {
        effectTargets: TokenDocumentSet;
        otherEffectTargets: TokenDocumentSet;
        effectTargetsOnSave: TokenDocumentSet;
        otherEffectTargetsOnSave: TokenDocumentSet;
    };
    /** Activation conditions per target: the activity's and each added activity's own */
    effectsMatchTargets(): Promise<void>;
    /** Which targets get the activity's and each added activity's effects (applied and on save) */
    effectsSelectTargets(): Promise<void>;
    /** False when effects are not applied: item effects off, or a preActiveEffects macro halted them */
    effectsMayApply(): Promise<boolean>;
    /**
     * The effects to apply: resolved from the activities' profiles, chosen, split between self and targets
     */
    effectsResolve(): Promise<{
        useCE: string;
        ceEffect: ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType> | null | undefined;
        ceTargetEffect: boolean | null | undefined;
        ceSelfEffect: boolean | null | undefined;
        main: {
            activity: Activity | undefined;
            added: AddedActivity | undefined;
            hasEffects: boolean;
            self: ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[];
            selfAlways: ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[];
            applied: ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[];
            onSave: ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[];
        };
        addedLanes: {
            added: AddedActivity;
            lane: Awaited<ReturnType<(activity: Activity | undefined | null, targets: TokenDocumentSet, isOtherActivity: boolean, added?: AddedActivity) => Promise<{
                activity: Activity | undefined;
                added: AddedActivity | undefined;
                hasEffects: boolean;
                self: ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[];
                selfAlways: ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[];
                applied: ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[];
                onSave: ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[];
            }>>>;
        }[];
    }>;
    /** The use's cast data with the save DC it applied with, when its activity has one */
    appliedCastData(): Workflow["castData"];
    /** What DAE is given with each application: metadata, the concentration origin and the roll context */
    effectsApplicationData(): {
        metaData: {
            flags: {
                dae: {
                    transfer: boolean;
                };
                "midi-qol": {
                    choices?: Record<string, ChoiceValue> | undefined;
                    castData: {
                        castLevel?: number;
                        /** The applying save's DC, recorded on the effects the use applies (appliedCastData) */
                        saveDC?: number;
                    } | undefined;
                };
            };
        };
        origin: string | undefined;
        doEffectsData: {
            damageTotal: number;
            damage: number;
            critical: boolean;
            fumble: boolean;
            itemCardUuid: string | undefined;
            metaData: {
                flags: {
                    dae: {
                        transfer: boolean;
                    };
                    "midi-qol": {
                        choices?: Record<string, ChoiceValue> | undefined;
                        castData: {
                            castLevel?: number;
                            /** The applying save's DC, recorded on the effects the use applies (appliedCastData) */
                            saveDC?: number;
                        } | undefined;
                    };
                };
            };
            selfEffects: string;
            spellLevel: number;
            concentrationUuid: string | undefined;
            toggleEffect: boolean | undefined;
            tokenUuid: string | null | undefined;
            actorUuid: string | null;
            whisper: boolean;
            workflowOptions: InexactPartial<{
                advantage: boolean;
                /** The generic action this use carries out (a generic action's id): its result is the action's to apply, not the item's rule's */
                genericAction: string;
                /** The use is already paid for (the action it carries out was a rule's `act`): it costs no action, bonus action or reaction */
                costPaid: boolean;
                /** A preview (MidiQOL.preview): the rules are asked as for a use that has not started; nothing rolls or writes */
                preview: boolean;
                /** Every die the use rolls shows this face (tests, examples): "min", "average", "max" or a position 0–1 in the die's range */
                fixedDice: FixedDice;
                /** The activity's choices, by id: not asked */
                choices: Record<string, ChoiceValue>;
                /** Remembered choices not used: their prompts are shown (the Ask again key held as the use started) */
                askRemembered: boolean;
                /** A chain of triggered uses so far (Trigger Activity with a chain limit: Chromatic Orb's leaps) */
                chain: import("./lib/chain.js").ChainState;
                /** The damage type a part with several types is rolled as, decided earlier (a region's cast): not asked */
                damageTypeChoice: string;
                /** What the area making this use depends on (the caster's concentration, else its duration effect): the effects the use applies depend on it too */
                areaDependsOn: string;
                /** The targets were chosen by an area (a region's rule): the activity's own target count and range don't apply */
                areaTargets: boolean;
                /** The choices of the cast this use is part of that go with it (choose.keep: Careful Spell's protected creatures), by rule id */
                castChoices: Record<string, unknown>;
                /** The use's presentation override ("none": no cues presented) */
                presentation: "none" | import("./lib/cues.js").Cue["presentation"];
                allowIncapacitated: boolean;
                /**
                 * Per-target attack splitting: true forces it on, false off; absent, the activity flag and the world setting decide.
                 * Nothing sets it; only activityHelpers.requiresTargetConfirmation reads it.
                 */
                attackPerTarget: boolean;
                /** Status, not control: this use is one iteration of a per-target attack (set by AttackActivity) */
                rollAttackPerTarget: boolean;
                /** One target's use of an attack per target: its index among `count`, and the ammunition the first chose. */
                attackSplit: {
                    index: number;
                    count: number;
                    ammunition?: string;
                };
                /** The attack and damage rolls' ability, in place of the activity's (the `use` action's `ability`: True Strike's) */
                attackAbility: string;
                attackMode: string;
                attackRollDSN: boolean;
                autoConsumeResource: string;
                autoFastAttack: boolean;
                autoRollAttack: boolean;
                autoRollDamage: string;
                chatMessage: boolean;
                damageRollDSN: boolean;
                disadvantage: boolean;
                event: AugmentedEvent;
                excludeTargets: string[];
                includeTargets: string[];
                fastForward: boolean;
                fastForwardAbility: boolean;
                fastForwardAttack: boolean;
                fastForwardDamage: boolean;
                fastForwardSet: boolean;
                forceCompletion: boolean;
                forceTemplateTargeting: boolean;
                formulaDSN: boolean;
                ignoreUserTargets: boolean;
                isCritical: boolean;
                /** The use was called as a fumble (midiOptions.isFumble) */
                isFumble: boolean;
                isMagicSave: boolean;
                isReaction: boolean;
                item: Item.Implementation;
                noConcentrationCheck: boolean;
                /** @deprecated quiet: "all" */
                noOnUseMacro: boolean;
                noProvokeReaction: boolean;
                noTargetOnUseMacro: boolean;
                noUseWarning: boolean;
                notBonusAction: boolean;
                /** The use isn't checked against the action already used this turn (Enforce actions) */
                notAction: boolean;
                notReaction: boolean;
                /** @deprecated quiet: "others" */
                onlyOnUseItemMacros: boolean;
                other: boolean;
                /** A use automation launched: the user's other automation stays out of it (lib/useCause.ts useQuiet) */
                quiet: string;
                parts: string[];
                rollToggle: boolean;
                rollType: string;
                saveItem: Item.Implementation;
                saveItemUuid: string;
                simulate: boolean;
                target: number;
                targetConfirmation: string;
                updateWorkflow: boolean;
                versatile: boolean;
                workflowName: string;
                castUsesReaction: boolean;
                /** This use's changes to its flow (steps/api.ts): the call layer, winning over modules' global changes */
                steps: StepChangeInput[];
                castUsesBonusAction: boolean;
                coverOrigin: {
                    x: number;
                    y: number;
                    elevation?: number;
                };
                templateUuid: string;
                preSelectedTargetUuids: string[];
                overTimeEffectUuid: string;
                /** An over-time effect's use (utils doOverTimeEffect); CAT reads it too */
                isOverTime: boolean;
                /** Launched by another use (a Then activity, a chain, an entry's `use`), not chosen: never a spell's casting */
                isTriggered: boolean;
                teleport: TeleportOption;
            }>;
            context: {
                damageComponents: {};
                damageTotal: number;
                damageApplied: number;
                otherDamage: number;
                bonusDamage: number;
                itemData: unknown;
                activity: unknown;
                flags: {
                    dnd5e: {
                        scaling: any;
                        spellLevel: any;
                    };
                };
                utilityRollTotal: number | undefined;
            };
        };
    };
    /**
     * Each target's effects and statuses: the activity's, each added activity's, and CE
     * @param fx effectsResolve's result: the effects to apply, by source
     * @param data effectsApplicationData's result; its `doEffectsData` gets each target's damage
     */
    applyTargetEffects(fx: Awaited<ReturnType<Workflow["effectsResolve"]>>, data: ReturnType<Workflow["effectsApplicationData"]>): Promise<void>;
    /**
     * Self effects: all of them when targets were affected, only "apply to self always" ones when not
     * @param fx effectsResolve's result: the effects to apply, by source
     * @param data effectsApplicationData's result; its `doEffectsData` is given to DAE
     */
    applySelfEffects(fx: Awaited<ReturnType<Workflow["effectsResolve"]>>, data: ReturnType<Workflow["effectsApplicationData"]>): Promise<ActiveEffect.Implementation[]>;
    /**
     * The Convenient Effects self effect
     * @param fx effectsResolve's result: the CE effect and how it is used
     * @param data effectsApplicationData's result: the metadata and origin the effect is added with
     * @param selfEffects the activity's self effects already applied (applySelfEffects)
     */
    applyCESelfEffect(fx: Awaited<ReturnType<Workflow["effectsResolve"]>>, data: ReturnType<Workflow["effectsApplicationData"]>, selfEffects: ActiveEffect.Implementation[]): Promise<void>;
    /**
     * The card's buttons removed as the workflow is finished. Only the card's own workflow finishes it: a damage-only
     * workflow adding to another use's card leaves that card alone.
     */
    completeCard(): Promise<void>;
    /**
     * Use another activity after this use (Trigger Activity, an entry's `use: "activity:<id>"`): at the targets `to`
     * names (or creatures near the one this use reached), rolled as `rollAs`, if `condition` holds (with the first
     * target as target). A chain limit lets it trigger again, itself included, never at a creature the chain took.
     * @param spec which activity to use, at whom, rolled as whom, and under what condition
     * @returns the use it ran, when it ran one
     */
    triggerActivity(spec: UseSpec): Promise<Workflow | undefined>;
    /**
     * The use fails (a Counterspell): it goes no further, as an abort, but its card stays, marked with `reason`, and what
     * dnd5e consumed for it is handed back (a countered spell's slot isn't expended). Takes effect at the end of the step
     * it is called in.
     * @param reason why it failed, recorded as the use's failure
     */
    fail(reason: string): Promise<void>;
    /**
     * Hand back what dnd5e consumed for this use: an abort deletes the card, where dnd5e keeps the consumption and its
     * Refund button. Idempotent: a workflow can reach more than one abort path.
     */
    refundConsumption(): Promise<void>;
    /**
     * Begin the concentration MidiActivityMixin deferred, once the use can no longer be cancelled.
     * Same order as Activity#use: begin, record it on the card, then end the one it replaces.
     */
    beginDeferredConcentration(): Promise<void>;
    /** For an activity with effects, every target shown as affected on the card */
    finishHitDisplay(): Promise<void>;
    /** Card progress: effects applied (Apply and Remove), all of the activity's templates placed */
    finishCardProgress(): Promise<void>;
    /**
     * Summoned creatures depend on the concentration, or on an effect lasting the activity's duration
     * @param selfTarget the caster's token: whether it is in combat decides how a made effect's duration is converted
     */
    finishSummonedCreatures(selfTarget: ReturnType<typeof getOrCreateTokenForActor> | Token.Implementation | undefined): Promise<void>;
    /**
     * Transformed actors are recorded on the concentration, or on an effect lasting the activity's duration
     * @param selfTarget the caster's token: whether it is in combat decides how a made effect's duration is converted
     */
    finishTransformations(selfTarget: ReturnType<typeof getOrCreateTokenForActor> | Token.Implementation | undefined): Promise<void>;
    /** Dead targets untargeted, and the action marked used on the actor's turn */
    finishTurnBookkeeping(): Promise<void>;
    initSaveResults(): void;
    checkAttackAdvantage(): Promise<void>;
    /**
     * A hit target's grants that decide the critical against it: grants.critical (.all, .<actionType>, .range) and
     * grants.noCritical. Every hit target without one given.
     * @param target the target hit
     */
    processCriticalFlags(target?: TokenDocument.Implementation): Promise<void>;
    /**
     * Parts added to a single-target attack roll before it is rolled, labelled so the roll shows them: a fixed
     * flanking bonus and the target's granted attack bonus (flags.midi-qol.grants.attack.bonus). With several
     * targets the granted bonus is added per target when hits are checked, as one roll can't carry it for some only.
     * `modifiers` are the reasons the attack roll's display shows (attackRollModifiers on the roll's options).
     */
    attackRollParts(): {
        parts: string[];
        modifiers: AttackModifier[];
    };
    /**
     * The targets' onUse passes named in `triggerList`, each where it applies to the target, in a fixed order. Each is
     * the target's point (steps/usePoints.ts target.<pass>), its macros midi's own handler there. The points always
     * run; the use's noTargetOnUseMacro leaves only the macros out (lib/useCause.ts runsTargetMacros). A pass cancelled
     * for a target drops it from the use (dropTargets): its later passes don't run and the use has no further effect on it;
     * after the effects (postTargetEffectApplication) there is nothing left to stop, so only the later handlers are skipped.
     * @param triggerList the passes to run (old pass names accepted)
     * @param targets the targets whose passes run; the use's targets when omitted
     * @param options `saved`: the target's save result, for isSaveSuccess / isSaveFailure as well as the use's saves;
     * `cancellable: false`: a cancel only stops the later handlers (damage the GM applies from the card's buttons)
     */
    triggerTargetMacros(triggerList: string[], targets?: TokenDocumentSet | Set<TokenOrDocument>, options?: {
        saved?: boolean;
        cancellable?: boolean;
    }): Promise<Record<string, unknown[]>>;
    /**
     * A use pass's onUse macros, when the use's quiet profile calls them there (lib/useCause.ts): the item's, then its
     * ammunition's (unless `ammunition: false`), each given `data`; what they returned
     * @param pass the onUse pass's name
     * @param options `data`: the macros' options; `ammunition`: false leaves the ammunition's macros out
     */
    callPassMacros(pass: string, options?: {
        data?: Record<string, unknown>;
        ammunition?: boolean;
    }): Promise<unknown[]>;
    /**
     * A use's attack, its damage or the use itself is done (steps/stepHooks.ts COMPLETIONS): the point use.<pass>, the
     * old hook midi's handler there, then, unless the use was aborted there, the fact
     * @param pass which completion: attackRollComplete, damageRollComplete or rollComplete
     */
    completionPoint(pass: CompletionPass): Promise<void>;
    callMidiHooks(...hookNames: string[]): Promise<void>;
    callCancellableHooks(hookName: string): Promise<boolean>;
    expireTargetEffects(expireList: string[]): Promise<void>;
    getDamageBonusMacros(): string | undefined;
    rollBonusDamage(damageBonusMacro: string, item?: Item.Implementation | undefined): Promise<Roll[]>;
    rollAllBonusDamage(): Promise<void>;
    getSafeMacroData(item?: Item.Implementation, options?: any): MidiMacroData;
    getMacroData(item?: Item, options?: any): MidiMacroData;
    /**
     * A pass's on-use lines (the names chosen from a table for it) run as rules, each a macro action (lib/entries/
     * onUseRun.ts): what the macros returned, in the lines' order
     * @param item the item the lines belong to (the use's item, its ammunition)
     * @param macros the lines' macro names, comma separated
     * @param tag the kind of on-use call
     * @param pass the pass's name
     * @param data the pass's own data: the macros' options
     */
    runOnUseMacros(item: Item.Implementation | undefined, macros: string | undefined, tag: "OnUse" | "TargetOnUse" | "DamageBonus", pass: string, data?: AnyObject): Promise<any[]>;
    callMacros(item: Item.Implementation | undefined, macros: string | undefined, tag: string, macroPass: string, options?: AnyObject): Promise<any[]>;
    /**
     * Parse the macro name and resolve context from UUID if provided.
     */
    private parseCallMacroContext;
    /**
     * Resolve a function.* macro specification.
     */
    private resolveFunctionMacro;
    /**
     * Resolve an ItemMacro specification, with DAE itemData fallback.
     */
    private resolveItemMacroCall;
    /**
     * Resolve an ActivityMacro specification.
     */
    private resolveActivityMacroCall;
    /**
     * Resolve a world or compendium macro.
     */
    private resolveWorldMacro;
    /** Execute a resolved macro; `workflowContext` is its args[0] and midiData */
    private executeMacroWithScope;
    private runResolvedMacro;
    /**
     * Create a Macro document from resolved macro data.
     */
    private createMacroFromResolved;
    /**
     * Call a macro by name, resolving the macro type and executing it.
     * @param item the item an ItemMacro / ActivityMacro name is resolved against
     * @param macroName a world or compendium macro's name, `function.<path>`, ItemMacro or ActivityMacro
     * @param macroData the data given to the macro; speaker, actor and source item are set here
     * @param options the macro's options; `actor` replaces the workflow's actor
     */
    callMacro(item: Item.Implementation | undefined, macroName: string, macroData: MidiMacroData, options: AnyObject): Promise<any>;
    displayUtilityRolls(): Promise<void>;
    displayAttackRoll(_displayOptions?: {
        GMOnlyAttackRoll?: boolean;
    }): Promise<void>;
    displayDamageRolls(): Promise<void>;
    /**
     * Attack per target: one target's hit or miss, from its own use, on this use's card
     * @param split the workflow of that target's own use
     */
    addSplitAttackResult(split: Workflow): Promise<void>;
    displayHitTargets(whisper?: boolean): Promise<void>;
    displayHits(whisper?: boolean, showHits?: boolean): Promise<void>;
    computeSaveFlavors(): {
        fullDamageText: string;
        halfDamageText: string;
        noDamageText: string;
    };
    displaySaveTargets(_whisper?: boolean): Promise<void>;
    displaySaves(_whisper?: boolean): Promise<void>;
    /**
     * Each target's descriptor with midi's detail for the damage tray (save results and multipliers, uncanny dodge), which
     * DamageApplicationElementMidi.getTargetOptions reads back into `options.midi` (#targetsUpdate stores it)
     * @param targets the tokens to describe
     */
    buildMidiTargetDescriptors(targets: TokenDocument.Implementation[]): CombinedTargetDescriptor[];
    get chatRolls(): Roll[];
    /** A friendly target's automatic pass or fail roll, null when it rolls normally */
    protected getFriendlyTargetRoll(saveDetails: {
        isFriendly: boolean;
    }): Promise<Roll> | null;
    /** A target's portrait image (player portrait preference, video thumbnails) */
    protected getTargetPortraitImage(target: TokenOrDocument): Promise<string>;
    /**
     * Build and store a target's save display entry (advantage, cover, roll HTML). `totalCover`: an automatic save,
     * shown as ∞.
     */
    protected buildSaveDisplayEntry(target: TokenOrDocument, saveRoll: Roll, saved: boolean, rollDC: number | undefined, totalCover?: boolean): Promise<void>;
    /**
     * Who rolls a target's save, and the adapter the settings name to ask for it (rollRequests: a module's adapter may
     * claim it first; none: midi's automatic roll). The setting is the players', or the GM's for a linked or an unlinked
     * NPC. `simulate` turns off the roll modules and the GM's prompt.
     */
    protected determineTargetRollSettings(target: TokenOrDocument, simulate: boolean): {
        player: User | undefined;
        showRollDialog: boolean;
        GMprompt: string;
        adapter: string | undefined;
    };
    /**
     * The extra cover bonus to a DEX save: dnd5e already adds status cover (prepareAbilities), so only module cover
     * above it.
     */
    protected calculateCoverSaveBonus(target: TokenOrDocument, rollAbility: string | undefined | null, templateCoverOrigin?: {
        x: number;
        y: number;
        elevation?: number;
    }): Promise<number>;
    /** Whether a save roll is a critical or a fumble; `fallbackTotal` when its dice can't be read */
    protected determineCriticalOrFumble(saveRoll: Roll | undefined, fallbackTotal: number): {
        isCritical: boolean;
        isFumble: boolean;
    };
    /** The save activity's roll type, roll method and its abilities, skills or tools */
    protected determineRollTypeAndAction(): {
        rollAction: ((config?: AnyObject, dialog?: AnyObject, message?: AnyObject) => Promise<Roll[] | null>) | undefined;
        rollType: string | undefined;
        rollAbilities: string[];
        rollSkills: string[];
        rollTools: string[];
        flagRollType: string | undefined;
    };
    /**
     * A player's chat save request, taken over when Player save timeout runs out
     * @param target the target that saves
     * @param player the user asked to roll
     * @param saveDetails the target's save details, sent with the request and used for the timed-out roll
     * @param rollType save, check, skill or tool
     * @param rollAbilities the abilities the player may roll
     * @param rollSkills the skills the player may roll
     * @param rollTools the tools the player may roll
     * @param rollDC not used
     * @param showRoll whether the timed-out roll gets a chat message
     * @param GMprompt the GM's save setting for the target, passed to the request card
     * @param isMagicSave whether the save is against magic
     * @param rollAction not used
     */
    createPlayerChatSaveRequest(target: TokenOrDocument, player: User, saveDetails: AnyMutableObject, rollType: string, rollAbilities: string[], rollSkills: string[], rollTools: string[], rollDC: number | undefined, showRoll: boolean, GMprompt: string, isMagicSave: boolean, rollAction: Function): {
        promise: Promise<Roll[] | Roll | null>;
        requestCard: Promise<ChatMessage | undefined> | undefined;
    };
    /** A save's message mode with no player rolling it: the activity's own, else by the save display */
    defaultSaveMessageMode(): string;
    /** The message mode of a player's own save roll: the activity's own, else by Player roll saves */
    playerSaveMessageMode(): string;
    /**
     * A save rolled by its owner, a GM or this user
     * @param target the target that saves
     * @param saveDetails the target's save details
     * @param whisper not used
     * @param showRoll whether the roll gets a chat message; always for an active player's roll
     * @param showRollDialog whether the roller gets the roll dialog
     * @param simulate fast-forwards the roll
     */
    createStandardSaveRoll(target: TokenOrDocument, saveDetails: SaveDetails, whisper: boolean, showRoll: boolean, showRollDialog: boolean, simulate: boolean): Promise<Roll[] | Roll | null>;
    /**
     * What the GM can answer a player's save with from the player list: rolled for them (normal, with advantage or
     * disadvantage), or on the GM's screen; shown as the player's own roll would have been (their roll mode; private and
     * self whispered to them, blind not). Both the chat-card path and askPlayerSave offer these.
     * @param saveDetails the target's save details
     * @param player the player the save is rolled for
     * @param showRoll whether the roll gets a chat message
     */
    gmSaveChoices(saveDetails: SaveDetails, player: User, showRoll: boolean): Record<"roll" | "advantage" | "disadvantage" | "gmRoll", WaitChoiceSpec<Roll[] | Roll | null>>;
    /**
     * A player's save through the request core. Their roll dialog shows this client's deadline (Player save timeout); confirming it claims the request, after which
     * the roll is waited for. A GM answers from the player list. When the deadline passes the save is made without them,
     * non-interactively: here if this client owns the creature, else by a GM, shown as the player's roll would have
     * been; with no GM connected, here unattended (no prompts).
     * @param target the target that saves
     * @param player the player asked
     * @param saveDetails the target's save details
     * @param rollInfo the roll's type and its abilities, skills and tools, for the request's kind and label
     * @param displayOptions `showRoll`, `showRollDialog` and `simulate`, as checkSaves set them
     */
    askPlayerSave(target: TokenOrDocument, player: User.Implementation, saveDetails: SaveDetails, rollInfo: QueueSaveRollOptions["rollInfo"], displayOptions: QueueSaveRollOptions["displayOptions"]): Promise<Roll[] | Roll | null>;
    /**
     * One target's save result: whether it saved, its bonuses and reactions, the save sets
     * @param target the target that rolled
     * @param result the target's save rolls; the first may be replaced
     * @param context the DC, ability and roll type, the template for cover, and the batch's reaction ticket and turn order
     */
    processTargetSaveResult(target: TokenOrDocument, result: Roll[], context: ProcessTargetSaveContext): Promise<void>;
    /**
     * Put the target in saves or failedSaves
     * @param target the target that rolled
     * @param saved whether it saved
     */
    updateSaveFailSets(target: TokenOrDocument, saved: boolean): void;
    /** The use provokes reactions (an item or the use can turn them off) */
    get provokesReactions(): boolean;
    /**
     * What a failed save's bonus part sends with its reactions, when it has fail bonuses on offer; none: the reactions alone
     * @param target the target that failed
     * @param result the target's save rolls; the first is sent
     * @param rollType the roll's type: save, check, skill or tool
     * @param rollAbility the ability rolled; none selects `fail.all`
     * @param dc the DC the roll failed against
     */
    failedSaveBonusSpec(target: TokenOrDocument, result: Roll[], rollType: string, rollAbility: string, dc: number): Promise<{
        result: string;
        rollType: string;
        selector: string;
        dc: number;
    } | undefined>;
    /**
     * Offer a failed save's fail bonuses (flags.midi-qol.optional.NAME.save.fail, rollBonuses contributors)
     * @param target the target that failed
     * @param result the target's save rolls; the first is offered the bonuses
     * @param saveRolls the save's rolls as they now stand; a copy with the new first roll is returned
     * @param rollType the roll's type: save, check, skill or tool
     * @param rollAbility the ability rolled; none selects `fail.all`
     */
    applyFailedSaveBonuses(target: TokenOrDocument, result: Roll[], saveRolls: Roll[], rollType: string, rollAbility: string): Promise<{
        saveRolls: Roll[];
        saveRollTotal: number;
    } | null>;
    /**
     * A target's SaveDetails, with magic resistance and advantage. Each choice's advantage (abilities, skills or tools) is in
     * advantageByChoice, the roll's own trackers: what changes them at preTargetSave reaches the roll.
     * @param target the target that saves
     * @param context the roll's DC, type, abilities, skills and tools, whether it is against magic, and the user's disposition
     */
    buildSaveDetailsForTarget(target: TokenOrDocument, context: {
        rollDC: number | undefined;
        rollType: string | undefined;
        rollAbilities: string[];
        rollSkills: string[];
        rollTools: string[];
        flagRollType: string;
        isMagicSave: boolean;
        actorDisposition: number;
    }): Promise<SaveDetails>;
    /**
     * Each result as a Roll[]
     * @param results each target's rolls: one roll, several, or none
     * @param D20Roll the class that rebuilds roll data that is not a Roll
     */
    normalizeRollResults(results: (Roll | Roll[] | null)[], D20Roll: typeof Roll): Roll[][];
    /** What a use this one triggers reads of it, as @trigger (TriggerFacts) */
    triggerFacts(): TriggerFacts;
    /**
     * A target's save as a roll request's target: who rolls it, the adapter the settings name, midi's advantage decision,
     * and what midi's own adapters need (`options.midi`)
     */
    protected saveRollTarget(target: TokenOrDocument, saveDetails: SaveDetails, rollInfo: QueueSaveRollOptions["rollInfo"], isMagicSave: boolean, whisper: boolean, simulate: boolean): RollTarget;
    /** Where cover from the use's area is measured: its region's origin (a template's uuid read as its region's); none: from the caster */
    protected templateCoverOrigin(): {
        x: number;
        y: number;
        elevation: number;
    } | undefined;
    /** Each save target's calculated cover by token uuid, from before the saves were asked for (prepareSaveCover); unset between saves */
    saveCoverBonuses: Record<string, number> | undefined;
    /**
     * Each save target's effective cover (its cover status with what a cover module or an entry adds, none when the use
     * ignores cover), worked out before the saves are asked for: where it differs from the status, on the target's card
     * record, where the client that rolls the save finds it and makes it dnd5e's cover in the roll (lib/saveCover.ts).
     * Total cover is no value: the save succeeds (checkSaves).
     */
    prepareSaveCover(): Promise<void>;
    /** The saves are over (rolled or not): no cover is left waiting for a roll */
    clearSaveCoverPending(): void;
    /**
     * Rolls the hit targets' saves: this.saves the ones that saved, this.failedSaves the rest
     * @param whisper the saves are not shown to everyone; passed to the save providers
     * @param simulate no roll modules, dialogs, GM prompt or roll messages; the card is not written first
     */
    checkSaves(whisper?: boolean, simulate?: boolean): Promise<void>;
    computeSaveDisplayFlavor(rollDC: number | undefined, rollType: string, options: {
        rollAbilities: string[];
        rollSkills: string[];
        rollTools: string[];
    }): Promise<string>;
    /**
     * A target's damage passes before its damage is applied: preTargetDamageApplication, isDamaged / isHealed, the use's
     * preDamageApplication. False: a target pass was cancelled, the target is dropped and its damage not applied
     * @param options `cancellable: false`: the damage is applied whatever the target's handlers do (the GM applying it from the card)
     */
    callDamageHooksAndMacros(damages: DamageListEntry, token: TokenOrDocument, options?: {
        cancellable?: boolean;
    }): Promise<boolean>;
    checkSuperSaver(token: TokenOrDocument, abilities: Set<string> | undefined): Promise<boolean>;
    checkSemiSuperSaver(token: TokenOrDocument, abilities: Set<string> | undefined): Promise<boolean>;
    /**
     * The attack's die as it counts (a min/max such as rolls.attack.min 20 counts)
     * @param roll the attack roll; its first term is read
     */
    static diceRollOf(roll: Roll): number;
    /**
     * The attack's d20 result, or a die replacing the d20 that dnd5e accepts as one (e.g. Custom D&D 5e's 2d10)
     * @param roll the attack roll; its first die is read
     */
    static d20Of(roll: Roll): number | undefined;
    processAttackRoll(): Promise<void>;
    /** The named contributions' rolled totals (a rule's damage `as`), read by the use's later rules as rolls.<name> */
    get contributionTotals(): Record<string, number>;
    /** A named contribution's rolls (a rule's damage `as`): their dice, for dice.faces */
    contributionRolls(name: string): Roll[];
    /**
     * The damageContributions service's damage, each rolled (rollContribution), in the damage roll step.
     */
    rollDamageContributions(): Promise<void>;
    /**
     * Damage a rule of an added activity's own adds: part of that activity's damage. Its damage rolled already (one added
     * on the damage roll): rolled now and added to its rolls; not yet: kept and rolled with it.
     * @param id the added activity's
     */
    contributeToAdded(id: string, contribution: ServiceDamageContribution): Promise<void>;
    /**
     * What an added activity's own rules added to its damage before it was rolled, rolled now
     * @param id the added activity's
     * @param like one of its own damage rolls (its critical and type)
     */
    rollAddedContributions(id: string, like: Roll | undefined): Promise<Roll[]>;
    /**
     * Damage contributed to this use, rolled with its roll data and critical as the use's own damage roll is (midi's
     * Critical Damage setting, without the item's own extra critical dice: those are the weapon roll's). With targets it
     * goes to those targets only (addTargetedDamageBonus), else it joins the bonus damage (every target hit); each is its
     * own damage message. The damage roll step rolls the damageContributions service's; a rule or module adding damage
     * after it (a target's failed save, with the damage rolled first) rolls its own here.
     * @param contribution the damage: formula, type, label, targets, critical, name
     * @param options `contributor`: who contributed it (its key and problems are reported under it)
     */
    rollContribution(contribution: ServiceDamageContribution, { contributor }?: {
        contributor?: string;
    }): Promise<void>;
    /** The damage rolls changed once their messages exist (a macro, a later bonus): the messages follow, once per change burst */
    syncDamageMessages(): void;
    /**
     * The use's damage as dnd5e damage messages, one per contribution (the activity's, the other activity's or the
     * ammunition's, bonus damage), origin the use card, so dnd5e and other modules find them
     * (getAssociatedRolls("damage"), damage message readers). They are folded into the use card (an empty summary; the
     * card shows the damage) and hidden in the log. A contribution changed later (a bonus after the saves) updates its
     * message.
     */
    createDamageMessages(): Promise<void>;
    /** Start collecting the damage step's dice (the activity's, the other activity's, bonus damage) for one throw */
    beginDamageThrow(): void;
    /**
     * Throw these damage dice now, or with the rest of the damage step's when it is collecting
     * @param rolls the evaluated damage roll or rolls to show
     */
    throwDamageDice(rolls: Roll | Roll[]): Promise<void>;
    /** The damage step's dice in one throw: one roll of all their terms (damage-type flavours kept for DSN's colours) */
    flushDamageThrow(): Promise<void>;
    /**
     * A use with saves offers contributors' damage bonuses once the saves are known (here, as
     * the damage is calculated), so a bonus can depend on who saved; the damage is worked out again with the new roll.
     */
    offerDeferredDamageBonuses(): Promise<void>;
    /** rollBonuses' damage bonuses for particular targets, added to those targets' damage by midi's damageModifiers contributor */
    targetedDamageBonuses: {
        targets: string[];
        amount: number;
        type: string;
        label: string;
    }[];
    addTargetedDamageBonus(bonus: {
        targets: string[];
        amount: number;
        type: string;
        label: string;
    }): void;
    /**
     * rollBonuses' preRoll phase: bonuses that add to the formula are collected before the roll and become parts of it
     * (attackRollParts), so they show in the roll and dnd5e doubles their dice on a critical. Optional ones are chosen
     * before the roll too (the actor's standing choices, the rest asked of its owner in one prompt), as the damage adds
     * are.
     * @param kind the roll the bonuses are for
     * @param options `inDialog`: dnd5e's roll dialog will show, so the roller's own optional adds are offered there, not asked
     */
    collectPreRollBonuses(kind: "attack", options?: {
        inDialog?: boolean;
    }): Promise<void>;
    /** Those taken: parts of the damage roll (damageRollParts), settled after it */
    beforeDamageBonuses: OfferedBonus[];
    /**
     * Damage choices before the damage roll: the damage adds the use's bonuses offer (not
     * those that react to the dice, `needsRoll`, nor targeted ones, nor those with a level or inputs to choose in the
     * bonus prompt) are chosen now: automatic ones and
     * those the actor's standing choices apply, the rest asked of the actor's owner in one prompt. Each taken becomes a
     * part of the damage roll; the after-roll ask leaves them out. Optional flags stay after the roll.
     * @param options `inDialog`: dnd5e's damage dialog will show, so the adds that fit its first roll are offered there, not asked
     */
    chooseDamageBonusesBeforeRoll(options?: {
        inDialog?: boolean;
    }): Promise<OfferedBonus[]>;
    dialogOffers(kind: "attack" | "damage"): readonly OfferedBonus[];
    setDialogTicked(kind: "attack" | "damage", ids: Set<string>): void;
    /**
     * After the roll: the dialog's ticked adds are the roll's (settled with the other before-roll bonuses)
     * @param kind the roll whose dialog offers are taken
     */
    takeDialogBonuses(kind: "attack" | "damage"): void;
    /**
     * The chosen before-roll damage bonuses as dnd5e damage roll configs: into the first roll, or their own (a type, no critical)
     * @param rolls dnd5e's damage roll configs, changed in place
     */
    addDamageBonusParts(rolls: {
        parts?: string[];
        data?: object;
        options?: Record<string, unknown>;
    }[]): void;
    /**
     * After the damage roll: the before-roll bonuses are recorded as used, their costs spent and their onChosen run
     * @param roll the damage roll the bonuses are recorded on; none drops them unsettled
     */
    settleBeforeDamageBonuses(roll: Roll | undefined): Promise<void>;
    /**
     * Offered before the damage roll already
     * @param id the bonus's id
     */
    offeredBeforeDamage(id: string): boolean;
    /**
     * After the roll: the preRoll bonuses it carries are recorded as used, their costs spent and their onChosen run.
     * @param kind the roll the bonuses were collected for
     * @param roll the roll made, on which the bonuses are recorded
     */
    settlePreRollBonuses(kind: "attack", roll: Roll): Promise<void>;
    /** dnd5e's config of this use's latest attack and damage rolls (midi's roll wraps record them), for rollBonuses */
    rollConfigs: {
        attack?: {
            config: object;
            dialog: object;
            message: object;
        };
        damage?: {
            config: object;
            dialog: object;
            message: object;
        };
    };
    /**
     * What rollBonuses contributors are told about this use's attack or damage roll.
     * @param kind which of the use's rolls
     */
    rollBonusQuery(kind: "attack" | "damage"): RollBonusQuery;
    /** An attack roll's bonuses: before the result, then after it for a miss (or a hit's `when: "success"` ones) */
    offerAttackRollBonuses(): Promise<Roll<EmptyObject>>;
    /**
     * A damage roll's bonuses after it is rolled; contributors' wait for the saves when the use has them (offerDeferredDamageBonuses)
     * @param damageRolls the use's damage rolls; the first is offered the bonuses and replaced in place
     */
    offerDamageRollBonuses(damageRolls: Roll[]): Promise<Roll[]>;
    recordTargetACModifiers(): void;
    /**
     * Work out which targets the attack hits. Called again by a module's reaction that changed the roll or an AC, with
     * `noTargetOnUseMacro` (the targets were told the first time: neither their macros nor their points run again) and
     * `noProvokeReaction` (no reactions asked again). `noOnUseMacro` is accepted; checking hits runs none of the use's
     * own macros. The spellings noOnuseMacro / noTargetOnuseMacro are deprecated.
     * @param given a re-check's options: `noTargetOnUseMacro`, `noProvokeReaction`, `noOnUseMacro`
     */
    checkHits(given?: {
        workflowOptions?: WorkflowOptions;
        noOnUseMacro?: boolean;
        noTargetOnUseMacro?: boolean;
        noProvokeReaction?: boolean; /** @deprecated noOnUseMacro */
        noOnuseMacro?: boolean; /** @deprecated noTargetOnUseMacro */
        noTargetOnuseMacro?: boolean;
    }): Promise<void>;
    /**
     * Run one of dnd5e's rolls for `subject`, keeping the flags other modules put on its message config: midi rolls without
     * dnd5e's messages, so they go on the card with its next roll update (midi's, dnd5e's and core's left out). dnd5e
     * rolls on a copy of the message config.
     * @param subject the roll config's subject (the activity), which picks out this roll's configuration
     * @param roll makes the roll; its result is returned
     */
    keepRollMessageFlags<T>(subject: unknown, roll: () => Promise<T>): Promise<T>;
    addRollMessageFlags(message: {
        data?: Record<string, unknown>;
    } | undefined): void;
    setAttackRoll(roll: Roll): Promise<void>;
    setUtilityRolls(rolls: Array<Roll> | Roll | undefined | null): Promise<void>;
    setUtilityRoll(roll: Roll): Promise<void>;
    convertRollToDamageRoll(roll: Roll.Any): any;
    setDamageRoll(roll: Roll): Promise<void>;
    /** Detail from the damage rolls; also how a rebuilt workflow gets it back */
    deriveDamage(): void;
    deriveBonusDamage(): void;
    deriveOtherDamage(): void;
    setDamageRolls(rolls: Array<Roll> | Roll | undefined | null): Promise<void>;
    setBonusDamageRolls(rolls: Array<Roll> | Roll | undefined | null): Promise<void>;
    setBonusDamageRoll(roll: Roll): Promise<void>;
    setOtherDamageRolls(rolls: Array<Roll> | Roll | undefined | null): Promise<void>;
    setOtherDamageRoll(roll: Roll): Promise<void>;
    chooseEffects(effects: ActiveEffect.Implementation[], options: any): Promise<ActiveEffect<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[]>;
}
export declare class SavesFirstWorkflow extends Workflow {
    static flowId: string;
    get postAttackRollState(): WorkflowState;
}
/** A GM whose attack display is hit or miss only (or hidden) */
export declare const gmSeesOnlyHitOrMiss: () => boolean;
/** What a target's reaction to this use's attack is asked with */
export declare function reactionOptionsOf(workflow: Workflow): {
    activity: Activity;
    item: Item<import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "weapon" | "equipment" | "consumable" | "tool" | "loot" | "renown" | "race" | "background" | "class" | "subclass" | "spell" | "feat" | "container" | "backpack" | "facility">;
    workflow: Workflow;
    workflowOptions: import("fvtt-types/src/foundry/common/utils/helpers.mjs").InsertKeys<{
        advantage?: boolean | undefined;
        genericAction?: string | undefined;
        costPaid?: boolean | undefined;
        preview?: boolean | undefined;
        fixedDice?: FixedDice | undefined;
        choices?: Record<string, ChoiceValue> | undefined;
        askRemembered?: boolean | undefined;
        chain?: ChainState | undefined;
        damageTypeChoice?: string | undefined;
        areaDependsOn?: string | undefined;
        areaTargets?: boolean | undefined;
        castChoices?: Record<string, unknown> | undefined;
        presentation?: "none" | import("./lib/cues.js").Cue["presentation"];
        allowIncapacitated?: boolean | undefined;
        attackPerTarget?: boolean | undefined;
        rollAttackPerTarget?: boolean | undefined;
        attackSplit?: {
            index: number;
            count: number;
            ammunition?: string;
        } | undefined;
        attackAbility?: string | undefined;
        attackMode?: string | undefined;
        attackRollDSN?: boolean | undefined;
        autoConsumeResource?: string | undefined;
        autoFastAttack?: boolean | undefined;
        autoRollAttack?: boolean | undefined;
        autoRollDamage?: string | undefined;
        chatMessage?: boolean | undefined;
        damageRollDSN?: boolean | undefined;
        disadvantage?: boolean | undefined;
        event?: AugmentedEvent | undefined;
        excludeTargets?: string[] | undefined;
        includeTargets?: string[] | undefined;
        fastForward?: boolean | undefined;
        fastForwardAbility?: boolean | undefined;
        fastForwardAttack?: boolean | undefined;
        fastForwardDamage?: boolean | undefined;
        fastForwardSet?: boolean | undefined;
        forceCompletion?: boolean | undefined;
        forceTemplateTargeting?: boolean | undefined;
        formulaDSN?: boolean | undefined;
        ignoreUserTargets?: boolean | undefined;
        isCritical?: boolean | undefined;
        isFumble?: boolean | undefined;
        isMagicSave?: boolean | undefined;
        isReaction?: boolean | undefined;
        item?: Item<import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "weapon" | "equipment" | "consumable" | "tool" | "loot" | "renown" | "race" | "background" | "class" | "subclass" | "spell" | "feat" | "container" | "backpack" | "facility"> | undefined;
        noConcentrationCheck?: boolean | undefined;
        noOnUseMacro?: boolean | undefined;
        noProvokeReaction?: boolean | undefined;
        noTargetOnUseMacro?: boolean | undefined;
        noUseWarning?: boolean | undefined;
        notBonusAction?: boolean | undefined;
        notAction?: boolean | undefined;
        notReaction?: boolean | undefined;
        onlyOnUseItemMacros?: boolean | undefined;
        other?: boolean | undefined;
        quiet?: string | undefined;
        parts?: string[] | undefined;
        rollToggle?: boolean | undefined;
        rollType?: string | undefined;
        saveItem?: Item<import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "weapon" | "equipment" | "consumable" | "tool" | "loot" | "renown" | "race" | "background" | "class" | "subclass" | "spell" | "feat" | "container" | "backpack" | "facility"> | undefined;
        saveItemUuid?: string | undefined;
        simulate?: boolean | undefined;
        target?: number | undefined;
        targetConfirmation?: string | undefined;
        updateWorkflow?: boolean | undefined;
        versatile?: boolean | undefined;
        workflowName?: string | undefined;
        castUsesReaction?: boolean | undefined;
        steps?: StepChangeInput[] | undefined;
        castUsesBonusAction?: boolean | undefined;
        coverOrigin?: {
            x: number;
            y: number;
            elevation?: number;
        } | undefined;
        templateUuid?: string | undefined;
        preSelectedTargetUuids?: string[] | undefined;
        overTimeEffectUuid?: string | undefined;
        isOverTime?: boolean | undefined;
        isTriggered?: boolean | undefined;
        teleport?: TeleportOption | undefined;
    }, {
        readonly sourceActorUuid: string | null;
        readonly sourceItemUuid: string | null;
    }>;
};
/** Whether the attacker's flags have the attack ignore the target's cover: ignoreCover, Spell Sniper, Sharpshooter */
export declare function attackIgnoresCover(workflow: Workflow, target: TokenOrDocument): Promise<boolean>;
/**
 * The attack bonus a target grants (grants.attack.bonus.all plus .<actionType>), noted on the attacker as evaluated;
 * nothing when it is already in a single target's attack roll (attackRollParts). `sign` -1: as a defence roll counts it.
 */
export declare function grantedAttackBonus(workflow: Workflow, targetActor: Actor.Implementation, sign?: 1 | -1): Promise<number>;
/**
 * A workflow that applies a given damage roll (or total and type) to targets, through a damage activity on a temporary
 * item; it starts when constructed.
 */
export declare class DamageOnlyWorkflow extends Workflow {
    static flowId: string;
    /** @deprecated use itemCardUuid */
    get itemCard(): ChatMessage.Implementation | undefined;
    ready: Promise<void>;
    constructor(actor: Actor.Implementation | null, token: Token.Implementation, damageTotal: number, damageType: string, targets: Token.Implementation[], roll: Roll, options: {
        flavor: string;
        itemCardUuid: string;
        damageList: DamageListEntry[];
        /** The damage is the workflow's other damage */
        useOther?: boolean;
        itemData: Item.Source;
        isCritical: boolean;
        item?: Item;
        storeWorkflow?: boolean;
    });
    get otherDamageFlavor(): string;
}
/**
 * A use of an activity by a trap: started when constructed, with attack and damage rolls fast-forwarded, on the given
 * targets rather than the player's; an area activity's template is placed at the given location.
 */
export declare class TrapWorkflow extends Workflow {
    static flowId: string;
    templateLocation: {
        x: number;
        y: number;
        direction?: number;
        removeDelay?: number;
        centred?: boolean;
    } | undefined;
    targetsPassedToConstructor: boolean;
    /** The targets it was given: an area with no location to place it at goes to these */
    givenTargets: Token[];
    constructor(actor: Actor, activity: Activity, targets: Array<Token> | undefined, templateLocation?: {
        x: number;
        y: number;
        direction?: number;
        removeDelay?: number;
        centred?: boolean;
    } | undefined, _trapSound?: {
        playlist: string;
        sound: string;
    } | undefined, event?: any, _storeWorkflow?: boolean, 
    /** For a use already under way (completeActivityUse's templateLocation): that use runs it, it doesn't start itself */
    use?: {
        workflowOptions?: WorkflowOptions;
    } | undefined);
    get workflowType(): string;
    stateAfter(event: WorkflowEvent): WorkflowState;
}
/**
 * A workflow that never runs its steps (every step suspends): it gives code outside a use a workflow's data to read,
 * such as macro data or what an attacker and target can see.
 */
export declare class DummyWorkflow extends Workflow {
    _dummyActor: Actor.Implementation | undefined;
    constructor(actor: globalThis.dnd5e.documents.Actor5e, activity: any, speaker: any, targets: any, options: any);
    get actor(): Actor.Implementation;
    performState(newState: WorkflowState): Promise<void>;
}
/** A workflow class defined outside this file (a rule's) that a card's workflow may be rebuilt as */
export declare function registerRestorableWorkflow(workflowClass: typeof Workflow): void;
type WorkflowConstructorOptions = InexactPartial<{
    chatCardUuid: string;
    readOnly: boolean;
    event: MouseEvent | KeyboardEvent;
    item: Item.Implementation;
    /** @deprecated since 14.6.9: has no effect */
    noOptionalRules: boolean;
    noTemplateHook: boolean;
    rollOptions: WorkflowRollOptions;
    storeWorkflow: boolean;
    token: Token.Implementation;
    workflowOptions: WorkflowOptions;
}>;
export type WorkflowOptions = InexactPartial<{
    advantage: boolean;
    /** The generic action this use carries out (a generic action's id): its result is the action's to apply, not the item's rule's */
    genericAction: string;
    /** The use is already paid for (the action it carries out was a rule's `act`): it costs no action, bonus action or reaction */
    costPaid: boolean;
    /** A preview (MidiQOL.preview): the rules are asked as for a use that has not started; nothing rolls or writes */
    preview: boolean;
    /** Every die the use rolls shows this face (tests, examples): "min", "average", "max" or a position 0–1 in the die's range */
    fixedDice: FixedDice;
    /** The activity's choices, by id: not asked */
    choices: Record<string, ChoiceValue>;
    /** Remembered choices not used: their prompts are shown (the Ask again key held as the use started) */
    askRemembered: boolean;
    /** A chain of triggered uses so far (Trigger Activity with a chain limit: Chromatic Orb's leaps) */
    chain: import("./lib/chain.js").ChainState;
    /** The damage type a part with several types is rolled as, decided earlier (a region's cast): not asked */
    damageTypeChoice: string;
    /** What the area making this use depends on (the caster's concentration, else its duration effect): the effects the use applies depend on it too */
    areaDependsOn: string;
    /** The targets were chosen by an area (a region's rule): the activity's own target count and range don't apply */
    areaTargets: boolean;
    /** The choices of the cast this use is part of that go with it (choose.keep: Careful Spell's protected creatures), by rule id */
    castChoices: Record<string, unknown>;
    /** The use's presentation override ("none": no cues presented) */
    presentation: "none" | import("./lib/cues.js").Cue["presentation"];
    allowIncapacitated: boolean;
    /**
     * Per-target attack splitting: true forces it on, false off; absent, the activity flag and the world setting decide.
     * Nothing sets it; only activityHelpers.requiresTargetConfirmation reads it.
     */
    attackPerTarget: boolean;
    /** Status, not control: this use is one iteration of a per-target attack (set by AttackActivity) */
    rollAttackPerTarget: boolean;
    /** One target's use of an attack per target: its index among `count`, and the ammunition the first chose. */
    attackSplit: {
        index: number;
        count: number;
        ammunition?: string;
    };
    /** The attack and damage rolls' ability, in place of the activity's (the `use` action's `ability`: True Strike's) */
    attackAbility: string;
    attackMode: string;
    attackRollDSN: boolean;
    autoConsumeResource: string;
    autoFastAttack: boolean;
    autoRollAttack: boolean;
    autoRollDamage: string;
    chatMessage: boolean;
    damageRollDSN: boolean;
    disadvantage: boolean;
    event: AugmentedEvent;
    excludeTargets: string[];
    includeTargets: string[];
    fastForward: boolean;
    fastForwardAbility: boolean;
    fastForwardAttack: boolean;
    fastForwardDamage: boolean;
    fastForwardSet: boolean;
    forceCompletion: boolean;
    forceTemplateTargeting: boolean;
    formulaDSN: boolean;
    ignoreUserTargets: boolean;
    isCritical: boolean;
    /** The use was called as a fumble (midiOptions.isFumble) */
    isFumble: boolean;
    isMagicSave: boolean;
    isReaction: boolean;
    item: Item.Implementation;
    noConcentrationCheck: boolean;
    /** @deprecated quiet: "all" */
    noOnUseMacro: boolean;
    noProvokeReaction: boolean;
    noTargetOnUseMacro: boolean;
    noUseWarning: boolean;
    notBonusAction: boolean;
    /** The use isn't checked against the action already used this turn (Enforce actions) */
    notAction: boolean;
    notReaction: boolean;
    /** @deprecated quiet: "others" */
    onlyOnUseItemMacros: boolean;
    other: boolean;
    /** A use automation launched: the user's other automation stays out of it (lib/useCause.ts useQuiet) */
    quiet: string;
    parts: string[];
    rollToggle: boolean;
    rollType: string;
    saveItem: Item.Implementation;
    saveItemUuid: string;
    simulate: boolean;
    target: number;
    targetConfirmation: string;
    updateWorkflow: boolean;
    versatile: boolean;
    workflowName: string;
    castUsesReaction: boolean;
    /** This use's changes to its flow (steps/api.ts): the call layer, winning over modules' global changes */
    steps: StepChangeInput[];
    castUsesBonusAction: boolean;
    coverOrigin: {
        x: number;
        y: number;
        elevation?: number;
    };
    templateUuid: string;
    preSelectedTargetUuids: string[];
    overTimeEffectUuid: string;
    /** An over-time effect's use (utils doOverTimeEffect); CAT reads it too */
    isOverTime: boolean;
    /** Launched by another use (a Then activity, a chain, an entry's `use`), not chosen: never a spell's casting */
    isTriggered: boolean;
    teleport: TeleportOption;
}>;
export type WorkflowRollOptions = InexactPartial<{
    event: AugmentedEvent;
    fastForward: boolean;
    fastForwardAttack: boolean;
    fastForwardDamage: boolean;
    isCritical: boolean;
    rollToggle: boolean;
}>;
export type UndoData = {
    id: string;
    userId?: string;
    itemName?: string;
    itemUuid?: string;
    userName?: string;
    tokendocUuid?: string;
    actorUuid: string;
    actorName?: string;
    /** Messages the use produced that aren't linked to its card (another module's rolls, a re-posted card) */
    chatCardUuids: string[];
    isReaction: boolean;
    /** When the GM started the entry (Date.now()): started entries whose use never finished are dropped */
    startedAt?: number;
    templateUuids: string[];
    sequencerUuid?: string;
    serverTime?: number;
    itemCardUuid?: string;
    actorEntry?: {
        actorUuid: string;
        tokenUuid?: string;
        actorData?: Actor.Source;
        tokenData?: TokenDocument.Source;
        /** Its action, bonus action and reaction windows (the economy ledger's, on its combatants) */
        ledger?: LedgerSnapshot;
    };
    allTargets?: Collection<{
        tokenUuid: string;
        actorUuid: string;
        actorData?: Actor.Source;
        tokenData?: TokenDocument.Source;
        ledger?: LedgerSnapshot;
    }>;
    targets?: {
        tokenUuid: string;
        actorUuid: string;
    }[];
};
/** unSuspend's (deprecated) argument */
type WorkflowContext = InexactPartial<{
    attackRoll: Roll;
    damageRoll: Roll;
    noDamage: boolean;
    otherDamageRoll: Roll;
    utilityRolls: Roll[];
}>;
type MidiMacroData = {
    actor?: Actor.Implementation;
    actorData?: Actor.Source;
    actorUuid?: string | null;
    advantage?: boolean;
    attackD20: number;
    attackRoll?: Roll;
    attackTotal: number;
    bonusDamageDetail?: DamageDescription[];
    bonusDamageRoll?: Roll;
    bonusDamageRolls?: Roll[];
    bonusDamageTotal?: number;
    castData: unknown;
    castLevel: number;
    criticalSaves: TokenDocument.Implementation[];
    criticalSaveUuids: (string | null)[];
    damageDetail?: DamageDescription[];
    damageList: DamageListEntry[];
    damageRoll?: Roll;
    damageRolls: Roll[];
    damageTotal: number;
    diceRoll: number;
    disadvantage?: boolean;
    event?: AugmentedEvent;
    failedSaves: TokenDocument.Implementation[];
    failedSaveUuids: (string | null)[];
    fumbleSaves: TokenDocument.Implementation[];
    fumbleSaveUuids: (string | null)[];
    hitTargets: TokenDocument.Implementation[];
    hitTargetsEC: TokenDocument.Implementation[];
    hitTargetUuids: (string | null)[];
    hitTargetUuidsEC: (string | null)[];
    /** The workflow's id (its card's uuid): undefined in a use's passes before its card exists */
    id: string | undefined;
    isCritical?: boolean;
    isFumble: boolean;
    item: Item.Source & {
        uuid?: string | null;
    };
    itemCardUuid?: string;
    itemData: Item.Source & {
        uuid?: string | null;
    };
    itemUuid?: string | null;
    macroPass?: string;
    options?: AnyObject;
    otherDamageDetail?: DamageDescription[];
    otherDamageTotal?: number;
    roll?: Roll;
    rollData: AnyObject;
    rollOptions: WorkflowRollOptions;
    saves: TokenDocument.Implementation[];
    saveUuids: (string | null)[];
    semiSuperSavers: TokenDocument.Implementation[];
    semiSuperSaverUuids: (string | null)[];
    sourceItemUuid?: string;
    speaker?: ChatMessage.SpeakerData;
    spellLevel: number;
    superSavers: TokenDocument.Implementation[];
    superSaverUuids: (string | null)[];
    tag?: string;
    targets: TokenDocument.Implementation[];
    targetUuids: (string | null)[];
    templateId?: string;
    templateUuid?: string;
    templateUuids?: string[];
    tokenUuid?: string | null;
    utilityRoll?: Roll;
    utilityRolls?: Roll[];
    uuid?: string;
    workflow: Workflow;
    workflowId: string | undefined;
    workflowOptions: WorkflowOptions;
};
export interface AugmentedEvent extends Event {
    shiftKey: boolean;
    altKey: boolean;
    ctrlKey: boolean;
    metaKey: boolean;
    type: string;
}
/**
 * damageModifiers contributor "midi-qol.targetedBonuses": a use's damage bonuses chosen for particular targets
 * (rollBonuses), each added to its targets' damage only.
 */
export declare const targetedDamageBonusContributor: {
    stage: "bonus";
    for(query: {
        options: {
            midi?: {
                itemCardUuid?: string;
                targetUuid?: string;
            };
        };
    }): {
        types: string[];
        amount: number;
        label: string;
    }[] | undefined;
};
export {};
