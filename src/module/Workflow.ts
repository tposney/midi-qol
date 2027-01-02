import { tokenFor } from "./lib/tokenResolver.js";
import type { LedgerSnapshot } from "./services/economy/ledger.js";
import { scalingMax } from "./lib/usage.js";
import type { UseConsume } from "./lib/useConsume.js";
import { trace } from "./api/trace.js";
import { reactorsFor } from "./lib/reactionReach.js";
import { activityTargetFilter } from "./lib/targetFilter.js";
import { evaluateChainLimit, resolveTriggerActivity, type ChainState, type UseSpec } from "./lib/chain.js";
import { useBySpec } from "./lib/entries/activityActions.js";
import { queryUser } from "./lib/midiQueries.js";
import type { CardActionHandler } from "./activities/cardActions.js";
import { challengeArmorOn, glancingHitsScale, glancingScale } from "../rules/challengeModeArmor.js";
import { attackCritical, saveOutcomeAnswer } from "./services/outcomeRules/service.js";
import type { RangeCheckResult } from "./services/range/service.js";
import { ReactionBatch } from "./lib/reactionBatch.js";
import { fixedD20Roll, withFixedDice, type FixedDice } from "./lib/fixedDice.js";
import { attachRegionActivityBehavior } from "./activities/regions.js";
import { hasConsumption, shouldAutoConsume } from "./activities/use.js";
import { isMidiActivityType } from "./activities/midiActivity.js";
import { setupCanSeeSense } from "./activities/useChecks.js";
import { rollOtherDamage } from "./rolls/damage.js";
import { allSteps, getStep, REACTION_STEPS, stepForMethod, type StepContext } from "./steps/steps.js";
import { rollRequest } from "./services/rollRequests/service.js";
import { MIDI_ROLL_ADAPTERS, rollSettingsFor, rollTargetFor, saveTargetId, workflowAutoRoll } from "./services/rollRequests/adapters.js";
import type { RollRequest, RollTarget } from "./services/rollRequests/types.js";
import { PendingSaves } from "./services/rollRequests/pending.js";
import { deprecation, removedError, RELEASES } from "./lib/compatLine.js";
import { assembleSteps, stepAfterInFlow, type AssembledSteps, type StepChange, type StepChangeInput } from "./steps/assembly.js";
import { missingSteps, reportAssembly, useStepChanges } from "./steps/api.js";
import { flowVariant, getFlow } from "./steps/flows.js";
import { ABORT, runSteps, SUSPEND, type EngineHost, type StepMove } from "./steps/engine.js";
const SHOWN_STEPS = new Set(["midi-qol.AttackRollComplete", "midi-qol.DamageRollComplete", "midi-qol.SavesComplete"]);
import { getDistance } from "./services/distance/service.js";
import { midiFlagOn, rangeActionType, speakerFor, userTargetsKeepingUndrawn, storedMacroMayRun, isFunctionMacroPath, answererFor, pickEffect, configLabel } from "./utils.js";
import { addCardNote } from "./lib/cardNotes.js";
import { warn, debug, log, i18n, i18nFormat, busyWait, error, debugEnabled, MQItemMacroLabel, GameSystemConfig, MODULE_ID, MQActivityMacroLabel, MQDamageRollTypes } from "../midi-qol.js";
import { TeleportOption } from "./activities/teleport.js";
import { cardWorkflowOptions, inheritableWorkflowOptions } from "./lib/workflowOptionsCodec.js";
import { eventModifiers } from "./lib/rollKeys.js";
import { TokenDocumentSet, hookTarget, tokenOf } from "./lib/tokenDocumentSet.js";
import { AddedActivity, addedIdOfDamage, addedIdOfRoll, isBaseDamageRoll, type AddedOptions, type StoredAdded } from "./lib/addedActivities.js";
import type { TagSnapshot } from "./lib/tags.js";
import { refusesCondition } from "./lib/entries/bearerEvents.js";
import { choiceDeclarations, chosenEffectId, rolledDamageTypeChoice, type ChoiceValue, type StoredChoice } from "./lib/choices.js";
import { RecordFacts, attributionMap, attributionTriples, cardDamageMessages, cardDamageRolls, cardMidi, rollTypeOf, cardOtherConsumption, messagesFrom, recordList, storedMidiFlag } from "./lib/cardState.js";
import { CardStateStore, jsonSafe, type DamageContribution } from "./lib/cardStateStore.js";
import { preferredActiveGM, rollAbility, useDamageList, SAVE_REQUEST, unTimedExecuteAsGM } from "./GMAction.js";
import { askUser } from "./lib/requests.js";
import { beginPlayerWait, endPlayerWaitsOwnedBy, gmRollChoices, rollDialogsFor, withdrawPlayerWaitsOwnedBy, type PlayerWait, type WaitChoiceSpec } from "./lib/playerWaits.js";
import { installedModules } from "./setupModules.js";
import { configSettings, autoRemoveTargets, useWeakReferences, onUseMacroOptions } from "./settings.js";
import { challengeVisibleToPlayers, saveDisplayLevel } from "./lib/saveVisibility.js";
import { getTokenPlayerName, BONUS_REQUEST, healingAdjustedRollTotal, createDamageDetail, reconstructDamageLists, untargetDeadTokens, getAutoRollDamage, isAutoFastForward, getAutoRollAttack, HEALING_BUTTON_KEY, isActivityType, getOrCreateTokenForActorAsSet, doReactions, type ReactionResult, playerFor, evalActivationCondition, asyncHooksCallAll, asyncHooksCall, renderSaveRollHTML, getOrCreateTokenForActor, createConditionData, evalCondition, computeCoverBonus, computeTargetAC, TOTAL_COVER, THREE_QUARTERS_COVER, HALF_COVER, hasCoverTotal, isInCombat, displayDSNForRoll, addRollTo, sumRolls, getCachedDocument, changeCard, writeCardNow, dropCardChanges, getDamageType, getTokenName, tokenPortrait, setRollOperatorEvaluated, evalAllConditions, evalAllConditionsAsync, getAppliedEffects, CEAddEffectWith, getCEEffectByName, CEHasEffectApplied, CERemoveEffect, CEToggleEffect, getActivityDefaultDamageType, activityHasAreaTarget, DSNMarkDiceDisplayed, expectedTemplateCount, placedTemplateCount, getSaveMultiplierForActivity, getActivityAutoTargetAction, activityHasEmanationNoTemplate, completeActivityUse, getActor, getConcentrationEffect, convertDuration, getRemoveAllButtons, requestPCSave, pcSaveOptions, MidiOptions, getTargetDescriptor, addAttribution, renderAttributionTooltip, getAdvantageModeTitle, resolveItemMacro, resolveActivityMacro, midiFlag, updateUserTargets, getConsumptionData, toMessageMode, tokenSourceElevation, applyStatusCondition, type TriggerFacts } from "./utils.js";
import { usageConfigFor, consumptionErrors } from "./lib/usableNow.js";
import { onUseTable, type OnUseTable } from "./lib/onUseTable.js";
import { bonusCheck, defaultRollOptions, buildPreComputedAdvantageMap, checkActivityAbilities } from "./patching.js";
import { failBonusCandidates } from "./services/responses/bonusOffers.js";
import { collectRollModifiers } from "./services/rollModifiers/service.js";
import { collectDamageContributions, type DamageContribution as ServiceDamageContribution } from "./services/damageContributions/service.js";
import { reveals } from "./services/revealPolicy/service.js";
import { criticalThresholdFor, raiseUseEvents } from "./lib/entries/useEvents.js";
import { runOnUseLines } from "./lib/entries/onUseRun.js";
import { entryCoverFor } from "./lib/entries/serviceEvents.js";
import { applyRetarget, takeRetarget } from "./lib/entries/redirection.js";
import { enteredEffects } from "./lib/entries/areaEvents.js";
import { raiseStepCues, stepPresentationWait } from "./lib/cues.js";
import { addUseAdapter, runTargetPass, runUsePass, runUsePoint, USE_ORDER } from "./steps/usePoints.js";
import { anyNamesReactionTrigger, namesReactionTrigger } from "./services/responses/provider.js";
import { reactionLabelOf, reactionTrigger } from "./steps/reactionTriggers.js";
import { COMPLETIONS, warnCompletionHook, warnStepHooks, type CompletionPass } from "./steps/stepHooks.js";
import { stopPresentations } from "./services/presenters/service.js";
import { coverAnswer, coverLevelFor } from "./services/cover/service.js";
import { targetEvent } from "./lib/entries/responseEvents.js";
import { applyRollMode, chooseDamageType, choosesInPrompt, collectBonusCandidates, spendBonusCost, type BonusCandidate, type BonusPhase, type OfferedBonus, type RollBonusQuery } from "./services/rollBonuses/service.js";
import { bonusDamageTypeKey } from "./lib/rememberedChoices.js";
import { approveBonus } from "./services/rollBonuses/approval.js";
import { offerRollBonuses } from "./services/rollBonuses/offer.js";
import { noteUseRollBonuses } from "./services/rollBonuses/notes.js";
import { OPTIONAL_FLAGS_CONTRIBUTOR } from "./services/rollBonuses/optionalFlags.js";
import { OTHER_COST_CONTRIBUTOR } from "./services/rollBonuses/otherActivityCost.js";
import { applyStandingChoices, setStandingChoice, standingKey } from "./services/rollBonuses/standing.js";
import { askOffers } from "./lib/entries/offers.js";
import { rollBy } from "./lib/entries/activityActions.js";
import { finishRollNote, startUseRollNote } from "./lib/entries/rollNotes.js";
import { reportServiceProblem } from "./api/services.js";
import { saveUndoData } from "./undo.js";
import { TroubleShooter } from "./apps/TroubleShooter.js";
import { restoredUse, useChangesJson } from "./lib/useChanges.js";
import { SECTION_TEMPLATES, USAGE_MESSAGE_TYPE, cardSaveRoll, type MidiCardSection, type SectionName } from "./ChatClasses/UsageCardMessage.js";
import { computeActivityTemplateTargets, computeOffLevelTemplateTargets, regionCoverOrigin, setDamageRollMinTerms } from "./activities/activityHelpers.js";
import { Activity, Dnd5eChatMessage, ActivitySave, ActivityCheck, ActivityUseConfiguration, DamageDescription, DamageListEntry, TokenOrDocument, DND5ETargetDescriptor, CombinedTargetDescriptor, ActivityEffectData, QueueSaveRollOptions, SaveDetails, ProcessTargetSaveContext, RollProcessConfig, RollDialogConfig } from "../globals.js";
import { AnyMutableObject, AnyObject, EmptyObject, InexactPartial } from "fvtt-types/utils";
import Token = foundry.canvas.placeables.Token;
import { computeAttackAdvantage } from "./rolls/attack.js";
import { DamageRules, mergeDamageRules, sameDamageRules, storeDamageRules } from "./lib/damageRules.js";
import { RollModifierTracker, type AdvantageAttributionMap, type AdvantageAttributionType, type CriticalFumbleTracker, attributionKeys, decideAgainst, CriticalModifierFlags, computeCriticalModifiers, computeTargetCriticalModifiers, getFlagDisplayName } from "./lib/RollModifierTracker.js";
import { runsMacros, runsTargetMacros, quietProfile } from "./lib/useCause.js";
import { raiseUseFact } from "./lib/worldFacts.js";

/**
 * Result of resolving a macro specification in callMacro.
 * Either macro (for world/compendium macros) or macroData (for item/function macros) will be set.
 */
interface ResolvedMacro {
  macro?: Macro.Implementation;
  macroData?: Macro.CreateData;
  item?: Item.Implementation | Item.InitializedData;
  macroActivity?: Activity;
  sourceItemUuid?: string | null;
  /** A `function.` macro: calls a module's function, no stored script */
  functionCall?: boolean;
}

/**
 * Context for macro resolution, parsed from the macro name and options.
 */
interface CallMacroContext {
  name: string;
  uuid?: string;
  macroItem?: Item.Implementation | Item.InitializedData;
  macroActivity?: Activity;
  actorToUse: Actor.Implementation;
}

export const shiftOnlyEvent = { shiftKey: true, altKey: false, ctrlKey: false, metaKey: false, type: "" };

/** Sentinel value for attackTotal before any attack roll has been made. */
export const minAttackTotal = -100;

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
};
export function damageDetailToObject(damageDetail?: DamageDescription[]): DamageDescriptionObject[] {
  return (damageDetail ?? []).map(d => ({
    ...d,
    properties: Array.from(d.properties ?? [])
  }));
}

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
  changes?: { kind: string, step: string, source?: string, layer: string }[];
}

/** diffObject, surviving a value it can't compare (an object with no valueOf): such a key differs unless it is the same object */
function diffOptions(original: WorkflowOptions, other: WorkflowOptions): WorkflowOptions {
  try {
    return foundry.utils.diffObject(original, other) as WorkflowOptions;
  } catch {
    const diff: Record<string, unknown> = {};
    const before = original as Record<string, unknown>;
    for (const [key, value] of Object.entries(other as Record<string, unknown>)) {
      try {
        Object.assign(diff, foundry.utils.diffObject(key in before ? { [key]: before[key] } : {}, { [key]: value }));
      } catch {
        if (before[key] !== value) diff[key] = value;
      }
    }
    return diff as WorkflowOptions;
  }
}

/** A roll another workflow added to a card (addedBy) */
function addedByOther(roll: Roll, workflowId: string): boolean {
  const addedBy = foundry.utils.getProperty(roll, `options.${MODULE_ID}.addedBy`);
  return !!addedBy && addedBy !== workflowId;
}

/** Workflow.workflows: a copy, so changing it changes nothing (warned) */
class WorkflowsCopy extends Map<string, Workflow> {
  #filled = false;
  #warn() {
    if (this.#filled) deprecation("midi-qol | Workflow.workflows is a copy: changing it changes nothing. Use MidiQOL.Workflow.addWorkflow / removeWorkflow.", { since: "14.6.9", until: "14.8.0", once: true });
  }
  filled(): this { this.#filled = true; return this; }
  override set(key: string, value: Workflow): this { this.#warn(); return super.set(key, value); }
  override delete(key: string): boolean { this.#warn(); return super.delete(key); }
  override clear(): void { this.#warn(); super.clear(); }
}

/** A reason the attack roll shows: flanking, a target-granted bonus, or a roll bonus added to the formula (rollBonuses preRoll) */
export interface AttackModifier { kind: "flanking" | "flanked" | "granted" | "bonus", label: string, value?: string, advantage?: boolean, disadvantage?: boolean,
  /** The image shown for it (a contributor's); else one by kind */
  img?: string }

/** The workflow's own copy of an assigned set: a TokenDocumentSet is kept, so sets assigned from one another stay shared */
function asTokenDocumentSet(tokens: Set<TokenOrDocument> | undefined | null): TokenDocumentSet | undefined {
  if (!tokens) return undefined;
  return tokens instanceof TokenDocumentSet ? tokens : new TokenDocumentSet(tokens);
}

/**
 * Whether anything listens to a hook now. Read as the entry's descriptor: Foundry keeps the emptied list after
 * Hooks.off, and reading the entry itself is how midi's awaited hooks are called (what the order tests record).
 */
function hookHasListeners(hook: string): boolean {
  return ((Object.getOwnPropertyDescriptor(Hooks.events, hook)?.value as unknown[] | undefined)?.length ?? 0) > 0;
}

/** Target passes that were named otherwise (new name → old): still run for macros stored under the old one */
const DEPRECATED_TARGET_PASSES: Readonly<Record<string, string>> = { preAttack: "isPreAttacked" };
/** Target passes after the use has done everything to the target: cancelling one stops its later handlers, drops nothing (per target, effects are cancelled at use.preActiveEffects with dropTargets) */
const UNDROPPABLE_TARGET_PASSES: ReadonlySet<string> = new Set(["postTargetEffectApplication"]);

/**
 * A target's pass: its point (target.<pass>), the target's macros midi's handler there; a target with no TokenDocument
 * has no point, only its macros. False: a handler cancelled it (the caller drops the target from the use)
 */
async function targetPass(workflow: Workflow, pass: string, target: TokenOrDocument, macros: () => unknown, data?: Record<string, unknown>): Promise<boolean> {
  const document = tokenFor(target);
  if (document) return runTargetPass(workflow, pass, document, macros, data);
  await macros();
  return true;
}

/** What a target macro is given: the target's actor, its canvas token (none on another scene or level) and its TokenDocument */
function targetMacroOptions(target: TokenOrDocument) {
  const tokenDocument = target instanceof TokenDocument ? target : target.document;
  return { actor: target.actor, token: tokenOf(tokenDocument) ?? null, tokenDocument };
}

/** What midi's step modules (workflowSteps/) use of a workflow's internals. Not part of MidiQOL's API. */
export interface WorkflowStepHost {
  damageButtonText(): string;
  setOtherConsumption(consumed: object | false, scaling?: number | false): void;
  targetsUpdate(): Record<string, unknown>;
  fileFinished(): void;
}
let stepHostOf: (workflow: Workflow) => WorkflowStepHost;
/** The generated WorkflowState_<name> forwarders: never a step's own implementation */
const stepForwarders = new WeakSet<Function>();
/** A new card's chat notification: core renders it, animates for 100 ms, then looks the card up again */
const NOTIFIED_CARD_MIN_AGE = 250;
export function workflowStepHost(workflow: Workflow): WorkflowStepHost { return stepHostOf(workflow); }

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

/** An optional add the roller ticks in dnd5e's roll dialog: their own (no approval, no other spender), a part of the formula */
function rollDialogOffer(c: OfferedBonus): boolean {
  return c.effect.kind === "add" && !c.apply && !c.approve && !c.approver && !c.spender && !c.scaling && !c.inputs?.length && !c.configure;
}

/**
 * A card roll button's handler, for anyone who may press it: pressed on another user's card whose use waits for that
 * roll, the roll is that use's (Workflow.askAuthorToRoll); otherwise the handler runs as it always did.
 */
export function authorRolls(kind: "attack" | "damage" | "utility", mode: string, handler: CardActionHandler): CardActionHandler {
  return async function (this: Activity, event, target, message, next) {
    if (await Workflow.askAuthorToRoll(message, kind, mode)) return undefined;
    return handler.call(this, event, target, message, next);
  };
}

/**
 * One use of an activity as midi runs it: its targets, rolls, saves, damage and effects, taken through the steps of its
 * flow, with its chat card recording its state.
 */
export class Workflow {
  /*
   * midi's steps are registered steps with a run of their own (workflowSteps/). `WorkflowState_<name>` is each one's
   * forwarder for old callers: it runs the step (the flow's variant, if any) and returns the next step's forwarder,
   * with a deprecation warning. One function per name, so comparing `currentAction` with it still works (no warning).
   */
  declare WorkflowState_Suspend: StateMethod;
  declare WorkflowState_NoAction: StateMethod;
  declare WorkflowState_Start: StateMethod;
  declare WorkflowState_AwaitTemplate: StateMethod;
  declare WorkflowState_TemplatePlaced: StateMethod;
  declare WorkflowState_AoETargetConfirmation: StateMethod;
  declare WorkflowState_Choices: StateMethod;
  declare WorkflowState_RollTable: StateMethod;
  declare WorkflowState_ValidateRoll: StateMethod;
  declare WorkflowState_PreambleComplete: StateMethod;
  declare WorkflowState_WaitForAttackRoll: StateMethod;
  declare WorkflowState_AttackRollComplete: StateMethod;
  declare WorkflowState_WaitForDamageRoll: StateMethod;
  declare WorkflowState_ConfirmRoll: StateMethod;
  declare WorkflowState_RollConfirmed: StateMethod;
  declare WorkflowState_DamageRollStarted: StateMethod;
  declare WorkflowState_DamageRollComplete: StateMethod;
  declare WorkflowState_WaitForUtilityRoll: StateMethod;
  declare WorkflowState_UtilityRollComplete: StateMethod;
  declare WorkflowState_WaitForSaves: StateMethod;
  declare WorkflowState_SavesComplete: StateMethod;
  declare WorkflowState_AllRollsComplete: StateMethod;
  declare WorkflowState_ApplyDynamicEffects: StateMethod;
  declare WorkflowState_RollFinished: StateMethod;
  declare WorkflowState_Cleanup: StateMethod;
  declare WorkflowState_Completed: StateMethod;
  declare WorkflowState_Abort: StateMethod;
  declare WorkflowState_Cancel: StateMethod;
  static {
    stepHostOf = workflow => ({
      damageButtonText: () => workflow.#damageButtonText(),
      setOtherConsumption: (consumed, scaling) => workflow.#setOtherConsumption(consumed, scaling),
      targetsUpdate: () => workflow.#targetsUpdate(),
      fileFinished: () => Workflow.#fileFinished(workflow)
    });
    for (const step of allSteps()) {
      if (!step.method || Object.prototype.hasOwnProperty.call(Workflow.prototype, step.method)) continue;
      const id = step.id;
      const method = step.method;
      const forwarder = async function (this: Workflow): Promise<WorkflowState> {
        deprecation(`midi-qol | workflow.${method}() is deprecated: midi's steps are registered steps. `
          + `To run the workflow from a step use workflow.performState("${id}"); to change what a step does use MidiQOL.steps `
          + `(replace, wrap, insert). Comparing workflow.currentAction with it still works; workflow.currentStep is the step's id.`,
          { since: RELEASES.first, until: RELEASES.usedHooks, once: true });
        const next = await this.#runOwn(id);
        return next ? (this.methodForStep(next) ?? next) : undefined;
      };
      Object.defineProperty(forwarder, "name", { value: step.method });
      stepForwarders.add(forwarder);
      Object.defineProperty(Workflow.prototype, step.method, { value: forwarder, writable: true, configurable: true });
    }
  }


  // Finished workflows (and all of them with Use Weak References) are filed as WeakRefs
  static #workflows: Map<string, WeakRef<Workflow> | Workflow> = new Map();

  /** The workflows in memory, by id: a new Map on each read (one that has been collected is rebuilt by getWorkflow) */
  static get workflows(): Map<string, Workflow> {
    const live = new WorkflowsCopy();
    for (const [id, entry] of Workflow.#workflows) {
      const workflow = entry instanceof WeakRef ? entry.deref() : entry;
      if (workflow) live.set(id, workflow);
    }
    return live.filled();
  }

  /**
   * Whether a workflow is filed weakly (finished, or Use Weak References), for tests
   * @param id the workflow's id
   */
  static heldWeakly(id: string): boolean {
    return Workflow.#workflows.get(id) instanceof WeakRef;
  }

  static clearWorkflows() {
    Workflow.#workflows = new Map();
  }
  // Workflows ended this session (removeWorkflow): never rebuilt from their cards
  static #ended = new Set<string>();
  /**
   * Removed this session (removeWorkflow): its card may stay, but the use is not rebuilt or waited on
   * @param id the workflow's id
   */
  static wasRemoved(id: string | null | undefined): boolean { return !!id && Workflow.#ended.has(id); }

  /**
   * File a finished workflow weakly: an unfinished one is held, so what macros keep on it between passes survives; a
   * finished one is rarely looked up again and is rebuilt from its card if it has been collected (getWorkflow).
   */
  static #fileFinished(workflow: Workflow) {
    const id = workflow.id;
    if (id && Workflow.#workflows.get(id) === workflow) Workflow.#workflows.set(id, new WeakRef(workflow));
  }

  /** A finished workflow running again (a re-roll): held until it finishes, unless every workflow is held weakly */
  static #holdRunning(workflow: Workflow) {
    const id = workflow.id;
    if (!useWeakReferences && id && Workflow.#workflows.get(id) instanceof WeakRef) Workflow.#workflows.set(id, workflow);
  }

  static addWorkflow(workflow: Workflow) {
    if (!workflow.id) return;
    // A collected entry is just replaced; another live workflow under the id is removed first
    const entry = Workflow.#workflows.get(workflow.id);
    const existing = entry instanceof WeakRef ? entry.deref() : entry;
    if (existing && existing !== workflow) {
      console.warn("midi-qol | addWorkflow | Workflow already exists", workflow.id);
      Workflow.removeWorkflow(workflow.id);
    }
    // After the removal, which ends the id
    Workflow.#ended.delete(workflow.id);
    // The actor's earlier uses still waiting on a roll were left unrolled
    if (!workflow.readOnly) Workflow.endRollWaits(other => other !== workflow && !!workflow.actor && other.actor?.uuid === workflow.actor.uuid);
    if (useWeakReferences) Workflow.#workflows.set(workflow.id, new WeakRef(workflow));
    else Workflow.#workflows.set(workflow.id, workflow);
  }
  // Each use's workflow by its activity: the copy midi's use() makes and dnd5e's scaled copy, both for that use alone
  static #uses = new WeakMap<object, Workflow>();
  static setUse(activity: Activity, workflow: Workflow) { Workflow.#uses.set(activity, workflow); }
  /**
   * The workflow of the use `activity` belongs to: the activity a use's hooks and macros are given (midi's or dnd5e's
   * copy for that use). For a use before its card exists, on the client running it; after that, getWorkflow(cardUuid).
   * @param activity the use's own copy of the activity; none finds nothing
   */
  static workflowFor(activity: Activity | undefined | null): Workflow | undefined { return activity ? Workflow.#uses.get(activity) : undefined; }
  /**
   * The use a template of `activity` is placed for: its workflow's id (its card's uuid) and card
   * @param activity the use's own copy of the activity
   */
  static templateWorkflowFlags(activity: Activity): { workflowId?: string, itemCardUuid?: string } {
    const workflow = Workflow.workflowFor(activity);
    return { workflowId: workflow?.itemCardUuid ? workflow.id : undefined, itemCardUuid: workflow?.itemCardUuid };
  }

  /**
   * This user's use of `activity` stopped for that roll, the most recent if several: a roll started without a use (a
   * sheet button, a macro, another module) is its roll, as the card's button would make it (attack, damage and utility
   * alike). Matched before the roll, so midi's advantage, bonuses, ammunition
   * and pre-roll macros apply. Not while a roll dialog is open for the actor: that roll is already under way.
   * @param activity the activity being rolled, matched by uuid
   * @param kind which roll the use must be waiting for
   */
  static awaitingRoll(activity: { uuid?: string | null }, kind: "attack" | "damage" | "utility"): Workflow | undefined {
    const step = kind === "attack" ? "midi-qol.WaitForAttackRoll" : kind === "damage" ? "midi-qol.WaitForDamageRoll" : "midi-qol.WaitForUtilityRoll";
    let found: Workflow | undefined;
    for (const entry of Workflow.#workflows.values()) {
      const workflow = entry instanceof WeakRef ? entry.deref() : entry;
      if (!workflow || workflow.readOnly || workflow.aborted || !workflow.suspended || !workflow.#activity) continue;
      if (!activity.uuid || workflow.#activity.uuid !== activity.uuid) continue;
      if (workflow.chatCard && workflow.chatCard.author?.id !== game.user?.id) continue;
      if (workflow.currentStep === step) found = workflow;
    }
    if (found?.actor?.uuid && rollDialogsFor(found.actor.uuid).length) return undefined;
    return found;
  }

  /**
   * The item's workflow that is executing now (a macro inside its use), the most recently filed if several
   * @param item the item whose use is looked for, matched by uuid
   */
  static runningFor(item: Item.Implementation): Workflow | undefined {
    let found: Workflow | undefined;
    for (const entry of Workflow.#workflows.values()) {
      const workflow = entry instanceof WeakRef ? entry.deref() : entry;
      if (workflow?.executingStates && workflow.item?.uuid === item.uuid) found = workflow;
    }
    return found;
  }

  /**
   * The usage card of the actor's workflow that is executing now, if any: an item use started from inside it (a macro
   * spending a resource item, a triggered activity) belongs to that card. The most recently added one wins.
   * @param actor the actor whose executing workflow is looked for, matched by uuid
   */
  static executingCardFor(actor: Actor.Implementation): ChatMessage.Implementation | undefined {
    let parent: Workflow | undefined;
    for (const entry of Workflow.#workflows.values()) {
      const workflow = entry instanceof WeakRef ? entry.deref() : entry;
      if (!workflow?.executingStates || workflow.suspended || !workflow.itemCardUuid) continue;
      if (workflow.actor?.uuid === actor.uuid) parent = workflow;
    }
    return parent ? fromUuidSync(parent.itemCardUuid!) as ChatMessage.Implementation | undefined : undefined;
  }

  /**
   * Delete an aborted workflow's card. Usage cards of other workflows linked to it (a nested use that is the real
   * result, e.g. CPR's grapple handing off to CAT) are moved to the card's own origin first, so they survive the
   * linked-card cascade.
   * @param card the aborted workflow's usage card; none does nothing
   */
  static async deleteAbortedCard(card: ChatMessage.Implementation | undefined): Promise<void> {
    if (!card) return;
    const origin = (card._source.system as { origin?: string | null } | undefined)?.origin ?? null;
    const nested = messagesFrom(card.id!, USAGE_MESSAGE_TYPE).filter(m => m.id !== card.id && m.canUserModify(game.user!, "update"));
    const path: string = "system.origin";
    if (nested.length) await ChatMessage.updateDocuments(nested.map(m => ({ _id: m.id, [path]: origin })));
    // Core posts a new card as a chat notification and looks it up again after its animation: deleted meanwhile, core throws
    const age = Date.now() - (card.timestamp ?? 0);
    const chatLog = ui.chat as unknown as { _shouldShowNotifications?(): boolean } | undefined;
    if (age < NOTIFIED_CARD_MIN_AGE && chatLog?._shouldShowNotifications?.())
      await new Promise(resolve => setTimeout(resolve, NOTIFIED_CARD_MIN_AGE - age));
    // The delete waits for the card's write in flight (ChatMessageMidi._preDeleteOperation)
    await card.delete();
  }

  /**
   * Count the workflow as executing while `fn` runs: a roll from a card button happens outside performState.
   * @param fn the work to run, with the use's fixed dice; its result is returned
   */
  async whileExecuting<T>(fn: () => Promise<T>): Promise<T> {
    this.executingStates += 1;
    try {
      // A card button's roll is the use's: its dice fixed with the use's
      return await withFixedDice(this.workflowOptions?.fixedDice, fn);
    } finally {
      await this.#endRun();
    }
  }

  // Read-only copies of other users' workflows (getWorkflow), dropped when their card changes
  static #readOnlyCopies = new Map<string, WeakRef<Workflow>>();
  static dropReadOnlyCopy(id: string | null) {
    if (id) Workflow.#readOnlyCopies.delete(id);
  }

  /**
   * The workflow of a card: the one in memory, for any user. Otherwise for the card's author the live workflow rebuilt
   * from the card; for another user a read-only copy rebuilt from the card: it does not run or write, and is never
   * updated: when the card changes it is discarded, and the next call builds a new one. With `readOnly` false another
   * user gets a live rebuild, which runs and writes the card alongside the author's (warned). A use before its card
   * exists: Workflow.workflowFor(activity).
   * @param id the workflow's id: its card's uuid
   * @param readOnly false gives another user's card a live rebuild instead of a read-only copy
   */
  static getWorkflow(id?: string | null, readOnly = true): Workflow | undefined {
    const workflow = Workflow.findWorkflow(id);
    if (workflow || !id) return workflow;
    if (/\.Activity\.[^.]+$/.test(id)) {
      deprecation("midi-qol | Workflow.getWorkflow is given a card's uuid; an activity's finds nothing: use MidiQOL.Workflow.workflowFor(activity) during a use, MidiQOL.Workflow.getWorkflow(cardUuid) once its card exists.", { since: "14.6.9", until: "14.8.0", once: true });
      return undefined;
    }
    const card = fromUuidSync(id);
    if (!(card instanceof ChatMessage) || card.author === game.user) return undefined;
    if (!readOnly) {
      const live = Workflow.#rebuild(id, { anyAuthor: true });
      if (live) console.warn(`midi-qol | getWorkflow | ${live.workflowName}: a live copy of ${card.author?.name ?? "another user"}'s workflow. It runs and writes the card as the author's does; if theirs is running too, both apply their changes, rolls, damage and effects. Use getWorkflow(uuid) for a read-only copy.`);
      return live;
    }
    return Workflow.cardView(id);
  }

  /**
   * A card's workflow to read: the one in memory, else a read-only copy (whoever the author, ended or not)
   * @param id the card's uuid
   */
  static cardView(id: string): Workflow | undefined {
    const entry = Workflow.#workflows.get(id);
    const live = entry instanceof WeakRef ? entry.deref() : entry;
    if (live) return live;
    const held = Workflow.#readOnlyCopies.get(id)?.deref();
    if (held) return held;
    const building = Workflow.#building.get(id);
    if (building) return building.workflow;
    const copy = Workflow.fromChatCardUuid(id, { readOnly: true });
    if (copy) Workflow.#readOnlyCopies.set(id, new WeakRef(copy));
    return copy;
  }

  /**
   * The workflow a card's damage button rolls for: the one in memory, else for a completed use a read-only copy (its
   * re-roll reads it). False while that workflow is running, after saying so.
   * @param message the usage card the button is on
   */
  static forDamageButton(message: ChatMessage.Implementation | undefined): Workflow | undefined | false {
    if (!message?.uuid) return undefined;
    const workflow = Workflow.findWorkflow(message.uuid)
      ?? (Workflow.cardResumePoint(message) === "WorkflowState_Completed" ? Workflow.cardView(message.uuid) : undefined);
    if (workflow && !workflow.readOnly && !workflow.suspended) {
      ui.notifications?.warn(i18nFormat("midi-qol.WorkflowRunning", { name: workflow.item?.name ?? "" }));
      return false;
    }
    return workflow;
  }

  /**
   * Damage rolled again for a completed use, as dnd5e rolls another damage message: a damage-only workflow on its own
   * card, with the use's targets, hits and saves, and its own undo; the use and its card are left as they are.
   * @param first the completed use's workflow
   * @param activity the activity whose damage is rolled
   * @param config dnd5e's damage roll config; its `event` becomes the new workflow's
   * @param dialog dnd5e's roll dialog config, passed to rollDamage
   * @param message dnd5e's roll message config, passed to rollDamage
   */
  static async rerollDamage(first: Workflow, activity: Activity, config: Record<string, any>, dialog: Record<string, any>, message: Record<string, any>) {
    const source = first.chatCard?.toObject() as Record<string, any> | undefined;
    if (!source) return;
    // The card as the use made it (its buttons, sources and other modules' flags), without the use's results; the roller's
    const { _id, timestamp, _stats, author, ...data } = source;
    data.rolls = [];
    const midi = data.system?.midi ?? {};
    for (const key of ["state", "records", "sections", "progress", "attackRollCount", "damageRollCount", "followUps"]) delete midi[key];
    // The use's consumption and concentration stay the use's: the re-roll's Refund would refund them again
    if (data.system) for (const key of ["deltas", "concentration"]) delete data.system[key];
    const workflow = new Workflow(first.actor, activity, first.speaker, new TokenDocumentSet(first.targets),
      { workflowOptions: { ...first.workflowOptions }, event: config.event, storeWorkflow: false });
    const card = await CONFIG.ChatMessage.documentClass.create(data as ChatMessage.CreateData);
    if (!card) return;
    workflow.id = card.uuid;
    workflow.itemCardUuid = card.uuid;
    workflow.damageOnly = true;
    workflow.hitTargets = new TokenDocumentSet(first.hitTargets);
    workflow.hitTargetsEC = new TokenDocumentSet(first.hitTargetsEC);
    workflow.saves = new TokenDocumentSet(first.saves);
    workflow.failedSaves = new TokenDocumentSet(first.failedSaves);
    workflow.superSavers = new TokenDocumentSet(first.superSavers);
    workflow.semiSuperSavers = new TokenDocumentSet(first.semiSuperSavers);
    workflow.criticalSaves = new TokenDocumentSet(first.criticalSaves);
    workflow.fumbleSaves = new TokenDocumentSet(first.fumbleSaves);
    workflow.isCritical = first.isCritical;
    Workflow.addWorkflow(workflow);
    if (configSettings.undoWorkflow) await saveUndoData(workflow);
    workflow.currentAction = "midi-qol.WaitForDamageRoll";
    workflow.suspended = true;
    return activity.rollDamage({ ...config, workflow }, dialog, message);
  }

  /**
   * midi's own lookup: the workflow in memory, or rebuilt from its card for the card's author; never a read-only copy
   * @param id the workflow's id: its card's uuid
   */
  static findWorkflow(id?: string | null): Workflow | undefined {
    if (debugEnabled > 0) warn("Get workflow ", id, Workflow.#workflows.get(id ?? ""))
    if (debugEnabled > 1) debug("Get workflow ", id, Workflow.#workflows.get(id ?? ""))
    if (!id) return;
    const entry = Workflow.#workflows.get(id);
    const live = entry instanceof WeakRef ? entry.deref() : entry;
    if (live) return live;
    // Being rebuilt (asked again from inside the rebuild, its hook): that one, or nothing while it is constructed
    const building = Workflow.#building.get(id);
    if (building) return building.readOnly ? undefined : building.workflow;
    // Rebuilt from its card once, also after its weak entry was collected: filed under the card, so later calls find it
    if (fromUuidSync(id) instanceof ChatMessage) return Workflow.#rebuild(id);
    return undefined;
  }

  /** Cards whose workflow is being rebuilt: undefined while it is constructed, then the workflow while its hook runs */
  static #building = new Map<string, { workflow?: Workflow, readOnly: boolean }>();

  static #rebuild(id: string, options: { anyAuthor?: boolean } = {}): Workflow | undefined {
    const rebuilt = Workflow.fromChatCardUuid(id, options);
    if (!rebuilt) return undefined;
    Workflow.addWorkflow(rebuilt);
    if (rebuilt.currentStep === "midi-qol.Completed") Workflow.#fileFinished(rebuilt);
    return rebuilt;
  }

  /** @deprecated workflows are not found by activity uuid: Workflow.workflowFor(activity) during a use, getWorkflow(cardUuid) after */
  static getWorkflowByActivityUuid(_activityUuid?: string): Workflow | undefined {
    if (!deprecation("midi-qol | Workflow.getWorkflowByActivityUuid is deprecated and finds nothing: use MidiQOL.Workflow.workflowFor(activity) during a use, MidiQOL.Workflow.getWorkflow(cardUuid) once its card exists.", { since: "14.6.9", until: "14.8.0", once: true }))
      throw removedError("Workflow.getWorkflowByActivityUuid", "14.8.0", "use MidiQOL.Workflow.workflowFor(activity) during a use, MidiQOL.Workflow.getWorkflow(cardUuid) after");
    return undefined;
  }
  static deleteWorkflow(id: string | null) {
    if (!id) return;
    // Its card is gone: nobody is waited for on its behalf
    const entry = Workflow.#workflows.get(id);
    const workflow = entry instanceof WeakRef ? entry.deref() : entry;
    if (workflow) {
      workflow.endRollWait();
      endPlayerWaitsOwnedBy(workflow);
    }
    Workflow.#workflows.delete(id);
  }

  /**
   * The workflow of a card, rebuilt from it after a reload. Only for the card's author, whose client ran the workflow
   * (elsewhere it would be a second copy of one still running), unless `readOnly` (a copy that does not run or write) or
   * `anyAuthor` (a live second copy: getWorkflow warns). Never one removed this session. Only workflow classes built like
   * Workflow itself.
   * @param chatCardUuid the usage card's uuid
   * @param options `readOnly`: a copy for any user that does not run or write; `anyAuthor`: a live copy for a user who is not the author
   */
  static fromChatCardUuid(chatCardUuid: string, options: { readOnly?: boolean, anyAuthor?: boolean } = {}): Workflow | undefined {
    const card = fromUuidSync(chatCardUuid);
    const author = card instanceof ChatMessage && (card.author === game.user || options.readOnly || options.anyAuthor);
    if (!author || (!options.readOnly && Workflow.#ended.has(chatCardUuid))) return undefined;
    const className: string | undefined = cardMidi(card).state?.workflowClass;
    const WorkflowClass = className ? RESTORABLE_WORKFLOWS[className] : undefined;
    if (!WorkflowClass) return undefined;
    // A card that failed is retried only once it has changed
    const modified = card._stats.modifiedTime ?? 0;
    if (Workflow.#unrestorable.get(chatCardUuid) === modified) return undefined;
    // Asked for again from inside its own rebuild (the constructor, the hook's listeners): no second rebuild
    if (Workflow.#building.has(chatCardUuid)) return undefined;
    const building: { workflow?: Workflow, readOnly: boolean } = { readOnly: !!options.readOnly };
    Workflow.#building.set(chatCardUuid, building);
    try {
      const workflow = new WorkflowClass(null, null, null, null, { chatCardUuid, readOnly: options.readOnly });
      building.workflow = workflow;
      // For what isn't item or activity data (the card keeps those): a module's own state, from its own flags
      Hooks.callAll("midi-qol.workflowRebuilt", workflow, card, { readOnly: !!options.readOnly });
      return workflow;
    } catch (err) {
      Workflow.#unrestorable.set(chatCardUuid, modified);
      TroubleShooter.recordError(err, `fromChatCardUuid | could not restore the workflow of ${chatCardUuid}`);
      return undefined;
    } finally {
      Workflow.#building.delete(chatCardUuid);
    }
  }
  static #unrestorable = new Map<string, number>();

  /**
   * A change to a card; `workflow.chatCard` includes it at once. During a run the use's card (its own, or the one it
   * adds to) is written where a result is shown, a person is waited on and as the run ends; outside one (a card button,
   * the hub's answer), or for another card, nothing else will, so it is written now and waited for.
   */
  async performThrottledUpdate(chatCard: ChatMessage.Implementation, updates: ChatMessage.UpdateData) {
    if (this.readOnly || !chatCard?.uuid) return;
    changeCard(chatCard.uuid, updates as Record<string, any>, chatCard.uuid === this.itemCardUuid ? this.#prepareCardWrite : undefined);
    if (!this.executingStates || chatCard.uuid !== this.itemCardUuid) await writeCardNow(chatCard.uuid);
  }

  /** As the card's write takes its changes: what the workflow changed in place, which no setter sees */
  #prepareCardWrite = () => {
    this.#syncWorkflowOptions();
    this.#persisted.syncTokenSets();
    this.#syncUseChanges();
  };

  /** What the use changed in its item and activity (a macro's modified copy), on the card for a rebuilt workflow */
  #syncUseChanges() {
    const card = this.#ownCard();
    if (!card || !this.#item || !this.#activity) return;
    const json = useChangesJson(card, this.#item, this.#activity);
    if (json !== this.#persisted.scalar<string | undefined>("useChanges", undefined)) this.#persisted.setScalar("useChanges", json);
  }

  /** The card's changes so far written now: a person or another client is about to look at it */
  async flushCardWrites(): Promise<void> {
    if (this.readOnly) return;
    // A workflow adding to another use's card writes what it added; that card's state is the other use's
    if (this.ownsCard) this.#prepareCardWrite();
    await writeCardNow(this.itemCardUuid);
  }


  /**
   * Write one section of the card (system.midi.sections), with the workflow's rolls
   * @param name the section's name
   * @param section the section's new content
   * @param extraUpdates other card updates written in the same update
   */
  async setCardSection(
    name: SectionName,
    section: MidiCardSection,
    extraUpdates: Record<string, unknown> = {}
  ): Promise<void> {
    const chatCard = this.chatCard;
    if (!chatCard) return;
    this.#persistRolls();
    await this.performThrottledUpdate(chatCard, this.#sectionsUpdate({ [name]: section }, extraUpdates));
  }

  #itemCardUuid: string | undefined;
  get itemCardUuid(): string | undefined { return this.#itemCardUuid; }
  set itemCardUuid(uuid: string | null | undefined) {
    this.#itemCardUuid = uuid ?? undefined;
    this.#storeUnstored();
  }

  /** A copy of another user's workflow (getWorkflow): it does not run or write the card */
  readOnly = false;

  /** A workflow keeps its state on its own card, the one it is registered under; never on another workflow's card */
  get ownsCard(): boolean {
    return !!this.itemCardUuid && this.itemCardUuid === this.id;
  }

  // Written before the workflow has its card; stored when it gets it
  #unstored: Record<string, unknown> = {};

  /** By path; queued in the card's update cache: written with its next (throttled) update, never on its own */
  #persistFields(updates: Record<string, unknown>, quiet = false): void {
    if (this.ownsCard) this.#cacheCardUpdates(updates, quiet);
    else Object.assign(this.#unstored, updates);
  }

  #storeUnstored() {
    if (!this.ownsCard || foundry.utils.isEmpty(this.#unstored)) return;
    this.#cacheCardUpdates(this.#unstored);
    this.#unstored = {};
  }

  /** The workflow's own card with its queued changes: what a rebuilt workflow reads its state from */
  #ownCard(): ChatMessage.Implementation | undefined {
    return this.ownsCard ? getCachedDocument(this.itemCardUuid) : undefined;
  }

  /**
   * The card's `rolls`: every roll the workflow holds (chatRolls), the only writer of them. Called by the store when a roll
   * is set and by each display, which also covers rolls changed in place (attribution) and save rolls.
   */
  #persistRolls(): void {
    if (!this.ownsCard) return;
    // Rolls another workflow added (a damage-only workflow's) stay theirs
    const added = ((getCachedDocument(this.itemCardUuid)?.rolls ?? []) as Roll[]).filter(roll => addedByOther(roll, this.id ?? ""));
    this.#cacheCardUpdates({ rolls: [...this.chatRolls, ...added] });
  }

  #writeAsked = false;
  /** Queued for the card's next write; a read-only copy queues nothing (the queue is the card's, not the workflow's) */
  #cacheCardUpdates(updates: Record<string, unknown>, quiet = false) {
    if (this.readOnly) return;
    changeCard(this.id, updates, this.#prepareCardWrite, quiet);
    // Outside a run nothing else writes them: once, after the changes made together. A new use's go with its first run
    const starting = () => this.stateTransitionCount === undefined && !this.#fromCard;
    if (this.executingStates || quiet || this.#writeAsked || starting()) return;
    this.#writeAsked = true;
    queueMicrotask(() => {
      this.#writeAsked = false;
      if (!this.executingStates && !starting()) void this.flushCardWrites();
    });
  }

  #persisted = new CardStateStore((updates, quiet) => this.#persistFields(updates, quiet), () => this.#persistRolls());

  /** The targets roll a defence instead of the attack being checked against AC (ActiveDefenceWorkflow) */
  get useActiveDefence() { return false; }
  get actor(): Actor.Implementation {
    return this.activity?.actor!;
  }

  /** @deprecated the same flag as `aborted` */
  get abort(): boolean { return this.aborted; }
  set abort(value: boolean | undefined) { this.aborted = !!value; }


  // Not stored: a rebuilt workflow takes its card's speaker's token (#restoreFromCard)
  token: Token.Implementation | undefined;

  get workflowOptions(): WorkflowOptions {
    return this.#persisted.scalar<WorkflowOptions>("workflowOptions", {});
  }
  // Stored as #mergeWorkflowOptions stores them: the caller's options, with what this assignment changes from the merged ones
  set workflowOptions(given: WorkflowOptions) {
    // Called as a critical or fumble: the use's own, never an option handed on to the uses it starts
    const { isCritical, isFumble, ...workflowOptions } = given;
    if (isCritical || isFumble) this.callAs({ critical: !!isCritical, fumble: !!isFumble });
    this.#callerOptions = { ...this.#callerOptions, ...diffOptions(this.#mergedOptions, workflowOptions) };
    this.#mergedOptions = foundry.utils.deepClone(workflowOptions);
    const callerOptions = this.#callerOptions;
    this.#persisted.setWorkflowOptions(workflowOptions, () => cardWorkflowOptions(callerOptions));
  }
  #callerOptions: WorkflowOptions = {};

  /** What the use was called as (midiOptions / workflowOptions isCritical, isFumble): its roll's critical or fumble */
  #called: { critical?: boolean, fumble?: boolean } = {};
  /**
   * Call the use a critical or a fumble, whatever its roll: the attack's (every target's), or the damage's of a use
   * with no attack roll (a rider started by a critical hit)
   * @param as which: critical, fumble
   */
  callAs(as: { critical?: boolean, fumble?: boolean }): void {
    if (as.critical) this.#called.critical = true;
    if (as.fumble) this.#called.fumble = true;
    this.#applyCalled();
  }
  #applyCalled(): void {
    const label = i18n("midi-qol.ActivityUse");
    if (this.#called.critical) this.#attackRollModifierTracker.critical.setOverride(true, "activity.use", label);
    if (this.#called.fumble) this.#attackRollModifierTracker.fumble.setOverride(true, "activity.use", label);
  }
  /**
   * Changes made in place (midi's ignoreUserTargets, macros) added to what the card stores. Only values that survive JSON:
   * the rest (CAT's activity, the use's event, Sets) is per-use state, never stored.
   */
  #syncWorkflowOptions() {
    // Only what can be stored is compared: the rest (an event, a module's object) need not be comparable
    const changed = foundry.utils.diffObject((jsonSafe(this.#mergedOptions) ?? {}) as WorkflowOptions, (jsonSafe(this.workflowOptions) ?? {}) as WorkflowOptions) as WorkflowOptions;
    this.#mergedOptions = foundry.utils.deepClone(this.workflowOptions);
    if (!changed || foundry.utils.isEmpty(changed)) return;
    this.#callerOptions = foundry.utils.mergeObject(foundry.utils.deepClone(this.#callerOptions), changed) as WorkflowOptions;
    const callerOptions = this.#callerOptions;
    this.#persisted.setWorkflowOptions(this.workflowOptions, () => cardWorkflowOptions(callerOptions));
  }
  // As last merged or assigned: a change made in place since is found by comparing with it
  #mergedOptions: WorkflowOptions = {};

  get needItemCard(): boolean { return !!this.itemCardUuid };

  #activity: Activity | undefined;
  get activity(): Activity {
    if (!this.#activity) {
      const message = `midi-qol | get activity() | Could not find activity for workflow ${this.id}`;
      TroubleShooter.recordError(new Error(message));
      error(message);
    }
    return this.#activity!;
  }
  set activity(activity: Activity) {
    this.#activity = activity;
  }

  /**
   * The activity a card button runs for this use. A button runs the activity dnd5e finds from the card, the original:
   * when it is the workflow's own activity (same uuid), the workflow's copy is kept and run (a macro's modified copy
   * stays the use's); another activity becomes the workflow's.
   * @param activity the activity dnd5e found from the card
   */
  activityFor<T extends Activity>(activity: T): T {
    if (this.#activity && this.#activity.uuid === activity.uuid) return this.#activity as T;
    this.activity = activity;
    return activity;
  }

  // Undefined only while a card's workflow is rebuilt without its item (reported in #restoreFromCard)
  #item: Item.Implementation | undefined;
  get item(): Item.Implementation {
    return this.#item!;
  }
  set item(item: Item.Implementation) {
    this.#item = item;
  }


  // A rebuilt workflow's is its card's
  #speaker: ChatMessage.SpeakerData | undefined = undefined;
  get speaker(): ChatMessage.SpeakerData {
    return this.#speaker!;
  }
  set speaker(speaker: ChatMessage.SpeakerData) {
    // TODO do an equals check on the stored and passed speaker
    this.#speaker = speaker;
    if (this.ownsCard) this.#cacheCardUpdates({ speaker });
  }

  get attackingToken() {
    return this.token
  }
  get attackingTokenDocument(): TokenDocument.Implementation | undefined {
    return this.tokenDocument;
  }
  get tokenUuid() {
    return this.token?.document.uuid;
  }
  /** The using token's TokenDocument: what the workflow's token sets hold (workflow.token stays the placeable) */
  get tokenDocument(): TokenDocument.Implementation | undefined {
    return this.token?.document ?? undefined;
  }

  get targets(): TokenDocumentSet { return this.#persisted.tokenSet("targets"); }
  set targets(targets: Set<TokenOrDocument>) { this.#persisted.setTokenSet("targets", targets ?? new Set()); }

  // Worked out again when the workflow is rebuilt (setupCanSeeSense)
  /** The targets that see / sense the actor; `tokenCanSee` / `tokenCanSense`: the targets the actor sees / senses */
  targetsCanSee: Set<Token.Implementation> = new Set();
  targetsCanSense: Set<Token.Implementation> = new Set();
  tokenCanSee: Set<Token.Implementation> = new Set();
  tokenCanSense: Set<Token.Implementation> = new Set();

  /** The use's templates (regions): replace the array to change it, a change in place isn't stored */
  get templateUuids(): string[] { return this.#persisted.scalar<string[]>("templateUuids", []); }
  /**
   * The use's choices (lib/choices.ts) by id: those the Choices step stored, and dnd5e's own damage type pick
   * (`damageType`, read from the rolls) unless the activity declares a choice of that id
   */
  get choices(): Record<string, ChoiceValue> {
    const result: Record<string, ChoiceValue> = {};
    const rolled = rolledDamageTypeChoice(this);
    if (rolled) result.damageType = rolled;
    for (const { id, value } of this.#persisted.scalar<StoredChoice[]>("choices", [])) result[id] = value;
    return result;
  }
  setChoice(id: string, value: ChoiceValue): void {
    if (this.readOnly) return;
    const kept = this.#persisted.scalar<StoredChoice[]>("choices", []).filter(choice => choice.id !== id);
    this.#persisted.setScalar("choices", [...kept, { id, value }]);
  }
  /**
   * The choices of the cast this use is part of that go with it (choose.keep: Careful Spell's protected creatures), by
   * rule id: those the use that launched it gave it, and its own. A use it launches is given them; a new cast has none
   */
  get castChoices(): Record<string, unknown> {
    return { ...(this.workflowOptions?.castChoices ?? {}), ...this.#persisted.scalar<Record<string, unknown>>("castChoices", {}) };
  }
  setCastChoice(id: string, value: unknown): void {
    if (this.readOnly) return;
    this.#persisted.setScalar("castChoices", { ...this.#persisted.scalar<Record<string, unknown>>("castChoices", {}), [id]: value });
  }
  /** Where the use is held for the GM (lib/holds.ts), stored on its card; undefined when it isn't */
  get hold(): UseHold | undefined { return this.#persisted.scalar<UseHold | undefined>("hold", undefined) ?? undefined; }
  set hold(hold: UseHold | undefined) { if (!this.readOnly) this.#persisted.setScalar("hold", hold); }
  /** The hold points released (the hold step, run again, goes on) */
  get holdsReleased(): readonly string[] { return this.#persisted.scalar<string[]>("holdsReleased", []); }
  releaseHoldPoint(point: string): void { if (!this.readOnly && !this.holdsReleased.includes(point)) this.#persisted.setScalar("holdsReleased", [...this.holdsReleased, point]); }
  /** The GM's changes to the outcome (lib/holds.ts) */
  get gmEdits(): GmEdits { return this.#persisted.scalar<GmEdits | undefined>("gmEdits", undefined) ?? {}; }
  set gmEdits(edits: GmEdits) { if (!this.readOnly) this.#persisted.setScalar("gmEdits", edits); }

  /** The use's redirections, in order: a target replaced by another (`to`), or dropped / missed (`to` absent) */
  get redirections(): readonly UseRedirection[] { return this.#persisted.scalar<UseRedirection[]>("redirections", []); }
  /**
   * `from` is replaced by `to` in the use (dropped from it when absent), and the change recorded
   * @param from the target redirected away from
   * @param to the new target; none drops `from`
   * @param record the redirection's `label` (what did it) and `at` (the event)
   */
  redirect(from: TokenDocument.Implementation, to: TokenDocument.Implementation | undefined, record: Omit<UseRedirection, "from" | "to">): void {
    if (this.readOnly || !from.uuid) return;
    const replace = (set: TokenDocumentSet) => new TokenDocumentSet(set.documents.flatMap(doc => doc === from ? (to && !set.has(to) ? [to] : []) : [doc]));
    if (this.targets.has(from)) this.targets = replace(this.targets);
    if (this.hitTargets.has(from)) this.hitTargets = new TokenDocumentSet(this.hitTargets.documents.filter(doc => doc !== from));
    if (this.hitTargetsEC.has(from)) this.hitTargetsEC = new TokenDocumentSet(this.hitTargetsEC.documents.filter(doc => doc !== from));
    this.noteRedirection({ from: from.uuid, ...(to?.uuid ? { to: to.uuid } : {}), ...record });
  }
  /**
   * A redirection recorded without changing the targets (a hit turned into a miss: Mirror Image's duplicate)
   * @param record the redirection, appended to the use's list
   */
  noteRedirection(record: UseRedirection): void {
    if (this.readOnly) return;
    this.#persisted.setScalar("redirections", [...this.redirections, record]);
  }
  /**
   * The use has no further effect on these creatures: dropped from its targets (redirect), the card noting why
   * @param targets the creatures
   * @param label what did it: the note's reason and the redirection's label
   * @param at the point it happened at
   */
  async dropTargets(targets: readonly TokenDocument.Implementation[], label: string, at: string): Promise<void> {
    const dropped = targets.filter(target => !!target.uuid && !this.isDropped(target));
    for (const target of dropped) this.redirect(target, undefined, { label, at });
    if (!dropped.length || this.readOnly || !this.chatCard) return;
    const text = i18nFormat("midi-qol.UseNoEffectOn", { reason: label, targets: dropped.map(target => target.name).join(", ") });
    await addCardNote(this.chatCard, `<p>${text}</p>`, { anchor: "top", key: `midi-qol.noEffect.${label.slugify()}.${at}.${dropped.map(target => target.id).join(".")}`, cssClass: "midi-qol-use-failed" });
  }
  /** Dropped from the use (dropTargets, a redirection to nobody): redirected away and no longer among its targets */
  isDropped(target: TokenDocument.Implementation): boolean {
    return !!target.uuid && !this.targets.has(target) && this.redirections.some(r => r.from === target.uuid && !r.to);
  }
  /**
   * The user's targets read again during the use (between rolls), keeping the use's redirections: a target dropped or
   * replaced stays out, its replacement stays in
   */
  rereadTargets(): Set<TokenOrDocument> {
    const reread = userTargetsKeepingUndrawn(this.targets);
    if (!this.redirections.length) return reread;
    const away = new Set(this.redirections.map(r => r.from).filter(uuid => !this.targets.documents.some(doc => doc.uuid === uuid)));
    const kept = new Set([...reread].filter(target => !away.has(tokenFor(target)?.uuid ?? "")));
    const keptDocuments = new Set([...kept].map(target => tokenFor(target)));
    for (const doc of this.targets.documents) if (this.redirections.some(r => r.to === doc.uuid) && !keptDocuments.has(doc)) kept.add(doc);
    return kept;
  }
  /** Snapshot tags fixed at the use's resolution (lib/tags.ts) */
  get tagSnapshots(): readonly TagSnapshot[] { return this.#persisted.scalar<TagSnapshot[]>("tagSnapshots", []); }
  recordTagSnapshot(snapshot: TagSnapshot): void {
    if (this.readOnly) return;
    const kept = this.tagSnapshots.filter(other => other.tag !== snapshot.tag || other.target !== snapshot.target);
    this.#persisted.setScalar("tagSnapshots", [...kept, snapshot]);
  }
  set templateUuids(templateUuids: string[]) { this.#persisted.setScalar("templateUuids", [...templateUuids]); }
  expectedTemplateCount: number = 0;

  // Backward compat: templateUuid returns the first template UUID
  get templateUuid(): string {
    if (this.templateUuids.length > 0) return this.templateUuids[0];
    return "";
  }
  set templateUuid(templateUuid: string) {
    if (templateUuid && !this.templateUuids.includes(templateUuid)) this.templateUuids = [...this.templateUuids, templateUuid];
  }

  // v14: templates are backed by Regions — this may return either a MeasuredTemplateDocument or RegionDocument
  get template(): MeasuredTemplateDocument.Implementation | RegionDocument.Implementation | undefined {
    if (!this.templateUuid) return undefined;
    const doc = fromUuidSync(this.templateUuid);
    if (doc instanceof MeasuredTemplateDocument) return doc;
    if (doc instanceof RegionDocument) return doc;
    return undefined;
  }
  set template(template: MeasuredTemplateDocument.Implementation | RegionDocument.Implementation | undefined) {
    if (template?.uuid) this.templateUuid = template.uuid;
  }

  get templateId() {
    if (!this.templateUuid || typeof this.templateUuid !== "string") return;
    return this.templateUuid.split(".").at(-1);
  }

  /** When the use started, the actor was a combatant (of any combat) */
  get inCombat(): boolean { return this.#persisted.scalar("inCombat", false); }
  set inCombat(inCombat: boolean) { this.#persisted.setScalar("inCombat", inCombat); }
  /** When the use started, it was the actor's turn in a started combat */
  get isTurn(): boolean { return this.#persisted.scalar("isTurn", false); }
  set isTurn(isTurn: boolean) { this.#persisted.setScalar("isTurn", isTurn); }
  AoO: boolean = false;

  #damageList: DamageListEntry[] = [];
  #targetDamage: Record<string, DamageListEntry[]> | undefined;
  // A rebuilt use's damage lists, worked out when first read: from its damage cards (as applied), and for a use whose
  // damage step was reached, the targets no card records as the rolls would do now (reconstructDamageLists)
  #damageFromCards = false;
  #damageReached = false;
  /** Each target's damage record from the damage application */
  get damageList(): DamageListEntry[] {
    this.#loadDamageFromCards();
    return this.#damageList;
  }
  set damageList(damageList: DamageListEntry[]) {
    this.#damageFromCards = false;
    this.#damageList = damageList;
  }
  /** Each target's damage entries, one per list */
  get targetDamage(): Record<string, DamageListEntry[]> | undefined {
    this.#loadDamageFromCards();
    return this.#targetDamage;
  }
  set targetDamage(targetDamage: Record<string, DamageListEntry[]> | undefined) {
    this.#damageFromCards = false;
    this.#targetDamage = targetDamage;
  }
  #loadDamageFromCards(): void {
    const cardId = this.itemCardId;
    if (!this.#damageFromCards || !cardId) return;
    this.#damageFromCards = false;
    this.#damageList = [];
    this.#targetDamage = {};
    // The card keeps what undo needs; who was hit or saved, and the crit, are the use's own
    for (const stored of useDamageList(cardId)) {
      const uuid = stored.targetUuid;
      const entry: DamageListEntry = { ...stored, actorId: getActor(stored.actorUuid)?.id ?? "", critical: this.isCritical,
        isHit: this.hitTargets.has(uuid) || this.hitTargetsEC.has(uuid), saved: this.saves.has(uuid), semiSuperSaver: this.semiSuperSavers.has(uuid),
        superSaver: this.superSavers.has(uuid), sceneId: foundry.utils.parseUuid(uuid)?.primaryId ?? "",
        tempDamage: (stored.oldTempHP ?? 0) - (stored.newTempHP ?? 0), details: [] };
      this.#damageList.push(entry);
      (this.#targetDamage[uuid] ??= []).push(entry);
    }
    const unrecorded = new Set(this.targets.uuids.filter(uuid => !this.#targetDamage?.[uuid]));
    if (!this.#damageReached || !unrecorded.size) return;
    const worked = reconstructDamageLists(this, unrecorded);
    this.#damageList.push(...worked.damageList);
    Object.assign(this.#targetDamage, worked.targetDamage);
  }

  saveDisplayFlavor: string | undefined;

  /** Its card's uuid, which it is filed under: undefined for a use until its card exists (a workflow with no card of its own has a generated id) */
  #id: string | undefined;
  #ids = new Set<string>();
  get id(): string | undefined { return this.#id }
  /** The use's own key, from its start to its end: what to narrow a handler to (`about: { use: workflow.key }`) before its card, and so its id, exists */
  readonly key: string = foundry.utils.randomID();
  /** Its key and every id it has had: what a handler narrowed to the use may have been given */
  get ids(): string[] { return [this.key, ...this.#ids]; }
  set id(id: string | null | undefined) {
    this.#id = id ?? undefined;
    if (id) this.#ids.add(id);
    this.#storeUnstored();
  }

  get uuid() {
    if (debugEnabled > 0) warn(`workflow.uuid is deprecated. Use workflow.id to reference the workflow and workflow.itemUuid to reference the item instead.
      Returning ${this.activity.uuid} workflowId: ${this.id}`);
    return this.activity.uuid;
  }

  // Not stored: a workflow rebuilt from its card is suspended
  suspended: boolean = false;

  /** The step the workflow is in or waits in (steps/steps.ts) */
  #currentStep: string | undefined;
  get currentStep(): string | undefined {
    return this.#currentStep;
  }
  /** The current step's method: compatible with comparing against `workflow.WorkflowState_<name>` */
  get currentAction(): StateMethod | undefined {
    return this.methodForStep(this.#currentStep);
  }
  set currentAction(currentAction: WorkflowState | string) {
    // A step id that isn't registered here is kept: running it stops the use with a message (#runStep)
    this.#currentStep = Workflow.stepIdOf(currentAction) ?? (typeof currentAction === "string" ? currentAction : undefined);
    if (this.#currentStep === "midi-qol.SavesComplete") {
      this.#savesResolved = true;
      // Whose save the use rolled ("": none): another added activity's save is rolled apart (rollAddedSaves)
      this.#usesSaveOf ??= this.saveActivity?.uuid ?? "";
    }
    this.#persisted.setPlace("workflowClass", this.constructor.name);
    // A rebuilt workflow works out where it waits from its card (cardResumePoint) and reads the step only for one a
    // module inserted: midi's own goes with the card's next write, the last one as the use ends
    const own = !!getStep(this.#currentStep ?? "")?.method && this.#currentStep !== "midi-qol.Completed" && this.#currentStep !== "midi-qol.Abort";
    this.#persisted.setPlace("step", this.#currentStep, own);
  }

  /**
   * A step's id from a step id or a workflow state method (`this.WorkflowState_<name>`, as callers pass it)
   * @param state a step id, a state method or a state method's name
   */
  static stepIdOf(state: WorkflowState | string | undefined): string | undefined {
    if (typeof state === "string") return getStep(state)?.id ?? stepForMethod(state)?.id;
    return stepForMethod(state?.name?.replace(/^bound /, ""))?.id;
  }

  /**
   * The method that runs a step on this workflow (its class's override, if it has one)
   * @param id the step's id
   */
  methodForStep(id: string | undefined): StateMethod | undefined {
    const method = id ? getStep(id)?.method : undefined;
    return method ? (this as any)[method] : undefined;
  }

  /** The flow this workflow follows (steps/flows.ts) */
  get flowId(): string {
    if (this.damageOnly && this.constructor === Workflow) return "midi-qol.damageReroll";
    return (this.constructor as typeof Workflow).flowId;
  }
  static flowId = "midi-qol.standard";

  /**
   * The state a workflow rebuilt from `card` waits in, worked out from the card: what has been placed, rolled and
   * confirmed. Undefined for a card with no workflow.
   * @param card the usage card
   */
  static cardResumePoint(card: ChatMessage.Implementation | undefined): string | undefined {
    const midi = cardMidi(card);
    if (!card || !midi.state?.workflowClass) return undefined;
    const progress = midi.progress ?? {};
    if (progress.finished || progress.attacksSplit) return "WorkflowState_Completed";
    const activity = (card as Dnd5eChatMessage).getAssociatedActivity?.() as Activity | undefined;
    const rolled = new Set(card.rolls.map(roll => rollTypeOf(roll)));
    const templates = expectedTemplateCount(activity);
    if ((midi.state.templateUuids?.length ?? 0) < templates) return "WorkflowState_AwaitTemplate";
    if (activity?.roll?.formula && !rolled.has("utility")) return "WorkflowState_WaitForUtilityRoll";
    if (activity?.attack && !rolled.has("attack")) return "WorkflowState_WaitForAttackRoll";
    const other = activity?.otherActivity;
    const damages = activity?.hasDamage || other?.hasDamage || activity?.hasHealing || other?.hasHealing;
    if (damages && !cardDamageRolls(card, MQDamageRollTypes).length) return "WorkflowState_WaitForDamageRoll";
    if (midi.confirmAttackDamage && !progress.confirmed) return "WorkflowState_ConfirmRoll";
    return "WorkflowState_Completed";
  }

  /**
   * The attack's critical: against the target being checked while its hit is worked out, then against any target it hit
   * (the damage's, while damage is one roll for every target), else the roll's own. Setting it decides for every target.
   */
  get isCritical(): boolean {
    const hits = this.#hitUuids();
    return this.#againstTargets(part => part.critical, hits.length ? hits : this.targets.uuids);
  }
  set isCritical(isCritical: boolean) {
    this.attackRollModifierTracker.critical.setOverride(isCritical, "direct", "Direct assignment");
    for (const part of this.#targetParts.values()) part.critical.clearOverride();
    this.#persistAttackTracker();
  }

  /** The attack's fumble: against the target being checked, then against any target, else the roll's own */
  get isFumble(): boolean {
    return this.#againstTargets(part => part.fumble, this.targets.uuids);
  }
  set isFumble(isFumble: boolean) {
    this.attackRollModifierTracker.fumble.setOverride(isFumble, "direct", "Direct assignment");
    for (const part of this.#targetParts.values()) part.fumble.clearOverride();
    this.#persistAttackTracker();
  }

  /** Whether the attack hit: a target hit, or with hits not checked the attack roll's own result */
  get isHit(): boolean {
    return configSettings.autoCheckHit === "none" ? !!(this.attackRoll as { isSuccess?: boolean } | undefined)?.isSuccess : this.hitTargets.count > 0;
  }
  /** Whether the attack was a glancing blow on a target (Challenge Mode Armor: at least its EC, not above its AC) */
  get isHitEC(): boolean {
    return this.hitTargetsEC.count > 0;
  }

  /** A damage-only workflow's damage is its other damage (shown and stored as other damage), not its main damage */
  useOther = false;

  /** A damage roll on its own (rerollDamage, DamageOnlyWorkflow): targets, hits and saves given; no effects or use-level passes */
  get damageOnly(): boolean { return this.#persisted.scalar("damageOnly", false); }
  set damageOnly(damageOnly: boolean) { this.#persisted.setScalar("damageOnly", damageOnly); }

  /** dnd5e 6.1's attacker ignore/downgrade rules from the use's damage rolls, applied to every target's damage */
  get damageRules(): DamageRules | undefined { return this.#persisted.scalar<DamageRules | undefined>("damageRules", undefined); }

  /**
   * Add a damage roll's rules (`rollConfig.applicationOptions`) to the use's
   * @param applicationOptions the roll's `ignore` and `downgrade` rules
   */
  addDamageRules(applicationOptions: Parameters<typeof mergeDamageRules>[0]): void {
    const rules = mergeDamageRules(this.damageRules, applicationOptions);
    if (sameDamageRules(rules, this.damageRules)) return;
    this.#persisted.setScalar("damageRules", rules, storeDamageRules);
  }

  /** The use's damage is rolled anew: its rules are that roll's, not an earlier roll's as well */
  clearDamageRules(): void {
    if (this.damageRules) this.#persisted.setScalar("damageRules", undefined, storeDamageRules);
  }


  /*
   * Worked out from the stored rolls, so a rebuilt workflow has them and an edit to a roll shows. Assigning one sets it
   * until its roll is replaced (TrapWorkflow's attack total, a damage-only workflow's given total).
   */
  #assigned = new Map<string, { basis: unknown, value: number | undefined }>();
  #derived(key: string, basis: unknown, compute: () => number | undefined): number | undefined {
    const assigned = this.#assigned.get(key);
    return assigned && assigned.basis === basis ? assigned.value : compute();
  }
  #assign(key: string, basis: unknown, value: number | undefined) { this.#assigned.set(key, { basis, value }); }

  /** The attack's d20 result (-1 with no attack roll, or none counting as a d20) */
  get d20AttackRoll(): number {
    const roll = this.attackRoll;
    return this.#derived("d20AttackRoll", roll, () => (roll ? Workflow.d20Of(roll) : undefined) ?? -1) ?? -1;
  }
  set d20AttackRoll(value: number) { this.#assign("d20AttackRoll", this.attackRoll, value); }

  get hitTargets(): TokenDocumentSet { return this.#persisted.tokenSet("hit"); }
  set hitTargets(hitTargets: Set<TokenOrDocument> | undefined) { this.#persisted.setTokenSet("hit", hitTargets); }

  get hitTargetsEC(): TokenDocumentSet { return this.#persisted.tokenSet("hitEC"); }
  set hitTargetsEC(hitTargetsEC: Set<TokenOrDocument> | undefined) { this.#persisted.setTokenSet("hitEC", hitTargetsEC); }

  /*
   * The use's added activities (lib/addedActivities.ts): the item's own other activity and the loaded ammunition's activity,
   * each with its own use condition, damage, save and effects. The single names (otherActivity, otherDamageMatches,
   * otherEffectTargets...) are the own other activity's.
   */
  readonly #ownAdded = new AddedActivity("own", "own", () => this.activity.otherActivity);
  readonly #ammunitionAdded = new AddedActivity("ammunition", "ammunition", () => this.ammunitionActivity && this.ammunitionActivity !== this.otherActivity ? this.ammunitionActivity : undefined);

  /** Those added as the use runs (addActivity), by id; the card keeps what they were added with (state.addedActivities) */
  readonly #moreAdded = new Map<string, AddedActivity>();

  #storedAdded(): StoredAdded[] {
    return this.#persisted.scalar<StoredAdded[]>("addedActivities", []);
  }

  /** The use's added activities, in order: those whose activity the use has */
  get addedActivities(): AddedActivity[] {
    const more = this.#storedAdded().map(stored => {
      let added = this.#moreAdded.get(stored.id);
      if (!added) {
        // A rebuilt use: from the card, with the targets its use condition matched
        added = AddedActivity.fromStored(stored);
        const tokens = (uuids: string[]) => new TokenDocumentSet(uuids.map(uuid => fromUuidSync(uuid)).filter((d): d is TokenDocument.Implementation => d instanceof TokenDocument));
        if (stored.matches) added.damageMatches = tokens(stored.matches);
        if (stored.saved || stored.failed) { added.saves = tokens(stored.saved ?? []); added.failedSaves = tokens(stored.failed ?? []); }
        this.#moreAdded.set(stored.id, added);
      }
      return added;
    });
    // The ammunition's own setting (dnd5e's "replace the weapon's damage") says how its activity's damage counts
    // @ts-expect-error no dnd5e-types
    this.#ammunitionAdded.mode = this.ammunition?.system?.damage?.replace ? "replace" : "add";
    return [this.#ownAdded, this.#ammunitionAdded, ...more].filter(added => !!added.activity);
  }

  /**
   * A save per added activity: the use rolls one save (its own, else its first saving added activity's); every other
   * added activity with a save or check has it rolled here by the targets it applies to, each roll a row of a note in
   * the card's saves section (as a rule's save action is: lib/entries/rollNotes.ts), their owners asked through the
   * request core. Its damage and effects then follow its own results.
   */
  async rollAddedSaves(): Promise<void> {
    if (configSettings.autoCheckSaves === "none" || this.#usesSaveOf === undefined) return;
    const hit = this.activity.attack ? this.hitTargets.union(this.hitTargetsEC) : this.targets;
    for (const added of this.addedActivities) {
      const activity = added.activity;
      if (!activity || added.failedSaves || !this.hasValidSaveOrCheck(activity) || activity.uuid === this.#usesSaveOf) continue;
      if (added.source === "own" && this.otherConsumed === false) continue;
      await this.buildOtherDamageMatches();
      const targets = hit.documents.filter(document => !!document.actor && added.appliesTo(document));
      if (!targets.length) continue;
      const kind = activity.save ? "save" : "check";
      const details = (activity.save ?? activity.check) as { ability?: Set<string> | string, associated?: Set<string>, dc?: { value?: number } };
      const abilities = details.ability instanceof Set ? [...details.ability] : details.ability ? [details.ability] : [];
      const skills = kind === "check" ? [...(details.associated ?? [])].filter(id => id in ((CONFIG as { DND5E?: { skills?: object } }).DND5E?.skills ?? {})) : [];
      const dc = Number(details.dc?.value);
      if (!Number.isFinite(dc) || (!abilities.length && !skills.length)) continue;
      const spec = { ...(abilities.length ? { ability: abilities } : {}), ...(skills.length ? { skill: skills } : {}), dc };
      const label = added.cardLabel || activity.item?.name || activity.name || "";
      const actors = targets.map(document => document.actor!);
      await this.flushCardWrites(); // people roll next
      const note = await startUseRollNote(this, added.id, kind, spec, actors, label);
      added.saves = new TokenDocumentSet();
      added.failedSaves = new TokenDocumentSet();
      const results = new Map<Actor.Implementation, boolean | undefined>();
      for (const document of targets) {
        const success = await rollBy(document.actor!, kind, spec, {}, `${document.name}: ${label}`, note);
        results.set(document.actor!, success);
        (success ? added.saves : added.failedSaves).add(document);
      }
      await finishRollNote(note, results, { context: { workflow: this } });
      if (added.source === "bonus") this.#persisted.setScalar("addedActivities",
        this.#storedAdded().map(stored => stored.id === added.id ? { ...stored, saved: added.saves!.uuids, failed: added.failedSaves!.uuids } : stored));
    }
  }

  /** The targets for whom an added activity's damage takes the place of the base damage part (settleBaseReplaced) */
  get baseReplaced(): string[] {
    return this.#persisted.scalar<string[]>("baseReplaced", []);
  }

  /**
   * Replace mode, once the other damage is rolled and each added activity's targets are known: for the targets a
   * replacing added activity's damage applies to, the base damage part is not dealt (the item's other parts and bonus
   * damage are, as dnd5e's own replacement by an ammunition's base damage leaves them). Kept on the card and noted on it.
   */
  async settleBaseReplaced(): Promise<void> {
    const rolled = new Set((this.otherDamageRolls ?? []).map(addedIdOfRoll));
    const replacing = this.addedActivities.filter(added => added.mode === "replace" && rolled.has(added.id));
    const base = (this.damageRolls ?? []).filter(isBaseDamageRoll);
    if (!replacing.length || !base.length) return;
    const hit = this.activity.attack ? this.hitTargets.union(this.hitTargetsEC) : this.targets;
    const replaced = hit.documents.filter(document => replacing.some(added => added.appliesTo(document)));
    const uuids = replaced.flatMap(document => document.uuid ? [document.uuid] : []);
    if (!uuids.length || uuids.join() === this.baseReplaced.join()) return;
    this.#persisted.setScalar("baseReplaced", uuids);
    const names = replaced.length === hit.count ? "" : replaced.map(document => getTokenPlayerName(document) ?? document.name).join(", ");
    const text = i18nFormat(names ? "midi-qol.AddedActivity.ReplacesFor" : "midi-qol.AddedActivity.Replaces",
      { name: replacing.map(added => added.cardLabel || added.activity?.item?.name || "").join(", "), formula: base.map(roll => roll.formula).join(" + "), targets: names });
    await addCardNote(this, `<p>${foundry.utils.escapeHTML(text)}</p>`, { anchor: "bonusDamage", position: "after", key: "midi-qol.baseReplaced" });
  }

  /**
   * The use's own damage for a target: without the base damage part where an added activity's damage takes its place
   * @param token the target
   */
  damageDetailFor(token: TokenOrDocument): DamageDescription[] {
    const uuid = (token instanceof Token ? token.document : token).uuid;
    if (!uuid || !this.baseReplaced.includes(uuid)) return this.damageDetail ?? [];
    const rest = (this.damageRolls ?? []).filter(roll => !isBaseDamageRoll(roll));
    return rest.length ? createDamageDetail({ roll: rest, activity: this.activity, defaultType: this.defaultDamageType }) : [];
  }

  /**
   * One of the use's added activities, by id ("own", "ammunition", "added:<activity uuid>"); the own other activity's
   * for an id the use doesn't have
   * @param id its id
   */
  addedActivity(id: string): AddedActivity {
    if (id === "ammunition") return this.#ammunitionAdded;
    if (id === "own") return this.#ownAdded;
    return this.addedActivities.find(added => added.id === id) ?? this.#ownAdded;
  }

  /** The use's damage roll has rolled (or deferred) its added activities' damage: one added later rolls its own */
  otherDamageSettled = false;

  /**
   * Adds an activity to this use (lib/addedActivities.ts): its damage is rolled with the use's other damage, and its
   * use condition, save and effects apply to the use's targets. Nothing is spent here: its cost is the caller's.
   * @param activity the activity, of any of the actor's items
   * @param options its label, the level or scaling it is added at, "never" for no critical, `cast` for a spell cast by it
   * @returns the added activity (the one already there when added before)
   */
  async addActivity(activity: Activity, options: AddedOptions = {}): Promise<AddedActivity | undefined> {
    if (!activity?.uuid) return undefined;
    const id = `added:${activity.uuid}`;
    const existing = this.addedActivities.find(added => added.id === id);
    if (existing) return existing;
    const stored: StoredAdded = { id, activity: activity.uuid, ...options };
    const added = AddedActivity.fromStored(stored);
    this.#moreAdded.set(id, added);
    this.#persisted.setScalar("addedActivities", [...this.#storedAdded(), stored]);
    if (options.cast) await this.#beginAddedConcentration(added);
    // The use's damage is rolled already (a bonus offered once the saves were known): its damage now
    if (this.otherDamageSettled && !this.otherDamageConfig) {
      const { config, dialog } = this.rollConfigs.damage ?? { config: { workflow: this, midiOptions: {} }, dialog: {} };
      if (await rollOtherDamage(this.activity, config as RollProcessConfig, { ...dialog } as RollDialogConfig, [added])) await this.displayDamageRolls();
    }
    return added;
  }

  /** A concentration spell cast by being added: its concentration starts, ending the one it replaces */
  async #beginAddedConcentration(added: AddedActivity): Promise<void> {
    const activity = added.activity as (Activity & { requiresConcentration?: boolean }) | undefined;
    if (!activity?.requiresConcentration) return;
    try {
      // @ts-expect-error no dnd5e-types
      const { effects, limit } = this.actor.concentration ?? {};
      // @ts-expect-error no dnd5e-types
      if (effects?.size && effects.size >= (limit ?? 1)) await this.actor.endConcentration();
      // @ts-expect-error no dnd5e-types
      await this.actor.beginConcentrating(activity, { "flags.dnd5e.scaling": added.scaling });
    } catch (err) {
      const message = `${this.workflowName} could not begin concentration on ${activity.item?.name}`;
      error(message, err);
      TroubleShooter.recordError(err, message);
    }
  }

  // Written for the damage tray; the workflow works them out before it uses them (buildOtherDamageMatches)
  get otherDamageMatches(): TokenDocumentSet | undefined {
    return this.#ownAdded.damageMatches;
  }
  set otherDamageMatches(matches: Set<TokenOrDocument> | undefined) {
    this.#ownAdded.damageMatches = matches && new TokenDocumentSet(matches);
    // For the damage tray, which has other damage only from the other activity
    if (this.otherActivity) this.#persisted.setDamageMatches("otherDamage", this.#ownAdded.damageMatches);
  }

  /** The targets the ammunition's damage applies to: hit targets passing its own use condition. */
  get ammunitionDamageMatches(): TokenDocumentSet | undefined {
    return this.#ammunitionAdded.damageMatches;
  }
  set ammunitionDamageMatches(matches: Set<TokenOrDocument> | undefined) {
    this.#ammunitionAdded.damageMatches = matches && new TokenDocumentSet(matches);
    // The damage tray reads it
    this.#persisted.setDamageMatches("ammunitionDamage", this.#ammunitionAdded.damageMatches);
  }

  /**
   * What a successful save does to each kind of damage, before Super Saver (applySaves adds that per damage entry).
   * One save is rolled per use: the other activity's and the ammunition's damage follow it only when it is their
   * own, else take it in full; with neither having it, other damage follows the activity's save as before.
   */
  damageSaveMultipliers(): { defaultDamage: number, bonusDamage: number, otherDamage: number, ammunition: number } {
    const activityMultiplier = getSaveMultiplierForActivity(this.activity);
    const saveSource = this.otherSaveActivity;
    const sourceMultiplier = (source: Activity | undefined | null) => saveSource
      ? (saveSource === source ? getSaveMultiplierForActivity(saveSource) : 1)
      : activityMultiplier;
    return {
      defaultDamage: activityMultiplier,
      bonusDamage: activityMultiplier,
      otherDamage: sourceMultiplier(this.otherActivity),
      ammunition: sourceMultiplier(this.ammunitionActivity)
    };
  }

  /**
   * What a successful save does to an added activity's damage: the use's one save halves (or whatever it does to) its
   * damage only when the save is its own; with no added activity having one, as the activity's save does
   * @param added the added activity
   */
  addedSaveMultiplier(added: AddedActivity): number {
    // Its own save, rolled apart
    if (added.failedSaves && added.activity) return getSaveMultiplierForActivity(added.activity);
    const saveSource = this.otherSaveActivity;
    if (!saveSource) return getSaveMultiplierForActivity(this.activity);
    return saveSource === added.activity ? getSaveMultiplierForActivity(saveSource) : 1;
  }

  /**
   * A target's other damage: the other activity's where its condition matched the target, the ammunition's where the
   * ammunition's did, each with its own save multiplier.
   * @param token the target
   */
  otherDamageFor(token: TokenOrDocument): DamageDescription[] {
    return (this.otherDamageDetail ?? [])
      .map(d => ({ d, added: this.addedActivity(addedIdOfDamage(d)) }))
      .filter(({ added }) => added.appliesTo(token))
      .map(({ d, added }) => ({ ...d, midiSaveMultiplier: this.addedSaveMultiplier(added), ...(added.failedSaves ? { midiSaved: !!added.saves?.has(token) } : {}) }));
  }

  /** Drop the other activity's damage (its use was declined), keeping the ammunition's. */
  dropOtherActivityDamage() {
    this.otherDamageMatches = new Set();
    this.rawOtherDamageDetail = (this.rawOtherDamageDetail ?? []).filter(d => addedIdOfDamage(d) !== "own");
    this.otherDamageDetail = (this.otherDamageDetail ?? []).filter(d => addedIdOfDamage(d) !== "own");
  }

  get attackRoll(): Roll | undefined { return this.#persisted.roll("attackRoll"); }
  set attackRoll(attackRoll: Roll | undefined) {
    if (attackRoll) attackRoll.data = {};
    this.#persisted.setRoll("attackRoll", attackRoll);
  }

  /** The value the attack's d20 counts as (a minimum or maximum applied) */
  get diceRoll(): number {
    const roll = this.attackRoll;
    return this.#derived("diceRoll", roll, () => roll ? Workflow.diceRollOf(roll) : 0) ?? 0;
  }
  set diceRoll(value: number) { this.#assign("diceRoll", this.attackRoll, value); }

  get attackTotal(): number {
    const roll = this.attackRoll;
    return this.#derived("attackTotal", roll, () => roll ? roll.total ?? 0 : minAttackTotal) ?? minAttackTotal;
  }
  set attackTotal(value: number) { this.#assign("attackTotal", this.attackRoll, value); }


  get attackRollCount() { return this.#persisted.scalar("attackRollCount", 0); }
  set attackRollCount(attackRollCount: number) { this.#persisted.setScalar("attackRollCount", attackRollCount, count => count || null); }

  // Not stored: a rebuilt workflow keeps only its critical and fumble (isCritical/isFumble)
  #attackRollModifierTracker: RollModifierTracker = new RollModifierTracker();
  get attackRollModifierTracker(): RollModifierTracker {
    return this.#attackRollModifierTracker;
  }

  /** Alias for attackRollModifierTracker */
  get tracker(): RollModifierTracker {
    return this.attackRollModifierTracker;
  }

  /**
   * Each target's part of the attack's critical and fumble, by token uuid: what only that target decides (its grants
   * and critical threshold, its defence roll, the hit rules and hooks run for it). The roll's part is the attack tracker.
   */
  #targetParts = new Map<string, RollModifierTracker>();
  /** The target whose hit is being worked out: the use's critical and fumble are its own meanwhile */
  #checkingTarget: string | undefined;

  #targetPart(target: TokenOrDocument | string): RollModifierTracker {
    const uuid = typeof target === "string" ? target : tokenFor(target)?.uuid ?? "";
    let part = this.#targetParts.get(uuid);
    if (!part) this.#targetParts.set(uuid, part = new RollModifierTracker());
    return part;
  }

  #hitUuids(): string[] {
    return [...new Set([...this.hitTargets.uuids, ...this.hitTargetsEC.uuids])];
  }

  #againstTargets(side: (tracker: RollModifierTracker) => CriticalFumbleTracker, uuids: string[]): boolean {
    const roll = side(this.#attackRollModifierTracker);
    const against = (uuid: string) => decideAgainst(roll, this.#targetParts.has(uuid) ? side(this.#targetParts.get(uuid)!) : undefined);
    if (this.#checkingTarget !== undefined) return against(this.#checkingTarget);
    if (this.#targetParts.size && uuids.length) return uuids.some(against);
    return decideAgainst(roll);
  }

  /** Whether the attack is a critical against this target (its grants, threshold and the rules applied) */
  criticalAgainst(target: TokenOrDocument | string): boolean {
    const uuid = typeof target === "string" ? target : tokenFor(target)?.uuid ?? "";
    return decideAgainst(this.#attackRollModifierTracker.critical, this.#targetParts.get(uuid)?.critical);
  }

  /** Whether the attack is a fumble against this target */
  fumbleAgainst(target: TokenOrDocument | string): boolean {
    const uuid = typeof target === "string" ? target : tokenFor(target)?.uuid ?? "";
    return decideAgainst(this.#attackRollModifierTracker.fumble, this.#targetParts.get(uuid)?.fumble);
  }

  /** The attack's outcome against a target: hit (against AC, EC), critical, fumble, and what decided its critical/fumble */
  outcomeFor(target: TokenOrDocument | string): { hit: boolean, hitEC: boolean, critical: boolean, fumble: boolean, attribution: AdvantageAttributionMap } {
    const uuid = typeof target === "string" ? target : tokenFor(target)?.uuid ?? "";
    return { hit: this.hitTargets.uuids.includes(uuid), hitEC: this.hitTargetsEC.uuids.includes(uuid),
      critical: this.criticalAgainst(uuid), fumble: this.fumbleAgainst(uuid), attribution: this.#targetParts.get(uuid)?.attribution ?? {} };
  }

  /** The attack's targets' outcomes, worked out again (a re-check of the hits) */
  #resetTargetParts(): void {
    this.#targetParts.clear();
    this.#checkingTarget = undefined;
  }

  /** Each target's critical and fumble forgotten, to be decided again (an active defence's rolls decide them) */
  protected resetAttackOutcomes(): void {
    this.#resetTargetParts();
  }

  /** The target whose hit a subclass is working out (undefined when done): the use's critical is its own meanwhile */
  protected setCheckingTarget(uuid: string | undefined): void {
    this.#checkingTarget = uuid;
  }

  /** A subclass's decision of the critical and fumble against one target (an active defence roll) */
  protected decideForTarget(uuid: string, outcome: { critical: boolean, fumble: boolean }, source: string, label: string): void {
    const part = this.#targetPart(uuid);
    part.critical.setOverride(outcome.critical, source, label);
    part.fumble.setOverride(outcome.fumble, source, label);
  }

  /** The critical/fumble decisions, stored on the card: the use's, and each checked target's (criticalHits, fumbleAttacks) */
  #persistAttackTracker(): void {
    this.#persisted.setScalar("isCritical", this.isCritical);
    this.#persisted.setScalar("isFumble", this.isFumble);
    if (!this.#targetParts.size) return;
    const uuids = [...this.#targetParts.keys()].filter(uuid => uuid);
    this.#persisted.setTokenSet("criticalHit", new TokenDocumentSet(uuids.filter(uuid => this.criticalAgainst(uuid))));
    this.#persisted.setTokenSet("fumbleAttack", new TokenDocumentSet(uuids.filter(uuid => this.fumbleAgainst(uuid))));
  }

  /** The targets the attack is a critical against, as last decided */
  get criticalHits(): TokenDocumentSet { return this.#persisted.tokenSet("criticalHit"); }
  /** The targets the attack is a fumble against, as last decided */
  get fumbleAttacks(): TokenDocumentSet { return this.#persisted.tokenSet("fumbleAttack"); }

  /** Effective advantage / disadvantage: true, false when suppressed, undefined with no sources */
  get advantage(): boolean | undefined { return this.#attackRollModifierTracker.hasAdvantage; }
  get disadvantage(): boolean | undefined { return this.#attackRollModifierTracker.hasDisadvantage; }

  /**
   * Backward compatibility setters. `true` adds one source, `false` clears the side's sources (suppression is
   * kept), `undefined` resets the whole advantage state.
   */
  set advantage(value: boolean | undefined) { this.#setAttackMode("advantage", value); }
  set disadvantage(value: boolean | undefined) { this.#setAttackMode("disadvantage", value); }

  #setAttackMode(side: "advantage" | "disadvantage", value: boolean | undefined) {
    if (value === true) this.#attackRollModifierTracker[side].add();
    else if (value === false) this.#attackRollModifierTracker[side].clear();
    else if (value === undefined) this.#attackRollModifierTracker.reset();
  }

  get noAdvantage(): boolean {
    return this.#attackRollModifierTracker.advantage.isSuppressed;
  }

  set noAdvantage(value: boolean | undefined) {
    if (value === true) {
      this.#attackRollModifierTracker.advantage.suppress();
    }
  }

  get noDisadvantage(): boolean {
    return this.#attackRollModifierTracker.disadvantage.isSuppressed;
  }

  set noDisadvantage(value: boolean | undefined) {
    if (value === true) {
      this.#attackRollModifierTracker.disadvantage.suppress();
    }
  }

  get targetDescriptors(): Array<CombinedTargetDescriptor> | undefined {
    // @ts-expect-error no dnd5e-types
    return this.chatCard?.system.targets;
  }
  set targetDescriptors(targetDescriptors: Array<DND5ETargetDescriptor>) {
    if (this.ownsCard) this.#cacheCardUpdates({ "system.targets": targetDescriptors });
  }
  #noAutoAttack: boolean | undefined;
  /** @deprecated since 14.20.0: never set by midi. Setting it warns; rolls/damage.ts still reads it until 14.21.0 */
  get noAutoAttack(): boolean | undefined { return this.#noAutoAttack; }
  set noAutoAttack(value: boolean | undefined) {
    deprecation("midi-qol | Workflow#noAutoAttack is deprecated: for damage with no attack roll use an activity that has no attack, or MidiQOL.DamageOnlyWorkflow.", { since: "14.20.0", until: "14.21.0", once: true });
    this.#noAutoAttack = value;
  }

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
    acIcons?: Array<{ img?: string; icon?: string; tooltip?: string; cssClass: string; useDnd5eIcon?: boolean }>;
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
    modifierTracker?: RollModifierTracker;  // Full RollModifierTracker for attribution tracking
    attributionTooltip?: string;  // HTML-escaped attribution tooltip for data-tooltip-html attribute
    hasAttribution?: boolean;  // Whether there is attribution data to display an info icon
    coverLabel?: string;  // SVG path for cover indicator icon
    saveTooltip?: string;  // Tooltip showing save roll breakdown vs DC
    saveClass: string;
  }[] | undefined;

  get utilityRoll() {
    if (!this.utilityRolls || this.utilityRolls.length === 0) return undefined;
    let finalRoll = this.utilityRolls.slice(1).reduce((rolls, roll) => addRollTo(rolls, roll), this.utilityRolls[0]);
    return finalRoll;
  }
  set utilityRoll(roll: Roll | undefined) {
    if (roll) this.setUtilityRoll(roll);
  }

  /** A list's rolls added into one roll */
  #combined(rolls: Roll[] | undefined): Roll | undefined {
    if (!rolls?.length) return undefined;
    return rolls.slice(1).reduce((sum, roll) => addRollTo(sum, roll), rolls[0]);
  }
  get damageRoll(): Roll | undefined { return this.#combined(this.damageRolls); }
  set damageRoll(roll: Roll | undefined) {
    if (roll) this.setDamageRoll(roll);
  }
  set bonusDamageRoll(roll: Roll | undefined) {
    if (roll) this.setBonusDamageRoll(roll);
  }
  get bonusDamageRoll(): Roll | undefined { return this.#combined(this.bonusDamageRolls); }
  get otherDamageRoll(): Roll | undefined { return this.#combined(this.otherDamageRolls); }
  set otherDamageRoll(roll: Roll | undefined) {
    if (roll) this.setOtherDamageRoll(roll);
  }
  get otherActivity() {
    return this.activity.otherActivity;
  }

  /**
   * The other activity if there is one, otherwise the ammunition's. Used where the question is
   * "does the extra activity have a save/check", which decides how otherEffectTargets is derived —
   * ammunition effects share that collection, so its save must count when the item has no other
   * activity of its own.
   */
  get otherActivityOrAmmunition() {
    return this.otherActivity ?? this.ammunitionActivity;
  }

  /**
   * Check if an activity has a valid save configuration (save with abilities, or check with ability/associated)
   */
  protected hasValidSaveOrCheck(activity: Activity | null | undefined): boolean {
    if (!activity) return false;
    if (activity.save) {
      // Save must have at least one ability configured
      const abilities = activity.save.ability;
      if (abilities instanceof Set) return abilities.size > 0;
      return !!abilities;
    }
    if (activity.check) {
      // Check is valid with ability, associated skills/tools, or as a plain d20 roll
      return true;
    }
    return false;
  }

  get activityHasSave() {
    return this.hasValidSaveOrCheck(this.saveActivity);
  }
  get saveActivity(): Activity | undefined {
    if (this.hasValidSaveOrCheck(this.activity)) return this.activity;
    return this.otherSaveActivity;
  }
  /** The save behind the other damage: the item's own other activity's, else the ammunition's. */
  get otherSaveActivity(): Activity | undefined {
    return this.addedActivities.map(added => added.activity).find(activity => this.hasValidSaveOrCheck(activity));
  }
  get saveActivityDetails(): ActivitySave | ActivityCheck | undefined {
    return this.saveActivity?.save || this.saveActivity?.check;
  }

  get saveItem() {
    if (this.activity.save || this.activity.check) return this.item;
    return this.saveActivity?.item ?? this.activity.item;
  }

  /** The card's rolls */
  get rolls(): Roll[] {
    return (this.chatCard?.rolls ?? []) as Roll[];
  }

  get damageRolls(): Roll[] { return this.#persisted.rolls("damageRolls") ?? []; }
  set damageRolls(damageRolls: Roll[]) { this.#persisted.setRolls("damageRolls", damageRolls); }

  get bonusDamageRolls(): Roll[] | undefined { return this.#persisted.rolls("bonusDamageRolls"); }
  set bonusDamageRolls(bonusDamageRolls: Roll[] | undefined) { this.#persisted.setRolls("bonusDamageRolls", bonusDamageRolls); }

  get otherDamageRolls(): Roll[] | undefined { return this.#persisted.rolls("otherDamageRolls"); }
  set otherDamageRolls(otherDamageRolls: Roll[] | undefined) { this.#persisted.setRolls("otherDamageRolls", otherDamageRolls); }

  // A rebuilt workflow gets the card's merged utility roll back as its one roll
  get utilityRolls(): Roll[] { return this.#persisted.rolls("utilityRolls") ?? []; }
  set utilityRolls(utilityRolls: Roll[] | undefined) {
    utilityRolls?.forEach(d => d.data = {});
    this.#persisted.setRolls("utilityRolls", utilityRolls);
  }

  get damageTotal(): number {
    const rolls = this.#persisted.rolls("damageRolls");
    return this.#derived("damageTotal", rolls, () => sumRolls(rolls ?? [], "positive")) ?? 0;
  }
  set damageTotal(value: number) { this.#assign("damageTotal", this.#persisted.rolls("damageRolls"), value); }

  // These from the damage rolls, worked out again when the workflow is rebuilt (#restoreFromCard)
  rawDamageDetail: DamageDescription[] = [];
  rawOtherDamageDetail: DamageDescription[] = [];
  rawBonusDamageDetail: DamageDescription[] = [];

  // The damage detail as applied; a rebuilt workflow works it out from its rolls (#restoreFromCard)
  damageDetail: DamageDescription[] = [];
  otherDamageDetail: DamageDescription[] = [];

  bonusDamageDetail: DamageDescription[] = [];


  get damageRollCount(): number { return this.#persisted.scalar("damageRollCount", 0); }
  set damageRollCount(damageRollCount: number) { this.#persisted.setScalar("damageRollCount", damageRollCount, count => count || null); }

  defaultDamageType: string = "";

  // Not stored: once expired an effect is gone, so a rebuilt workflow finds nothing to expire again
  effectsAlreadyExpired: string[] = [];

  /** @deprecated since 14.6.9: has no effect (use workflowOptions.autoRollDamage, or return false from preDamageRollConfig) */
  get noAutoDamage(): undefined {
    deprecation("midi-qol | Workflow#noAutoDamage is deprecated and has no effect: set workflowOptions.autoRollDamage to \"none\", or return false from a preDamageRollConfig macro.", { since: "14.6.9", until: "14.8.0", once: true });
    return undefined;
  }
  set noAutoDamage(_value: boolean | undefined) {
    deprecation("midi-qol | Workflow#noAutoDamage is deprecated and has no effect: set workflowOptions.autoRollDamage to \"none\", or return false from a preDamageRollConfig macro.", { since: "14.6.9", until: "14.8.0", once: true });
  }

  #consumptionRefunded = false;

  /**
   * Set when MidiActivityMixin suppressed dnd5e's concentration so it can be started after the
   * workflow's checks pass. Carries what Activity#use would have used. Cleared once begun.
   */
  get deferredConcentration(): { scaling?: number, end?: string } | undefined {
    return this.#persisted.scalar<{ scaling?: number, end?: string } | null>("deferredConcentration", null) ?? undefined;
  }
  set deferredConcentration(deferred: { scaling?: number, end?: string } | undefined) {
    this.#persisted.setScalar("deferredConcentration", deferred ?? null);
  }

  get saves(): TokenDocumentSet { return this.#persisted.tokenSet("saved"); }
  set saves(saves: Set<TokenOrDocument> | undefined) { this.#persisted.setTokenSet("saved", saves); }

  get superSavers(): TokenDocumentSet { return this.#persisted.tokenSet("superSaver"); }
  set superSavers(superSavers: Set<TokenOrDocument> | undefined) { this.#persisted.setTokenSet("superSaver", superSavers); }
  get semiSuperSavers(): TokenDocumentSet { return this.#persisted.tokenSet("semiSuperSaver"); }
  set semiSuperSavers(semiSuperSavers: Set<TokenOrDocument> | undefined) { this.#persisted.setTokenSet("semiSuperSaver", semiSuperSavers); }

  get failedSaves(): TokenDocumentSet { return this.#persisted.tokenSet("failedSave"); }
  // With no save they are the attacked (hit) targets, worked out again when rebuilt (#restoreFromCard): not stored
  set failedSaves(failedSaves: Set<TokenOrDocument> | undefined) { this.#persisted.setTokenSet("failedSave", failedSaves, this.hasSave); }

  get fumbleSaves(): TokenDocumentSet { return this.#persisted.tokenSet("fumbleSave"); }
  set fumbleSaves(fumbleSaves: Set<TokenOrDocument> | undefined) { this.#persisted.setTokenSet("fumbleSave", fumbleSaves); }
  get criticalSaves(): TokenDocumentSet { return this.#persisted.tokenSet("criticalSave"); }
  set criticalSaves(criticalSaves: Set<TokenOrDocument> | undefined) { this.#persisted.setTokenSet("criticalSave", criticalSaves); }
  /** The targets whose save was rolled with advantage, from their save rows (a new set each read) */
  get advantageSaves(): TokenDocumentSet { return this.#savesInMode(1); }
  /** @deprecated since 14.20.0: has no effect (read from each target's save) */
  set advantageSaves(_advantageSaves: Set<TokenOrDocument> | undefined) { Workflow.#saveModeAssigned("advantageSaves"); }
  /** The targets whose save was rolled with disadvantage, from their save rows (a new set each read) */
  get disadvantageSaves(): TokenDocumentSet { return this.#savesInMode(-1); }
  /** @deprecated since 14.20.0: has no effect (read from each target's save) */
  set disadvantageSaves(_disadvantageSaves: Set<TokenOrDocument> | undefined) { Workflow.#saveModeAssigned("disadvantageSaves"); }
  #savesInMode(mode: number): TokenDocumentSet {
    return new TokenDocumentSet([...this.#persisted.saves()].filter(([, facts]) => facts.saveMode === mode).map(([uuid]) => uuid));
  }
  static #saveModeAssigned(field: string): void {
    deprecation(`midi-qol | Workflow#${field} is read from each target's save and assigning it has no effect.`, { since: "14.20.0", until: "14.21.0", once: true });
  }
  /** The actors (uuid) that took a reaction during this use: none is offered them again in it, in combat or not */
  reactedThisUse = new Set<string>();
  /** The Choices step has run: areas placed before it wait for it (their first entries read the choices) */
  choicesAsked = false;
  #areasAwaitingChoices: (() => Promise<void>)[] = [];
  /** The saves this use waits for, by token uuid (the rollRequests adapters' and the chat card's answers) */
  pendingSaves = new PendingSaves({
    owner: this,
    itemName: () => this.item?.name ?? "",
    gmChoices: (saveDetails, player, showRoll) => this.gmSaveChoices(saveDetails, player, showRoll),
    // A save another module rolled may not be linked to the card: recorded for undo
    answeredBy: message => {
      if (configSettings.undoWorkflow && this.undoData) unTimedExecuteAsGM("addUndoChatCards", { id: this.undoData.id, chatCardUuids: [message.uuid] });
    }
  });

  #useLines: OnUseTable | undefined;
  /**
   * The use's on-use macro lines (lib/onUseTable.ts): the item's, a blank name its own macro, then its actor's unless
   * the use's quiet profile leaves them out (which passes call them is runsMacros). As they were when first asked for
   */
  get useLines(): OnUseTable {
    if (this.#useLines) return this.#useLines;
    const own = onUseTable(this.item).withOwn(this.item, this.activity);
    return this.#useLines = quietProfile(this).actorMacros ? own.and(onUseTable(this.actor)) : own;
  }
  /** The ammunition's lines, a blank name its ammunition activity's macro, else its own */
  get ammunitionLines(): OnUseTable {
    const activity = this.ammunitionActivity;
    return onUseTable(this.ammunition).withOwn(this.ammunition, activity, activity ? `ActivityMacro.${activity.uuid}` : undefined);
  }
  /** @deprecated since 14.20.0: on-use macro lines are read as rules; a read-only view of them until 14.22.0 */
  get onUseMacros(): OnUseTable | undefined {
    if (!deprecation("midi-qol | workflow.onUseMacros is deprecated: on-use macro lines are rules now (flags.midi-qol.entries)", { since: RELEASES.first, until: RELEASES.renames, once: true })) return undefined;
    return this.useLines;
  }

  /** @deprecated since 14.20.0: a copy of the tracker's attribution as "${type}:${source}" strings */
  get attackAdvAttribution(): Set<string> {
    deprecation("midi-qol | Workflow#attackAdvAttribution is deprecated: read workflow.tracker.attribution (type, then source, then display name).", { since: "14.20.0", until: "14.21.0", once: true });
    return attributionKeys(this.#attackRollModifierTracker.attribution);
  }
  set attackAdvAttribution(_value: Set<string>) {
    deprecation("midi-qol | Workflow#attackAdvAttribution is deprecated and assigning it has no effect: change the tracker (workflow.tracker).", { since: "14.20.0", until: "14.21.0", once: true });
  }

  /** @deprecated since 14.20.0: the tracker's attribution (workflow.tracker.attribution) */
  get attackAttribution(): AttributionMap {
    deprecation("midi-qol | Workflow#attackAttribution is deprecated: read workflow.tracker.attribution.", { since: "14.20.0", until: "14.24.0", once: true });
    return this.#attackRollModifierTracker.attribution as AttributionMap;
  }

  /** Why each target's save had advantage, disadvantage or another modifier, by token uuid (a new map each read) */
  get saveAttribution(): Record<string, AttributionMap> {
    return Object.fromEntries([...this.#persisted.saves()].filter(([, facts]) => facts.saveAttribution?.length)
      .map(([uuid, facts]) => [uuid, attributionMap(facts.saveAttribution) as AttributionMap]));
  }
  /** @deprecated since 14.20.0: has no effect (each target's save records its own) */
  set saveAttribution(_saveAttribution: Record<string, AttributionMap>) {
    deprecation("midi-qol | Workflow#saveAttribution is recorded with each target's save and assigning it has no effect.", { since: "14.20.0", until: "14.21.0", once: true });
  }

  /** A target's save as processed: its total, advantage mode and why, cover, and whether it saved */
  saveOutcomeFor(target: TokenOrDocument | string): { total?: number | null, mode?: number | null, attribution: AttributionMap, cover?: string, saved: boolean } | undefined {
    const uuid = typeof target === "string" ? target : tokenFor(target)?.uuid ?? "";
    const facts = this.#persisted.saves().get(uuid);
    if (!facts) return undefined;
    return { total: facts.saveTotal, mode: facts.saveMode, attribution: attributionMap(facts.saveAttribution) as AttributionMap, cover: facts.saveCover,
      saved: this.saves.uuids.includes(uuid) };
  }

  /** @deprecated since 14.6.9: has no effect (each optional rule follows its own setting) */
  get noOptionalRules(): boolean | undefined {
    if (!deprecation("midi-qol | Workflow#noOptionalRules is deprecated and has no effect: each optional rule follows its own setting.", { since: "14.6.9", until: "14.8.0", once: true })) return undefined;
    return false;
  }
  set noOptionalRules(_value: boolean | undefined) {
    deprecation("midi-qol | Workflow#noOptionalRules is deprecated and has no effect: each optional rule follows its own setting.", { since: "14.6.9", until: "14.8.0", once: true });
  }
  undoData: UndoData | undefined; // Way too big to store. Undos are blanked on reload

  get bonusDamageFlavor() {
    // @ts-expect-error options.type is specific to 5e `DamageRoll`s
    return `(${this.bonusDamageRolls?.map(r => r.options.flavor ?? r.options.type)})`;
  }

  public get chatCard() {
    return getCachedDocument(this.itemCardUuid) as ChatMessage.Implementation;
  }

  get itemCardId() {
    // The stored card's id: the card with its queued changes isn't needed for it
    return this.itemCardUuid ? (fromUuidSync(this.itemCardUuid) as ChatMessage.Implementation | null)?.id ?? undefined : undefined;
  }

  get damageFlavor() {
    if (isActivityType(this.activity, "heal")) return i18n("midi-qol.BaseHealingFlavor");
    return i18n("midi-qol.BaseDamageFlavor");
  }

  #randomItemId: string | undefined;
  get itemId() {
    if (this.item) return this.item.id!;
    if (!this.#randomItemId) this.#randomItemId = foundry.utils.randomID();
    return this.#randomItemId;
  }

  get needTemplate(): boolean {
    return this.expectedTemplateCount > 0 && placedTemplateCount(this.templateUuids) < this.expectedTemplateCount;
  }

  get itemUuid(): string | undefined {
    return this.item.uuid ?? undefined;
  }

  get otherDamageFlavor() {
    // No other activity of its own: named after those added to it (Searing Smite (2nd Level))
    const labels = this.otherActivity ? [] : this.addedActivities.filter(added => added.source === "bonus").map(added => added.cardLabel);
    if (labels.length) return labels.join(", ");
    if (isActivityType(this.otherActivity, "heal")) return i18n("midi-qol.OtherHealingFlavor");
    if (this.otherActivity?.midiProperties?.displayActivityName) {
      return i18n(this.otherActivity.name);
    }
    return i18n("midi-qol.OtherDamageFlavor");
  }

  get useCondition() {
    return this.activity.useCondition;
  }

  get effectActivationCondition() {
    return this.activity.effectCondition;
  }

  get hasSave(): boolean {
    // A save with no ability is no save, as saveActivity reads it
    return this.hasValidSaveOrCheck(this.activity) || !!this.otherSaveActivity;
  }

  get otherUseCondition() {
    return this.otherActivity?.useCondition;
  }

  get otherEffectActivationCondition() {
    return this.otherActivity?.effectCondition;
  }

  get shouldRollDamage(): boolean {
    if (this.systemCard) return false;
    if (this.actor.type === configSettings.averageDamage || configSettings.averageDamage === "all") return true;
    const normalRoll = getAutoRollDamage(this) === "always"
      || !!(getAutoRollDamage(this) === "saveOnly" && this.activity.save && !this.activity.attack)
      || !!(getAutoRollDamage(this) !== "none" && (!this.activity.attack || configSettings.autoCheckHit === "none"))
      || !!(getAutoRollDamage(this) === "onHit" && (this.hitTargets.count > 0 || this.hitTargetsEC?.count > 0 || this.targets.count === 0))
      || !!(getAutoRollDamage(this) === "onHit" && (this.hitTargetsEC?.count > 0));
    return this.rollOptions?.rollToggle ? !normalRoll : normalRoll;
  }

  /** The id of the concentration effect this use began, from the usage card. */
  get concentrationId(): string | undefined {
    // @ts-expect-error no dnd5e-types
    return this.chatCard?.system.concentration;
  }

  get spellLevel(): number {
    let spellLevel;
    if (this.chatCard) {
      // @ts-expect-error no dnd5e-types
      spellLevel = this.chatCard.system.level;
    }
    return spellLevel ?? this.castData?.castLevel ?? 0;
  }

  get workflowType() { return "BaseWorkflow" };

  setTargets(targets: Set<TokenOrDocument>) {
    // A token set: a plain copy of one would be its canvas tokens
    this.targets = new TokenDocumentSet(targets);
    this.saves = new Set();
    this.failedSaves = new TokenDocumentSet(this.targets)
    this.hitTargets = new Set();
    this.superSavers = new Set();
    this.semiSuperSavers = new Set();
    this.#persisted.clearSaves();
    this.criticalSaves = new Set();
    this.fumbleSaves = new Set();
    this.hitTargetsEC = new Set();
  }



  ammunition: Item.Implementation | undefined;
  /** An activity carried by the loaded ammunition. Independent of otherActivity — both can run. */
  ammunitionActivity: any | undefined;
  systemCard: boolean | undefined;
  aborted: boolean = false;
  /** What the economy ledger charged for this use (chargeUse): handed back if the use is aborted */
  chargedCost?: Record<string, number>;
  /** What the use spends, as it started (lib/useConsume.ts): the economy checks and the charge read it */
  consume?: UseConsume;
  /** Why the use failed (Workflow#fail): it stopped as an abort does, its card kept and marked with this */
  failure: { reason: string } | undefined;
  workflowName: string | undefined;
  forceApplyEffects: boolean;
  /** How the use ended up, for the stages after it: "ok" unless one of the genuine early exits or every target missed */
  outcome: WorkflowOutcome = "ok";
  longRangeAttack: boolean | undefined;
  #preSelected = new TokenDocumentSet();
  get preSelectedTargets(): TokenDocumentSet { return this.#preSelected; }
  set preSelectedTargets(tokens: Set<TokenOrDocument>) { this.#preSelected = asTokenDocumentSet(tokens) ?? new TokenDocumentSet(); }
  postSummonHookId: number | undefined;
  summonedCreatures: TokenDocument.Implementation[] | undefined;
  transformedActorUuids: string[] | undefined;
  /** A teleport activity's moves: dnd5e's TeleportMovementResult list (token, plan, moved). */
  teleportResults: { token: Token.Implementation, plan: unknown, moved: boolean }[] | undefined;
  transformedActors: Actor.Implementation[] | undefined;
  saveResults: Roll[] | undefined; /* D20Roll */
  stateTransitionCount: number | undefined;
  /** Running performState calls: above 0 while the workflow executes, 0 when it is paused, finished or failed. */
  executingStates = 0;
  maxTransitionCount: number = 250;
  selfTargeted: boolean | undefined;
  workflowStartTime: number | undefined;
  /** Targets from an emanation with no template */
  get rangeTargeting(): boolean {
    return activityHasEmanationNoTemplate(this.activity);
  }
  /** Targets from a template that auto-targets */
  get tempTargetConfirmation(): boolean {
    return getActivityAutoTargetAction(this.activity) !== "none" && activityHasAreaTarget(this.activity);
  }
  whisperAttackCard: boolean | undefined;
  #effectTargets: TokenDocumentSet | undefined;
  get effectTargets(): TokenDocumentSet | undefined { return this.#effectTargets; }
  set effectTargets(tokens: Set<TokenOrDocument> | undefined) { this.#effectTargets = asTokenDocumentSet(tokens); }
  // Deferred other activity damage rolling - stored when consumption needs to be checked first
  otherDamageConfig: RollProcessConfig | undefined;
  otherDamageDialog: RollDialogConfig | undefined;
  activationMatches: TokenDocumentSet | undefined;
  activationFails: TokenDocumentSet | undefined;
  get otherActivationMatches(): TokenDocumentSet | undefined { return this.#ownAdded.activationMatches; }
  set otherActivationMatches(tokens: TokenDocumentSet | undefined) { this.#ownAdded.activationMatches = tokens; }
  get otherActivationFails(): TokenDocumentSet | undefined { return this.#ownAdded.activationFails; }
  set otherActivationFails(tokens: TokenDocumentSet | undefined) { this.#ownAdded.activationFails = tokens; }
  get otherEffectTargets(): TokenDocumentSet | undefined { return this.#ownAdded.effectTargets; }
  set otherEffectTargets(tokens: Set<TokenOrDocument> | undefined) { this.#ownAdded.effectTargets = asTokenDocumentSet(tokens); }
  #effectTargetsOnSave: TokenDocumentSet | undefined;
  get effectTargetsOnSave(): TokenDocumentSet | undefined { return this.#effectTargetsOnSave; }
  set effectTargetsOnSave(tokens: Set<TokenOrDocument> | undefined) { this.#effectTargetsOnSave = asTokenDocumentSet(tokens); }
  get otherEffectTargetsOnSave(): TokenDocumentSet | undefined { return this.#ownAdded.effectTargetsOnSave; }
  set otherEffectTargetsOnSave(tokens: Set<TokenOrDocument> | undefined) { this.#ownAdded.effectTargetsOnSave = asTokenDocumentSet(tokens); }
  get otherDamageTotal(): number | undefined {
    const rolls = this.#persisted.rolls("otherDamageRolls");
    return this.#derived("otherDamageTotal", rolls, () => rolls ? sumRolls(rolls, "positive") : undefined);
  }
  set otherDamageTotal(value: number | undefined) { this.#assign("otherDamageTotal", this.#persisted.rolls("otherDamageRolls"), value); }
  get bonusDamageTotal(): number | undefined {
    const rolls = this.#persisted.rolls("bonusDamageRolls");
    return this.#derived("bonusDamageTotal", rolls, () => rolls ? sumRolls(rolls, "positive") : undefined);
  }
  set bonusDamageTotal(value: number | undefined) { this.#assign("bonusDamageTotal", this.#persisted.rolls("bonusDamageRolls"), value); }
  needsHitTargetsDisplayed: boolean = true;
  conditionData: any | undefined;
  /** The target whose granted attack bonus is already in the attack roll, so checkHits doesn't add it again. */
  grantedAttackBonusInRollUuid: string | null | undefined;
  /** The attack's advantage and disadvantage reasons that carry an image (rollModifiers contributors), shown on its roll */
  attackReasons: AttackModifier[] = [];
  macroPass: string | undefined;
  tag: string | undefined;
  activeDefenceDC: number | undefined;
  /** What the damage calculation applied that the card shows, by token uuid (set once it has run) */
  midiTargetDetail: Record<string, { uncannyDodge?: unknown, uncannyDodgeIcon?: unknown }> | undefined;
  /** Per-target SaveDetails for attribution tracking */
  targetSaveDetails: Record<string, SaveDetails> | undefined;

  // A rebuilt workflow's save rolls, from its card (#restoreFromCard), until it processes saves of its own
  #restoredSaves: Record<string, Roll> | undefined;
  /** Save rolls by target uuid, from targetSaveDetails */
  get tokenSaves(): Record<string, Roll> | undefined {
    if (!this.targetSaveDetails) return this.#restoredSaves;
    const result: Record<string, Roll> = {};
    for (const [uuid, details] of Object.entries(this.targetSaveDetails)) {
      if (details.saveRoll) result[uuid] = details.saveRoll;
    }
    return Object.keys(result).length > 0 ? result : undefined;
  }
  /**
   * A target's save roll (a Token, TokenDocument or token uuid); undefined until it has rolled
   * @param token the target, or its token uuid
   */
  saveRoll(token: TokenOrDocument | string): Roll | undefined {
    const uuid = typeof token === "string" ? token : tokenFor(token)?.uuid;
    if (!uuid) return undefined;
    return this.targetSaveDetails ? this.targetSaveDetails[uuid]?.saveRoll : this.#restoredSaves?.[uuid];
  }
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
  deferredEconomy: { options: import("./activities/useChecks.js").EconomyCheckOptions, usage: import("../globals.js").ActivityUseConfiguration } | undefined;
  /** The range check's answer (its attacking token a TokenDocument, as the range contract carries) */
  rangeDetails: RangeCheckResult | undefined;

  sequenceId?: string;
  targetACModifiers: Map<string, number> = new Map(); // actor uuid to AC modifier, for active defences

  rollOptions: WorkflowRollOptions;
  castData: {
    castLevel?: number;
    /** The applying save's DC, recorded on the effects the use applies (appliedCastData) */
    saveDC?: number;
  } | undefined;

  constructor(
    actor: Actor.Implementation | null /* Actor5e*/,
    activity: Activity | null,
    speaker: ChatMessage.SpeakerData | null,
    targets: Set<TokenOrDocument> | TokenOrDocument[] | null,
    options: WorkflowConstructorOptions = { chatCardUuid: undefined, storeWorkflow: true, item: undefined }
  ) {
    this.workflowStartTime = Date.now();
    // Rebuilt from its card (fromChatCardUuid): the stored state stays as it is
    const restoring = !!options.chatCardUuid;
    this.readOnly = !!options.readOnly;
    if (restoring) {
      this.itemCardUuid = options.chatCardUuid;
      this.id = options.chatCardUuid!;
      const card = this.#ownCard();
      if (card) {
        this.#persisted.load(card);
        // The damage contributions' rolls, from their messages
        this.#contributions = this.#persisted.loadedContributions;
        // The use's item and activity, scaled, with what the use changed in them: the activity's item is the item
        const use = restoredUse(card);
        this.#activity = use.activity;
        this.#item = use.item;
        this.#speaker = card.speaker;
      }
      if (!this.#activity?.item) throw new Error(`the card's activity can't be found (${options.chatCardUuid})`);
      this.workflowName = `${this.constructor.name} ${this.item?.name ?? "no item"} restored`;
    } else {
      // In this case, `actor`, `activity`, and `speaker` are mandatory
      if (!actor || !activity || !speaker) {
        error(`Workflow was not provided with valid arguments: ${actor}, ${activity}, ${speaker}, ${targets}, ${options}`);
        throw new Error("Workflow could not be created");
      }
      this.activity = activity;
      this.item = activity.item ?? options.item;
      if (speaker.token) this.token = canvas.tokens?.get(speaker.token);
      if (options.token) this.token = options.token;
      if (!this.token) {
        this.token = tokenOf(tokenFor(this.actor, { create: true }));
      }
      // Kept as a token set: a plain copy would read as the canvas tokens only
      const given = targets ? new TokenDocumentSet(targets) : undefined;
      if (given?.count) this.targets = given;
      if (speaker) this.speaker = speaker;
      this.hitTargets = new Set();
      this.hitTargetsEC = new Set();
      this.initSaveResults();
      // isCritical/isFumble default to false via tracker — no explicit reset needed
      this.currentAction = "midi-qol.NoAction";
      this.suspended = true;
      if (!this.activity || this instanceof DummyWorkflow) {
        this.id = foundry.utils.randomID();
        this.workflowName = `workflow ${this.id}`;
      } else {
        // No id until the use's card exists (its uuid): before then it is found by its activity (workflowFor)
        const workflowName = options.workflowOptions?.workflowName ?? this.item.name ?? "no item";
        this.workflowName = `${this.constructor.name} ${workflowName} ${foundry.utils.randomID()}`;
      }
      if (options?.noOptionalRules !== undefined) this.noOptionalRules = options.noOptionalRules;
    }

    this.forceApplyEffects = false;
    if (options.rollOptions) this.rollOptions = options.rollOptions;
    else this.rollOptions = {};
    if (options.event) this.rollOptions.event = options.event;
    else if (options.workflowOptions?.event) this.rollOptions.event = options.workflowOptions.event;
    this.expectedTemplateCount = expectedTemplateCount(this.activity);
    if (!restoring) {
      this.#mergeWorkflowOptions(options.workflowOptions ?? {});
      if (this.workflowOptions.templateUuid) this.templateUuid = this.workflowOptions.templateUuid;
      if (this.actor) {
        this.inCombat = isInCombat(this.actor);
        this.isTurn = !!game.combats?.some(combat => combat.started && combat.combatant?.actor?.uuid === this.actor.uuid);
      }
    }

    this.defaultDamageType = getActivityDefaultDamageType(this) ?? MidiQOL.MQdefaultDamageType;
    if (this.activity.actionType === "heal" && !Object.keys(GameSystemConfig.healingTypes).includes(this.defaultDamageType ?? "")) this.defaultDamageType = "healing";
    if (restoring) {
      this.preSelectedTargets = new TokenDocumentSet();
      this.#restoreFromCard();
      return;
    }

    this.preSelectedTargets = this.#preSelectedTargets();
    if (isActivityType(this.activity, "summon") && configSettings.autoRemoveSummonedCreature) {
      // Hooks.on + uuid filter rather than Hooks.once: concurrent summon workflows must not consume each other's hook
      this.postSummonHookId = Hooks.on("dnd5e.postSummon", (activity, profile, createdTokens, options) => {
        if (activity?.uuid !== this.activity?.uuid) return;
        // Two uses of one activity under way: the summon is the use's whose activity this is, when that is known
        const use = Workflow.workflowFor(activity);
        if (use && use !== this) return;
        this.summonedCreatures = createdTokens;
      })
    }
  }

  /**
   * The use's options: the caller's over midi's defaults and the roller's settings. The card stores only the caller's
   * and later changes (assigned, or made in place: #syncWorkflowOptions), and a rebuilt workflow merges them again.
   */
  #mergeWorkflowOptions(callerOptions: WorkflowOptions): void {
    const stored = () => cardWorkflowOptions(callerOptions);
    // The auto-roll settings give way to the caller's options, read from the workflow
    this.#persisted.setWorkflowOptions(callerOptions, stored);
    const merged: WorkflowOptions = foundry.utils.mergeObject(defaultRollOptions, {
      autoRollAttack: getAutoRollAttack(this),
      autoRollDamage: getAutoRollDamage(this),
      fastForwardAttack: isAutoFastForward("attack", { workflow: this }),
      fastForwardDamage: isAutoFastForward("damage", { workflow: this })
    }, { inplace: false });
    foundry.utils.mergeObject(merged, callerOptions, { overwrite: true });
    if (this.activity.midiProperties?.noConcentrationCheck) merged.noConcentrationCheck = true;
    this.#callerOptions = { ...callerOptions };
    this.#mergedOptions = foundry.utils.deepClone(merged);
    this.#persisted.setWorkflowOptions(merged, stored);
  }

  /**
   * Targets selected before the use: UUIDs captured early in use(), before template targeting. Sculpt Spells and
   * Careful Spells read them at the saves.
   */
  #preSelectedTargets(): TokenDocumentSet {
    // An empty snapshot is a choice of none; only a use with no snapshot (not started by use()) reads the user's targets
    if (this.workflowOptions?.preSelectedTargetUuids !== undefined) return new TokenDocumentSet(this.workflowOptions.preSelectedTargetUuids);
    return canvas?.scene ? new TokenDocumentSet(game.user?.targets ?? []) : new TokenDocumentSet();
  }

  /** Each target's sight, as setupCanSeeSense decided it, on its record (a point-in-time fact) */
  recordSight(): void {
    if (!this.ownsCard) return;
    for (const target of this.targets.tokens) {
      this.#persisted.setRecordFacts(target.document, {
        canSee: this.tokenCanSee.has(target), canSense: this.tokenCanSense.has(target),
        seesActor: this.targetsCanSee.has(target), sensesActor: this.targetsCanSense.has(target)
      });
    }
  }

  /** The recorded sight back into the sets; false for a card with none recorded */
  #restoreSight(): boolean {
    const records = recordList(cardMidi(this.#ownCard()).records).filter(record => typeof record.canSee === "boolean");
    if (!records.length) return false;
    for (const record of records) {
      const target = (fromUuidSync(record.uuid) as TokenDocument.Implementation | null)?.object;
      if (!target) continue;
      if (record.canSee) this.tokenCanSee.add(target);
      if (record.canSense) this.tokenCanSense.add(target);
      if (record.seesActor) this.targetsCanSee.add(target);
      if (record.sensesActor) this.targetsCanSense.add(target);
    }
    return true;
  }

  /** A rebuilt workflow's values that are worked out from its card and the canvas, not stored */
  #restoreFromCard() {
    this.suspended = true;
    this.#fromCard = true;
    if (this.#persisted.scalar("isCritical", false)) this.attackRollModifierTracker.critical.setOverride(true, "restored", "Restored from chat card");
    if (this.#persisted.scalar("isFumble", false)) this.attackRollModifierTracker.fumble.setOverride(true, "restored", "Restored from chat card");
    // Each checked target's outcome as decided (the use's decision above is its any-target summary)
    const critical = new Set(this.criticalHits.uuids), fumble = new Set(this.fumbleAttacks.uuids);
    if (critical.size || fumble.size) for (const uuid of this.targets.uuids) {
      this.#targetPart(uuid).critical.setOverride(critical.has(uuid), "restored", "Restored from chat card");
      this.#targetPart(uuid).fumble.setOverride(fumble.has(uuid), "restored", "Restored from chat card");
    }
    // Where it waits, worked out from the card
    const resumePoint = Workflow.cardResumePoint(this.#ownCard()) ?? "";
    const action: unknown = Reflect.get(this, resumePoint);
    const isState = (value: unknown): value is WorkflowState => typeof value === "function";
    if (isState(action)) this.#currentStep = Workflow.stepIdOf(action);
    else error(`${this.workflowName} | no state ${resumePoint} to resume in`);
    // Waiting in a step a module inserted: there, with the rest of its move (the card can't tell that from its rolls)
    const move = this.#persisted.scalar<StepMove | undefined>("stepMove", undefined);
    const step: string | undefined = cardMidi(this.#ownCard()).state?.step;
    if (move?.inserted && step && !getStep(step)?.method) {
      this.#stepMove = { queue: [...(move.queue ?? [])], then: move.then, inserted: true };
      this.#currentStep = step;
    }
    if (!this.#item) error(`${this.workflowName} | could not find the item of card ${this.itemCardUuid}`);
    this.#mergeWorkflowOptions(this.workflowOptions);
    if (this.workflowOptions.preSelectedTargetUuids?.length) this.preSelectedTargets = this.#preSelectedTargets();
    if (!this.hasSave) this.failedSaves = this.activity.attack ? this.hitTargets.union(this.hitTargetsEC) : new TokenDocumentSet(this.targets);
    const speaker = this.chatCard?.speaker;
    const speakerToken = speaker?.token ? game.scenes?.get(speaker.scene ?? "")?.tokens.get(speaker.token)?.object : undefined;
    this.token = speakerToken ?? tokenOf(tokenFor(this.actor, { create: true })) ?? undefined;
    if (this.damageRolls?.length) this.deriveDamage();
    if (this.bonusDamageRolls?.length) this.deriveBonusDamage();
    if (this.otherDamageRolls?.length) this.deriveOtherDamage();
    this.damageDetail = foundry.utils.deepClone(this.rawDamageDetail);
    this.bonusDamageDetail = foundry.utils.deepClone(this.rawBonusDamageDetail);
    this.otherDamageDetail = foundry.utils.deepClone(this.rawOtherDamageDetail);
    // The other activity's use declined: its damage dropped, the ammunition's kept
    if (this.otherConsumed === false) this.dropOtherActivityDamage();
    // A read-only copy is for reading the card: it doesn't recompute sight (asynchronous, so not there to read anyway)
    this.#damageFromCards = true;
    this.#damageReached = resumePoint === "WorkflowState_Completed" && !!(this.damageRolls?.length || this.otherDamageRolls?.length || this.bonusDamageRolls?.length);
    // Sight as it was decided, from the records (tokens move: recomputing would answer for where they are now); a card
    // written before sight was recorded is worked out again, as it was then
    if (!this.#restoreSight() && !this.readOnly && isMidiActivityType(this.activity)) void setupCanSeeSense(this.activity, { workflow: this });
    const saves = this.targets.documents.flatMap(t => t.uuid ? [[t.uuid, cardSaveRoll(this.chatCard, t.uuid)] as const] : []).filter(([, roll]) => !!roll);
    if (saves.length) this.#restoredSaves = Object.fromEntries(saves) as Record<string, Roll>;
  }

  public someEventKeySet() {
    const event = this.rollOptions.event as AugmentedEvent | undefined;
    return event?.shiftKey || event?.altKey || event?.ctrlKey || event?.metaKey;
  }

  public someAutoRollEventKeySet() {
    const event = this.rollOptions.event as AugmentedEvent | undefined;
    return event?.altKey || event?.ctrlKey || event?.metaKey;
  }

  static async removeItemCardButtons(itemCardUuid: string | null | undefined, { removeAllButtons = false, removeConfirmButtons = false, removeAllDnd5eButtons = false, removeDnd5eSaveButtons = false, finished = false } = {}) {
    try {
      const workflow = Workflow.findWorkflow(itemCardUuid);
      const chatMessage = workflow?.chatCard;
      if (!chatMessage) return;
      let allowRemoveAll = !(workflow && workflow.activity?.target.affects.type === "" && workflow.targets.count === 0)

      // The card is drawn from its data, so the events are recorded and `midiButtonVisibility` decides what each
      // viewer sees; the removal policies are the viewer's settings, read at render
        const progress: Record<string, boolean> = {};
        if (removeAllButtons && allowRemoveAll) progress.allRemoved = true;
        if (removeConfirmButtons) progress.confirmed = true;
        if (removeDnd5eSaveButtons || removeAllDnd5eButtons) progress.savesResolved = true;
        if (finished) progress.finished = true;
        if (foundry.utils.isEmpty(progress)) return;
        return await workflow.performThrottledUpdate(chatMessage, { "system.midi.progress": progress } as ChatMessage.UpdateData);

    } catch (err) {
      const message = `removeItemCardButtons`;
      TroubleShooter.recordError(err, message);
      throw err;
    }
  }

  static async removeWorkflow(id: string | undefined) {
    if (!id) {
      warn("removeWorkflow | No id");
      return;
    }
    // Only one in memory: an ended or forgotten workflow is not rebuilt to be removed
    Workflow.#ended.add(id);
    const entry = Workflow.#workflows.get(id);
    const workflow = entry instanceof WeakRef ? entry.deref() : entry;
    if (!workflow) {
      if (debugEnabled > 0) warn("removeWorkflow | No such workflow ", id);
      return;
    }
    if (workflow.postSummonHookId) Hooks.off("dnd5e.postSummon", workflow.postSummonHookId);
    // Nobody is waited for on behalf of a use that is gone
    workflow.endRollWait();
    endPlayerWaitsOwnedBy(workflow);
    if (debugEnabled > 0) warn(`removeWorkflow deleting ${id}`, workflow);
    // Remove buttons while the workflow is still filed: removeItemCardButtons finds it by id, and an ended id is not rebuilt
    try {
      await Workflow.#removeCardButtons(workflow);
    } finally {
      Workflow.#workflows.delete(id);
    }
  }

  static async #removeCardButtons(workflow: Workflow) {
    if (workflow.ownsCard) {
      if (workflow.currentStep === "midi-qol.ConfirmRoll") {
        await Workflow.deleteAbortedCard(workflow.chatCard);
        dropCardChanges(workflow.itemCardUuid);
      } else {
        await Workflow.removeItemCardButtons(workflow.itemCardUuid, { removeAllButtons: true });
        await workflow.flushCardWrites();
        setTimeout(() => {
          const chatMessageElt = document?.querySelector(`[data-message-id="${workflow.itemCardId ?? "XXX"}"]`);
          if (chatMessageElt) chatMessageElt.querySelectorAll(".collapsible").forEach(ce => { if (!ce.classList.contains("collapsed")) ce.classList.add("collapsed") });
        }, 1)
      }
    }
  }

  public static get stateTable(): Record<string, WorkflowState> {
    const table = {};
    Reflect.ownKeys(this.prototype).filter(k => k.toString().startsWith("WorkflowState_")).forEach(k => table[k.toString()] = this.prototype[k.toString()]);
    return table;
  }

  /**
   * The pre/post hooks and onUse passes of midi's engine-run steps (steps/steps.ts), as the item sheet lists them; not
   * the inline reaction steps, which fire none
   */
  public static get stateHooks(): Record<string, string> {
    const hooks = {};
    for (const { name } of allSteps().filter(step => step.method)) {
      hooks[`pre${name}`] = `before ${name} (S*)`;
      hooks[`post${name}`] = `after ${name} (S*)`;
    }
    return hooks;
  }
  public static get allHooks(): Record<string, string> {
    const allHooks = foundry.utils.mergeObject(onUseMacroOptions, this.stateHooks, { inplace: false });
    return allHooks;
  }

  public static get allMacroPasses(): Record<string, string> {
    return this.allHooks;
  }

  async callHooksForAction(prePost: ("pre" | "post"), action: WorkflowState | string): Promise<boolean | undefined> {
    if (!action) {
      console.warn("midi-qol | callPreHooksForAction | No action");
      return true;
    }
    if (debugEnabled > 1) log(`callHooksForAction | ${prePost} ${this.nameForState(action)}`)
    const name = `${prePost}${this.nameForState(action)}`;
    warnStepHooks(name, [this.item?.uuid, this.activity?.uuid, this.id], hookHasListeners);
    return this.callCancellableHooks(`midi-qol.${name}`);
  }
  async callOnUseMacrosForAction(prePost: ("pre" | "post"), action: WorkflowState | string): Promise<(DamageBonusMacroResult | any)[]> {
    if (!runsMacros(this, `${prePost}${this.nameForState(action)}`, true)) {
      warn(`Calling ${prePost}${this.nameForState(action)} not done: the use is quiet`);
      return [];
    }
    if (!action) {
      console.warn("midi-qol | callOnUseMacrosForAction | No action");
      return [];
    }
    if (debugEnabled > 1) log(`callOnUseMacrosForAction | ${prePost} ${this.nameForState(action)}`)
    const macroPass = `${prePost}${this.nameForState(action)}`;

    if (this.ammunition) await this.runOnUseMacros(this.ammunition, this.ammunitionLines.getMacros(macroPass), "OnUse", macroPass);
    if (debugEnabled > 1) log(`callOnUseMacrosForAction | ${this.useLines.getMacros(macroPass)}`)
    return this.runOnUseMacros(this.item, this.useLines.getMacros(macroPass), "OnUse", macroPass);

  };

  public static nameForState(state: WorkflowState | string): string {
    if (state === undefined) return "undefined";
    if (typeof state === "string") return getStep(state)?.name ?? state;
    return state.name.replace(/^WorkflowState_/, "") ?? state.name;
  }

  public nameForState(state: WorkflowState | string): string {
    return Workflow.nameForState(state);
  }

  // A roll that finished while its waiting state was still on its way to suspending (writing the card): taken up then
  #pendingEvent: { step: string | undefined, event?: WorkflowEvent } | undefined;

  /** The state that waits for `event`, if the workflow is in it */
  #awaits(event: WorkflowEvent | undefined): boolean {
    const waiting = this.currentStep;
    switch (event) {
      case "attackRolled": return waiting === "midi-qol.WaitForAttackRoll";
      case "damageRolled": case "noDamage": return waiting === "midi-qol.WaitForDamageRoll";
      case "utilityRolled": return waiting === "midi-qol.WaitForUtilityRoll";
      default: return false;
    }
  }

  /**
   * Wake a suspended workflow; without an event it re-runs the state it waits in
   * @param event what happened (a roll made, or no damage to roll): decides the next state
   */
  public async resume(event?: WorkflowEvent) {
    // The roll a step started and awaits: the step goes on itself (#rollInStep). Only the event that step waits for
    // answers it (its own roll's); another (a button for a different roll meanwhile) is dropped, as for a running step
    if (this.#stepRoll) {
      if (this.#awaits(event)) this.#stepRoll.event = event;
      else if (debugEnabled > 0) warn(`${this.workflowName} | resume(${event}) while ${this.nameForState(this.currentAction)} awaits its own roll: ignored`);
      return;
    }
    if (!this.suspended) {
      if (this.executingStates > 0 && this.#awaits(event)) this.#pendingEvent = { step: this.#currentStep, event };
      return;
    }
    // New damage while saves are awaited is shown, and the saves keep waiting
    if (event === "damageRolled" && this.currentStep === "midi-qol.WaitForSaves") return this.displayDamageRolls();
    this.suspended = false;
    Workflow.#holdRunning(this);
    // A module's step has no state method: it waits in its step id and is run again
    return this.performState((event ? this.stateAfter(event) : this.currentAction) ?? this.#currentStep!);
  }

  #stepRoll: { event?: WorkflowEvent } | undefined;
  /** A step is awaiting a roll it started: the roll's resume is the step's answer */
  get inStepRoll(): boolean { return !!this.#stepRoll; }

  /**
   * Start a roll and wait for it inside the step (an auto roll). The roll's resume(event) answers the step instead of
   * resuming the workflow; the step goes on to `stateAfter(event)`, or waits (Suspend) when the roll was cancelled.
   * @param roll starts the roll; awaited
   * @internal
   */
  async rollInStep(roll: () => unknown): Promise<WorkflowState> {
    const stepRoll: { event?: WorkflowEvent } = {};
    this.#stepRoll = stepRoll;
    try {
      await roll();
    } finally {
      this.#stepRoll = undefined;
    }
    if (this.aborted) return "midi-qol.Abort";
    return stepRoll.event ? this.stateAfter(stepRoll.event) : "midi-qol.Suspend";
  }

  /**
   * Where a suspended workflow goes when `event` arrives: by the state it waits in, else that state again
   * @param event the roll made, or no damage to roll
   */
  stateAfter(event: WorkflowEvent): WorkflowState {
    const waiting = this.currentStep;
    switch (event) {
      case "attackRolled":
        if (waiting === "midi-qol.WaitForAttackRoll") return this.abort ? "midi-qol.Abort" : "midi-qol.AttackRollComplete";
        // A re-rolled attack
        if (waiting === "midi-qol.WaitForDamageRoll" || waiting === "midi-qol.ConfirmRoll" || waiting === "midi-qol.Completed")
          return "midi-qol.AttackRollComplete";
        break;
      case "damageRolled":
        if (waiting === "midi-qol.WaitForDamageRoll" || waiting === "midi-qol.Completed") return "midi-qol.ConfirmRoll";
        break;
      case "noDamage":
        if (waiting === "midi-qol.WaitForDamageRoll") return "midi-qol.WaitForSaves";
        break;
      case "utilityRolled":
        if (waiting === "midi-qol.WaitForUtilityRoll" || waiting === "midi-qol.Completed") return "midi-qol.UtilityRollComplete";
        break;
    }
    return waiting;
  }

  /** @deprecated since 14.6.9: use resume(event) */
  public async unSuspend(context: WorkflowContext = {}) {
    if (!deprecation("Workflow#unSuspend is deprecated: use Workflow#resume(event), event one of attackRolled, damageRolled, noDamage, utilityRolled.", { since: "14.6.9", until: "14.8.0" }))
      throw removedError("Workflow#unSuspend", "14.8.0", "use Workflow#resume(event)");
    const event: WorkflowEvent | undefined = context.attackRoll ? "attackRolled" : context.damageRoll || context.otherDamageRoll ? "damageRolled"
      : context.noDamage ? "noDamage" : context.utilityRolls ? "utilityRolled" : undefined;
    return this.resume(event);
  }

  /** The Choices step has stored the choices: the areas waiting for them get their behaviours */
  async attachAreasAwaitingChoices(): Promise<void> {
    this.choicesAsked = true;
    for (const attach of this.#areasAwaitingChoices.splice(0)) await attach();
  }

  async processPlacedTemplates(templates: (MeasuredTemplateDocument | RegionDocument)[], activity?: Activity): Promise<boolean> {
    if (!templates || templates.length === 0) return false;
    const expectedCount = Number(activity?.target?.template?.count) || 1;
    const placed = placedTemplateCount(templates.map(tDoc => (tDoc._id && canvas.scene?.regions.get(tDoc._id)?.uuid) || tDoc.uuid).filter((uuid): uuid is string => !!uuid));
    if (placed < expectedCount) {
      // Incomplete placement: the templates placed so far go
      for (const tDoc of templates) {
        try { await tDoc.delete(); } catch (e) { /* template may already be gone */ }
      }
      return false;
    }

    // A MeasuredTemplateDocument is a proxy: its RegionDocument is stored
    for (const tDoc of templates) {
      const regionDoc = tDoc._id ? canvas.scene?.regions.get(tDoc._id) : undefined;
      const docToStore = regionDoc ?? tDoc;
      if (docToStore.uuid) this.templateUuid = docToStore.uuid;  // adds to templateUuids
      await this.setupTemplateCleanup(docToStore);
    }
    // Before region behaviours are attached, so attachToken "target" sees the template's targets, not the earlier selection
    this.selectAllTemplateTargets(activity);
    for (const tDoc of templates) {
      const regionDoc = tDoc._id ? canvas.scene?.regions.get(tDoc._id) : undefined;
      if (regionDoc && activity) {
        const overTimeActivity = activity.isOverTimeFlag
          ? activity
          // @ts-expect-error no dnd5e types for activities iterable
          : activity.item?.system?.activities?.find((a: any) => a.isOverTimeFlag);
        if (!isMidiActivityType(activity)) continue;
        const attach = () => attachRegionActivityBehavior(activity, regionDoc, this, overTimeActivity, this.spellLevel);
        if (!this.choicesAsked && choiceDeclarations(this.activity).length) this.#areasAwaitingChoices.push(attach);
        else await attach();
      }
    }
    if (this.suspended && this.currentStep === "midi-qol.AwaitTemplate") {
      this.resume();
    }
    return true;
  }

  /**
   * A person drives this use, so its template's targets are shown as the player's. Not a
   * use given its targets, one started by completeActivityUse or attack per target (a sequence), a trap or over-time.
   */
  get showsTargetsToUser(): boolean {
    return !this.workflowOptions.ignoreUserTargets && this.sequenceId === undefined && !this.workflowOptions.isOverTime
      && this.flowId !== "midi-qol.trap";
  }

  /** The use's targets were worked out from its templates (auto-target), not left to the player's selection */
  templateTargetsComputed = false;

  /**
   * The template's targets are the use's, worked out directly; the player sees them only when they drive the use
   * @param activity the activity whose template targeting applies; the workflow's when omitted
   */
  selectAllTemplateTargets(activity?: Activity): void {
    const tokens = computeActivityTemplateTargets(activity ?? this.activity, this.templateUuids);
    if (!tokens) return;
    // Creatures on other levels reached through an opening have no canvas token, so they join the use's targets, not the user's
    const offLevel = computeOffLevelTemplateTargets(activity ?? this.activity, this.templateUuids);
    this.setTargets(new Set<TokenOrDocument>([...tokens, ...offLevel]));
    this.templateTargetsComputed = true;
    if (this.showsTargetsToUser) updateUserTargets(tokens.map(t => t.id).filter(Boolean) as string[]);
  }

  async setupTemplateCleanup(templateDocument: MeasuredTemplateDocument | RegionDocument.Implementation): Promise<boolean> {
    if (!templateDocument) return false;
    const flagDoc = templateDocument as MeasuredTemplateDocument | RegionDocument.Implementation;

    if (configSettings.autoRemoveInstantaneousTemplate &&
      this.activity?.duration?.units === "inst") {
      return false;
    }

    // Concentration deferred: no effect yet, so neither an earlier cast's concentration nor the non-concentration
    // removal effect; beginDeferredConcentration links every template once it has the effect
    if (this.deferredConcentration) return true;

    const concentrationEffect = getConcentrationEffect(this.actor, this.item);
    if (concentrationEffect) {
      if (concentrationEffect.uuid) await (flagDoc as MeasuredTemplateDocument).setFlag("dnd5e", "dependentOn", concentrationEffect.uuid);
      return true;
    }

    if (!installedModules.get("dae") || !configSettings.autoRemoveTemplate) {
      return false;
    }

    const { effect } = await this.#casterDurationEffect(`${this.item.name} ${i18n("midi-qol.MeasuredTemplate")}`, this.token, { skipUntimed: true });
    if (!effect?.uuid) return false;
    await (flagDoc as MeasuredTemplateDocument).setFlag("dnd5e", "dependentOn", effect.uuid);
    return true;
  }

  /**
   * The caster's effect lasting the activity's duration, whose end undoes what depends on it (a template, summoned
   * creatures, a transformation): an earlier use's (by name), else made. `skipUntimed`: none when there is nothing to
   * time; without it the effect is made with no duration (an instantaneous summon: Find Familiar).
   */
  async #casterDurationEffect(name: string, selfTarget: { id?: string | null } | undefined,
    options: { flags?: Record<string, unknown>, skipUntimed?: boolean } = {}
  ): Promise<{ effect?: ActiveEffect.Implementation, existing: boolean }> {
    const existing = this.actor.effects.find(ef => ef.name === name);
    if (existing) return { effect: existing, existing: true };
    const duration = this.activity.duration;
    if (options.skipUntimed && !duration?.units) return { existing: false };
    const inCombat = !!game.combat?.turns.some(combatant => combatant.token?.id === selfTarget?.id);
    const converted = convertDuration(duration, inCombat);
    const untimed = converted.type === "none" || (!options.skipUntimed && duration?.units === "inst");
    if (untimed && options.skipUntimed) return { existing: false };
    const effectData: ActiveEffect.CreateData = {
      origin: this.item.uuid, disabled: false, img: this.item.img, name, duration: {},
      flags: { dae: { stackable: "noneName", expiryMode: "delete" }, ...options.flags, dnd5e: this.casterEffectSource() }
    };
    if (untimed) effectData.start = { time: game.time?.worldTime ?? 0, round: game.combat?.round ?? 0, turn: game.combat?.turn ?? 0 };
    else if (converted.type === "seconds") {
      effectData.duration = { value: Math.max(converted.seconds ?? 1, 1), units: "seconds", expiry: null };
      effectData.start = { time: game.time?.worldTime ?? 0 };
    } else {
      effectData.duration = (converted.rounds ?? 0) > 0 ? { value: converted.rounds, units: "rounds", expiry: null }
        : { value: Math.max(converted.turns ?? 1, 1), units: "turns", expiry: null };
      effectData.start = { round: game.combat?.round ?? 0, turn: game.combat?.turn ?? 0 };
    }
    const [effect] = await this.actor.createEmbeddedDocuments("ActiveEffect", [effectData]);
    return { effect, existing: false };
  }

  async renderAttributionTooltip(): Promise<string> {
    // @ts-expect-error CONFIG.Dice.D20Roll not typed
    const ADV_MODE: { DISADVANTAGE: number, NORMAL: number, ADVANTAGE: number } = CONFIG.Dice.D20Roll.ADV_MODE;
    const mode = this.attackRoll?.options?.advantageMode ?? this.attackRollModifierTracker.advantageMode ?? ADV_MODE.NORMAL;
    const title = getAdvantageModeTitle(mode);
    return renderAttributionTooltip(this.#attackRollModifierTracker.attribution, title);
  }

  /**
   * Run the workflow from `newState` (a step id or a state method) until it suspends or ends. On each move to a new
   * step: the old step's post pass and hook, then the new step's pre pass and hook (either can cancel or abort).
   * @param newState the step to start from: a step id or a state method
   */
  public async performState(newState: WorkflowState | string) {
    const workflow = this;
    const next: string | undefined = Workflow.stepIdOf(newState);
    // The workflow moved on: a roll it waited on its player for is done
    if (next !== SUSPEND) this.endRollWait();
    if (this.readOnly) {
      console.warn(`midi-qol | ${this.workflowName} is a read-only copy of another user's workflow: it does not run`);
      return;
    }
    if (this.stateTransitionCount === undefined) this.stateTransitionCount = 0;
    this.executingStates += 1;
    const nameOf = (id: string | undefined) => (id && getStep(id)?.name) ?? String(id);

    try {
      const host: EngineHost = {
        get currentStep() { return workflow.#currentStep; },
        set currentStep(id) { workflow.currentAction = id; },
        get aborted() { return workflow.aborted; },
        takeStop: () => {
          if (!workflow.#stopped || workflow.#stopRouted) return false;
          workflow.#stopRouted = true;
          return true;
        },
        cancelled: () => { this.outcome = "cancelled"; },
        // Named after the step (midi's or a module's): a module's step has its points as midi's do
        point: async (prePost, step) => step ? runUsePoint(this, prePost, step, nameOf(step)) : true,
        changes: step => this.assembledSteps.anchors[step],
        flowNext: step => stepAfterInFlow(getFlow(this.flowId)?.steps ?? [], step),
        get move() { return workflow.#stepMove; },
        set move(value) {
          workflow.#stepMove = value;
          // On the card, so a use rebuilt while an inserted step waits resumes in it
          if (!workflow.readOnly) workflow.#persisted.setScalar("stepMove", value ? { ...value, queue: [...value.queue] } : undefined);
        },
        run: async step => {
          const at = Date.now();
          let after: string | undefined;
          try {
            return after = Workflow.stepIdOf(await this.#runStep(step));
          } finally {
            if (step) this.#recordStep(step, after, at);
          }
        },
        stepEnded: async (step, after) => {
          if (after === SUSPEND) await this.flushCardWrites();
          // A result is shown as soon as it is decided
          else if (step && SHOWN_STEPS.has(step)) void this.flushCardWrites();
          if (after === SUSPEND && debugEnabled > 0) warn(`${this.workflowName} ${nameOf(step)} -> suspended Workflow ${this.id}`);
        },
        pendingNext: step => {
          const pending = this.#pendingEvent;
          this.#pendingEvent = undefined;
          return pending && pending.step === step ? Workflow.stepIdOf(this.stateAfter(pending.event!)) : undefined;
        },
        countTransition: () => {
          const count = this.stateTransitionCount ?? 0;
          if (count >= this.maxTransitionCount) return false;
          this.stateTransitionCount = count + 1;
          return true;
        },
        get suspended() { return workflow.suspended; },
        set suspended(value) { workflow.suspended = value; },
        tick: async () => { await busyWait(1); },
        report: message => {
          const text = `${this.workflowName} ${message}`;
          error(text);
          TroubleShooter.recordError(new Error(text), text);
        },
        note: message => console.warn(`${this.workflowName} ${this.id} ${message}`),
        name: nameOf
      };
      const stopped = await withFixedDice(this.workflowOptions?.fixedDice, () => runSteps(host, next));
      if (stopped === "limit") {
        const message = `performState | ${this.workflowName} Workflow ${this.id} exceeded ${this.maxTransitionCount} iterations`;
        error(message);
        TroubleShooter.recordError(new Error(message), message);
      }
    } catch (err) {
      const message = `performState | ${this.workflowName} Workflow ${this.id}`;
      error(message, err);
      TroubleShooter.recordError(err, message);
      // The run failed before it could wait properly: nobody is shown as waited for by a use that has stopped
      if (!this.suspended) {
        this.endRollWait();
        endPlayerWaitsOwnedBy(this);
      }
    } finally {
      await this.#endRun();
    }
  }

  /** A run ended (finished, aborted, or an error): the outermost one writes the card, then whoever waits for it is told */
  async #endRun(): Promise<void> {
    try {
      if (this.executingStates === 1) await this.flushCardWrites();
    } finally {
      this.executingStates -= 1;
      if (!this.executingStates) for (const ended of this.#runEndWaiters.splice(0)) ended();
    }
  }

  #runEndWaiters: (() => void)[] = [];
  /** The current run has ended and its last card write landed (at once when none is running): its card is written */
  whenRunEnds(): Promise<void> {
    if (!this.executingStates) return Promise.resolve();
    return new Promise(resolve => this.#runEndWaiters.push(resolve));
  }

  /** A move with inserted steps under way (steps/engine.ts), kept across runs */
  #stepMove: StepMove | undefined;
  #assembledSteps: AssembledSteps | undefined;
  /** Rebuilt from its card: its flow changes are the ones stored when it started */
  #fromCard = false;
  /**
   * This use's changes to its flow (steps/assembly.ts): the global changes whose `when` applies and its call's
   * (`workflowOptions.steps`), worked out when it first runs a step and stored on the card for a rebuild.
   */
  get assembledSteps(): AssembledSteps {
    if (this.#assembledSteps) return this.#assembledSteps;
    let changes: StepChange[];
    if (this.#fromCard) changes = this.#persisted.scalar<StepChange[] | undefined>("stepChanges", undefined) ?? [];
    else {
      changes = useStepChanges(this, this.workflowOptions?.steps, { item: this.item, activity: this.activity });
      if (changes.length && !this.readOnly) this.#persisted.setScalar("stepChanges", changes);
    }
    this.#stepChangeList = changes;
    this.#assembledSteps = assembleSteps(changes);
    reportAssembly(this.#assembledSteps);
    const missing = missingSteps(changes);
    if (missing.length) this.#reportMissingSteps(missing);
    return this.#assembledSteps;
  }

  /** The step changes this use was assembled from (for the trace: who changed each step) */
  #stepChangeList: StepChange[] = [];
  #trace: TraceStep[] = [];
  /** The steps this use ran, in order (lib/useTrace.ts builds the whole trace from it and the outcome) */
  get trace(): readonly TraceStep[] { return this.#trace; }

  /** A step ran: when, how long, where it went on to, and the step changes that acted on it (inserted, replaced, wrapped) */
  #recordStep(step: string, next: string | undefined, at: number) {
    const changes = this.#stepChangeList.filter(change =>
      (change.kind === "insert" && change.step === step) || ((change.kind === "replace" || change.kind === "wrap" || change.kind === "remove") && change.target === step))
      .map(change => ({ kind: change.kind, step: change.kind === "wrap" ? change.wrapper : change.kind === "remove" ? change.target : change.step, source: change.source, layer: change.layer }));
    // A run bounded by maxTransitionCount: a trace of at most that many steps per run
    this.#trace.push({ step, next, at, ms: Date.now() - at, ...(changes.length ? { changes } : {}) });
  }

  #missingReported = false;
  /** A step the use needs isn't registered here (its module isn't active on this client, or it changed): said once */
  #reportMissingSteps(missing: string[]) {
    if (this.#missingReported) return;
    this.#missingReported = true;
    const text = `${this.workflowName}: this use needs the step${missing.length > 1 ? "s" : ""} ${missing.join(", ")}, not registered on this client (is the module that adds ${missing.length > 1 ? "them" : "it"} active?)`;
    ui.notifications?.error(`midi-qol | ${text}`);
    TroubleShooter.recordError(new Error(text), "steps");
  }

  /** Run one step: its replacement if the use has one, inside its wrappers; midi's steps by their method, a module's by its run */
  async #runStep(id: string | undefined): Promise<WorkflowState | string | undefined> {
    if (!id) throw new Error(`${this.workflowName}: no step to run`);
    const anchor = this.assembledSteps.anchors[id];
    const target = anchor?.replacement ?? id;
    const missing = [target, ...(anchor?.wraps ?? [])].filter(step => !getStep(step));
    if (missing.length) {
      this.#reportMissingSteps(missing);
      return ABORT;
    }
    const flowNext = () => stepAfterInFlow(getFlow(this.flowId)?.steps ?? [], id);
    // A replacement that names no step: on to the step after the one it replaced in the flow
    let run = anchor?.replacement
      ? async (): Promise<string | undefined> => (await this.#runOwn(target)) ?? flowNext()
      : (): Promise<string | undefined> => this.#runOwn(target);
    for (const wrapperId of [...(anchor?.wraps ?? [])].reverse()) {
      const wrapper = getStep(wrapperId);
      if (!wrapper?.run) { reportServiceProblem("steps", wrapperId, `wraps ${id} but isn't a registered step with run`); continue; }
      const inner = run;
      // A wrapper that names no step keeps what the step it wrapped said (its Suspend included); one that never
      // ran it stands in for it, and goes on to the flow's next step
      run = async () => {
        let called = false;
        let innerAnswer: string | undefined;
        const next = async () => { called = true; return innerAnswer = await inner(); };
        const answer = Workflow.#asStepId(await wrapper.run!({ workflow: this, next }));
        return answer ?? (called ? innerAnswer : flowNext());
      };
    }
    return run();
  }

  /** What a module's step returned, as a step to go to (anything but a step id: go on) */
  static #asStepId(value: unknown): string | undefined {
    return typeof value === "string" ? Workflow.stepIdOf(value) ?? value : undefined;
  }

  /**
   * An inline step (a reaction trigger: steps.ts `inline`): `own` is what it does; the use's changes apply. Inserted
   * steps fire their pre/post hooks and passes; their results are ignored (no branching from here).
   * @param id the inline step's id
   * @param own the step's own work; its result is returned unless the step is removed
   * @param extra added to the context given to modules' steps
   */
  async runInlineStep<T>(id: string, own: () => Promise<T>, extra: Partial<StepContext> = {}): Promise<T | undefined> {
    const anchor = this.assembledSteps.anchors[id];
    if (!anchor) return own();
    const runModule = async (stepId: string, next: () => Promise<unknown>): Promise<unknown> => {
      const step = getStep(stepId);
      if (!step?.run) { this.#reportMissingSteps([stepId]); return undefined; }
      return step.run({ ...extra, workflow: this, next });
    };
    const inserted = async (stepId: string) => {
      const name = getStep(stepId)?.name ?? stepId;
      if (!await runUsePoint(this, "pre", stepId, name, true)) return;
      await runModule(stepId, async () => undefined);
      await runUsePoint(this, "post", stepId, name, true);
    };
    for (const stepId of anchor.before) await inserted(stepId);
    let result: T | undefined;
    if (!anchor.removed) {
      let run: () => Promise<unknown> = anchor.replacement ? () => runModule(anchor.replacement!, async () => undefined) : own;
      for (const wrapperId of [...anchor.wraps].reverse()) {
        const inner = run;
        run = () => runModule(wrapperId, inner);
      }
      result = await run() as T | undefined;
    }
    for (const stepId of anchor.after) await inserted(stepId);
    return result;
  }

  /**
   * Ask a trigger of this use's target with the use's own options (the named triggers: isTargeted, isCrit, isFumble; askReactionsStep decides whether anyone is asked)
   * @param target the target the trigger is about
   * @param triggerType the reaction trigger's name
   * @param triggeringRoll the roll that caused the trigger, if any
   * @param options `noProvokeReaction`: nobody is asked
   */
  async askNamedReaction(target: TokenOrDocument, triggerType: string, triggeringRoll: Roll | null | undefined, options: { noProvokeReaction?: boolean } = {}): Promise<ReactionResult> {
    if (!tokenFor(target)?.actor || options.noProvokeReaction || !this.provokesReactions) return {};
    const workflowOptions = foundry.utils.mergeObject(this.workflowOptions, { sourceActorUuid: this.actor.uuid, sourceItemUuid: this.item?.uuid }, { inplace: false, overwrite: true });
    return this.askReactionsStep(target, this.tokenUuid, triggeringRoll, triggerType, { activity: this.activity, item: this.item, workflow: this, workflowOptions });
  }

  /**
   * A reaction trigger: the reaction step for `triggerType` (REACTION_STEPS), whose default asks the target (doReactions)
   * @param target the creature the trigger is about: a token, or its uuid
   * @param triggerTokenUuid the uuid of the token that caused the trigger
   * @param triggeringRoll the roll that caused the trigger, if any
   * @param triggerType the reaction trigger's name
   * @param options passed to doReactions; `ownReactions: false` skips the target's own reactions
   */
  async askReactionsStep(target: TokenOrDocument | string, triggerTokenUuid: string | null | undefined, triggeringRoll: Roll | null | undefined, triggerType: string, options: any = {}): Promise<ReactionResult> {
    // A trigger asked only by name: when the target, or a creature that reacts about it, has a reaction naming it.
    // Nearly always nobody has: asked of the registry before the creatures around the target are looked for
    if (reactionTrigger(triggerType)?.named) {
      const about = tokenFor(target);
      const label = reactionLabelOf(triggerType);
      if (!about?.actor || !anyNamesReactionTrigger(label)) return {};
      if (!namesReactionTrigger([about.actor], label) && !namesReactionTrigger(reactorsFor(about).map(token => token.actor), label)) return {};
    }
    trace("reaction", triggerType);
    const id = REACTION_STEPS[triggerType];
    const askOf = (reactor: TokenOrDocument | string, reactorOptions: any) => doReactions(reactor, triggerTokenUuid, triggeringRoll, triggerType, reactorOptions) as Promise<ReactionResult>;
    // The trigger's creature's own reactions (unless `ownReactions: false`: a creature casting), then the others' about
    // it (lib/reactionReach.ts: Protective Field, Counterspell)
    const ask = async (): Promise<ReactionResult> => {
      const own: ReactionResult = options.ownReactions === false ? {} : await askOf(target, options);
      const about = tokenFor(target);
      if (about && !this.aborted) {
        const { reactionTicket: _ticket, failedSaveBonus: _bonus, ownReactions: _own, ...others } = options;
        for (const reactor of reactorsFor(about)) {
          if (this.aborted) break;
          try { await askOf(reactor, { ...others, about }); }
          catch (err) { console.warn(`midi-qol | ${triggerType} reactions of ${reactor.name} about ${about.name}`, err); }
        }
      }
      return own;
    };
    if (!id) return ask();
    // A step's context gives TokenDocuments: the target as given goes only to midi's own ask
    return (await this.runInlineStep(id, ask, { reaction: { target: tokenFor(target), triggerTokenUuid, triggeringRoll, triggerType, options } })) ?? {};
  }

  async #runOwn(id: string): Promise<string | undefined> {
    const own = async (): Promise<unknown> => {
      const step = getStep(id);
      if (step?.run) return step.run({ workflow: this, next: async () => undefined });
      const method = this.methodForStep(id);
      if (!method || stepForwarders.has(method)) throw new Error(`${this.workflowName}: no step ${id}`);
      return method.call(this);
    };
    // The flow's own implementation of the step (a trap's, saves first's...), which may run the step's own
    const variant = flowVariant(this.flowId, id);
    const result = variant ? await variant({ workflow: this, base: own }) : await own();
    return typeof result === "string" ? Workflow.#asStepId(result) : Workflow.stepIdOf(result as WorkflowState);
  }

  get postAttackRollState(): WorkflowState {
    return "midi-qol.WaitForDamageRoll"
  }

  /** A roll this player's workflow waits for them to make, shown to the GM (the player list) to roll for them. */
  #rollWait: PlayerWait<unknown> | undefined;
  /** While the roll is waited for: the hook that tells the GM the player's roll dialog's default button */
  #rollDialogHook: number | undefined;

  /** The GM's chip shows which of its choices the player's roll dialog defaults to (it changes with the roll's options) */
  #watchRollDialog() {
    this.#unwatchRollDialog();
    const update = (app: foundry.applications.api.ApplicationV2) => {
      const subject = (app as unknown as { config?: { subject?: { uuid?: string } } }).config?.subject;
      if (!this.#rollWait || subject?.uuid !== this.activity?.uuid) return;
      const button = app.element?.querySelector<HTMLButtonElement>("button.default[data-action], button[autofocus][data-action]");
      this.#rollWait.setDefault(button?.dataset.action);
    };
    this.#rollDialogHook = Hooks.on("renderRollConfigurationDialog", update);
    if (this.actor?.uuid) for (const app of rollDialogsFor(this.actor.uuid)) update(app);
  }

  #unwatchRollDialog() {
    if (this.#rollDialogHook !== undefined) Hooks.off("renderRollConfigurationDialog", this.#rollDialogHook);
    this.#rollDialogHook = undefined;
  }

  /**
   * The workflow waits for its player to roll (a card button, or the roll dialog auto-roll opened): let the GM roll for
   * them, with the choices the roll dialog offers. Not for a GM's own use.
   * @param kind the roll waited for: decides the choices the GM is given
   */
  waitOnPlayerRoll(kind: "attack" | "damage" | "utility") {
    this.endRollWait();
    this.#closeEarlierRollDialogs();
    if (!game.user || game.user.isGM || !this.actor) return;
    // midi isn't checking hits, so it can't know a damage roll is due
    if (kind === "damage" && this.activity.attack && configSettings.autoCheckHit === "none") return;
    // The actor's earlier uses still waiting were left unrolled
    Workflow.endRollWaits(workflow => workflow !== this && workflow.actor?.uuid === this.actor.uuid);
    const dismiss = { label: "midi-qol.PlayerWaits.Choice.dismiss", value: () => undefined };
    // The GM calls the use off: it is cancelled and its card removed
    const cancel = { label: "midi-qol.PlayerWaits.Choice.cancel", value: () => this.cancelWaitingUse() };
    const choice = (mode: string) => ({ label: `midi-qol.PlayerWaits.Choice.${mode}`, value: () => this.rollForPlayer(kind, mode) });
    const choices = kind === "attack" ? { normal: choice("normal"), advantage: choice("advantage"), disadvantage: choice("disadvantage"), dismiss, cancel }
      : kind === "damage" ? { normal: choice("normal"), critical: choice("critical"), dismiss, cancel }
      : { roll: { label: "midi-qol.PlayerWaits.Choice.roll", value: () => this.rollForPlayer(kind, "normal") }, dismiss, cancel };
    this.#rollWait = beginPlayerWait<unknown>({
      kind, userId: game.user.id!, actorUuid: this.actor.uuid ?? undefined, tokenUuid: this.tokenDocument?.uuid ?? undefined, keepDialogs: true,
      cardUuid: this.itemCardUuid,
      label: i18nFormat(`midi-qol.PlayerWaits.${kind}Label`, { item: this.item?.name ?? "" }),
      choices,
      onSettled: () => { this.#rollWait = undefined; this.#unwatchRollDialog(); Workflow.#rollWaiters.delete(this); }
    });
    if (this.#rollWait) {
      Workflow.#rollWaiters.add(this);
      this.#watchRollDialog();
    }
  }

  /**
   * The creature's earlier uses still waiting for a roll were left unrolled (this use replaces them): their roll dialogs
   * close, rather than staying open on the roller's screen for a use nothing waits on. Only the creature's own uses'
   * dialogs: a save another use asked it for belongs to that use.
   */
  #closeEarlierRollDialogs() {
    if (!this.actor?.uuid) return;
    for (const app of rollDialogsFor(this.actor.uuid)) {
      const owner = (app as unknown as { config?: { workflow?: { actor?: { uuid?: string } } } }).config?.workflow;
      if (owner && owner !== (this as unknown) && owner.actor?.uuid === this.actor.uuid) void app.close();
    }
  }

  /**
   * A roll dialog is opening for the player although the step expected the roll fast-forwarded (a thrown weapon's
   * attack mode, ammunition, a roll key, an activity forcing it, a choice of damage types): the GM sees the wait as
   * for any player roll. Called where each roll's dialog decision is final (rolls/attack, damage, formula). True when
   * it raised the wait: the roll then ends it once made (the step is not one that suspends for the roll, so the
   * use's next move doesn't).
   * @param kind the roll whose dialog is opening
   */
  ensureRollWait(kind: "attack" | "damage" | "utility"): boolean {
    if (this.#rollWait) return false;
    this.waitOnPlayerRoll(kind);
    return !!this.#rollWait;
  }

  /** This client's uses waiting on their player's roll. */
  static #rollWaiters = new Set<Workflow>();

  /** The roll is made, or no longer expected: the wait is no longer shown. The use itself is unchanged. */
  endRollWait() {
    this.#rollWait?.end();
    this.#rollWait = undefined;
    this.#unwatchRollDialog();
    Workflow.#rollWaiters.delete(this);
  }

  /**
   * Ends the roll waits of uses left unrolled: a deleted card, another use by the actor (not a turn change).
   * @param matches which waiting workflows' waits end; all of them when omitted
   */
  static endRollWaits(matches: (workflow: Workflow) => boolean = () => true) {
    for (const workflow of [...Workflow.#rollWaiters]) if (matches(workflow)) workflow.endRollWait();
  }

  /** Stopped from outside (undone) while running or waiting; routed to Abort once by the step engine (takeStop) */
  #stopped = false;
  #stopRouted = false;

  /** Undone while running or waiting: the undo deals with its card (deletes or marks it) */
  get undone(): boolean { return this.#stopped; }

  /**
   * On the client running it: the use was undone while still running or waiting (a roll not made, a save not rolled).
   * It stops: nothing more is rolled or applied for it, nobody is asked or waited for on its behalf, and the prompts it
   * opened close. Without this an undone use carried on (a pending save timed out and its damage was applied).
   * False when the use isn't in memory here or has already finished.
   * @param id the undone workflow's id: its card's uuid
   */
  static async stopUndone(id: string): Promise<boolean> {
    // Its presentations (here, where its cues were raised) end, finished or not
    await stopPresentations(id);
    const entry = Workflow.#workflows.get(id);
    const workflow = entry instanceof WeakRef ? entry.deref() : entry;
    if (!workflow || workflow.readOnly) return false;
    if (workflow.currentStep === "midi-qol.Completed" || workflow.currentStep === "midi-qol.Abort") return false;
    workflow.aborted = true;
    workflow.#stopped = true;
    // Saves asked for are settled with no roll (their request cards go, the use's wait ends); none is rolled at its deadline
    for (const key of workflow.pendingSaves.keys()) workflow.pendingSaves.answer(key, null);
    workflow.endRollWait();
    withdrawPlayerWaitsOwnedBy(workflow);
    if (workflow.actor?.uuid) for (const dialog of rollDialogsFor(workflow.actor.uuid)) await dialog.close();
    // Waiting (a roll, a save): it ends now; mid-step, the engine ends it when the step returns
    if (workflow.suspended) {
      workflow.#stopRouted = true;
      await workflow.performState("midi-qol.Abort");
    }
    return true;
  }

  /** The use is called off while it waits for a roll: cancelled as its card's cancel does, and its roll dialog closed */
  async cancelWaitingUse() {
    if (!this.aborted) await this.performState("midi-qol.Cancel");
    if (this.actor?.uuid) for (const dialog of rollDialogsFor(this.actor.uuid)) await dialog.close();
  }

  /**
   * A roll button pressed on another user's card (a GM on a player's): if that user's use of the card waits for the
   * roll, their client makes it, as the GM's choice on the player's wait does. A roll made here would be a second use
   * or a loose roll, and the author's use would wait for ever. For GMs and owners of the card's actor; false when the
   * author is away or their use isn't waiting for that roll (the caller goes on as before).
   * @param card the usage card whose button was pressed
   * @param kind the roll the button makes
   * @param mode the roll dialog button to press: normal, advantage, disadvantage or critical
   */
  static async askAuthorToRoll(card: ChatMessage.Implementation | undefined | null, kind: "attack" | "damage" | "utility", mode: string): Promise<boolean> {
    const author = card?.author;
    if (!card?.uuid || !author?.active || author.isSelf) return false;
    const actor = card.speakerActor ?? (card.speaker?.actor ? game.actors?.get(card.speaker.actor) : undefined);
    if (!game.user?.isGM && !actor?.isOwner) return false;
    try {
      return !!await queryUser(author, "rollWaitingUse", { cardUuid: card.uuid, kind, mode });
    } catch { return false; }
  }

  /**
   * On the author's client: this client's use of the card, if it waits for that roll, makes it
   * @param options `cardUuid`: the usage card; `kind`: the roll to make; `mode`: the roll dialog button to press
   */
  static rollWaitingUse({ cardUuid, kind, mode }: { cardUuid: string, kind: "attack" | "damage" | "utility", mode: string }): boolean {
    const workflow = Workflow.findWorkflow(cardUuid);
    if (!workflow || workflow.readOnly || workflow.aborted || !workflow.suspended) return false;
    const waitsFor = ({ "midi-qol.WaitForAttackRoll": "attack", "midi-qol.WaitForDamageRoll": "damage", "midi-qol.WaitForUtilityRoll": "utility" } as Record<string, string>)[workflow.currentStep ?? ""];
    if (waitsFor !== kind) return false;
    workflow.rollForPlayer(kind, mode).catch(err => console.error(`${MODULE_ID} | rolling a waiting use for another user`, err));
    return true;
  }

  /**
   * Roll for the player as their roll dialog would: press its button when it is open, else roll without it.
   * @param kind the roll to make
   * @param mode the dialog button's action: normal, advantage, disadvantage or critical
   */
  async rollForPlayer(kind: "attack" | "damage" | "utility", mode: string) {
    // This use's roll dialog (the newest for its activity: an earlier use's may still be open), else the actor's newest
    const dialogs = this.actor.uuid ? rollDialogsFor(this.actor.uuid) : [];
    const dialog = dialogs.filter(d => (d as unknown as { config?: { subject?: { uuid?: string } } }).config?.subject?.uuid === this.activity?.uuid).at(-1) ?? dialogs.at(-1);
    const button = dialog?.element?.querySelector<HTMLButtonElement>(`button[data-action="${mode}"]`)
      ?? dialog?.element?.querySelector<HTMLButtonElement>(`button[data-action="normal"]`);
    if (button) return button.click();
    const midiOptions: Record<string, unknown> = { ...this.rollOptions, workflowOptions: this.workflowOptions };
    if (kind === "attack") {
      // As the card's Advantage/Disadvantage buttons: the attack's advantage check reads the workflow's options
      this.workflowOptions.advantage = mode === "advantage";
      this.workflowOptions.disadvantage = mode === "disadvantage";
      Object.assign(midiOptions, { fastForwardAttack: true });
      await this.activity.rollAttack!({ workflow: this, midiOptions }, { configure: false }, {});
    } else if (kind === "damage") {
      Object.assign(midiOptions, { fastForwardDamage: true, isCritical: mode === "critical" || this.isCritical });
      await this.activity.rollDamage({ workflow: this, midiOptions }, { configure: false }, { create: false });
    } else {
      await this.activity.rollFormula!({ workflow: this, midiOptions }, { configure: false }, { create: false });
    }
  }

  // Never read by midi or any known module: kept for macros, worked out when asked. Remove in 14.8.0.
  /** Whether a deprecated field is still served (warning) or, on a line at or past 14.8.0, gone */
  static #deprecatedField(name: string, use?: string): boolean {
    return deprecation(`midi-qol | workflow.${name} is deprecated${use ? `: use ${use}` : ""}`, { since: "14.6.9", until: "14.8.0", once: true });
  }
  get healingAdjustedDamageTotal() { return Workflow.#deprecatedField("healingAdjustedDamageTotal", "MidiQOL.damageTotals.healingAdjustedRolls(workflow.damageRolls)") ? healingAdjustedRollTotal(this.damageRolls) : undefined; }
  get healingAdjustedBonusDamageTotal() { return Workflow.#deprecatedField("healingAdjustedBonusDamageTotal", "MidiQOL.damageTotals.healingAdjustedRolls(workflow.bonusDamageRolls)") ? healingAdjustedRollTotal(this.bonusDamageRolls ?? []) : undefined; }
  get healingAdjustedOtherDamageTotal() { return Workflow.#deprecatedField("healingAdjustedOtherDamageTotal", "MidiQOL.damageTotals.healingAdjustedRolls(workflow.otherDamageRolls)") ? healingAdjustedRollTotal(this.otherDamageRolls ?? []) : undefined; }
  get saveTargetsDisplayed() { return Workflow.#deprecatedField("saveTargetsDisplayed") ? !!this.saveDisplayData?.length : undefined; }
  get allOtherEffectTargets() { return Workflow.#deprecatedField("allOtherEffectTargets") ? new TokenDocumentSet(this.targets) : undefined; }

  /** The ammunition as it was when its last piece was spent and deleted (on the card); older cards' flag is still read */
  get spentAmmunitionData(): Item.CreateData | undefined {
    return this.#persisted.scalar<Item.CreateData | undefined>("ammunitionData", undefined) ?? storedMidiFlag(this.chatCard, "ammunitionData");
  }

  set spentAmmunitionData(data: Item.CreateData | undefined) {
    this.#persisted.setScalar("ammunitionData", data);
  }

  /** The pieces of ammunition the use's attacks have spent (on the card) */
  get ammunitionSpent(): number { return this.#persisted.scalar<number | undefined>("ammunitionSpent", undefined) ?? 0; }
  set ammunitionSpent(pieces: number) { this.#persisted.setScalar("ammunitionSpent", pieces); }

  /** What the other activity's use consumed, false when declined or skipped, undefined until settled (on the card) */
  get otherConsumed(): object | false | undefined {
    // The use's own record first: a write to the card may still be on its way
    if (this.#persisted.scalar<boolean>("otherDeclined", false)) return false;
    return this.#persisted.scalar<object | null>("otherConsumed", null) ?? cardOtherConsumption(this.chatCard).consumed;
  }

  /** The scaling the other activity was used at, when it was chosen */
  get otherScaling(): number | undefined {
    return this.#persisted.scalar<number | null>("otherScaling", null) ?? cardOtherConsumption(this.chatCard).scaling;
  }

  #setOtherConsumption(consumed: object | false, scaling?: number | false) {
    if (consumed === false) return this.#persisted.setScalar("otherDeclined", true);
    this.#persisted.setScalar("otherConsumed", consumed);
    if (typeof scaling === "number") this.#persisted.setScalar("otherScaling", scaling);
  }

  /** The other activity is not used: its damage is dropped */
  #declineOther(): false {
    this.dropOtherActivityDamage();
    this.#setOtherConsumption(false);
    return false;
  }

  /** dnd5e's usage config for the other activity's cost: its consumption targets, never a spell slot or the action */
  #otherUsageConfig(scaling = 0): ActivityUseConfiguration {
    const config = usageConfigFor<ActivityUseConfiguration>(this.otherActivity!, { consume: { resources: true, spellSlot: false, action: false } });
    if (scaling) config.scaling = scaling;
    return config;
  }

  /** Whether dnd5e can spend the other activity's cost now */
  async #otherAffordable(): Promise<boolean> {
    return !(await consumptionErrors(this.otherActivity!, this.#otherUsageConfig())).length;
  }

  /** Spends the other activity's cost through dnd5e and rolls its damage if that waited; refused: it is not used */
  async #consumeOther(config: ActivityUseConfiguration): Promise<boolean> {
    const messageConfig: any = { data: {} };
    // false: the choice was refused, or a hook cancelled the consumption
    if (await this.otherActivity!.consume(config, messageConfig) === false) return this.#declineOther();
    this.#setOtherConsumption(getConsumptionData(messageConfig) ?? {}, config.scaling);
    await this.rollDeferredOtherDamage();
    return true;
  }

  /**
   * The other activity's cost as a bonus of the use's damage roll (services/rollBonuses/otherActivityCost.ts): offered
   * while it is undecided, asked (not spent automatically), affordable, and the other activity applies to a target hit
   */
  async otherCostBonus(): Promise<BonusCandidate | undefined> {
    const other = this.otherActivity;
    if (!isMidiActivityType(other) || !hasConsumption(other) || this.otherConsumed !== undefined || shouldAutoConsume(other, this)) return undefined;
    if (this.activity.attack && !this.hitTargets.count && !this.hitTargetsEC.count) return undefined;
    await this.buildOtherDamageMatches();
    if (!this.otherDamageMatches?.count || !await this.#otherAffordable()) return undefined;
    // dnd5e's scaling value (the increase + 1), up to the activity's limit
    const limit = scalingMax(other);
    const name = other.name && other.name !== this.item?.name ? `${this.item?.name ?? ""}: ${other.name}` : this.item?.name ?? other.name;
    return {
      id: "cost", label: name, ...(this.item?.img ? { img: this.item.img } : {}), phases: ["postResult"], optional: true, effect: { kind: "custom" }, spendsOwnCost: true,
      ...(limit > 1 ? { scaling: { min: 1, max: limit, label: i18n("DND5E.ScalingValue") } } : {}),
      onChosen: ctx => this.#consumeOther(this.#otherUsageConfig(Math.max(0, (ctx.selection?.scaling ?? 1) - 1)))
    };
  }

  /** The other activity's cost offered with a roll's bonuses and not taken: it is not used */
  #settleOtherCost(offered: readonly OfferedBonus[]): void {
    if (offered.some(c => c.contributor === OTHER_COST_CONTRIBUTOR) && this.otherConsumed === undefined) this.#declineOther();
  }

  /**
   * The other activity's cost, once the use hits: spent automatically where that is configured; else asked as a row of
   * the bonus prompt (with the damage roll's bonuses when it was offered there, else now by itself). False: not used.
   */
  async checkOtherActivityConsumption(): Promise<boolean> {
    if (!isMidiActivityType(this.otherActivity) || !hasConsumption(this.otherActivity)) {
      return true;
    }

    const existing = this.otherConsumed;
    if (existing !== undefined) return existing !== false;

    if (shouldAutoConsume(this.otherActivity, this)) {
      if (!await this.#otherAffordable()) {
        ui.notifications?.warn(i18nFormat("midi-qol.otherActivityConsumptionFailed", {
          actorName: this.actor?.name ?? "Unknown",
          itemName: this.item?.name ?? "Unknown",
          activityName: this.activity?.name ?? "Unknown"
        }));
        return this.#declineOther();
      }
      return this.#consumeOther(this.#otherUsageConfig());
    }
    const query = this.rollBonusQuery("damage");
    const roll = this.damageRolls?.[0] ?? await new Roll("0").evaluate();
    const candidates = await collectBonusCandidates(query, "postResult", roll, undefined, [OTHER_COST_CONTRIBUTOR]);
    if (!candidates.length) return this.#declineOther();
    await this.flushCardWrites(); // a person decides next
    await offerRollBonuses(roll, { query, phase: "postResult", candidates, rollType: "damageRoll", showRoll: false,
      title: `${this.actor.name} - ${this.otherDamageFlavor}` });
    this.#settleOtherCost(candidates);
    return this.otherConsumed !== false;
  }

  /** The targets each added activity's damage applies to, by its own use condition. */
  async buildOtherDamageMatches(): Promise<void> {
    const targets = this.activity.attack ? this.hitTargets.union(this.hitTargetsEC) : this.targets;
    // Every target, with a canvas token or not: a condition is evaluated against its Token, or its TokenDocument when it has none
    const matching = async (condition: string | undefined) => {
      const matches = new TokenDocumentSet();
      for (const document of targets.documents) {
        const target = targets.placeableOf(document) ?? document;
        if (await evalActivationCondition(this, condition, target, { async: true, errorReturn: false })) matches.add(target);
      }
      return matches;
    };
    // Already built (may be empty if the condition matched no targets). The own other activity's are worked out with
    // or without one (none: every target)
    if (this.otherDamageMatches === undefined) this.otherDamageMatches = await matching(this.otherUseCondition);
    if (this.ammunitionDamageMatches === undefined && this.#ammunitionAdded.activity) this.ammunitionDamageMatches = await matching(this.#ammunitionAdded.activity.useCondition);
    // Those added as the use runs: kept on the card with them (the damage tray, a rebuilt use)
    let stored = this.#storedAdded();
    for (const added of this.addedActivities) {
      if (added.source !== "bonus" || added.damageMatches !== undefined) continue;
      added.damageMatches = await matching(added.activity?.useCondition);
      stored = stored.map(s => s.id === added.id ? { ...s, matches: added.damageMatches!.uuids } : s);
      this.#persisted.setScalar("addedActivities", stored);
    }
  }

  /**
   * The other damage roll deferred for the own other activity's cost
   * @param withoutOwn the own other activity is not used (declined, or it applies to no target): only the others' damage
   */
  async rollDeferredOtherDamage(withoutOwn = false): Promise<void> {
    const config = this.otherDamageConfig;
    if (!config || !this.addedActivities.length) return;

    const dialog = this.otherDamageDialog ?? {};

    try {
      const otherResult = await rollOtherDamage(this.activity, config, dialog, withoutOwn ? this.addedActivities.filter(added => added.source !== "own") : undefined);

      if (otherResult) {
        await this.displayDamageRolls();
      }
    } catch (err) {
      TroubleShooter.recordError(err, "midi-qol | rollDeferredOtherDamage error");
      error("rollDeferredOtherDamage error", err);
    }

    this.otherDamageConfig = undefined;
    this.otherDamageDialog = undefined;
  }

  /**
   * The activity and item, as dnd5e's concentration effect records them, for midi's caster-side template, summon and
   * transform effects (which, like it, keep the item as their origin).
   */
  casterEffectSource() {
    return {
      activity: { type: this.activity.type, id: String(this.activity.id), uuid: this.activity.uuid },
      item: { type: this.item.type, id: this.item.id ?? "", uuid: this.item.uuid ?? "" }
    };
  }

  /**
   * A Convenient Effects effect's source, recorded as dnd5e and DAE record an applied effect's.
   * @param effectData the effect's data, changed in place
   * @param concentrationUuid the use's concentration effect, the origin when there is one
   */
  recordEffectOrigin(effectData: ActiveEffect.CreateData, concentrationUuid: string | undefined) {
    effectData.origin = concentrationUuid ?? this.activity.uuid;
    foundry.utils.setProperty(effectData, "system.origin", { activity: this.activity.uuid, effect: concentrationUuid ?? null, message: this.itemCardUuid ?? null });
  }

  /**
   * An activity's statuses (midiProperties.statuses) for `token`, applied as the condition itself and tied to
   * concentration as its effects are: those marked onSave, or the others.
   * @param activity the activity whose statuses are applied
   * @param token the target that gets them
   * @param onSave true applies the statuses marked onSave, false the others
   */
  async applyActivityStatuses(activity: Activity | undefined, token: TokenOrDocument, onSave: boolean) {
    const entries = (activity?.midiProperties?.statuses ?? []).filter(entry => entry.id && !!entry.onSave === onSave);
    if (!activity || !entries.length || !token.actor) return;
    const concentrationUuid = this.actor.effects.get(this.concentrationId ?? "")?.uuid;
    const prepare = (effectData: ActiveEffect.CreateData) => {
      effectData.origin = concentrationUuid ?? activity.uuid;
      foundry.utils.setProperty(effectData, "system.origin", { activity: activity.uuid, effect: concentrationUuid ?? null, message: this.itemCardUuid ?? null });
      if (concentrationUuid) foundry.utils.setProperty(effectData, "flags.dnd5e.dependentOn", concentrationUuid);
    };
    for (const entry of entries) {
      if (await refusesCondition(token.actor, entry.id, this.actor)) continue;
      await applyStatusCondition(token.actor, entry.id, { specialDuration: entry.specialDuration, prepare });
    }
  }

  /** effectsSelectTargets has run: its target sets are set for the steps after it */
  effectTargetsSelected(): asserts this is this & { effectTargets: TokenDocumentSet; otherEffectTargets: TokenDocumentSet;
    effectTargetsOnSave: TokenDocumentSet; otherEffectTargetsOnSave: TokenDocumentSet } {
    if (!this.effectTargets || !this.otherEffectTargets || !this.effectTargetsOnSave || !this.otherEffectTargetsOnSave)
      throw new Error("midi-qol | effects stage: targets not selected");
  }

  /** Activation conditions per target: the activity's and each added activity's own */
  async effectsMatchTargets(): Promise<void> {
    let targetsToUse = this.targets.documents;
    // No target type and no targets when rolled: the user's targets selected since
    if (this.activity.target?.affects?.type === "" && targetsToUse.length == 0)
      targetsToUse = new TokenDocumentSet(game.user?.targets).documents;
    const matched = async (condition: string | undefined) => {
      const matches = new TokenDocumentSet();
      const fails = new TokenDocumentSet();
      for (const token of targetsToUse) {
        const holds = !condition || await evalActivationCondition(this, condition, token, { async: true, errorReturn: true });
        (holds ? matches : fails).add(token);
      }
      return { matches, fails };
    };
    ({ matches: this.activationMatches, fails: this.activationFails } = await matched(this.effectActivationCondition));
    // Each added activity's effects apply by its own effect condition (the own other activity's worked out with or without one)
    for (const added of this.#effectAdded())
      ({ matches: added.activationMatches, fails: added.activationFails } = await matched(added.activity?.effectCondition));
  }

  /** The added activities whose effect targets are worked out: the own other activity's always (its names are read without one) */
  #effectAdded(): AddedActivity[] {
    return [this.#ownAdded, ...this.addedActivities.filter(added => added !== this.#ownAdded)];
  }

  /**
   * Whether the use's save gates an added activity's effects: the own other activity's when it has a save; another's when
   * the save rolled is its own (one save is rolled per use)
   */
  #addedSaveGates(added: AddedActivity): boolean {
    if (added.failedSaves) return true;
    return added.source === "own" ? added.hasSave : !!added.activity && this.otherSaveActivity === added.activity;
  }

  /** Which targets get the activity's and each added activity's effects (applied and on save) */
  async effectsSelectTargets(): Promise<void> {
    const forced = this.forceApplyEffects;
    // By document, so targets with no canvas token (another scene or level) get their effects too
    const within = (set: TokenDocumentSet, keep: TokenDocumentSet) => new TokenDocumentSet(set.documents.filter(document => keep.has(document)));
    const allHits = this.hitTargets.union(this.hitTargetsEC);
    // "On save" means whatever the save, not whatever the attack: an attack's on-save effects and statuses are for the
    // creatures it hit (all targets for an activity without an attack, or when effects are forced on)
    const hits = this.activity.attack ? allHits : this.targets;
    const saves = (activity: Activity | undefined | null) => !!(activity?.save || activity?.check);
    // Who an activity's effects reach: with a save those who failed it (of those hit, for an attack). An effect
    // condition is as well as the save, never instead of it
    const reached = (hasSave: boolean) => !hasSave ? hits : this.activity.attack ? within(allHits, this.failedSaves) : this.failedSaves;
    this.effectTargetsOnSave = forced ? this.activationMatches! : within(hits, this.activationMatches!);
    // Forced (the card's apply effects button): effectTargets is left empty
    this.effectTargets = forced ? new TokenDocumentSet()
      : within(reached(saves(this.activity.attack ? this.saveActivity : this.activity)), this.activationMatches!);
    // An added activity's effects: as the activity's, by its own effect condition and save; a target its use condition
    // excludes gets nothing from it (forced: the card's button applies them whatever the conditions say)
    await this.buildOtherDamageMatches();
    for (const added of this.#effectAdded()) {
      const usable = (set: TokenDocumentSet) => forced || !added.activity?.useCondition || !added.damageMatches ? set : within(set, added.damageMatches);
      // Its own save rolled apart: those who failed that one
      const own = added.failedSaves ? within(hits, added.failedSaves) : undefined;
      added.effectTargets = usable(within(forced ? this.targets : own ?? reached(this.#addedSaveGates(added)), added.activationMatches!));
      added.effectTargetsOnSave = usable(forced ? added.activationMatches! : within(hits, added.activationMatches!));
    }

    // The other activity's consumption, if not checked yet (it has effects but no save or damage)
    if (this.otherActivity && (this.otherEffectTargets?.documents.length ?? 0) > 0) {
      const consumed = this.otherConsumed;
      const declined = consumed === false
        || (consumed === undefined && isMidiActivityType(this.otherActivity) && hasConsumption(this.otherActivity) && !await this.checkOtherActivityConsumption());
      if (declined) this.otherEffectTargets = new TokenDocumentSet();
    }
  }

  /** False when effects are not applied: item effects off, or a preActiveEffects macro halted them */
  async effectsMayApply(): Promise<boolean> {
    if (configSettings.autoItemEffects === "off" && !this.forceApplyEffects) return false;

    // TODO look at macros being per activity rather than per item
    if (!this.activity.item) return true;
    return runUsePass(this, "preActiveEffects", async point => {
      if (!runsMacros(this, "preActiveEffects")) return;
      let results: any[] = await this.runOnUseMacros(this.activity.item, this.useLines.getMacros("preActiveEffects"), "OnUse", "preActiveEffects");
      // A macro returning {haltEffectsApplication: true} stops the effects
      if (results.some(r => r?.haltEffectsApplication)) return point.cancel();
      results = await this.runOnUseMacros(this.ammunition, this.ammunitionLines.getMacros("preActiveEffects"), "OnUse", "preActiveEffects");
      if (results.some(r => r?.haltEffectsApplication)) point.cancel();
    });
  }

  /**
   * The effects to apply: resolved from the activities' profiles, chosen, split between self and targets
   */
  async effectsResolve() {
    this.effectTargetsSelected();
    // A midi automation (flags.cat.automation) brings its own effects: a same-named Convenient Effect would double them.
    // forceCEOff: an item built for a rule's roll (an effect's tick) is named for the rule, never for a Convenient Effect
    const itemFlags = this.activity.item?.flags ?? {};
    let useCE: string = foundry.utils.getProperty(itemFlags, "cat.automation") || foundry.utils.getProperty(itemFlags, `${MODULE_ID}.forceCEOff`) ? "none" : configSettings.autoCEEffects;
    if (this.activity.midiProperties?.autoCEEffects && this.activity.midiProperties.autoCEEffects !== "default") {
      useCE = this.activity.midiProperties.autoCEEffects;
    }
    let ceEffect = getCEEffectByName(this.activity.name);
    if (!ceEffect) ceEffect = getCEEffectByName(this.activity.item.name);
    // An effect the use's region applies on entry reaches the creatures in the area through the region, not from the use as well
    const regionEffectIds = new Set<string>(this.templateUuids.some(uuid => uuid.includes(".Region."))
      ? enteredEffects(this.activity).map(effect => effect.id).filter((id): id is string => !!id) : []);
    const chosenEffect = chosenEffectId(this);
    // An activity's effects from their profiles, split by onSave (applicableEffects drops onSave). A profile may name a
    // standalone effect by uuid (a compendium effect), which only resolves asynchronously.
    const resolveEffects =async (activity: Activity | undefined | null) => {
      const resolved = { applied: [] as ActiveEffect.Implementation[], onSave: [] as ActiveEffect.Implementation[] };
      if (!activity) return resolved;
      // A Select Form transform's effects are its forms; dnd5e applies the chosen one.
      // @ts-expect-error no dnd5e-types
      if (isActivityType(activity, "transform") && activity.transform?.mode === "form") return resolved;
      const level = activity.relevantLevel;
      for (const profile of (activity.effects ?? []) as ActivityEffectData[]) {
        if (((profile.level?.min ?? -Infinity) > level) || (level > (profile.level?.max ?? Infinity))) continue;
        const effect = await profile.getEffect();
        // @ts-expect-error no dnd5e-types
        // An item's own transfer effect isn't applied; a standalone (compendium) effect reads as transfer, and is
        if (!effect || (effect.transfer && effect.parent instanceof Item) || effect.type === "enchantment") continue;
        if (activity === this.activity && effect.id && regionEffectIds.has(effect.id)) continue;
        // A choice of the activity's effects: only the chosen one
        if (activity === this.activity && chosenEffect !== undefined && effect.id !== chosenEffect) continue;
        (profile.onSave === true ? resolved.onSave : resolved.applied).push(effect);
      }
      return resolved;
    };
    const isSelfEffect = (ef: ActiveEffect.Implementation) => !!(ef.flags?.dae?.selfTarget || ef.flags?.dae?.selfTargetAlways);
    // One source's effects: chosen when it asks, then split between the creature using it and the targets.
    // hasEffects counts those for self too. The resolved effects, not the item's: a profile can name an effect not on the item
    const lane = async (activity: Activity | undefined | null, targets: TokenDocumentSet, isOtherActivity: boolean, added?: AddedActivity) => {
      let { applied, onSave } = await resolveEffects(activity);
      if (activity?.midiProperties?.chooseEffects && applied.length > 0 && targets.count > 0 && (isOtherActivity || chosenEffect === undefined)) {
        applied = await this.chooseEffects(applied, { activity, activityUuid: activity.uuid, isOtherActivity });
      }
      const self = [...applied, ...onSave].filter(isSelfEffect);
      return {
        activity: activity ?? undefined, added, hasEffects: applied.length > 0, self, selfAlways: self.filter(ef => ef.flags?.dae?.selfTargetAlways),
        applied: applied.filter(ef => !isSelfEffect(ef)), onSave: onSave.filter(ef => !isSelfEffect(ef))
      };
    };
    const main = await lane(this.activity, this.effectTargets, false);
    // Each added activity's effects (an item's own other activity and its ammunition both can have them)
    const addedLanes: { added: AddedActivity, lane: Awaited<ReturnType<typeof lane>> }[] = [];
    for (const added of this.addedActivities) addedLanes.push({ added, lane: await lane(added.activity, added.effectTargets ?? new TokenDocumentSet(), true, added) });
    const ceSelfEffect = ceEffect && isSelfEffect(ceEffect);
    return { useCE, ceEffect, ceTargetEffect: ceEffect && !ceSelfEffect, ceSelfEffect, main, addedLanes };
  }


  /** The use's cast data with the save DC it applied with, when its activity has one */
  appliedCastData(): Workflow["castData"] {
    const dc: unknown = (this.saveActivity ?? this.activity)?.save?.dc?.value;
    return typeof dc === "number" && Number.isFinite(dc) ? { ...(this.castData ?? {}), saveDC: dc } : this.castData;
  }

  /** What DAE is given with each application: metadata, the concentration origin and the roll context */
  effectsApplicationData() {
    const metaData = {
      "flags": {
        "dae": { transfer: false },
        "midi-qol": {
          // With the applying save's DC: a repeated save uses the DC as it was applied
          castData: this.appliedCastData(),
          // The use's choices go with the effects it applies: read on later turns, after the card is gone
          ...(Object.keys(this.choices).length ? { choices: this.choices } : {})
        }
      }
    };
    const areaParent = this.workflowOptions?.areaDependsOn;
    let origin = this.actor.effects.get(this.concentrationId ?? "")?.uuid
      ?? getConcentrationEffect(this.actor, this.item)?.uuid
      // An area's use: what the area depends on, while that effect lasts
      ?? (areaParent && fromUuidSync(areaParent, { strict: false }) instanceof ActiveEffect ? areaParent : undefined);
    // DAE records the source in system.origin as dnd5e does: the activity, this concentration and the card.
    const doEffectsData = {
      damageTotal: 0,
      damage: 0,
      critical: this.isCritical,
      fumble: this.isFumble,
      itemCardUuid: this.itemCardUuid,
      metaData,
      selfEffects: "none",
      spellLevel: this.spellLevel,
      concentrationUuid: origin,
      toggleEffect: this.activity.midiProperties?.toggleEffect,
      tokenUuid: this.tokenUuid,
      actorUuid: this.actor.uuid,
      whisper: false,
      workflowOptions: this.workflowOptions,
      context: {
        damageComponents: {},
        damageTotal: 0,
        damageApplied: 0,
        otherDamage: this.otherDamageTotal ?? 0,
        bonusDamage: this.bonusDamageTotal ?? 0,
        itemData: this.item?.getRollData?.()?.item,
        activity: this.activity?.getRollData?.()?.activity,
        flags: {
          dnd5e: {
            // @ts-expect-error no dnd5e-types
            scaling: this.chatCard?.system.scaling,
            // @ts-expect-error no dnd5e-types
            spellLevel: this.chatCard?.system.level
          }
        },
        utilityRollTotal: this.utilityRoll?.total,
      }
    }
    return { metaData, origin, doEffectsData };
  }

  /**
   * What DAE is given for one source's effects: an activity added at its own level (a smite cast with a 3rd level slot
   * on a weapon's use) applies them at that level, under its own concentration
   */
  #laneEffectsData<T extends ReturnType<Workflow["effectsApplicationData"]>["doEffectsData"]>(data: T, added: AddedActivity | undefined): T {
    if (!added || added.source !== "bonus" || !added.activity) return data;
    const level = added.level ?? added.activity.relevantLevel;
    const castData = { ...(data.metaData.flags["midi-qol"].castData ?? {}), castLevel: level, baseLevel: level - added.scaling, itemUuid: added.activity.item?.uuid };
    return {
      ...data, spellLevel: level,
      concentrationUuid: getConcentrationEffect(this.actor, added.activity.item)?.uuid,
      metaData: { flags: { ...data.metaData.flags, "midi-qol": { ...data.metaData.flags["midi-qol"], castData } } },
      context: { ...data.context, flags: { dnd5e: { scaling: added.scaling, spellLevel: level } } }
    };
  }

  /**
   * Each target's effects and statuses: the activity's, each added activity's, and CE
   * @param fx effectsResolve's result: the effects to apply, by source
   * @param data effectsApplicationData's result; its `doEffectsData` gets each target's damage
   */
  async applyTargetEffects(fx: Awaited<ReturnType<Workflow["effectsResolve"]>>, data: ReturnType<Workflow["effectsApplicationData"]>) {
    this.effectTargetsSelected();
    const { useCE, ceEffect, ceTargetEffect, main, addedLanes } = fx;
    const { doEffectsData } = data;
    const forced = this.forceApplyEffects;
    const saves = (activity: Activity | undefined | null) => !!(activity?.save || activity?.check);
    type Lane = typeof main;
    // One source on one target: its effects, then its on-save effects, then its statuses and on-save statuses
    const applyLane = async (lane: Lane, token: TokenDocument.Implementation, on: { effects: boolean, statuses: boolean, onSave: boolean }, afterEffects?: () => Promise<void>) => {
      if (!lane.activity) return;
      const apply = async (all: ActiveEffect.Implementation[]) => {
        // An effect giving a condition the target's rules refuse (gainingCondition) isn't applied to it
        const effects: ActiveEffect.Implementation[] = [];
        for (const effect of all) {
          let refused = false;
          if (token.actor) for (const status of effect.statuses) if (!refused) refused = await refusesCondition(token.actor, status, this.actor);
          if (!refused) effects.push(effect);
        }
        if (effects.length) await globalThis.DAE.doActivityEffects(lane.activity, true, [token], effects.map(ef => ef.uuid), this.#laneEffectsData(doEffectsData, lane.added));
      };
      if (on.effects) await apply(lane.applied);
      await afterEffects?.();
      if (on.onSave) await apply(lane.onSave);
      if (on.statuses) await this.applyActivityStatuses(lane.activity, token, false);
      if (on.onSave) await this.applyActivityStatuses(lane.activity, token, true);
    };
    for (const token of this.targets.documents) {
      const tokenDamages = this.damageList?.find(di => di.targetUuid === token.uuid);
      if (tokenDamages) {
        doEffectsData.damageTotal = tokenDamages.totalDamage;
        doEffectsData.context.damageTotal = tokenDamages.totalDamage;
        doEffectsData.damage = tokenDamages.hpDamage;
        doEffectsData.context.damageApplied = tokenDamages.hpDamage;
        // All of the target's damage, as macros left it: other damage may be in an entry of its own
        doEffectsData.context.damageComponents = ((token.uuid ? this.targetDamage?.[token.uuid] : undefined) ?? [tokenDamages]).flatMap(entry => entry.calculatedDamages)
          .reduce((components: Record<string, number>, damage) => {
            components[damage.type] = damage.value + (components[damage.type] ?? 0);
            return components;
          }, {});
      }
      const failed = this.failedSaves.has(token);
      const reached = forced || this.effectTargets.has(token);
      await applyLane(main, token, {
        // Convenient Effects' effect may stand in for the activity's
        effects: reached && (!ceTargetEffect || ["none", "both", "itempri"].includes(useCE)) && (forced || !saves(this.activity) || failed),
        statuses: reached, onSave: this.effectTargetsOnSave.has(token)
      }, async () => {
        if (reached && ceTargetEffect && ceEffect && this.activity.item && token.actor
          && (["both", "cepri", "ceOnly"].includes(useCE) || (useCE === "itempri" && !main.hasEffects))) {
          await this.#applyCEEffect(ceEffect, token.actor, data);
        }
      });
      for (const { added, lane } of addedLanes) {
        const addedReached = forced || (!!added.effectTargets?.has(token) && (!this.#addedSaveGates(added) || (added.failedSaves ? added.failedSaves.has(token) : failed)));
        await applyLane(lane, token, { effects: addedReached, statuses: addedReached, onSave: !!added.effectTargetsOnSave?.has(token) });
      }
    }
  }

  /**
   * Self effects: all of them when targets were affected, only "apply to self always" ones when not
   * @param fx effectsResolve's result: the effects to apply, by source
   * @param data effectsApplicationData's result; its `doEffectsData` is given to DAE
   */
  async applySelfEffects(fx: Awaited<ReturnType<Workflow["effectsResolve"]>>, data: ReturnType<Workflow["effectsApplicationData"]>): Promise<ActiveEffect.Implementation[]> {
    this.effectTargetsSelected();
    const { main, addedLanes } = fx;
    const selfToken = tokenOf(tokenFor(this.actor, { create: true }));
    const applySelf = async (lane: typeof main, targetsAffected: boolean) => {
      const effects = targetsAffected ? lane.self : lane.selfAlways;
      if (lane.activity && effects.length > 0 && selfToken) {
        await globalThis.DAE.doActivityEffects(lane.activity, true, [selfToken], effects.map(ef => ef.uuid), this.#laneEffectsData(data.doEffectsData, lane.added));
      }
      return effects;
    };
    // Forced (the card's apply effects button): effectTargets is left empty, the self effects still go on
    const selfEffects = await applySelf(main, this.forceApplyEffects || this.effectTargets.documents.length > 0);
    for (const { added, lane } of addedLanes) await applySelf(lane, this.forceApplyEffects || (added.effectTargets?.documents.length ?? 0) > 0);
    return selfEffects;
  }


  /**
   * The Convenient Effects self effect
   * @param fx effectsResolve's result: the CE effect and how it is used
   * @param data effectsApplicationData's result: the metadata and origin the effect is added with
   * @param selfEffects the activity's self effects already applied (applySelfEffects)
   */
  async applyCESelfEffect(fx: Awaited<ReturnType<Workflow["effectsResolve"]>>, data: ReturnType<Workflow["effectsApplicationData"]>, selfEffects: ActiveEffect.Implementation[]) {
    this.effectTargetsSelected();
    const { useCE, ceEffect, ceSelfEffect } = fx;
    if (!ceEffect || !ceSelfEffect) return;
    if (!this.forceApplyEffects && !this.effectTargets.documents.length && !ceEffect.flags?.dae?.selfTargetAlways) return;
    if (["both", "cepri"].includes(useCE) || (useCE === "itempri" && !selfEffects.length)) await this.#applyCEEffect(ceEffect, this.actor, data);
  }

  /**
   * A Convenient Effects effect on an actor, under its own name (it was found by the activity's name or the item's):
   * toggled when the activity toggles and the actor has it, else added in place of one that does not stack.
   */
  async #applyCEEffect(ceEffect: ActiveEffect.Implementation, actor: Actor.Implementation, data: ReturnType<Workflow["effectsApplicationData"]>) {
    const { metaData, origin } = data;
    const effectName = ceEffect.name;
    const uuid = actor.uuid;
    if (!uuid) return;
    if (this.activity.midiProperties?.toggleEffect && actor.effects.find(ef => ef.name === effectName)) {
      await CEToggleEffect({ effectName, uuid, origin });
      return;
    }
    if (["none", "noneName"].includes(ceEffect.flags?.dae?.stackable ?? "none") && await CEHasEffectApplied({ effectName, uuid })) {
      await CERemoveEffect({ effectName, uuid, origin });
    }
    const effectData: ActiveEffect.CreateData = foundry.utils.mergeObject(ceEffect.toObject(), metaData);
    if (isInCombat(actor) && effectData.duration?.units === "seconds" && (effectData.duration?.value ?? 0) <= 60) {
      effectData.duration = { value: Math.ceil((effectData.duration.value ?? 0) / CONFIG.time.roundTime), units: "rounds" };
    }
    const concentrationUuid = this.actor.effects.get(this.concentrationId ?? "")?.uuid ?? undefined;
    this.recordEffectOrigin(effectData, concentrationUuid);
    if (concentrationUuid) foundry.utils.setProperty(effectData, "flags.dnd5e.dependentOn", concentrationUuid);
    // No name with the data: Convenient Effects would add its own effect by that name and drop what was prepared here
    await CEAddEffectWith({ effectData, uuid, origin, overlay: false });
  }

  /**
   * The card's buttons removed as the workflow is finished. Only the card's own workflow finishes it: a damage-only
   * workflow adding to another use's card leaves that card alone.
   */
  async completeCard() {
    if (this.ownsCard && this.chatCard) {
      await Workflow.removeItemCardButtons(this.itemCardUuid, { removeAllButtons: getRemoveAllButtons(this.activity), removeDnd5eSaveButtons: configSettings.autoCheckSaves !== "none", finished: true });
    }
  }

  /**
   * Use another activity after this use (Trigger Activity, an entry's `use: "activity:<id>"`): at the targets `to`
   * names (or creatures near the one this use reached), rolled as `rollAs`, if `condition` holds (with the first
   * target as target). A chain limit lets it trigger again, itself included, never at a creature the chain took.
   * @param spec which activity to use, at whom, rolled as whom, and under what condition
   * @returns the use it ran, when it ran one
   */
  async triggerActivity(spec: UseSpec): Promise<Workflow | undefined> {
    if (this.aborted || !spec.activity || spec.activity === "none") return;
    const triggeredActivity = typeof spec.activity === "string" ? await resolveTriggerActivity(this.activity, spec.activity) : spec.activity;
    if (!triggeredActivity) return;
    const chained = this.workflowOptions?.chain;
    // A chain (Chromatic Orb's leaps) may trigger itself again: its limit ends it. Otherwise the activities' own
    // triggers, followed from this one, must not come back to it
    if (!spec.chain && !chained) {
      const visited = new Set([this.activity.uuid]);
      let next: Activity | undefined = triggeredActivity;
      while (next) {
        if (visited.has(next.uuid)) {
          ui.notifications?.error((`midi-qol | loop detected in triggered activities for ${this.actor.name} ${this.item.name} ${this.activity.name} - execution aborted`));
          return;
        }
        visited.add(next.uuid);
        next = await next.getTriggeredActivity?.();
      }
    }
    let usage: { midiOptions: MidiOptions } = { midiOptions: {} };
    usage.midiOptions.event = this.rollOptions.event;
    // The triggering workflow's options, but not how that one invocation was made (the attack-per-target loop's
    // targetConfirmation "never" and rollAttackPerTarget)
    const {
      targetConfirmation: _triggeringTargetConfirmation,
      rollAttackPerTarget: _triggeringRollAttackPerTarget,
      attackSplit: _triggeringAttackSplit,
      ...inheritedWorkflowOptions
    } = this.workflowOptions ?? {};
    // Only what transmission would carry: other modules' per-use state stays with this workflow.
    usage.midiOptions.workflowOptions = inheritableWorkflowOptions(inheritedWorkflowOptions);
    // Target confirmation: the triggering use's, unless it is the per-target loop's own; none or "default": the activity's and the world's settings
    if (_triggeringTargetConfirmation && _triggeringTargetConfirmation !== "default" && !_triggeringRollAttackPerTarget)
      usage.midiOptions.workflowOptions.targetConfirmation = _triggeringTargetConfirmation;
    // Launched by this use, not cast (lib/entries/useEvents.ts isCasting)
    usage.midiOptions.workflowOptions.isTriggered = true;
    if (Object.keys(this.castChoices).length) usage.midiOptions.workflowOptions.castChoices = this.castChoices;
    // A rule's formulas read the rule's data; Trigger Activity's own the activity's roll data
    const limitData = spec.data?.() ?? (this.activity.getRollData?.() ?? {}) as Record<string, unknown>;
    // The chain so far: this use's targets taken, one more leap; the first use sets the limit
    let chain: ChainState | undefined;
    if (chained || spec.chain) {
      const limit = chained?.limit ?? Math.max(0, Math.floor(evaluateChainLimit(spec.chain, limitData)));
      chain = { taken: [...new Set([...(chained?.taken ?? []), ...this.targets.uuids])], leaps: (chained?.leaps ?? 0) + 1, limit };
      if (chain.leaps > chain.limit) return;
      usage.midiOptions.workflowOptions.chain = chain;
    }
    usage.midiOptions.rollOptions = { ...this.rollOptions };
    usage.midiOptions.isTriggered = true;
    usage.midiOptions.trigger = this.triggerFacts();
    let targetUuids: string[] = [];
    const toUuids = (targets: TokenDocumentSet): string[] => targets.uuids;

    switch (spec.rollAs) {
      case "firstTarget": usage.midiOptions.rollAs = getActor(this.targets.documents[0]); break;
      case "firstHitTarget": usage.midiOptions.rollAs = getActor(this.hitTargets.documents[0]); break;
      case "firstMissedTarget": usage.midiOptions.rollAs = getActor(this.targets.difference(this.hitTargets).documents[0]); break;
      case "firstSaveTarget": usage.midiOptions.rollAs = getActor(this.saves.documents[0]); break;
      case "firstFailedSaveTarget": usage.midiOptions.rollAs = getActor(this.failedSaves.documents[0]); break;
      case "self":
      default:
        // Another creature's activity (a target's rule using its own item) is used by its owner, from the item itself:
        // rolled as this use's actor it would be an id-less copy, and what it applies would have no origin
        usage.midiOptions.rollAs = triggeredActivity.actor ?? this.actor;
        break;
    }
    if (!usage.midiOptions.rollAs?.isOwner) usage.midiOptions.checkGMstatus = true;
    switch (spec.to) {
      case "self": targetUuids = [this.tokenUuid ?? ""]; break;
      case "hitTargets": targetUuids = toUuids(this.hitTargets); break;
      case "missedTargets": targetUuids = toUuids(this.targets.difference(this.hitTargets)); break;
      case "failedSaves": targetUuids = toUuids(this.failedSaves); break;
      case "saveTargets": targetUuids = toUuids(this.saves); break;
      case "targets": targetUuids = toUuids(this.targets); break;
      case "near": break;
      case "retarget":
      default:
        break;
    }
    if (spec.targetUuids) targetUuids = [...spec.targetUuids];
    usage.midiOptions.triggeredActivity = true;
    const near = spec.to === "near";
    // Near: around the creature the use reached (its first hit, else its first target; `of: "target"`: its first target, hit or not)
    const anchor = !near ? undefined : spec.anchor ? fromUuidSync(spec.anchor) as TokenDocument.Implementation | undefined
      : (this.attackRoll && spec.near?.of !== "target" ? this.hitTargets.documents[0] : this.targets.documents[0]);
    // A rider (damage only, a save) shares this use's critical; an activity with its own attack roll decides its own
    if (!triggeredActivity.hasAttack) foundry.utils.setProperty(usage, "midiOptions.isCritical", this.isCritical);
    foundry.utils.setProperty(usage, "midiOptions.workflowOptions.triggeringWorkflowId", this.id);
    foundry.utils.setProperty(usage, "midiOptions.workflowOptions.triggeringActivityUuid", this.activity.uuid);
    // The same spell's activity at the level it was cast at; the same activity with the damage type chosen (Chromatic Orb's leaps)
    if (triggeredActivity.item?.id === this.item?.id && String(this.item?.type) === "spell" && this.spellLevel) usage.midiOptions.spellLevel = this.spellLevel;
    if (triggeredActivity.uuid === this.activity.uuid) {
      const damageType = rolledDamageTypeChoice(this) ?? this.workflowOptions?.damageTypeChoice;
      if (damageType) foundry.utils.setProperty(usage, "midiOptions.workflowOptions.damageTypeChoice", damageType);
    }
    return await useBySpec(triggeredActivity, near ? { ...spec, near: { ...spec.near, max: spec.near?.max || "1" } } : spec, {
      usage, targetUuids, anchor, side: (spec.side ? fromUuidSync(spec.side) as TokenDocument.Implementation | undefined : undefined) ?? this.token?.document,
      // Never a creature the chain took, or one this use reached
      exclude: [...(chain?.taken ?? []), ...this.targets.uuids],
      data: target => spec.data?.(target) ?? createConditionData({ workflow: this, activity: this.activity, item: this.item, target }),
      limitData, abilityItem: this.item, label: triggeredActivity.name ?? this.activity.name });
  }

  /**
   * The use fails (a Counterspell): it goes no further, as an abort, but its card stays, marked with `reason`, and what
   * dnd5e consumed for it is handed back (a countered spell's slot isn't expended). Takes effect at the end of the step
   * it is called in.
   * @param reason why it failed, recorded as the use's failure
   */
  async fail(reason: string): Promise<void> {
    if (this.aborted) return;
    this.failure = { reason };
    await this.refundConsumption();
    this.aborted = true;
  }

  /**
   * Hand back what dnd5e consumed for this use: an abort deletes the card, where dnd5e keeps the consumption and its
   * Refund button. Idempotent: a workflow can reach more than one abort path.
   */
  async refundConsumption(): Promise<void> {
    if (this.#consumptionRefunded) return;
    const consumed = getConsumptionData(this.chatCard);
    if (!consumed || foundry.utils.isEmpty(consumed)) return;
    this.#consumptionRefunded = true;
    try {
      await this.activity?.refund(consumed);
    } catch (err) {
      const message = `${this.workflowName} could not refund consumption`;
      error(message, err);
      TroubleShooter.recordError(err, message);
    }
  }

  /**
   * Begin the concentration MidiActivityMixin deferred, once the use can no longer be cancelled.
   * Same order as Activity#use: begin, record it on the card, then end the one it replaces.
   */
  async beginDeferredConcentration(): Promise<void> {
    const deferred = this.deferredConcentration;
    if (!deferred) return;
    this.deferredConcentration = undefined;
    let effect: ActiveEffect.Implementation | undefined;
    try {
      // @ts-expect-error no dnd5e-types
      effect = await this.actor.beginConcentrating(this.activity, { "flags.dnd5e.scaling": deferred.scaling });
      if (!effect) return;
      // @ts-expect-error no dnd5e-types
      if (this.chatCard) await this.chatCard.update({ "system.concentration": effect.id });
      // Templates placed by this use could not be linked while the effect did not exist yet.
      for (const templateUuid of this.templateUuids) {
        const templateDocument = await fromUuid(templateUuid) as MeasuredTemplateDocument | undefined;
        if (templateDocument && effect.uuid) await templateDocument.setFlag("dnd5e", "dependentOn", effect.uuid);
      }
      if (deferred.end) {
        // @ts-expect-error no dnd5e-types
        await this.actor.endConcentration(deferred.end);
      }
    } catch (err) {
      const message = `${this.workflowName} could not begin deferred concentration`;
      error(message, err);
      TroubleShooter.recordError(err, message);
    } finally {
      // Templates held back for the concentration link get the non-concentration cleanup instead.
      if (!effect) {
        for (const templateUuid of this.templateUuids) {
          const templateDocument = await fromUuid(templateUuid) as MeasuredTemplateDocument | undefined;
          if (templateDocument) await this.setupTemplateCleanup(templateDocument);
        }
      }
    }
  }

  /** For an activity with effects, every target shown as affected on the card */
  async finishHitDisplay() {
    let chatMessage = this.chatCard;
    if (this.needsHitTargetsDisplayed && this.targets.documents.length > 0 && chatMessage && (this.activity.effects?.length || this.otherActivity?.effects?.length)) {
      this.hitDisplayData = {};
      // Always show all targets in the display, not just effectTargets (failed saves)
      for (const targetDocument of this.targets.documents) {
        const targetToken: TokenOrDocument = this.targets.placeableOf(targetDocument) ?? targetDocument;
        if (!targetToken.actor) continue;
        const targetTokenUuid = targetToken.actor?.uuid;
        if (!targetTokenUuid) continue;
        const img = await tokenPortrait(targetDocument);
        this.hitDisplayData[targetTokenUuid] = {
          targetClass: targetToken.actor.hasPlayerOwner ? "midi-qol-player-target" : "midi-qol-nonplayer-target",
          target: hookTarget(targetToken),
          hitClass: "success",
          acClass: "",
          img: img ?? "",
          gmName: getTokenName(targetToken),
          uuid: targetDocument.uuid ?? "",
          showAC: false,
          isHit: true
        };
      }
      await this.displayHits(chatMessage.whisper.length > 0, true);
      chatMessage = this.chatCard
    }
  }

  /** Card progress: effects applied (Apply and Remove), all of the activity's templates placed */
  async finishCardProgress() {
    {
      // Attack buttons are hidden by `midiButtonVisibility`, from `message.rolls`, per viewer
      const progress: Record<string, boolean> = {};
      if (configSettings.autoItemEffects === "applyRemove"
        && (this.activity.target?.affects.type !== "" || this.targets.count !== 0)) progress.effectsApplied = true;
      if (!foundry.utils.isEmpty(progress)) {
        await this.performThrottledUpdate(this.chatCard!,
          { "system.midi.progress": progress } as ChatMessage.UpdateData);
      }
    }
  }

  /**
   * Summoned creatures depend on the concentration, or on an effect lasting the activity's duration
   * @param selfTarget the caster's token: whether it is in combat decides how a made effect's duration is converted
   */
  async finishSummonedCreatures(selfTarget: ReturnType<typeof getOrCreateTokenForActor> | Token.Implementation | undefined) {
    if (!configSettings.autoRemoveSummonedCreature || !this.summonedCreatures?.length) return;
    // The effect's removal deletes the summoned creatures
    const origin = getConcentrationEffect(this.actor, this.item)
      ?? (await this.#casterDurationEffect(`${i18n("DND5E.ActionSumm")}: ${this.item.name}`, selfTarget)).effect;
    if (!origin) return;
    for (const sc of this.summonedCreatures) {
      //@ts-expect-error
      await sc.setFlag("dnd5e", "dependentOn", origin.uuid);
    }
  }

  /**
   * Transformed actors are recorded on the concentration, or on an effect lasting the activity's duration
   * @param selfTarget the caster's token: whether it is in combat decides how a made effect's duration is converted
   */
  async finishTransformations(selfTarget: ReturnType<typeof getOrCreateTokenForActor> | Token.Implementation | undefined) {
    if (!configSettings.autoUndoTransformations || !this.transformedActorUuids?.length) return;
    const origin = getConcentrationEffect(this.actor, this.item);
    if (origin) {
      await origin.setFlag("midi-qol", "transformedActorUuids", this.transformedActorUuids);
      // And on the transformed actors' concentration: the player controls that form, and concentration breaks there
      for (const polyActor of this.transformedActors ?? []) {
        await getConcentrationEffect(polyActor, this.item)?.setFlag("midi-qol", "transformedActorUuids", this.transformedActorUuids);
      }
      return;
    }
    // The effect's removal undoes the transformations
    const { effect, existing } = await this.#casterDurationEffect(`${i18n("DND5E.TRANSFORM.Action.Transform")}: ${this.item.name}`, selfTarget,
      { flags: { "midi-qol": { transformedActorUuids: this.transformedActorUuids } } });
    if (effect && existing) {
      const transformedUuids = effect.getFlag("midi-qol", "transformedActorUuids") ?? [];
      await effect.setFlag("midi-qol", "transformedActorUuids", [...transformedUuids, ...this.transformedActorUuids]);
    }
  }

  /** Dead targets untargeted, and the action marked used on the actor's turn */
  async finishTurnBookkeeping() {
    // Delayed to let the updates finish; only this workflow's targets, not ones targeted since for another use.
    if (autoRemoveTargets !== "none") {
      const finishedTargets = new TokenDocumentSet(this.targets);
      setTimeout(() => untargetDeadTokens(finishedTargets), 500);
    }
  }

  initSaveResults() {
    this.saves = new Set();
    this.criticalSaves = new Set();
    this.fumbleSaves = new Set();
    this.failedSaves = this.activity.hasAttack ? new TokenDocumentSet(this.hitTargets) : new TokenDocumentSet(this.targets);
    this.#persisted.clearSaves();
    this.saveDisplayData = [];
    this.saveResults = [];
  };

  public async checkAttackAdvantage() {
    // Reset tracker so it can be safely re-called (e.g. after preAttackRoll hooks modify flags)
    this.attackRollModifierTracker.reset();
    this.attackReasons = [];

    if (this.workflowOptions?.advantage) {
      this.attackRollModifierTracker.advantage.add("workflowOptions", i18n("midi-qol.WorkflowOptions"));
    }
    if (this.workflowOptions?.disadvantage) {
      this.attackRollModifierTracker.disadvantage.add("workflowOptions", i18n("midi-qol.WorkflowOptions"));
    }
    // A use called as a critical or fumble: set again after the reset
    this.#applyCalled();
    // Flanking: the optional rule's contributors give its advantage or bonus as the roll is made (src/rules/flanking)

    if (!this.actor) return;

    const actType = this.activity.actionType || "none";

    let attackAbility: string | undefined;
    if (["mwak", "rwak"].includes(actType)) {
      // @ts-expect-error no dnd5e-types
      attackAbility = this.item?.abilityMod ?? "";
      if (!attackAbility) attackAbility = this.activity.item?.system.properties?.has("fin") ? "dex" : "str";
    }

    // Flag-based checks (actor flags and target grants)
    await computeAttackAdvantage(
      this.actor,
      actType,
      { workflow: this, item: this.item },
      attackAbility,
      this.attackRollModifierTracker
    );

    // Long range, flanking, unseen/invisible/hidden, nearby foe and heavy weapon are midi's rollModifiers contributors (services/attackRollRules.ts)
    await collectRollModifiers({
      kind: "attack", actor: this.actor, token: tokenFor(this.token), target: this.targets.documents[0],
      activity: this.activity, item: this.item, workflow: this, ...(this.workflowOptions?.preview ? { preview: true } : {})
    }, this.attackRollModifierTracker);
  }

  /** The attack's die as it counts and the roll's own critical threshold (processAttackRoll) */
  #rollFace: { face: number, threshold: number } | undefined;

  /** Every target's part of the roll's critical and fumble, worked out afresh (a new roll, a re-check of the hits) */
  async #targetRollParts(): Promise<void> {
    this.#resetTargetParts();
    for (const target of this.targets.documents) await this.#targetRollPart(target);
  }

  /**
   * A target's part decided by the roll: a natural critical at its lower threshold (grants.criticalThreshold), and its
   * grants.fumble / noFumble
   */
  async #targetRollPart(target: TokenDocument.Implementation): Promise<void> {
    const actor = target.actor;
    if (!actor || !this.#rollFace) return;
    const part = this.#targetPart(target);
    const name = target.name ?? actor.name ?? "";
    const threshold = actor.flags[MODULE_ID]?.grants?.criticalThreshold;
    if (threshold) {
      const conditionData = createConditionData({ workflow: this, target, actor: this.actor });
      const value = Number(await evalCondition(threshold, conditionData, { errorReturn: NaN, async: true }));
      if (Number.isFinite(value) && value < this.#rollFace.threshold && this.#rollFace.face >= value)
        part.critical.setNatural("grants.criticalThreshold", `${i18n("DND5E.Roll")} >= ${value} (${name})`);
    }
    // The attacker's rules (a modifier criticalThreshold: Undaunted Warrior against monstrosities)
    const ruled = criticalThresholdFor(this, target.uuid);
    if (ruled && ruled.value < this.#rollFace.threshold && this.#rollFace.face >= ruled.value)
      part.critical.setNatural(ruled.source, `${i18n("DND5E.Roll")} >= ${ruled.value} (${ruled.label})`);
    const actionType = this.activity?.actionType;
    const keys = (flagPath: string) => {
      const flag = flagPath.slice(midiFlag("").length);
      return actionType ? [`${flag}.all`, `${flag}.${actionType}`] : [`${flag}.all`];
    };
    await computeTargetCriticalModifiers(actor, name, { criticalFlags: [], noCriticalFlags: [],
      fumbleFlags: keys(midiFlag("grants.fumble")), noFumbleFlags: keys(midiFlag("grants.noFumble")) }, part, { workflow: this, grantsActor: this.actor });
  }

  /**
   * A hit target's grants that decide the critical against it: grants.critical (.all, .<actionType>, .range) and
   * grants.noCritical. Every hit target without one given.
   * @param target the target hit
   */
  async processCriticalFlags(target?: TokenDocument.Implementation) {
    if (!this.actor) return; // a damage-only workflow
    if (!target) {
      for (const hit of this.hitTargets.documents) await this.processCriticalFlags(hit);
      return;
    }
    if (!target.actor) return;
    const attackType = this.activity?.actionType;
    const part = this.#targetPart(target);
    const before = this.criticalAgainst(target);
    const targetName = target.name ?? target.actor.name ?? "";
    const label = (key: string) => `${getFlagDisplayName(key)} (${targetName})`;
    const keyStart = midiFlag("").length;
    const conditionData = createConditionData({ workflow: this, target, actor: this.actor });
    /** The keys of a flag (.all, .<actionType>) whose conditions hold on the target */
    const held = async (flagPath: string): Promise<string[]> => {
      const keys: string[] = [];
      for (const path of attackType ? [`${flagPath}.all`, `${flagPath}.${attackType}`] : [`${flagPath}.all`]) {
        if (await evalAllConditionsAsync(target.actor!, path, conditionData)) keys.push(path.slice(keyStart));
      }
      return keys;
    };
    // grants.critical.range: measured to a target with a canvas token (getDistance gives -1 for one with no canvas token)
    const range = target.actor.flags[MODULE_ID]?.grants?.critical?.range;
    const drawn = this.hitTargets.placeableOf(target) ?? this.hitTargetsEC.placeableOf(target);
    if (Number.isNumeric(range) && drawn && getDistance(drawn, this.token, { wallsBlock: false }) <= Number(range))
      part.critical.force("grants.critical.range", label("grants.critical.range"));
    for (const key of await held(midiFlag("grants.critical"))) part.critical.force(key, label(key));
    if ((await held(midiFlag("fail.critical"))).length) {
      console.warn(`midi-qol | processCriticalFlags | ${target.actor.name} flags.${MODULE_ID}.fail.critical is deprecated use flags.${MODULE_ID}.grants.noCritical.all/.attackType instead`);
      part.critical.suppress("fail.critical", label("fail.critical"));
    }
    for (const key of await held(midiFlag("grants.noCritical"))) part.critical.suppress(key, label(key));
    // The roll shows what changed its critical against a target
    if (this.attackRoll && this.criticalAgainst(target) !== before) addAttribution(this.attackRoll, part.attribution);
  }

  /**
   * Parts added to a single-target attack roll before it is rolled, labelled so the roll shows them: a fixed
   * flanking bonus and the target's granted attack bonus (flags.midi-qol.grants.attack.bonus). With several
   * targets the granted bonus is added per target when hits are checked, as one roll can't carry it for some only.
   * `modifiers` are the reasons the attack roll's display shows (attackRollModifiers on the roll's options).
   */
  attackRollParts(): { parts: string[], modifiers: AttackModifier[] } {
    const parts: string[] = [];
    const modifiers: AttackModifier[] = [];
    this.grantedAttackBonusInRollUuid = undefined;
    // rollBonuses' automatic preRoll bonuses (collectPreRollBonuses): parts of the formula, labelled
    for (const bonus of this.#preRollBonuses.attack ?? []) {
      if (bonus.effect.kind !== "add") continue;
      parts.push(`${bonus.effect.formula}[${bonus.label}]`);
      modifiers.push({ kind: "bonus", label: bonus.label, value: `+${bonus.effect.formula}`, ...(bonus.img ? { img: bonus.img } : {}) });
    }
    modifiers.push(...this.attackReasons);
    if (this.targets.count !== 1) return { parts, modifiers };
    const targetActor = this.targets.documents[0]?.actor;
    const granted = targetActor?.flags?.[MODULE_ID]?.grants?.attack?.bonus;
    if (!targetActor || !granted) return { parts, modifiers };
    const formulas = [granted.all, granted[this.activity?.actionType ?? ""]].filter(f => f !== undefined && f !== null && `${f}`.trim() !== "");
    if (!formulas.length) return { parts, modifiers };
    const grantsFlagKey = `flags.${MODULE_ID}.grants.attack.bonus`;
    const label = targetActor.allApplicableEffects()
      // @ts-expect-error fvtt-types v14 ActiveEffect
      .filter(e => !e.disabled && e.system.changes?.some(c => c.key.startsWith(grantsFlagKey)))
      .map(e => e.name)
      .toArray().join(", ") || targetActor.name;
    const rollData = targetActor.getRollData();
    for (const formula of formulas) {
      // Evaluated against the target's data, as the hit check did
      const resolved = Roll.replaceFormulaData(`${formula}`, rollData);
      const numeric = Number.isNumeric(resolved);
      parts.push(numeric ? `${Number(resolved)}[${label}]` : `(${resolved})[${label}]`);
      modifiers.push({ kind: "granted", label, value: numeric ? `${Number(resolved) >= 0 ? "+" : ""}${Number(resolved)}` : `+${resolved}` });
    }
    this.grantedAttackBonusInRollUuid = targetActor.uuid;
    return { parts, modifiers };
  }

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
  async triggerTargetMacros(triggerList: string[], targets: TokenDocumentSet | Set<TokenOrDocument> = this.targets, options: { saved?: boolean, cancellable?: boolean } = {}) {
    let results: Record<string, unknown[]> = {};
    const cancelled: Record<string, TokenDocument.Implementation[]> = {};
    const noMacros = (pass: string) => !runsTargetMacros(this, pass);
    // Every target, with a canvas token or not (targetMacroOptions)
    for (let target of targets instanceof TokenDocumentSet ? targets.documents : targets) {
      const document = tokenFor(target);
      const uuid = document?.uuid ?? "";
      results[uuid] = [];
      let result = results[uuid];
      const actorOnUseMacros = onUseTable(target.actor);
      const wasAttacked = () => !!this.activity.attack;
      const wasHit = () => (this.activity ? wasAttacked() : true) && (this.hitTargets?.has(target) || this.hitTargetsEC?.has(target));
      const wasMissed = () => (this.activity ? wasAttacked() : true) && !this.hitTargets?.has(target) && !this.hitTargetsEC?.has(target);
      const hasSave = () => this.activityHasSave;
      // In this order whatever the list's; whether a pass applies to the target is worked out only for those asked for
      const passes: [pass: string, applies: () => unknown][] = [
        ["isTargeted", () => this.targets.has(target)],
        ["preAttack", wasAttacked],
        ["isAttacked", wasAttacked],
        ["postTargetEffectApplication", () => true],
        ["isHit", wasHit],
        ["isMissed", wasMissed],
        ["preTargetDamageApplication", () => true],
        ["preTargetSave", hasSave],
        ["isAboutToSave", hasSave],
        ["isSaveSuccess", () => hasSave() && (this.saves.has(target) || options.saved === true)],
        ["isSaveFailure", () => hasSave() && (!this.saves.has(target) || options.saved === false)],
        ["isSave", hasSave]
      ];
      for (const [pass, applies] of passes) {
        const old = DEPRECATED_TARGET_PASSES[pass];
        if (!(triggerList.includes(pass) || (old && triggerList.includes(old))) || !applies()) continue;
        const macros = async () => {
          if (noMacros(pass)) return;
          // A pass that was named otherwise: macros stored under the old name, and "all" macros, are still told the old name
          if (old) {
            if (actorOnUseMacros.has(old))
              deprecation(`midi-qol | the onUse macro pass "${old}" is now "${pass}": ${target.actor?.name ?? "a target"} still has a macro under the old name`, { since: RELEASES.first, until: RELEASES.renames, once: true });
            result.push(...await this.runOnUseMacros(this.item, actorOnUseMacros.getMacros(old), "TargetOnUse", old, targetMacroOptions(target)));
            result.push(...await this.runOnUseMacros(this.item, actorOnUseMacros.getMacrosOnly(pass), "TargetOnUse", pass, targetMacroOptions(target)));
            return;
          }
          result.push(...await this.runOnUseMacros(this.item, actorOnUseMacros.getMacros(pass), "TargetOnUse", pass, targetMacroOptions(target)));
        };
        // Cancelled: the target's later passes don't run, and the use has no further effect on it
        if (!await targetPass(this, pass, target, macros)) {
          if (document && options.cancellable !== false && !UNDROPPABLE_TARGET_PASSES.has(pass)) (cancelled[pass] ??= []).push(document);
          break;
        }
      }
    }
    for (const [pass, documents] of Object.entries(cancelled)) await this.dropTargets(documents, i18nFormat("midi-qol.TargetPassCancelled", { pass }), pass);
    return results;
  }

  /**
   * A use pass's onUse macros, when the use's quiet profile calls them there (lib/useCause.ts): the item's, then its
   * ammunition's (unless `ammunition: false`), each given `data`; what they returned
   * @param pass the onUse pass's name
   * @param options `data`: the macros' options; `ammunition`: false leaves the ammunition's macros out
   */
  async callPassMacros(pass: string, options: { data?: Record<string, unknown>, ammunition?: boolean } = {}): Promise<unknown[]> {
    if (!runsMacros(this, pass)) return [];
    const results: unknown[] = [...await this.runOnUseMacros(this.item, this.useLines.getMacros(pass), "OnUse", pass, options.data)];
    if (options.ammunition !== false && this.ammunition)
      results.push(...await this.runOnUseMacros(this.ammunition, this.ammunitionLines.getMacros(pass), "OnUse", pass, options.data));
    return results;
  }

  /**
   * A use's attack, its damage or the use itself is done (steps/stepHooks.ts COMPLETIONS): the point use.<pass>, the
   * old hook midi's handler there, then, unless the use was aborted there, the fact
   * @param pass which completion: attackRollComplete, damageRollComplete or rollComplete
   */
  async completionPoint(pass: CompletionPass): Promise<void> {
    const { hook, fact } = COMPLETIONS[pass];
    await runUsePass(this, pass, async () => {
      warnCompletionHook(pass, [this.item?.uuid, this.activity?.uuid], hookHasListeners);
      await this.callMidiHooks(hook);
    });
    if (!this.aborted) raiseUseFact(fact, this);
  }

  async callMidiHooks(...hookNames: string[]): Promise<void> {
    for (const hookName of hookNames) {
      await asyncHooksCallAll(hookName, this);
      if (this.item) await asyncHooksCallAll(`${hookName}.${this.item.uuid}`, this);
      if (this.activity) await asyncHooksCallAll(`${hookName}.${this.activity.uuid}`, this);
    }
  }

  async callCancellableHooks(hookName: string): Promise<boolean> {
    if (await asyncHooksCall(hookName, this) === false) return false;
    if (this.item && await asyncHooksCall(`${hookName}.${this.item.uuid}`, this) === false) return false;
    if (this.activity && await asyncHooksCall(`${hookName}.${this.activity.uuid}`, this) === false) return false;
    if (this.id && await asyncHooksCall(`${hookName}.${this.id}`, this) === false) return false;
    const premadesHook = hookName.replace("midi-qol.", "midi-qol.premades.");
    if (await asyncHooksCall(premadesHook, this) === false) return false;
    if (this.item && await asyncHooksCall(`${premadesHook}.${this.item.uuid}`, this) === false) return false;
    if (this.activity && await asyncHooksCall(`${premadesHook}.${this.activity.uuid}`, this) === false) return false;
    if (this.id && await asyncHooksCall(`${premadesHook}.${this.id}`, this) === false) return false;
    return true;
  }

  async expireTargetEffects(expireList: string[]) {
    trace("expire.targets", expireList.join("+"));
    if (debugEnabled > 0) warn(`expireTargetEffects | ${expireList}`)
    // Every target, with a canvas token or not: a target on another scene or level still has its effects expired
    for (let target of this.targets.documents) {
      const expiryReason: string[] = [];
      const appliedEffects = getAppliedEffects(target.actor, { includeEnchantments: true });
      if (!appliedEffects) continue;
      const keys = this.#expiryKeys(target, expireList);
      const expiredEffects: (string | null)[] = appliedEffects.filter(ef => {
        const specialDuration = ef.flags?.dae?.specialDuration;
        if (!specialDuration) return false;
        const matched = keys.filter(key => specialDuration.includes(key));
        expiryReason.push(...matched);
        return matched.length > 0;
      }).map(ef => ef.uuid);
      if (expiredEffects.length > 0) {
        await unTimedExecuteAsGM("removeEffectUuids", {
          actorUuid: target.actor?.uuid,
          effects: expiredEffects,
          options: { "expiry-reason": `midi-qol:${expiryReason}` }
        });
      }
    }
  }

  /** The special durations this use ends on a target, for the events in expireList */
  #expiryKeys(target: TokenDocument.Implementation, expireList: string[]): string[] {
    const keys: string[] = [];
    const wasAttacked = this.activity.attack;
    // TODO wrong for damage-only workflows: should check the damage rolled
    const wasHit = (this.item ? wasAttacked : true) && (this.hitTargets?.has(target) || this.hitTargetsEC?.has(target));
    const actionType = this.activity.actionType;
    // TODO isAttacked also counts the special damage types
    if (expireList.includes("isAttacked")) {
      if (wasAttacked) keys.push("isAttacked", `isAttacked:${actionType}`);
      if (wasHit && this.isCritical) keys.push("isHitCritical");
      if (wasAttacked && !wasHit) keys.push("isMissed");
    }
    if (wasHit && expireList.includes("isHit")) keys.push("isHit", `isHit:${actionType}`);
    if (target.actor?.uuid !== this.actor.uuid && expireList.includes("1Reaction")) keys.push("1Reaction");
    // the save or check of the workflow's save activity (which may be another activity than the one used)
    const saveDetails = this.saveActivityDetails;
    // only targets whose save was rolled (failedSaves starts as every hit target)
    const saveRoll = target.uuid ? this.targetSaveDetails?.[target.uuid]?.saveRoll : undefined;
    if (!saveDetails || !saveRoll) return keys;
    const saved = this.saves.has(target);
    const failed = !saved && this.failedSaves.has(target);
    // the ability the target chose, else the save's only one; with several and no choice recorded only the bare keys
    const offered: string[] = typeof saveDetails.ability === "string" ? [saveDetails.ability] : [...(saveDetails.ability ?? [])];
    const rollOptions = saveRoll.options;
    const chosen = rollOptions && "midiChosenId" in rollOptions && typeof rollOptions.midiChosenId === "string" ? rollOptions.midiChosenId : undefined;
    const abilities = chosen && offered.includes(chosen) ? [chosen] : offered.length === 1 ? offered : [];
    for (const suffix of ["", ...abilities.map(abl => `.${abl}`)]) {
      if (expireList.includes("isSaveSuccess") && saved) keys.push(`isSaveSuccess${suffix}`);
      if (expireList.includes("isSaveFailure") && failed) keys.push(`isSaveFailure${suffix}`);
      if (expireList.includes("isSave")) keys.push(`isSave${suffix}`);
    }
    return keys;
  }

  getDamageBonusMacros(): string | undefined {
    const actorMacros = this.actor.getFlag("dnd5e", "DamageBonusMacro");
    const itemMacros = this.useLines.getMacros("damageBonus")
    if (!itemMacros?.length) return actorMacros;
    if (!actorMacros?.length) return itemMacros;
    return `${actorMacros},${itemMacros}`;
  }

  async rollBonusDamage(damageBonusMacro: string, item: Item.Implementation | undefined = this.item): Promise<Roll[]> {
    // As rule actions, like the on-use lines: what they return is the bonus damage
    const extraDamages = (await this.runOnUseMacros(item, damageBonusMacro, "DamageBonus", "DamageBonus"))?.deepFlatten();
    if (!extraDamages) return [];
    const rolls: Roll[] = [];
    try {
      for (let damageEntry of extraDamages) {
        if (!damageEntry || typeof damageEntry !== "object") continue;
        if (damageEntry instanceof Roll) {
          rolls.push(damageEntry);
        } else {
          let { damageRoll, damageType, flavor } = damageEntry as DamageBonusMacroSingleResult;
          if (!damageRoll) continue;
          damageType = getDamageType(damageType);
          if (!damageType && flavor && getDamageType(flavor)) damageType = getDamageType(flavor);
          if (!damageType && this.damageRolls) damageType = this.damageRolls[0].options?.type;
          if (!damageType) damageType = MidiQOL.MQdefaultDamageType;
          const rollOptions = {
            type: damageType,
            flavor: flavor ?? damageType
          }
          // @ts-expect-error no dnd5e-types
          rolls.push(await new CONFIG.Dice.DamageRoll(damageRoll, item?.getRollData() ?? this.actor.getRollData(), rollOptions).evaluate());
        }
      }
    } catch (err) {
      const message = `midi-qol | rollBonusDamage | error in evaluating${extraDamages} in bonus damage`
      TroubleShooter.recordError(err, message);
      console.warn(message, err);
      return [];
    }
    return rolls;
  }

  // Run item-level + ammunition-level DamageBonus macros and store the combined rolls.
  // Ammunition macros run with the ammo item as their context so `rolledItem`/`macroItem`
  // resolve to the arrow rather than the bow.
  async rollAllBonusDamage(): Promise<void> {
    const rolls: (Roll | undefined)[] = [];
    const itemMacros = this.getDamageBonusMacros();
    if (itemMacros) rolls.push(...await this.rollBonusDamage(itemMacros));
    if (this.ammunition) {
      const ammoMacros = this.ammunitionLines.getMacros("damageBonus");
      if (ammoMacros?.length) rolls.push(...await this.rollBonusDamage(ammoMacros, this.ammunition));
    }
    // Filter undefined — a macro that throws bubbles up as `undefined` from callMacros' catch
    // wrapper and a future macro author may return undefined rolls directly.
    const validRolls = rolls.filter((r): r is Roll => r instanceof Roll);
    if (!validRolls.length) return;
    setDamageRollMinTerms(validRolls);
    await this.setBonusDamageRolls(validRolls);
    if (this.workflowOptions?.damageRollDSN !== false) await this.throwDamageDice(this.bonusDamageRolls!);
  }

  getSafeMacroData(item?: Item.Implementation, options: any = {}): MidiMacroData {
    const niceData = this.getMacroData(item, options);
    let naughtyFields = ["actor", "workflow", "targets", "failedSaves", "criticalSaves", "fumbleSaves", "hitTargets", "hitTargetsEC", "saves", "superSavers", "semiSuperSavers"];
    for (let field of naughtyFields) delete niceData[field];
    return niceData;
  }

  getMacroData(item?: Item, options: any = {}): MidiMacroData {
    if (!item) item = this.item;
    // Every member, with a canvas token or not: its documents and, in step with them, their uuids
    const listOf = (set: TokenDocumentSet) => {
      const documents = set.documents;
      return [documents, documents.map(document => document.uuid)] as const;
    };
    const itemData = (item?.toObject(false) ?? {}) as Item.Source & { uuid?: string | null };
    const [targets, targetUuids] = listOf(this.targets);
    const [saves, saveUuids] = listOf(this.saves);
    const [hitTargets, hitTargetUuids] = listOf(this.hitTargets);
    const [hitTargetsEC, hitTargetUuidsEC] = listOf(this.hitTargetsEC);
    const [failedSaves, failedSaveUuids] = listOf(this.failedSaves);
    const [criticalSaves, criticalSaveUuids] = listOf(this.criticalSaves);
    const [fumbleSaves, fumbleSaveUuids] = listOf(this.fumbleSaves);
    const [superSavers, superSaverUuids] = listOf(this.superSavers);
    const [semiSuperSavers, semiSuperSaverUuids] = listOf(this.semiSuperSavers);
    itemData.uuid = item?.uuid; // provide the uuid so the actual item can be recovered
    // Macros reading itemData.actionType get the action type of the activity being used.
    const activity = this.activity;
    //@ts-expect-error no dnd5e-types
    Object.defineProperty(itemData, "actionType", { get() { return (activity ?? item?.system.activities?.contents[0])?.actionType } });
    return {
      actor: this.actor,
      actorData: this.actor.toObject(false),
      actorUuid: this.actor.uuid,
      advantage: this.advantage,
      attackD20: this.diceRoll,
      attackRoll: this.attackRoll,
      attackTotal: this.attackTotal,
      bonusDamageDetail: this.rawBonusDamageDetail,
      bonusDamageRolls: this.bonusDamageRolls,
      bonusDamageRoll: this.bonusDamageRoll,
      bonusDamageTotal: this.bonusDamageTotal,
      criticalSaves,
      criticalSaveUuids,
      damageDetail: this.rawDamageDetail,
      damageList: this.damageList,
      damageRoll: this.damageRoll,
      damageRolls: this.damageRolls,
      damageTotal: this.damageTotal,
      diceRoll: this.diceRoll,
      disadvantage: this.disadvantage,
      event: this.rollOptions.event,
      failedSaves,
      failedSaveUuids,
      fumbleSaves,
      fumbleSaveUuids,
      hitTargets,
      hitTargetsEC,
      hitTargetUuids,
      hitTargetUuidsEC,
      id: this.id,
      isCritical: this.isCritical,
      isFumble: this.isFumble,
      item: itemData,
      itemCardUuid: this.itemCardUuid,
      itemData,
      itemUuid: item?.uuid,
      otherDamageDetail: this.rawOtherDamageDetail,
      otherDamageTotal: this.otherDamageTotal,
      rollData: (item ?? this.actor)?.getRollData() ?? {},
      rollOptions: this.rollOptions,
      saves,
      saveUuids,
      semiSuperSavers,
      semiSuperSaverUuids,
      castLevel: this.spellLevel,
      spellLevel: this.spellLevel,
      superSavers,
      superSaverUuids,
      targets,
      targetUuids,
      templateId: this.templateId, // deprecated
      templateUuid: this.templateUuid, // first template UUID (backward compat)
      templateUuids: this.templateUuids, // all template UUIDs
      tokenUuid: this.tokenUuid,
      utilityRoll: this.utilityRoll,
      utilityRolls: this.utilityRolls,
      uuid: this.itemUuid, // deprecated
      workflowOptions: this.workflowOptions,
      castData: this.castData,
      workflow: this,
      workflowId: this.id
    }
  }

  /**
   * A pass's on-use lines (the names chosen from a table for it) run as rules, each a macro action (lib/entries/
   * onUseRun.ts): what the macros returned, in the lines' order
   * @param item the item the lines belong to (the use's item, its ammunition)
   * @param macros the lines' macro names, comma separated
   * @param tag the kind of on-use call
   * @param pass the pass's name
   * @param data the pass's own data: the macros' options
   */
  runOnUseMacros(item: Item.Implementation | undefined, macros: string | undefined, tag: "OnUse" | "TargetOnUse" | "DamageBonus", pass: string, data?: AnyObject): Promise<any[]> {
    return runOnUseLines(this, { item, names: (macros ?? "").split(",").map(name => name.trim()).filter(Boolean), tag, pass, data });
  }

  async callMacros(
    item: Item.Implementation | undefined,
    macros: string | undefined,
    tag: string,
    macroPass: string,
    options: AnyObject = {}
  ): Promise<any[]> {
    if (!macros || macros?.length === 0) return [];
    const macroNames = macros.split(",").map(s => s.trim());
    let values: Promise<DamageBonusMacroResult | any>[] = [];
    const macroData = this.getMacroData(item ?? this.item);
    macroData.workflow = this;
    macroData.options = options;
    macroData.tag = tag;
    macroData.macroPass = macroPass;
    this.macroPass = macroPass;
    this.tag = tag;
    if (debugEnabled > 1) {
      log("callMacros | calling", macros, "for", macroPass, "with", macroData);
    }
    for (let macro of macroNames) {
      if (macroNames.length > 0 && debugEnabled > 0) {
        warn(`callMacro | "${macro}" called for ${macroPass} ${item?.name} ${item?.uuid}`);
      }
      values.push(this.callMacro(item, macro, macroData, options).catch((err) => {
        const message = `midi-qol | called macro error in ${item?.name} ${item?.uuid} macro ${macro}`;
        console.warn(message, err);
        TroubleShooter.recordError(err, message);
        return;
      }));
      if (this.activity.otherActivity) {
        values.push(this.callMacro(item, macro, macroData, foundry.utils.mergeObject(options, { otherActivityOnly: true }, { inplace: false })).catch((err) => {
          const message = `midi-qol | called macro error in ${item?.name} ${item?.uuid} macro ${macro}`;
          console.warn(message, err);
          TroubleShooter.recordError(err, message);
          return;
        }));

      }
    }
    let results: Array<DamageBonusMacroResult | any> = await Promise.allSettled(values);
    if (debugEnabled === 1 && results.length) warn("callMacros | macro data ", macroData);
    results = results.map(p => p.value);
    return results;
  }


  /**
   * Parse the macro name and resolve context from UUID if provided.
   */
  private async parseCallMacroContext(
    macroName: string,
    item: Item.Implementation | undefined,
    options: AnyObject
  ): Promise<CallMacroContext | undefined> {
    const [name, uuid] = macroName?.trim().split("|") ?? [];
    if (!name) return undefined;

    let macroItem: Item.Implementation | Item.InitializedData | undefined = item;
    let macroActivity: Activity | undefined = this.activity;
    const actorToUse = (options.actor as Actor.Implementation | undefined) ?? this.actor;

    if (uuid?.length > 0) {
      const macroEntity = await fromUuid(uuid) as any;
      if (macroEntity) {
        if (macroEntity instanceof ActiveEffect) {
          if (macroEntity.parent instanceof Item) macroItem = macroEntity.parent;
        } else if (macroEntity instanceof Item) {
          macroItem = macroEntity;
        } else if (macroEntity.item) { // Activity
          macroActivity = macroEntity;
          macroItem = macroEntity.item;
        }
      }
    }

    if (options.otherActivityOnly) {
      if (!this.activity.otherActivity) return undefined;
      if (name !== "ActivityMacro" && !name.startsWith("ActivityMacro-")) return undefined;
      macroActivity = this.activity.otherActivity;
      macroItem = this.item;
    }

    return { name, uuid, macroItem, macroActivity, actorToUse };
  }

  /**
   * Resolve a function.* macro specification.
   */
  private resolveFunctionMacro(name: string, context: CallMacroContext): ResolvedMacro {
    const func = name.replace("function.", "").trim();
    if (!isFunctionMacroPath(func)) {
      ui.notifications?.warn(`midi-qol | ${name}: not a function name`);
      return { item: context.macroItem, macroActivity: context.macroActivity, functionCall: true };
    }
    return {
      item: context.macroItem,
      macroActivity: context.macroActivity,
      functionCall: true,
      macro: DAE.createSyntheticMacro(
        `return await ${func}({ speaker, actor, token, tokenDocument, character, item, rolledItem, macroItem, args, scope, options, workflow })`,
        "function call"
      )
    };
  }

  /**
   * Resolve an ItemMacro specification, with DAE itemData fallback.
   */
  private async resolveItemMacroCall(name: string, context: CallMacroContext): Promise<ResolvedMacro | undefined> {
    const { uuid, macroItem, actorToUse } = context;

    const resolved = await resolveItemMacro(name, { actor: actorToUse, originItem: macroItem as Item.Implementation });
    if (resolved) {
      return {
        item: resolved.item,
        macroActivity: context.macroActivity,
        macroData: resolved.macroData,
        sourceItemUuid: resolved.item?.uuid
      };
    }

    // DAE fallback: item data stored in effect flags
    if (actorToUse instanceof Actor && uuid) {
      const itemData = DAE.getActorItemData(actorToUse, uuid) as Item.InitializedData | undefined;
      const command = itemData ? DAE.getItemMacroCommand(itemData) : undefined;
      if (itemData && command) {
        return {
          item: itemData,
          macroActivity: context.macroActivity,
          macro: DAE.createSyntheticMacro(command),
          // @ts-expect-error uuid may not be on data
          sourceItemUuid: itemData?.uuid
        };
      }
    }

    console.warn("midi-qol | callMacro | No item for", name);
    return undefined;
  }

  /**
   * Resolve an ActivityMacro specification.
   */
  private async resolveActivityMacroCall(name: string, context: CallMacroContext): Promise<ResolvedMacro | undefined> {
    const { macroItem, macroActivity } = context;

    // ActivityMacro-id must match the current activity
    if (name.startsWith("ActivityMacro-")) {
      const activityId = name.split("-").slice(1).join("-");
      if (!macroActivity || activityId !== macroActivity?.id) return undefined;
    }

    const resolved = await resolveActivityMacro(name, {
      originItem: macroItem as Item.Implementation,
      originActivity: macroActivity
    });

    if (resolved) {
      return {
        item: resolved.item,
        macroActivity: resolved.activity,
        macro: resolved.macro,
        sourceItemUuid: resolved.item?.uuid
      };
    }
    return undefined;
  }

  /**
   * Resolve a world or compendium macro.
   */
  private async resolveWorldMacro(name: string, context: CallMacroContext): Promise<ResolvedMacro | undefined> {
    const macroName = name.startsWith("Macro.") ? name.slice(6) : name;
    const macro = await DAE.resolveWorldMacro(macroName);

    if (!macro) return undefined;

    if (macro.type === "chat") {
      macro.execute();
      return undefined;
    }

    return { item: context.macroItem, macroActivity: context.macroActivity, macro };
  }

  /** Execute a resolved macro; `workflowContext` is its args[0] and midiData */
  private executeMacroWithScope(
    resolved: ResolvedMacro,
    workflowContext: MidiMacroData,
    options: AnyObject,
    rolledItem: Item.Implementation | undefined
  ): Promise<any> | void | undefined {
    const macro = this.createMacroFromResolved(resolved);
    if (!macro?.command) return undefined;
    if (!resolved.functionCall) {
      const source = resolved.macroActivity?.item ?? (resolved.item instanceof Item ? resolved.item : undefined);
      return storedMacroMayRun(macro, source).then(mayRun => mayRun ? this.runResolvedMacro(macro, resolved, workflowContext, options, rolledItem) : undefined);
    }
    return this.runResolvedMacro(macro, resolved, workflowContext, options, rolledItem);
  }

  private runResolvedMacro(
    macro: Macro.Implementation,
    resolved: ResolvedMacro,
    workflowContext: MidiMacroData,
    options: AnyObject,
    rolledItem: Item.Implementation | undefined
  ): Promise<any> | void | undefined {

    const actorToUse = (options.actor as Actor.Implementation | undefined) ?? this.actor;
    const token = tokenOf(tokenFor(actorToUse));
    const targetOptions: { token?: Token.Implementation | null; tokenDocument?: TokenDocument.Implementation } = options;
    const scope: Macro.UnknownScope = {
      workflow: this,
      rolledActivity: this.activity,
      macroActivity: resolved.macroActivity,
      item: rolledItem,
      rolledItem: rolledItem,
      macroItem: resolved.item ?? rolledItem,
      args: [workflowContext],
      options: options,
      actor: actorToUse,
      // A target macro's are the target's (targetMacroOptions): no Token for a target with no canvas token
      token: targetOptions.tokenDocument ? targetOptions.token ?? undefined : token,
      tokenDocument: targetOptions.tokenDocument ?? token?.document ?? (actorToUse === this.actor ? this.tokenDocument : undefined),
      midiData: workflowContext
    };
    if (targetOptions.tokenDocument && !targetOptions.token) {
      // Foundry gives a macro with no token the canvas token with the speaker's token id, which another scene's token
      // can share (a copied scene)
      const speaker = speakerFor({ actor: actorToUse, token: targetOptions.tokenDocument });
      if (speaker.token && canvas?.tokens?.get(speaker.token)) speaker.token = null;
      scope.speaker = speaker;
    }

    return macro.execute(scope);
  }

  /**
   * Create a Macro document from resolved macro data.
   */
  private createMacroFromResolved(resolved: ResolvedMacro): Macro.Implementation | undefined {
    if (resolved.macro) return resolved.macro;

    const macroData = resolved.macroData;
    if (!macroData?.command) {
      if (debugEnabled > 0) warn(`callMacro | could not find item macro command`);
      return undefined;
    }

    return DAE.createSyntheticMacro(macroData.command, macroData.name ?? "midi generated macro");
  }

  /**
   * Call a macro by name, resolving the macro type and executing it.
   * @param item the item an ItemMacro / ActivityMacro name is resolved against
   * @param macroName a world or compendium macro's name, `function.<path>`, ItemMacro or ActivityMacro
   * @param macroData the data given to the macro; speaker, actor and source item are set here
   * @param options the macro's options; `actor` replaces the workflow's actor
   */
  async callMacro(
    item: Item.Implementation | undefined,
    macroName: string,
    macroData: MidiMacroData,
    options: AnyObject
  ): Promise<any> {
    try {
      const context = await this.parseCallMacroContext(macroName, item, options);
      if (!context) return undefined;

      const { name, actorToUse } = context;
      let resolved: ResolvedMacro | undefined;

      if (name.startsWith("function.")) {
        resolved = this.resolveFunctionMacro(name, context);
      } else if (name.startsWith(MQItemMacroLabel) || name.startsWith("ItemMacro")) {
        resolved = await this.resolveItemMacroCall(name, context);
      } else if (name.startsWith(MQActivityMacroLabel) || name.startsWith("ActivityMacro")) {
        resolved = await this.resolveActivityMacroCall(name, context);
      } else {
        // World or compendium macro
        resolved = await this.resolveWorldMacro(name, context);
        if (!resolved) {
          const message = `Could not find macro ${name}`;
          TroubleShooter.recordError(new Error(message), message);
          ui.notifications?.error(`midi-qol | ${message}`);
          return undefined;
        }
      }

      // Undefined is expected for an ItemMacro/ActivityMacro (an ActivityMacro-id for another activity)
      if (!resolved) return undefined;

      if (resolved.sourceItemUuid) {
        macroData.sourceItemUuid = resolved.sourceItemUuid;
      }
      macroData.speaker = this.speaker;
      macroData.actor = actorToUse;

      return this.executeMacroWithScope(resolved, macroData, options, item);
    } catch (err) {
      TroubleShooter.recordError(err, "callMacro: Error evaluating macro");
      ui.notifications?.error(`There was an error running your macro. See the console(F12) for details`);
      error("Error evaluating macro ", err);
      return {};
    }
  }

  async displayUtilityRolls() {
    const chatMessage = this.chatCard;
    let section: MidiCardSection | undefined;
    if (chatMessage) {
      const rollString = this.activity?.roll?.name || i18n("DND5E.UTILITY.Title");
      section = { label: rollString, rollType: "utility" };
      if (debugEnabled > 0) warn("displayUtilityRoll |", this.utilityRoll)
    }
    this.#persistRolls();
    await this.performThrottledUpdate(chatMessage, this.#sectionUpdate("utility", section, {}));
  }

  // `_displayOptions.GMOnlyAttackRoll` is ignored: the card's hit result is worked out from its records
  async displayAttackRoll(_displayOptions: { GMOnlyAttackRoll?: boolean } = {}) {
    // @ts-expect-error CONFIG.Dice.D20Roll not typed
    const ADV_MODE: { DISADVANTAGE: number, NORMAL: number, ADVANTAGE: number } = CONFIG.Dice.D20Roll.ADV_MODE;
    const chatMessage = this.chatCard;
    let section: MidiCardSection | undefined;
    if (chatMessage) {
      let attackString: string;
      const mode = this.attackRoll?.options?.advantageMode ?? this.attackRollModifierTracker.advantageMode ?? ADV_MODE.NORMAL;
      if (mode === ADV_MODE.ADVANTAGE) {
        attackString = i18n("DND5E.Advantage");
      } else if (mode === ADV_MODE.DISADVANTAGE) {
        attackString = i18n("DND5E.Disadvantage");
      } else {
        attackString = i18n("DND5E.Attack");
      }
      if (configSettings.addFakeDice) // addFakeDice always rolls 2d20: showing advantage would give the fake die away
        attackString = i18n("DND5E.Attack");

      // Only named: the roll and its attributions are in `message.rolls`; hit/crit classes are added at render
      // (ChatMessageMidi._applyAttackRollHighlight)
      section = { label: attackString, rollType: "attack" };
      if (debugEnabled > 0) warn("displayAttackRoll |", this.attackRoll)
    }
    // The damage button is already showing, so it takes its label with the roll that decides a critical.
    this.#persistRolls();
    await this.performThrottledUpdate(chatMessage, this.#sectionUpdate("attack", section,
      { "system.midi.dmgBtnText": this.#damageButtonText() }));
  }

  #damageButtonText(): string {
    let text = this.isCritical ? i18n("DND5E.Critical")
      : i18n(this.activity.actionType === "heal" ? HEALING_BUTTON_KEY : "DND5E.Damage");
    if (this.rollOptions.fastForwardDamage && configSettings.showFastForward) text += ` ${i18n("midi-qol.fastForward")}`;
    return text;
  }

  /** The card update for one display method's section, with `extras` */
  #sectionUpdate(
    name: SectionName,
    section: MidiCardSection | undefined,
    extras: Record<string, unknown> = {}
  ): ChatMessage.UpdateData {
    return this.#sectionsUpdate(section ? { [name]: section } : {}, extras);
  }

  /** The saves section's own data: its rows are drawn from the records and the save rolls (UsageCardMessage) */
  #saveSectionData(templateData: Record<string, any>): Record<string, unknown> {
    const { saves, ...data } = templateData;
    return { ...data, dc: this.saveActivity?.save?.dc.value ?? this.saveActivity?.check?.dc.value ?? null };
  }

  /** As `#sectionUpdate`, for a display method that fills more than one slot in a single update. */
  #sectionsUpdate(
    sections: Partial<Record<SectionName, MidiCardSection>>,
    extras: Record<string, unknown> = {}
  ): ChatMessage.UpdateData {
    const updates: Record<string, unknown> = { ...extras };
    for (const [name, section] of Object.entries(sections)) updates[`system.midi.sections.${name}`] = this.#storedSection(name, section);
    return this.#withRollMessageFlags(updates) as ChatMessage.UpdateData;
  }

  /**
   * A section as its own card stores it: a roll section's label and a section's usual template are worked out when it is
   * drawn (UsageCardMessage). A card it doesn't own (a damage-only workflow's) keeps them.
   */
  #storedSection(name: string, section: MidiCardSection | undefined): MidiCardSection | undefined {
    if (!section || !this.ownsCard) return section;
    const { label, template, ...rest } = section;
    const stored: MidiCardSection = rest;
    if (template && template !== SECTION_TEMPLATES[name]) stored.template = template;
    if (!section.rollType && label) stored.label = label;
    // An empty section is not stored at all: the hits section (rows from the records) is kept by its empty label
    const data = (stored as { data?: object }).data;
    if (!Object.keys(stored).some(key => key !== "data" || (data && !foundry.utils.isEmpty(data)))) stored.label = label ?? "";
    return stored;
  }

  async displayDamageRolls() {
    const chatMessage = this.chatCard;
    if (!chatMessage) {
      const message = `midi-qol | displayDamageRolls | no chat message to display damage rolls`;
      console.warn(message);
      TroubleShooter.recordError(new Error(message), message);
      return;
    }
    const sections: Partial<Record<SectionName, MidiCardSection>> = {};
    if (this.damageRolls?.length) {
      sections.damage = { label: this.damageFlavor ?? "", rollType: "defaultDamage" };
      if (this.otherDamageRolls?.length) sections.otherDamage = { label: this.otherDamageFlavor ?? "", rollType: "otherDamage" };
    } else if (this.otherDamageRolls?.length) {
      sections[this.useOther ? "otherDamage" : "damage"] = { label: this.otherDamageFlavor ?? "", rollType: "otherDamage" };
    }
    if (this.bonusDamageRolls) sections.bonusDamage = { label: this.bonusDamageFlavor ?? "", rollType: "bonusDamage" };

    if (!this.ownsCard) {
      // Another card (a damage-only workflow's macro gave it): its rolls stay and these are added. Its targets, counts and
      // flags are its own workflow's.
      const ownRoll = (roll: Roll) => foundry.utils.getProperty(roll, `options.${MODULE_ID}.addedBy`) === this.id;
      const existing = (chatMessage.rolls as Roll[]).filter(roll => !ownRoll(roll));
      const added = this.chatRolls.map(roll => { foundry.utils.setProperty(roll, `options.${MODULE_ID}.addedBy`, this.id); return roll; });
      return await this.performThrottledUpdate(chatMessage, this.#sectionsUpdate(sections, { rolls: [...existing, ...added] }));
    }

    this.#persistRolls();
    return await this.performThrottledUpdate(chatMessage,
      this.#sectionsUpdate(sections, {
        // Refreshed as well as at displayHits: reactions resolve in between (Uncanny Dodge after the hit)
        ...this.#targetsUpdate()
      }));
  }

  /**
   * Attack per target: one target's hit or miss, from its own use, on this use's card
   * @param split the workflow of that target's own use
   */
  async addSplitAttackResult(split: Workflow) {
    const rows = { ...(this.hitDisplayData ?? {}) };
    // Strikes: a creature struck several times shows its hit if any strike hit (each strike's card has its own result)
    for (const [uuid, row] of Object.entries(split.hitDisplayData ?? {}))
      if (!rows[uuid]?.isHit || row?.isHit) rows[uuid] = row;
    this.hitDisplayData = rows;
    this.hitTargets = this.hitTargets.union(split.hitTargets);
    this.hitTargetsEC = this.hitTargetsEC.union(split.hitTargetsEC);
    if (configSettings.autoCheckHit !== "none") await this.displayHits(this.whisperAttackCard);
  }

  async displayHitTargets(whisper = false) {
    this.hitDisplayData = {};
    this.needsHitTargetsDisplayed = false;
    if (this.item.type === "feat" && ["ench", "class", undefined].includes(this.activity.actionType)) return;
    for (let target of this.targets.documents) {
      if (!target?.uuid) continue;
      const img = await tokenPortrait(target);
      const tokenUuid = target.uuid;
      const baseAc = target.actor?.system?.attributes?.ac?.value ?? 10;
      this.hitDisplayData[tokenUuid] = {
        targetClass: (target.actor as Actor)?.hasPlayerOwner ? "midi-qol-player-target" : "midi-qol-npc-target",
        target: target,
        hitClass: "",
        acClass: (target.actor as Actor)?.hasPlayerOwner ? "" : "midi-qol-npc-ac",
        img,
        gmName: getTokenName(target),
        uuid: tokenUuid,
        showAC: !!this.activity.attack,
        acDisplay: `${baseAc}`,
        acIcons: [],
        isHit: this.hitTargets.has(target)
      };
    }
    await this.displayHits(whisper, false);
  }

  async displayHits(whisper = false, showHits = true) {
    this.needsHitTargetsDisplayed = false;
    if (debugEnabled > 0) warn("displayHits |", this.hitDisplayData, whisper, showHits);
    const chatMessage = this.chatCard;

    if (chatMessage) {
      // The data, not the markup: a list (uuid keys have dots, which the update would split), the Token reduced to its id,
      // and nothing per viewer (oneCard, collapsibleTargets, isGM are added when drawn)
      const entries = Object.entries(this.hitDisplayData ?? {});
      // Its own card draws the rows from the records (UsageCardMessage); another's stores them
      if (this.ownsCard) this.#persisted.setHitRows(entries.map(([, hit]: [string, any]) => [tokenFor(hit?.target), {
        hitClass: hit?.hitClass ?? "", hitSymbol: hit?.hitSymbol || null, hitShowAC: hit?.showAC || null,
        acDisplay: hit?.acDisplay || null, acTooltip: hit?.acTooltip || null, acIcons: hit?.acIcons?.length ? hit.acIcons : null
      }] as [TokenDocument.Implementation | undefined, RecordFacts]).filter((e): e is [TokenDocument.Implementation, RecordFacts] => !!e[0]));
      const hits = this.ownsCard ? undefined : entries.map(([actorUuid, hit]: [string, any]) =>
        ({ ...hit, actorUuid, target: { id: hit?.target?.id ?? hit?.target?.document?.id ?? "" } }));
      const section = {
        label: "",
        template: SECTION_TEMPLATES.hits,
        // hits.html shows only the rows: the attack's name and total are the card's own
        data: hits ? { hits } : {}
      };
      await this.performThrottledUpdate(chatMessage, this.#sectionUpdate("hits", section, this.#targetsUpdate()));
    }
  }

  computeSaveFlavors(): { fullDamageText: string, halfDamageText: string, noDamageText: string } {
    const texts: { none: string[], full: string[], half: string[] } = { none: [], full: [], half: [] };
    const add = (activity: Activity | undefined, flavor: string) => {
      if (!activity || !((activity.damage?.parts.length ?? 0) > 0)) return;
      const multiplier = getSaveMultiplierForActivity(activity);
      if (multiplier === 0) texts.none.push(`${flavor} &#48;`);
      else if (multiplier === 1) texts.full.push(`${flavor} &#49;`);
      else texts.half.push(`${flavor} &frac12;`);
    };
    if (this.activity?.save || this.activity?.check) add(this.activity, this.damageFlavor);
    add(this.otherSaveActivity, this.otherDamageFlavor);
    return { fullDamageText: texts.full.join(", "), halfDamageText: texts.half.join(", "), noDamageText: texts.none.join(", ") };
  }
  //TODO refactor this with displaysaves
  async displaySaveTargets(_whisper = false) {
    this.saveDisplayData = [];
    // The same reading as the rolls (checkSaves), so the heading shown before them is the one they give
    const { rollType = "", rollAbilities, rollSkills, rollTools } = this.determineRollTypeAndAction();
    const rollDC = this.saveActivity?.save?.dc.value ?? this.saveActivity?.check?.dc.value;
    for (const target of this.targets.documents) {
      const targetDocument = target;
      const img = await tokenPortrait(targetDocument);

      let isPlayerOwned = !!target.actor?.hasPlayerOwner;
      this.saveDisplayData.push({
        gmName: getTokenName(target),
        img,
        targetClass: isPlayerOwned ? "midi-qol-player-target" : "midi-qol-npc-target",
        target: hookTarget(target),
        saveSymbol: "",
        saveTotalClass: "",
        rollTotal: "",
        rollDetail: "",
        rollHTML: "",
        id: target.id ?? "",
        adv: undefined,
        saveClass: ""
      });
    }
    let { fullDamageText, halfDamageText, noDamageText } = this.computeSaveFlavors();
    let templateData = {
      fullDamageText,
      halfDamageText,
      noDamageText,
      saveDisplayFlavor: await this.computeSaveDisplayFlavor(rollDC, rollType, { rollAbilities, rollSkills, rollTools }),
      saves: this.saveDisplayData,
    }
    const chatMessage = this.chatCard;

    const section = { label: "", template: SECTION_TEMPLATES.saves,
      data: this.#saveSectionData(templateData) };
    await this.performThrottledUpdate(chatMessage,
      this.#sectionUpdate("saves", section));
  }
  async displaySaves(_whisper: boolean = false) {
    let { fullDamageText, halfDamageText, noDamageText } = this.computeSaveFlavors();
    let templateData = {
      fullDamageText,
      halfDamageText,
      noDamageText,
      saveDisplayFlavor: this.saveDisplayFlavor,
      saves: this.saveDisplayData,
    }
    let chatMessage = this.chatCard;
    if (chatMessage) {
      templateData.saveDisplayFlavor = this.saveDisplayFlavor;
      const section = { label: "", template: SECTION_TEMPLATES.saves,
        data: this.#saveSectionData(templateData) };
      this.#persistRolls();
      await this.performThrottledUpdate(chatMessage, this.#sectionUpdate("saves", section, this.#targetsUpdate()));
    }
  }

  /**
   * The workflow's targets as dnd5e records them (`system.targets`, TargetsField's own descriptors): dnd5e takes them from
   * the user's targets when the card is created, and midi settles its targets later (templates, confirmation).
   */
  #targetsUpdate(): Record<string, unknown> {
    const TargetsField = globalThis.dnd5e?.dataModels?.chatMessage?.fields?.TargetsField;
    if (!TargetsField?.getDescriptors) return {};
    const tokens = this.targets.documents;
    if (!tokens.length) return {};
    // midi's detail for the damage tray goes in the card's state and records (cardTargetDetail), or on the descriptors of
    // a card the workflow does not own (a damage-only workflow's)
    // Wrapped as dnd5e reads a Token (`target.document`): a TokenDocument's own `document` is midi's deprecated alias
    const descriptors = TargetsField.getDescriptors(tokens.map(document => ({ document }))) as Record<string, unknown>[];
    const details = this.buildMidiTargetDescriptors(tokens);
    if (!this.ownsCard) {
      const byToken = new Map(details.map(d => [d.token, d]));
      for (const descriptor of descriptors) {
        const detail = byToken.get(descriptor.token as string);
        if (!detail) continue;
        const { saved, superSaver, semiSuperSaver, saveMults, uncannyDodge, uncannyDodgeIcon } = detail;
        Object.assign(descriptor, { saved, superSaver, semiSuperSaver, saveMults, uncannyDodge, uncannyDodgeIcon });
      }
      return { "system.targets": descriptors };
    }
    // Only a save, or Evasion on a failed one, uses them
    if (details[0]?.saveMults && details.some(d => d.saved || d.superSaver || d.semiSuperSaver)) this.#persisted.setScalar("saveMults", details[0].saveMults);
    for (const detail of details) {
      const document = fromUuidSync(detail.token) as TokenDocument.Implementation | null;
      if (document) this.#persisted.setRecordFacts(document, { uncannyDodge: detail.uncannyDodge || undefined, uncannyDodgeIcon: detail.uncannyDodgeIcon || undefined });
    }
    return { "system.targets": descriptors };
  }

  /**
   * Each target's descriptor with midi's detail for the damage tray (save results and multipliers, uncanny dodge), which
   * DamageApplicationElementMidi.getTargetOptions reads back into `options.midi` (#targetsUpdate stores it)
   * @param targets the tokens to describe
   */
  buildMidiTargetDescriptors(targets: TokenDocument.Implementation[]): CombinedTargetDescriptor[] {
    const saves = new Set(this.saves.uuids);
    const semiSuperSavers = new Set(this.semiSuperSavers.uuids);
    const superSavers = new Set(this.superSavers.uuids);
    const existing = this.targetDescriptors;
    const saveMults = this.damageSaveMultipliers();
    return targets.map(t => {
      // What the damage calculation used, if it has run; the live flag is transient for reactions.
      const applied = t.uuid ? this.midiTargetDetail?.[t.uuid] : undefined;
      const uncannyDodge = applied
        ? !!applied.uncannyDodge
        : !!this.activity?.attack && midiFlagOn(t.actor, "uncanny-dodge", createConditionData({ workflow: this, target: t, actor: t.actor }));
      const uncannyDodgeIcon = applied?.uncannyDodgeIcon as string | undefined;
      // The card's entry keeps what was recorded at roll time; midi's own detail is always recomputed.
      const recorded = getTargetDescriptor(t.actor?.uuid ?? "", existing);
      return {
        name: t.name,
        img: t.actor?.img as string,
        actor: t.actor?.uuid ?? "",
        token: t.uuid,
        ac: recorded ? recorded.ac : (hasCoverTotal(t.actor, this.token, this.activity) ? null : t?.actor?.system.attributes.ac.value as number),
        saved: !!t.uuid && saves.has(t.uuid),
        semiSuperSaver: !!t.uuid && semiSuperSavers.has(t.uuid),
        superSaver: !!t.uuid && superSavers.has(t.uuid),
        saveMults,
        uncannyDodge,
        uncannyDodgeIcon
      } as CombinedTargetDescriptor;
    });
  }

  get chatRolls(): Roll[] {
    let messageRolls: Roll[] = [];
    if (this.attackRoll) messageRolls.push(this.attackRoll);
    if (this.utilityRoll) messageRolls.push(this.utilityRoll);
    // Damage a damage message holds is the message's: the card keeps only damage not in one yet
    const held = this.#damageKeysInMessages();
    if (this.damageRolls && !held.has("activity")) messageRolls.push(...this.damageRolls);
    if (this.bonusDamageRolls) messageRolls.push(...this.bonusDamageRolls.filter(roll => {
      const contribution = foundry.utils.getProperty(roll, `options.${MODULE_ID}.contribution.key`);
      return !held.has(typeof contribution === "string" ? contribution : "bonus");
    }));
    if (this.otherDamageRolls && !held.has("other")) messageRolls.push(...this.otherDamageRolls);
    /*
     * Saves go last so `rolls[0]` keeps meaning what it did to anything still indexing it. Only those the card's own
     * save and check messages don't hold: another module's, or one midi changed.
     */
    const saves = Object.values(this.tokenSaves ?? {});
    if (saves.length) {
      const card = this.itemCardUuid ? fromUuidSync(this.itemCardUuid) as Dnd5eChatMessage | null : null;
      const linked = [...(card?.getAssociatedRolls?.("save") ?? []), ...(card?.getAssociatedRolls?.("check") ?? [])];
      for (const roll of saves) if (this.#keepsSaveRoll(roll, linked)) messageRolls.push(roll);
    }
    return messageRolls;
  }

  /**
   * A save roll goes on the card unless the card's linked save or check message for its token has it (dnd5e's own
   * save rolls, midi's or from the card's buttons). Other modules' are kept: their messages may not last.
   */
  #keepsSaveRoll(roll: Roll, linked: ChatMessage.Implementation[]): boolean {
    if (foundry.utils.getProperty(roll, `options.${MODULE_ID}.external`)) return true;
    const tokenId = String(foundry.utils.getProperty(roll, `options.${MODULE_ID}.targetUuid`) ?? "").split(".").pop();
    return !linked.some(message => message.speaker?.token === tokenId && message.rolls?.[0]?.total === roll.total);
  }

  /** A friendly target's automatic pass or fail roll, null when it rolls normally */
  protected getFriendlyTargetRoll(
    saveDetails: { isFriendly: boolean }
  ): Promise<Roll> | null {
    if (!saveDetails.isFriendly) return null;
    const dc = this.saveActivity?.save?.dc.value ?? this.saveActivity?.check?.dc.value ?? undefined;
    if (this.activity.friendlySave === "friendlyFail") return fixedD20Roll(-1, { dc, success: false });
    if (this.activity.friendlySave === "friendlySuccess") return fixedD20Roll(99, { dc, success: true });

    return null;
  }

  /** A target's portrait image (player portrait preference, video thumbnails) */
  protected async getTargetPortraitImage(target: TokenOrDocument): Promise<string> {
    const document = tokenFor(target);
    return document ? tokenPortrait(document) : target.actor?.img ?? "";
  }

  /**
   * Build and store a target's save display entry (advantage, cover, roll HTML). `totalCover`: an automatic save,
   * shown as ∞.
   */
  protected async buildSaveDisplayEntry(
    target: TokenOrDocument,
    saveRoll: Roll,
    saved: boolean,
    rollDC: number | undefined,
    totalCover = false,
  ): Promise<void> {
    const saveRollTotal = totalCover ? Infinity : (saveRoll.total ?? 0);

    const img = await this.getTargetPortraitImage(target);
    const isPlayerOwned = target.actor?.hasPlayerOwner ?? false;

    let rollHTML = await renderSaveRollHTML(saveRoll);
    //@ts-expect-error midiChosenId is a custom roll option
    const midiChosenId: string | undefined = saveRoll.options?.midiChosenId;
    const targetDocUuid = tokenFor(target)?.uuid ?? "none";

    // Tagged so the roll can be found on the card: saves are per target, and the uuid is the only way back
    foundry.utils.setProperty(saveRoll, `options.${MODULE_ID}.rollType`, "save");
    foundry.utils.setProperty(saveRoll, `options.${MODULE_ID}.targetUuid`, targetDocUuid);

    const saveDetails = this.targetSaveDetails?.[targetDocUuid];
    // tokenSaves reads it from here
    if (saveDetails) saveDetails.saveRoll = saveRoll;

    // The chosen ability/skill/tool's tracker, rebuilt when socketlib transfer left a plain object
    let chosenTracker: RollModifierTracker | undefined;
    if (midiChosenId && saveDetails?.advantageByChoice) {
      const chosenData = saveDetails.advantageByChoice[midiChosenId];
      if (chosenData?.tracker) {
        if (chosenData.tracker instanceof RollModifierTracker) {
          chosenTracker = chosenData.tracker;
        } else {
          chosenTracker = new RollModifierTracker();
          chosenTracker.restore(chosenData.tracker);
          chosenData.tracker = chosenTracker;
        }
      }
    }
    const advMode = chosenTracker ?? saveDetails?.modifierTracker;
    // Keys held when the creature's own roll was asked for change it after the tracker was built: name them.
    if (saveDetails?.heldModifiers) advMode?.reconcileWithRoll(saveRoll?.options?.advantageMode, false);
    // @ts-expect-error CONFIG.Dice.D20Roll not typed
    const ADV_MODE: { DISADVANTAGE: number, NORMAL: number, ADVANTAGE: number } = CONFIG.Dice.D20Roll.ADV_MODE;
    const mode = saveRoll?.options?.advantageMode ?? termsAdvantageMode(saveRoll) ?? advMode?.advantageMode ?? ADV_MODE.NORMAL;
    const title = getAdvantageModeTitle(mode);
    const attributionTooltip = await renderAttributionTooltip(advMode?.attribution ?? {}, title);

    // The cover the save was rolled with: the use's (lib/saveCover.ts), else the cover status dnd5e put in it
    const statusSaveCover: number = target.actor?.system?.attributes?.ac?.cover ?? 0;
    const useCover = foundry.utils.getProperty(saveRoll, `options.${MODULE_ID}.saveCover`);
    const totalSaveCover = totalCover ? TOTAL_COVER : typeof useCover === "number" ? useCover : statusSaveCover;
    let coverLabel: string | undefined;
    if (totalSaveCover >= TOTAL_COVER) coverLabel = "systems/dnd5e/icons/svg/statuses/cover-total.svg";
    else if (totalSaveCover >= THREE_QUARTERS_COVER) coverLabel = "systems/dnd5e/icons/svg/statuses/cover-three-quarters.svg";
    else if (totalSaveCover >= HALF_COVER) coverLabel = "systems/dnd5e/icons/svg/statuses/cover-half.svg";
    const targetDocument = tokenFor(target);
    if (targetDocument) this.#persisted.setRecordFacts(targetDocument, {
      saveTotal: isFinite(saveRollTotal) ? saveRollTotal : null,
      saveCover: totalSaveCover >= TOTAL_COVER ? "total" : totalSaveCover >= THREE_QUARTERS_COVER ? "threeQuarters" : totalSaveCover >= HALF_COVER ? "half" : undefined,
      saveCoverAuto: totalCover || undefined,
      saveCoverPending: null,
      saveMode: mode || null,
      saveAttribution: advMode?.attribution && !foundry.utils.isEmpty(advMode.attribution) ? attributionTriples(advMode.attribution) : undefined
    });

    // "15 = 1d20(12) + 3 vs DC 14"
    let saveTooltip: string | undefined;
    if (rollDC !== undefined) {
      if (!isFinite(saveRollTotal)) {
        saveTooltip = `∞ vs DC ${rollDC}`;
      } else {
        const resultString = saveRoll.result;
        if (resultString && resultString !== String(saveRollTotal)) {
          saveTooltip = `${saveRollTotal} = ${resultString} vs DC ${rollDC}`;
        } else {
          saveTooltip = `${saveRollTotal} vs DC ${rollDC}`;
        }
      }
    }

    this.saveDisplayData?.push({
      gmName: getTokenName(target),
      img,
      targetClass: isPlayerOwned ? "midi-qol-player-target" : "midi-qol-npc-target",
      target: hookTarget(target),
      saveSymbol: (rollDC === null) ? "" : (
        ((target.actor as Actor).hasPlayerOwner ? "" : "midi-qol-npc-save-symbol")
        + " midi-qol-save-symbol "
        + (saved ? "fa-check" : "fa-xmark")),
      saveTotalClass: target.actor?.hasPlayerOwner ? "" : "midi-qol-npc-save-total",
      saveToolTipClass: target.actor?.hasPlayerOwner ? "" : "midi-qol-npc-save-tooltip",
      rollTotal: isFinite(saveRollTotal) ? String(saveRollTotal) : "∞",
      rollDetail: "",
      rollHTML,
      id: target.id ?? "",
      modifierTracker: saveDetails?.modifierTracker,
      attributionTooltip: foundry.utils.escapeHTML(attributionTooltip),  // for data-tooltip-html
      hasAttribution: Object.keys(advMode?.attribution ?? {}).length > 0,
      coverLabel,
      saveTooltip,
      saveClass: (rollDC === null) ? "" : (saved ? "success" : "failure"),
    });
  }

  /**
   * Who rolls a target's save, and the adapter the settings name to ask for it (rollRequests: a module's adapter may
   * claim it first; none: midi's automatic roll). The setting is the players', or the GM's for a linked or an unlinked
   * NPC. `simulate` turns off the roll modules and the GM's prompt.
   */
  protected determineTargetRollSettings(target: TokenOrDocument, simulate: boolean
  ): { player: User | undefined, showRollDialog: boolean, GMprompt: string, adapter: string | undefined } {
    return rollSettingsFor(target, simulate);
  }

  /**
   * The extra cover bonus to a DEX save: dnd5e already adds status cover (prepareAbilities), so only module cover
   * above it.
   */
  protected async calculateCoverSaveBonus(
    target: TokenOrDocument,
    rollAbility: string | undefined | null,
    templateCoverOrigin?: { x: number, y: number, elevation?: number }
  ): Promise<number> {
    if (!this.item || !this.activityHasSave || rollAbility !== "dex") {
      return 0;
    }

    const targetActor = target.actor;
    let statusCoverBonus: number = targetActor?.system?.attributes?.ac?.cover ?? 0;
    if (hasCoverTotal(targetActor, this.token, this.activity)) statusCoverBonus = TOTAL_COVER;

    let moduleCoverBonus = 0;

    // Cover origin: coverOrigin > the area's region > caster token
    let position: { x: number, y: number } | undefined;
    let originElevation: number = this.token ? tokenSourceElevation(this.token) : 0;

    if (this.workflowOptions.coverOrigin) {
      position = { x: this.workflowOptions.coverOrigin.x, y: this.workflowOptions.coverOrigin.y };
      originElevation = this.workflowOptions.coverOrigin.elevation ?? originElevation;
    } else if (templateCoverOrigin) {
      position = { x: templateCoverOrigin.x, y: templateCoverOrigin.y };
      originElevation = templateCoverOrigin.elevation ?? originElevation;
    }

    if (position) {
      // From a point (coverOrigin, the template's origin): the cover provider measures from it, the caster making it
      moduleCoverBonus = computeCoverBonus(this.token, target, this.activity, { origin: { x: position.x, y: position.y, elevation: originElevation } });
    } else if (this.token) {
      moduleCoverBonus = computeCoverBonus(this.token, target, this.activity);
    }
    // An entry's cover for the target counts as at least that much; cover the use's entries ignore is none (status too)
    const entryCover = entryCoverFor(this, tokenFor(target));
    if (entryCover?.level) moduleCoverBonus = Math.max(moduleCoverBonus, coverAnswer(entryCover.level).bonus);
    const effectiveCoverBonus = Math.max(moduleCoverBonus, statusCoverBonus);
    if (entryCover?.ignore?.includes(coverLevelFor(effectiveCoverBonus))) return -statusCoverBonus;

    // Spell Sniper ignores 1/2 3/4 cover for ranged spell attacks
    if (this.activity.actionType === "rsak" && this.actor.flags?.dnd5e?.spellSniper && effectiveCoverBonus !== TOTAL_COVER) {
      // dnd5e already added status cover: negate it
      return -statusCoverBonus;
    }
    if (effectiveCoverBonus === TOTAL_COVER) {
      if (this.activity.midiProperties?.ignoreFullCover) {
        return Math.max(THREE_QUARTERS_COVER - statusCoverBonus, 0);
      }
      return TOTAL_COVER;
    }
    return Math.max(moduleCoverBonus - statusCoverBonus, 0);
  }

  /** Whether a save roll is a critical or a fumble; `fallbackTotal` when its dice can't be read */
  protected determineCriticalOrFumble(saveRoll: Roll | undefined, fallbackTotal: number): { isCritical: boolean; isFumble: boolean } {
    if (!saveRoll?.terms) {
      return { isCritical: false, isFumble: false };
    }
    const dterm = saveRoll.terms[0] as foundry.dice.terms.DiceTerm;
    // The value the die counts as, except under midi's auto-success/fail, which force the result without a natural
    // crit/fumble: the face decides, and an auto-fail is never critical nor an auto-success a fumble (as for attacks).
    // @ts-expect-error midiAutoResult is a custom roll option
    const autoResult: "fail" | "success" | undefined = saveRoll.options?.midiAutoResult;
    const diceRoll = activeDiceTotal(dterm, !autoResult) ?? fallbackTotal;
    // dnd5e's D20Die holds the thresholds; another die (e.g. Custom D&D 5e's 3d6) brings its own.
    //@ts-expect-error no dnd5e-types
    const isFumble = autoResult !== "success" && diceRoll <= (dterm.options?.criticalFailure ?? dterm.options?.fumble ?? 1);
    //@ts-expect-error no dnd5e-types
    const isCritical = autoResult !== "fail" && diceRoll >= (dterm.options?.criticalSuccess ?? dterm.options?.critical ?? 20);
    return { isCritical, isFumble };
  }

  /** The save activity's roll type, roll method and its abilities, skills or tools */
  protected determineRollTypeAndAction(): {
    rollAction: ((config?: AnyObject, dialog?: AnyObject, message?: AnyObject) => Promise<Roll[] | null>) | undefined;
    rollType: string | undefined;
    rollAbilities: string[];
    rollSkills: string[];
    rollTools: string[];
    flagRollType: string | undefined;
  } {
    let rollAction: ((config?: AnyObject, dialog?: AnyObject, message?: AnyObject) => Promise<Roll[] | null>) | undefined;
    let rollType: string | undefined;
    let rollAbilities: string[] = [];
    let rollSkills: string[] = [];
    let rollTools: string[] = [];
    let flagRollType: string | undefined;

    if (this.saveActivity?.save) {
      rollType = "save";
      flagRollType = "save";
      if (this.saveActivity.save.ability instanceof Set) {
        rollAbilities = Array.from(this.saveActivity.save.ability);
      }
      else {
        const ability = this.saveActivity.save.ability;
        if (ability) rollAbilities = [ability];
      }
      // @ts-expect-error no dnd5e-types
      rollAction = CONFIG.Actor.documentClass.prototype.rollSavingThrow;
    } else if (this.saveActivity?.check) {
      const associatedArray = Array.from(this.saveActivity.check.associated);
      if (associatedArray.length === 0 && this.item.type === "tool") {
        const baseItem = this.item.system.type.baseItem;
        if (baseItem) associatedArray.push(baseItem);
      }
      if (associatedArray.length === 0) {
        rollType = "check";
        const ability = this.saveActivity.check.ability;
        if (ability) rollAbilities = [ability];
        // @ts-expect-error no dnd5e-types
        rollAction = CONFIG.Actor.documentClass.prototype.rollAbilityCheck;
        flagRollType = "check";
      } else {
        const skills = associatedArray.filter(id => !!GameSystemConfig.skills[id]);

        if (skills.length > 0 && skills.length === associatedArray.length) {
          rollType = "skill";
          rollSkills = skills;
          const ability = this.saveActivity?.getAbility?.(skills[0]);
          if (ability) rollAbilities = [ability];
          flagRollType = "skill";
          // @ts-expect-error no dnd5e-types
          rollAction = CONFIG.Actor.documentClass.prototype.rollSkill;
        } else if (skills.length === 0) {
          // @ts-expect-error no dnd5e-types
          rollAction = CONFIG.Actor.documentClass.prototype.rollToolCheck;
          rollType = "tool";
          rollTools = associatedArray;
          const ability = this.saveActivity?.getAbility?.(associatedArray[0]);
          if (ability) rollAbilities = [ability];
          flagRollType = "tool";
        } else {
          // Mixed skills/tools — take first entry
          const first = associatedArray[0];
          if (GameSystemConfig.skills[first]) {
            rollType = "skill";
            rollSkills = [first];
            const ability = this.saveActivity?.getAbility?.(first);
            if (ability) rollAbilities = [ability];
            flagRollType = "skill";
            // @ts-expect-error no dnd5e-types
            rollAction = CONFIG.Actor.documentClass.prototype.rollSkill;
          } else {
            // @ts-expect-error no dnd5e-types
            rollAction = CONFIG.Actor.documentClass.prototype.rollToolCheck;
            rollType = "tool";
            rollTools = [first];
            const ability = this.saveActivity?.getAbility?.(first);
            if (ability) rollAbilities = [ability];
            flagRollType = "tool";
          }
        }
      }
    }

    return { rollAction, rollType, rollAbilities, rollSkills, rollTools, flagRollType };
  }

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
  createPlayerChatSaveRequest(
    target: TokenOrDocument,
    player: User,
    saveDetails: AnyMutableObject,
    rollType: string,
    rollAbilities: string[],
    rollSkills: string[],
    rollTools: string[],
    rollDC: number | undefined,
    showRoll: boolean,
    GMprompt: string,
    isMagicSave: boolean,
    rollAction: Function
  ): { promise: Promise<Roll[] | Roll | null>, requestCard: Promise<ChatMessage | undefined> | undefined } {
    const saveDisplay = saveDisplayLevel();
    const { key: requestId, promise, waiting } = this.pendingSaves.wait(target, { rollType, abilities: rollAbilities, skills: rollSkills, tools: rollTools });
    {
      if (configSettings.playerSaveTimeout > 0) {
        setTimeout(async () => {
          // Taken: a late roll by the player doesn't answer it meanwhile
          const resolve = waiting() ? this.pendingSaves.take(requestId) : undefined;
          if (resolve) {
            // The DC goes on the roll so dnd5e can tell success from failure; who sees it is decided when the card is shown.
            const displayOptions = { fastForward: true, chatMessage: showRoll, showTargetDC: true };
            // A player's client rolls only its own creatures: another player's save is made by a GM, as the player's
            // roll would have been (its mode, its whispers); with no GM connected, here without prompts.
            const owned = !!target.actor?.isOwner;
            if (!game.user?.isGM && (saveDisplay === "dice" || !owned) && preferredActiveGM()) {
              resolve(await unTimedExecuteAsGM("rollAbility", {
                saveDetails, displayOptions: { ...displayOptions, rollMode: this.playerSaveMessageMode(), forUserId: player.id }
              }));
            } else {
              // Timed out: patching.ts picks the best of several choices
              resolve(await rollAbility({ saveDetails: saveDetails as SaveDetails, displayOptions: { ...displayOptions, unattended: !owned } }) as Roll[] | Roll | null);
            }
          }
        }, (configSettings.playerSaveTimeout || 1) * 1000);
      }
    }

    const requestCard = requestPCSave(
      rollAbilities[0] ?? "",
      rollType,
      player.id!,
      target.actor,
      {
        flavor: this.item.name ?? "",
        requestId,
        GMprompt,
        isMagicSave: !!isMagicSave,
        rollAbilities,
        rollSkills,
        rollTools,
        saveDetails: saveDetails as pcSaveOptions["saveDetails"]
      }
    );

    return { promise, requestCard };
  }

  /** A save's message mode with no player rolling it: the activity's own, else by the save display */
  defaultSaveMessageMode(): string {
    if ((this.activity.midiProperties?.rollMode ?? "default") !== "default") return toMessageMode(this.activity.midiProperties!.rollMode);
    return saveDisplayLevel() === "gm" ? "gm" : "public";
  }

  /** The message mode of a player's own save roll: the activity's own, else by Player roll saves */
  playerSaveMessageMode(): string {
    if ((this.activity.midiProperties?.rollMode ?? "default") !== "default") return this.defaultSaveMessageMode();
    switch (configSettings.playerRollSaves) {
      case "noneDialogPublic":
      case "nonePublic": return "public";
      case "noneDialogPrivate":
      case "none": return "gm";
      case "noneDialogSelf": return "self";
      case "noneDialogBlind": return "blind";
      default: return this.defaultSaveMessageMode();
    }
  }

  /**
   * A save rolled by its owner, a GM or this user
   * @param target the target that saves
   * @param saveDetails the target's save details
   * @param whisper not used
   * @param showRoll whether the roll gets a chat message; always for an active player's roll
   * @param showRollDialog whether the roller gets the roll dialog
   * @param simulate fast-forwards the roll
   */
  createStandardSaveRoll(
    target: TokenOrDocument,
    saveDetails: SaveDetails,
    whisper: boolean,
    showRoll: boolean,
    showRollDialog: boolean,
    simulate: boolean
  ): Promise<Roll[] | Roll | null> {
    const { rollType, rollAbilities = [] } = saveDetails;
    if (rollType === "save" && rollAbilities.length === 0) {
      console.warn(`midi-qol | createStandardSaveRoll called with rollType=save but no abilities`);
      return Promise.resolve(null);
    }
    let owner = playerFor(target);
    if (!owner?.isGM && owner?.active) showRoll = true; // player save rolls are always shown
    if (!owner?.active) owner = answererFor(target);
    if (!owner) owner = game.user;

    let rollMode = owner?.isGM ? this.defaultSaveMessageMode() : this.playerSaveMessageMode();

    // An NPC's save message is kept to the GM when players don't see this card's challenge, as its row in midi's saves
    // section isn't shown to them. Respect an explicit activity rollMode.
    if ((this.activity.midiProperties?.rollMode ?? "default") === "default"
      && !target.actor?.hasPlayerOwner
      && !challengeVisibleToPlayers(this.actor)
      && ["public", "ic"].includes(rollMode)) {
      rollMode = "gm";
    }

    // The DC goes on the roll so dnd5e can tell success from failure; who sees it is decided when the card is shown.
    const showTargetDC = true;
    const data = { saveDetails, displayOptions: { fastForward: simulate || !showRollDialog, chatMessage: showRoll, rollMode, showTargetDC } };
    if (!owner || owner.isSelf) return rollAbility(data) as Promise<Roll[] | Roll | null>;
    // Another client: through the request core. A player's roll has the player save deadline; a GM's (an NPC's save,
    // rolled there without asking anyone) has none, so the GM needn't claim it before rolling. On time-out, disconnect
    // or error it is rolled here without prompts, so a GM leaving doesn't fail every target's save.
    const what = [...rollAbilities, ...(saveDetails.rollSkills ?? []), ...(saveDetails.rollTools ?? [])].map(key => String(key).toUpperCase()).join("/");
    return askUser<Roll[] | Roll | null>(owner, {
      owner: this,
      type: SAVE_REQUEST,
      data,
      kind: rollType === "save" ? "save" : "check",
      actorUuid: target.actor?.uuid ?? undefined,
      tokenUuid: tokenFor(target)?.uuid ?? undefined,
      label: i18nFormat("midi-qol.PlayerWaits.SaveLabel", {
        what, type: i18n(rollType === "save" ? "DND5E.SavingThrow" : "DND5E.AbilityCheck"), item: this.item?.name ?? ""
      }),
      timeoutMs: owner.isGM ? 0 : (configSettings.playerSaveTimeout ?? 0) * 1000,
      fallback: async () => await rollAbility({ ...data, displayOptions: { ...data.displayOptions, fastForward: true, unattended: !target.actor?.isOwner } }) as Roll[] | Roll | null
    }).settled.then(settled => settled.value, async err => {
      TroubleShooter.recordError(err, `${this.workflowName} | save for ${target.name} could not be made`);
      return [await fixedD20Roll(-1, { dc: saveDetails.rollDC, success: false })];
    });
  }

  /**
   * What the GM can answer a player's save with from the player list: rolled for them (normal, with advantage or
   * disadvantage), or on the GM's screen; shown as the player's own roll would have been (their roll mode; private and
   * self whispered to them, blind not). Both the chat-card path and askPlayerSave offer these.
   * @param saveDetails the target's save details
   * @param player the player the save is rolled for
   * @param showRoll whether the roll gets a chat message
   */
  gmSaveChoices(saveDetails: SaveDetails, player: User, showRoll: boolean): Record<"roll" | "advantage" | "disadvantage" | "gmRoll", WaitChoiceSpec<Roll[] | Roll | null>> {
    return gmRollChoices<Roll[] | Roll | null>((fastForward, mode) => unTimedExecuteAsGM("rollAbility", {
      saveDetails: mode ? { ...saveDetails, advantage: mode === "advantage", disadvantage: mode === "disadvantage" } : saveDetails,
      displayOptions: { fastForward, chatMessage: showRoll, rollMode: this.playerSaveMessageMode(), showTargetDC: true, forUserId: player.id }
    }));
  }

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
  askPlayerSave(target: TokenOrDocument, player: User.Implementation, saveDetails: SaveDetails,
    rollInfo: QueueSaveRollOptions["rollInfo"], displayOptions: QueueSaveRollOptions["displayOptions"]): Promise<Roll[] | Roll | null> {
    const rollMode = this.playerSaveMessageMode();
    const rollFor = (fastForward: boolean, mode?: "advantage" | "disadvantage", unattended?: boolean) => ({
      saveDetails: mode ? { ...saveDetails, advantage: mode === "advantage", disadvantage: mode === "disadvantage" } : saveDetails,
      displayOptions: { fastForward, chatMessage: displayOptions.showRoll, rollMode, showTargetDC: true, forUserId: player.id!, unattended }
    });
    const withoutPlayer = async (): Promise<Roll[] | Roll | null> => {
      if (target.actor?.isOwner) return await rollAbility(rollFor(true)) as Roll[] | Roll | null;
      if (preferredActiveGM()) return unTimedExecuteAsGM("rollAbility", rollFor(true));
      return await rollAbility(rollFor(true, undefined, true)) as Roll[] | Roll | null;
    };
    const what = [...rollInfo.abilities, ...rollInfo.skills, ...rollInfo.tools].map(key => key.toUpperCase()).join("/");
    return askUser<Roll[] | Roll | null>(player, {
      owner: this,
      type: SAVE_REQUEST,
      data: { saveDetails, displayOptions: { fastForward: displayOptions.simulate || !displayOptions.showRollDialog, chatMessage: true, rollMode, showTargetDC: true } },
      kind: rollInfo.type === "save" ? "save" : "check",
      actorUuid: target.actor?.uuid ?? undefined,
      tokenUuid: tokenFor(target)?.uuid ?? undefined,
      label: i18nFormat("midi-qol.PlayerWaits.SaveLabel", {
        what, type: i18n(rollInfo.type === "save" ? "DND5E.SavingThrow" : "DND5E.AbilityCheck"), item: this.item?.name ?? ""
      }),
      timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000,
      fallback: withoutPlayer,
      gmChoices: this.gmSaveChoices(saveDetails, player, displayOptions.showRoll)
    }).settled.then(settled => settled.value, async err => {
      // Nobody could make the save (the player's answer and the save made without them both failed): it fails, as the
      // other save paths' unanswered requests do, rather than failing every target's save
      TroubleShooter.recordError(err, `${this.workflowName} | save for ${target.name} could not be made`);
      return [await fixedD20Roll(-1, { dc: saveDetails.rollDC, success: false })];
    });
  }

  /**
   * One target's save result: whether it saved, its bonuses and reactions, the save sets
   * @param target the target that rolled
   * @param result the target's save rolls; the first may be replaced
   * @param context the DC, ability and roll type, the template for cover, and the batch's reaction ticket and turn order
   */
  async processTargetSaveResult(
    target: TokenOrDocument,
    result: Roll[],
    context: ProcessTargetSaveContext
  ): Promise<void> {
    const { rollDC, rollAbility, rollType, D20Roll } = context;

    let saveRollTotal = result.reduce((acc, r) => acc + r.total!, 0);
    let saveRolls = result;
    let { isFumble, isCritical } = this.determineCriticalOrFumble(saveRolls[0], saveRollTotal);
    // Cover is a part of the roll already (lib/saveCover.ts); total cover is no bonus: the save succeeds
    const totalCover = this.saveCoverBonuses?.[tokenFor(target)?.uuid ?? ""] === TOTAL_COVER;

    // The DC as the roll left it (something may have changed it)
    let resultDC = rollDC ?? 0;
    // @ts-expect-error no dnd5e-types
    if (Number.isNumeric(result[0]?.options.target)) resultDC = result[0]!.options.target;
    // Judged again whenever the roll changes: total cover saves; a roll whose result was decided outright
    // (options.success: a bonus's "succeed instead" such as Legendary Resistance) keeps it; else a saveOutcome
    // contributor's answer (critical saves, Sculpt Spells), else its total against the DC
    const judged = (rolls: Roll[], total: number) => {
      if (totalCover) return true;
      const decided = (rolls[0]?.options as { success?: unknown } | undefined)?.success;
      if (typeof decided === "boolean") return decided;
      const answer = saveOutcomeAnswer({ total, dc: resultDC, critical: !!isCritical, fumble: !!isFumble, actor: target.actor ?? undefined, target: tokenFor(target), workflow: this });
      if (answer?.saver === "super") this.superSavers = this.superSavers.add(target);
      else if (answer?.saver === "semi") this.semiSuperSavers = this.semiSuperSavers.add(target);
      return answer?.success ?? total >= resultDC;
    };
    let saved = judged(saveRolls, saveRollTotal);

    this.updateSaveFailSets(target, saved);

    // saveSucceeded / saveFailed, sharing the reaction prompt
    const provokes = this.provokesReactions;
    // A failed save's bonuses go in the same request as its reactions, answered on the player's client
    // (bonuses first, the save re-checked, the reactions only if it still fails); the roll left them for this
    // (failBonusesWithReactions), as it does when its roller doesn't see the DC
    const failBonus = !saved && provokes ? await this.failedSaveBonusSpec(target, result, rollType ?? "", rollAbility ?? "", resultDC) : undefined;
    const answer = await targetEvent(this, tokenFor(target), saved ? "saveSucceeded" : "saveFailed", { total: saveRollTotal, dc: resultDC, saved, critical: isCritical, fumble: isFumble, roll: saveRolls[0] },
      provokes ? () => this.askReactionsStep(target, this.tokenUuid, this.attackRoll, saved ? "reactionsavesuccess" : "reactionsavefail",
        { workflow: this, activity: this.activity, item: this.item, ...(failBonus ? { failedSaveBonus: failBonus } : {}), ...(context.reactionTicket ? { reactionTicket: context.reactionTicket } : {}) }) : undefined);
    // Answered (or nothing to ask): the rest in target order
    context.reactionTicket?.settle();
    await context.order?.turn();
    let failBonusesAsked = false;
    // The save as its fail bonuses, or an entry's reroll, left it
    if (answer?.saveRoll) {
      if (failBonus) failBonusesAsked = true;
      saveRolls = [Roll.fromJSON(answer.saveRoll) as Roll, ...saveRolls.slice(1)];
      result[0] = saveRolls[0];
      saveRollTotal = saveRolls.reduce((acc, r) => acc + (r?.total ?? 0), 0);
      ({ isFumble, isCritical } = this.determineCriticalOrFumble(saveRolls[0], saveRollTotal));
      saved = judged(saveRolls, saveRollTotal);
      this.updateSaveFailSets(target, saved);
    }
    if (isCritical) this.criticalSaves = this.criticalSaves.add(target);

    // Target macros may change the roll
    const rollResults = await this.triggerTargetMacros(["isSave", "isSaveSuccess", "isSaveFailure"], new Set([target]), { saved }) as Record<string, Roll[]>;
    const newRolls = rollResults[tokenFor(target)?.uuid ?? ""];
    if (newRolls?.[0] instanceof Roll) {
      saveRolls = newRolls;
      saveRollTotal = newRolls.reduce((acc, r) => acc + (r?.total ?? 0), 0);
      ({ isFumble, isCritical } = this.determineCriticalOrFumble(saveRolls[0], saveRollTotal));
      saved = judged(saveRolls, saveRollTotal);
    }

    // @ts-expect-error no dnd5e-types
    if (!(result[0] instanceof D20Roll)) result[0] = D20Roll.fromRoll(result[0]);
    // Fail bonuses not asked with the reactions (reactions off for its player, a creature that can't react): asked on their own; a roll
    // that left them for the reactions (provokes) didn't ask them itself
    // @ts-expect-error no dnd5e-types
    if (!saved && !failBonusesAsked && (provokes || !Number.isNumeric(result[0].options.target))) {
      const failBonusResult = await this.applyFailedSaveBonuses(target, result, saveRolls, rollType ?? "", rollAbility ?? "");
      if (failBonusResult) {
        saveRolls = failBonusResult.saveRolls;
        saveRollTotal = failBonusResult.saveRollTotal;
        ({ isFumble, isCritical } = this.determineCriticalOrFumble(saveRolls[0], saveRollTotal));
        saved = judged(saveRolls, saveRollTotal);
      }
    }

    if (isFumble) this.fumbleSaves = this.fumbleSaves.add(target);
    if (isCritical) this.criticalSaves = this.criticalSaves.add(target);
    // Only the chosen ability, not every ability of the activity
    const saveAbilities = rollAbility ? new Set([rollAbility]) : this.saveActivity?.save?.ability;
    if (await this.checkSuperSaver(target, saveAbilities))
      this.superSavers = this.superSavers.add(target);
    if (await this.checkSemiSuperSaver(target, saveAbilities))
      this.semiSuperSavers = this.semiSuperSavers.add(target);

    this.updateSaveFailSets(target, saved);

    if (game.user?.isGM) log(`Ability save/check: ${target.name} rolled ${saveRollTotal} vs ${rollAbility} DC ${rollDC}`);
    await this.buildSaveDisplayEntry(target, saveRolls[0], saved, rollDC, totalCover);
  }

  /**
   * Put the target in saves or failedSaves
   * @param target the target that rolled
   * @param saved whether it saved
   */
  updateSaveFailSets(target: TokenOrDocument, saved: boolean): void {
    if (saved) {
      this.saves = this.saves.add(target);
      this.failedSaves.delete(target);
    } else {
      this.saves.delete(target);
      this.failedSaves = this.failedSaves.add(target);
    }
  }

  /** The use provokes reactions (an item or the use can turn them off) */
  get provokesReactions(): boolean {
    return !this.item?.flags?.[MODULE_ID]?.noProvokeReaction && !this.workflowOptions.noProvokeReaction;
  }

  /** Whether a failed save or check has bonuses on offer after the failure (fail flags, rollBonuses contributors) */
  async #failBonusesOffered(actor: Actor.Implementation, result: Roll, rollType: string, rollAbility: string): Promise<boolean> {
    return (await failBonusCandidates(actor, result, rollType, rollAbility)).length > 0;
  }

  /**
   * What a failed save's bonus part sends with its reactions, when it has fail bonuses on offer; none: the reactions alone
   * @param target the target that failed
   * @param result the target's save rolls; the first is sent
   * @param rollType the roll's type: save, check, skill or tool
   * @param rollAbility the ability rolled; none selects `fail.all`
   * @param dc the DC the roll failed against
   */
  async failedSaveBonusSpec(target: TokenOrDocument, result: Roll[], rollType: string, rollAbility: string, dc: number):
    Promise<{ result: string, rollType: string, selector: string, dc: number } | undefined> {
    if (!target.actor || !result[0] || !await this.#failBonusesOffered(target.actor, result[0], rollType, rollAbility)) return undefined;
    return { result: JSON.stringify(result[0].toJSON()), rollType, selector: `fail.${rollAbility || "all"}`, dc };
  }

  /**
   * Offer a failed save's fail bonuses (flags.midi-qol.optional.NAME.save.fail, rollBonuses contributors)
   * @param target the target that failed
   * @param result the target's save rolls; the first is offered the bonuses
   * @param saveRolls the save's rolls as they now stand; a copy with the new first roll is returned
   * @param rollType the roll's type: save, check, skill or tool
   * @param rollAbility the ability rolled; none selects `fail.all`
   */
  async applyFailedSaveBonuses(
    target: TokenOrDocument,
    result: Roll[],
    saveRolls: Roll[],
    rollType: string,
    rollAbility: string
  ): Promise<{ saveRolls: Roll[], saveRollTotal: number } | null> {
    if (!target.actor || !result[0] || !await this.#failBonusesOffered(target.actor, result[0], rollType, rollAbility)) return null;

    const owner = answererFor(target);
    if (!owner) return null;

    const selector = `fail.${rollAbility || "all"}`;
    let newRoll: Roll;
    if (owner?.isGM && game.user?.isGM) {
      newRoll = await bonusCheck(target.actor!, result[0], rollType, selector, { system: { origin: this.itemCardId } });
    } else {
      // Asked through the request core: its deadline, after which (or on the GM's "skip" from the player list, or a
      // disconnect) the roll stands
      newRoll = await askUser<Roll>(owner, {
        owner: this,
        type: BONUS_REQUEST,
        data: { actorUuid: (target.actor as Actor).uuid, result: JSON.stringify(result[0].toJSON()), rollType, selector },
        kind: "bonus", actorUuid: target.actor?.uuid ?? undefined, tokenUuid: tokenFor(target)?.uuid ?? undefined,
        label: i18nFormat("midi-qol.PlayerWaits.BonusLabel", { item: this.item?.name ?? "" }),
        timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000,
        fallback: () => result[0],
        gmChoices: { skip: () => result[0] }
      }).settled.then(settled => settled.value ?? result[0], () => result[0]);
    }

    const updatedSaveRolls = [...saveRolls];
    updatedSaveRolls[0] = Roll.fromJSON(JSON.stringify(newRoll)) as Roll<EmptyObject>;
    const saveRollTotal = updatedSaveRolls.reduce((acc, r) => acc + r.total!, 0);

    return { saveRolls: updatedSaveRolls, saveRollTotal };
  }

  /**
   * A target's SaveDetails, with magic resistance and advantage. Each choice's advantage (abilities, skills or tools) is in
   * advantageByChoice, the roll's own trackers: what changes them at preTargetSave reaches the roll.
   * @param target the target that saves
   * @param context the roll's DC, type, abilities, skills and tools, whether it is against magic, and the user's disposition
   */
  async buildSaveDetailsForTarget(
    target: TokenOrDocument,
    context: {
      rollDC: number | undefined;
      rollType: string | undefined;
      rollAbilities: string[];
      rollSkills: string[];
      rollTools: string[];
      flagRollType: string;
      isMagicSave: boolean;
      actorDisposition: number;
    }
  ): Promise<SaveDetails> {
    const { rollDC, rollType, isMagicSave, actorDisposition, rollAbilities, rollSkills, rollTools } = context;
    const targetDocument = tokenFor(target);

    const saveDetails: SaveDetails = {
      actorUuid: target.actor?.uuid ?? "",
      advantage: undefined,
      disadvantage: undefined,
      modifierTracker: undefined,
      isMagicSave: !!isMagicSave,
      isFriendly: targetDocument?.disposition === actorDisposition,
      isConcentrationCheck: undefined,
      rollDC: rollDC ?? 0,
      saveItemUuid: this.saveItem?.uuid ?? "",
      saveActivityUuid: this.saveActivity?.uuid,
      workflowId: this.id ?? "",
      itemCardUuid: this.itemCardUuid ?? "",
      workflowOptions: this.workflowOptions,
      rollType: rollType ?? "save",
      rollAbilities,
      rollSkills,
      rollTools,
      itemId: this.saveActivity?.item.id ?? "",
      failBonusesWithReactions: this.provokesReactions,
    };
    // A creature rolling its own check or save (Hide, Search) rolls it with the keys held when it was used.
    const event = this.rollOptions.event as AugmentedEvent | undefined;
    if (event && target.actor?.uuid === this.actor?.uuid)
      saveDetails.heldModifiers = eventModifiers(event);

    // Trackers (advantage and roll modifiers) for each choice the roll offers: abilities for a save or plain check,
    // else the skills or tools, each rolled with its ability.
    const isSkillOrTool = rollType === "skill" || rollType === "tool";
    const choiceIds = rollType === "skill" ? rollSkills : rollType === "tool" ? rollTools : rollAbilities;
    const checkAbility = this.saveActivity?.check?.ability || undefined;
    const abilityFor = isSkillOrTool ? checkActivityAbilities(this.saveActivity, target.actor) : undefined;
    const isConcentrationCheck = this.item.flags?.[MODULE_ID]?.isConcentrationCheck;
    // A concentration check's save also takes the concentration advantage flags.
    const preComputedMap = await buildPreComputedAdvantageMap(
      target.actor!,
      (rollType === "save" && isConcentrationCheck) ? "concentration" : rollType ?? "",
      choiceIds,
      { workflow: this, isMagicSave: !!isMagicSave },
      abilityFor
    );

    const defaultId = isSkillOrTool ? choiceIds[0] : (this.saveActivity!.save?.ability?.first() ?? checkAbility ?? "");
    const defaultData = preComputedMap[defaultId ?? ""];
    saveDetails.modifierTracker = defaultData?.tracker instanceof RollModifierTracker ? defaultData.tracker : undefined;
    saveDetails.advantage = defaultData?.hasAdvantage;
    saveDetails.disadvantage = defaultData?.hasDisadvantage;
    saveDetails.isConcentrationCheck = isConcentrationCheck;

    // A roll is one type, so one map covers its choices. Trackers go through socketlib as toJSON(); GMAction rebuilds them.
    // Always passed, one choice too: the roll uses these trackers, so a preTargetSave change to one (a suppressed
    // disadvantage) applies; otherwise the roll worked them out again from the flags
    saveDetails.advantageByChoice = preComputedMap;

    if (saveDetails.isFriendly && saveDetails.modifierTracker) {
      if (this.activity.friendlySave === "friendlyFail") {
        saveDetails.modifierTracker.addAttribution('FAIL', "friendlyFail", i18n("midi-qol.FriendlyAutoFail"));
      } else if (this.activity.friendlySave === "friendlySuccess") {
        saveDetails.modifierTracker.addAttribution('SUCCESS', "friendlySuccess", i18n("midi-qol.FriendlyAutoSuccess"));
      }
    }

    return saveDetails;
  }

  /**
   * Each result as a Roll[]
   * @param results each target's rolls: one roll, several, or none
   * @param D20Roll the class that rebuilds roll data that is not a Roll
   */
  normalizeRollResults(results: (Roll | Roll[] | null)[], D20Roll: typeof Roll): Roll[][] {
    const normalized: Roll[][] = [];
    for (let i = 0; i < results.length; i++) {
      const currResult = results[i];
      if (currResult instanceof Roll) {
        normalized[i] = [currResult];
      } else if (currResult instanceof Array) {
        normalized[i] = currResult.map(r => {
          if (!(r instanceof Roll)) {
            return D20Roll.fromJSON(JSON.stringify(r)) as Roll<EmptyObject>;
          }
          return r;
        });
      } else {
        normalized[i] = [];
      }
    }
    return normalized;
  }

  /** What a use this one triggers reads of it, as @trigger (TriggerFacts) */
  triggerFacts(): TriggerFacts {
    const options = this.attackRoll?.options as { ability?: string, mastery?: string } | undefined;
    const ability = options?.ability ?? (this.activity?.ability as string | undefined) ?? undefined;
    const abilities = (this.actor?.system as { abilities?: Record<string, { mod?: number }> } | undefined)?.abilities;
    return {
      ...(ability ? { ability } : {}), mod: (ability ? abilities?.[ability]?.mod : undefined) ?? 0,
      ...(this.activity ? { damageType: getActivityDefaultDamageType(this) } : {}),
      ...(options?.mastery ? { mastery: options.mastery } : {}),
      ...(this.attackRoll ? { attack: { total: this.attackRoll.total, critical: !!this.isCritical, fumble: !!this.isFumble } } : {}),
      item: { name: this.item?.name, uuid: this.item?.uuid, type: this.item?.type },
      activity: { name: this.activity?.name, uuid: this.activity?.uuid, type: this.activity?.type },
      actorUuid: this.actor?.uuid
    };
  }

  /**
   * A target's save as a roll request's target: who rolls it, the adapter the settings name, midi's advantage decision,
   * and what midi's own adapters need (`options.midi`)
   */
  protected saveRollTarget(target: TokenOrDocument, saveDetails: SaveDetails, rollInfo: QueueSaveRollOptions["rollInfo"],
    isMagicSave: boolean, whisper: boolean, simulate: boolean): RollTarget {
    const settings = this.determineTargetRollSettings(target, simulate);
    const midi: QueueSaveRollOptions = {
      target, saveDetails, rollInfo, isMagicSave,
      displayOptions: { whisper, showRoll: !simulate, showRollDialog: settings.showRollDialog, simulate },
      playerInfo: { player: settings.player, GMprompt: settings.GMprompt }
    };
    const mode = saveDetails.advantage && !saveDetails.disadvantage ? "advantage" : saveDetails.disadvantage && !saveDetails.advantage ? "disadvantage" : "normal";
    const byChoice = saveDetails.advantageByChoice;
    return { ...rollTargetFor(target, { player: simulate ? undefined : settings.player, adapter: settings.adapter }, mode, { midi }),
      ...(byChoice ? { modes: Object.fromEntries(Object.entries(byChoice).map(([choice, data]) => [choice, data.defaultButton])) } : {}) };
  }

  /** Where cover from the use's area is measured: its region's origin (a template's uuid read as its region's); none: from the caster */
  protected templateCoverOrigin(): { x: number, y: number, elevation: number } | undefined {
    if (!this.templateUuid) return undefined;
    const doc = fromUuidSync(this.templateUuid, { strict: false });
    const region = doc instanceof RegionDocument ? doc
      : doc instanceof MeasuredTemplateDocument && doc.id ? (doc.parent as Scene.Implementation | null)?.regions.get(doc.id) : undefined;
    return region ? regionCoverOrigin(region, this.activity) : undefined;
  }

  /** Each save target's calculated cover by token uuid, from before the saves were asked for (prepareSaveCover); unset between saves */
  saveCoverBonuses: Record<string, number> | undefined;

  /**
   * Each save target's effective cover (its cover status with what a cover module or an entry adds, none when the use
   * ignores cover), worked out before the saves are asked for: where it differs from the status, on the target's card
   * record, where the client that rolls the save finds it and makes it dnd5e's cover in the roll (lib/saveCover.ts).
   * Total cover is no value: the save succeeds (checkSaves).
   */
  async prepareSaveCover(): Promise<void> {
    const bonuses: Record<string, number> = this.saveCoverBonuses = {};
    if (!this.saveActivity) return;
    const { rollType, rollAbilities } = this.determineRollTypeAndAction();
    // Cover is for a Dexterity save: one of several abilities, it is added when Dexterity is the one rolled
    if (rollType !== "save" || !rollAbilities.includes("dex")) return;
    const origin = this.templateCoverOrigin();
    const hitSet = this.hitTargets.union(this.hitTargetsEC);
    for (const document of hitSet.documents) {
      const target: TokenOrDocument = hitSet.placeableOf(document) ?? document;
      if (!target.actor || !document.uuid) continue;
      // What it adds to, or takes from, the cover status dnd5e puts in the save
      const bonus = await this.calculateCoverSaveBonus(target, "dex", origin);
      if (!bonus) continue;
      const status: number = target.actor.system?.attributes?.ac?.cover ?? 0;
      const effective = bonus === TOTAL_COVER ? TOTAL_COVER : Math.max(0, status + bonus);
      bonuses[document.uuid] = effective;
      if (effective !== TOTAL_COVER) this.#persisted.setRecordFacts(document, { saveCoverPending: effective });
    }
  }

  /** The saves are over (rolled or not): no cover is left waiting for a roll */
  clearSaveCoverPending(): void {
    const bonuses = this.saveCoverBonuses;
    this.saveCoverBonuses = undefined;
    if (!bonuses) return;
    for (const document of this.hitTargets.union(this.hitTargetsEC).documents)
      if (document.uuid && document.uuid in bonuses && bonuses[document.uuid] !== TOTAL_COVER) this.#persisted.setRecordFacts(document, { saveCoverPending: null });
  }

  /**
   * Rolls the hit targets' saves: this.saves the ones that saved, this.failedSaves the rest
   * @param whisper the saves are not shown to everyone; passed to the save providers
   * @param simulate no roll modules, dialogs, GM prompt or roll messages; the card is not written first
   */
  async checkSaves(whisper = false, simulate = false) {
    // A use that doesn't display its save targets first works out the cover here
    if (!this.saveCoverBonuses) await this.prepareSaveCover();
    if (!simulate) await this.flushCardWrites();
    this.initSaveResults();
    this.targetSaveDetails = {};
    if (debugEnabled > 1) debug(`checkSaves: whisper ${whisper}  hit targets ${this.hitTargets}`)
    if (this.hitTargets.count <= 0 && this.hitTargetsEC.count <= 0) {
      this.saveDisplayFlavor = `<span>${i18n("midi-qol.noSaveTargets")}</span>`
      return;
    }

    if (!this.saveActivity) return;
    // Every hit target rolls, with a canvas token or not, as its Token when it has one: cover, reactions, hooks and target macros need it
    const hitSet = this.hitTargets.union(this.hitTargetsEC);
    let allHitTargets: TokenOrDocument[] = hitSet.documents.map(document => hitSet.placeableOf(document) ?? document);
    // The other activity's own save: only the targets its use condition matches roll it
    if (this.saveActivity === this.otherActivity && this.otherUseCondition) {
      await this.buildOtherDamageMatches();
      allHitTargets = allHitTargets.filter(target => this.otherDamageMatches?.has(target));
    }
    if (allHitTargets.length === 0) return;
    let rollDC = this.saveActivity?.save?.dc.value ?? this.saveActivity?.check?.dc.value;
    //@ts-expect-error
    const D20Roll = CONFIG.Dice.D20Roll as typeof Roll;

    this.saveDC = rollDC;
    const { rollAction, rollType, rollAbilities, rollSkills, rollTools, flagRollType } = this.determineRollTypeAndAction();
    if (!rollAction) return;

    // A check can be a plain d20 with no ability; a save can't
    if (rollType === "save" && rollAbilities.length === 0) {
      console.warn(`midi-qol | ${this.item.name} ${this.saveActivity?.name} has a save activity but no ability configured`);
      return;
    }

    // A magical effect (the 2024 rules): a spell's, a magic item's (dnd5e's Magical property), or one its activity marks magical
    const isMagicSave = !!((this.item.type as string) === "spell" || (this.item.system as { properties?: Set<string> }).properties?.has("mgc")
      || this.activity.midiProperties?.magicEffect);
    const rollInfo = { type: rollType ?? "save", abilities: rollAbilities, skills: rollSkills, tools: rollTools, action: rollAction };
    // Each target's save, asked of the rollRequests service once every target is set up; a friendly target's is fixed
    const targets: RollTarget[] = [];
    const fixed = new Map<string, Promise<Roll[] | Roll | null>>();
    const notAsked = new Set<TokenOrDocument>();
    try {
      let actorDisposition: number;
      if (this.token && this.token.document?.disposition !== undefined) actorDisposition = this.token.document.disposition;
      else { // no token: a guess
        actorDisposition = this.actor.type === "npc" ? -1 : 1;
      }

      for (let target of allHitTargets) {
        if (!target || !target?.actor) continue;
        // saveRequested, sharing the reaction prompt
        const provokes = !this.item.flags?.[MODULE_ID]?.noProvokeReaction && !this.workflowOptions.noProvokeReaction;
        await targetEvent(this, tokenFor(target), "saveRequested", { dc: rollDC, kind: rollType },
          provokes ? () => this.askReactionsStep(target, this.tokenUuid, this.attackRoll ?? new Roll(""), "reactionsave", { workflow: this, activity: this.activity, item: this.item }) : undefined);

        const saveDetails = await this.buildSaveDetailsForTarget(target, {
          rollDC, rollType, rollAbilities, rollSkills, rollTools, flagRollType: flagRollType ?? "", isMagicSave, actorDisposition
        });
        this.saveDetails = saveDetails;
        const targetUuid = tokenFor(target)?.uuid;
        if (targetUuid && this.targetSaveDetails) this.targetSaveDetails[targetUuid] = saveDetails;
        // preTargetSave: modules and target macros may change saveDetails/tracker before the roll. Every target, as its
        // Token, or its TokenDocument when it has none (another scene or level)
        const saver = tokenOf(tokenFor(target)) ?? tokenFor(target);
        await asyncHooksCallAll("midi-qol.preTargetSave", saver && hookTarget(saver), this, saveDetails);
        if (saver) await this.triggerTargetMacros(["preTargetSave"], new Set([saver]));
        // Cancelled there: dropped from the use, nobody asked (left out of the results below)
        const saverDocument = tokenFor(target);
        if (saverDocument && this.isDropped(saverDocument)) {
          notAsked.add(target);
          continue;
        }

        const friendly = this.getFriendlyTargetRoll(saveDetails as { isFriendly: boolean });
        // Total cover: the save succeeds, nobody is asked
        if (targetUuid && this.saveCoverBonuses?.[targetUuid] === TOTAL_COVER) fixed.set(saveTargetId(target), fixedD20Roll(99, { dc: rollDC, success: true }));
        else if (friendly) fixed.set(saveTargetId(target), friendly);
        // Every save gets a message, linked to the card; each viewer's "Summarize chat cards" decides whether it
        // shows in the log or folds into the card
        else targets.push(this.saveRollTarget(target, saveDetails, rollInfo, isMagicSave, whisper, simulate));
      }
    } catch (err) {
      TroubleShooter.recordError(err);
      console.warn(err)
    }
    if (notAsked.size) allHitTargets = allHitTargets.filter(target => !notAsked.has(target));
    if (!allHitTargets.length) return;

    // The rollRequests service asks each adapter once with its targets, listening for their answers until all are in
    const request: RollRequest = {
      id: this.id ?? foundry.utils.randomID(), kind: rollType ?? "save",
      choices: rollType === "skill" ? { skills: rollSkills } : rollType === "tool" ? { tools: rollTools } : { abilities: rollAbilities },
      ...(rollDC !== undefined ? { dc: rollDC } : {}),
      showDC: true, messageMode: whisper ? "gm" : "public", timeoutMs: 0,
      cause: { label: this.activity?.name ?? this.item?.name ?? "", activityUuid: this.activity?.uuid, itemUuid: this.item?.uuid ?? undefined, workflowId: this.id },
      tags: { magic: isMagicSave }, targets
    };
    const answered = new Map((await rollRequest(request, { workflow: this, autoRoll: workflowAutoRoll(this) })).map(result => [result.targetId, result]));
    // Undone while it waited: its saves were settled with no roll
    if (this.aborted) return;
    if ([...answered.values()].some(result => result.adapter === MIDI_ROLL_ADAPTERS.epic)) await busyWait(10);
    const saveTargets = allHitTargets.filter(target => !!target.actor);
    const rawResults = await Promise.all(saveTargets.map(target => fixed.get(saveTargetId(target))
      ?? Promise.resolve(answered.get(saveTargetId(target))?.rolls ?? null)));
    const results = this.normalizeRollResults(rawResults, D20Roll);
    this.saveResults = results.filter(r => !!r).flat();
    // Every target runs up to its reaction answer at once (the asks batched: one request per user, a section per
    // creature), then each finishes in target order
    const processContext = { rollDC, rollAbility: rollAbilities[0], rollType, D20Roll };
    const batch = new ReactionBatch(saveTargets.length, this);
    const turns: Promise<void>[] = [];
    const finishers: (() => void)[] = [];
    for (let k = 0; k < saveTargets.length; k++) turns.push(new Promise<void>(resolve => finishers.push(resolve)));
    const work: Promise<void>[] = [];
    let i = 0;
    for (let target of allHitTargets) {
      if (!target.actor) continue; // skipped when rolling too

      if (!results[i]?.[0] || results[i]?.[0]?.total === undefined) {
        const message = `Token ${target.name} could not roll save/check assuming 1`;
        error(message, target);
        TroubleShooter.recordError(new Error(message), message);
        results[i] = [await fixedD20Roll(1, { dc: rollDC })];
      }

      const tmpResult = results[i];
      const result = tmpResult instanceof Array ? tmpResult : [tmpResult];

      // The ability the roll chose
      //@ts-expect-error midiChosenId is a custom roll option
      const midiChosenId: string | undefined = result[0]?.options?.midiChosenId;
      if (midiChosenId) processContext.rollAbility = midiChosenId;

      const index = i;
      const ticket = batch.ticket();
      const order = { turn: () => index === 0 ? Promise.resolve() : turns[index - 1], done: () => finishers[index]() };
      work.push(this.processTargetSaveResult(target, result, { ...processContext, reactionTicket: ticket, order }).finally(() => {
        ticket.settle();
        order.done();
      }));
      i++;
    }
    await Promise.all(work);

    this.saveDisplayFlavor = await this.computeSaveDisplayFlavor(rollDC, rollType ?? "", { rollAbilities: rollAbilities ?? [], rollSkills: rollSkills ?? [], rollTools: rollTools ?? [] });
  }


  async computeSaveDisplayFlavor(rollDC: number | undefined, rollType: string, options: { rollAbilities: string[], rollSkills: string[], rollTools: string[] }): Promise<string> {
    const { rollAbilities, rollSkills, rollTools } = options;
    const plural = this.hitTargets.union(this.hitTargetsEC).documents.length > 1;
    const dcWord = i18n("DND5E.AbbreviationDC");
    const DCString = (rollDC ?? -1) === -1 ? "" : `${dcWord === "DND5E.AbbreviationDC" ? "DC" : dcWord} ${rollDC}`;
    const dcLabel = `<label class="midi-qol-saveDC">${DCString}</label>`;
    const abilityLabel = (ability: string): string => configLabel("ability", ability);
    let names: string[];
    let suffix = "";
    if (rollType === "save") {
      names = rollAbilities.map(abilityLabel);
      suffix = ` ${i18n(plural ? "midi-qol.saving-throws" : "midi-qol.saving-throw")}`;
    } else if (rollType === "check") {
      if (rollAbilities.length === 0) return `${dcLabel} ${i18n("midi-qol.plain-d20-roll")}:`;
      names = rollAbilities.map(abilityLabel);
      suffix = ` ${i18n(plural ? "midi-qol.ability-checks" : "midi-qol.ability-check")}:`;
    } else if (rollType === "skill") {
      names = rollSkills.map(skill => GameSystemConfig.skills[skill]?.label ?? skill);
    } else if (rollType === "tool") {
      //@ts-expect-error no dnd5e-types
      names = await Promise.all(rollTools.map(tool => game.system?.documents.Trait.keyLabel(`tool:${tool}`)));
    } else return "";
    return names.map(name => `${dcLabel} ${name}${suffix}`).join("<br>");
  }

  /**
   * A target's damage passes before its damage is applied: preTargetDamageApplication, isDamaged / isHealed, the use's
   * preDamageApplication. False: a target pass was cancelled, the target is dropped and its damage not applied
   * @param options `cancellable: false`: the damage is applied whatever the target's handlers do (the GM applying it from the card)
   */
  async callDamageHooksAndMacros(damages: DamageListEntry, token: TokenOrDocument, options: { cancellable?: boolean } = {}): Promise<boolean> {
    this.damageItem = damages;
    const document = tokenFor(token);
    // Dropped by this call (the target may not be one of the use's: damage applied from a card)
    const recorded = this.redirections.length;
    const droppedNow = () => !!document?.uuid && this.redirections.slice(recorded).some(r => r.from === document.uuid && !r.to);
    if (this.item.flags) {
      await this.triggerTargetMacros(["preTargetDamageApplication"], new Set([token]), { cancellable: options.cancellable });
      if (droppedNow()) return false;
    }
    await asyncHooksCallAll(`midi-qol.preTargetDamageApplication`, hookTarget(token), { item: this.item, workflow: this, damageItem: damages, ditem: damages });

    // A creature at 0 HP loses no hit points but is still damaged (e.g. ends Stable).
    const damagedAtZero = (damages.oldHP ?? 1) <= 0 && (damages.totalDamage ?? 0) > 0 && (damages.hpDamage ?? 0) >= 0;
    if ((damages.hpDamage !== 0 || damages.tempDamage > 0 || damagedAtZero) && (this.hitTargets.has(token) || this.hitTargetsEC.has(token) || this.otherActivity?.save || this.otherActivity?.check)) {
      let healedDamaged = damages.hpDamage < 0 ? "isHealed" : "isDamaged";
      await asyncHooksCallAll(`midi-qol.${healedDamaged}`, hookTarget(token), { item: this.item, workflow: this, damageItem: damages, ditem: damages });
      const actorOnUseMacros = onUseTable(token.actor);
      // TODO applyTokenDamageMany can get here without a workflow `this`: guarded, not fixed
      if (this.runOnUseMacros) {
        const macros = () => this.runOnUseMacros(this.item, actorOnUseMacros.getMacros(healedDamaged), "TargetOnUse", healedDamaged, targetMacroOptions(token));
        if (!await targetPass(this, healedDamaged, token, macros, { damages }) && options.cancellable !== false) {
          if (document) await this.dropTargets([document], i18nFormat("midi-qol.TargetPassCancelled", { pass: healedDamaged }), healedDamaged);
          return false;
        }
      }
      // isDamaged / isHealed effects end after the damage is applied (lib/factExpiry.ts), not here
    }
    // preDamageApplication macros may change the damage
    await runUsePass(this, "preDamageApplication", async () => {
      if (!this.item.flags || !runsMacros(this, "preDamageApplication")) return;
      await this.runOnUseMacros(this.item, this.useLines.getMacros("preDamageApplication"), "OnUse", "preDamageApplication");
      if (this.ammunition) await this.runOnUseMacros(this.ammunition, this.ammunitionLines.getMacros("preDamageApplication"), "OnUse", "preDamageApplication", damages);
    }, { damages: this.damageItem, target: token });
    Object.assign(damages, this.damageItem);
    return true;
  }

  /** A target's super saver / semi super saver flag for every ability or this one: each effect's condition evaluated on its own */
  async #saverFlagOn(token: TokenOrDocument, flag: "superSaver" | "semiSuperSaver", ability: string): Promise<boolean> {
    if (!token.actor?.flags?.[MODULE_ID]?.[flag]) return false;
    const conditionData = createConditionData({ workflow: this, target: token, actor: this.actor });
    return !!(await evalAllConditionsAsync(token.actor, midiFlag(`${flag}.all`), conditionData)
      || await evalAllConditionsAsync(token.actor, midiFlag(`${flag}.${ability}`), conditionData));
  }

  async checkSuperSaver(token: TokenOrDocument, abilities: Set<string> | undefined): Promise<boolean> {
    if (!abilities) return false;
    for (let ability of abilities.values()) {
      if (await this.#saverFlagOn(token, "superSaver", ability)) return true;
    }
    return false;
  }

  async checkSemiSuperSaver(token: TokenOrDocument, abilities: Set<string> | undefined): Promise<boolean> {
    if (!abilities) return false;
    for (let ability of abilities.values()) {
      if (await this.#saverFlagOn(token, "semiSuperSaver", ability)) return true;
    }
    return false;
  }

  /**
   * The attack's die as it counts (a min/max such as rolls.attack.min 20 counts)
   * @param roll the attack roll; its first term is read
   */
  static diceRollOf(roll: Roll): number {
    const term = roll.terms[0];
    if (term instanceof foundry.dice.terms.NumericTerm) return Number(term.total);
    return activeDiceTotal(term as foundry.dice.terms.DiceTerm) ?? Number(term?.total);
  }

  /**
   * The attack's d20 result, or a die replacing the d20 that dnd5e accepts as one (e.g. Custom D&D 5e's 2d10)
   * @param roll the attack roll; its first die is read
   */
  static d20Of(roll: Roll): number | undefined {
    const d: any = roll.dice[0]; // should be a dice term but DiceTerm.options not defined
    if (!d) return undefined;
    const isD20 = (d.faces === 20) || ("validD20Roll" in roll && !!roll.validD20Roll);
    return isD20 ? d.total : undefined;
  }

  async processAttackRoll() {
    if (!this.attackRoll) return;
    const terms = this.attackRoll.terms;

    // Critical/fumble from the value the die counts as (a min/max such as rolls.attack.min 20 counts), as dnd5e does;
    // midi's auto-success/fail (min99/max1) force hit/miss without implying a natural crit/fumble, so they use the face.
    let critFumbleDiceRoll = this.diceRoll;
    const autoResult = this.attackRollModifierTracker.modifiers.willSucceed || this.attackRollModifierTracker.modifiers.willFail;
    if (!autoResult && !(terms[0] instanceof foundry.dice.terms.NumericTerm)) {
      critFumbleDiceRoll = activeDiceTotal(terms[0] as foundry.dice.terms.DiceTerm, true) ?? critFumbleDiceRoll;
    }

    // The roll's own threshold; a target's lower one (grants.criticalThreshold) is that target's part (#targetRollPart)
    // @ts-expect-error no dnd5e-types
    const criticalThreshold: number = this.attackRoll.options.criticalSuccess ?? 20;
    this.#rollFace = { face: critFumbleDiceRoll, threshold: criticalThreshold };

    const naturalCritical = critFumbleDiceRoll >= criticalThreshold;
    if (naturalCritical) {
      this.attackRollModifierTracker.critical.setNatural('naturalCrit', `${i18n("DND5E.Roll")} >= ${criticalThreshold}`);
    }

    const midiFumble: number = (this.activity?.fumbleThreshold as number) ?? 1;
    //@ts-expect-error no dnd5e-types
    const attackRollFumbleTarget = this.attackRoll.options.criticalFailure;
    const fumbleTarget =
      attackRollFumbleTarget === 0 || midiFumble === 0 && attackRollFumbleTarget === 1
        ? 0
        : Math.max(attackRollFumbleTarget, midiFumble);

    const naturalFumble = critFumbleDiceRoll <= fumbleTarget;
    if (naturalFumble) {
      this.attackRollModifierTracker.fumble.setNatural('naturalFumble', `${i18n("DND5E.Roll")} <= ${fumbleTarget}`);
    }

    const actionType = this.activity?.actionType;
    const actorCriticalFlags: CriticalModifierFlags = {
      criticalFlags: actionType ? ["critical.all", `critical.${actionType}`] : ["critical.all"],
      noCriticalFlags: actionType ? ["noCritical.all", `noCritical.${actionType}`] : ["noCritical.all"],
      fumbleFlags: actionType ? ["fumble.all", `fumble.${actionType}`] : ["fumble.all"],
      noFumbleFlags: actionType ? ["noFumble.all", `noFumble.${actionType}`] : ["noFumble.all"]
    };
    await computeCriticalModifiers(this.actor!, actorCriticalFlags, this.attackRollModifierTracker, { workflow: this, actionType });

    // Each target's part: its threshold and grants.fumble / noFumble; grants.critical / noCritical wait for its hit
    await this.#targetRollParts();

    // The tracker decides: override > noCritical/noFumble > forceCritical/forceFumble > natural
    this.#persistAttackTracker();

    if (debugEnabled > 1) debug("processAttackRoll: ", this.diceRoll, this.attackTotal, this.isCritical, this.isFumble);

    // The roll's attribution when a crit/fumble occurred
    if (this.isCritical || this.isFumble) addAttribution(this.attackRoll, this.#attackRollModifierTracker.attribution);
  }

  #preRollBonuses: { attack?: OfferedBonus[] } = {};
  /** The damage dice of this use's damage step, thrown together (Dice So Nice): set while collecting */
  #damageThrow: Roll[] | undefined;

  /**
   * The damageContributions rolled for this use, each its own damage message (the untargeted ones are also bonus
   * damage): key = contributor and its position (roles can repeat), role = its message's label
   */
  #contributions: DamageContribution[] = [];

  /** The named contributions' rolled totals (a rule's damage `as`), read by the use's later rules as rolls.<name> */
  get contributionTotals(): Record<string, number> {
    const totals: Record<string, number> = {};
    for (const roll of this.#contributions.flatMap(c => c.rolls)) {
      const name = foundry.utils.getProperty(roll, `options.${MODULE_ID}.contribution.name`);
      if (typeof name === "string") totals[name] = (totals[name] ?? 0) + (roll.total ?? 0);
    }
    return totals;
  }

  /** A named contribution's rolls (a rule's damage `as`): their dice, for dice.faces */
  contributionRolls(name: string): Roll[] {
    return this.#contributions.flatMap(c => c.rolls).filter(roll => foundry.utils.getProperty(roll, `options.${MODULE_ID}.contribution.name`) === name);
  }

  /**
   * The damageContributions service's damage, each rolled (rollContribution), in the damage roll step.
   */
  async rollDamageContributions(): Promise<void> {
    const found = await collectDamageContributions({ workflow: this, actor: this.actor, item: this.item, activity: this.activity });
    for (const { contributor, contribution } of found) await this.rollContribution(contribution, { contributor });
  }

  /** Each contributor's contributions so far, for their keys */
  #contributionCounts: Record<string, number> = {};

  /** A contribution's damage rolled */
  async #contributionRoll(contribution: ServiceDamageContribution, rollData: object, type: string, critical: boolean, criticalRules: Record<string, unknown>): Promise<Roll> {
    // @ts-expect-error no dnd5e-types
    return await new CONFIG.Dice.DamageRoll(contribution.formula, rollData, { type, flavor: contribution.label, isCritical: critical, critical: { ...criticalRules, allow: critical } }).evaluate() as Roll;
  }

  /** Damage an added activity's own rules add to its damage before it is rolled: rolled with it (rolls/damage.ts) */
  #addedContributions = new Map<string, ServiceDamageContribution[]>();

  /**
   * Damage a rule of an added activity's own adds: part of that activity's damage. Its damage rolled already (one added
   * on the damage roll): rolled now and added to its rolls; not yet: kept and rolled with it.
   * @param id the added activity's
   */
  async contributeToAdded(id: string, contribution: ServiceDamageContribution): Promise<void> {
    const rolled = (this.otherDamageRolls ?? []).filter(roll => addedIdOfRoll(roll) === id);
    if (!rolled.length) return void this.#addedContributions.set(id, [...(this.#addedContributions.get(id) ?? []), contribution]);
    const [roll] = await this.#addedContributionRolls(id, [contribution], rolled[0]);
    if (!roll) return;
    if (id !== "own") foundry.utils.setProperty(roll, `options.${MODULE_ID}.added`, id);
    if (this.workflowOptions?.damageRollDSN !== false) await this.throwDamageDice(roll);
    await this.setOtherDamageRolls([...(this.otherDamageRolls ?? []), roll]);
  }

  /**
   * What an added activity's own rules added to its damage before it was rolled, rolled now
   * @param id the added activity's
   * @param like one of its own damage rolls (its critical and type)
   */
  async rollAddedContributions(id: string, like: Roll | undefined): Promise<Roll[]> {
    const waiting = this.#addedContributions.get(id) ?? [];
    this.#addedContributions.delete(id);
    return this.#addedContributionRolls(id, waiting, like);
  }

  /** Contributions to an added activity's damage rolled: critical as that activity's damage is, typed as each says or as its damage */
  async #addedContributionRolls(id: string, contributions: ServiceDamageContribution[], like: Roll | undefined): Promise<Roll[]> {
    const options = (like?.options ?? {}) as { isCritical?: boolean, critical?: Record<string, unknown>, type?: string };
    const rollData = (this.addedActivity(id).activity ?? this.activity ?? this.item ?? this.actor)?.getRollData() ?? {};
    const rolls: Roll[] = [];
    for (const contribution of contributions) {
      try {
        const critical = !!options.isCritical && contribution.critical !== false;
        rolls.push(await this.#contributionRoll(contribution, rollData, contribution.damageType ?? options.type ?? MidiQOL.MQdefaultDamageType, critical, options.critical ?? {}));
      } catch (err) {
        reportServiceProblem("damageContributions", contribution.role, `${contribution.label}: rolling it failed`, err);
      }
    }
    return rolls;
  }

  /**
   * Damage contributed to this use, rolled with its roll data and critical as the use's own damage roll is (midi's
   * Critical Damage setting, without the item's own extra critical dice: those are the weapon roll's). With targets it
   * goes to those targets only (addTargetedDamageBonus), else it joins the bonus damage (every target hit); each is its
   * own damage message. The damage roll step rolls the damageContributions service's; a rule or module adding damage
   * after it (a target's failed save, with the damage rolled first) rolls its own here.
   * @param contribution the damage: formula, type, label, targets, critical, name
   * @param options `contributor`: who contributed it (its key and problems are reported under it)
   */
  async rollContribution(contribution: ServiceDamageContribution, { contributor = contribution.role }: { contributor?: string } = {}): Promise<void> {
    const key = `${contributor}#${this.#contributionCounts[contributor] = (this.#contributionCounts[contributor] ?? 0) + 1}`;
    const useRoll = this.damageRolls?.[0];
    // @ts-expect-error no dnd5e-types
    const useCritical = !!(useRoll?.options?.isCritical ?? this.isCritical);
    // @ts-expect-error no dnd5e-types
    const { bonusDice: _bonusDice, bonusDamage: _bonusDamage, ...criticalRules } = (useRoll?.options?.critical ?? {}) as Record<string, unknown>;
    const rollData = (this.activity ?? this.item ?? this.actor)?.getRollData() ?? {};
    try {
      const type = contribution.damageType ?? useRoll?.options?.type ?? MidiQOL.MQdefaultDamageType;
      const critical = useCritical && contribution.critical !== false;
      const roll = await this.#contributionRoll(contribution, rollData, type, critical, criticalRules);
      if (contribution.targets?.length) this.addTargetedDamageBonus({ targets: [...contribution.targets], amount: roll.total ?? 0, type, label: contribution.label });
      // Tagged: told apart from other bonus damage by the tag, not by object (a rebuilt use's rolls are copies); without a
      // type of its own it inherits the use's (a later change of the use's damage type changes it too)
      foundry.utils.setProperty(roll, `options.${MODULE_ID}.contribution`, { key, targeted: !!contribution.targets?.length,
        ...(contribution.name ? { name: contribution.name } : {}), ...(contribution.damageType ? {} : { inherits: true }) });
      this.#contributions.push({ key, role: contribution.role, rolls: [roll] });
      if (this.workflowOptions?.damageRollDSN !== false) await this.throwDamageDice(roll);
      if (!contribution.targets?.length) await this.setBonusDamageRolls([...(this.bonusDamageRolls ?? []), roll]);
    } catch (err) {
      reportServiceProblem("damageContributions", contributor, `${contribution.label}: rolling it failed`, err);
    }
  }

  /**
   * By contribution key, from dnd5e's message registry: the card keeps no list. A damage-only workflow's keys on another
   * use's card are prefixed with its id; the newest of a key wins.
   */
  #damageMessageIds(): Record<string, string> {
    const prefix = `workflow:${this.id}:`;
    const owns = this.ownsCard;
    const ids: Record<string, string> = {};
    for (const message of cardDamageMessages(this.chatCard)) {
      const key = String(foundry.utils.getProperty(message, `flags.${MODULE_ID}.damage.key`) ?? "");
      if (!key || !message.id || (owns ? key.startsWith("workflow:") : !key.startsWith(prefix))) continue;
      ids[key] = message.id;
    }
    return ids;
  }
  #damageMessagesSync: Promise<void> | undefined;

  /** The contribution keys (activity, other, bonus, a contributor's) whose damage message exists */
  #damageKeysInMessages(): Set<string> {
    const prefix = `workflow:${this.id}:`;
    return new Set(Object.keys(this.#damageMessageIds()).map(key => key.startsWith(prefix) ? key.slice(prefix.length) : key));
  }

  /** The damage rolls changed once their messages exist (a macro, a later bonus): the messages follow, once per change burst */
  syncDamageMessages(): void {
    if (this.readOnly || this.#damageMessagesSync) return;
    if (foundry.utils.isEmpty(this.#damageMessageIds())) return;
    this.#damageMessagesSync = Promise.resolve().then(() => {
      this.#damageMessagesSync = undefined;
      return this.createDamageMessages();
    }).catch(err => error(`${this.workflowName} | updating the damage messages failed`, err));
  }

  /**
   * The use's damage as dnd5e damage messages, one per contribution (the activity's, the other activity's or the
   * ammunition's, bonus damage), origin the use card, so dnd5e and other modules find them
   * (getAssociatedRolls("damage"), damage message readers). They are folded into the use card (an empty summary; the
   * card shows the damage) and hidden in the log. A contribution changed later (a bonus after the saves) updates its
   * message.
   */
  async createDamageMessages(): Promise<void> {
    const card = this.chatCard;
    // Made whatever dnd5e's chat card summaries setting: off, they show in the log as dnd5e's own
    if (this.readOnly || !card?.id) return;
    // A damage-only workflow adding to another use's card adds its own messages to it: keyed by the
    // workflow, role module, kept here (the card's state is the other use's)
    const owns = this.ownsCard;
    const ids = this.#damageMessageIds();
    const TargetsField = globalThis.dnd5e?.dataModels?.chatMessage?.fields?.TargetsField;
    const targets = TargetsField ? TargetsField.getDescriptors(this.hitTargets.documents) : [];
    const other = this.otherDamageRolls ?? [];
    // The ammunition's rolls are tagged options.midi-qol.ammunition (rolls/damage.ts)
    const otherRole = other.some(roll => !!foundry.utils.getProperty(roll, `options.${MODULE_ID}.ammunition`)) ? "ammunition" : "other";
    // midi's own damage is keyed by its role; a module's contributions by contributor (two may share a role)
    const contributions = [
      { key: "activity", role: "activity", rolls: this.damageRolls ?? [] },
      { key: "other", role: otherRole, rolls: other },
      // Bonus damage without the contributions' rolls, which have their own messages
      { key: "bonus", role: "bonus", rolls: (this.bonusDamageRolls ?? []).filter(roll => !foundry.utils.getProperty(roll, `options.${MODULE_ID}.contribution`)) },
      ...this.#contributions
    ].filter(c => c.rolls.length)
      .map(c => owns ? c : { ...c, key: `workflow:${this.id}:${c.key}`, role: "module" });
    // Their dice were thrown with the damage step (copies marked shown, so the messages don't throw them again)
    const markShown = (data: unknown): void => {
      if (Array.isArray(data)) { data.forEach(markShown); return; }
      if (!data || typeof data !== "object") return;
      const results = (data as { results?: unknown }).results;
      if (Array.isArray(results)) for (const result of results) if (result && typeof result === "object") (result as { hidden?: boolean }).hidden = true;
      Object.values(data).forEach(markShown);
    };
    const shown = (rolls: Roll[]) => rolls.map(roll => { const json = foundry.utils.deepClone(roll.toJSON()); markShown(json); return json; });
    const creates: object[] = [];
    for (const { key, role, rolls } of contributions) {
      const id = ids[key];
      const existing = id ? game.messages?.get(id) : undefined;
      if (existing) {
        // Unchanged: no write (each one redraws the card)
        const next = shown(rolls);
        const stored = (existing.rolls as Roll[]).map(roll => JSON.stringify(roll.toJSON()));
        if (stored.length !== next.length || next.some((roll, i) => JSON.stringify(roll) !== stored[i]))
          await existing.update({ rolls: next } as ChatMessage.UpdateData);
      }
      else creates.push({
        type: "damage", rolls: shown(rolls), speaker: card.speaker, whisper: card.whisper, blind: card.blind, author: game.user?.id,
        system: { ...(this.activity?.messageSources ?? {}), origin: card.id, targets },
        flags: { [MODULE_ID]: { damage: { role, key } } }
      });
    }
    // The card is redrawn as its damage messages arrive, and dnd5e's tray keeps the mode it is first drawn with
    // (selected tokens when the card records no targets): targets still to be written go first
    const recorded: unknown = foundry.utils.getProperty(game.messages?.get(card.id) ?? {}, "system.targets");
    if (creates.length && owns && targets.length && !(Array.isArray(recorded) && recorded.length)) await this.flushCardWrites();
    if (creates.length) await ChatMessage.implementation.createDocuments(creates as ChatMessage.CreateData[]);
    // The card doesn't hold the damage its messages do
    if (owns) {
      this.#persistRolls();
      await this.performThrottledUpdate(card, {});
    } else {
      const ownRoll = (roll: Roll) => foundry.utils.getProperty(roll, `options.${MODULE_ID}.addedBy`) === this.id;
      const added = this.chatRolls.map(roll => { foundry.utils.setProperty(roll, `options.${MODULE_ID}.addedBy`, this.id); return roll; });
      await this.performThrottledUpdate(card, { rolls: [...(card.rolls as Roll[]).filter(roll => !ownRoll(roll)), ...added] } as ChatMessage.UpdateData);
    }
  }

  /** Start collecting the damage step's dice (the activity's, the other activity's, bonus damage) for one throw */
  beginDamageThrow(): void {
    this.#damageThrow ??= [];
  }

  /**
   * Throw these damage dice now, or with the rest of the damage step's when it is collecting
   * @param rolls the evaluated damage roll or rolls to show
   */
  async throwDamageDice(rolls: Roll | Roll[]): Promise<void> {
    const list = rolls instanceof Array ? rolls : [rolls];
    if (this.#damageThrow) {
      this.#damageThrow.push(...list);
      return;
    }
    await Promise.all(list.map(roll => displayDSNForRoll(roll, "damageRoll", undefined, undefined, this.actor)));
  }

  /** The damage step's dice in one throw: one roll of all their terms (damage-type flavours kept for DSN's colours) */
  async flushDamageThrow(): Promise<void> {
    const rolls = this.#damageThrow;
    this.#damageThrow = undefined;
    if (!rolls?.length) return;
    if (rolls.length === 1) return displayDSNForRoll(rolls[0], "damageRoll", undefined, undefined, this.actor);
    // Joined without rolling any dice again (addRollTo joins the evaluated terms)
    const combined = rolls.slice(1).reduce((joined, roll) => addRollTo(joined, roll), rolls[0]);
    await displayDSNForRoll(combined, "damageRoll", undefined, undefined, this.actor);
    // The rolls' own messages, when created, are already shown
    DSNMarkDiceDisplayed(rolls);
  }
  #savesResolved = false;
  #usesSaveOf: string | undefined;
  #deferredDamageBonuses = false;

  /**
   * A use with saves offers contributors' damage bonuses once the saves are known (here, as
   * the damage is calculated), so a bonus can depend on who saved; the damage is worked out again with the new roll.
   */
  async offerDeferredDamageBonuses(): Promise<void> {
    if (!this.#deferredDamageBonuses) return;
    this.#deferredDamageBonuses = false;
    const roll = this.damageRolls?.[0];
    if (!roll) return;
    const bonusQuery = this.rollBonusQuery("damage");
    // The flags were offered with the damage roll
    const candidates = (await collectBonusCandidates(bonusQuery, "postResult", roll)).filter(c => c.contributor !== OPTIONAL_FLAGS_CONTRIBUTOR && c.contributor !== OTHER_COST_CONTRIBUTOR);
    if (!candidates.length) return;
    await this.flushCardWrites(); // a person decides next
    const newRoll = await offerRollBonuses(roll, { query: bonusQuery, phase: "postResult", candidates, rollType: "damageRoll", showRoll: false,
      title: `${this.actor.name} - ${i18n("DND5E.Damage")} ${i18n("DND5E.Roll")}` });
    if (newRoll && newRoll !== roll) {
      const rolls = [...this.damageRolls!];
      rolls[0] = newRoll;
      await this.setDamageRolls(rolls);
      await this.displayDamageRolls();
      await this.createDamageMessages();
    }
  }

  /** rollBonuses' damage bonuses for particular targets, added to those targets' damage by midi's damageModifiers contributor */
  targetedDamageBonuses: { targets: string[], amount: number, type: string, label: string }[] = [];
  addTargetedDamageBonus(bonus: { targets: string[], amount: number, type: string, label: string }): void {
    this.targetedDamageBonuses.push(bonus);
  }

  /**
   * rollBonuses' preRoll phase: bonuses that add to the formula are collected before the roll and become parts of it
   * (attackRollParts), so they show in the roll and dnd5e doubles their dice on a critical. Optional ones are chosen
   * before the roll too (the actor's standing choices, the rest asked of its owner in one prompt), as the damage adds
   * are.
   * @param kind the roll the bonuses are for
   * @param options `inDialog`: dnd5e's roll dialog will show, so the roller's own optional adds are offered there, not asked
   */
  async collectPreRollBonuses(kind: "attack", options: { inDialog?: boolean } = {}): Promise<void> {
    const query = this.rollBonusQuery(kind);
    const zero = new Roll("0");
    const adds = (await collectBonusCandidates(query, "preRoll", zero)).filter(c => c.effect.kind === "add" && !c.apply);
    const chosen = adds.filter(c => !c.optional);
    const optional = adds.filter(c => c.optional);
    this.#dialogOffers[kind] = [];
    if (optional.length) {
      const standing = applyStandingChoices(this.actor, optional, false);
      chosen.push(...standing.apply);
      // dnd5e's roll dialog will show: the roller's own adds are ticked there, in the formula
      const inDialog = options.inDialog ? standing.ask.filter(rollDialogOffer) : [];
      this.#dialogOffers[kind] = inDialog;
      standing.ask = standing.ask.filter(c => !inDialog.includes(c));
      if (standing.ask.length) {
        await this.flushCardWrites(); // a person decides next
        const formula = (c: OfferedBonus) => c.effect.kind === "add" ? ` (+${c.effect.formula})` : "";
        const ids = await askOffers(this.actor, `${this.actor.name} - ${i18n("DND5E.Attack")}`,
          standing.ask.map(c => ({ key: c.id, label: `${c.label}${formula(c)}`, img: c.img, description: c.description })), undefined, true);
        chosen.push(...standing.ask.filter(c => ids.includes(c.id)));
      }
      for (const c of standing.armed) await setStandingChoice(this.actor, standingKey(c), "ask", c.label);
    }
    const ctx = { query, phase: "preRoll" as const, roll: zero };
    const taken: OfferedBonus[] = [];
    for (const c of chosen) if (!c.optional || await approveBonus(c, ctx)) taken.push(c);
    this.#preRollBonuses[kind] = taken;
  }

  /** Damage bonuses offered before the damage roll, taken or not: not offered again after it */
  #beforeDamageOffered = new Set<string>();
  /** Those taken: parts of the damage roll (damageRollParts), settled after it */
  beforeDamageBonuses: OfferedBonus[] = [];

  /**
   * Damage choices before the damage roll: the damage adds the use's bonuses offer (not
   * those that react to the dice, `needsRoll`, nor targeted ones, nor those with a level or inputs to choose in the
   * bonus prompt) are chosen now: automatic ones and
   * those the actor's standing choices apply, the rest asked of the actor's owner in one prompt. Each taken becomes a
   * part of the damage roll; the after-roll ask leaves them out. Optional flags stay after the roll.
   * @param options `inDialog`: dnd5e's damage dialog will show, so the adds that fit its first roll are offered there, not asked
   */
  async chooseDamageBonusesBeforeRoll(options: { inDialog?: boolean } = {}): Promise<OfferedBonus[]> {
    this.beforeDamageBonuses = [];
    this.#dialogOffers.damage = [];
    // Saves still to come: contributors' damage bonuses wait until they are known (offerDeferredDamageBonuses)
    if (this.hasSave && !this.#savesResolved) return [];
    const query = this.rollBonusQuery("damage");
    const zero = new Roll("0");
    const offered: OfferedBonus[] = [];
    for (const phase of ["preRoll", "postResult"] as const)
      for (const c of await collectBonusCandidates(query, phase, zero))
        if (c.effect.kind === "add" && !c.needsRoll && !c.targets?.length && !c.targeting && !c.apply && !choosesInPrompt(c) && !offered.some(o => o.id === c.id)) offered.push(c);
    if (!offered.length) return [];
    for (const c of offered) this.#beforeDamageOffered.add(c.id);
    const standing = applyStandingChoices(this.actor, offered.filter(c => c.optional), !!this.isCritical);
    // dnd5e's damage dialog will show: the adds that are parts of its first roll are ticked there
    const inDialog = options.inDialog ? standing.ask.filter(c => rollDialogOffer(c) && (c.damageTypes?.length ?? 0) <= 1
      && !(c.effect.kind === "add" && (c.effect.damageType || c.effect.critical === "never"))) : [];
    this.#dialogOffers.damage = inDialog;
    standing.ask = standing.ask.filter(c => !inDialog.includes(c));
    let askedIds: string[] = [];
    if (standing.ask.length) {
      await this.flushCardWrites(); // a person decides next
      askedIds = await askOffers(this.actor, `${this.actor.name} - ${i18n("DND5E.Damage")}`,
        standing.ask.map(c => ({ key: c.id, label: c.label, img: c.img, description: c.description })), undefined, true);
    }
    const chosen = [...offered.filter(c => !c.optional), ...standing.apply, ...standing.ask.filter(c => askedIds.includes(c.id))];
    for (const c of standing.armed) await setStandingChoice(this.actor, standingKey(c), "ask", c.label);
    const ctx = { query, phase: "preRoll" as const, roll: zero };
    for (let c of chosen) {
      if (!(await approveBonus(c, ctx))) continue;
      // Several types: the remembered one, else asked; then its own typed roll
      if (c.effect.kind === "add" && !c.effect.damageType && (c.damageTypes?.length ?? 0) > 1) {
        const type = await chooseDamageType(c.damageTypes!, c.label, this.actor, bonusDamageTypeKey(standingKey(c)), !!this.workflowOptions?.askRemembered);
        if (type) c = { ...c, effect: { ...c.effect, damageType: type } };
      }
      this.beforeDamageBonuses.push(c);
    }
    return this.beforeDamageBonuses;
  }

  /** The optional adds offered in dnd5e's roll dialog for this roll, and the ones ticked there as it was built */
  #dialogOffers: { attack?: OfferedBonus[], damage?: OfferedBonus[] } = {};
  #dialogTicked: { attack?: Set<string>, damage?: Set<string> } = {};
  dialogOffers(kind: "attack" | "damage"): readonly OfferedBonus[] { return this.#dialogOffers[kind] ?? []; }
  setDialogTicked(kind: "attack" | "damage", ids: Set<string>) { this.#dialogTicked[kind] = ids; }

  /**
   * After the roll: the dialog's ticked adds are the roll's (settled with the other before-roll bonuses)
   * @param kind the roll whose dialog offers are taken
   */
  takeDialogBonuses(kind: "attack" | "damage"): void {
    const ticked = this.#dialogTicked[kind];
    const taken = (this.#dialogOffers[kind] ?? []).filter(c => ticked?.has(c.id));
    this.#dialogOffers[kind] = [];
    this.#dialogTicked[kind] = undefined;
    if (!taken.length) return;
    if (kind === "attack") this.#preRollBonuses.attack = [...(this.#preRollBonuses.attack ?? []), ...taken];
    else this.beforeDamageBonuses = [...this.beforeDamageBonuses, ...taken];
  }

  /**
   * The chosen before-roll damage bonuses as dnd5e damage roll configs: into the first roll, or their own (a type, no critical)
   * @param rolls dnd5e's damage roll configs, changed in place
   */
  addDamageBonusParts(rolls: { parts?: string[], data?: object, options?: Record<string, unknown> }[]): void {
    const first = rolls[0];
    if (!first) return;
    for (const bonus of this.beforeDamageBonuses) {
      if (bonus.effect.kind !== "add") continue;
      const type = bonus.effect.damageType ?? bonus.damageTypes?.[0];
      const never = bonus.effect.critical === "never";
      if (!type && !never) first.parts = [...(first.parts ?? []), bonus.effect.formula];
      else rolls.push({ parts: [bonus.effect.formula], data: first.data,
        options: { ...(first.options ?? {}), type: type ?? first.options?.type, types: [type ?? first.options?.type], ...(never ? { critical: { allow: false } } : {}),
          [MODULE_ID]: { beforeRollBonus: bonus.label } } });
    }
  }

  /**
   * After the damage roll: the before-roll bonuses are recorded as used, their costs spent and their onChosen run
   * @param roll the damage roll the bonuses are recorded on; none drops them unsettled
   */
  async settleBeforeDamageBonuses(roll: Roll | undefined): Promise<void> {
    const taken = this.beforeDamageBonuses;
    this.beforeDamageBonuses = [];
    if (!taken.length || !roll) return;
    const used: string[] = foundry.utils.getProperty(roll, `flags.${MODULE_ID}.optionalsUsed`) as string[] ?? [];
    for (const bonus of taken) {
      used.push(bonus.id);
      try {
        if (!bonus.spendsOwnCost) await spendBonusCost(bonus.spender ? (fromUuidSync(bonus.spender) as Actor.Implementation | null) ?? this.actor : this.actor, bonus.cost, bonus.label);
        await bonus.onChosen?.({ query: this.rollBonusQuery("damage"), phase: "preRoll", roll });
      } catch (err) {
        reportServiceProblem("rollBonuses", bonus.contributor, `${bonus.label}: applying it failed`, err);
      }
    }
    foundry.utils.setProperty(roll, `flags.${MODULE_ID}.optionalsUsed`, used);
    await noteUseRollBonuses(this, "damage", taken);
  }

  /**
   * Offered before the damage roll already
   * @param id the bonus's id
   */
  offeredBeforeDamage(id: string): boolean { return this.#beforeDamageOffered.has(id); }

  /**
   * After the roll: the preRoll bonuses it carries are recorded as used, their costs spent and their onChosen run.
   * @param kind the roll the bonuses were collected for
   * @param roll the roll made, on which the bonuses are recorded
   */
  async settlePreRollBonuses(kind: "attack", roll: Roll): Promise<void> {
    const applied = this.#preRollBonuses[kind] ?? [];
    this.#preRollBonuses[kind] = undefined;
    if (!applied.length) return;
    const used: string[] = foundry.utils.getProperty(roll, `flags.${MODULE_ID}.optionalsUsed`) as string[] ?? [];
    for (const bonus of applied) {
      used.push(bonus.id);
      try {
        if (!bonus.spendsOwnCost) await spendBonusCost(this.actor, bonus.cost, bonus.label);
        await bonus.onChosen?.({ query: this.rollBonusQuery(kind), phase: "preRoll", roll });
      } catch (err) {
        reportServiceProblem("rollBonuses", bonus.contributor, `${bonus.label}: applying it failed`, err);
      }
    }
    foundry.utils.setProperty(roll, `flags.${MODULE_ID}.optionalsUsed`, used);
    await noteUseRollBonuses(this, kind, applied);
  }

  /** dnd5e's config of this use's latest attack and damage rolls (midi's roll wraps record them), for rollBonuses */
  rollConfigs: { attack?: { config: object, dialog: object, message: object }, damage?: { config: object, dialog: object, message: object } } = {};

  /**
   * What rollBonuses contributors are told about this use's attack or damage roll.
   * @param kind which of the use's rolls
   */
  rollBonusQuery(kind: "attack" | "damage"): RollBonusQuery {
    return {
      kind, actor: this.actor, token: tokenFor(this.token), workflow: this, activity: this.activity, item: this.item,
      target: this.targets.count === 1 ? this.targets.documents[0] : undefined, actionType: this.activity?.actionType,
      ...(this.rollConfigs[kind] ? { rollConfig: this.rollConfigs[kind] } : {})
    };
  }

  /** An attack roll's bonuses: before the result, then after it for a miss (or a hit's `when: "success"` ones) */
  async offerAttackRollBonuses() {
    const title = `${this.actor.name} - ${i18n("DND5E.Attack")} ${i18n("DND5E.Roll")}`;
    const query = this.rollBonusQuery("attack");
    const offer = async (phase: BonusPhase, candidates: OfferedBonus[]) => {
      if (!candidates.length) return;
      await this.flushCardWrites(); // a person decides next
      this.setAttackRoll(await offerRollBonuses(this.attackRoll!, { query, phase, candidates, title, rollType: "attackRoll" }));
    };
    const target = this.targets.count === 1 ? this.targets.documents[0]! : undefined;
    // The AC captured at roll time, as checkHits compares (computeTargetAC); live ac.value without a descriptor
    const targetAC = target ? getTargetDescriptor(target.actor?.uuid ?? "", this.targetDescriptors)?.ac ?? target.actor?.system.attributes.ac.value : undefined;
    const missed = () => this.isFumble || (targetAC !== undefined && (this.attackRoll!.total ?? 0) < targetAC);
    const afterHit = async () => (await collectBonusCandidates(query, "postResult", this.attackRoll!, { success: true, isCritical: this.isCritical }))
      .filter(candidate => candidate.when === "success" || candidate.when === "any");
    // One after-roll ask: when this user sees hit or miss at once, the before-result bonuses and the after-result
    // ones for that result are offered together; separate only when the result is hidden from them
    const user = game.user ?? undefined;
    const oneAsk = !!target && targetAC !== undefined && !!user
      && reveals({ subject: "hitResult", user, caster: this.actor, target: target.actor ?? undefined })
      && reveals({ subject: "ac", user, caster: this.actor, target: target.actor ?? undefined });
    let provisional: boolean | undefined;
    if (oneAsk) {
      await this.processAttackRoll();
      provisional = missed();
    }
    const before = await collectBonusCandidates(query, "preResult", this.attackRoll!, { isFumble: this.isFumble });
    if (oneAsk) {
      const after = provisional ? await collectBonusCandidates(query, "postResult", this.attackRoll!, { success: false, isFumble: this.isFumble }) : await afterHit();
      await offer("preResult", [...before, ...after.filter(a => !before.some(b => b.id === a.id))]);
    } else await offer("preResult", before);
    if (target) {
      await this.processAttackRoll();
      const isMiss = missed();
      // Asked already with the before-result bonuses, for the same result
      if (oneAsk && isMiss === provisional) return this.attackRoll!;
      await offer("postResult", isMiss ? await collectBonusCandidates(query, "postResult", this.attackRoll!, { success: false, isFumble: this.isFumble }) : await afterHit());
    }
    return this.attackRoll!;
  }

  /**
   * A damage roll's bonuses after it is rolled; contributors' wait for the saves when the use has them (offerDeferredDamageBonuses)
   * @param damageRolls the use's damage rolls; the first is offered the bonuses and replaced in place
   */
  async offerDamageRollBonuses(damageRolls: Roll[]): Promise<Roll[]> {
    if (!damageRolls[0]) return damageRolls;
    const query = this.rollBonusQuery("damage");
    const deferContributors = this.hasSave && !this.#savesResolved;
    if (deferContributors) this.#deferredDamageBonuses = true;
    // Deferred: only the flags are asked now
    const candidates = (await collectBonusCandidates(query, "postResult", damageRolls[0], undefined, deferContributors ? [OPTIONAL_FLAGS_CONTRIBUTOR, OTHER_COST_CONTRIBUTOR] : undefined))
      .filter(c => !this.offeredBeforeDamage(c.id));
    if (!candidates.length) return damageRolls;
    await this.flushCardWrites(); // a person decides next
    damageRolls[0] = await offerRollBonuses(damageRolls[0], { query, phase: "postResult", candidates, rollType: "damageRoll",
      title: `${this.actor.name} - ${i18n("DND5E.Damage")} ${i18n("DND5E.Roll")}` });
    this.#settleOtherCost(candidates);
    return damageRolls;
  }

  recordTargetACModifiers() {
    this.targetACModifiers = new Map() as Map<string, number>;
    const allTargetDescriptors = this.targetDescriptors;
    for (let targetToken of this.targets.documents) {
      let targetActor = targetToken.actor;
      if (!targetActor) continue;
      const targetDescriptor = getTargetDescriptor(targetActor.uuid ?? "", allTargetDescriptors);
      // null AC means coverTotal — no modifier to compute; cover is handled via status in checkHits
      if (targetDescriptor?.ac != null) {
        //@ts-expect-error no dnd5e-types
        this.targetACModifiers.set(targetActor.uuid, targetDescriptor.ac - targetActor.system.attributes.ac.value);
      }
    }
  }

  /**
   * Work out which targets the attack hits. Called again by a module's reaction that changed the roll or an AC, with
   * `noTargetOnUseMacro` (the targets were told the first time: neither their macros nor their points run again) and
   * `noProvokeReaction` (no reactions asked again). `noOnUseMacro` is accepted; checking hits runs none of the use's
   * own macros. The spellings noOnuseMacro / noTargetOnuseMacro are deprecated.
   * @param given a re-check's options: `noTargetOnUseMacro`, `noProvokeReaction`, `noOnUseMacro`
   */
  async checkHits(given: { workflowOptions?: WorkflowOptions, noOnUseMacro?: boolean, noTargetOnUseMacro?: boolean, noProvokeReaction?: boolean, /** @deprecated noOnUseMacro */ noOnuseMacro?: boolean, /** @deprecated noTargetOnUseMacro */ noTargetOnuseMacro?: boolean } = {}) {
    const options = { ...given };
    for (const [old, now] of [["noOnuseMacro", "noOnUseMacro"], ["noTargetOnuseMacro", "noTargetOnUseMacro"]] as const) {
      if (given[old] === undefined) continue;
      deprecation(`midi-qol | Workflow#checkHits: the option ${old} is spelt ${now}`, { since: RELEASES.first, until: RELEASES.renames, once: true });
      options[now] ??= given[old];
    }
    let isHit = true;
    let isHitEC = false;

    if (this.activity.target?.affects?.type === "self") {
      this.targets = await getOrCreateTokenForActorAsSet(this.actor);
      this.hitTargets = new TokenDocumentSet(this.targets)
    } else this.hitTargets = new Set();

    this.hitDisplayData = {};
    // Each target's part of the critical and fumble, afresh: a re-check decides them again
    await this.#targetRollParts();
    // The challengeModeArmor rule: hits checked against EC and AC (src/rules/challengeModeArmor.ts)
    const challengeModeArmorSet = challengeArmorOn();
    // A queue: a target an entry redirects the attack to is checked next, with the same roll
    const queue = [...this.targets.documents];
    while (queue.length) {
      const targetDocument = queue.shift()!;
      // An entry at its hit sent the attack to nothing (Mirror Image's duplicate): a miss, whatever is worked out after
      let missedByRedirect = false;
      // No canvas token (another scene or level): its actor's AC, with no cover or reactions
      const drawnToken = this.targets.placeableOf(targetDocument);
      const targetToken: TokenOrDocument = drawnToken ?? targetDocument;
      let targetName = configSettings.useTokenNames && targetToken.name ? targetToken.name : targetToken.actor?.name;
      let targetActor = targetToken.actor;
      if (!targetActor) continue;
      // Its own critical and fumble while its hit is worked out (a redirected target's part is made here)
      const targetUuid = targetDocument.uuid ?? "";
      if (!this.#targetParts.has(targetUuid)) await this.#targetRollPart(targetDocument);
      this.#checkingTarget = targetUuid;
      const targetPart = this.#targetPart(targetUuid);
      let targetACMod = (targetActor.uuid ? this.targetACModifiers.get(targetActor.uuid) : undefined) ?? 0;
      let attackBonus = 0;

      let vehicleACOverride: number | undefined;
      const wjVehicle = installedModules.get("wjmais") ? foundry.utils.getProperty(targetActor, "flags.wjmais.crew.min") != null : false;
      if (targetActor.type === "vehicle" && !wjVehicle) {
        const inMotion = midiFlagOn(targetActor, "inMotion", createConditionData({ workflow: this, target: targetToken, actor: targetActor }));
        // @ts-expect-error no dnd5e-types
        // In motion: the vehicle's AC (dnd5e's motionless is that less its Dexterity); ac.flat is 0 unless the AC is flat
        if (inMotion) vehicleACOverride = Number.parseInt(targetActor.system.attributes.ac.value);
        // @ts-expect-error no dnd5e-types
        else vehicleACOverride = Number.parseInt(targetActor.system.attributes.ac.motionless);
        if (isNaN(vehicleACOverride!)) {
          console.warn("Error when getting vehicle armor class make sure motionless is set");
          vehicleACOverride = 10;
        }
      }

      let hitResultNumeric: string | undefined;

      let targetEC = (targetActor.system.attributes.ac.EC ?? 0) + targetACMod;
      let targetAR = (targetActor.system.attributes.ac.AR ?? 0) + targetACMod;

      isHit = false;
      isHitEC = false;
      let attackTotal = this.attackTotal;

      const ignoreCover = await attackIgnoresCover(this, targetToken);
      // Status cover as the minimum of module cover, less the attack's reductions (ignoreFullCover, sharpShooter,
      // spellSniper, ignoreCover), plus targetACMod
      const computeAC = () => this.token && drawnToken
        ? computeTargetAC(this.token, drawnToken, this.activity, { ignoreCover, targetACMod, entryCover: entryCoverFor(this, tokenFor(targetToken)), workflow: this, attackMode: this.attackMode })
        : undefined;
      let acResult = computeAC();

      let targetAC = vehicleACOverride ?? acResult?.effectiveAC
        //@ts-expect-error no dnd5e-types
        ?? (Number.parseInt(targetActor.system.attributes.ac.value ?? 10) + targetACMod);
      // The roll against the AC (challenge mode: over it, on the total given), a critical always; and against the EC
      const beatsAC = (challengeTotal = attackTotal) => (challengeModeArmorSet ? challengeTotal > targetAC : attackTotal + attackBonus >= targetAC) || !!this.isCritical;
      const beatsEC = (total: number) => challengeModeArmorSet && total <= targetAC && total >= targetEC && isFinite(targetAC);
      const numericResult = () => this.isCritical ? "++" : !isFinite(targetAC) ? `${attackTotal}/∞` : `${attackTotal}/${Math.abs(attackTotal - targetAC)}`;
      // A reaction's change to the AC: the new total it returned (the bonus dialog), else recomputed (a spell such as
      // Shield changed the actor's AC without returning it). The reaction's part is shown apart from the base AC
      const takeReactionAC = (result: ReactionResult | undefined) => {
        if (result?.ac) {
          const preReactionRawAC: number = targetToken.actor?.system.attributes.ac?.value ?? 10;
          reactionACDelta = result.ac - preReactionRawAC;
          reactionItemName = result.name;
          targetAC = result.ac + (acResult?.appliedCoverDelta ?? 0) + targetACMod + (acResult?.contributed ?? 0);
        } else if (result?.uuid) {
          const postReactionACResult = computeAC();
          if (postReactionACResult && postReactionACResult.effectiveAC !== targetAC) {
            const preReactionBaseAC = acResult?.baseAC ?? postReactionACResult.baseAC;
            reactionACDelta = postReactionACResult.baseAC - preReactionBaseAC;
            postReactionACResult.baseAC = preReactionBaseAC;
            acResult = postReactionACResult;
            targetAC = acResult.effectiveAC;
            reactionItemName = result.itemName ?? result.name;
          }
        }
      };
      // The auto successes and failures in force, in the order they apply (the last decides): the attacker's (dnd5e's roll
      // fields, then midi's flag for every roll), then those the target grants
      const forcedResults = async (): Promise<{ flag: string, hit: boolean }[]> => {
        const conditionData = createConditionData({ workflow: this, target: targetToken, actor: this.actor });
        const actionType = this.activity.actionType;
        const attackFields = [`abilities.${this.activity.ability}.attack.roll`, "rolls.attack", `rolls.attack.${actionType}`];
        const firstMatch = async (kind: "fail" | "success"): Promise<string | undefined> => {
          for (const path of attackFields)
            if (await evalAllConditionsAsync(this.actor, `system.${path}.${kind}`, conditionData)) return `${path}.${kind}`;
          if (await evalAllConditionsAsync(this.actor, midiFlag(`${kind}.all`), conditionData)) return `${kind}.all`;
          return undefined;
        };
        const granted = async (kind: "fail" | "success"): Promise<string | undefined> => {
          if (!targetActor.flags?.[MODULE_ID]?.grants?.attack?.[kind]) return undefined;
          for (const flag of [`grants.attack.${kind}.${actionType}`, `grants.attack.${kind}.all`])
            if (await evalAllConditionsAsync(targetActor, midiFlag(flag), conditionData)) return flag;
          return undefined;
        };
        const results: { flag: string, hit: boolean }[] = [];
        const add = (flag: string | undefined, hit: boolean) => { if (flag) results.push({ flag, hit }); };
        add(await firstMatch("fail"), false);
        add(await firstMatch("success"), true);
        add(await granted("success"), true);
        add(await granted("fail"), false);
        return results;
      };
      let reactionACDelta = 0;
      let reactionItemName: string | undefined;
      if (!this.isFumble) {
        attackBonus = await grantedAttackBonus(this, targetActor);
        // The attacked event (the target's entries; its asks in the reaction prompt): before the result
        const provokes = !options.noProvokeReaction && !this.item.flags?.[MODULE_ID]?.noProvokeReaction && !this.workflowOptions.noProvokeReaction;
        const askAttacked = !challengeModeArmorSet && !!this.attackRoll && provokes;
        const attackedResult = this.attackRoll
          ? await targetEvent(this, targetDocument, "attacked", { roll: this.attackRoll, total: attackTotal, ac: targetAC, critical: this.isCritical, fumble: this.isFumble },
            askAttacked ? () => this.askReactionsStep(targetToken, this.tokenUuid, this.attackRoll, "reactionattacked", reactionOptionsOf(this)) : undefined)
          : undefined;
        // An entry at attacked redirected the attack: the new target is checked in this one's place
        const redirectedAtAttack = takeRetarget(this, targetDocument);
        if (redirectedAtAttack) {
          const to = applyRetarget(this, targetDocument, redirectedAtAttack);
          if (to) queue.unshift(to);
          continue;
        }
        // The target's acOnAttack flag imposed Disadvantage on the attack
        if (attackedResult?.imposeDisadvantage && this.attackRoll) await this.setAttackRoll(await applyRollMode(this.attackRoll, "disadvantage"));
        // An entry or that flag may have changed the roll (disadvantage after the roll)
        attackTotal = this.attackTotal;
        // Total cover (Infinity) stays whatever a reaction did
        if (!challengeModeArmorSet && isFinite(targetAC)) takeReactionAC(attackedResult);
        isHit = isFinite(targetAC) && beatsAC(); // total cover: the coverTotal status or TOTAL_COVER from computeCoverBonus
        if (targetEC) isHitEC = beatsEC(attackTotal);
        // A forced hit or miss decides which reactions (and hit/missed events) are offered, not the roll against AC
        const forcedHit = (await forcedResults()).at(-1)?.hit;
        if (forcedHit !== undefined) {
          isHit = forcedHit;
          isHitEC = false;
        }
        if ((isHit || isHitEC) && this.activity.attack && this.attackRoll) {
          // "reaction" is reactionhit; the hit event shares its prompt
          const result = await targetEvent(this, targetDocument, "hit", { roll: this.attackRoll, total: attackTotal, ac: targetAC, critical: this.isCritical, fumble: this.isFumble },
            provokes ? () => this.askReactionsStep(targetToken, this.tokenUuid, this.attackRoll, "reaction", reactionOptionsOf(this)) : undefined);
          if (!Workflow.findWorkflow(this.id)) // removed meanwhile
            return;
          // An entry at hit redirected it: to another target (checked next, the same roll), or to none (a miss)
          const redirectedAtHit = takeRetarget(this, targetDocument);
          if (redirectedAtHit?.to === "none") {
            if (targetDocument.uuid) this.noteRedirection({ from: targetDocument.uuid, label: redirectedAtHit.label, at: "hit" });
            missedByRedirect = true;
          } else if (redirectedAtHit) {
            const to = applyRetarget(this, targetDocument, redirectedAtHit);
            if (to) queue.unshift(to);
            continue;
          }
          // targetAC already has cover, flanking and targetACMod (computeTargetAC); changed only by a reaction's new AC
          takeReactionAC(result);
          if (targetEC) targetEC = targetAC - targetAR + targetACMod; // targetEC is always the same as targetAC - targetAR + descriptorMod
          isHit = beatsAC(this.attackTotal) && result?.name !== "missed";
          if (targetEC) isHitEC = beatsEC(this.attackTotal);
        } else if (this.activity.attack && this.attackRoll) {
          await targetEvent(this, targetDocument, "missed", { roll: this.attackRoll, total: attackTotal, ac: targetAC, critical: this.isCritical, fumble: this.isFumble },
            provokes ? () => this.askReactionsStep(targetToken, this.tokenUuid, this.attackRoll, "reactionmissed", reactionOptionsOf(this)) : undefined);
        }
        // A hit rule (a critical by a margin over the AC) decides the critical
        const ruledCritical = attackCritical({ total: attackTotal, ac: targetAC, critical: !!this.isCritical, targetCount: this.targets.documents.length, workflow: this });
        if (ruledCritical) targetPart.critical.setOverride(ruledCritical.critical, ruledCritical.key, ruledCritical.label);
        if (this.attackRoll) {
          if (isHit && this.isCritical) await this.askNamedReaction(targetToken, "reactioncritical", this.attackRoll, options);
          else if (!isHit && !isHitEC && this.isFumble) await this.askNamedReaction(targetToken, "reactionfumble", this.attackRoll, options);
          if (!Workflow.findWorkflow(this.id)) return;
        }
        hitResultNumeric = numericResult();
      } else if (this.activity.attack && this.attackRoll) {
        // A fumble misses whatever the AC: the target's attacked and missed rules still run (no reaction is offered but the fumble's)
        const fumbled = { roll: this.attackRoll, total: attackTotal, ac: targetAC, critical: false, fumble: true };
        await targetEvent(this, targetDocument, "attacked", fumbled);
        const redirected = takeRetarget(this, targetDocument);
        if (redirected) {
          const to = applyRetarget(this, targetDocument, redirected);
          if (to) queue.unshift(to);
          continue;
        }
        await targetEvent(this, targetDocument, "missed", fumbled);
        if (!Workflow.findWorkflow(this.id)) return;
      }

      // An auto success or failure decides the hit whatever the AC; tested again here, as a reaction may have added one
      let forcedResult = false;
      for (const { flag, hit } of await forcedResults()) {
        isHit = hit;
        isHitEC = false;
        forcedResult = true;
        (hit ? targetPart.fumble : targetPart.critical).setOverride(false, flag, getFlagDisplayName(flag));
      }

      let hitScale = 1;
      if (glancingHitsScale() && !this.isCritical) hitScale = glancingScale(this.attackTotal, targetEC, targetActor?.system.attributes.ac.AR ?? 0);
      if (!this.challengeModeScale) this.challengeModeScale = {};
      // By the target's document, as the damage reads it
      this.challengeModeScale[targetDocument.uuid ?? ""] = hitScale;
      if (this.isCritical && isFinite(targetAC)) isHit = true;
      // Premades decide last (midi-qol.premades.checkHitTarget): a changed AC or critical is tested again, unless an auto
      // success or failure decided the hit; a changed result (isHit, isHitEC) is kept as set
      const acBefore = targetAC;
      const criticalBefore = this.isCritical;
      const hitCheck = { workflow: this, target: hookTarget(targetToken), attackTotal: attackTotal + attackBonus, targetAC, isHit, isHitEC, isCritical: this.isCritical, isFumble: this.isFumble };
      await asyncHooksCallAll("midi-qol.premades.checkHitTarget", hitCheck);
      if (hitCheck.isCritical !== this.isCritical) targetPart.critical.setOverride(!!hitCheck.isCritical, "checkHitTarget", "midi-qol.premades.checkHitTarget");
      if (hitCheck.isFumble !== this.isFumble) targetPart.fumble.setOverride(!!hitCheck.isFumble, "checkHitTarget", "midi-qol.premades.checkHitTarget");
      if (typeof hitCheck.targetAC === "number" && !Number.isNaN(hitCheck.targetAC)) targetAC = hitCheck.targetAC;
      const retest = targetAC !== acBefore || this.isCritical !== criticalBefore;
      if (hitCheck.isHit !== isHit || hitCheck.isHitEC !== isHitEC) {
        isHit = !!hitCheck.isHit;
        isHitEC = !!hitCheck.isHitEC;
      } else if (retest && !forcedResult) {
        isHit = isFinite(targetAC) && beatsAC(this.attackTotal);
        if (targetEC) isHitEC = beatsEC(this.attackTotal);
      }
      if (retest) hitResultNumeric = numericResult();
      if (missedByRedirect) {
        isHit = false;
        isHitEC = false;
      }
      if (isHit) this.hitTargets = this.hitTargets.add(targetToken);
      if (isHitEC) this.hitTargetsEC = this.hitTargetsEC.add(targetToken);
      if (isHit || isHitEC) await this.processCriticalFlags(targetDocument);

      if (game.user?.isGM) log(`${this.speaker?.alias} Rolled a ${this.attackTotal + attackBonus} to hit ${targetName} 's AC of ${targetAC} ${isHit ? "hitting" : "missing"}`);
      // A GM shown only hit or miss sees neither a critical nor a fumble; a critical that didn't hit (total cover, a
      // redirect) is a miss
      const [isHitResult, hitSymbol] = gmSeesOnlyHitOrMiss() && (isHit || isHitEC) ? ["hit", "fa-check"]
        : this.isCritical && (isHit || isHitEC) ? ["critical", "fa-check-double"]
        : this.isFumble ? [gmSeesOnlyHitOrMiss() ? "miss" : "fumble", "fa-xmark"]
        : isHit ? ["hit", "fa-check"] : isHitEC ? ["hitEC", "fa-check"] : ["miss", "fa-xmark"];
      const img = await tokenPortrait(targetDocument);

      if (this.isFumble) hitResultNumeric = "--";

      const effectiveAC = targetAC - attackBonus;
      const acDisplay = !isFinite(targetAC) ? "∞" : `${effectiveAC}`;

      // Build array of AC modifier icons and AC tooltip — icon order matches tooltip order
      const acIcons: Array<{ img?: string; icon?: string; tooltip?: string; cssClass: string; useDnd5eIcon?: boolean }> = [];
      let acTooltipParts = `${acResult?.baseAC ?? effectiveAC}`;
      if (targetACMod) acTooltipParts += ` ${targetACMod > 0 ? "+" : ""}${targetACMod}`;

      const displayCover = acResult?.effectiveCoverBonus ?? 0;
      if (!acResult?.coverIgnored && displayCover >= TOTAL_COVER) {
        acIcons.push({ img: "systems/dnd5e/icons/svg/statuses/cover-total.svg", tooltip: `+${displayCover}: ${i18n("EFFECT.DND5E.StatusTotalCover")}`, cssClass: "midi-qol-ac-icon", useDnd5eIcon: true });
      } else if (!acResult?.coverIgnored && displayCover >= THREE_QUARTERS_COVER) {
        acIcons.push({ img: "systems/dnd5e/icons/svg/statuses/cover-three-quarters.svg", tooltip: `+${displayCover}: ${i18n("EFFECT.DND5E.StatusThreeQuartersCover")}`, cssClass: "midi-qol-ac-icon", useDnd5eIcon: true });
      } else if (!acResult?.coverIgnored && displayCover >= HALF_COVER) {
        acIcons.push({ img: "systems/dnd5e/icons/svg/statuses/cover-half.svg", tooltip: `+${displayCover}: ${i18n("EFFECT.DND5E.StatusHalfCover")}`, cssClass: "midi-qol-ac-icon", useDnd5eIcon: true });
      }
      if (!acResult?.coverIgnored && acResult && acResult.effectiveCoverBonus > 0)
        acTooltipParts += ` +${acResult.effectiveCoverBonus}`;
      for (const { delta, label, img } of acResult?.contributions ?? []) {
        const signed = `${delta > 0 ? "+" : ""}${delta}`;
        acIcons.push(img ? { img, tooltip: `${signed}: ${label}`, cssClass: "midi-qol-ac-icon-img" } : { icon: "fas fa-shield-halved", tooltip: `${signed}: ${label}`, cssClass: "midi-qol-ac-icon-fa" });
        acTooltipParts += ` ${signed}`;
      }

      if (acResult?.coverIgnored) {
        if (this.activity?.actionType === "rwak") {
          acIcons.push({ img: "icons/skills/targeting/target-strike-gray.webp", tooltip: i18n("midi-qol.SharpShooter"), cssClass: "midi-qol-ac-icon-img" });
        } else if (this.activity?.actionType === "rsak") {
          acIcons.push({ img: "icons/skills/targeting/crosshair-triple-strike-orange.webp", tooltip: i18n("midi-qol.SpellSniper"), cssClass: "midi-qol-ac-icon-img" });
        }
      }

      if (reactionACDelta) {
        acIcons.push({ img: "modules/midi-qol/icons/reaction.svg", tooltip: `${reactionACDelta > 0 ? "+" : ""}${reactionACDelta}: ${i18n("DND5E.Reaction")}: ${reactionItemName}`, cssClass: "midi-qol-ac-icon", useDnd5eIcon: true });
        acTooltipParts += ` ${reactionACDelta > 0 ? "+" : ""}${reactionACDelta}`;
      }

      if (attackBonus) {
        const grantsFlagKey = `flags.${MODULE_ID}.grants.attack.bonus`;
        const grantsEffectNames = targetActor.allApplicableEffects()
          // @ts-expect-error fvtt-types v14 ActiveEffect
          .filter(e => !e.disabled && e.system.changes?.some(c => c.key.startsWith(grantsFlagKey)))
          .map(e => e.name)
          .toArray();
        if (grantsEffectNames.length) {
          const acDelta = -attackBonus;
          acIcons.push({ icon: "fas fa-bolt", tooltip: `${acDelta > 0 ? "+" : ""}${acDelta}: ${grantsEffectNames.join(", ")}`, cssClass: "midi-qol-ac-icon-fa" });
        }
        acTooltipParts += ` ${-attackBonus > 0 ? "+" : ""}${-attackBonus}`;
      }

      let acTooltip: string | undefined;
      if (isFinite(targetAC) && acTooltipParts !== `${effectiveAC}`) {
        acTooltip = `${effectiveAC} = ${acTooltipParts}`;
      }

      if (targetUuid) this.hitDisplayData[targetUuid] = {
        targetClass: !!targetToken.actor?.hasPlayerOwner ? "midi-qol-player-target" : "midi-qol-npc-target",
        target: hookTarget(targetToken),
        actorUuid: targetToken.actor?.uuid,
        uuid: targetUuid,
        hitStyle: "",
        attackBonus,
        ac: effectiveAC,
        acDisplay,
        acTooltip,
        baseAc: targetToken.actor?.system.attributes.ac?.value ?? 10,
        hitClass: ["hit", "critical", "hitEC"].includes(isHitResult) ? "success" : "failure",
        acClass: (targetToken.actor as Actor).hasPlayerOwner ? "" : "midi-qol-npc-ac",
        acIcons,
        hitSymbol,
        attackType: "",
        showAC: true,
        img,
        gmName: getTokenName(targetToken),
        hitResultNumeric,
        attackTotal,
        isHit: ["hit", "critical", "hitEC"].includes(isHitResult)
      };
    }
    this.#checkingTarget = undefined;
    // Hits checked again by a module's reaction (checkHits({ noTargetOnUseMacro: true })): the targets were told the
    // first time, so neither their macros nor the points run again
    if (!options.noTargetOnUseMacro) {
      await this.triggerTargetMacros(["isHit"], this.hitTargets.union(this.hitTargetsEC));
      await this.triggerTargetMacros(["isMissed"], this.targets.difference(this.hitTargets).difference(this.hitTargetsEC));
    }
    this.#persistAttackTracker();
  }

  /** Link a card roll to the card as dnd5e links the rolls it posts (Roll#getOriginatingMessage, options.rollType). */
  #linkRollToCard(roll: Roll, rollType: "attack" | "damage") {
    if (this.itemCardId) foundry.utils.setProperty(roll, "options.originatingMessage", this.itemCardId);
    const type = rollType === "damage" && isActivityType(this.activity, "heal") ? "healing" : rollType;
    if (!foundry.utils.getProperty(roll, "options.rollType")) foundry.utils.setProperty(roll, "options.rollType", type);
  }

  /**
   * Run one of dnd5e's rolls for `subject`, keeping the flags other modules put on its message config: midi rolls without
   * dnd5e's messages, so they go on the card with its next roll update (midi's, dnd5e's and core's left out). dnd5e
   * rolls on a copy of the message config.
   * @param subject the roll config's subject (the activity), which picks out this roll's configuration
   * @param roll makes the roll; its result is returned
   */
  async keepRollMessageFlags<T>(subject: unknown, roll: () => Promise<T>): Promise<T> {
    const id = Hooks.on("dnd5e.postRollConfiguration", (_rolls, config, _dialog, message) => {
      if ((config as { subject?: unknown }).subject === subject) this.addRollMessageFlags(message as { data?: Record<string, unknown> });
    });
    try { return await roll(); } finally { Hooks.off("dnd5e.postRollConfiguration", id); }
  }

  addRollMessageFlags(message: { data?: Record<string, unknown> } | undefined) {
    const data: { flags?: Record<string, unknown> } = foundry.utils.expandObject(message?.data ?? {});
    const flags = data.flags;
    if (!flags) return;
    for (const [scope, value] of Object.entries(flags)) {
      if ([MODULE_ID, "dnd5e", "core"].includes(scope) || !value || typeof value !== "object") continue;
      this.#rollMessageFlags[scope] = foundry.utils.mergeObject(this.#rollMessageFlags[scope] ?? {}, value, { inplace: false });
    }
  }
  #rollMessageFlags: Record<string, object> = {};

  /** A card update carrying the kept roll message flags; midi's own flags in the update win. */
  #withRollMessageFlags<T extends Record<string, unknown>>(updates: T): T {
    if (!Object.keys(this.#rollMessageFlags).length) return updates;
    const flags = foundry.utils.mergeObject(foundry.utils.deepClone(this.#rollMessageFlags), (updates.flags as object) ?? {}, { inplace: false });
    return { ...updates, flags };
  }

  async setAttackRoll(roll: Roll) {
    this.attackRoll = roll;
    foundry.utils.setProperty(roll, "options.midi-qol.rollType", "attack");
    this.#linkRollToCard(roll, "attack");
  }

  async setUtilityRolls(rolls: Array<Roll> | Roll | undefined | null) {
    if (!rolls) {
      this.utilityRolls = undefined;
      return;
    };
    if (rolls instanceof Roll) rolls = [rolls];
    this.utilityRolls = rolls;
    for (let roll of this.utilityRolls) foundry.utils.setProperty(roll, `options.${MODULE_ID}.rollType`, "utility");
  }

  setUtilityRoll(roll: Roll) {
    return this.setUtilityRolls([roll]);
  }

  convertRollToDamageRoll(roll: Roll.Any) {
    //@ts-expect-error
    const DamageRoll = CONFIG.Dice.DamageRoll;
    if (!(roll instanceof DamageRoll)) { // we got passed a normal roll which really should be a damage roll
      let damageType: string | undefined = MidiQOL.MQdefaultDamageType;
      if (roll.terms[0].options.flavor && getDamageType(roll.terms[0].options.flavor)) {
        damageType = getDamageType(roll.terms[0].options.flavor);
      } else if (this.activity.hasDamage) damageType = this.activity.damage!.parts[0]?.types.first();
      else if (this.activity.hasHealing) damageType = this.activity.healing!.types.first() ?? "healing";
      const message = `convertRollToDamageRoll: roll is not a damage roll, setting type to ${damageType}`;
      TroubleShooter.recordError(new Error(message));
      // DamageRoll has no static fromRoll (only D20Roll does) - mirror it, then stamp the damage type
      const damageRoll = new DamageRoll(roll.formula, roll.data, roll.options);
      Object.assign(damageRoll, roll);
      damageRoll.options.type = damageType;
      error("convertRollToDamageRoll: roll is not a damage roll", damageRoll);
      return damageRoll;
    }
    return roll;
  }

  async setDamageRoll(roll: Roll) {
    return this.setDamageRolls([this.convertRollToDamageRoll(roll)]);
  }

  /** Detail from the damage rolls; also how a rebuilt workflow gets it back */
  deriveDamage() {
    this.rawDamageDetail = createDamageDetail({ roll: this.damageRolls, activity: this.activity, defaultType: this.defaultDamageType });
  }

  deriveBonusDamage() {
    const rolls = this.bonusDamageRolls ?? [];
    this.rawBonusDamageDetail = createDamageDetail({ roll: rolls, activity: this.activity, defaultType: this.defaultDamageType });
  }

  deriveOtherDamage() {
    const rolls = this.otherDamageRolls ?? [];
    const detailOf = (rolls: Roll[]) => rolls.length ? createDamageDetail({ roll: rolls, activity: this.activity, defaultType: this.defaultDamageType }) : [];
    // Each added activity's damage marked as its own (the own other activity's unmarked, the ammunition's also as it was)
    const ids = [...new Set(["own", ...rolls.map(addedIdOfRoll)])];
    this.rawOtherDamageDetail = ids.flatMap(id => detailOf(rolls.filter(roll => addedIdOfRoll(roll) === id))
      .map(d => id === "own" ? d : { ...d, midiAdded: id, ...(id === "ammunition" ? { midiAmmunition: true } : {}) }));
  }

  /**
   * The use's damage rolls of one kind: rolled if they were not, tagged with their roll type, linked to the card, their
   * detail worked out again. Nothing clears them. Only the activity's own rolls take the first roll's properties.
   */
  async #setRollsOf(kind: "damage" | "bonus" | "other", rolls: Array<Roll> | Roll | undefined | null): Promise<void> {
    if (!rolls) {
      if (kind === "damage") { this.damageRolls = []; this.rawDamageDetail = []; }
      else if (kind === "bonus") { this.bonusDamageRolls = undefined; this.rawBonusDamageDetail = []; }
      else { this.otherDamageRolls = undefined; this.rawOtherDamageDetail = []; }
      return;
    }
    if (rolls instanceof Roll) rolls = [rolls];
    const baseRollProperties = rolls[0]?.options?.properties ?? [];
    rolls.forEach(roll => setRollOperatorEvaluated(roll));
    for (let i = 0; i < rolls.length; i++) {
      rolls[i] = await rolls[i]; // only here in case someone passes an unawaited roll
      //@ts-expect-error protected
      if (!rolls[i]._evaluated) rolls[i] = await rolls[i].evaluate();
    }
    if (kind === "damage") {
      for (let i = 1; i < rolls.length; i++) {
        foundry.utils.setProperty(rolls[i], "options.properties", (rolls[i].options?.properties ?? []).concat(baseRollProperties));
      }
      this.damageRolls = rolls;
    } else if (kind === "bonus") this.bonusDamageRolls = rolls;
    else this.otherDamageRolls = rolls;
    const rollType = { damage: "defaultDamage", bonus: "bonusDamage", other: "otherDamage" }[kind];
    for (const roll of (kind === "damage" ? this.damageRolls : kind === "bonus" ? this.bonusDamageRolls : this.otherDamageRolls) ?? []) {
      foundry.utils.setProperty(roll, `options.${MODULE_ID}.rollType`, rollType);
      this.#linkRollToCard(roll, "damage");
      if (kind === "damage") foundry.utils.setProperty(roll, "options.flavor", "");
    }
    if (kind === "damage") {
      this.flavor = i18n("DND5E.Damage");
      this.deriveDamage();
      this.damageDetail = foundry.utils.deepClone(this.rawDamageDetail);
    } else if (kind === "bonus") {
      this.deriveBonusDamage();
      this.bonusDamageDetail = foundry.utils.deepClone(this.rawBonusDamageDetail);
    } else {
      this.deriveOtherDamage();
      this.otherDamageDetail = foundry.utils.deepClone(this.rawOtherDamageDetail);
    }
    this.syncDamageMessages();
  }

  async setDamageRolls(rolls: Array<Roll> | Roll | undefined | null) {
    return this.#setRollsOf("damage", rolls);
  }

  async setBonusDamageRolls(rolls: Array<Roll> | Roll | undefined | null) {
    return this.#setRollsOf("bonus", rolls);
  }

  async setBonusDamageRoll(roll: Roll) {
    return this.setBonusDamageRolls([this.convertRollToDamageRoll(roll)]);
  }

  async setOtherDamageRolls(rolls: Array<Roll> | Roll | undefined | null) {
    return this.#setRollsOf("other", rolls);
  }

  async setOtherDamageRoll(roll: Roll) {
    return this.setOtherDamageRolls([this.convertRollToDamageRoll(roll)]);
  }

  async chooseEffects(effects: ActiveEffect.Implementation[], options) {
    if (effects.length === 0) {
      if (debugEnabled > 0)
        warn(`chooseEffect | no effects found for ${this.item.name}`);
      return [];
    }
    await this.flushCardWrites(); // a person decides next
    const chosen = await pickEffect(this.actor, effects);
    return chosen ? [chosen] : [];
  }
}
export class SavesFirstWorkflow extends Workflow {
  static flowId = "midi-qol.savesFirst";
  get postAttackRollState(): WorkflowState {
    return "midi-qol.WaitForSaves";
  }

}

/** A GM whose attack display is hit or miss only (or hidden) */
export const gmSeesOnlyHitOrMiss = () => !!game.user?.isGM && ["hitMiss", "hidden"].includes(configSettings.gmAttackDisplay ?? "full");

/** What a target's reaction to this use's attack is asked with */
export function reactionOptionsOf(workflow: Workflow) {
  const workflowOptions = foundry.utils.mergeObject(workflow.workflowOptions, { sourceActorUuid: workflow.actor.uuid, sourceItemUuid: workflow.item.uuid }, { inplace: false, overwrite: true });
  return { activity: workflow.activity, item: workflow.item, workflow, workflowOptions };
}

/** Whether the attacker's flags have the attack ignore the target's cover: ignoreCover, Spell Sniper, Sharpshooter */
export async function attackIgnoresCover(workflow: Workflow, target: TokenOrDocument): Promise<boolean> {
  const actor = workflow.actor;
  const actionType = rangeActionType(workflow.activity, { attackMode: workflow.attackMode, attacker: workflow.token, target });
  const paths: string[] = [];
  if (actor.flags?.[MODULE_ID]?.ignoreCover) paths.push(midiFlag("ignoreCover"));
  if (actionType === "rsak" && actor.flags?.dnd5e?.spellSniper) paths.push("flags.dnd5e.spellSniper");
  if (actionType === "rwak" && (actor.flags?.[MODULE_ID]?.sharpShooter || actor.flags?.dnd5e?.sharpShooter)) paths.push(midiFlag("sharpShooter"), "flags.dnd5e.sharpShooter");
  if (!paths.length) return false;
  const conditionData = createConditionData({ workflow, target, actor });
  for (const path of paths) if (await evalAllConditionsAsync(actor, path, conditionData)) return true;
  return false;
}

/**
 * The attack bonus a target grants (grants.attack.bonus.all plus .<actionType>), noted on the attacker as evaluated;
 * nothing when it is already in a single target's attack roll (attackRollParts). `sign` -1: as a defence roll counts it.
 */
export async function grantedAttackBonus(workflow: Workflow, targetActor: Actor.Implementation, sign: 1 | -1 = 1): Promise<number> {
  const granted = workflow.grantedAttackBonusInRollUuid === targetActor.uuid ? undefined : targetActor.flags?.[MODULE_ID]?.grants?.attack?.bonus;
  let bonus = 0;
  if (!granted) return bonus;
  for (const key of ["all", workflow.activity.actionType]) {
    const value = granted[key];
    if (!value) continue;
    bonus += sign * (Number.isNumeric(value) ? Number(value) : (await new Roll(`${value}`, targetActor.getRollData()).evaluate()).total ?? 0);
    foundry.utils.setProperty(workflow.actor, `flags.midi.evaluated.grants.attack.bonus.${key}`, { value: bonus, effects: [`${targetActor.name}`] });
  }
  return bonus;
}

/**
 * A workflow that applies a given damage roll (or total and type) to targets, through a damage activity on a temporary
 * item; it starts when constructed.
 */
export class DamageOnlyWorkflow extends Workflow {
  static flowId = "midi-qol.damageOnly";
  /** @deprecated use itemCardUuid */
  get itemCard(): ChatMessage.Implementation | undefined {
    if (!deprecation("midi-qol | DamageOnlyWorkflow#itemCard is deprecated: use itemCardUuid.", { since: "14.6.9", until: "14.8.0", once: true })) return undefined;
    return this.itemCardUuid ? fromUuidSync(this.itemCardUuid) as ChatMessage.Implementation | undefined : undefined;
  }
  ready!: Promise<void>;
  constructor(
    actor: Actor.Implementation | null,
    token: Token.Implementation,
    damageTotal: number,
    damageType: string,
    targets: Token.Implementation[],
    roll: Roll,
    options: {
      flavor: string,
      itemCardUuid: string,
      damageList: DamageListEntry[],
      /** The damage is the workflow's other damage */
      useOther?: boolean,
      itemData: Item.Source,
      isCritical: boolean,
      item?: Item,
      storeWorkflow?: boolean
    }) {
    if (options.storeWorkflow === undefined) options.storeWorkflow = true;
    if (!actor) actor = token.actor ?? targets[0]?.actor;
    // A target with no canvas token (another level or scene) stays as its document
    const theTargets = Array.from(targets).map(t => tokenOf(tokenFor(t)) ?? tokenFor(t)).filter(t => !!t);
    let damageRoll = roll;
    if (!damageRoll) {
      // @ts-expect-error no dnd5e-types
      damageRoll = new CONFIG.Dice.DamageRoll(`${damageTotal}`, {}, { type: damageType }).evaluateSync();
    }
    let theItem: Item.Implementation | null = null;
    const extraItemData = {
      name: options.flavor ?? "Damage Only Workflow",
      type: "feat", _id: foundry.utils.randomID(),
      system: {
        activities: {
          dnd5eactivity000: {
            type: "damage",
            _id: foundry.utils.randomID(),
            damage: {
              parts: [{ custom: { enabled: true, formula: damageRoll.formula }, types: [damageRoll.options.type] }],
            },
            range: {
              override: true,
              units: ""
            },
            midiProperties: {
              ignoreTraits: [],
              triggeredActivityId: "none",
              triggeredActivityConditionText: "",
              triggeredActivityTargets: "targets",
              triggeredActivityRollAs: "self",
              forceConfigDialog: "default",
              forceRollDialog: "default",
              forceDamageDialog: "default",
              confirmTargets: "default",
              autoTargetType: "any",
              autoTargetAction: "default",
              automationOnly: false,
              otherActivityCompatible: true,
              identifier: ""
            },
            target: {
              affects: {
                type: "creature",
                special: ""
              }
            }
          }
        },
      }
    }
    // A synthetic item with one damage activity: the card needs an activity
    if (options.item || options.itemData) {
      let itemData: any = options.item ? options.item.toObject() : options.itemData;
      if (itemData.system?.activities) delete itemData.system.activities;
      itemData = foundry.utils.mergeObject(itemData, extraItemData, { inplace: false });
      foundry.utils.setProperty(itemData, midiFlag(`syntheticItem`), true);
      foundry.utils.setProperty(itemData, "_id", itemData._id ?? foundry.utils.randomID());
      theItem = new CONFIG.Item.documentClass(itemData, { parent: actor });
    } else {
      foundry.utils.setProperty(extraItemData, midiFlag(`syntheticItem`), true);
      //@ts-expect-error no dnd5e types
      theItem = new CONFIG.Item.documentClass(extraItemData, { parent: actor });
    }
    if (!theItem) throw new Error("DamageOnlyWorkflow | could not create synthetic item"); // cannot return before super()

    theItem.prepareData();
    // @ts-expect-error no dnd5e-types
    theItem.prepareFinalAttributes();
    // @ts-expect-error no dnd5e-types
    super(actor, theItem.system.activities.contents[0], ChatMessage.getSpeaker({ token, actor }), new Set(theTargets), { event: shiftOnlyEvent as KeyboardEvent, workflowOptions: { quiet: "all" } });
    this.damageOnly = true;
    this.flavor = options.flavor;
    this.defaultDamageType = GameSystemConfig.damageTypes[damageType]?.label ?? damageType;
    this.stateTransitionCount = 0;

    if (options.itemCardUuid) this.itemCardUuid = options.itemCardUuid;
    // On another workflow's card it has no card of its own: an id of its own tags the rolls it adds there (addedBy)
    if (this.itemCardUuid && this.itemCardUuid !== "new") this.id = foundry.utils.randomID();
    // Undo is kept by workflow id: one on its own card saves it once the card exists (WorkflowState_Start)
    if (configSettings.undoWorkflow && this.id) saveUndoData(this);
    this.useOther = options.useOther ?? false;
    this.ready = (this.useOther ? this.setOtherDamageRolls([damageRoll]) : this.setDamageRolls([damageRoll])).then(async () => {
      if (!this.useOther) this.damageTotal = damageTotal;
      this.isCritical = options.isCritical ?? false;
      this.suspended = false;
      await this.performState("midi-qol.Start");
    });
    return this;
  }
  get otherDamageFlavor() {
    return this.useOther && this.flavor ? this.flavor : super.otherDamageFlavor;
  }
}

/**
 * A use of an activity by a trap: started when constructed, with attack and damage rolls fast-forwarded, on the given
 * targets rather than the player's; an area activity's template is placed at the given location.
 */
export class TrapWorkflow extends Workflow {
  static flowId = "midi-qol.trap";
  templateLocation: { x: number, y: number, direction?: number, removeDelay?: number, centred?: boolean } | undefined;
  targetsPassedToConstructor: boolean;
  /** The targets it was given: an area with no location to place it at goes to these */
  givenTargets: Token[] = [];
  constructor(
    actor: Actor,
    activity: Activity,
    targets: Array<Token> | undefined,
    templateLocation: { x: number, y: number, direction?: number, removeDelay?: number, centred?: boolean } | undefined = undefined,
    _trapSound: { playlist: string, sound: string } | undefined = undefined,
    event: any = {},
    _storeWorkflow: boolean = false,
    /** For a use already under way (completeActivityUse's templateLocation): that use runs it, it doesn't start itself */
    use: { workflowOptions?: WorkflowOptions } | undefined = undefined) {
    super(actor, activity, speakerFor({ actor }), new Set(targets ?? []), { event, storeWorkflow: false, ...(use ? { workflowOptions: use.workflowOptions } : {}) });
    this.targetsPassedToConstructor = targets !== undefined;
    this.givenTargets = [...(targets ?? [])];
    if (templateLocation) this.templateLocation = templateLocation;
    // Dialogs skipped by fastForward options, not an event: a passed event lacks the target dnd5e's buildPost expects
    this.rollOptions.event = undefined;
    this.rollOptions.fastForwardAttack = true;
    this.rollOptions.fastForwardDamage = true;
    this.suspended = false;
    if (use) return this;
    // Its targets go with its use, not through the player's: a trap leaves those alone
    const targetsToUse = this.targetsPassedToConstructor && targets?.length ? new Set(targets) : undefined;
    // @ts-expect-error no dnd5e-types
    this.activity.use({ configure: false, workflow: this, midiOptions: { workflowOptions: this.workflowOptions, ...(targetsToUse ? { targetsToUse } : {}) } }, {}, {})
    return this;
  }

  get workflowType() { return "TrapWorkflow" }

  override stateAfter(event: WorkflowEvent): WorkflowState {
    if (this.currentStep === "midi-qol.WaitForAttackRoll" && event === "attackRolled") return "midi-qol.AttackRollComplete";
    if (this.currentStep === "midi-qol.WaitForDamageRoll") return event === "damageRolled" ? "midi-qol.DamageRollComplete" : this.currentAction;
    return super.stateAfter(event);
  }

}

/**
 * A workflow that never runs its steps (every step suspends): it gives code outside a use a workflow's data to read,
 * such as macro data or what an attacker and target can see.
 */
export class DummyWorkflow extends Workflow {
  _dummyActor: Actor.Implementation | undefined;
  //@ts-expect-error dnd5e v10
  constructor(actor: globalThis.dnd5e.documents.Actor5e, activity: any, speaker, targets, options: any) {
    options.noTemplateHook = true;
    super(actor, activity, speaker, targets, options);
    this._dummyActor = actor;
    this.advantage = options?.advantage;
    this.disadvantage = options?.disadvantage
    this.rollOptions.fastForward = options?.fastForward;
  }

  override get actor(): Actor.Implementation {
    return this._dummyActor ?? super.actor;
  }

  async performState(newState: WorkflowState) {
    return super.performState("midi-qol.Suspend");
  }
}

// The classes a card's workflow is rebuilt as: a damage-only workflow's card as a Workflow (its state says damage-only)
const RESTORABLE_WORKFLOWS: Record<string, typeof Workflow> = { Workflow, SavesFirstWorkflow, UserWorkflow: Workflow, DamageOnlyWorkflow: Workflow };

/** A workflow class defined outside this file (a rule's) that a card's workflow may be rebuilt as */
export function registerRestorableWorkflow(workflowClass: typeof Workflow): void {
  RESTORABLE_WORKFLOWS[workflowClass.name] = workflowClass;
}

// `options` arg for Workflow
type WorkflowConstructorOptions = InexactPartial<{
  chatCardUuid: string;
  readOnly: boolean;
  event: MouseEvent | KeyboardEvent;
  item: Item.Implementation;
  /** @deprecated since 14.6.9: has no effect */
  noOptionalRules: boolean;
  noTemplateHook: boolean;
  rollOptions: WorkflowRollOptions
  storeWorkflow: boolean;
  token: Token.Implementation;
  workflowOptions: WorkflowOptions
}>;


// `workflowOptions`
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
  attackSplit: { index: number, count: number, ammunition?: string };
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
  coverOrigin: { x: number, y: number, elevation?: number };
  templateUuid: string;
  preSelectedTargetUuids: string[];
  // UUID of the over-time effect that triggered this workflow, used by overtime processing.
  overTimeEffectUuid: string;
  /** An over-time effect's use (utils doOverTimeEffect); CAT reads it too */
  isOverTime: boolean;
  /** Launched by another use (a Then activity, a chain, an entry's `use`), not chosen: never a spell's casting */
  isTriggered: boolean;
  // A teleport's destinations, or "button" to leave a Plan: Auto teleport to the card's button.
  teleport: TeleportOption;
}>

// Workflow's `rollOptions`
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
  }[]
}

// `context` passed to some functions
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
  item: Item.Source & { uuid?: string | null };
  itemCardUuid?: string;
  itemData: Item.Source & { uuid?: string | null };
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
}

export interface AugmentedEvent extends Event {
  shiftKey: boolean;
  altKey: boolean;
  ctrlKey: boolean;
  metaKey: boolean;
  type: string;
}

/**
 * The natural roll of a die term: its active dice's faces summed, so a replacement die such as 2d10 counts as a whole.
 * With `counted`, the values they count as (a minimum or maximum changes those).
 */
function activeDiceTotal(term: foundry.dice.terms.DiceTerm | undefined, counted = false): number | undefined {
  const active = term?.results?.filter(r => r.active);
  if (!active?.length) return undefined;
  return active.reduce((sum, r) => sum + Number(counted ? r.count ?? r.result : r.result), 0);
}

/**
 * damageModifiers contributor "midi-qol.targetedBonuses": a use's damage bonuses chosen for particular targets
 * (rollBonuses), each added to its targets' damage only.
 */
export const targetedDamageBonusContributor = {
  stage: "bonus" as const,
  for(query: { options: { midi?: { itemCardUuid?: string, targetUuid?: string } } }) {
    const midi = query.options?.midi;
    if (!midi?.itemCardUuid || !midi.targetUuid) return undefined;
    const workflow = Workflow.getWorkflow(midi.itemCardUuid);
    return workflow?.targetedDamageBonuses.filter(bonus => bonus.targets.includes(midi.targetUuid!))
      .map(bonus => ({ types: [bonus.type], amount: bonus.amount, label: bonus.label }));
  }
};

// What midi itself does at every point of a use (steps/usePoints.ts), in the order it always has
addUseAdapter("midi-qol.onUse", USE_ORDER.onUse, async ({ workflow, phase, step }) => { await workflow.callOnUseMacrosForAction(phase, step); });
addUseAdapter("midi-qol.rules", USE_ORDER.rules, async ({ workflow, phase, step, inline }) => { if (!inline) await raiseUseEvents(workflow, phase, step); });
addUseAdapter("midi-qol.cues", USE_ORDER.cues, async ({ workflow, phase, step, inline }) => {
  if (inline) return;
  raiseStepCues(workflow, phase, step);
  const presenting = stepPresentationWait(workflow, phase, step);
  if (presenting) await presenting;
});
addUseAdapter("midi-qol.hooks", USE_ORDER.hooks, async context => {
  if (await context.workflow.callHooksForAction(context.phase, context.step) === false) context.cancel();
});

/** A roll's advantage mode from its die's options (a roll module's roll with no advantageMode); undefined if neither */
function termsAdvantageMode(roll: Roll | undefined): number | undefined {
  // @ts-expect-error no dnd5e-types
  const { advantage, disadvantage } = roll?.terms?.[0]?.options ?? {};
  if (advantage === disadvantage) return advantage ? 0 : undefined;
  return advantage ? 1 : -1;
}
