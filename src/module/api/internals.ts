/*
 * midi's own functions a module released together with midi may be built on, as MidiQOL.internals. Not a public
 * contract: they change with midi, with no deprecation (`version` says when). Kept by hand: a name is added here when
 * such a module needs it, and that module's own list of what it takes (its midi.ts) is checked against this type. Each is read when asked for (this file is loaded while midi's
 * own modules are still loading, and midi's settings object is replaced when settings are read).
 */
import { i18n, specialDurationChoices } from "../../midi-qol.js";
import { defineService, entries, register, reportServiceProblem } from "./services.js";
import { ConditionBuilder, mountConditionRows } from "../apps/ConditionBuilder.js";
import { mountEntries } from "../apps/entriesForm.js";
import { drawRulesSummary, setRulesOpener } from "../apps/rulesSummary.js";
import { automationNotes } from "../lib/entries/automations.js";
import { conditionText } from "../lib/entries/conditionVocabulary.js";
import { configOptions, configSchema } from "../lib/entries/config.js";
import { editorSections, sectionValues } from "../lib/entries/editorSections.js";
import { ask, contributedEventText, optionList, recognisedTrigger, refreshCreatureKinds } from "../lib/entries/editorServices.js";
import { actionLabel, actionModel, actionProblems, eventRecord, isReactionRule, registeredActionKeys, registeredEvents } from "../lib/entries/engine.js";
import { actionFields, entryFields } from "../lib/entries/entryModel.js";
import { setSentenceDrawer } from "../apps/entriesOutline.js";
import { convertOvertime, overtimeConversion } from "../lib/entries/overtime.js";
import { convertOnUse, onUseConversion } from "../lib/entries/onUseConvert.js";
import { onUseTable } from "../lib/onUseTable.js";
import { convertRegionRules, regionRuleCount } from "../lib/entries/areaEvents.js";
import { regionRulesAsEntries } from "../lib/entries/regionRuleEntries.js";
import { canEditEntries, entriesOfDocument, entryHomeOf, entryRoot, isActivity } from "../lib/entries/homes.js";
import { engineWho, storedWhoName } from "../lib/entries/names.js";
import { mergeOverlay } from "../lib/entries/overlayMerge.js";
import { adoptOverlay, overlayBase, overlayModeOf, overlayNoteFor, overlayReach, overlayRemovedParts, overlaySummary, overlaysOn, setOverlayChange, setOverlayOpener, workingItem, writeOverlayFrom } from "../lib/entries/overlays.js";
import { activityOvertimeEntries, overtimeEntries } from "../lib/entries/overtime.js";
import { recipe, recipeHint, recipeLabel, recipesFor } from "../lib/entries/recipes.js";
import { describeRuleFor, matchesRole, ruleFor, unusedRuleFor } from "../lib/entries/rules.js";
import { rulesInWords } from "../lib/entries/rulesSummary.js";
import { openRulesAt } from "../apps/entriesPart.js";
import { formatRuleText, parseRuleText } from "../lib/entries/ruleText.js";
import { conditionInWords, entrySentence, triggerGroups } from "../lib/entries/sentences.js";
import { triggerTypeOf, triggersFor } from "../lib/entries/triggerTypes.js";
import { addWorldTerm, askTermWords, termName } from "../lib/entries/vocabulary.js";
import { CONFIG_PARTS, registerConfigPart, isOwnSheet } from "../services/genericActions/configSection.js";
import { configSettings, onUseMacroOptions } from "../settings.js";
import { knowledgeStore } from "../lib/creatureKnowledge.js";
import { applyingActivity, effectSourceActor, effectSourceItem } from "../lib/effectSource.js";

// What the Midi QOL HUD module (midi-qol-hud: midi's hub) is built on
import * as hands from "../services/hands.js";
import { activeHud, hudApi, hudChanged, registerHud } from "../services/turnModel/hud.js";
import { turnModelApi } from "../services/turnModel/model.js";
import { OFFER_DIALOG, setOfferCloser, setOfferPresenter } from "../services/multiattack/legendary.js";
import { isMultiattackItem } from "../services/multiattack/plans.js";
import { heldRequests, incomingRequests, registerRequestPresenter } from "../lib/requests.js";
import { getDistance } from "../services/distance/service.js";
import { possibleReactors } from "../services/economy/opportunity.js";
import { budget } from "../services/economy/ledger.js";
import { coverFor } from "../services/cover/service.js";
import { isFlanking } from "../services/flanking/service.js";
import { combatOfToken, tokenFor } from "../lib/tokenResolver.js";
import { usableNow } from "../lib/usableNow.js";
import { checkActivityRange, checkIncapacitated, configLabel, displayTokenName, getTokenPlayerName, spellSlots } from "../utils.js";
import { creatureKnowledge } from "../lib/creatureKnowledge.js";
import { preview } from "../lib/preview.js";
import { useOrPrime } from "../services/clickToAttack/service.js";
import { reveals } from "../services/revealPolicy/service.js";
import { unTimedExecuteAsGM } from "../GMAction.js";
import { listToggles, setToggle } from "../lib/entries/offers.js";
import { bonusActionHint, isCastingOption } from "../lib/entries/castingOffers.js";
import { setStandingChoice, STANDING_CHOICES, storedStandings } from "../services/rollBonuses/standing.js";
import { autoChoices, forgetChoice } from "../lib/rememberedChoices.js";
import { runGenericAction } from "../services/genericActions/registry.js";
import { genericActionTarget } from "../services/genericActions/objectSurface.js";
import { deferredUses, dropDeferred, releaseDeferred } from "../lib/deferred.js";
import { heldUses } from "../lib/holds.js";
import { HoldPanel } from "../apps/HoldPanel.js";
import { MidiActivityChoiceDialog } from "../apps/MidiActivityChoiceDialog.js";
import { computeSkillAdvantage } from "../patching.js";
import { skillBonusSources } from "../lib/rollParts.js";
import { recordEvents } from "../services/combatRecord/service.js";
import { activityTargetFilter } from "../lib/targetFilter.js";
import { fieldFor } from "../apps/TurnHudConfig.js";

/** Raised when a name here is removed or changes what it means: a module built on another number says so and doesn't load */
export const INTERNALS_VERSION = 1;

export const internals = {
  version: INTERNALS_VERSION,
  get isOwnSheet() { return isOwnSheet; },
  /** The creature kinds list swept now (it is otherwise swept in the background, at most once a minute) */
  refreshCreatureKinds,
  /** A named option list as the rules form offers it ("creatureKinds", "damageTypes"...) */
  optionList,
  get CONFIG_PARTS() { return CONFIG_PARTS; },
  /** What the party knows about creatures: the stored records, and records merged in (the active GM) */
  get knowledgeStore() { return knowledgeStore; },
  get ConditionBuilder() { return ConditionBuilder; },
  get actionLabel() { return actionLabel; },
  get actionModel() { return actionModel; },
  get actionFields() { return actionFields; },
  get entryFields() { return entryFields; },
  get registeredActionKeys() { return registeredActionKeys; },
  get setSentenceDrawer() { return setSentenceDrawer; },
  get actionProblems() { return actionProblems; },
  get activityOvertimeEntries() { return activityOvertimeEntries; },
  get addWorldTerm() { return addWorldTerm; },
  get adoptOverlay() { return adoptOverlay; },
  get applyingActivity() { return applyingActivity; },
  get ask() { return ask; },
  get askTermWords() { return askTermWords; },
  get automationNotes() { return automationNotes; },
  /** Rule text: rules written with unquoted keys, and read from that or strict JSON (lib/entries/ruleText.ts) */
  get formatRuleText() { return formatRuleText; },
  get parseRuleText() { return parseRuleText; },
  get canEditEntries() { return canEditEntries; },
  get convertOvertime() { return convertOvertime; },
  get convertOnUse() { return convertOnUse; },
  get onUseConversion() { return onUseConversion; },
  /**
   * A document's on-use macro lines as read (lib/onUseTable.ts)
   * @param holder the actor or item whose lines are read
   */
  get onUseTable() { return onUseTable; },
  get convertRegionRules() { return convertRegionRules; },
  get overtimeConversion() { return overtimeConversion; },
  get conditionInWords() { return conditionInWords; },
  get conditionText() { return conditionText; },
  get configOptions() { return configOptions; },
  get configSchema() { return configSchema; },
  get configSettings() { return configSettings; },
  get contributedEventText() { return contributedEventText; },
  get defineService() { return defineService; },
  get describeRuleFor() { return describeRuleFor; },
  get drawRulesSummary() { return drawRulesSummary; },
  get editorSections() { return editorSections; },
  get engineWho() { return engineWho; },
  get entries() { return entries; },
  get entriesOfDocument() { return entriesOfDocument; },
  get entryHomeOf() { return entryHomeOf; },
  get entryRoot() { return entryRoot; },
  get entrySentence() { return entrySentence; },
  get eventRecord() { return eventRecord; },
  get i18n() { return i18n; },
  get isActivity() { return isActivity; },
  get isReactionRule() { return isReactionRule; },
  get effectSourceItem() { return effectSourceItem; },
  get effectSourceActor() { return effectSourceActor; },
  get matchesRole() { return matchesRole; },
  get mergeOverlay() { return mergeOverlay; },
  get mountConditionRows() { return mountConditionRows; },
  get mountEntries() { return mountEntries; },
  get onUseMacroOptions() { return onUseMacroOptions; },
  get overlayBase() { return overlayBase; },
  get overlayModeOf() { return overlayModeOf; },
  get overlayNoteFor() { return overlayNoteFor; },
  get overlayReach() { return overlayReach; },
  get overlayRemovedParts() { return overlayRemovedParts; },
  get overlaySummary() { return overlaySummary; },
  get overlaysOn() { return overlaysOn; },
  get overtimeEntries() { return overtimeEntries; },
  get regionRuleCount() { return regionRuleCount; },
  get regionRulesAsEntries() { return regionRulesAsEntries; },
  get recipe() { return recipe; },
  get recipeHint() { return recipeHint; },
  get recipeLabel() { return recipeLabel; },
  get recipesFor() { return recipesFor; },
  get recognisedTrigger() { return recognisedTrigger; },
  get register() { return register; },
  get registerConfigPart() { return registerConfigPart; },
  get registeredEvents() { return registeredEvents; },
  get reportServiceProblem() { return reportServiceProblem; },
  get ruleFor() { return ruleFor; },
  get openRulesAt() { return openRulesAt; },
  get rulesInWords() { return rulesInWords; },
  get sectionValues() { return sectionValues; },
  get setOverlayChange() { return setOverlayChange; },
  get setOverlayOpener() { return setOverlayOpener; },
  get setRulesOpener() { return setRulesOpener; },
  get specialDurationChoices() { return specialDurationChoices; },
  get storedWhoName() { return storedWhoName; },
  get termName() { return termName; },
  get triggerGroups() { return triggerGroups; },
  get triggerTypeOf() { return triggerTypeOf; },
  get triggersFor() { return triggersFor; },
  get unusedRuleFor() { return unusedRuleFor; },
  get workingItem() { return workingItem; },
  get writeOverlayFrom() { return writeOverlayFrom; },
  // The hub's (Midi QOL HUD): the weapon sets (services/hands.ts), then the rest by name
  get hands() { return hands; },
  get activeHud() { return activeHud; },
  get hudApi() { return hudApi; },
  get hudChanged() { return hudChanged; },
  get registerHud() { return registerHud; },
  get turnModelApi() { return turnModelApi; },
  get OFFER_DIALOG() { return OFFER_DIALOG; },
  get setOfferCloser() { return setOfferCloser; },
  get setOfferPresenter() { return setOfferPresenter; },
  get isMultiattackItem() { return isMultiattackItem; },
  get heldRequests() { return heldRequests; },
  get incomingRequests() { return incomingRequests; },
  get registerRequestPresenter() { return registerRequestPresenter; },
  get getDistance() { return getDistance; },
  get possibleReactors() { return possibleReactors; },
  get budget() { return budget; },
  get coverFor() { return coverFor; },
  get isFlanking() { return isFlanking; },
  get combatOfToken() { return combatOfToken; },
  get tokenFor() { return tokenFor; },
  get usableNow() { return usableNow; },
  get checkActivityRange() { return checkActivityRange; },
  get checkIncapacitated() { return checkIncapacitated; },
  get configLabel() { return configLabel; },
  get displayTokenName() { return displayTokenName; },
  get getTokenPlayerName() { return getTokenPlayerName; },
  get spellSlots() { return spellSlots; },
  get creatureKnowledge() { return creatureKnowledge; },
  get preview() { return preview; },
  get useOrPrime() { return useOrPrime; },
  get reveals() { return reveals; },
  get unTimedExecuteAsGM() { return unTimedExecuteAsGM; },
  get listToggles() { return listToggles; },
  get setToggle() { return setToggle; },
  get bonusActionHint() { return bonusActionHint; },
  get isCastingOption() { return isCastingOption; },
  get setStandingChoice() { return setStandingChoice; },
  get STANDING_CHOICES() { return STANDING_CHOICES; },
  get storedStandings() { return storedStandings; },
  get autoChoices() { return autoChoices; },
  get forgetChoice() { return forgetChoice; },
  get runGenericAction() { return runGenericAction; },
  get genericActionTarget() { return genericActionTarget; },
  get deferredUses() { return deferredUses; },
  get dropDeferred() { return dropDeferred; },
  get releaseDeferred() { return releaseDeferred; },
  get heldUses() { return heldUses; },
  get HoldPanel() { return HoldPanel; },
  get MidiActivityChoiceDialog() { return MidiActivityChoiceDialog; },
  get computeSkillAdvantage() { return computeSkillAdvantage; },
  get skillBonusSources() { return skillBonusSources; },
  get recordEvents() { return recordEvents; },
  get activityTargetFilter() { return activityTargetFilter; },
  /** A form field for a registered setting, as core's SettingsConfig builds one */
  get fieldFor() { return fieldFor; }
};
export type MidiInternals = typeof internals;

export type { ConfigField } from "../lib/entries/config.js";
export type { EditorSection, EditorSectionView } from "../lib/entries/editorSections.js";
export type { FieldOption } from "../lib/entries/editorServices.js";
export type { EntryDocument } from "../lib/entries/homes.js";
export type { OverlayMarks } from "../lib/entries/overlayMerge.js";
export type { OverlayMode, OverlaySummary } from "../lib/entries/overlays.js";
export type { RulesGroup } from "../lib/entries/rulesSummary.js";
export type { EntryCheck } from "../lib/entries/engine.js";
export type { Entry, EntryAction, EntryHome, EntryWho } from "../lib/entries/types.js";
export type { Activity } from "../../globals.js";
export type { ActivityCell, TurnModel } from "../services/turnModel/model.js";
export type { StandingChoice } from "../services/rollBonuses/standing.js";
export type { IncomingRequest, InlineChoice } from "../lib/requests.js";
export type { RecordEvent } from "../services/combatRecord/service.js";
export type { Knowledge } from "../lib/creatureKnowledge.js";
export type { SettingConfig } from "../apps/TurnHudConfig.js";
