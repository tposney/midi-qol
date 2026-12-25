import { defineLifeStateService } from "./module/services/lifeState/service.js";
import { registerMidiLifeState } from "./module/services/lifeState/provider.js";
import { defineTargetACService } from "./module/services/targetAC/service.js";
import { consumeUsage, usageChoices, usageConfig, usageLevel } from "./module/lib/usage.js";
import { handsApi, registerHands, registerHandsKeys, watchThrownWeapons } from "./module/services/hands.js";
import { setupEntryRollNotes } from "./module/lib/entries/rollNotes.js";
import { traceApi } from "./module/api/trace.js";
import { factsApi, interceptionApi } from "./module/api/contracts.js";
import { USE_ORDER } from "./module/steps/usePoints.js";
import { PLACES, placedOn, registerWorldFacts } from "./module/lib/worldFacts.js";
import { registerFactExpiry } from "./module/lib/factExpiry.js";
import { registerCreatureRules } from "./module/lib/creatureRules.js";
import { announcedTargetHandlers, registerTargetPlaces } from "./module/lib/targetPlaces.js";
import { registerNamedReactions } from "./module/services/responses/provider.js";
import { registerRagingRule } from "./rules/raging.js";
import { registerVitalityItemRule } from "./rules/vitalityItem.js";
import { defineUseFlowService } from "./module/services/useFlow/service.js";
import { registerActiveDefenceRule } from "./rules/activeDefence/index.js";
import { registerChallengeModeArmorRule } from "./rules/challengeModeArmor.js";
import { registerMaxDRValueRule } from "./rules/maxDRValue.js";
import { registerCheckFlankingRule } from "./rules/flanking/index.js";
import { defineOutcomeServices } from "./module/services/outcomeRules/service.js";
import { registerNearbyAllyRangedRule } from "./rules/nearbyAllyRanged.js";
import { registerCriticalSavesRule } from "./rules/criticalSaves.js";
import { registerSculptCarefulContributor } from "./rules/sculptCareful.js";
import { registerOptionalCritRule } from "./rules/optionalCritRule.js";
import { optionalRulesApi } from "./rules/registry.js";
import { conditionRulesApi } from "./rules/conditionRules.js";
import { registerNearbyFoeRule } from "./rules/nearbyFoe.js";
import { registerInvisAdvantageRule } from "./rules/invisAdvantage.js";
import { registerHiddenAdvantageRule } from "./rules/hiddenAdvantage.js";
import { registerKnowledgeHover } from "./module/apps/hub/knowledgeHover.js";
import { answerForm, askOwner, registerOwnerForm, registerOwnerForms } from "./module/lib/askOwner.js";
import { defineCombatRecordService } from "./module/services/combatRecord/service.js";
import { registerCombatRecorder } from "./plugins/combatRecorder.js";
import { registerCreatureKnowledge } from "./module/lib/creatureKnowledge.js";
import { registerAutoAnimationsPresenter } from "./plugins/autoAnimations.js";
import { registerLayoutSettings, setupTrackerPopout } from "./module/apps/hub/layout.js";
import { registerArrowKeysSetting } from "./module/lib/arrowKeys.js";
import { setupOriginCleanup } from "./module/lib/originCleanup.js";
import { registerRemindersSetting } from "./module/apps/hub/reminders.js";
import { useOptionsApi } from "./module/services/useOptions/registry.js";
import { diceControlHTML, wireDicePickers } from "./module/lib/dicePicker.js";
import { definePromptControlsService } from "./module/services/promptControls/service.js";
import { defineDiceRerollService, diceChoices, pickDice, rerollChosen, rerollDice, suggestLowChoices } from "./module/services/diceReroll/service.js";
import { installAfterUseDialog } from "./module/activities/afterUseDialog.js";
import { isEphemeralToken, tokenFor, tokenOf } from "./module/lib/tokenResolver.js";
import { genericActionsApi, registerGenericActionBasics } from "./module/services/genericActions/registry.js";
import { checkInput, compactRow, CONFIG_PARTS, isOwnSheet, numberInput, registerConfigPart, statusLine, textInput } from "./module/services/genericActions/configSection.js";
import { ObjectSettings, registerObjectSettings } from "./module/apps/ObjectSettings.js";
import { _userInitiatedTarget } from "./module/utils.js";
import { setupTurnModel, turnModelApi } from "./module/services/turnModel/model.js";
import { hudApi, registerHudSetting, setupHuds } from "./module/services/turnModel/hud.js";
import { registerTurnHudConfig } from "./module/apps/TurnHudConfig.js";
import { setupArgon } from "./module/services/turnModel/argon.js";
import { clickToAttackApi, registerClickToAttackSetting, setupClickToAttack } from "./module/services/clickToAttack/service.js";
import { defineMultiattackPlansService, multiattackApi, setupMultiattackPlans } from "./module/services/multiattack/plans.js";
// midi's Multiattack table registers as another module would (in midi-qol.registerServices)
import { defineMidiMultiattack } from "./module/services/multiattack/run.js";
import { holdsApi, registerHolds } from "./module/lib/holds.js";
import { setupCardScan } from "./module/lib/cardScan.js";
import { setupSaveCover } from "./module/lib/saveCover.js";
import { HoldPanel, setupHoldPanel } from "./module/apps/HoldPanel.js";
import { deferredApi, registerDeferredUses } from "./module/lib/deferred.js";
import { defineDeferredTriggersService, offerRelease, readierOf, registerDeferredTriggers, watchesTriggers, whoMatches } from "./module/lib/deferredTriggers.js";
import { checklistApi, setupChecklist } from "./module/lib/checklist.js";
import { ChecklistPanel, registerChecklistSetting, setupChecklistPanel } from "./module/apps/ChecklistPanel.js";
import { hubApi, setupHub } from "./module/apps/hub/setup.js";
import { setupUserSettings } from "./module/lib/userSettings.js";
import { setupGenericActionsHUD } from "./module/services/genericActions/hud.js";
import { registerDefaultGenericActions } from "./module/services/genericActions/defaults.js";
import { registerGrappleGenericActions } from "./module/services/genericActions/grapple.js";
import { defineMovementService, setupMovementActions, setupMovementEnforcement } from "./module/services/economy/movement.js";
import { TurnHudConfig as PlayerSettingsView } from "./module/apps/TurnHudConfig.js";
import { registerCardWaits } from "./module/lib/cardWaits.js";
import { registerMidiActionModels } from "./module/lib/entries/actionModels.js";
import { internals } from "./module/api/internals.js";
import { registerRulesSummary } from "./module/apps/rulesSummary.js";
import { VisualsEditor, registerVisualsEditorControls } from "./module/apps/VisualsEditor.js";
import { registerEntriesPart } from "./module/apps/entriesPart.js";
import { ruleProblems } from "./module/lib/entries/entryModel.js";
import { formatRuleText, parseRuleText } from "./module/lib/entries/ruleText.js";
import { mountEntries } from "./module/apps/entriesForm.js";
import { registerOverlayPart } from "./module/apps/overlayPart.js";
import { registerRollDialogBonuses } from "./module/lib/rollDialogBonuses.js";
import { defineSettingNeedsService } from "./module/services/settingNeeds/service.js";
import { defineEntryServices, registerMidiEntryContributors } from "./module/lib/entries/editorServices.js";
import { registerMidiConditionPhrases } from "./module/lib/entries/conditionVocabulary.js";
import { defineEntryAutomationsService, registerMidiAutomationReaders } from "./module/lib/entries/automations.js";
import { defineTokenVisualsService, refreshTokenVisuals, setupTokenVisuals, tokenVisuals } from "./module/services/tokenVisuals/service.js";
import { registerTokenVisualProviders } from "./module/services/tokenVisuals/providers.js";
import { activityTypeSteps, activityTypeStepsMarkdown } from "./module/activities/activityTypeSteps.js";
import { registerMidiIssueContributors } from "./module/services/economy/issues.js";
import { setupLedgerEvents } from "./module/services/economy/ledger.js";
import { economyApi } from "./module/services/economy/api.js";
import { turnEventsApi } from "./module/lib/turnEvents.js";
import { defineRevealPolicyService, reveals } from "./module/services/revealPolicy/service.js";
import { defineTokenNamesService } from "./module/services/tokenNames/service.js";
import { settingsApi } from "./module/lib/settingsRegistry.js";
import { applyOverviewLevels, overviewFeatures, overviewProfiles } from "./module/lib/settingsOverview.js";
import { useTrace, saveUseTrace } from "./module/lib/useTrace.js";
import { why } from "./module/lib/why.js";
import { preview } from "./module/lib/preview.js";
import { entriesApi, registeredEvents, registerMidiEntryActions, watchEntryHomes } from "./module/lib/entries/engine.js";
import { registerTriggers } from "./module/lib/entries/triggerTypes.js";
import { registerOvertimeEntries } from "./module/lib/entries/overtime.js";
import { registerEntryRollBonuses } from "./module/lib/entries/rollBonuses.js";
import { registerOptionalFlagBonuses } from "./module/services/rollBonuses/optionalFlags.js";
import { registerOtherActivityCost } from "./module/services/rollBonuses/otherActivityCost.js";
import { registerUseEvents } from "./module/lib/entries/useEvents.js";
import { bridgeContractEvents } from "./module/lib/entries/contractEvents.js";
import { registerBearerEvents } from "./module/lib/entries/bearerEvents.js";
import { offerOpportunity, registerMovementEvents } from "./module/lib/entries/movementEvents.js";
import { registerEconomyActions } from "./module/lib/entries/economyActions.js";
import { registerSlotActions } from "./module/lib/entries/slotActions.js";
import { registerCastReactions } from "./module/lib/entries/castReactions.js";
import { registerAreaMoveActions } from "./module/lib/entries/areaMove.js";
import { registerTriggerEntries } from "./module/lib/entries/triggerEntries.js";
import { registerAreaEvents } from "./module/lib/entries/areaEvents.js";
import { registerMagicalEffects } from "./module/lib/magicalEffects.js";
import { registerServiceEvents } from "./module/lib/entries/serviceEvents.js";
import { registerRedirection } from "./module/lib/entries/redirection.js";
import { rulesApi } from "./module/lib/entries/rules.js";
import { registerMidiVocabulary } from "./module/lib/entries/midiVocabulary.js";
import { loadVocabularies, registerVocabularySetting } from "./module/lib/entries/vocabulary.js";
import { registerCreatureSettings } from "./module/lib/entries/config.js";
import { overlayToEdit, overlayDiff, applyOverlayData, applyOverlayDataToWorld, registerOverlay, registerOverlayPack, registerOverlayPacks, registerOverlayPackSetting, registerWorldOverlays, overlaySources, saveAsOverlay, unregisterOverlayPack, watchOverlayAuthoring, watchOverlayData, watchOverlayPackMenu, automationReport } from "./module/lib/entries/overlays.js";
import { definePresentersService } from "./module/services/presenters/service.js";
import { cueForViewer, registerCues } from "./module/lib/cues.js";
import { registerCarried } from "./module/lib/carried.js";
import { registerActivityActions, takeAction } from "./module/lib/entries/activityActions.js";
import { registerActionFeatures } from "./module/lib/entries/actionFeatures.js";
import { registerMacroAction } from "./module/lib/entries/macroAction.js";
import { registerUseChanges } from "./module/lib/entries/useChanges.js";
import { registerEntryOffers } from "./module/lib/entries/offers.js";
import { registerCastingOffers } from "./module/lib/entries/castingOffers.js";
import { registerResponseEvents } from "./module/lib/entries/responseEvents.js";
import { registerReactionOffers } from "./module/lib/entries/reactionOffers.js";
import { outcomes } from "./module/lib/outcomes.js";
import { registerTag, registerMidiTags, tagValue, tagNames, tagDefinition, replacedTags, tagsView } from "./module/lib/tags.js";
import { installFixedDice, withFixedDice } from "./module/lib/fixedDice.js";
import { installWorkarounds } from "./workarounds/index.js";
import { run as runTestUse } from "./module/lib/testKit.js";
import { installUse } from "./module/activities/useRelaunch.js";
import { useAs } from "./module/activities/use.js";
import { confirmTargets, setupTargets } from "./module/activities/useTargets.js";
import { attachRegionActivityBehavior, registerRegionForms } from "./module/activities/regions.js";
import { registerChooseTokensForm } from "./module/services/targetConfirmation/chooseTokens.js";
import { planTeleport } from "./module/activities/teleport.js";
import { cardDamageRolls, cardsApi } from "./module/lib/cardState.js";
import { installFormulaAndPlacement } from "./module/rolls/formula.js";
import { installAttackRolls } from "./module/rolls/attack.js";
import { installDamageRolls } from "./module/rolls/damage.js";
import { adoptedActivityTypes } from "./module/activities/activityPrototype.js";
import { computeDistance } from "./module/services/distance/provider.js";
import { compatibilityLine, deprecation, isRemoved, removedError, setupCompatibilityLine } from './module/lib/compatLine.js';
import { UNMEASURABLE_DISTANCE, getDistance, measureTokens } from "./module/services/distance/service.js";
import { rollFieldLocalizations, rollFieldMappings } from "./module/rollFields.js";
import "./module/damageAbsorption.js";
import { registerScenePlayersSee } from './module/lib/playersSee.js';
import { PlayerView } from './module/apps/PlayerView.js';
import { registerSettings, fetchParams, configSettings, checkRule, enableWorkflow, fetchSoundSettings,  collectSettingData, exportSettingsToJSON, importSettingsFromJSON, safeGetGameSetting, shouldDisplaySaveDC, triggeredActivityTargetOptions, triggeredActivityRollAsOptions, resetConfigSettingsToDefaults, setTokenDocumentSets, migrateClientToUserSettings, syncVisualsFlag } from './module/settings.js';
import { decodeWorkflowOptions, encodeWorkflowOptions, registerWorkflowOptionsSchema } from "./module/lib/workflowOptionsCodec.js";
import { preloadTemplates } from './module/preloadTemplates.js';
import { checkModules, setupModules } from './module/setupModules.js';
import { itemPatching, visionPatching, actorAbilityRollPatching, readyPatching, initPatching, addDiceTermModifiers, computeAbilityAdvantage, computeSkillAdvantage, computeToolAdvantage, processWoundedStatus, getActorWoundedSemaphore, actorEffectsSettled } from './module/patching.js';
import { MidiDependentsRegistry } from './module/lib/MidiDependentsRegistry.js';
import { initHooks, readyHooks, setupHooks } from './module/Hooks.js';
import { setupCATIntegration } from './module/catIntegration.js';
import { setupRegionMagic } from './module/regionMagic.js';
import { setupMagicSight, drawnMagicSight } from './module/magicSight.js';
import { SaferSocket, initGMActionSetup, registerInboxRollMode, setupSocket, socketlibSocket, unTimedExecuteAsGM, timedExecuteAsGM } from './module/GMAction.js';
import { setupSheetQol } from './module/sheetQOL.js';
import { TrapWorkflow, DamageOnlyWorkflow, Workflow, DummyWorkflow, targetedDamageBonusContributor } from './module/Workflow.js';
import { addConcentrationDependent, damageTotals, sumRolls, addRollTo, addRollToAsync, applyTokenDamage, applyTokenDamageMany, canSee, canSense, canSenseModes, checkDistance, checkIncapacitated, checkNearby, chooseEffect, pickEffect, completeItemUse, computeCoverBonus, getCoverBonus, tokenAtPosition, createConditionData, throttledUpdate, displayDSNForRoll, doConcentrationCheck, doOverTimeEffect, evalAllConditions, evalCondition, findNearby, findNearbyCount, getCachedDocument, getChanges, getConcentrationEffect, getTokenDocument, getOrCreateTokenForActor, getOrCreateTokenForActorAsSet, getTokenPlayerName, getTokenPlayerNameForUser, getTraitMult, hasCondition, hasUsedBonusAction, hasUsedReaction, isValidTarget, midiRenderAttackRoll, midiRenderBonusDamageRoll, midiRenderDamageRoll, midiRenderOtherDamageRoll, midiRenderRoll, fromActorUuid, playerFor, playerForActor, answererFor, configLabel, raceOrType, reactionDialog, removeHiddenCondition, removeInvisibleCondition, removeReactionUsed, setActionUsed, setBonusActionUsed, setReactionUsed, hasUsedAction, tokenForActor, typeOrRace, validRollAbility, actorFromUuid, removeActionUsed, removeBonusActionUsed, getCheckRollModeFor, getSaveRollModeFor, completeActivityUse, checkActivityRange, unseenTargets, totalCoverTargets, modifyDamageBy, convertDuration, splitOvertimeSpec, isRangeCheckable, activityRanges, getItemFromEffectOrigin, addDependent, pendingCardChanges, createDamageDetail, activityHasEmanationNoTemplate, getVitalityItem, getVitalityValue, getVitalityMax, hasVitalitySystem, resolveItemMacro, resolveActivityMacro, setupMidiFlagTypes, initCoverConstants, ReactionDialog, sizeNumeric, restoreWorkflowTokenSets, setupMarkerChecks, setupCheckVision, toggleStatus, queueActorEffects } from "./module/utils.js";
import { addFollowUp } from './module/followUps.js';
import { highlightTokens } from './module/lib/tokenHighlight.js';
import { ConfigPanel, openSettingsPanel } from './module/apps/ConfigPanel.js';
import { defineStatisticsService } from './module/services/statistics/service.js';
import { registerStatisticsFeed } from './module/lib/statisticsFeed.js';
import { MidiKeyManager } from './module/MidiKeyManager.js';
import { MidiSounds } from './module/midi-sounds.js';
import { addUndoChatMessage, getUndoQueue, removeMostRecentWorkflow, showUndoQueue, undoMostRecentWorkflow } from './module/undo.js';
import { UndoWorkflow, showUndoWorkflowApp } from './module/apps/UndoWorkflow.js';
import { TroubleShooter } from './module/apps/TroubleShooter.js';
import { notifyFeatureOverlaps, setupFeatureOverlaps } from './module/featureOverlaps.js';
import { TargetConfirmationDialog } from './module/apps/TargetConfirmation.js';
import { TargetConfirmationConfig } from './module/apps/TargetConfirmationConfig.js';
import { setupActivityTypes } from './module/activities/types.js';
import { RollModifierTracker } from './module/lib/RollModifierTracker.js';
import { TokenDocumentSet, setupTokenSetMode, tokenSetDocumentMode } from './module/lib/tokenDocumentSet.js';
import { injectMidiCompletions } from './module/lib/midiCompletions.js';
import { convertOvertimeAsked } from './module/apps/entriesPart.js';
import { editGivenRules } from './module/apps/givenRulesEditor.js';
import { rulesFromOnUse } from './module/lib/entries/onUseConvert.js';
import { ENTRIES_KEY } from './module/lib/entries/givenEntries.js';
import { ConditionEditor } from './module/apps/ConditionEditor.js';
import { ConditionBuilder } from './module/apps/ConditionBuilder.js';
import { DependentsExplorer } from './module/apps/DependentsExplorer.js';
import { MidiActivityChoiceDialog } from './module/apps/MidiActivityChoiceDialog.js';
import { MidiRollChoiceDialog } from './module/apps/MidiRollChoiceDialog.js';
import { ModuleReviewDialog } from './module/apps/ModuleReviewDialog.js';
import { SoundConfigPanel } from './module/apps/SoundConfigPanel.js';
import { registerHandlebarsHelpers } from './module/lib/HandlebarsHelpers.js';
import { MidiRegionActivityBehaviorType } from './module/regionBehaviors/MidiRegionActivityBehaviorType.js';
import { MidiRegionLightBehaviorType } from './module/regionBehaviors/MidiRegionLightBehaviorType.js';
import { registerMovementCostActivityBehavior } from './module/regionBehaviors/movementCostActivityBehavior.js';
import { MidiRegionBarrierBehaviorType } from './module/regionBehaviors/MidiRegionBarrierBehaviorType.js';
import { MidiRegionBehaviorConfig } from './module/apps/MidiRegionBehaviorConfig.js';
import { registerHubKeys } from "./module/apps/hub/MidiHub.js";
import { itemDropApi, registerItemDrop } from "./module/services/itemDrop.js";
import { choiceKinds, choiceSources, registerChoiceKind, registerChoiceSource } from "./module/lib/choices.js";

// Register macro-autocomplete hook handler at module load time so it's
// ready before macro-autocomplete fires "macro-autocomplete.ready" in its ready hook.
injectMidiCompletions();

export function getCanvas(): foundry.canvas.Canvas | undefined {
  if (!canvas || !canvas.scene) {
    error("Canvas/Scene not ready - roll automation will not function");
    return undefined;
  }
  return canvas;
}

export let ceInterface: {
  findEffects: () => ActiveEffect.Implementation[];
  findEffect: (input: {
    folderId?: string,
    effectId?: string,
    effectName?: string
  }) => ActiveEffect.Implementation | null;
  hasEffectApplied: (input: {
    effectId?: string,
    effectName?: string,
    uuid?: string
  }) => boolean;
  addEffect: (input: {
    effectId?: string,
    effectName?: string,
    effectData?: ActiveEffect.CreateData,
    uuid?: string,
    overlay?: boolean,
    origin?: string | null,
  }) => Promise<ActiveEffect.Implementation[]>;
  removeEffect: (input: {
    effectId?: string,
    effectName?: string,
    uuid?: string,
    origin?: string | null,
  }) => Promise<void>;
  toggleEffect: (input: {
    effectId?: string,
    effectName?: string,
    uuids?: string[],
    overlay?: boolean;
    prioritizeTargets?: boolean;
    origin?: string | null
  }) => Promise<void>
} | undefined;

export let debugEnabled = 0;
// 0 = none, warnings = 1, debug = 2, all = 3
/**
 * Logs to the console with midi's prefix, only when midi's debug level is debug or all.
 * @param args what to log
 */
export let debug = (...args: any[]) => { if (debugEnabled > 1) console.log("DEBUG: midi-qol | ", ...args) };
/**
 * Logs to the console with midi's prefix.
 * @param args what to log
 */
export let log = (...args: any[]) => console.log("midi-qol | ", ...args);
/**
 * Logs a console warning with midi's prefix, only when midi's debug level is warn or above.
 * @param args what to log
 */
export let warn = (...args: any[]) => { if (debugEnabled > 0) console.warn("midi-qol | ", ...args) };
export let error = (...args: any[]) => console.error("midi-qol | ", ...args);
// export let allDamageTypes;
export const MODULE_ID = "midi-qol";

const { StringField, NumberField } = foundry.data.fields;

export let i18n = (key: SelectOptionValue) => {
  const k = typeof key === "object" ? key.label : key;
  return game.i18n?.localize(k) ?? k;
}

export let i18nFormat = (key: string, data = {}) => {
  return game.i18n?.format(key, data) ?? key;
}

export function getStaticID(id: string): string {
  id = `dnd5e${id}`;
  if (id.length >= 16) return id.substring(0, 16);
  return id.padEnd(16, "0");
}

export let setDebugLevel = (debugText: string) => {
  debugEnabled = { "none": 0, "warn": 1, "debug": 2, "all": 3 }[debugText] || 0;
  // 0 = none, warnings = 1, debug = 2, all = 3
  if (debugEnabled >= 3) CONFIG.debug.hooks = true;
}

export async function busyWait(milliSeconds: number) {
  return (new Promise(resolve => setTimeout(resolve, milliSeconds)));
}

/** The `flags.midi-qol.*` effect change keys midi registers with DAE, each with the field type DAE applies it as */
export let midiFlags: { name: string, type?: string | foundry.data.fields.DataField.Any | (abstract new (...args: never[]) => unknown) }[] = [];
// Handle both init orderings: DAE's init may fire before or after midi's init.
// midiInitComplete tracks whether midi's init has set up GameSystemConfig/allAttackTypes.
let daeAddAutoFields: Function | null = null;
let daeBooleanFormulaField: any = null;
let midiInitComplete = false;
Hooks.once("dae.addAutoFields", (addAutoFields: Function, fields: any) => {
  daeAddAutoFields = addAutoFields;
  daeBooleanFormulaField = fields?.BooleanFormulaField;
  // If midi's init already ran, register flags now (DAE init fired late)
  if (midiInitComplete) {
    setupMidiFlags();
    daeAddAutoFields(midiFlags.filter(f => !!f.name));
  }
});
export let allAttackTypes: string[] = []
export let MQItemMacroLabel: string;
export let MQActivityMacroLabel: string;
/** The onUse macro passes with their labels: midi's named passes and a pre/post pair for each workflow state. Filled at ready */
export let MQOnUseOptions: Record<string, string>;
export let GameSystemConfig: typeof CONFIG.DND5E;
export let systemConcentrationId: string;
export let midiReactionEffect: ActiveEffect.Implementation | undefined;
export let midiBonusActionEffect: ActiveEffect.Implementation | undefined;
export let midiFlankingEffect: ActiveEffect.Implementation | undefined;
export let midiFlankedEffect: ActiveEffect.Implementation | undefined;

export const MESSAGE_TYPES = {
  HITS: 1,
  SAVES: 2,
  ATTACK: 3,
  DAMAGE: 4,
  OTHER: 5,
  ITEM: 0
};
export let MQDamageRollTypes = ["defaultDamage", "otherDamage", "bonusDamage"];

/* ------------------------------------ */
/* Initialize module					*/
/* ------------------------------------ */
Hooks.once("init", () => {
  registerHandlebarsHelpers();
  setupTokenNames();
  registerScenePlayersSee();
  setupChatMessageMidi();
  setupDamageCardMessage();
  setupUsageCardMessage();
  setupCardNoteMessage();
  setupContestNote();
  setupInfluenceNote();
  setupEntryRollNotes();
  setupCardContentGuard();
  //@ts-expect-error
  CONFIG.ChatMessage.documentClass = ChatMessageMidi;
  // @ts-expect-error
  CONFIG.Combat.documentClass = MidiCombat5e;
});

// Phase 1: ES module load — pure function/class references available immediately. Its type is MidiQOL's (globals.ts),
// so what other modules are given and what they are told they have can't drift apart
export const midiLoadApi = {
  apiVersion: MIDI_API_VERSION,
  isRunning,
  services: servicesApi,
  /** Hear what happened: raised once, after it happened; a handler can't change or cancel it (api/contracts.ts). World facts
   * (lib/worldFacts.ts) are raised on every client: `on` (one of `places`) says which runs the handler */
  facts: { ...factsApi, places: PLACES, placedOn },
  /** Step in at a named point before something happens: its context says what may change (api/contracts.ts) */
  interception: { ...interceptionApi, useOrder: USE_ORDER, /** By user: the target points their client answers as the target's owner (lib/targetPlaces.ts) */ ownerHandlers: announcedTargetHandlers },
  /** Where midi's own reactions to a use sit, in order as they are reached (api/trace.ts) */
  trace: traceApi,
  coverFor,
  chooseTokens,
  registerActivityPolicy,
  activityPolicy,
  registerCardAction,
  registerCardButtonRule,
  fillRulesText,
  activityHasEmanationNoTemplate,
  addDependent,
  addConcentrationDependent,
  addRollTo,
  addRollToAsync,
  addUndoChatMessage,
  applyTokenDamage,
  applyTokenDamageMany,
  actorFromUuid,
  canSee,
  drawnMagicSight,
  canSense,
  canSenseModes,
  checkActivityRange,
  unseenTargets,
  totalCoverTargets,
  isRangeCheckable,
  activityRanges,
  checkDistance,
  checkIncapacitated,
  checkNearby,
  chooseEffect,
  pickEffect,
  completeItemUse,
  completeActivityUse,
  addFollowUp,
  computeAbilityAdvantage,
  computeCoverBonus,
  getCoverBonus,
  highlightTokens,
  tokenAtPosition,
  computeDistance,
  convertDuration,
  splitOvertimeSpec,
  computeSkillAdvantage,
  computeToolAdvantage,
  /** Waits on a player's answer (a save, check, reaction or bonus): begun and settled by the holder, shown to the GMs, who can answer for the player */
  playerWaits: { begin: beginPlayerWait, track: trackPlayerWait, settle: settlePlayerWait, claim: claimPlayerWait, known: knownPlayerWaits, endOwnedBy: endPlayerWaitsOwnedBy },
  // What an automation module's macros (midi-qol-content's CAT macros) use
  applyStatusCondition: applyStatusConditionFn, getTokenDocument: getTokenDocumentFn, shouldDisplaySaveDC, stanchDC,
  /** The Hiding condition: a creature's hide and its DC, whom it is hidden from, where it can hide, the light at a point, passive Perception, ending a hide */
  hiding: { endHide, hiddenDC, hiddenFrom, hidingCondition, hidingConditionId, hidingSpot, lightLevelAt, markHidden, passivePerception, perObserver: hidesPerObserver },
  /** The kinds of midi's own card notes, by name: `influence`, the Influence action's check */
  cardNoteKinds: { influence: INFLUENCE_NOTE_KIND },
  addCardNote,
  removeCardNote,
  registerCardNoteRenderer,
  unregisterCardNoteRenderer,
  cardNoteMessageData,
  renderLinkedMessage,
  visibleRollTotal,
  tokenName,
  tokenNameMarkup,
  contestedRoll,
  createConditionData,
  createDamageDetail,
  // A use card's damage rolls of some types, from its damage messages (the card holds none of their damage)
  cardDamageRolls,
  // midi's activity functions: the activity first
  useAs, confirmTargets, setupTargets,
  // An activity's region behaviours on a region (the use's template does this); a teleport's plan, as its card button
  attachRegionActivityBehavior, planTeleport,
  /** The test harness: fixed dice for code outside a use (a use takes workflowOptions.fixedDice); the author test kit:
   * run(activity, { targets, dice }) is a use with those dice and its outcome per target */
  testing: { fixedDice: withFixedDice, run: runTestUse },
  // A use's trace: its inputs, steps with who changed them, and outcome; saved as a JSON file
  useTrace, saveUseTrace, outcomes, why, preview,
  // The turn-event dispatcher: turn and round starts and ends, combat start and end, raised once
  turnEvents: turnEventsApi,
  // The action economy ledger: each budget kind's window, spend, refund, reset
  economy: economyApi,
  /** What using an activity spends, chosen without dnd5e's dialog: its slot options as dnd5e offers them, dnd5e's usage config for one, spent by dnd5e (lib/usage.ts) */
  usage: { choices: usageChoices, config: usageConfig, level: usageLevel, consume: consumeUsage },
  // Tags: named facts about a use and its targets that conditions read; modules add or replace them
  // The reveal policy: may this user learn this (DCs, save and hit results, AC, names, table results)
  reveals,
  // A cue as a user may know it (hidden tokens, a private use, resistances and hit points per the reveal policy)
  cueForViewer,
  /** Tags: named facts about a use and its targets that conditions and entries read; a module registers its own or replaces one */
  tags: { register: registerTag, get: tagValue, names: tagNames, definition: tagDefinition, replaced: replacedTags, view: tagsView },
  /** The settings registry: every setting declared once; modules register their own (shown in the panel's Modules tab) */
  settings: {
    ...settingsApi, migrateClientToUser: migrateClientToUserSettings,
    /** The Table settings' Overview: features with their levels, profiles, setting levels, opening the panel at a section */
    overview: { features: overviewFeatures, profiles: overviewProfiles, apply: applyOverviewLevels, open: openSettingsPanel }
  },
  // The activity-type table: each type's capabilities and the steps that act for it; as Markdown for the guide
  activityTypeSteps, activityTypeStepsMarkdown,
  decodeWorkflowOptions,
  encodeWorkflowOptions,
  createEffects,
  DamageOnlyWorkflow,
  debug,
  displayDSNForRoll,
  doConcentrationCheck,
  doOverTimeEffect,
  DummyWorkflow,
  evalAllConditions,
  evalCondition,
  findNearby,
  findNearbyCount,
  fromUuidSync,
  getCachedChatMessage: getCachedDocument,
  getChanges,
  getConcentrationEffect,
  getDistance,
  measureTokens,
  applyCalculatedDamage,
  /** Flows: the order each kind of use meets the steps, and the coarse steps a module inserts around */
  flows: {
    get: getFlow, list: allFlows, coarseStepOf,
    /**
     * What a use of `activity` would run (steps/api.ts previewFlow); `flow` defaults to the one the settings pick.
     * @param activity the activity whose use is previewed
     * @param options `flow`: the id of the flow to preview; `steps`: step changes for the use, as its `workflowOptions.steps`
     */
    preview: (activity: Activity, options: { flow?: string, steps?: unknown[] } = {}) =>
      previewFlow(activity, options, configSettings.savesBeforeDamage ? "midi-qol.savesFirst" : "midi-qol.standard")
  },
  steps: stepsApi,
  /** `problems(list)`: what in a document's rules their schema can't hold (lib/entries/entryModel.ts) */
  /** `mount(container, host)`: a document's rules edited in place (apps/entriesForm.ts: sentences, or the form) */
  entries: { ...entriesApi, takeAction, problems: ruleProblems, mount: mountEntries,
    /** On-use macro text as the rules that say the same, and the effect change giving them (lib/entries/onUseConvert.ts) */
    fromOnUse: rulesFromOnUse,
    /** Rule text (lib/entries/ruleText.ts): `formatText(rules, { width, indent })` writes keys unquoted; `parseText(text)` reads that or strict JSON */
    formatText: formatRuleText, parseText: parseRuleText },
  /** Rules as data: entries for an item by its identifier, registered by a source; overlay items registered as rules; the automation report */
  rules: { ...rulesApi, registerOverlays: registerOverlayPack, unregisterOverlays: unregisterOverlayPack, registerOverlay, applyOverlayData, saveAsOverlay, overlayDiff, registerCreatureSettings, overlayToEdit, overlaySources, automation: automationReport },
  requests: { ...requestsApi, askOwner, answerForm, registerForm: registerOwnerForm },
  /** midi's steps in dnd5e's damage calculation, by id: get, replace or add one, remove one, and the order they run in */
  damageCalculation: { get: getDamageCalculationStep, register: registerDamageCalculationStep, remove: removeDamageCalculationStep, order: damageCalculationOrder },
  UNMEASURABLE_DISTANCE,
  getItemFromEffectOrigin,
  getTokenPlayerName,
  tokenVisuals,
  refreshTokenVisuals,
  getTokenPlayerNameForUser,
  getTokenForActor: getOrCreateTokenForActor,
  getTokenForActorAsSet: getOrCreateTokenForActorAsSet,
  getTraitMult,
  getUndoQueue,
  getActorWoundedSemaphore,
  getVitalityItem,
  getVitalityMax,
  getVitalityValue,
  hasCondition,
  hasUsedAction,
  hasUsedBonusAction,
  hasUsedReaction,
  hasVitalitySystem,
  isTargetable: isValidTarget,
  log,
  MidiDependentsRegistry,
  midiRenderRoll,
  midiRenderAttackRoll,
  midiRenderDamageRoll,
  midiRenderBonusDamageRoll,
  midiRenderOtherDamageRoll,
  MidiSounds,
  MidiRegionActivityBehaviorType,
  MidiRegionLightBehaviorType,
  modifyDamageBy,
  /** Figures worked out from a damage entry or a use's rolls: amounts, healingAdjusted, healingAdjustedRolls, byCategory, sumRolls */
  damageTotals,
  sumRolls,
  moveToken,
  moveTokenAwayFromPoint,
  forcedMovement,
  MQfromActorUuid: fromActorUuid,
  MQfromUuid: fromUuidSync,
  playerFor,
  playerForActor,
  answererFor,
  configLabel,
  processWoundedStatus,
  raceOrType,
  reactionDialog,
  removeActionUsed,
  removeBonusActionUsed,
  removeEffects,
  removeHiddenCondition,
  removeInvisibleCondition,
  removeMostRecentWorkflow,
  removeReactionUsed,
  resolveItemMacro,
  resolveActivityMacro,
  requiresTargetConfirmation,
  resolveTargetConfirmation,
  RollModifierTracker,
  setActionUsed,
  setBonusActionUsed,
  setReactionUsed,
  sizeNumeric,
  showUndoQueue,
  showUndoWorkflowApp,
  teleportToken,
  testfunc,
  toggleStatus,
  actorEffectsSettled,
  queueActorEffects,
  tokenForActor,
  /** Generic actions (Hide, Search, Help, Grapple; a module adds doors, locks, objects): register, available, run */
  genericActions: { ...genericActionsApi, config: { row: compactRow, status: statusLine, number: numberInput, text: textInput, check: checkInput, registerPart: registerConfigPart, open: (document: Parameters<typeof ObjectSettings.open>[0], part?: string) => ObjectSettings.open(document, part), parts: CONFIG_PARTS,
    /** Whether an application is one of a document's own sheets that take midi's additions (configSection.ts) */
    isOwnSheet } },
  /** `userInitiated()`: whether the targeting under way is the user's own (a click, right-click or box select), not code's */
  targets: { userInitiated: () => _userInitiatedTarget },
  hands: handsApi,
  /** Items let go of: `drop` (the itemDrop service), `letGo` (unequipped, out of hand) */
  items: itemDropApi,
  /** Choices: `registerKind` (a preset of a choice's fields), `registerSource` (where options come from), `kinds`, `sources` */
  choices: { registerKind: registerChoiceKind, registerSource: registerChoiceSource, kinds: choiceKinds, sources: choiceSources },
  /** A creature's reaction offered against another outside a use's own steps (a world generic action it may punish) */
  reactions: { offerOpportunity },
  // The turn model a HUD reads (economy, movement, things to use with reasons, generic actions, pending)
  turnModel: turnModelApi,
  hud: hudApi,
  // Click to attack (prime an attack, then click a token; Alt+click; the midi-qol.claimClick hook)
  attack: clickToAttackApi,
  useOptions: useOptionsApi,
  /** midi's optional rules as registered providers and contributors: listed with their settings, set, unregistered; `conditions`: the rules applied to a condition */
  optionalRules: { ...optionalRulesApi, conditions: conditionRulesApi },
  /** Picking and rerolling dice: the picker helpers, and reroll(rolls, { max, keep, actor }) asking the roller (diceReroll service) */
  dice: { choices: diceChoices, suggestLow: suggestLowChoices, pick: pickDice, reroll: rerollDice, rerollChosen, controlHTML: diceControlHTML, wire: wireDicePickers },
  // A creature's Multiattack plan (the GM's, registered ones, midi's table from the books, the text parsed, a guess)
  multiattack: multiattackApi,
  /** The GM's hold: uses stopped at a hold point (attack, saves, damage, effects) or a Confirm Roll stop; listed, released, dropped; the world's and an actor's points; the panel */
  holds: { ...holdsApi, open: () => HoldPanel.open() },
  hub: hubApi,
  /** Deferred (readied) uses: ready one, paying its cost now; list, release with targets, or drop them */
  deferred: {
    ...deferredApi,
    /** A provider watches readied uses' triggers (the deferredTriggers service: midi's by default) */
    get watchesTriggers() { return watchesTriggers(); },
    // The default provider's pieces, for a provider to reuse
    offer: offerRelease, matches: whoMatches, readier: readierOf
  },
  /** The turn checklist: what a creature's owner should know at its turn's start and before ending it; contributors add items; the panel */
  checklist: { ...checklistApi, open: (actor: Actor.Implementation) => ChecklistPanel.open(actor) },
  // Section 18, rule 4: anything's TokenDocument, and a TokenDocument's canvas Token (lib/tokenResolver.ts)
  tokenFor, tokenOf, isEphemeralToken,
  TokenDocumentSet,
  setTokenDocumentSets,
  tokenDocumentSets: tokenSetDocumentMode,
  TrapWorkflow,
  typeOrRace,
  undoMostRecentWorkflow,
  updateEffects,
  validRollAbility,
  warn,
  Workflow,
  workflowClass: Workflow,
  /** midi's workflow classes by name */
  Workflows: { "Workflow": Workflow, "DamageOnlyWorkflow": DamageOnlyWorkflow, "TrapWorkflow": TrapWorkflow, "DummyWorkflow": DummyWorkflow },
  /** midi's ChatMessage document class and its damage application element */
  ChatClasses: {
    ChatMessageMidi,
    DamageApplicationElementMidi
  },
  /** Kept at the top level as well as in apps: users are told to open it as MidiQOL.TroubleShooter */
  TroubleShooter,
  /** A usage card's midi data: MidiQOL.cards.data(message), .records, .tokens(message, "hit"), .rolls */
  cards: cardsApi,
  /** midi's application classes: panels, dialogs and editors */
  apps: {
    ConditionEditor,
    ConditionBuilder,
    ConfigPanel,
    DependentsExplorer,
    MidiActivityChoiceDialog,
    MidiRollChoiceDialog,
    ModuleReviewDialog,
    PlayerView,
    ReactionDialog,
    BonusPromptApp,
    SoundConfigPanel,
    TargetConfirmationConfig,
    TargetConfirmationDialog,
    TroubleShooter,
    VisualsEditor,
    PlayerSettingsView,
    UndoWorkflow,
  },
  /** Set true to have `evalCondition` log each expression with its sandbox, and its result, to the console */
  logEvaluationData: false,
  /** midi's own functions for modules released with it (api/internals.ts): not a public contract */
  internals,
};
// @ts-expect-error it'll get populated incrementally
globalThis.MidiQOL ??= {};
Object.assign(globalThis.MidiQOL, midiLoadApi);


function setupActivities() {
  // @ts-expect-error it'll get populated don't worry
  globalThis.MidiQOL.activityTypes = {};
  installActivitySchema();
  installActivityPrototype();
  setupUsageCard();
  initUseRelaunch();
  // Before the steps: the flows register their claims on a use (useFlow)
  defineUseFlowService();
  registerMidiSteps();
  // Registrations first (each type's card buttons, sheet extras), then the installers, which act on each adopted type
  setupActivityTypes();
  setupTransformActivity();
  setupTeleportActivity();
  installDamageRolls();
  installUse();
  installAfterUseDialog();
  installActivitySheets();
  installActivityCreation(adoptedActivityTypes);
  // dnd5e's classes, as midi uses them
  onActivityTypeAdopted(type => { globalThis.MidiQOL.activityTypes[type] = GameSystemConfig.activityTypes[type]; });
  // Every type whose policy is automated (midi's, a module's); a policy registered later adopts its type then
  adoptAutomatedTypes();
  // midi's activity mixin, kept as a deprecated pass-through
  Object.defineProperty(globalThis.MidiQOL.activityTypes, "MidiActivityMixin", { configurable: true, enumerable: false, get: () => {
    deprecation("midi-qol | MidiQOL.activityTypes.MidiActivityMixin is deprecated: midi's behaviour is on dnd5e's own activity classes; for a type of your own use MidiQOL.registerActivityPolicy",
      { since: RELEASES.first, until: RELEASES.renames, once: true });
    return <T>(Base: T) => Base;
  } });
  installCardActions(GameSystemConfig.activityTypes);
  // A type adopted after setup gets its card buttons too
  onActivityTypeAdopted(() => { if (activityTypesInstalled) installCardActions(GameSystemConfig.activityTypes); });
  activityTypesInstalled = true;
  installUsageButtons();
  // midi's attack, formula and summon placement wraps: those types' own methods
  installAttackRolls();
  installFormulaAndPlacement();
}
let activityTypesInstalled = false;

Hooks.once('init', async function () {
  GameSystemConfig = CONFIG.DND5E;
  installFixedDice(MODULE_ID);
  // Workarounds for other modules' bugs and limitations (src/workarounds/, one file per module)
  installWorkarounds();
  initCoverConstants();
  setupMidiFlagTypes();
  log('Initializing midi-qol');
  window.customElements.define("midi-damage-application", DamageApplicationElementMidi as unknown as CustomElementConstructor);
  setupActivities();
  defineCoverService();
  defineForcedMovementService();
  defineMovementService();
  defineDiceRerollService();
  definePromptControlsService();
  definePerceptionService();
  defineConditionsService();
  defineRollModifiersService();
  defineOutcomeServices();
  defineTargetACService();
  defineLifeStateService();
  registerMidiLifeState();
  registerAttackRollRules();
  // Optional rules as rule units (src/rules)
  registerNearbyFoeRule();
  registerInvisAdvantageRule();
  registerHiddenAdvantageRule();
  registerNearbyAllyRangedRule();
  registerCriticalSavesRule();
  registerSculptCarefulContributor();
  registerOptionalCritRule();
  registerMaxDRValueRule();
  registerChallengeModeArmorRule();
  registerActiveDefenceRule();
  registerVitalityItemRule();
  registerRagingRule();
  defineDamageModifiersService();
  defineDamageContributionsService();
  defineResponsesService();
  responsesService.register("midi-qol.items", midiItemReactions, { label: "midi-qol.Services.Member.reactionItems" });
  responsesService.register("midi-qol.opportunityAttacks", opportunityAttacks, { label: "midi-qol.OpportunityAttacks.Name" });
  defineRollRequestsService();
  defineWeaponMasteryService();
  registerMidiRollAdapters();
  registerMidiRollKinds();
  damageModifiersService.register("midi-qol.targetedBonuses", targetedDamageBonusContributor, { label: "midi-qol.Services.Member.targetedBonuses" });
  defineTargetConfirmationService(resolveTargetConfirmation);
  defineChooseTokensService();
  defineRollBonusesService();
  // The flags first: their rows lead the prompt
  registerOptionalFlagBonuses();
  registerEntryRollBonuses();
  registerOtherActivityCost();
  registerBonusApprovalQuery();
  defineFlankingService();
  // After rollBonuses and flanking are defined: the flanking rule registers with both
  registerCheckFlankingRule();
  defineDistanceService();
  defineAreaTargetsService();
  registerAreaTargetContributors();
  registerMidiTags();
  defineRevealPolicyService();
  defineCombatRecordService();
  // midi's combatRecord provider, a plugin given midi's public API (it can move into a module as it is)
  registerCombatRecorder({ services: servicesApi, reveals, tokenFor });
  registerCreatureKnowledge();
  defineTokenNamesService();
  registerMidiIssueContributors();
  registerMidiEntryActions();
  registerMidiVocabulary();
  watchEntryHomes();
  registerOvertimeEntries();
  registerUseEvents();
  registerWorldFacts();
  registerFactExpiry();
  registerCreatureRules();
  registerTargetPlaces();
  registerNamedReactions();
  registerBearerEvents();
  registerMovementEvents();
  registerEconomyActions();
  registerSlotActions();
  registerCastReactions();
  registerAreaMoveActions();
  registerTriggerEntries();
  registerAreaEvents();
  registerActivityActions();
  registerItemDrop();
  registerHideSearchActions();
  registerTellAction();
  registerMagicalEffects();
  registerActionFeatures();
  bridgeContractEvents();
  registerServiceEvents();
  registerRedirection();
  watchOverlayAuthoring();
  definePresentersService();
  defineStatisticsService();
  registerStatisticsFeed();
  registerCarried();
  registerCues();
  registerRollDialogBonuses();
  registerRulesSummary();
  registerVisualsEditorControls();
  registerEntriesPart();
  registerOverlayPart();
  registerCardWaits();
  registerUseChanges();
  registerMacroAction();
  registerOwnerForms();
  registerRegionForms();
  registerChooseTokensForm();
  registerEntryOffers();
  registerCastingOffers();
  registerResponseEvents();
  registerReactionOffers();
  defineEntryServices();
  registerObjectSettings();
  // midi's own events are every actor's triggers; a module's are offered where it registers them (registerTriggers)
  registerTriggers("actor", registeredEvents().map(event => event.id));
  registerMidiEntryContributors();
  registerMidiConditionPhrases();
  defineEntryAutomationsService();
  registerMidiAutomationReaders();
  // After every action is registered
  registerMidiActionModels();
  setupLedgerEvents();
  defineRangeService();
  defineBonusPromptService(() => "midi-qol.phased");
  defineSettingNeedsService();
  defineTokenVisualsService();
  defineMultiattackPlansService();
  defineMidiMultiattack();
  // The one read of the chat log at ready, for midi's card indexes (held uses, pending save cover)
  setupCardScan();
  // A Dexterity save's calculated cover, a part of the roll wherever it is rolled
  setupSaveCover();
  // The GM's hold points (steps, step changes, queries, the damage changes)
  registerHolds();
  setupHoldPanel();
  // Deferred uses (Readied Actions)
  registerDeferredUses();
  defineDeferredTriggersService();
  registerDeferredTriggers();
  // The turn checklist (contributors, panel)
  setupChecklist();
  setupChecklistPanel();
  // midi's hub (a HUD provider; its sections)
  setupHub();
  registerTokenVisualProviders();
  setupTokenVisuals();
  setupMovementActions();
  setupMovementEnforcement();
  setupOpportunityAttacks();
  setupProneStanding();
  setupGenericActionsHUD();
  registerGenericActionBasics();
  registerDefaultGenericActions();
  registerGrappleGenericActions();
  setupTurnModel();
  setupHuds();
  setupArgon();
  bonusPromptService.register("midi-qol.phased", { open: data => new BonusPromptApp(data) }, { label: "midi-qol.Services.Member.phasedPrompt" });
  setServiceProblemReporter((serviceId, providerId, message, err) => {
    const text = `midi-qol | ${serviceId} | ${providerId}: ${message}`;
    console.warn(text, err ?? "");
    TroubleShooter.recordError(err instanceof Error ? err : new Error(message), text);
  });
  // The table's choices for services are part of midi's settings
  setServiceChoices(serviceId => configSettings.services?.[serviceId]);
  // Settings declared without storage of their own are kept there too
  setServiceSettingsStore({
    get: (serviceId, memberId, key) => configSettings.services?.[serviceId]?.settings?.[memberId]?.[key],
    set: async (serviceId, memberId, key, value) => {
      const stored = ((configSettings.services ??= {})[serviceId] ??= {});
      ((stored.settings ??= {})[memberId] ??= {})[key] = value;
      if (game.user?.can("SETTINGS_MODIFY")) await game.settings.set("midi-qol", "ConfigSettings", configSettings);
    }
  });
  Hooks.on("midi-qol.ConfigSettingsChanged", refreshServices);
  Hooks.callAll("midi-qol.registerServices", servicesApi);
  setupCATIntegration();
  setupRequests();
  setupPlayerWaits();
  setupPlayerWaitsUI();
  setupDialogCountdowns();
  setupRegionMagic();
  setupMagicSight();

  // Register custom RegionBehaviorType for region activities (emanation auras)
  CONFIG.RegionBehavior.dataModels[`${MODULE_ID}.regionActivity`] = MidiRegionActivityBehaviorType;
  CONFIG.RegionBehavior.typeLabels![`${MODULE_ID}.regionActivity`] = `BEHAVIOR.TYPES.${MODULE_ID}.regionActivity.label`;
  CONFIG.RegionBehavior.typeIcons[`${MODULE_ID}.regionActivity`] = "fa-solid fa-hat-wizard";

  // Register custom sheet for regionActivity behavior config (renders the rules ArrayField)
  foundry.applications.apps.DocumentSheetConfig.registerSheet(RegionBehavior, MODULE_ID, MidiRegionBehaviorConfig as any, {
    types: [`${MODULE_ID}.regionActivity`],
    makeDefault: true,
    label: "Midi QOL Region Activity"
  });

  // Register custom RegionBehaviorType for region lights
  CONFIG.RegionBehavior.dataModels[`${MODULE_ID}.regionLight`] = MidiRegionLightBehaviorType as any;
  CONFIG.RegionBehavior.typeLabels![`${MODULE_ID}.regionLight`] = `BEHAVIOR.TYPES.${MODULE_ID}.regionLight.label`;
  CONFIG.RegionBehavior.typeIcons[`${MODULE_ID}.regionLight`] = "fa-solid fa-lightbulb";
  MidiRegionLightBehaviorType.registerHooks();
  registerMovementCostActivityBehavior();

  // A region whose area is a barrier: walls made for it (plan: region barriers, part 1)
  CONFIG.RegionBehavior.dataModels[`${MODULE_ID}.regionBarrier`] = MidiRegionBarrierBehaviorType as any;
  CONFIG.RegionBehavior.typeLabels![`${MODULE_ID}.regionBarrier`] = `BEHAVIOR.TYPES.${MODULE_ID}.regionBarrier.label`;
  CONFIG.RegionBehavior.typeIcons[`${MODULE_ID}.regionBarrier`] = "fa-solid fa-road-barrier";
  MidiRegionBarrierBehaviorType.registerHooks();

  // @ts-expect-error no dnd5e-types
  systemConcentrationId = CONFIG.specialStatusEffects.CONCENTRATING;
  //@ts-expect-error
  Hooks.once('dfreds-convenient-effects.ready', () => {
    setupMidiStatusEffects();
  });
  Hooks.once("dae.ready", api => setupMidiFlagEditors(api));

  addConfigOptions();
  GameSystemConfig.areaTargetTypes["emanationNoTemplate"] = {
    label: i18n("midi-qol.emanationNoTemplate"),
    template: "rect",
    standard: true,
    counted: "midi-qol.emanationTemplate.counted"
  };

  GameSystemConfig.damageTypes["none"] = { label: i18n("midi-qol.noType"), icon: `systems/${game.system?.id}/icons/svg/trait-damage-immunities.svg` };
  GameSystemConfig.damageTypes["midi-none"] = { label: i18n("midi-qol.midi-none"), icon: `systems/${game.system?.id}/icons/svg/trait-damage-immunities.svg` };
  GameSystemConfig.damageTypes["vitality"] = { label: i18n("midi-qol.vitalityDamage"), icon: `modules/${MODULE_ID}/icons/vitality.svg` };
  GameSystemConfig.healingTypes["vitality"] = { label: i18n("midi-qol.vitalityHealing"), icon: `modules/${MODULE_ID}/icons/vitality.svg` };
  allAttackTypes = ["rwak", "mwak", "rsak", "msak"];
  midiInitComplete = true;
  // Register midi flags with DAE if the hook already fired (normal case: DAE init before midi init).
  // If the hook hasn't fired yet, the Hooks.once callback will handle it.
  if (daeAddAutoFields) {
    setupMidiFlags();
    daeAddAutoFields(midiFlags.filter(f => !!f.name));
  }
  initHooks();

  // globalThis.MidiQOL = { checkIncapacitated };
  // Assign custom classes and constants here

  // Register custom module settings
  registerSettings();
  registerHudSetting();
  registerClickToAttackSetting();
  registerRemindersSetting();
  registerLayoutSettings();
  registerArrowKeysSetting();
  setupOriginCleanup();
  registerKnowledgeHover();
  setupTrackerPopout();
  registerOverlayPackSetting();
  registerVocabularySetting();
  setupUserSettings();
  registerChecklistSetting();
  registerTurnHudConfig();
  setupCompatibilityLine();
  // From 14.8.0 token sets give TokenDocuments whatever the setting says
  setupTokenSetMode(isRemoved("14.8.0") || !!game.settings.get("midi-qol", "tokenDocumentSets"));
  fetchParams();
  fetchSoundSettings();
  // This seems to cause problems for localisation for the items compendium (at least for french)
  // Try a delay before doing this - hopefully allowing localisation to complete
  // If babele is installed then wait for it to be ready
  if (game.modules.get("babele")?.active) {
    //@ts-expect-error
    Hooks.once("babele.ready", MidiSounds.getWeaponBaseTypes);
  } else {
    Hooks.once("ready", MidiSounds.getWeaponBaseTypes);
  }
  // Preload Handlebars templates
  preloadTemplates();
  // Register custom sheets (if any)
  initPatching();
  setupClickToAttack();
  registerHands();
  watchThrownWeapons();
  setupMultiattackPlans();
  registerDamageApplication();
  registerDamageMessageSummary();
  addDiceTermModifiers();
  globalThis.MidiKeyManager = new MidiKeyManager();
  globalThis.MidiKeyManager.initKeyMappings();
  registerHandsKeys();
  registerHubKeys();
  Hooks.on("error", (...args) => {
    let [message, err] = args;
    TroubleShooter.recordError(err, message);
  });
});
//@ts-expect-error
Hooks.on("dae.modifySpecials", (specKey, specials, _characterSpec) => {
  // Deprecated for rules (flags.midi-qol.entries): still read, no longer offered
  specials[`flags.${MODULE_ID}.onUseMacroName`] = [new StringField(), "custom"];
  specials[`flags.${MODULE_ID}.optional.NAME.macroToCall`] = [new StringField(), "custom"];
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.macroToCall`);
  for (let type of ["dm", "da", "di", "dv", "dr"]) {
    // specials[`system.traits.${type}.midi.all`] = [new StringField(), ""];
    // daeFieldBrowserFields.push(`system.traits.${type}.midi.all`);
    specials[`system.traits.${type}.midi.magical`] = [new StringField(), ""];
    daeFieldBrowserFields.push(`system.traits.${type}.midi.magical`);
    specials[`system.traits.${type}.midi.non-magical`] = [new StringField(), ""];
    daeFieldBrowserFields.push(`system.traits.${type}.midi.non-magical`);
    specials[`system.traits.${type}.midi.non-magical-physical`] = [new StringField(), ""];
    daeFieldBrowserFields.push(`system.traits.${type}.midi.non-magical-physical`);
    specials[`system.traits.${type}.midi.non-silver-physical`] = [new StringField(), ""];
    daeFieldBrowserFields.push(`system.traits.${type}.midi.non-silver-physical`);
    specials[`system.traits.${type}.midi.non-adamant-physical`] = [new StringField(), ""];
    daeFieldBrowserFields.push(`system.traits.${type}.midi.non-adamant-physical`);
    specials[`system.traits.${type}.midi.non-physical`] = [new StringField(), ""];
    daeFieldBrowserFields.push(`system.traits.${type}.midi.non-physical`);
    specials[`system.traits.${type}.midi.physical`] = [new StringField(), ""];
    daeFieldBrowserFields.push(`system.traits.${type}.midi.physical`);
    specials[`system.traits.${type}.midi.spell`] = [new StringField(), ""];
    daeFieldBrowserFields.push(`system.traits.${type}.midi.spell`);
    specials[`system.traits.${type}.midi.non-spell`] = [new StringField(), ""];
    daeFieldBrowserFields.push(`system.traits.${type}.midi.non-spell`);
    if (!["dm", "da"].includes(type)) allAttackTypes.forEach(attackType => {
      specials[`system.traits.${type}.midi.${attackType}`] = [new StringField(), ""];
      daeFieldBrowserFields.push(`system.traits.${type}.midi.${attackType}`);
    });
  }

  if (GameSystemConfig.damageTypes) {
    specials[`system.traits.dm.midi.all`] = [new StringField(), ""];
    daeFieldBrowserFields.push(`system.traits.dm.midi.all`);
    Object.keys(GameSystemConfig.damageTypes).forEach(dType => {
      specials[`system.traits.dm.amount.${dType}`] = [new StringField(), ""]
      daeFieldBrowserFields.push(`system.traits.dm.amount.${dType}`);
    });
    // A healing activity's damage is healing: use system.traits.dm.amount.healing
    Object.keys(GameSystemConfig.itemActionTypes).filter(aType => aType !== "heal").forEach(aType => {
      specials[`system.traits.dm.midi.${aType}`] = [new StringField(), ""];
      daeFieldBrowserFields.push(`system.traits.dm.midi.${aType}`);
    });
    Object.keys(GameSystemConfig.healingTypes).forEach(dType => {
      specials[`system.traits.dm.amount.${dType}`] = [new StringField(), ""];
      daeFieldBrowserFields.push(`system.traits.dm.amount.${dType}`);
    });
    specials[`system.traits.da.midi.all`] = [new StringField(), ""];
    daeFieldBrowserFields.push(`system.traits.da.midi.all`);
    Object.keys(GameSystemConfig.damageTypes).forEach(dType => {
      specials[`system.traits.da.${dType}`] = [new StringField(), ""];
      daeFieldBrowserFields.push(`system.traits.da.${dType}`);
    });
    Object.keys(GameSystemConfig.itemActionTypes).forEach(aType => {
      specials[`system.traits.da.midi.${aType}`] = [new StringField(), ""];
      daeFieldBrowserFields.push(`system.traits.da.midi.${aType}`);
    });
    Object.keys(GameSystemConfig.healingTypes).forEach(dType => {
      specials[`system.traits.da.${dType}`] = [new StringField(), ""];
      daeFieldBrowserFields[`system.traits.da.${dType}`] = [new StringField(), ""];
    });
  }

  // specials[`system.traits.dm.midi.final`] = [new StringField(), ""];
  // Deprecated for dnd5e 6.1's damage rules (DAE migrates them): still applied, no longer offered
  specials[`system.traits.idi.value`] = [new StringField(), ""];
  specials[`system.traits.idr.value`] = [new StringField(), ""];
  specials[`system.traits.idv.value`] = [new StringField(), ""];
  specials[`system.traits.ida.value`] = [new StringField(), ""];
  daeFieldBrowserFields.push(`system.traits.ida.value`);
  specials[`system.traits.idm.value`] = [new StringField(), ""];
  daeFieldBrowserFields.push(`system.traits.idm.value`);

  // Token-targeted vision height overrides (0-100% of token height)
  specials[`token.flags.${MODULE_ID}.visionSourceHeight`] = [new NumberField(), "override"];
  daeFieldBrowserFields.push(`token.flags.${MODULE_ID}.visionSourceHeight`);
  specials[`token.flags.${MODULE_ID}.visionTargetHeight`] = [new NumberField(), "override"];
  daeFieldBrowserFields.push(`token.flags.${MODULE_ID}.visionTargetHeight`);
});

//@ts-expect-error
Hooks.on("dae.modifyBaseValues", (specKey: string, baseValues, _characterSpec) => {
  baseValues[`flags.${MODULE_ID}.ActivityOverTime`] = [new StringField({ initial: "" }), ""];
  baseValues[`flags.${MODULE_ID}.stanch`] = [new StringField({ initial: "" }), ""];
  // Rules given by a change: JSON, only ever added
  baseValues[ENTRIES_KEY] = [new foundry.data.fields.JSONField(), "add"];
});
//@ts-expect-error
Hooks.on("dae.addFieldMappings", (fieldMappings) => {
  // DAE asks during its own init, before midi's: the mappings come from CONFIG only, never midi's settings
  GameSystemConfig = CONFIG.DND5E;
  let allAttackTypes = ["rwak", "mwak", "rsak", "msak"];
  fieldMappings["system.traits.da.all"] = { key: "system.traits.da.value", value: "ALL", type: "add" };
  for (let key of Object.keys(GameSystemConfig.damageTypes ?? {})) {
    fieldMappings[`flags.${MODULE_ID}.DR.${key}`] = `system.traits.dm.amount.${key}`;
  }
  for (let key of Object.keys(GameSystemConfig.healingTypes ?? {})) {
    fieldMappings[`flags.${MODULE_ID}.DR.${key}`] = `system.traits.dm.amount.${key}`;
  }
  fieldMappings[`flags.${MODULE_ID}.DR.all`] = "system.traits.dm.midi.all";

  Object.keys(GameSystemConfig.itemActionTypes).forEach(aType => {
    fieldMappings[`flags.${MODULE_ID}.DR.${aType}`] = `system.traits.dm.midi.${aType}`;
  });
  fieldMappings[`flags.${MODULE_ID}.DR.all`] = `system.traits.dm.midi.all`;
  fieldMappings[`flags.${MODULE_ID}.DR.non-magical`] = `system.traits.dm.midi.non-magical`;
  fieldMappings[`flags.${MODULE_ID}.DR.non-magical-physical`] = `system.traits.dm.midi.non-magical-physical`;
  fieldMappings[`flags.${MODULE_ID}.DR.non-silver`] = `system.traits.dm.midi.non-silver-physical`;
  fieldMappings[`flags.${MODULE_ID}.DR.non-adamant`] = `system.traits.dm.midi.non-adamant-physical`;
  fieldMappings[`flags.${MODULE_ID}.DR.non-physical`] = `system.traits.dm.midi.non-physical`;
  fieldMappings[`flags.${MODULE_ID}.DR.non-spell`] = `system.traits.dm.midi.non-spell`;
  fieldMappings[`flags.${MODULE_ID}.DR.spell`] = `system.traits.dm.midi.spell`;

  // fieldMappings[`flags.${MODULE_ID}.DR.final`] = `system.traits.dm.midi.final`;
  fieldMappings[`flags.${MODULE_ID}.concentrationSaveBonus`] = "system.attributes.concentration.roll.bonus";
  fieldMappings[`flags.${MODULE_ID}.deathSaveBonus`] = "system.attributes.death.roll.bonus";
  fieldMappings[`flags.${MODULE_ID}.fail.critical.all`] = `flags.${MODULE_ID}.grants.noCritical.all`;
  for (let attackType of allAttackTypes) {
    fieldMappings[`flags.${MODULE_ID}.fail.critical.${attackType}`] = `flags.${MODULE_ID}.grants.noCritical.${attackType}`;
  }
  let attackTypes = allAttackTypes.concat(["save", "check", "skill", "tool"])
  attackTypes.forEach(attackType => {
    fieldMappings[`flags.${MODULE_ID}.grants.fail.advantage.attack.${attackType}`] = `flags.${MODULE_ID}.grants.noAdvantage.attack.${attackType}`;
    fieldMappings[`flags.${MODULE_ID}.grants.fail.disadvantage.attack.${attackType}`] = `flags.${MODULE_ID}.grants.noDisadvantage.attack.${attackType}`;
  })
  if (GameSystemConfig.skills) for (let skill of Object.keys(GameSystemConfig.skills)) {
    fieldMappings[`flags.${MODULE_ID}.max.skill.${skill}`] = `system.skills.${skill}.roll.max`;
    fieldMappings[`flags.${MODULE_ID}.min.skill.${skill}`] = `system.skills.${skill}.roll.min`;
  }
  fieldMappings[`flags.${MODULE_ID}.max.ability.save.concentration`] = `system.attributes.concentration.roll.max`;
  fieldMappings[`flags.${MODULE_ID}.min.ability.save.concentration`] = `system.attributes.concentration.roll.min`;
  Object.assign(fieldMappings, rollFieldMappings(Object.keys(GameSystemConfig.abilities), Object.keys(GameSystemConfig.skills ?? {}), Object.keys(GameSystemConfig.tools ?? {})));
  fieldMappings[`flags.${MODULE_ID}.sharpShooter`] = `flags.dnd5e.sharpShooter`;
  fieldMappings[`flags.${MODULE_ID}.optional.*.ac`] = `flags.${MODULE_ID}.optional.*.acOnAttack`;
  fieldMappings[`flags.${MODULE_ID}.grants.fail.advantage.attack.all`] = `flags.${MODULE_ID}.grants.noAdvantage.attack.all`;
  fieldMappings[`flags.${MODULE_ID}.grants.fail.disadvantage.attack.all`] = `flags.${MODULE_ID}.grants.noDisadvantage.attack.all`;

  if (debugEnabled > 0) warn("fieldMappings", fieldMappings);

});

/** DAE's special durations with midi's, for choosing them outside DAE's effect sheet (activity statuses). */
export let specialDurationChoices: Record<string, string> = {};

Hooks.on("dae.addSpecialDurations", daeSpecialDurations => {
  specialDurationChoices = daeSpecialDurations;
  daeSpecialDurations["1Action"] = i18n("dae.1Action");
  daeSpecialDurations["Bonus Action"] = i18n("dae.Bonus Action");
  daeSpecialDurations["Reaction"] = i18n("dae.Reaction");
  daeSpecialDurations["Turn Action"] = i18n("dae.Turn Action");
  daeSpecialDurations["1Spell"] = i18n("dae.1Spell");
  daeSpecialDurations["1Attack"] = i18nFormat("dae.1Attack", { type: `${i18n("dae.spell")}/${i18n("dae.weapon")} ${i18n("dae.attack")}` });
  daeSpecialDurations["1Hit"] = i18nFormat("dae.1Hit", { type: `${i18n("dae.spell")}/${i18n("dae.weapon")}` });
  daeSpecialDurations["1Miss"] = i18nFormat("dae.1Miss", { type: `${i18n("dae.spell")}/${i18n("dae.weapon")}` });
  daeSpecialDurations["1Critical"] = i18n("dae.1Critical");
  daeSpecialDurations["1Fumble"] = i18n("dae.1Fumble");
  //    daeSpecialDurations["1Hit"] = i18n("dae.1Hit");
  daeSpecialDurations["1Reaction"] = i18n("dae.1Reaction")
  let attackTypes = ["mwak", "rwak", "msak", "rsak"];
  attackTypes.forEach(at => {
    daeSpecialDurations[`1Attack:${at}`] = `${GameSystemConfig.itemActionTypes[at]}: ${i18nFormat("dae.1Attack", { type: GameSystemConfig.itemActionTypes[at] })}`;
    daeSpecialDurations[`1Hit:${at}`] = `${GameSystemConfig.itemActionTypes[at]}: ${i18nFormat("dae.1Hit", { type: GameSystemConfig.itemActionTypes[at] })}`;
    daeSpecialDurations[`1Miss:${at}`] = `${GameSystemConfig.itemActionTypes[at]}: ${i18nFormat("dae.1Miss", { type: GameSystemConfig.itemActionTypes[at] })}`;
    daeSpecialDurations[`isAttacked:${at}`] = `${GameSystemConfig.itemActionTypes[at]}: ${i18n("dae.isAttacked")}`;
    daeSpecialDurations[`isHit:${at}`] = `${GameSystemConfig.itemActionTypes[at]}: ${i18n("dae.isHit")}`;
  })
  daeSpecialDurations["DamageDealt"] = i18n("dae.DamageDealt");
  daeSpecialDurations["isAttacked"] = i18n("dae.isAttacked");
  daeSpecialDurations["isDamaged"] = i18n("dae.isDamaged");
  daeSpecialDurations["isHealed"] = i18n("dae.isHealed");
  daeSpecialDurations["zeroHP"] = i18n("dae.ZeroHP");
  daeSpecialDurations["aboveZeroHP"] = i18n("midi-qol.AboveZeroHP");
  daeSpecialDurations["unequipped"] = i18n("midi-qol.Unequipped");
  daeSpecialDurations["isIncapacitated"] = i18n(CONFIG.statusEffects.find(s => s.id === "incapacitated")?.name ?? "Incapacitated");
  daeSpecialDurations["isHit"] = i18n("dae.isHit");
  daeSpecialDurations["isHitCritical"] = i18n("dae.isHitCritical");
  daeSpecialDurations["isMissed"] = i18n("dae.isMissed");
  daeSpecialDurations["isSave"] = `${i18n("dae.isRollBase")} ${i18n("dae.isSaveDetail")}`;
  daeSpecialDurations["isSaveSuccess"] = `${i18n("dae.isRollBase")} ${i18n("dae.isSaveDetail")}: ${i18n("dae.success")}`;
  daeSpecialDurations["isSaveFailure"] = `${i18n("dae.isRollBase")} ${i18n("dae.isSaveDetail")}: ${i18n("dae.failure")}`;
  daeSpecialDurations["isConcentrationSave"] = i18n("dae.isConcentrationSave");
  daeSpecialDurations["isConcentrationSaveFailure"] = `${i18n("dae.isConcentrationSave")}: ${i18n("dae.failure")}`;
  daeSpecialDurations["isConcentrationSaveSuccess"] = `${i18n("dae.isConcentrationSave")}: ${i18n("dae.success")}`;
  daeSpecialDurations["isCheck"] = `${i18n("dae.isRollBase")} ${i18n("dae.isCheckDetail")}`;
  daeSpecialDurations["isSkill"] = `${i18n("dae.isRollBase")} ${i18n("dae.isSkillDetail")}`;
  daeSpecialDurations["isInitiative"] = `${i18n("dae.isRollBase")} ${i18n("dae.isInitiativeDetail")}`;

  daeSpecialDurations["isMoved"] = i18n("dae.isMoved");
  daeSpecialDurations["longRest"] = i18n("DND5E.REST.Long.Label");
  daeSpecialDurations["shortRest"] = i18n("DND5E.REST.Short.Label");
  daeSpecialDurations["newDay"] = `${i18n("DND5E.REST.NewDay.Label")}`;
  Object.keys(GameSystemConfig.abilities).forEach(abl => {
    let ablString = GameSystemConfig.abilities[abl].label;
    daeSpecialDurations[`isSave.${abl}`] = `${i18n("dae.isRollBase")} ${ablString} ${i18n("dae.isSaveDetail")}`;
    daeSpecialDurations[`isSaveSuccess.${abl}`] = `${i18n("dae.isRollBase")} ${ablString} ${i18n("dae.isSaveDetail")}: ${i18n("dae.success")}`;
    daeSpecialDurations[`isSaveFailure.${abl}`] = `${i18n("dae.isRollBase")} ${ablString} ${i18n("dae.isSaveDetail")}: ${i18n("dae.failure")}`;
    daeSpecialDurations[`isCheck.${abl}`] = `${i18n("dae.isRollBase")} ${ablString} ${i18n("dae.isCheckDetail")}`;
  });
  Object.keys(GameSystemConfig.damageTypes).forEach(key => {
    daeSpecialDurations[`isDamaged.${key}`] = `${i18n("dae.isDamaged")}: ${GameSystemConfig.damageTypes[key].label}`;
  });
  daeSpecialDurations[`isDamaged.healing`] = `${i18n("dae.isDamaged")}: ${GameSystemConfig.healingTypes["healing"].label}`;
  Object.keys(GameSystemConfig.skills).forEach(skillId => {
    daeSpecialDurations[`isSkill.${skillId}`] = `${i18n("dae.isRollBase")} ${i18n("dae.isSkillDetail")} ${GameSystemConfig.skills[skillId].label}`;
  });

})

let daeFieldBrowserFields: Array<string> = [];

Hooks.on("dae.setFieldData", fieldData => {
  fieldData["MidiQOL"] = Array.from(new Set(daeFieldBrowserFields)).sort();
  log("setDaeFieldData | fieldData", fieldData);
});

/* ------------------------------------ */
/* Setup module							*/
/* ------------------------------------ */
Hooks.once('setup', function () {
  // Do anything after initialization but before ready
  setupModules();
  setupFeatureOverlaps();
  setupMarkerChecks();
  setupCheckVision();
  setupSocket();
  fetchParams();
  fetchSoundSettings();
  itemPatching();
  visionPatching();
  initGMActionSetup();
  registerInboxRollMode();
  setupHooks();
  // An untyped damage roll in a use with nothing typed to take a type from: midi's No Type (applied, no resistance)
  MidiQOL.MQdefaultDamageType = "none";
  MQItemMacroLabel = i18n("midi-qol.ItemMacroText") ?? "ItemMacro";
  MQActivityMacroLabel = i18n("midi-qol.ActivityMacroText") ?? "ActivityMacro";
  setupSheetQol();
  createMidiMacros();
  setupMidiQOLApi();
});

Hooks.once("dae.setupComplete", () => {
  applyPendingLocalizations();
});

/*
 * At ready, not init: the `usage` slot is contended — CPR and CAT may claim it too — and the model
 * subclasses whatever is registered at that event, so it must go last rather than first.
 */

Hooks.once("ready", () => {
  // Player preferences that moved from this device to the player (user scope): copied once
  void migrateClientToUserSettings();
  // Points and facts declared since setup (a module's) that rules already name
  bridgeContractEvents();
  // can't hook off simple cover ready as it fires too early to be able to call api.setLibraryMode
  // if (configSettings.optionalRules.coverCalculation === "simplecover5e" && game.modules.get("simplecover5e")?.active) {
  //   //@ts-expect-error
  //   game.modules.get("simplecover5e")?.api?.setLibraryMode(true);
  // }
})

function addConfigOptions() {

  let config = GameSystemConfig ?? {};
  config.damageTypes["none"] = { label: i18n("midi-qol.noType"), icon: "systems/dnd5e/icons/svg/trait-damage-immunities.svg" };
  config.damageTypes["midi-none"] = { label: i18n("midi-qol.midi-none"), icon: "systems/dnd5e/icons/svg/trait-damage-immunities.svg" };
  // sliver, adamant, spell, nonmagic, magic are all deprecated and should only appear as custom
  config.customDamageResistanceTypes = {
    "spell": i18n("midi-qol.SpellDamage"),
    "nonSpell": i18n("midi-qol.NonSpellDamage"),
    "magical": i18n("midi-qol.Magical"),
    "nonMagical": i18n("midi-qol.NonMagical"),
    "physical": i18n("midi-qol.Physical"),
    "nonMagicalPhysical": i18n("midi-qol.NonMagicalPhysical"),
    "nonSilverPhysical": i18n("midi-qol.NonSilverPhysical"),
    "nonAdamantPhysical": i18n("midi-qol.NonAdamantinePhysical"),
  };

  // config.damageResistanceTypes = config.damageResistanceTypes ?? {};
  // config.damageResistanceTypes["silver"] = i18n("midi-qol.NonSilverPhysical");
  // config.damageResistanceTypes["adamant"] = i18n("midi-qol.NonAdamantinePhysical");
  // config.damageResistanceTypes["physical"] = i18n("midi-qol.NonMagicalPhysical");
  // config.damageResistanceTypes["spell"] = i18n("midi-qol.spell-damage");
  // config.damageResistanceTypes["nonmagic"] = i18n("midi-qol.NonMagical");
  // config.damageResistanceTypes["magic"] = i18n("midi-qol.Magical");
  // config.damageResistanceTypes["healing"] = config.healingTypes?.healing?.label;
  // config.damageResistanceTypes["temphp"] = config.healingTypes?.temphp?.label;

  config.traits.di.configKey = "damageTypes";
  config.traits.dr.configKey = "damageTypes";
  config.traits.dv.configKey = "damageTypes";
  if (!config.traits.da && game.system?.id === "dnd5e") {
    config.traits.da = {
      labels: { title: "Damage Absorption", localization: "midi-qol.DamageAbsorption" },
      icon: "systems/dnd5e/icons/svg/damageresistances.svg",
      configKey: "damageTypes"
    }
  } else if (config.traits.da) {
    config.traits.da.configKey = "damageTypes"
  }
  // config.abilityActivationTypes["reactionpreattack"] = `${i18n(dnd5eReaction)} ${i18n("midi-qol.reactionPreAttack")}`;
  // config.abilityActivationTypes["reactiondamage"] = `${i18n(dnd5eReaction)} ${i18n("midi-qol.reactionDamaged")}`;
  // config.abilityActivationTypes["reactionmanual"] = `${i18n(dnd5eReaction)} ${i18n("midi-qol.reactionManual")}`;
  globalThis.dnd5e.config.characterFlags["DamageBonusMacro"] = {
    type: String,
    name: "Damage Bonus Macro",
    hint: "Macro to use for damage bonus",
    section: "Midi QOL"
  };
  globalThis.dnd5e.config.characterFlags["initiativeHalfProficiency"] = {
    type: Boolean,
    name: "Half Proficiency for Initiative",
    hint: "add 1/2 proficiency to initiative",
    section: "Midi QOL"
  };
  globalThis.dnd5e.config.characterFlags["initiativeDisadv"] = {
    type: Boolean,
    name: "Disadvantage on Initiative",
    hint: "Provided by fears or magical items",
    section: "Midi QOL"
  };
  globalThis.dnd5e.config.characterFlags["spellSniper"] = {
    type: Boolean,
    name: "Spell Sniper",
    hint: "Provided by feats or magical items",
    section: "Midi QOL"
  };

  globalThis.dnd5e.config.characterFlags["sharpShooter"] = {
    type: Boolean,
    name: "Sharp Shooter",
    hint: "Provided by feats or magical items",
    section: "Midi QOL"
  };
}
/* ------------------------------------ */
/* When ready							*/
/* ------------------------------------ */
Hooks.once('ready', function () {
  addConfigOptions();
  // allDamageTypes = {};
  // allDamageTypes.none = foundry.utils.duplicate(GameSystemConfig.damageTypes["midi-none"]);
  // allDamageTypes.none.label = i18n("DND5E.None");
  // allDamageTypes[""] = allDamageTypes.none
  // allDamageTypes = foundry.utils.mergeObject(allDamageTypes, foundry.utils.mergeObject(GameSystemConfig.damageTypes, GameSystemConfig.healingTypes, { inplace: false }));
  actorAbilityRollPatching();
  setupMidiStatusEffects();

  MQOnUseOptions = {
    "preTargeting": "Called before targeting is resolved (*)",
    "preItemRoll": "Called before the item is rolled (*)",
    "templatePlaced": "Only called once a template is placed",
    "preAttackRoll": "Before Attack Roll",
    "preAttackRollConfig": "Before Attack Configuration",
    "preCheckHits": "Before Check Hits",
    "postAttackRoll": "After Attack Roll",
    "preSave": "Before Save",
    "postSave": "After Save",
    "preDamageRoll": "Before Damage Roll",
    "postDamageRoll": "After Damage Roll",
    "damageBonus": "return a damage bonus",
    "preDamageRollConfig": "Before Damage Configuration",
    "preDamageApplication": "Before Damage Application",
    "preActiveEffects": "Before Active Effects",
    "postActiveEffects": "After Active Effects ",
    "isTargeted": "Target is targeted but before item is rolled",
    "preAttack": "Target is about to be attacked, before reactions",
    "isPreAttacked": "Target is about to be attacked, before reactions (old name: use preAttack)",
    "isAttacked": "Target is attacked",
    "isHit": "Target is hit",
    "preTargetSave": "Target is about to roll a saving throw",
    "isSave": "Target rolled a save",
    "isSaveSuccess": "Target rolled a successful save",
    "isSaveFailure": "Target failed a saving throw",
    "preTargetDamageApplication": "Target is about to be damaged by an item",
    "postTargetEffectApplication": "Target has an effect applied by a rolled item",
    "preTeleport": "Before a Teleport (can cancel or change who moves)",
    "postTeleport": "After a Teleport",
    "isDamaged": "Target is damaged by an attack",
    "all": "All"
  }
  for (let key of Object.keys(Workflow.stateTable)) {
    const camelKey = `${key.charAt(0).toUpperCase()}${key.slice(1)}`;
    if (MQOnUseOptions[`pre${camelKey}`] === undefined) {
      MQOnUseOptions[`pre${camelKey}`] = `Before state ${camelKey}`;
    } else error(`pre${camelKey} already exists`);
    if (MQOnUseOptions[`post${camelKey}`] === undefined) {
      MQOnUseOptions[`post${camelKey}`] = `After state ${camelKey}`;
    } else error(`post${camelKey} already exists`);
  }
  globalThis.MidiQOL.MQOnUseOptions = MQOnUseOptions;

  MidiSounds.midiSoundsReadyHooks();
  syncVisualsFlag();
  // A use counts while it is executing (its steps or a card button's roll), not while its card waits for a button: a
  // card left waiting for its damage roll must not stop the weapon's animations outside midi
  registerAutoAnimationsPresenter({ services: servicesApi, inMidiUse: activityUuid => {
    for (const workflow of Workflow.workflows.values())
      if (!workflow.readOnly && !workflow.aborted && workflow.executingStates > 0 && workflow.activity?.uuid === activityUuid) return true;
    return false;
  } });
  // The overlay compendiums (midi's and modules' by their manifest, the GM's marked ones) as rules, on every
  // client, and the world's own (world items flagged midi-qol.overlay); then their data parts on the world's actors
  void loadVocabularies().catch(err => console.warn("midi-qol | vocabularies", err));
  watchOverlayData();
  watchOverlayPackMenu();
  void registerOverlayPacks()
    .then(() => { registerWorldOverlays(); return applyOverlayDataToWorld(); })
    .catch(err => console.warn("midi-qol | overlays", err));

  globalThis.dnd5e.config.areaTargetTypes["emanationNoTemplate"] = {
    label: i18n("midi-qol.emanationNoTemplate"),
    template: "rect",
    standard: true,
    counted: "midi-qol.emanationTemplate.counted"
  };

  if (game.user?.isGM && game.settings) {
    const instanceId = game.settings.get(MODULE_ID, "instanceId") as string;
    if ([undefined, ""].includes(instanceId)) {
      game.settings.set(MODULE_ID, "instanceId", foundry.utils.randomID());
    }
    const oldVersion = game.settings.get(MODULE_ID, "last-run-version") as number | string;
    const newVersion = game.modules.get(MODULE_ID)?.version;
    if (newVersion && foundry.utils.isNewerVersion(newVersion, oldVersion)) {
      console.warn(`midi-qol | instance ${game.settings.get(MODULE_ID, "instanceId")} version change from ${oldVersion} to ${newVersion}`);
      game.settings.set(MODULE_ID, "last-run-version", newVersion);
      // look at sending a new version has been installed.
    }
  }
  Hooks.callAll("midi-qol.ready")

  checkModules();
  readyHooks();
  readyPatching();
  // injectMidiCompletions() moved to module load time (top-level) so the
  // Hooks.on("macro-autocomplete.ready") handler is registered before
  // macro-autocomplete fires it during its own ready hook.

  // @ts-expect-error no types for CE
  ceInterface = game.modules.get("dfreds-convenient-effects")?.api;

  // Make midi-qol targets hoverable
  // TODO: move away from jQuery
  $(document).on("mouseover", ".midi-qol-target-name", (e) => {
    const tokenId = e.currentTarget.id
    const tokenObj = canvas.tokens?.get(tokenId)
    if (!tokenObj) return;
    tokenObj.hover = true
  });

  markRunning();
  Hooks.callAll("midi-qol.midiReady");
  if (game.user?.isGM) { // need to improve the test
    const problems = TroubleShooter.collectTroubleShooterData().problems
    for (let problem of problems) {
      const message = `midi-qol ${problem.problemSummary} | Open TroubleShooter to fix`;
      if (problem.severity === "Error")
        ui.notifications?.error(message, { permanent: false });
      else console.warn(message);
    }
  }
  notifyFeatureOverlaps();
});

import { setupChatMessageMidi, ChatMessageMidi } from './module/ChatClasses/ChatMessageMidi.js';
import { setupDamageCardMessage } from './module/ChatClasses/DamageCardMessage.js';
import { setupUsageCardMessage } from './module/ChatClasses/UsageCardMessage.js';
import { setupPlayerWaits, beginPlayerWait, trackPlayerWait, settlePlayerWait, claimPlayerWait, knownPlayerWaits, endPlayerWaitsOwnedBy } from "./module/lib/playerWaits.js";
import { setupPlayerWaitsUI } from "./module/lib/playerWaitsUI.js";
import { setupDialogCountdowns } from "./module/lib/dialogCountdown.js";
import { addCardNote, cardNoteMessageData, registerCardNoteRenderer, unregisterCardNoteRenderer, removeCardNote, renderLinkedMessage, setupCardContentGuard, visibleRollTotal } from './module/lib/cardNotes.js';
import { contestedRoll, setupContestNote } from './module/lib/contestedRoll.js';
import { INFLUENCE_NOTE_KIND, setupInfluenceNote } from './module/lib/influenceNote.js';
import { endHide, hiddenDC, hiddenFrom, hidesPerObserver, hidingCondition, hidingConditionId, markHidden, passivePerception } from './module/lib/hiding.js';
import { hidingSpot, lightLevelAt } from './module/lib/hidingSpot.js';
import { registerHideSearchActions } from './module/lib/entries/hideSearchActions.js';
import { registerTellAction } from './module/lib/entries/tellAction.js';
import { stanchDC } from './module/lib/stanch.js';
import { applyStatusCondition as applyStatusConditionFn, getTokenDocument as getTokenDocumentFn } from './module/utils.js';
import { setupTokenNames, tokenName, tokenNameMarkup } from './module/lib/tokenNames.js';
import { setupCardNoteMessage } from './module/ChatClasses/CardNoteMessage.js';
import { computeTargetsFromTemplates, requiresTargetConfirmation, resolveTargetConfirmation, selectTargetsFromTemplates, showItemInfo } from './module/activities/activityHelpers.js';
import { setupUsageCard } from './module/activities/usageCard.js';
import { installActivitySheets } from './module/activities/activitySheets.js';
import { initUseRelaunch } from './module/activities/useRelaunch.js';
import { registerMidiSteps } from './module/workflowSteps/index.js';
import { installActivitySchema } from './module/activities/activitySchema.js';
import { installCardActions, registerCardAction } from './module/activities/cardActions.js';
import { installUsageButtons, registerCardButtonRule } from './module/activities/usageButtons.js';
import { installActivityPrototype, installActivityCreation, registerActivityPolicy, activityPolicy, adoptAutomatedTypes, onActivityTypeAdopted } from './module/activities/activityPrototype.js';
import { setupTransformActivity } from './module/activities/transform.js';
import { setupTeleportActivity } from './module/activities/teleport.js';
import { MidiCombat5e } from './module/MidiCombat5e.js';
import { MoveTokenOptions, TeleportTokenDestination, TokenOrDocument, SelectOptionValue } from './globals.js';
import { DamageApplicationElementMidi } from './module/ChatClasses/DamageApplicationElementMidi.js';
import { fillRulesText } from "./module/lib/rulesText.js";
import { MIDI_API_VERSION, isRunning, markRunning } from "./module/api/contract.js";
import { refreshServices, servicesApi, setServiceChoices, setServiceProblemReporter, setServiceSettingsStore } from "./module/api/services.js";
import { coverFor, defineCoverService } from "./module/services/cover/service.js";
import { definePerceptionService, isImprecise } from "./module/services/perception/service.js";
import { defineConditionsService } from "./module/services/conditions/service.js";
import { defineRollModifiersService } from "./module/services/rollModifiers/service.js";
import { registerAttackRollRules } from "./module/services/rollModifiers/attackRules.js";
import { defineDamageModifiersService, damageModifiersService } from "./module/services/damageModifiers/service.js";
import { defineTargetConfirmationService } from "./module/services/targetConfirmation/service.js";
import { chooseTokens, defineChooseTokensService } from "./module/services/targetConfirmation/chooseTokens.js";
import { defineRollBonusesService } from "./module/services/rollBonuses/service.js";
import { defineDistanceService } from "./module/services/distance/service.js";
import { defineAreaTargetsService } from "./module/services/areaTargets/service.js";
import { registerAreaTargetContributors } from "./module/activities/activityHelpers.js";
import { allFlows, coarseStepOf, getFlow } from "./module/steps/flows.js";
import { defineRangeService } from "./module/services/range/service.js";
import { damageCalculationOrder, getDamageCalculationStep, registerDamageCalculationStep, removeDamageCalculationStep } from "./module/steps/damageCalculation.js";
import { registerBonusApprovalQuery } from "./module/services/rollBonuses/approval.js";
import { registerDamageMessageSummary } from "./module/damage/messages.js";
import { defineDamageContributionsService } from "./module/services/damageContributions/service.js";
import { defineResponsesService, responsesService } from "./module/services/responses/service.js";
import { defineRollRequestsService, requestRolls, rollRequest, settleRolls } from "./module/services/rollRequests/service.js";
import { MIDI_ROLL_ADAPTERS, midiRollAdapters, registerMidiRollAdapters, workflowAutoRoll } from "./module/services/rollRequests/adapters.js";
import { registerMidiRollKinds, registerRollKind, rollKind, rollKindIds } from "./module/services/rollRequests/kinds.js";
import { routeRequest, supportsRequest } from "./module/services/rollRequests/route.js";
import { PendingSaves } from "./module/services/rollRequests/pending.js";
import { defineWeaponMasteryService } from "./module/services/weaponMastery/service.js";
import { epicRolls, flashRolls, moduleRequest, moduleUse, monksTokenBar } from "./module/services/rollRequests/modules.js";
import { midiItemReactions } from "./module/services/responses/provider.js";
import { opportunityAttacks, setupOpportunityAttacks } from "./module/services/economy/opportunity.js";
import { setupProneStanding } from "./module/services/economy/prone.js";
import { defineForcedMovementService, forcedMovement } from "./module/services/forcedMovement/service.js";
import { previewFlow, stepsApi } from "./module/steps/api.js";
import { requestsApi, setupRequests } from "./module/lib/requests.js";
import type { Activity } from "./globals.js";
import { defineFlankingService } from "./module/services/flanking/service.js";
import { applyCalculatedDamage, registerDamageApplication } from "./module/damage/application.js";
import { bonusPromptService, defineBonusPromptService } from "./module/services/rollBonuses/prompt.js";
import { BonusPromptApp } from "./module/services/rollBonuses/promptApp.js";
import { RELEASES } from "./module/lib/compatLine.js";

/** Phase 2's members (setup: they need CONFIG, settings, i18n or game state); their type is part of MidiQOL's (globals.ts) */
function midiSetupApi(humanoid: string[], InvisibleDisadvantageVisionModes: string[]) {
  return {
    checkRule,
    collectSettingData,
    computeTargetsFromTemplates,
    /** midi's current settings (ConfigSettings) */
    configSettings: () => { return configSettings },
    /** The 14.x release whose deprecation state midi-next matches (the compatibility line) */
    compatibilityLine,
    /** Roll requests (saves, checks, a module's kinds): a whole request, its parts, the kinds, midi's own adapters */
    rollRequests: {
      request: rollRequest, send: requestRolls, settle: settleRolls, route: routeRequest, supports: supportsRequest,
      registerKind: registerRollKind, kind: rollKind, kinds: rollKindIds,
      midiAdapter: (id: string) => midiRollAdapters[id], adapters: MIDI_ROLL_ADAPTERS, workflowAutoRoll, PendingSaves,
      /** The roll modules midi's adapters ask (each one's dispatch, listeners and answer), a target's entry in their batches, a use's description for them */
      modules: { monks: monksTokenBar, flash: flashRolls, epic: epicRolls }, moduleRequest, moduleUse
    },
    debouncedUpdate: (document: ChatMessage.Implementation, updates: ChatMessage.UpdateData) => {
      if (!deprecation("midi-qol | MidiQOL.debouncedUpdate is deprecated: use ChatMessage#update.", { since: "14.6.9", until: "14.8.0", once: true }))
        throw removedError("MidiQOL.debouncedUpdate", "14.8.0", "use ChatMessage#update");
      return throttledUpdate(document, updates);
    },
    enableWorkflow,
    exportSettingsToJSON,
    fetchParams,
    getCheckRollModeFor,
    getSaveRollModeFor,
    /** Race and creature type names that count as humanoid; condition data has them as `humanoid` */
    humanoid,
    importSettingsFromJSON,
    /** Statuses and effect names that make a creature incapacitated for `checkIncapacitated` and the concentration check on incapacitation */
    incapacitatedConditions: ["incapacitated", "Convenient Effect: Incapacitated", "stunned", "Convenient Effect: Stunned", "paralyzed", "paralysis", "Convenient Effect: Paralyzed", "unconscious", "Convenient Effect: Unconscious", "dead", "Convenient Effect: Dead", "petrified", "Convenient Effect: Petrified"],
    /** The detection modes that are not imprecise: a use's attacker and targets sense each other only through these */
    InvisibleDisadvantageVisionModes,
    midiFlags,
    /** The choices for an activity's triggered activity Targets and Roll As fields, as `{ value, label }` lists */
    midiPropertiesOptions: {
      triggeredActivityTargetOptions: Object.entries(triggeredActivityTargetOptions).map(([value, opt]) => {
        return { value, label: i18n(opt) }
      }),
      triggeredActivityRollAsOptions: Object.entries(triggeredActivityRollAsOptions).map(([value, opt]) => {
        return { value, label: i18n(opt) }
      }),
    },
    MQOnUseOptions,
    registerWorkflowOptionsSchema,
    restoreWorkflowTokenSets,
    resetConfigSettingsToDefaults,
    safeGetGameSetting,
    selectTargetsFromTemplates,
    shouldDisplaySaveDC,
    /**
     * Posts an item's card to chat, as dnd5e's display card does.
     * @param item the item whose card is posted
     */
    showItemInfo: (item: Item.Implementation) => { return showItemInfo.bind(item)() },
    /** midi's socketlib socket, wrapped: `executeAsGM` goes through midi's untimed GM call, the other calls straight to socketlib */
    socket: () => { return new SaferSocket(socketlibSocket) },
    /** Statuses whose creatures can't be targeted, by range or by an area, while Walls block range is on */
    WallsBlockConditions: ["burrow"],
  };
}
export type MidiSetupApi = ReturnType<typeof midiSetupApi>;

// Add any additional hooks if necessary
// Phase 2: setup hook — properties that depend on CONFIG, settings, i18n, or game state
function setupMidiQOLApi() {

  const InvisibleDisadvantageVisionModes = Object.keys(CONFIG.Canvas.detectionModes).filter(dm => !isImprecise(dm));

  const humanoid = ["human", "humanoid", "elven", "elf", "half-elf", "drow", "dwarf", "dwarven", "halfling", "gnome", "tiefling", "orc", "dragonborn", "half-orc"];

  Object.assign(globalThis.MidiQOL, midiSetupApi(humanoid, InvisibleDisadvantageVisionModes));

  // Define getters that need live access to settings/game state
  Object.defineProperties(globalThis.MidiQOL, {
    currentConfigSettings: {
      get() { return configSettings },
      configurable: true,
      enumerable: true,
    },
    midiSoundSettings: {
      get() { return game.settings.get("midi-qol", "MidiSoundSettings") },
      configurable: true,
      enumerable: true,
    },
    updatesCache: {
      get() { return pendingCardChanges() },
      configurable: true,
      enumerable: true,
    },
  });

  //@ts-expect-error
  game.modules.get("midi-qol").api = globalThis.MidiQOL;

  globalThis.MidiDAEEval = {
    testfunc,
    canSee,
    canSense,
    canSenseModes,
    checkIncapacitated,
    checkDistance,
    checkNearby,
    checkActivityRange,
    checkRule,
    computeCoverBonus,
    getCoverBonus,
    highlightTokens,
    tokenAtPosition,
    computeDistance,
    getDistance,
    playerWaits: { begin: beginPlayerWait, track: trackPlayerWait, settle: settlePlayerWait, claim: claimPlayerWait, known: knownPlayerWaits, endOwnedBy: endPlayerWaitsOwnedBy },
    addCardNote,
    removeCardNote,
    registerCardNoteRenderer,
    cardNoteMessageData,
    renderLinkedMessage,
    visibleRollTotal,
    tokenName,
    tokenNameMarkup,
    contestedRoll,
    displayDSNForRoll,
    doConcentrationCheck,
    chooseEffect,
    findNearby,
    findNearbyCount,
    getTraitMult,
    hasCondition,
    hasUsedAction,
    hasUsedBonusAction,
    hasUsedReaction,
    humanoid,
    isTargetable: isValidTarget,
    raceOrType,
    typeOrRace,
    safeGetGameSetting,
    setActionUsed,
    setBonusActionUsed,
    setReactionUsed,
  }
  globalThis.MidiQOL.actionQueue = new foundry.utils.Semaphore();
  Hooks.callAll("midi-qol.setup", globalThis.MidiQOL);
}

/**
 * Logs its arguments as a console warning.
 * @param args what to log
 */
export function testfunc(...args: any[]) {
  console.warn("MidiQOL testfunc called ", ...args)
}

/**
 * Moves a token, as the GM, so its centre lands at a point (snapped as the token snaps). Does nothing for a token that can't be found.
 * @param tokenRef the token, its document or UUID
 * @param newCenter the destination centre in canvas pixels, with an optional elevation and level
 * @param options how it moves: animate, teleport, ignore walls or tokens, rotate, the movement action (default "forced")
 */
export async function moveToken(tokenRef: TokenOrDocument | string, newCenter: { x: number, y: number, elevation?: number, level?: string }, options?: MoveTokenOptions) {
  const tokenUuid = tokenFor(tokenRef)?.uuid;
  if (tokenUuid) return unTimedExecuteAsGM("moveToken", { tokenUuid, newCenter, options });
}

/**
 * Pushes a token, as the GM, a distance further along the line from a point through its centre. Does nothing without a token, point or distance.
 * @param targetRef the token, its document or UUID
 * @param distance how far, in scene distance units
 * @param point the point it is pushed away from, in canvas pixels
 * @param options how it moves, as for `moveToken`
 */
export async function moveTokenAwayFromPoint(targetRef: TokenOrDocument | string, distance: number, point: { x: number, y: number }, options?: MoveTokenOptions) {
  const targetUuid = tokenFor(targetRef)?.uuid;
  if (point && targetUuid && distance)
    return unTimedExecuteAsGM("moveTokenAwayFromPoint", { targetUuid, distance, point, options })
}

/**
 * Teleports a token, as the GM, to a point on its scene or another scene. Does nothing for a token that can't be found.
 * @param tokenRef the token, its document or UUID
 * @param destination the centre in canvas pixels, optional elevation, and the scene's UUID when it is another scene
 */
export async function teleportToken(tokenRef: TokenOrDocument | string, destination: TeleportTokenDestination) {
  const tokenUuid = tokenFor(tokenRef)?.uuid;
  if (tokenUuid) return unTimedExecuteAsGM("teleportToken", { tokenUuid, destination });
}

/**
 * Creates effects on an actor, as the GM. Returns false, logging an error, without an actor UUID or effects.
 * @param data `actorUuid`: the actor; `effects`: the effects' data; `options`: creation options (default `{ keepId: true }`)
 */
export async function createEffects(data: { actorUuid: string, effects: ActiveEffect.CreateData[], options: { keepId: boolean } }) {
  const { actorUuid, effects, options = { keepId: true } } = data;
  if (!actorUuid) {
    error("createEffects failed. Missing actorUuid")
    return false;
  }
  if (effects?.length)
    return unTimedExecuteAsGM("createEffects", { actorUuid, effects, options });
  else {
    error("createEffects failed with missing data, which should include {actorUuid, effects: [], options: {}} but got", data);
    return false;
  }
}

/**
 * Deletes effects from an actor, as the GM, its items' transferred effects included. Returns false, logging an error, without an actor UUID or effects.
 * @param data `actorUuid`: the actor; `effects`: effect ids, or status ids for status effects
 */
export async function removeEffects(data: { actorUuid: string, effects: string[] }) {  // data: {actorUuid, effects: [<effect.ids>]}
  if (!data.actorUuid) {
    error("createEffects failed. Missing actorUuid")
    return false;
  };
  if (!data.effects.length) {
    error("removeEffects failed with missing data, which should include {actorUuid, effects: [<effectIDs>],} but got", data)
    return false;
  }
  const statusEffectIds = new Set(CONFIG.statusEffects.map((statusEffect) => statusEffect.id));

  for (let i = 0; i < data.effects.length; i++) {
    const statusId = data.effects[i];
    if (statusEffectIds.has(statusId)) {
      data.effects[i] = getStaticID(statusId);
    }
  }
  return unTimedExecuteAsGM("removeEffects", data);
}

/**
 * Updates effects, as the GM, on an actor, a token's actor or an item. Returns false, logging an error, without a UUID or updates.
 * @param data `actorUuid`: the actor's, token's or item's UUID; `updates`: the effect updates, each with its `_id`
 */
export async function updateEffects(data: { actorUuid: string, updates: ActiveEffect.UpdateData[] }) {
  if (data.actorUuid && data.updates?.length)
    return unTimedExecuteAsGM("updateEffects", data);
  else {
    error("updateEffects failed missing data which should include {actorUuid, updates: []} but got", data)
    return false;
  }
}

let pendingLocalizations: {flagPath: string, templateKey: string, label: string | (() => string)}[] = [];

function registerFlagLocalization(flagPath: string, templateKey: string, label: string | (() => string)) {
  pendingLocalizations.push({flagPath, templateKey, label});
}

function applyPendingLocalizations() {
  const lm = globalThis.DAE?.localizationMap;
  if (!lm || !game.i18n) return;
  Object.assign(lm, rollFieldLocalizations());
  for (const {flagPath, templateKey, label} of pendingLocalizations) {
    const resolvedLabel = typeof label === "function" ? label() : label;
    lm[flagPath] = {
      name: i18nFormat(`midi-qol.flagTemplate.${templateKey}.name`, { label: resolvedLabel }),
      description: i18nFormat(`midi-qol.flagTemplate.${templateKey}.description`, { label: resolvedLabel })
    };
  }
  pendingLocalizations = [];
}

function setupMidiFlags() {
  const booleanFormula = (flag: string) => midiFlags.push({ name: flag, type: daeBooleanFormulaField });
  const untyped = (flag: string) => midiFlags.push({ name: flag });
  // A roll formula: DAE (14.6.11) applies its changes as it does a system formula field's, so Add joins formulas
  const formula = (flag: string) => midiFlags.push({ name: flag, type: globalThis.dnd5e.dataModels.fields.FormulaField });

  booleanFormula(`flags.${MODULE_ID}.advantage.all`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.all`);
  booleanFormula(`flags.${MODULE_ID}.disadvantage.all`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.all`);
  // Global flags not generated by per-key loops
  booleanFormula(`flags.${MODULE_ID}.fail.all`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.fail.all`);
  booleanFormula(`flags.${MODULE_ID}.success.all`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.success.all`);
  booleanFormula(`flags.${MODULE_ID}.neverTarget`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.neverTarget`);
  untyped(`flags.${MODULE_ID}.grants.critical.range`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.critical.range`);
  untyped(`flags.${MODULE_ID}.grants.criticalThreshold`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.criticalThreshold`);
  booleanFormula(`flags.${MODULE_ID}.advantage.concentration`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.concentration`);
  booleanFormula(`flags.${MODULE_ID}.disadvantage.concentration`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.concentration`);
  booleanFormula(`flags.${MODULE_ID}.noAdvantage.concentration`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.noAdvantage.concentration`);
  booleanFormula(`flags.${MODULE_ID}.noDisadvantage.concentration`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDisadvantage.concentration`);
  booleanFormula(`flags.${MODULE_ID}.noAdvantage.all`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.noAdvantage.all`);
  booleanFormula(`flags.${MODULE_ID}.noDisadvantage.all`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDisadvantage.all`);
  booleanFormula(`flags.${MODULE_ID}.initiativeAdv`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.initiativeAdv`);
  booleanFormula(`flags.${MODULE_ID}.initiativeDisadv`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.initiativeDisadv`);
  booleanFormula(`flags.${MODULE_ID}.initiativeNoAdv`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.initiativeNoAdv`);
  booleanFormula(`flags.${MODULE_ID}.initiativeNoDisadv`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.initiativeNoDisadv`);
  booleanFormula(`flags.${MODULE_ID}.ignoreNearbyFoes`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.ignoreNearbyFoes`);
  // Where the creature can hide (lib/hidingSpot.ts): dim light is enough; a creature at least one size larger is enough; anywhere
  booleanFormula(`flags.${MODULE_ID}.hide.dimLight`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.hide.dimLight`);
  booleanFormula(`flags.${MODULE_ID}.hide.behindLarger`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.hide.behindLarger`);
  booleanFormula(`flags.${MODULE_ID}.hide.plainSight`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.hide.plainSight`);
  booleanFormula(`flags.${MODULE_ID}.noOpportunityAttacks`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.noOpportunityAttacks`);
  booleanFormula(`flags.${MODULE_ID}.ignoreDisengage`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.ignoreDisengage`);
  // Movement rule values, changed by features' effects: extra feet per foot of dragging a grappled creature
  // (1 by default; 0: none), the movement standing up from prone takes (half the speed by default; Athlete: 5; "none": can't stand, Hideous Laughter)
  // The Light property's extra attacks each turn (1 by default; 0: none)
  untyped(`flags.${MODULE_ID}.actions.offhandAttacks`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.actions.offhandAttacks`);
  untyped(`flags.${MODULE_ID}.movement.dragCost`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.movement.dragCost`);
  untyped(`flags.${MODULE_ID}.movement.standCost`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.movement.standCost`);
  untyped(`flags.${MODULE_ID}.bloodsense`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.bloodsense`);
  untyped(`flags.${MODULE_ID}.`);
  untyped(`flags.${MODULE_ID}.concentrationSaveBonus`);
  booleanFormula(`flags.${MODULE_ID}.potentCantrip`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.potentCantrip`);
  booleanFormula(`flags.${MODULE_ID}.sculptSpells`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.sculptSpells`);
  booleanFormula(`flags.${MODULE_ID}.carefulSpells`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.carefulSpells`);
  // magicResistance.all and magicVulnerability.all generated by abilities loop
  // range.all, long.all, rangeOverride.attack.all generated by attack types loop
  const extendedAttackTypeLabels: Record<string, string> = { check: "Ability Check", skill: "Skill Check", tool: "Tool Check", all: "All" };
  let attackTypes = allAttackTypes.concat(["save", "check", "skill", "tool", "all"])
  attackTypes.forEach(at => {
    booleanFormula(`flags.${MODULE_ID}.grants.noAdvantage.attack.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noAdvantage.attack.${at}`);
    booleanFormula(`flags.${MODULE_ID}.grants.disadvantage.attack.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.disadvantage.attack.${at}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noDisadvantage.attack.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noDisadvantage.attack.${at}`);
    const label = () => (GameSystemConfig.itemActionTypes[at] ?? extendedAttackTypeLabels[at] ?? at).replace(/ Attack$/, "");
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noAdvantage.attack.${at}`, "grants.noAdvantage.attack", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.disadvantage.attack.${at}`, "grants.disadvantage.attack", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noDisadvantage.attack.${at}`, "grants.noDisadvantage.attack", label);
  });
  attackTypes = allAttackTypes.concat(["heal", "other", "save", "util", "all"])
  attackTypes.forEach(at => {
    untyped(`flags.${MODULE_ID}.range.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.range.${at}`);
    untyped(`flags.${MODULE_ID}.long.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.long.${at}`);
    booleanFormula(`flags.${MODULE_ID}.advantage.attack.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.attack.${at}`);
    booleanFormula(`flags.${MODULE_ID}.disadvantage.attack.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.attack.${at}`);
    booleanFormula(`flags.${MODULE_ID}.noAdvantage.attack.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noAdvantage.attack.${at}`);
    booleanFormula(`flags.${MODULE_ID}.noDisadvantage.attack.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDisadvantage.attack.${at}`);
    booleanFormula(`flags.${MODULE_ID}.critical.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.critical.${at}`);
    booleanFormula(`flags.${MODULE_ID}.noCritical.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noCritical.${at}`);
    booleanFormula(`flags.${MODULE_ID}.noFumble.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noFumble.${at}`);
    booleanFormula(`flags.${MODULE_ID}.fumble.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.fumble.${at}`);
    booleanFormula(`flags.${MODULE_ID}.grants.advantage.attack.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.advantage.attack.${at}`);
    booleanFormula(`flags.${MODULE_ID}.grants.critical.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.critical.${at}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noCritical.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noCritical.${at}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noFumble.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noFumble.${at}`);
    booleanFormula(`flags.${MODULE_ID}.grants.fumble.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.fumble.${at}`);
    booleanFormula(`flags.${MODULE_ID}.fail.critical.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.fail.critical.${at}`);
    formula(`flags.${MODULE_ID}.grants.attack.bonus.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.attack.bonus.${at}`);
    booleanFormula(`flags.${MODULE_ID}.grants.attack.success.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.attack.success.${at}`);
    booleanFormula(`flags.${MODULE_ID}.grants.attack.fail.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.attack.fail.${at}`);
    if (at !== "heal") untyped(`flags.${MODULE_ID}.DR.${at}`);
    untyped(`flags.${MODULE_ID}.max.damage.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.max.damage.${at}`);
    untyped(`flags.${MODULE_ID}.min.damage.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.min.damage.${at}`);
    untyped(`flags.${MODULE_ID}.grants.max.damage.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.max.damage.${at}`);
    untyped(`flags.${MODULE_ID}.grants.min.damage.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.min.damage.${at}`);
    formula(`flags.${MODULE_ID}.grants.bonus.damage.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.bonus.damage.${at}`);
    untyped(`flags.${MODULE_ID}.optional.NAME.attack.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.attack.${at}`);
    untyped(`flags.${MODULE_ID}.optional.NAME.attack.fail.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.attack.fail.${at}`);
    untyped(`flags.${MODULE_ID}.optional.NAME.damage.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.damage.${at}`);
    untyped(`flags.${MODULE_ID}.rangeOverride.attack.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.rangeOverride.attack.${at}`);
    const label = () => (GameSystemConfig.itemActionTypes[at] ?? extendedAttackTypeLabels[at] ?? at).replace(/ Attack$/, "");
    registerFlagLocalization(`flags.${MODULE_ID}.range.${at}`, "range", label);
    registerFlagLocalization(`flags.${MODULE_ID}.long.${at}`, "long", label);
    registerFlagLocalization(`flags.${MODULE_ID}.advantage.attack.${at}`, "advantage.attack", label);
    registerFlagLocalization(`flags.${MODULE_ID}.disadvantage.attack.${at}`, "disadvantage.attack", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noAdvantage.attack.${at}`, "noAdvantage.attack", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noDisadvantage.attack.${at}`, "noDisadvantage.attack", label);
    registerFlagLocalization(`flags.${MODULE_ID}.critical.${at}`, "critical", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noCritical.${at}`, "noCritical", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noFumble.${at}`, "noFumble", label);
    registerFlagLocalization(`flags.${MODULE_ID}.fumble.${at}`, "fumble", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.advantage.attack.${at}`, "grants.advantage.attack", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.critical.${at}`, "grants.critical", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noCritical.${at}`, "grants.noCritical", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noFumble.${at}`, "grants.noFumble", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.fumble.${at}`, "grants.fumble", label);
    registerFlagLocalization(`flags.${MODULE_ID}.fail.critical.${at}`, "fail.critical", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.attack.bonus.${at}`, "grants.attack.bonus", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.attack.success.${at}`, "grants.attack.success", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.attack.fail.${at}`, "grants.attack.fail", label);
    if (at !== "heal") registerFlagLocalization(`flags.${MODULE_ID}.DR.${at}`, "DR.attackType", label);
    registerFlagLocalization(`flags.${MODULE_ID}.max.damage.${at}`, "max.damage", label);
    registerFlagLocalization(`flags.${MODULE_ID}.min.damage.${at}`, "min.damage", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.max.damage.${at}`, "grants.max.damage", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.min.damage.${at}`, "grants.min.damage", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.bonus.damage.${at}`, "grants.bonus.damage", label);
    registerFlagLocalization(`flags.${MODULE_ID}.optional.NAME.attack.${at}`, "optional.NAME.attack", label);
    registerFlagLocalization(`flags.${MODULE_ID}.optional.NAME.attack.fail.${at}`, "optional.NAME.attack.fail", label);
    registerFlagLocalization(`flags.${MODULE_ID}.optional.NAME.damage.${at}`, "optional.NAME.damage", label);
    registerFlagLocalization(`flags.${MODULE_ID}.rangeOverride.attack.${at}`, "rangeOverride.attack", label);
  });
  // Ability-scope flags not generated by per-ability loop
  // (advantage.save.all, advantage.check.all, etc. now generated by abilities loop with "all" key)
  booleanFormula(`flags.${MODULE_ID}.advantage.ability.all`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.ability.all`);
  booleanFormula(`flags.${MODULE_ID}.disadvantage.ability.all`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.ability.all`);
  booleanFormula(`flags.${MODULE_ID}.fail.ability.all`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.fail.ability.all`);
  booleanFormula(`flags.${MODULE_ID}.success.ability.all`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.success.ability.all`);
  booleanFormula(`flags.${MODULE_ID}.sharpShooter`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.sharpShooter`);

  untyped(`flags.${MODULE_ID}.rollModifiers.damage.all.all`);
  Object.keys(GameSystemConfig.damageTypes).forEach(dt => {
    untyped(`flags.${MODULE_ID}.rollModifiers.damage.all.${dt}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.rollModifiers.damage.all.${dt}`);
  })
  untyped(`flags.${MODULE_ID}.rollModifiers.attack.all`);

  attackTypes.forEach(at => {
    untyped(`flags.${MODULE_ID}.rollModifiers.attack.${at}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.rollModifiers.attack.${at}`);
    untyped(`flags.${MODULE_ID}.rollModifiers.damage.${at}.all`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.rollModifiers.damage.${at}.all`);
    Object.keys(GameSystemConfig.damageTypes).forEach(dt => {
      untyped(`flags.${MODULE_ID}.rollModifiers.damage.${at}.${dt}`);
      daeFieldBrowserFields.push(`flags.${MODULE_ID}.rollModifiers.damage.${at}.${dt}`);
    })
  });
  ["weapon", "spell", "tool", "feat"].forEach(it => {
    untyped(`flags.${MODULE_ID}.rollModifiers.attack.${it}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.rollModifiers.attack.${it}`);
    untyped(`flags.${MODULE_ID}.rollModifiers.damage.${it}.all`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.rollModifiers.damage.${it}.all`);
    Object.keys(GameSystemConfig.damageTypes).forEach(dt => {
      untyped(`flags.${MODULE_ID}.rollModifiers.damage.${it}.${dt}`);
      daeFieldBrowserFields.push(`flags.${MODULE_ID}.rollModifiers.damage.${it}.${dt}`);
    })
  })
  // The action economy's budgets: numbers starting from 1, so Upgrade/Downgrade compare them (Extra Attack attacksMax
  // upgrade 2, at 40; Slow override 1, at 50, after it); 0: none
  const budgetMax = (flag: string) => {
    midiFlags.push({ name: flag, type: new NumberField({ required: true, nullable: false, integer: true, min: 0, initial: 1 }) });
    daeFieldBrowserFields.push(flag);
  };
  budgetMax(`flags.${MODULE_ID}.actions.actionsMax`);
  budgetMax(`flags.${MODULE_ID}.actions.attacksMax`);
  budgetMax(`flags.${MODULE_ID}.actions.reactionsMax`);
  budgetMax(`flags.${MODULE_ID}.actions.bonusActionsMax`);
  untyped(`flags.${MODULE_ID}.actions.actionsReset`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.actions.actionsReset`);
  untyped(`flags.${MODULE_ID}.actions.reactionsReset`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.actions.reactionsReset`);
  untyped(`flags.${MODULE_ID}.actions.bonusActionsReset`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.actions.bonusActionsReset`);
  // nbs(`flags.${MODULE_ID}.actions.reactionUsed`);
  // daeFieldBrowserFields.push(`flags.${MODULE_ID}.actions.reactionUsed`);

  Object.keys(GameSystemConfig.abilities).concat(["all"]).forEach(abl => {
    // New consistent flag names (without .ability. prefix - matches attack/skill/tool pattern)
    booleanFormula(`flags.${MODULE_ID}.advantage.check.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.check.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.disadvantage.check.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.check.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.advantage.save.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.save.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.disadvantage.save.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.save.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.noAdvantage.check.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noAdvantage.check.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.noAdvantage.save.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noAdvantage.save.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.noDisadvantage.check.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDisadvantage.check.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.noDisadvantage.save.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDisadvantage.save.${abl}`);
    // bs(`flags.${MODULE_ID}.advantage.attack.${abl}`);
    // daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.attack.${abl}`);
    // bs(`flags.${MODULE_ID}.disadvantage.attack.${abl}`);
    // daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.attack.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.superSaver.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.superSaver.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.semiSuperSaver.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.semiSuperSaver.${abl}`);
    untyped(`flags.${MODULE_ID}.optional.NAME.save.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.save.${abl}`);
    untyped(`flags.${MODULE_ID}.optional.NAME.save.fail.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.save.fail.${abl}`);
    untyped(`flags.${MODULE_ID}.optional.NAME.check.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.check.${abl}`);
    untyped(`flags.${MODULE_ID}.optional.NAME.check.fail.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.check.fail.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.magicResistance.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.magicResistance.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.magicVulnerability.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.magicVulnerability.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.grants.advantage.save.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.advantage.save.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.grants.advantage.check.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.advantage.check.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.grants.advantage.skill.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.advantage.skill.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.grants.disadvantage.save.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.disadvantage.save.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.grants.disadvantage.check.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.disadvantage.check.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.grants.disadvantage.skill.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.disadvantage.skill.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noAdvantage.save.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noAdvantage.save.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noDisadvantage.save.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noDisadvantage.save.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noAdvantage.check.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noAdvantage.check.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noDisadvantage.check.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noDisadvantage.check.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noAdvantage.skill.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noAdvantage.skill.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noDisadvantage.skill.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noDisadvantage.skill.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.advantage.skill.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.skill.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.disadvantage.skill.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.skill.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.noAdvantage.skill.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noAdvantage.skill.${abl}`);
    booleanFormula(`flags.${MODULE_ID}.noDisadvantage.skill.${abl}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDisadvantage.skill.${abl}`);
    const label = () => GameSystemConfig.abilities[abl]?.label ?? (abl === "all" ? "All" : abl);
    registerFlagLocalization(`flags.${MODULE_ID}.advantage.check.${abl}`, "advantage.check", label);
    registerFlagLocalization(`flags.${MODULE_ID}.disadvantage.check.${abl}`, "disadvantage.check", label);
    registerFlagLocalization(`flags.${MODULE_ID}.advantage.save.${abl}`, "advantage.save", label);
    registerFlagLocalization(`flags.${MODULE_ID}.disadvantage.save.${abl}`, "disadvantage.save", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noAdvantage.check.${abl}`, "noAdvantage.check", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noAdvantage.save.${abl}`, "noAdvantage.save", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noDisadvantage.check.${abl}`, "noDisadvantage.check", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noDisadvantage.save.${abl}`, "noDisadvantage.save", label);
    registerFlagLocalization(`flags.${MODULE_ID}.superSaver.${abl}`, "superSaver", label);
    registerFlagLocalization(`flags.${MODULE_ID}.semiSuperSaver.${abl}`, "semiSuperSaver", label);
    registerFlagLocalization(`flags.${MODULE_ID}.optional.NAME.save.${abl}`, "optional.NAME.save", label);
    registerFlagLocalization(`flags.${MODULE_ID}.optional.NAME.save.fail.${abl}`, "optional.NAME.save.fail", label);
    registerFlagLocalization(`flags.${MODULE_ID}.optional.NAME.check.${abl}`, "optional.NAME.check", label);
    registerFlagLocalization(`flags.${MODULE_ID}.optional.NAME.check.fail.${abl}`, "optional.NAME.check.fail", label);
    registerFlagLocalization(`flags.${MODULE_ID}.magicResistance.${abl}`, "magicResistance", label);
    registerFlagLocalization(`flags.${MODULE_ID}.magicVulnerability.${abl}`, "magicVulnerability", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.advantage.save.${abl}`, "grants.advantage.save", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.advantage.check.${abl}`, "grants.advantage.check", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.advantage.skill.${abl}`, "grants.advantage.abilitySkill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.disadvantage.save.${abl}`, "grants.disadvantage.save", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.disadvantage.check.${abl}`, "grants.disadvantage.check", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.disadvantage.skill.${abl}`, "grants.disadvantage.abilitySkill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noAdvantage.save.${abl}`, "grants.noAdvantage.save", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noDisadvantage.save.${abl}`, "grants.noDisadvantage.save", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noAdvantage.check.${abl}`, "grants.noAdvantage.check", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noDisadvantage.check.${abl}`, "grants.noDisadvantage.check", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noAdvantage.skill.${abl}`, "grants.noAdvantage.abilitySkill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noDisadvantage.skill.${abl}`, "grants.noDisadvantage.abilitySkill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.advantage.skill.${abl}`, "advantage.abilitySkill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.disadvantage.skill.${abl}`, "disadvantage.abilitySkill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noAdvantage.skill.${abl}`, "noAdvantage.abilitySkill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noDisadvantage.skill.${abl}`, "noDisadvantage.abilitySkill", label);
  })

  // Spell school save advantage/disadvantage flags
  Object.keys(GameSystemConfig.spellSchools).forEach(school => {
    booleanFormula(`flags.${MODULE_ID}.advantage.save.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.save.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.disadvantage.save.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.save.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.noAdvantage.save.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noAdvantage.save.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.noDisadvantage.save.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDisadvantage.save.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.fail.save.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.fail.save.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.success.save.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.success.save.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.grants.advantage.save.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.advantage.save.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.grants.disadvantage.save.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.disadvantage.save.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noAdvantage.save.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noAdvantage.save.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noDisadvantage.save.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noDisadvantage.save.school.${school}`);
    const label = () => GameSystemConfig.spellSchools[school]?.label ?? school;
    registerFlagLocalization(`flags.${MODULE_ID}.advantage.save.school.${school}`, "advantage.save.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.disadvantage.save.school.${school}`, "disadvantage.save.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noAdvantage.save.school.${school}`, "noAdvantage.save.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noDisadvantage.save.school.${school}`, "noDisadvantage.save.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.fail.save.school.${school}`, "fail.save.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.success.save.school.${school}`, "success.save.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.advantage.save.school.${school}`, "grants.advantage.save.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.disadvantage.save.school.${school}`, "grants.disadvantage.save.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noAdvantage.save.school.${school}`, "grants.noAdvantage.save.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noDisadvantage.save.school.${school}`, "grants.noDisadvantage.save.school", label);

    // Attack advantage/disadvantage per spell school
    booleanFormula(`flags.${MODULE_ID}.advantage.attack.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.attack.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.disadvantage.attack.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.attack.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.noAdvantage.attack.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noAdvantage.attack.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.noDisadvantage.attack.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDisadvantage.attack.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.grants.advantage.attack.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.advantage.attack.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.grants.disadvantage.attack.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.disadvantage.attack.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noAdvantage.attack.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noAdvantage.attack.school.${school}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noDisadvantage.attack.school.${school}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noDisadvantage.attack.school.${school}`);
    registerFlagLocalization(`flags.${MODULE_ID}.advantage.attack.school.${school}`, "advantage.attack.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.disadvantage.attack.school.${school}`, "disadvantage.attack.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noAdvantage.attack.school.${school}`, "noAdvantage.attack.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noDisadvantage.attack.school.${school}`, "noDisadvantage.attack.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.advantage.attack.school.${school}`, "grants.advantage.attack.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.disadvantage.attack.school.${school}`, "grants.disadvantage.attack.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noAdvantage.attack.school.${school}`, "grants.noAdvantage.attack.school", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noDisadvantage.attack.school.${school}`, "grants.noDisadvantage.attack.school", label);
  })

  // advantage/disadvantage.skill.all generated by skills loop with "all" key; fail/success/min/max are dnd5e roll fields
  Object.keys(GameSystemConfig.skills).concat(["all"]).forEach(skill => {
    booleanFormula(`flags.${MODULE_ID}.advantage.skill.${skill}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.skill.${skill}`);
    booleanFormula(`flags.${MODULE_ID}.disadvantage.skill.${skill}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.skill.${skill}`);
    booleanFormula(`flags.${MODULE_ID}.noAdvantage.skill.${skill}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noAdvantage.skill.${skill}`);
    booleanFormula(`flags.${MODULE_ID}.noDisadvantage.skill.${skill}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDisadvantage.skill.${skill}`);
    // bs(`flags.${MODULE_ID}.max.skill.${skill}`); replaced by core
    // bs(`flags.${MODULE_ID}.min.skill.${skill}`); replaced by core
    untyped(`flags.${MODULE_ID}.optional.NAME.skill.${skill}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.skill.${skill}`);
    // Per-skill grants flags
    booleanFormula(`flags.${MODULE_ID}.grants.advantage.skill.${skill}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.advantage.skill.${skill}`);
    booleanFormula(`flags.${MODULE_ID}.grants.disadvantage.skill.${skill}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.disadvantage.skill.${skill}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noAdvantage.skill.${skill}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noAdvantage.skill.${skill}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noDisadvantage.skill.${skill}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noDisadvantage.skill.${skill}`);
    const label = () => GameSystemConfig.skills[skill]?.label ?? (skill === "all" ? "All" : skill);
    registerFlagLocalization(`flags.${MODULE_ID}.advantage.skill.${skill}`, "advantage.skill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.disadvantage.skill.${skill}`, "disadvantage.skill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noAdvantage.skill.${skill}`, "noAdvantage.skill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noDisadvantage.skill.${skill}`, "noDisadvantage.skill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.optional.NAME.skill.${skill}`, "optional.NAME.skill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.advantage.skill.${skill}`, "grants.advantage.skill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.disadvantage.skill.${skill}`, "grants.disadvantage.skill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noAdvantage.skill.${skill}`, "grants.noAdvantage.skill", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noDisadvantage.skill.${skill}`, "grants.noDisadvantage.skill", label);
  })
  booleanFormula(`flags.${MODULE_ID}.advantage.deathSave`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.deathSave`);
  booleanFormula(`flags.${MODULE_ID}.disadvantage.deathSave`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.deathSave`);
  booleanFormula(`flags.${MODULE_ID}.noAdvantage.deathSave`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.noAdvantage.deathSave`);
  booleanFormula(`flags.${MODULE_ID}.noDisadvantage.deathSave`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDisadvantage.deathSave`);
  untyped(`flags.${MODULE_ID}.deathSaveBonus`);
  booleanFormula(`flags.${MODULE_ID}.noDeathSaveFailureFromDamage`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDeathSaveFailureFromDamage`);
  booleanFormula(`flags.${MODULE_ID}.noDeathSaves`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDeathSaves`);
  // All tool .all entries generated by tools loop with "all" key
  Object.keys(GameSystemConfig.tools).concat(["all"]).forEach(tool => {
    booleanFormula(`flags.${MODULE_ID}.advantage.tool.${tool}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.advantage.tool.${tool}`);
    booleanFormula(`flags.${MODULE_ID}.disadvantage.tool.${tool}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.disadvantage.tool.${tool}`);
    booleanFormula(`flags.${MODULE_ID}.noAdvantage.tool.${tool}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noAdvantage.tool.${tool}`);
    booleanFormula(`flags.${MODULE_ID}.noDisadvantage.tool.${tool}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.noDisadvantage.tool.${tool}`);
    // Per-tool grants flags
    booleanFormula(`flags.${MODULE_ID}.grants.advantage.tool.${tool}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.advantage.tool.${tool}`);
    booleanFormula(`flags.${MODULE_ID}.grants.disadvantage.tool.${tool}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.disadvantage.tool.${tool}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noAdvantage.tool.${tool}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noAdvantage.tool.${tool}`);
    booleanFormula(`flags.${MODULE_ID}.grants.noDisadvantage.tool.${tool}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.grants.noDisadvantage.tool.${tool}`);
    const label = () => tool === "all" ? "All" : ((globalThis.dnd5e?.documents.Trait.keyLabel(`tool:${tool}`) as string) ?? tool);
    registerFlagLocalization(`flags.${MODULE_ID}.advantage.tool.${tool}`, "advantage.tool", label);
    registerFlagLocalization(`flags.${MODULE_ID}.disadvantage.tool.${tool}`, "disadvantage.tool", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noAdvantage.tool.${tool}`, "noAdvantage.tool", label);
    registerFlagLocalization(`flags.${MODULE_ID}.noDisadvantage.tool.${tool}`, "noDisadvantage.tool", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.advantage.tool.${tool}`, "grants.advantage.tool", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.disadvantage.tool.${tool}`, "grants.disadvantage.tool", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noAdvantage.tool.${tool}`, "grants.noAdvantage.tool", label);
    registerFlagLocalization(`flags.${MODULE_ID}.grants.noDisadvantage.tool.${tool}`, "grants.noDisadvantage.tool", label);
  });
  // fix for translations
  ["vocal", "somatic", "material"].forEach(comp => {
    booleanFormula(`flags.${MODULE_ID}.fail.spell.${comp.toLowerCase()}`);
    daeFieldBrowserFields.push(`flags.${MODULE_ID}.fail.spell.${comp.toLowerCase()}`);
  });
  // Deprecated: DAE maps it to system.traits.dm.midi.all; not offered
  untyped(`flags.${MODULE_ID}.DR.all`);

  untyped(`flags.${MODULE_ID}.DR.non-magical`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.DR.non-magical`);
  untyped(`flags.${MODULE_ID}.DR.non-magical-physical`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.DR.non-magical-physical`);
  untyped(`flags.${MODULE_ID}.DR.non-silver`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.DR.non-silver`);
  untyped(`flags.${MODULE_ID}.DR.non-adamant`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.DR.non-adamant`);
  untyped(`flags.${MODULE_ID}.DR.non-physical`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.DR.non-physical`);
  untyped(`flags.${MODULE_ID}.DR.final`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.DR.final`);
  untyped(`flags.${MODULE_ID}.damage.reroll-kh`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.damage.reroll-kh`);
  untyped(`flags.${MODULE_ID}.damage.reroll-kl`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.damage.reroll-kl`);

  // Deprecated: DAE maps them to dnd5e's system.traits.dm.amount.{type}; not offered
  Object.keys(GameSystemConfig.damageTypes).forEach(key => {
    untyped(`flags.${MODULE_ID}.DR.${key}`);
  });

  // Deprecated: DAE maps them to dnd5e's system.traits.dm.amount.healing / .temphp; not offered
  untyped(`flags.${MODULE_ID}.DR.healing`);
  untyped(`flags.${MODULE_ID}.DR.temphp`);

  // optional.NAME.attack/damage/check/save/skill.all generated by attack types/abilities/skills loops
  untyped(`flags.${MODULE_ID}.optional.NAME.displayBonusRolls`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.displayBonusRolls`);
  untyped(`flags.${MODULE_ID}.optional.NAME.label`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.label`);
  untyped(`flags.${MODULE_ID}.optional.NAME.skill.fail.all`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.skill.fail.all`);
  untyped(`flags.${MODULE_ID}.optional.NAME.count`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.count`);
  untyped(`flags.${MODULE_ID}.optional.NAME.countAlt`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.countAlt`);
  untyped(`flags.${MODULE_ID}.optional.NAME.acOnAttack`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.acOnAttack`);
  untyped(`flags.${MODULE_ID}.optional.NAME.acOnHit`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.acOnHit`);
  untyped(`flags.${MODULE_ID}.optional.NAME.criticalDamage`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.criticalDamage`);
  untyped(`flags.${MODULE_ID}.optional.NAME.activation`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.activation`);
  untyped(`flags.${MODULE_ID}.optional.NAME.force`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.optional.NAME.force`);

  booleanFormula(`flags.${MODULE_ID}.uncanny-dodge`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.uncanny-dodge`);
  untyped(`flags.${MODULE_ID}.OverTime`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.OverTime`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.ActivityOverTime`);
  daeFieldBrowserFields.push(ENTRIES_KEY);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.stanch`);
  booleanFormula(`flags.${MODULE_ID}.inMotion`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.inMotion`);
  booleanFormula(`flags.${MODULE_ID}.fail.disadvantage.heavy`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.fail.disadvantage.heavy`);
  booleanFormula(`flags.${MODULE_ID}.canFlank`);
  daeFieldBrowserFields.push(`flags.${MODULE_ID}.canFlank`);

  // Token-targeted vision height overrides (0-100% of token height)
  untyped(`token.flags.${MODULE_ID}.visionSourceHeight`);
  daeFieldBrowserFields.push(`token.flags.${MODULE_ID}.visionSourceHeight`);
  untyped(`token.flags.${MODULE_ID}.visionTargetHeight`);
  daeFieldBrowserFields.push(`token.flags.${MODULE_ID}.visionTargetHeight`);
}

function setupMidiFlagEditors(DAEapi: any) {
  // Register pluggable OverTime editor with DAE's field editor API
  if (DAEapi.registerFieldEditor) {
    DAEapi.registerFieldEditor({
      keyMatch: `flags.${MODULE_ID}.OverTime`,
      // An OverTime change is authored as rules: its button offers the effect's OverTime changes as rules (the change is
      // removed by that; the text stays editable by hand in its row)
      editor: async (_currentValue: string, context: any) => {
        if (context.effect instanceof ActiveEffect) await convertOvertimeAsked(context.effect);
        return null;
      },
      icon: "fas fa-clock",
      tooltip: i18n("midi-qol.OverTimeEditor.Tooltip"),
    });

    // A change giving rules: its rules in the rules form
    DAEapi.registerFieldEditor({
      keyMatch: ENTRIES_KEY,
      editor: async (currentValue: string, context: any) => context.effect instanceof ActiveEffect ? editGivenRules(currentValue, context.effect) : null,
      icon: "fas fa-scroll",
      tooltip: i18n("midi-qol.Entries.Given.Tooltip"),
    });

    // Register condition expression editor for midi-qol condition flags
    // Only available when macro-autocomplete is active (provides CodeMirror autocompletion)
    const macroAutoComplete = (game as Game).modules?.get("macro-autocomplete");
    if (macroAutoComplete?.active) {
      const conditionFlagPrefixes = [
        `flags.${MODULE_ID}.advantage.`,
        `flags.${MODULE_ID}.disadvantage.`,
        `flags.${MODULE_ID}.noAdvantage.`,
        `flags.${MODULE_ID}.noDisadvantage.`,
        `flags.${MODULE_ID}.grants.advantage.`,
        `flags.${MODULE_ID}.grants.disadvantage.`,
        `flags.${MODULE_ID}.grants.noAdvantage.`,
        `flags.${MODULE_ID}.grants.noDisadvantage.`,
        `flags.${MODULE_ID}.fail.`,
        `flags.${MODULE_ID}.success.`,
        `flags.${MODULE_ID}.max.`,
        `flags.${MODULE_ID}.min.`,
        `flags.${MODULE_ID}.optional.`,
      ];
      for (const prefix of conditionFlagPrefixes) {
        DAEapi.registerFieldEditor({
          keyMatch: prefix,
          editor: async (currentValue: string, context: any) => {
            return new Promise<string | null>((resolve) => {
              new ConditionEditor({
                value: currentValue,
                key: context.key,
                effect: context.effect,
                parent: context.parent,
                onSubmit: (newValue: string) => resolve(newValue),
                onCancel: () => resolve(null),
              }).render({ force: true });
            });
          },
          icon: "fas fa-code",
          tooltip: i18n("midi-qol.ConditionEditor.Tooltip"),
        });
      }
    }
  }
}

// Revisit to find out how to set execute as GM
const MQMacros = [
  {
    name: "MidiQOL.showTroubleShooter",
    checkVersion: true,
    version: "14.20.0",
    permission: { default: 1 },
    commandText: `
    new MidiQOL.apps.TroubleShooter().render(true)`
  },
  {
    name: "MidiQOL.exportTroubleShooterData",
    checkVersion: true,
    version: "14.20.0",
    permission: { default: 1 },
    commandText: `MidiQOL.apps.TroubleShooter.exportTroubleShooterData()`
  },
  {
    name: "MidiQOL.GMShowPlayerDamageCards",
    checkVersion: true,
    version: "11.4.10",
    commandText: `
    const matches = document.querySelectorAll(".midi-qol-player-damage-card");
    matches.forEach(element => {
      let target = element.parentElement.parentElement.parentElement;
      target.style.display = "inherit";
    })`
  }
]

export async function createMidiMacros() {
  if (game.user?.isGM) {
    for (let macroSpec of MQMacros) {
      try {
        let existingMacros = game.macros?.filter(m => m.name === macroSpec.name) ?? [];
        if (existingMacros.length > 0) {
          for (let macro of existingMacros) {
            if (macroSpec.checkVersion
              && !foundry.utils.isNewerVersion(macroSpec.version, (macro.flags["midi-version"] ?? "0.0.0")))
              continue; // already up to date
            //@ts-expect-error
            await macro.update({ command: macroSpec.commandText, "flags.midi-version": macroSpec.version }, {} as never);
          }
        } else {
          const macroData = {
            _id: null,
            name: macroSpec.name,
            type: "script",
            author: game.user?.id,
            img: 'icons/svg/dice-target.svg',
            scope: 'global',
            command: macroSpec.commandText,
            folder: null,
            sort: 0,
            permission: {
              default: 1,
            },
            flags: { "midi-version": macroSpec.version ?? "midiVersion" }
          };
          // @ts-expect-error createDocuments bug
          await Macro.createDocuments([macroData]);
          log(`Macro ${macroData.name} created`);
        }
      } catch (err) {
        const message = `createMidiMacros | failed to create macro ${macroSpec.name}`
        TroubleShooter.recordError(err, message);
        error(err, message);
      }
    }
  }
}

/** midi's statuses that also carry another status: the self-ending Invisible carries invisible. */
export const MIDI_IMPLYING_STATUSES: Record<string, string> = { invisibleBrief: "invisible" };

/** midi's statuses, added to `statusEffects` where missing. */
export function addMidiStatusEffects(statusEffects: typeof CONFIG.statusEffects = CONFIG.statusEffects) {
  // @ts-expect-error no dnd5e-types
  systemConcentrationId = CONFIG.specialStatusEffects.CONCENTRATING;
  if (!statusEffects.find(e => e.id === systemConcentrationId)) {
    // @ts-expect-error not expecting special
    statusEffects.push({ id: systemConcentrationId, name: i18n("EFFECT.DND5E.StatusConcentrating"), img: "systems/dnd5e/icons/svg/statuses/concentrating.svg", special: "CONCENTRATING" });
  }
  if (configSettings.enforceBonusActions !== "none" && !statusEffects.find(e => e._id === getStaticID("bonusaction"))) {
    statusEffects.push({
      id: "bonusaction",
      _id: getStaticID("bonusaction"),
      name: i18n("midi-qol.bonusActionUsed"),
      system: {
        changes: [
          { key: "flags.midi-qol.actions.bonus", type: "custom", value: "true" },
          { key: "flags.midi-qol.actions.bonusActionsUsed", type: "add", value: "1", priority: 20 }
        ]
      },
      img: "modules/midi-qol/icons/bonus-action.svg",
      duration: { expiry: "targetStart" },
      flags: { dae: { specialDuration: ["combatEnd", "shortRest"] } }
    });
  }
  if (configSettings.enforceReactions !== "none" && !statusEffects.find(e => e._id === getStaticID("reaction"))) {
    statusEffects.push({
      id: "reaction",
      _id: getStaticID("reaction"),
      name: i18n("midi-qol.reactionUsed"),
      system: {
        changes: [
          { key: "flags.midi-qol.actions.reaction", type: "custom", value: "true" },
          { key: "flags.midi-qol.actions.reactionsUsed", type: "add", value: "1", priority: 20 }
        ]
      },
      img: "modules/midi-qol/icons/reaction.svg",
      duration: { expiry: "targetStart" },
      flags: { dae: { specialDuration: ["combatEnd", "shortRest"] } }
    });
  }
  // Invisible that ends itself, as the Invisibility spell does; dnd5e's Invisible (set from the HUD) lasts until removed.
  // DAE's dependent conditions add a plain Invisible for the status it implies: that one carries the token icon.
  if (!statusEffects.find(e => e._id === getStaticID("invisibleBrief"))) {
    statusEffects.push({
      id: "invisibleBrief",
      _id: getStaticID("invisibleBrief"),
      name: i18n("midi-qol.InvisibleBrief"),
      statuses: ["invisible"],
      img: "systems/dnd5e/icons/svg/statuses/invisible.svg",
      // showIcon 0: CONST.ACTIVE_EFFECT_SHOW_ICON.NEVER (Foundry 14, not in fvtt-types 13)
      ...(safeGetGameSetting("dae", "DependentConditions") ? { showIcon: 0 } : {}),
      flags: { dae: { specialDuration: ["1Attack", "1Spell", "DamageDealt"] } }
    });
  }
  // Inside another creature (services/genericActions/carried.ts): its token's icon. Passable: other creatures' spaces
  // don't stop it and it doesn't stop them (the Gelatinous Cube's Ooze Cube). None of these block movement (dnd5e's
  // never-block statuses: a creature inside doesn't block the one carrying it)
  for (const [id, img] of [["swallowed", "icons/svg/whale.svg"], ["engulfed", "icons/svg/acid.svg"], ["passable", "icons/svg/door-exit.svg"]] as const) {
    // @ts-expect-error no dnd5e-types
    (CONFIG.DND5E.neverBlockStatuses as Set<string> | undefined)?.add(id);
    if (statusEffects.find(e => e._id === getStaticID(id))) continue;
    statusEffects.push({ id, _id: getStaticID(id), name: i18n(`midi-qol.Status.${id}`), img });
  }
  // Dashing (one more speed this turn; the movement budget reads it) and Disengaged (no opportunity attacks), until the turn's end
  for (const [id, img] of [["dashing", "icons/svg/wingfoot.svg"], ["disengaged", "icons/svg/door-exit.svg"]] as const) {
    if (statusEffects.find(e => e._id === getStaticID(id))) continue;
    statusEffects.push({
      id, _id: getStaticID(id), name: i18n(`midi-qol.Status.${id}`), img,
      duration: { expiry: "turnEnd" },
      flags: { dae: { specialDuration: ["combatEnd"] } }
    });
  }
  if (!statusEffects.find(e => e._id === getStaticID("flanking"))) {
    statusEffects.push({
      id: "flanking",
      _id: getStaticID("flanking"),
      name: i18n("midi-qol.Flanking"),
      system: { changes: getFlankingStatusChanges() },
      img: "icons/svg/sword.svg",
      duration: { expiry: "combatEnd" }
    });
  }
  if (!statusEffects.find(e => e._id === getStaticID("flanked"))) {
    statusEffects.push({
      id: "flanked",
      _id: getStaticID("flanked"),
      name: i18n("midi-qol.Flanked"),
      system: { changes: getFlankedStatusChanges() },
      img: "modules/midi-qol/icons/encirclement.svg",
      duration: { expiry: "combatEnd" }
    });
  }
}

export function setupMidiStatusEffects() {
  addMidiStatusEffects();
  // Initialise these effects so that we don't need to make a raft of code async only to fetch these
  if (configSettings.enforceBonusActions !== "none") {
    ActiveEffect.implementation.fromStatusEffect("bonusaction").then(effect => {
      midiBonusActionEffect = effect
      globalThis.MidiQOL.midiBonusActionEffect = effect;
    });
  }
  if (configSettings.enforceReactions !== "none") {
    ActiveEffect.implementation.fromStatusEffect("reaction").then(effect => {
      midiReactionEffect = effect;
      globalThis.MidiQOL.midiReactionEffect = effect;
    });
  }
  ActiveEffect.implementation.fromStatusEffect("flanking").then(effect => {
    midiFlankingEffect = effect;
    globalThis.MidiQOL.midiFlankingEffect = effect;
  });
  ActiveEffect.implementation.fromStatusEffect("flanked").then(effect => {
    midiFlankedEffect = effect;
    globalThis.MidiQOL.midiFlankedEffect = effect;
  });
}

function getFlankingStatusChanges(): object[] {
  // A marker: the flanking rule's contributors give the advantage or bonus (src/rules/flanking)
  return [];
}

function getFlankedStatusChanges(): object[] {
  // A marker: the flanking rule's contributors give the advantage or bonus (src/rules/flanking)
  return [];
}

let lastFlankingSettings: string | undefined;

export function updateFlankingStatusEffects() {
  const flanking = CONFIG.statusEffects.find(e => e.id === "flanking") as any;
  const flanked = CONFIG.statusEffects.find(e => e.id === "flanked") as any;
  if (flanking) flanking.system = { changes: getFlankingStatusChanges() };
  if (flanked) flanked.system = { changes: getFlankedStatusChanges() };

  // Statuses already on tokens keep the changes they were created with (an advantage-mode Flanked status would go on
  // granting advantage under a fixed bonus): when the flanking settings change, the GM takes them off; advantage mode
  // puts them back, from the new definition, on the next melee attack.
  const settingsKey = `${configSettings.optionalRules?.checkFlanking}|${configSettings.optionalRules?.flankingBonus}`;
  if (lastFlankingSettings !== undefined && settingsKey !== lastFlankingSettings && game.ready && game.user === game.users?.activeGM)
    void removeFlankingStatuses();
  lastFlankingSettings = settingsKey;

  // Rebuild cached effect instances (only if statuses have been registered)
  if (flanking) {
    ActiveEffect.implementation.fromStatusEffect("flanking").then(effect => {
      midiFlankingEffect = effect;
      globalThis.MidiQOL.midiFlankingEffect = effect;
    });
  }
  if (flanked) {
    ActiveEffect.implementation.fromStatusEffect("flanked").then(effect => {
      midiFlankedEffect = effect;
      globalThis.MidiQOL.midiFlankedEffect = effect;
    });
  }
}

let removingFlankingStatuses: Promise<void> = Promise.resolve();

// One removal at a time: settings changed again while statuses are coming off would delete them twice
function removeFlankingStatuses(): Promise<void> {
  removingFlankingStatuses = removingFlankingStatuses.then(removeFlankingStatusesNow, removeFlankingStatusesNow);
  return removingFlankingStatuses;
}

async function removeFlankingStatusesNow() {
  // A linked actor has a token on several scenes: take each actor's statuses off once
  const actors = new Map<string | null, Actor.Implementation>();
  for (const scene of game.scenes ?? []) {
    for (const tokenDocument of scene.tokens) {
      const actor = tokenDocument.actor;
      if (actor && (actor.statuses.has("flanking") || actor.statuses.has("flanked"))) actors.set(actor.uuid, actor);
    }
  }
  for (const actor of actors.values()) {
    for (const statusId of ["flanking", "flanked"]) {
      if (actor.statuses.has(statusId)) await toggleStatus(actor, statusId, { active: false });
    }
  }
}
