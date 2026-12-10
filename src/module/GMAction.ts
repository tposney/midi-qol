import { tokenFor, tokenOf } from "./lib/tokenResolver.js";
import { fixedD20Roll } from "./lib/fixedDice.js";
import { vitalityItemName } from "../rules/vitalityItem.js";
import { bindRollClaim, registerBonusDecisions } from "./lib/bonusDecisions.js";
import { afterDamageApplied, applyCalculatedDamage, applyDamageWithOptions, RULES_RAISED_OPTION } from "./damage/application.js";
import { raiseDamaged } from "./lib/entries/useEvents.js";
import { type MidiQueryHandler, queryUser, registerMidiQuery } from "./lib/midiQueries.js";
import { ALL_DAMAGE_KEY, configSettings } from "./settings.js";
import { _closePlayerRollDialogs, playerWaitHandlers, rollDialogsFor } from "./lib/playerWaits.js";
import { DialogCountdown, dialogCountdownOptions } from "./lib/dialogCountdown.js";
import { withWorkflowOptionsCodec } from "./lib/workflowOptionsCodec.js";
import { i18n, log, warn, getCanvas, error, debugEnabled, debug, GameSystemConfig, MODULE_ID } from "../midi-qol.js";
import { midiFlagOn, BONUS_REQUEST, REACTIONS_GROUP_REQUEST, CONCENTRATION_REQUEST, damageActiveHas, damageChangeHas, DEFENCE_REQUEST, REACTIONS_REQUEST, calculateDamageAmounts, hpChangeFromDetail, gmOverTimeEffect, fromActorUuid, promptReactions, hasUsedAction, hasUsedBonusAction, removeActionUsed, removeBonusActionUsed, removeReactionUsed, ReactionItemReference, isEffectExpired, expireEffects, deleteAppliedEffects, getAppliedEffects, CERemoveEffect, CEAddEffectWith, getActor, completeItemUse, completeActivityUse, localActivityOverTimeEffect, validTargetTokens, hasUsedAnyReaction, getVitalityItem, MidiOptions, tokenSourceCenter, toggleStatus, withDeprecatedDamageFields, speakerFor, vitalityUses } from "./utils.js";
import { askRollInline, registerRequestHandler, type IncomingRequest } from "./lib/requests.js";
import { promptFailedSave } from "./lib/failedSaveResponse.js";
import { promptReactionGroup } from "./lib/reactionGroup.js";
import { messagesFrom } from "./lib/cardState.js";
import { DAMAGE_MESSAGE_TYPE } from "./ChatClasses/DamageCardMessage.js";
import { DamageDescriptionObject, Workflow } from "./Workflow.js";
import { applyFailedDeathSaves, bonusCheck, revertFailedDeathSaves } from "./patching.js";
import { RollModifierTracker } from "./lib/RollModifierTracker.js";
import { TokenDocumentSet } from "./lib/tokenDocumentSet.js";
import { copyDamageOptions } from "./lib/damageRules.js";
import { actorEmbeddedByPath, repointCopiedDependentsSource } from "./lib/MidiDependentsRegistry.js";
import { queueUndoData, startUndoWorkflow, _removeMostRecentWorkflow, _undoMostRecentWorkflow, _undoLastUseOf, undoTillWorkflow, _queueUndoDataDirect, addUndoChatCards } from "./undo.js";
import { TroubleShooter } from "./apps/TroubleShooter.js";
import { GM_DELETABLE, GM_UPDATABLE, gmMayUpdate } from "./lib/gmWriteFence.js";
import { DamageApplicationOptions, DamageDescription, DamageListEntry, DamageModDisplay, RollModuleRequest, MoveTokenOptions, RollDialogConfig, RollMessageConfig, RollProcessConfig, SaveDetails, TeleportTokenDestination } from "../globals.js";

export let socketlibSocket: any = undefined;
let traitList = { di: "", dr: "", dv: "", dm: "", da: "" };

export let setupSocket = () => {
  socketlibSocket = withWorkflowOptionsCodec(globalThis.socketlib.registerModule(MODULE_ID));
  // Each also a Foundry query: midi's own calls use the queries, other modules' MidiQOL.socket() calls socketlib
  const registerSocketAndQuery = (name: string, handler: MidiQueryHandler) => { socketlibSocket.register(name, handler); registerMidiQuery(name, handler); };
  registerSocketAndQuery("_gmSetFlag", _gmSetFlag);
  registerSocketAndQuery("_gmUnsetFlag", _gmUnsetFlag);
  registerSocketAndQuery("addConvenientEffect", addConvenientEffect);
  registerSocketAndQuery("addDependent", _addDependent);
  registerSocketAndQuery("applyEffects", _applyEffects);
  registerSocketAndQuery("bonusCheck", _bonusCheck);
  registerSocketAndQuery("chooseReactions", localDoReactions);
  // The reacting client's answer to a reaction request (utils doReactions): the reaction dialog, its countdown the requester's
  registerRequestHandler(REACTIONS_REQUEST, (data: Parameters<typeof localDoReactions>[0], incoming: IncomingRequest) =>
    localDoReactions({ ...data, options: { ...data.options, incoming } }));
  // Several creatures' reactions in one prompt
  registerRequestHandler(REACTIONS_GROUP_REQUEST, (data: { sections: ReactionRequestData[] }, incoming: IncomingRequest) =>
    promptReactionGroup(data.sections.map(section => resolveReactionData({ ...section, options: { ...section.options } })), incoming));
  // A player's save asked through the request core (Workflow#askPlayerSave): their roll dialog
  registerRequestHandler(SAVE_REQUEST, (data: Parameters<typeof rollAbility>[0], incoming: IncomingRequest) => rollAbility(data, incoming));
  // A player's Active Defence roll asked through the request core (utils requestPCActiveDefence): their D20Roll dialog
  registerRequestHandler(DEFENCE_REQUEST, (data: Parameters<typeof _D20Roll>[0], incoming: IncomingRequest) => _D20Roll(data, incoming));
  // A failed save's optional bonuses asked through the request core (Workflow.applyFailedSaveBonuses): the bonus dialog
  registerRequestHandler(BONUS_REQUEST, (data: Parameters<typeof _bonusCheck>[0], incoming: IncomingRequest) => _bonusCheck(data, incoming));
  // A concentration roll asked through the request core (utils processConcentrationRequestMessage): their roll dialog
  registerRequestHandler(CONCENTRATION_REQUEST, (data: Parameters<typeof rollConcentration>[0], incoming: IncomingRequest) => rollConcentration(data, incoming));
  // An action save's roll asked through the request core (utils handleActionSaveDialog): confirm, then the roll
  registerRequestHandler(ACTION_SAVE_REQUEST, (data: Parameters<typeof rollActionSave>[0], incoming: IncomingRequest) => rollActionSave(data, incoming));
  // An ActivityOverTime use run on its owner's client (a private roll mode: utils doActivityOverTimeEffect)
  registerRequestHandler(ACTIVITY_OVERTIME_REQUEST, (data: Parameters<typeof _localActivityOverTimeEffect>[0]) => _localActivityOverTimeEffect(data));
  // An optional bonus inside a requested roll: decided under the requester's deadline, which a GM can skip
  registerBonusDecisions();
  for (const [name, handler] of Object.entries(playerWaitHandlers)) registerSocketAndQuery(name, handler);
  registerSocketAndQuery("completeItemUse", _completeItemUse);
  registerSocketAndQuery("completeItemUseV2", _completeItemUse);
  registerSocketAndQuery("completeActivityUse", _completeActivityUse);
  // New with user queries: no socketlib name
  registerMidiQuery("completeItemUseAs", _completeItemUseAs);
  registerSocketAndQuery("confirmDamageRollComplete", confirmDamageRollComplete);
  registerSocketAndQuery("confirmDamageRollCompleteHit", confirmDamageRollCompleteHit);
  registerSocketAndQuery("confirmDamageRollCompleteMiss", confirmDamageRollCompleteMiss);
  registerSocketAndQuery("cancelWorkflow", cancelWorkflow);
  registerSocketAndQuery("rollWaitingUse", Workflow.rollWaitingUse);
  registerSocketAndQuery("stopUndoneWorkflow", Workflow.stopUndone);
  registerSocketAndQuery("createActor", createActor);
  registerSocketAndQuery("createChatMessage", _createChatMessage);
  registerSocketAndQuery("createEffects", createEffects);
  registerSocketAndQuery("createReverseDamageCard", createReverseDamageCard);
  registerSocketAndQuery("D20Roll", _D20Roll);
  registerSocketAndQuery("deleteEffects", deleteEffects);
  registerSocketAndQuery("deleteEffectsByUuid", deleteEffectsByUuid);
  registerSocketAndQuery("deleteItemEffects", deleteItemEffects);
  registerSocketAndQuery("deleteToken", deleteToken);
  registerSocketAndQuery("updateDocument", gmUpdateDocument);
  registerSocketAndQuery("deleteDocuments", gmDeleteDocuments);
  registerSocketAndQuery("gmOverTimeEffect", _gmOverTimeEffect);
  registerSocketAndQuery("localActivityOverTimeEffect", _localActivityOverTimeEffect);
  registerSocketAndQuery("monksTokenBarSaves", monksTokenBarSaves);
  registerSocketAndQuery("flashTokenBarSaves", flashTokenBarSaves);
  registerSocketAndQuery("moveToken", _moveToken);
  registerSocketAndQuery("moveTokenAwayFromPoint", _moveTokenAwayFromPoint);
  registerSocketAndQuery("moveTokensTogether", _moveTokensTogether);
  registerSocketAndQuery("applyDamageToActor", _applyDamageToActor);
  registerSocketAndQuery("teleportToken", _teleportToken);
  registerSocketAndQuery("queueUndoData", queueUndoData);
  registerSocketAndQuery("queueUndoDataDirect", _queueUndoDataDirect);
  registerSocketAndQuery("removeEffect", _removeEffect);
  registerSocketAndQuery("removeCEEffect", _removeCEEffect);
  registerSocketAndQuery("removeEffects", removeEffects);
  registerSocketAndQuery("removeEffectUuids", removeEffectUuids);
  registerSocketAndQuery("removeMostRecentWorkflow", _removeMostRecentWorkflow);
  registerSocketAndQuery("undoLastUseOf", _undoLastUseOf as MidiQueryHandler);
  registerSocketAndQuery("removeWorkflow", _removeWorkflow);
  registerSocketAndQuery("rollAbility", rollAbility);
  registerSocketAndQuery("rollAbilityV2", rollAbility);
  registerSocketAndQuery("rollConcentration", rollConcentration);
  registerSocketAndQuery("startUndoWorkflow", startUndoWorkflow);
  registerSocketAndQuery("undoMostRecentWorkflow", _undoMostRecentWorkflow);
  registerSocketAndQuery("undoTillWorkflow", undoTillWorkflow);
  registerSocketAndQuery("updateActor", updateActor);
  registerSocketAndQuery("updateEffects", updateEffects);
  registerSocketAndQuery("updateItems", updateItems);
  registerSocketAndQuery("addUndoChatCards", addUndoChatCards);
  registerSocketAndQuery("removeActionBonusReaction", removeActionBonusReaction);
  registerSocketAndQuery("rollActionSave", rollActionSave);
  registerSocketAndQuery("toggleStatusEffect", _toggleStatusEffect);
  registerSocketAndQuery("midiRegionTriggerActivity", _midiRegionTriggerActivity);
  registerSocketAndQuery("setupRegion", _setupRegion);
  registerSocketAndQuery("advanceCombatRound", _advanceCombatRound);
}
async function _removeWorkflow(workflowId: string) {
  return Workflow.removeWorkflow(workflowId);
}

/**
 * midi's socket for other modules and macros (`MidiQOL.socket()`): socketlib's calls, with executeAsGM sent to midi's choice
 * of GM (preferred GM, then a GM on the caller's scene). Nothing is checked here: a check in the caller's client can be
 * bypassed, so any restriction belongs in the handler on the receiving side.
 */
export class SaferSocket {
  #socket: any;
  constructor(socketlibSocket) {
    this.#socket = socketlibSocket;
  }
  executeAsGM(handler, ...args) {
    return unTimedExecuteAsGM(handler, ...args);
  }
  executeAsUser(handler, userId, ...args) {
    return this.#socket.executeAsUser(handler, userId, ...args);
  }
  executeForAllGMs(handler, ...args) {
    return this.#socket.executeForAllGMs(handler, ...args);
  }
  executeForOtherGMs(handler, ...args) {
    return this.#socket.executeForOtherGMs(handler, ...args);
  }
  /** The name this method had (it called a method socketlib doesn't have) */
  executeForOtherGMS(handler, ...args) {
    return this.executeForOtherGMs(handler, ...args);
  }
  executeForEveryone(handler, ...args) {
    return this.#socket.executeForEveryone(handler, ...args);
  }
  executeForOthers(handler, ...args) {
    return this.#socket.executeForOthers(handler, ...args);
  }
  executeForUsers(handler, recipients, ...args) {
    return this.#socket.executeForUsers(handler, recipients, ...args);
  }
}

async function removeActionBonusReaction(data: { actorUuid: string }) {
  const actor = fromActorUuid(data.actorUuid);
  if (!actor) return;
  if (hasUsedAnyReaction(actor)) await removeReactionUsed(actor);
  if (hasUsedBonusAction(actor)) await removeBonusActionUsed(actor);
  if (hasUsedAction(actor)) return await removeActionUsed(actor);
  return;
}

async function _removeEffect(data: { effectUuid: string }) {
  const effect = fromUuidSync(data.effectUuid) as ActiveEffect.Implementation | undefined;
  if (!effect) return;
  return effect.delete({});
}

async function _removeCEEffect(data: { effectName: string, uuid: string }) {
  return CERemoveEffect({ effectName: data.effectName, uuid: data.uuid });
}

export async function cancelWorkflow(data: { workflowId: string, itemCardUuid: string }) {
  const workflow = Workflow.findWorkflow(data.workflowId);
  if (workflow?.itemCardUuid !== data.itemCardUuid) {
    const itemCard = await fromUuid(data.itemCardUuid as `ChatMessage.${string}`);
    if (itemCard) itemCard.delete();
    return undefined;
  }
  if (workflow) return workflow.performState("midi-qol.Cancel");
  return undefined;
}

async function confirmDamageRollComplete(data: { workflowId: string, activityUuid: string, itemCardUuid: string }) {
  const workflow = Workflow.findWorkflow(data.workflowId);
  const activity = workflow?.activity;
  if (!workflow || workflow.itemCardUuid !== data.itemCardUuid) {
    Workflow.removeItemCardButtons(data.itemCardUuid, { removeConfirmButtons: true });
    return undefined;
  }
  const hasHits = workflow.hitTargets.count > 0 || workflow.hitTargetsEC.count > 0;
  if ((workflow.currentStep === "midi-qol.AttackRollComplete") || (hasHits &&
    activity?.hasDamage && (!workflow.damageRoll || workflow.currentStep !== "midi-qol.ConfirmRoll"))) {
    return "midi-qol | You must roll damage before completing the roll - you can only confirm miss until then";
  }
  if (workflow.hitTargets.count === 0 && workflow.hitTargetsEC.count === 0) {
    return confirmDamageRollCompleteMiss(data);
  }

  workflow.hold = undefined;
  return workflow.performState("midi-qol.RollConfirmed")
}

async function confirmDamageRollCompleteHit(data: { workflowId: string, activityUuid: string, itemCardUuid: string }) {
  const workflow = Workflow.findWorkflow(data.workflowId);
  const activity = workflow?.activity;
  if (!workflow || workflow.itemCardUuid !== data.itemCardUuid) {
    Workflow.removeItemCardButtons(data.itemCardUuid, { removeConfirmButtons: true });
    return undefined;
  }
  if ((activity?.hasDamage && !workflow.damageRoll) ||
    workflow.currentStep !== "midi-qol.ConfirmRoll") {
    return "midi-qol | You must roll damage before completing the roll - you can only confirm miss until then";
  }
  workflow.hold = undefined;
  if (workflow.hitTargets.count === workflow.targets.count) {
    return workflow.performState("midi-qol.RollConfirmed")

  }
  workflow.hitTargets = new TokenDocumentSet(workflow.targets);
  workflow.hitTargetsEC = new Set();
  workflow.isFumble = false;
  for (let hitDataKey in workflow.hitDisplayData) {
    workflow.hitDisplayData[hitDataKey].hitString = i18n("midi-qol.hits");
    workflow.hitDisplayData[hitDataKey].hitResultNumeric = "--";
    if (configSettings.highlightSuccess) {
      workflow.hitDisplayData[hitDataKey].hitStyle = "color: green;";
    }
  }
  await workflow.displayHits(workflow.whisperAttackCard, true);
  return await workflow.performState("midi-qol.RollConfirmed");
}

async function confirmDamageRollCompleteMiss(data: { workflowId: string, activityUuid: string, itemCardUuid: string }) {
  const workflow = Workflow.findWorkflow(data.workflowId);
  if (!workflow || workflow.itemCardUuid !== data.itemCardUuid) {
    Workflow.removeItemCardButtons(data.itemCardUuid, { removeConfirmButtons: true });
    return undefined;
  }
  if (workflow.hitTargets.count > 0 || workflow.hitTargetsEC.count > 0) {
    workflow.hitTargets = new Set();
    workflow.hitTargetsEC = new Set();
    for (let hitDataKey in workflow.hitDisplayData) {
      workflow.hitDisplayData[hitDataKey].hitString = i18n("midi-qol.misses");
      if (configSettings.highlightSuccess) {
        workflow.hitDisplayData[hitDataKey].hitStyle = "color: red;";
      }
      workflow.hitDisplayData[hitDataKey].hitResultNumeric = "--";
    }
    await workflow.displayHits(workflow.whisperAttackCard, true);
  }
  workflow.hold = undefined;
  return workflow.performState("midi-qol.RollConfirmed").then(() => Workflow.removeWorkflow(workflow?.id));
}

function paranoidCheck(action: string, actor: any, data: any): boolean {
  return true;
}

async function removeEffects(data: { actorUuid: string; effects: string[]; options: {} }) {
  debug("removeEffects started");
  let removeFunc = async () => {
    try {
      debug("removeFunc: remove effects started")
      const actor = fromActorUuid(data.actorUuid);
      if (configSettings.paranoidGM && !paranoidCheck("removeEffects", actor, data)) return "gmBlocked";
      // every effect, enabled or not: a suppressed effect is removed too
      const effectsToDelete = Array.from(actor!.allApplicableEffects()).filter(ef => data.effects.includes(ef.id!));
      return await deleteAppliedEffects(actor!, effectsToDelete, data.options);
    } catch (err) {
      const message = `GMACTION: remove effects error for ${data?.actorUuid}`;
      console.warn(message, err);
      TroubleShooter.recordError(err, message);
    } finally {
      warn("removeFunc: remove effects completed")
    }
  };
  // Not through the semaphore queue: it can deadlock
  return removeFunc();

}

async function removeEffectUuids(data: { actorUuid: string; effects: string[]; options: {} }) {
  debug("removeEffects started");
  let removeFunc = async () => {
    try {
      debug("removeFunc: remove effects started")
      const actor = fromActorUuid(data.actorUuid);
      if (configSettings.paranoidGM && !paranoidCheck("removeEffects", actor, data)) return "gmBlocked";
      const effectsToDelete = getAppliedEffects(actor, { includeEnchantments: true }).filter(ef => data.effects.includes(ef.uuid));
      return await expireEffects(actor!, effectsToDelete, data.options);
    } catch (err) {
      const message = `GMACTION: remove effects error for ${data?.actorUuid}`;
      console.warn(message, err);
      TroubleShooter.recordError(err, message);
    } finally {
      warn("removeFunc: remove effects completed")
    }
  };
  // Not through the semaphore queue: it can deadlock
  return removeFunc();
}

async function createEffects(data: { actorUuid: string, effects: ActiveEffect.CreateData[], options: any }) {
  const actor = fromActorUuid(data.actorUuid);
  for (let effect of data.effects) { // Foundry treats a blank transfer as true
    if (effect.transfer === undefined) effect.transfer = false;
  }
  return await actor?.createEmbeddedDocuments("ActiveEffect", data.effects, data.options);
}

async function updateEffects(data: { actorUuid: string, updates: ActiveEffect.UpdateData[] }) {
  // actorUuid can be an Actor, Token, or Item UUID — transfer effects live on Items
  let parent: any = fromUuidSync(data.actorUuid);
  if (parent instanceof TokenDocument) parent = parent.actor;
  return parent?.updateEmbeddedDocuments("ActiveEffect", data.updates);
}

async function updateItems(data: { actorUuid: string, updates: Item.UpdateData[] }) {
  const actor = fromActorUuid(data.actorUuid);
  return actor?.updateEmbeddedDocuments("Item", data.updates);
}

async function _toggleStatusEffect(data: { actorUuid: string, statusId: string, options: Actor.ToggleStatusEffectOptions }) {
  const actor = fromActorUuid(data.actorUuid);
  return toggleStatus(actor, data.statusId, data.options);
}

export async function timedExecuteAsGM(toDo: string, data: any) {
  if (false) return unTimedExecuteAsGM(toDo, data);
  const start = Date.now();
  data.playerId = game.user?.id;
  const returnValue = await unTimedExecuteAsGM(toDo, data);
  log(`executeAsGM: ${toDo} elapsed: ${Date.now() - start}ms`)
  return returnValue;
}

export function preferredActiveGM() {
  let preferredGMId = configSettings.preferredGM ?? "";
  if (preferredGMId !== "") {
    const preferredGM = game.users?.get(preferredGMId);
    if (preferredGM?.active) return preferredGM as User.Implementation;
    log(`preferredGM ${preferredGMId} is not active`);
  }
  return game.users?.activeGM ?? null;
}

/** Run a GM action on a GM's client (a Foundry query): the preferred GM on the caller's scene, the caller if a GM there, a GM there, the preferred GM, else the active GM */
export async function unTimedExecuteAsGM(toDo: string, ...args: unknown[]) {
  const myScene = game.user?.viewedScene;
  const preferredGMId = configSettings.preferredGM ?? "";
  let preferredGM = game.users?.get(preferredGMId);
  if (!preferredGM?.active) {
    if (preferredGMId !== "") log(`preferredGM ${preferredGMId} is not active`);
    preferredGM = undefined;
  }
  let gmOnScene;
  if (preferredGM?.viewedScene === myScene) gmOnScene = [preferredGM];
  else if (game.user?.isGM && game.user?.viewedScene === myScene) gmOnScene = [game.user];
  else gmOnScene = game.users?.filter(u => u.active && u.isGM && u.viewedScene === myScene);
  if (gmOnScene && gmOnScene.length > 0) return queryUser(gmOnScene[0], toDo, ...args);
  if (preferredGM) return queryUser(preferredGM, toDo, ...args);
  const gm = game.users?.activeGM;
  if (!gm) throw new Error(`midi-qol | ${toDo}: no GM is connected`);
  return queryUser(gm, toDo, ...args);
}

export async function timedAwaitExecuteAsGM(toDo: string, data: any) {
  if (false) return await unTimedExecuteAsGM(toDo, data);
  const start = Date.now();
  const returnValue = await unTimedExecuteAsGM(toDo, data);
  log(`await executeAsGM: ${toDo} elapsed: ${Date.now() - start}ms`)
  return returnValue;
}

async function _gmUnsetFlag(data: { base: string, key: string, actorUuid: string }) {
  let actor = fromUuidSync(data.actorUuid) as Actor.Implementation | Item.Implementation | null;
  actor = actor instanceof Item ? actor.actor : actor;
  if (!actor) return undefined;
  // @ts-expect-error unspecified flags
  return actor.unsetFlag(data.base, data.key)
}

async function _gmSetFlag(data: { base: string, key: string, value: any, actorUuid: string }) {
  let actor = fromUuidSync(data.actorUuid) as Actor.Implementation | Item.Implementation | null;
  actor = actor instanceof Item ? actor.actor : actor;
  if (!actor) return undefined;
  // @ts-expect-error unspecified flags
  return actor.setFlag(data.base, data.key, data.value)
}

async function _gmOverTimeEffect(data: { actorUuid: string, effectUuid: string, startTurn: boolean, options: any }) {
  const actor = fromActorUuid(data.actorUuid);
  const effect = fromUuidSync(data.effectUuid) as ActiveEffect.Implementation | undefined;
  log("Called _gmOvertime", actor?.name, effect?.name)
  if (actor && effect) return gmOverTimeEffect(actor, effect, data.startTurn, data.options)
}

async function _localActivityOverTimeEffect(data: { actorUuid: string, effectUuid: string, startTurn: boolean, options: any }) {
  const actor = await fromUuid(data.actorUuid) as Actor.Implementation | undefined;
  const effect = await fromUuid(data.effectUuid) as ActiveEffect.Implementation | undefined;
  if (!actor || !effect) {
    const message = `localActivityOverTimeEffect | actor or effect not found actor: ${data.actorUuid} effect: ${data.effectUuid}`;
    error(message);
    TroubleShooter.recordError(new Error("GMAction failed"), message);
    return undefined
  };
  log("Called _localActivityOverTimeEffect", actor?.name, effect?.name)
  return localActivityOverTimeEffect(actor, effect, data.startTurn, data.options)
}

async function _bonusCheck(data: { actorUuid: string, result: string, rollType: string, selector: string }, request?: IncomingRequest) {
  const tokenOrActor = await fromUuid(data.actorUuid) as Actor.Implementation | TokenDocument.Implementation | undefined;
  const actor = tokenOrActor instanceof Actor ? tokenOrActor : tokenOrActor?.actor;
  const roll = Roll.fromJSON(data.result);
  if (!actor) return null;
  // Its dialog shows the request's countdown (with the pause button) and closes when the request is answered for the player
  const chosen = await bonusCheck(actor, roll as Roll, data.rollType, data.selector, {}, { request });
  // Asked through the request core: answered for the player meanwhile (the time-out, the GM's "skip"), the choice isn't used
  if (request && (request.settledHow || !await request.claim())) return undefined;
  return chosen;
}

async function _applyEffects(data: { workflowId: string, targets: string[] }) {
  let result;
  try {
    const workflow = Workflow.findWorkflow(data.workflowId);
    if (!workflow) throw new Error(`_applyEffects | workflowId: ${data.workflowId} - workflow not found`);
    // As the button does for the author: effects go to the use's targets; the requester's only confirm the request
    workflow.forceApplyEffects = true;
    if (data.targets.length > 0) result = await workflow.performState("midi-qol.ApplyDynamicEffects");
    return result;
  } catch (err) {
    const message = `_applyEffects | remote apply effects error`;
    console.warn(message, err);
    TroubleShooter.recordError(err, message);
  }
  return result;
}

async function _completeActivityUse(data: {
  activityUuid: string, actorUuid: string, usage: any, dialog: any, message: any, workflowData: boolean
}) {
  if (!game.user) return null;
  let { activityUuid, actorUuid, usage, dialog, message } = data;
  let actor: any = await fromUuid(actorUuid);
  if (actor?.actor) actor = actor.actor;
  if (!actor) return null;
  if (usage.midiOptions?.targetsToUse) {
    // By document: a target the GM isn't viewing (another level or scene) has no canvas token on their client
    usage.midiOptions.targetsToUse = new Set(validTargetTokens(new TokenDocumentSet(usage.midiOptions.targetsToUse as string[])).documents);
  }
  const workflow = await completeActivityUse(activityUuid, usage, dialog, message);
  if (workflow && data.usage.midiOptions?.workflowData) return workflow.getSafeMacroData();
  else return true;
}

/** An item's use sent to the user it is for (midiOptions.asUser), who chooses its activity; undefined when none was used */
async function _completeItemUseAs(data: { itemUuid: string, config: any, dialog: any, message: any }) {
  const { itemUuid, config, dialog, message } = data;
  const item = await fromUuid(itemUuid);
  if (!game.user || !(item instanceof Item)) return undefined;
  if (config.midiOptions?.targetsToUse) {
    config.midiOptions.targetsToUse = new Set(validTargetTokens(new TokenDocumentSet(config.midiOptions.targetsToUse as string[])).documents);
  }
  const workflow = await completeItemUse(item, config, dialog, message);
  if (!(workflow instanceof Workflow)) return undefined;
  return config.midiOptions?.workflowData ? workflow.getSafeMacroData() : true;
}

async function _completeItemUse(data: {
  itemData: any, actorUuid: string, config: any, dialog: any, message: any, workflowData: boolean
}) {
  if (!game.user) return null;
  let { itemData, actorUuid, config, dialog, message } = data;
  let actor: any = await fromUuid(actorUuid);
  if (actor?.actor) actor = actor.actor;
  if (!actor) return null;
  let ownedItem = new CONFIG.Item.documentClass(itemData, { parent: actor });
  // A socketed item arrives unprepared
  ownedItem.prepareData();
  // @ts-expect-error no dnd5e-types
  ownedItem.prepareFinalAttributes();
  // @ts-expect-error no dnd5e-types
  ownedItem.applyActiveEffects();
  const workflow = await completeItemUse(ownedItem, config, dialog, message);
  if (workflow && data.config?.midiOptions?.workflowData) return workflow.getSafeMacroData();
  else return true;
}

async function updateActor(data: { actorUuid: string, updates?: Actor.UpdateData, actorData?: Actor.UpdateData }) {
  let actor = fromUuidSync(data.actorUuid) as Actor.Implementation | null;
  if (!actor) return;
  if (data.actorData) {
    console.warn(`midi-qol | updateActor actorData deprecated. Call await MidiQOL.socket().executeAsGM("updateActor"({ updates }) instead`)
    await actor.update(data.actorData);
  }
  if (data.updates) await actor.update(data.updates);
}

async function createActor(data: { actorData: Actor.CreateData | Actor.CreateData[], context: Actor.Database.CreateDocumentsOperation }) {
  let actorsData = data.actorData instanceof Array ? data.actorData : [data.actorData];
  const actors = await CONFIG.Actor.documentClass.createDocuments(actorsData, data.context ?? {});
  return actors?.length ? actors.map(a => a.id) : false;
}

async function deleteToken(data: { tokenUuid: string }) {
  const token = await fromUuid(data.tokenUuid) as TokenDocument.Implementation;
  if (token) { // token will be a token document.
    token.delete();
  }
}

/** A document to write: Foundry's own, seen as only what is used here */
type Writable = { isOwner: boolean, uuid: string | null, update(data: object): Promise<unknown> };
type Holder = { isOwner: boolean, uuid: string | null, deleteEmbeddedDocuments(type: string, ids: string[]): Promise<unknown>, getEmbeddedCollection(type: string): unknown };

/** The fence's name for a document: its type, or "placeable" for a scene's document the fence doesn't name */
function fenceKind(document: foundry.abstract.Document.Any): string {
  const name = document.documentName;
  return name in GM_UPDATABLE || !(document.parent instanceof Scene) ? name : "placeable";
}

/** A document updated by this user when it may, else by a GM (lib/gmWriteFence: which documents and fields) */
export async function updateDocument(document: Writable, updates: Record<string, unknown>): Promise<unknown> {
  if (document.isOwner) return document.update(updates);
  return unTimedExecuteAsGM("updateDocument", { uuid: document.uuid, updates });
}

/** Embedded documents deleted by this user when it may, else by a GM */
export async function deleteDocuments(parent: Holder, type: string, ids: string[]): Promise<unknown> {
  if (!ids.length) return;
  if (parent.isOwner) return parent.deleteEmbeddedDocuments(type, ids);
  return unTimedExecuteAsGM("deleteDocuments", { parentUuid: parent.uuid, type, ids });
}

async function gmUpdateDocument(data: { uuid: string, updates: Record<string, unknown> }) {
  const document = await fromUuid(data.uuid);
  if (!document) return;
  if (!gmMayUpdate(fenceKind(document), data.updates ?? {})) return warn(`updateDocument: ${data.uuid} refused`, data.updates);
  return (document as unknown as Writable).update(data.updates);
}

async function gmDeleteDocuments(data: { parentUuid: string, type: string, ids: string[] }) {
  const parent = await fromUuid(data.parentUuid) as unknown as Holder | null;
  if (!parent || !GM_DELETABLE.includes(data.type)) return warn(`deleteDocuments: ${data.type} of ${data.parentUuid} refused`);
  const collection = parent.getEmbeddedCollection(data.type) as { has(id: string): boolean } | undefined;
  const ids = data.ids.filter(id => collection?.has(id));
  return ids.length ? parent.deleteEmbeddedDocuments(data.type, ids) : undefined;
}

async function deleteEffectsByUuid(data: { effectsToDelete: string[], options: any }) {
  for (let effectUuid of data.effectsToDelete) {
    const effect = fromUuidSync(effectUuid) as ActiveEffect.Implementation | undefined;
    if (effect !== undefined && !isEffectExpired(effect)) {
      // @ts-expect-error no dnd5e-types
      if (effect.transfer && effect.type !== "enchantment")
        await effect.update({ disabled: true });
      else
        await effect.delete();
    }
  }
}

async function deleteEffects(data: { actorUuid: string, effectsToDelete: string[], options: any }) {
  const actor = fromActorUuid(data.actorUuid);
  if (!actor) return;
  // Effects may have gone while this waited
  let finalEffectsToDelete = Array.from(actor.allApplicableEffects()).filter(ef => data.effectsToDelete.includes(ef.id!) && !isEffectExpired(ef));
  try {
    if (debugEnabled > 0) warn("_deleteEffects started", actor.name, data.effectsToDelete, finalEffectsToDelete, data.options)
    const result = await deleteAppliedEffects(actor, finalEffectsToDelete, data.options)
    if (debugEnabled > 0) warn("_deleteEffects completed", actor.name, data.effectsToDelete, finalEffectsToDelete, data.options)
    return result;
  } catch (err) {
    const message = `deleteEffects | remote delete effects error`;
    console.warn(message, err);
    TroubleShooter.recordError(err, message);
    return [];
  }
}

async function deleteItemEffects(data: { targets: { tokenUuid?: string; actorUuid?: string }[], origin: string, ignore: string[], ignoreTransfer: boolean, options: any }) {
  debug("deleteItemEffects: started", globalThis.DAE?.actionQueue)
  let deleteFunc = async () => {
    let effectsToDelete: ActiveEffect.Implementation[] | undefined;
    try {
      let { targets, origin, ignore, options } = data;
      for (let idData of targets) {
        let actor = idData.tokenUuid ? fromActorUuid(idData.tokenUuid) : idData.actorUuid ? fromActorUuid(idData.actorUuid) : undefined;
        if (!actor) {
          error("GMAction:deleteItemEffects | could not find actor for ", idData.tokenUuid);
          continue;
        }
        let originEntity = await fromUuid(origin);
        if (!originEntity) {
          error("GMAction:deleteItemEffects | could not find origin for ", origin);
          continue;
        }
        effectsToDelete = Array.from(actor.allApplicableEffects()).filter(ef => {
          if (originEntity instanceof ActiveEffect) originEntity = originEntity.parent;
          return ef.origin === originEntity?.uuid && !ignore.includes(ef.uuid) && (!data.ignoreTransfer || !ef.transfer)
        });
        // Already expired: DAE is removing it, and deleting it here too would race that.
        effectsToDelete = effectsToDelete.filter(ef => !isEffectExpired(ef));
        debug("deleteItemEffects: effectsToDelete ", actor.name, effectsToDelete, options)
        if (effectsToDelete?.length > 0) {
          try {
            options = foundry.utils.mergeObject(options ?? {}, { parent: actor, concentrationDeleted: true });
            if (debugEnabled > 0) warn("deleteItemEffects ", actor.name, effectsToDelete, options);
            await deleteAppliedEffects(actor, effectsToDelete, options);
          } catch (err) {
            const message = `delete item effects failed for ${actor?.name} ${actor?.uuid}`;
            console.warn(message, err);
            TroubleShooter.recordError(err, message);
          };
        }
        if (debugEnabled > 0) warn("deleteItemEffects: completed", actor.name)
      }
      if (globalThis.Sequencer) await globalThis.Sequencer.EffectManager.endEffects({ origin })
    } catch (err) {
      const message = `delete item effects failed for ${data?.origin} ${effectsToDelete}`;
      console.warn(message, err);
      TroubleShooter.recordError(err, message);
    }
  }
  return await deleteFunc();
}


async function addConvenientEffect(options: { effectName: string, actorUuid: string, origin: string }) {
  let { effectName, actorUuid, origin } = options;
  const actor = getActor(actorUuid);
  console.warn("midi-qol | Deprecated. Call await game.modules.get(\"dfreds-convenient-effects\")?.api?.addEffect({ effectName, uuid: actorUuid, origin }) instead")
  if (!actor) return;
  return CEAddEffectWith({ effectName, uuid: actor.uuid, origin, overlay: false });
}

async function _addDependent(data: { documentUuid: string, dependentUuid: string }) {
  const dependent = fromUuidSync(data.dependentUuid) as foundry.abstract.Document.Any | undefined;
  if (!dependent) return;

  // dnd5e's DependentDocumentMixin handles tracking
  //@ts-expect-error dnd5e.dependentOn
  return dependent.setFlag("dnd5e", "dependentOn", data.documentUuid);
}

type ReactionRequestData = { tokenUuid: string; reactionActivityList: ReactionItemReference[], triggerTokenUuid: string, reactionFlavor: string; triggerType: string; options: any, reactionOffers?: unknown[] };

/** A reaction request's options with its documents found again on this client */
function resolveReactionData(data: ReactionRequestData): ReactionRequestData {
  if (data.reactionOffers?.length) data.options.reactionOffers = data.reactionOffers;
  if (data.options.itemUuid) data.options.item = fromUuidSync(data.options.itemUuid);
  if (data.options.activityUuid) data.options.activity = fromUuidSync(data.options.activityUuid);
  else if (data.options.activity && data.options.item) data.options.activity = data.options.item.system.activities.get(data.options.activity._id);
  return data;
}

/** Also the socketlib handler "chooseReactions", kept for other modules (MidiQOL.socket()); midi asks through REACTIONS_REQUEST */
async function localDoReactions(data: ReactionRequestData) {
  if (data.reactionOffers?.length) data.options.reactionOffers = data.reactionOffers;
  if (data.options.itemUuid) {
    data.options.item = fromUuidSync(data.options.itemUuid);
  }
  if (data.options.activityUuid) data.options.activity = fromUuidSync(data.options.activityUuid);
  else if (data.options.activity && data.options.item) {
    data.options.activity = data.options.item.system.activities.get(data.options.activity._id);
  }
  // A failed save's bonuses asked with its reactions
  if (data.options.failedSaveBonus)
    return promptFailedSave(data.tokenUuid, data.reactionActivityList, data.triggerTokenUuid, data.reactionFlavor, data.triggerType, data.options);
  const result = await promptReactions(data.tokenUuid, data.reactionActivityList, data.triggerTokenUuid, data.reactionFlavor, data.triggerType, data.options)
  return result;
}

export function initGMActionSetup() {
  traitList.di = i18n("DND5E.DamImm");
  traitList.dr = i18n("DND5E.DamRes");
  traitList.dv = i18n("DND5E.DamVuln");
  traitList.da = "da";
  traitList.dm = "dm";
  traitList.di = "di";
  traitList.dr = "dr";
  traitList.dv = "dv";
}

async function _createChatMessage(data: { chatData: ChatMessage.CreateData; }) {
  return await ChatMessage.create(data.chatData);
}

async function _D20Roll(params: { request?: string, targetUuid: string, formula: string, bonus: number, coverBonus: number, flavor: string, midiType: string, rollMode: string, rollOptions: any, messageData: any }, request?: IncomingRequest) {
  const actor = fromActorUuid(params.targetUuid);
  if (!actor || !params.rollOptions) {
    error(`GMAction.D20Roll | no actor for ${params.targetUuid}`)
    return {};
  }

  return new Promise(async (resolve) => {
    let timeoutId;
    //@ts-expect-error D20Roll
    const D20Roll = CONFIG.Dice.D20Roll;
    // Asked through the request core the requester owns the deadline (shown on the dialog); asked through socketlib
    // (another module's MidiQOL.socket() call) this client keeps its own
    if (!request && configSettings.playerSaveTimeout > 0) timeoutId = setTimeout(async () => {
      warn(`Roll request for {actor.name}timed out. Doing roll`);
      params.rollOptions.fastForward = true;
      let result = await new D20Roll(params.formula, {}, params.rollOptions).roll();
      foundry.utils.setProperty(result, "flags.midi-qol.rollType", params.midiType)
      resolve(result ?? {});
    }, configSettings.playerSaveTimeout * 1000);
    const roll = new D20Roll();
    const { parts, data } = D20Roll.constructParts({ "mod": params.bonus, "cover": params.coverBonus });
    roll.data = data;
    roll.parts = parts;
    roll.options = { ...params.rollOptions };
    const claim = foundry.utils.randomID();
    const config = {
      advantage: params.rollOptions?.advantageMode === D20Roll.ADV_MODE.ADVANTAGE,
      disadvantage: params.rollOptions?.advantageMode === D20Roll.ADV_MODE.DISADVANTAGE,
      rolls: [roll],
      dialog: true,
      // Found by rollDialogsFor, to close this dialog once the request is answered for the player
      subject: actor,
      midiOptions: { requestClaim: claim }
    };
    const dialog: { options: Record<string, unknown> } = {
      options: {
        window: {
          title: params.flavor,
          subtitle: actor.name,
        }
      }
    }
    if (request) {
      const countdown = request.countdown();
      if (countdown) dialog.options = { ...dialog.options, ...dialogCountdownOptions(countdown) };
      request.onSettled(() => { for (const app of rollDialogsFor(actor.uuid, claim)) void app.close(); });
    }
    const message = {
      create: true,
      data: { flavor: params.flavor },
      speaker: speakerFor({ actor }),
      rollMode: params.rollMode,
    }
    // The inbox (the hub, while it runs): the mode picked there, rolled without the dialog
    const mode = await askRollInline(request, `${actor.name}: ${params.flavor}`);
    if (mode === "settled" || mode === "none") { if (timeoutId) clearTimeout(timeoutId); return resolve({}); }
    if (mode !== "dialog") {
      (config.midiOptions as { inboxMode?: string }).inboxMode = mode;
      config.dialog = false;
      (dialog as { configure?: boolean }).configure = false;
    }
    const rolls = await D20Roll.build(config, dialog, message)
    if (timeoutId) clearTimeout(timeoutId);
    // Answered for the player meanwhile (the GM, the time-out): this roll isn't used
    if (request && (request.settledHow || !rolls?.length || !await request.claim())) return resolve({});
    if (rolls) foundry.utils.setProperty(rolls[0], "flags.midi-qol.rollType", params.midiType)
    resolve(rolls[0] ?? {})
  });
}
async function rollConcentration(data: { actorUuid: string, target: number, whisper?: string[], create: boolean, rollMode: string }, request?: IncomingRequest) {
  const actor = fromUuidSync(data.actorUuid) as Actor.Implementation | null;
  if (!actor) {
    error(`GMAction.rollConcentration | no actor for ${data.actorUuid}`)
    return {};
  }
  const messageConfig = { create: data.create, whisper: data.whisper, rollMode: data.rollMode };
  //@ts-expect-error no dnd5e types
  if (!request) return actor.rollConcentration({ target: data.target, legacy: false }, {}, messageConfig);
  // Asked through the request core: the dialog shows the requester's deadline; confirming claims the request; a roll
  // confirmed after it was answered for the player is cancelled, and the dialog closes when it is
  const claim = foundry.utils.randomID();
  const countdown = request.countdown();
  const dialog = countdown ? { options: dialogCountdownOptions(countdown) } : {};
  const hookId = Hooks.on("dnd5e.postRollConfiguration", (_rolls: unknown, rollConfig: { midiOptions?: { requestClaim?: string } }) => {
    if (rollConfig.midiOptions?.requestClaim !== claim) return;
    Hooks.off("dnd5e.postRollConfiguration", hookId);
    if (request.settledHow) return false;
    void request.claim();
  });
  request.onSettled(() => { for (const app of rollDialogsFor(actor.uuid, claim)) void app.close(); });
  const unbind = bindRollClaim(claim, request);
  try {
    // The inbox (the hub, while it runs): the mode picked there, rolled without the dialog
    const mode = await askRollInline(request, rollRequestTitle(actor, "concentration", { dc: data.target }));
    if (mode === "settled" || mode === "none") return {};
    const inboxMode = mode === "dialog" ? {} : { inboxMode: mode };
    //@ts-expect-error no dnd5e types
    return await actor.rollConcentration({ target: data.target, legacy: false, midiOptions: { requestClaim: claim, ...inboxMode } }, mode === "dialog" ? dialog : { configure: false }, messageConfig);
  } finally {
    Hooks.off("dnd5e.postRollConfiguration", hookId);
    unbind();
  }
}

/**
 * A roll made for a player by someone else (rollAbility's forUserId): the player sees it as they would have seen their own
 * roll in that mode, so a private or self roll is whispered to them too; a blind or public one is left as it is.
 */
export function whisperRollToPlayer(message: ChatMessage.Implementation) {
  const userId = foundry.utils.getProperty(message, `flags.${MODULE_ID}.rollFor`);
  if (typeof userId !== "string" || !message.whisper.length || message.blind || message.whisper.includes(userId)) return;
  message.updateSource({ whisper: [...message.whisper, userId] });
}

/** A mode picked in the hub's inbox: set on each roll as dnd5e's roll dialog sets its button's (_finalizeConfig), after
 * dnd5e computed one from advantage and disadvantage (applyKeybindings); dnd5e keeps a mode already set */
export function registerInboxRollMode() {
  Hooks.on("dnd5e.postBuildRollConfig", (config: { midiOptions?: { inboxMode?: string } }, rollConfig: { options?: { advantageMode?: number } }) => {
    const mode = config.midiOptions?.inboxMode;
    if (!mode) return;
    // @ts-expect-error no dnd5e-types
    const modes = CONFIG.Dice.D20Roll?.ADV_MODE as Record<string, number> | undefined;
    if (!modes) return;
    (rollConfig.options ??= {}).advantageMode = mode === "advantage" ? modes.ADVANTAGE : mode === "disadvantage" ? modes.DISADVANTAGE : modes.NORMAL;
  });
}

/** The inbox's title for a roll request: "Krîspy: Dexterity saving throw (DC 14)" */
function rollRequestTitle(actor: Actor.Implementation, kind: string, { ability, skill, tool, dc }: { ability?: string, skill?: string, tool?: string, dc?: number } = {}): string {
  const say = (key: string | undefined) => key ? i18n(key) : "";
  const config = CONFIG.DND5E as unknown as Record<string, Record<string, { label?: string }> | undefined>;
  let what: string;
  if (kind === "concentration") what = say("DND5E.Concentration");
  else if (kind === "deathSave") what = say("midi-qol.Inbox.DeathSave");
  else if (kind === "skill") what = say(config.skills?.[skill ?? ""]?.label ?? skill);
  else if (kind === "tool") what = say(config.tools?.[tool ?? ""]?.label ?? tool);
  else what = game.i18n?.format(kind === "save" ? "midi-qol.Inbox.SaveOf" : "midi-qol.Inbox.CheckOf", { ability: say(config.abilities?.[ability ?? ""]?.label ?? ability) }) ?? "";
  return `${actor.name}: ${what}${dc ? ` (${i18n("DND5E.AbbreviationDC")} ${dc})` : ""}`;
}

/** The request type a player's client answers with its roll dialog (rollAbility with the request) */
export const SAVE_REQUEST = "midi-qol.save";
/** An action save's roll (the player confirms using their action, then rolls) */
export const ACTION_SAVE_REQUEST = "midi-qol.actionSave";
/** An ActivityOverTime use on its owner's client */
export const ACTIVITY_OVERTIME_REQUEST = "midi-qol.activityOverTime";

export async function rollAbility(data: {
  saveDetails: SaveDetails;
  displayOptions?: {
    fastForward?: boolean;
    chatMessage?: boolean;
    rollMode?: string;
    showTargetDC?: boolean;
    /** Rolled for this player by someone else: shown to them as their own roll would have been */
    forUserId?: string;
    /** Rolled for another player's creature with no GM connected: nobody here may answer its prompts */
    unattended?: boolean;
    /** Already picked in the hub's inbox (an action save): rolled with that mode, as the dialog's button */
    inboxMode?: "normal" | "advantage" | "disadvantage";
  };
}, request?: IncomingRequest) {
  const sd = data.saveDetails;
  const disp = data.displayOptions;

  const rollAbilities = sd.rollAbilities ?? [];
  const rollSkills = sd.rollSkills ?? [];
  const rollTools = sd.rollTools ?? [];
  const ability = rollAbilities[0];
  const skill = rollSkills[0];
  const tool = rollTools[0];
  const advantage = sd.advantage;
  const disadvantage = sd.disadvantage;
  const isMagicSave = sd.isMagicSave;
  const isConcentrationCheck = sd.isConcentrationCheck;
  // Always on the roll: dnd5e derives success from it, and challenge visibility decides who sees the result.
  const rollDC = sd.rollDC;
  const saveItemUuid = sd.saveItemUuid;
  const workflowOptions = sd.workflowOptions;
  const workflowId = sd.workflowId;
  const itemId = sd.itemId;
  const itemCardUuid = sd.itemCardUuid;
  const advantageByChoice = sd.advantageByChoice;

  const fastForward = disp?.fastForward ?? false;
  const chatMessage = disp?.chatMessage ?? true;
  const rollMode = disp?.rollMode;

  let normalizedRequest = sd.rollType;
  if (normalizedRequest === "abil") normalizedRequest = "check";
  if (normalizedRequest === "test") normalizedRequest = "check";

  const actor = fromActorUuid(sd.actorUuid);
  if (!actor) {
    error(`GMAction.rollAbility | no actor for ${sd.actorUuid}`)
    return {};
  }

  // advantage/disadvantage seed computeAdvantageFlags, so midi-qol.preTargetSave's saveDetails.advantage applies; also
  // on the top-level config for applyPreComputedAdvantage.
  const midiOptions: MidiOptions = {
    workflowId,
    rollAbilities,
    rollSkills,
    rollTools,
    advantageByChoice,
    recomputeAdvantage: true,
    target: rollDC,
    isMagicSave,
    saveItemUuid,
    saveActivityUuid: sd.saveActivityUuid,
    failBonusesWithReactions: sd.failBonusesWithReactions,
    isConcentrationCheck,
    workflowOptions,
    itemCardUuid,
    advantage,
    disadvantage,
    cardNote: sd.cardNote,
    unattended: disp?.unattended,
    ...(disp?.inboxMode ? { inboxMode: disp.inboxMode } : {}),
  };

  let config: RollProcessConfig = {
    midiOptions,
    advantage,
    disadvantage,
    workflowOptions,
  };

  // Trackers arrive as plain objects (toJSON on the way through socketlib)
  if (advantageByChoice && typeof advantageByChoice === "object") {
    for (const value of Object.values(advantageByChoice)) {
      if (value?.tracker && !(value.tracker instanceof RollModifierTracker)) {
        const trackerData = value.tracker;
        value.tracker = new RollModifierTracker();
        (value.tracker as RollModifierTracker).restore(trackerData);
      }
    }
  }

  if (ability) config.ability = ability;
  if (skill) config.skill = skill;
  if (tool) config.tool = tool;
  // The keys travel as flags; dnd5e and midi read only these from the event.
  if (sd.heldModifiers) config.event = new KeyboardEvent("keydown", sd.heldModifiers);
  let dialog: RollDialogConfig = { configure: !fastForward };
  let message: RollMessageConfig = { create: chatMessage, rollMode: rollMode as RollMessageConfig["rollMode"] };
  if (normalizedRequest === "tool") {
    const toolsToTry = rollTools.length > 0 ? rollTools : (tool ? [tool] : []);
    let toolItem: Item.Implementation | undefined;
    let foundToolId: string | undefined;
    for (const toolId of toolsToTry) {
      if (!toolId) continue;
      toolItem = actor.items.get(itemId ?? "") as Item.Implementation | undefined;
      // @ts-expect-error no dnd5e-types
      if (!toolItem || toolItem.type !== "tool") toolItem = actor.items.find(i => i.type === "tool" && i.system.type.baseItem === toolId) as Item.Implementation | undefined;
      if (toolItem) { foundToolId = toolId; break; }
    }
    if (!toolItem) { // no such tool: fails
      return [await fixedD20Roll(-1, { dc: rollDC, success: false })];
    } else {
      // @ts-expect-error no dnd5e-types
      config.bonus = toolItem?.system.bonus ?? 0;
      // @ts-expect-error no dnd5e-types
      config.prof = toolItem?.system.prof;
      config.item = toolItem;
      if (foundToolId && foundToolId !== tool) config.tool = foundToolId;
    }
  }
  if (rollMode) message.rollMode = rollMode as RollMessageConfig["rollMode"];
  if (disp?.forUserId && disp.forUserId !== game.user?.id) foundry.utils.setProperty(message, `data.flags.${MODULE_ID}.rollFor`, disp.forUserId);
  const performRoll = async (): Promise<Roll[] | Roll | undefined> => {
    // @ts-expect-error no dnd5e-types
    if (normalizedRequest === "save") return actor.rollSavingThrow(config, dialog, message);
    // @ts-expect-error no dnd5e-types
    if (normalizedRequest === "check") return actor.rollAbilityCheck(config, dialog, message);
    // @ts-expect-error no dnd5e-types
    if (normalizedRequest === "skill") return actor.rollSkill(config, dialog, message);
    // @ts-expect-error no dnd5e-types
    if (normalizedRequest === "tool") return actor.rollToolCheck(config, dialog, message);
    // @ts-expect-error no dnd5e-types
    if (normalizedRequest === "deathSave") return actor.rollDeathSave(config, dialog, message);
    return undefined;
  };

  return new Promise((resolve) => {
    let timeoutId: NodeJS.Timeout | undefined;
    let countdown: DialogCountdown | undefined;
    let settled = false;
    const settle = (result?: Roll[] | Roll) => {
      if (settled) return;
      settled = true;
      if (timeoutId) clearTimeout(timeoutId);
      countdown?.stop();
      resolve(result ?? {});
    };
    // A failed roll must still settle: a workflow awaits this, and a rejection thrown from an async executor is
    // swallowed, leaving it waiting forever. Settles empty, as with no actor.
    const fail = (err: unknown) => {
      const msg = `rollAbility | ${normalizedRequest} roll failed for ${actor.name}`;
      TroubleShooter.recordError(err, msg);
      error(msg, err);
      settle();
    };
    const onTimeout = () => {
      warn(`Roll request for ${actor.name} timed out. Doing roll`);
      dialog.configure = false;
      // The player's roll dialog closes once this roll has settled the request
      performRoll().then(result => {
        settle(result);
        _closePlayerRollDialogs({ actorUuid: actor.uuid });
      }).catch(fail);
    };
    if (request) {
      // Asked through the request core (Workflow.askPlayerSave): the requester owns the deadline and decides what
      // happens when it passes; the roll dialog shows it. Confirming the roll claims the request (no limit after);
      // answered for the player meanwhile (a GM, the time-out): the dialog closes, and a roll not yet made isn't.
      const claim = foundry.utils.randomID();
      midiOptions.requestClaim = claim;
      // The roll's optional bonuses are decided under the request's deadline (lib/bonusDecisions.ts)
      const unbind = bindRollClaim(claim, request);
      const countdown = request.countdown();
      if (countdown && dialog.configure !== false) dialog.options = { ...(dialog.options ?? {}), ...dialogCountdownOptions(countdown) };
      const hookId = Hooks.on("dnd5e.postRollConfiguration", (_rolls, rollConfig) => {
        if (rollConfig.midiOptions?.requestClaim !== claim) return;
        Hooks.off("dnd5e.postRollConfiguration", hookId);
        if (request.settledHow) return false;
        // Hooks can't wait: the roll goes ahead while the claim travels. A claim that loses to the time-out leaves this
        // roll unused (a late player roll is ignored), its message shown beside the fallback's
        void request.claim();
      });
      const done = (result?: Roll[] | Roll) => { Hooks.off("dnd5e.postRollConfiguration", hookId); unbind(); settle(result); };
      request.onSettled(() => {
        // This request's dialog only: another use may have its own roll dialog open for the actor
        for (const app of rollDialogsFor(actor.uuid, claim)) void app.close();
        done();
      });
      const roll = () => performRoll().then(done).catch(err => { Hooks.off("dnd5e.postRollConfiguration", hookId); unbind(); fail(err); });
      // The inbox (the hub, while it runs): the roll's mode picked there, rolled without the dialog
      if (dialog.configure === false) { void roll(); return; }
      void askRollInline(request, rollRequestTitle(actor, normalizedRequest, { ability, skill, tool, dc: disp?.showTargetDC ? rollDC : undefined })).then(mode => {
        if (mode === "settled" || mode === "none") return done();
        if (mode !== "dialog") {
          // As the roll dialog's button: the mode set on the roll (inboxModeAsButton), whatever was computed
          dialog.configure = false;
          midiOptions.inboxMode = mode;
        }
        void roll();
      });
      return;
    }
    if (configSettings.playerSaveTimeout > 0) {
      if (dialog.configure !== false) {
        // The player sees the time left on the roll dialog, and can pause it
        countdown = new DialogCountdown({ seconds: configSettings.playerSaveTimeout, onExpire: onTimeout });
        dialog.options = { ...(dialog.options ?? {}), ...dialogCountdownOptions(countdown) };
      } else timeoutId = setTimeout(onTimeout, configSettings.playerSaveTimeout * 1000);
    }
    performRoll().then(settle).catch(fail);
  });
}

function monksTokenBarSaves(data: {
  tokenData: Omit<RollModuleRequest, "actorUuid">[];
  request: string;
  silent: boolean;
  showdc: boolean;
  rollMode: string;
  dc?: number;
}) {
  //@ts-expect-error MonksTokenBar
  game.MonksTokenBar?.requestRoll(
    data.tokenData,
    {
      request: data.request,
      silent: data.silent,
      showdc: data.showdc,
      rollmode: data.rollMode,
      dc: data.dc,
    });
}

function flashTokenBarSaves(data: {
  requestType: string;
  rollKey: string;
  actorIds: string[];
  dc: number | undefined;
  advantage: boolean | undefined;
  disadvantage: boolean | undefined;
  skipRollDialog: boolean;
  sendAsRequest: boolean;
  rollMode: string | undefined;
  workflowId: string;
  originMessageId?: string;
}) {
  if (debugEnabled > 0) debug("flashTokenBarSaves | Called with data:", data);

  //@ts-expect-error FlashAPI
  if (typeof FlashAPI !== 'undefined') {
    if (debugEnabled > 0) debug("flashTokenBarSaves | FlashAPI found, calling requestRoll");
    //@ts-expect-error FlashAPI
    FlashAPI.requestRoll({
      requestType: data.requestType,
      rollKey: data.rollKey,
      actorIds: data.actorIds,
      dc: data.dc,
      advantage: data.advantage,
      disadvantage: data.disadvantage,
      skipRollDialog: data.skipRollDialog,
      sendAsRequest: data.sendAsRequest,
      rollMode: data.rollMode,
      workflowId: data.workflowId,
      originMessageId: data.originMessageId
    });
  } else {
    error("flashTokenBarSaves | FlashAPI not found! Is flash-rolls-5e module active?");
  }
}

/**
 * The damage card's stored values (apply, "=", reverse) set through dnd5e's applyDamage: dnd5e fires preApplyDamage,
 * modifyTokenAttribute and applyDamage and makes the update. `updates` (absolute values) are what later
 * preApplyDamage handlers see and may change, as when midi fired the hook itself. True when the update was made (no
 * handler cancelled it).
 */
async function applyStoredHP(actor: Actor.Implementation, amount: number, updates: Record<string, unknown>,
  hookOptions: Record<string, unknown>, updateOptions: Record<string, unknown>): Promise<boolean> {
  let applied = false;
  afterDamageApplied(hookOptions, async () => { applied = true; });
  await applyCalculatedDamage(actor, { damages: [], amount, temp: 0, tempMax: 0 }, { updateOptions, updates }, hookOptions);
  return applied;
}

/**
 * dnd5e's damage hooks carry the message the damage came from (`origin`, `originatingMessage`); midi's is its card.
 * Attached non-enumerable, on the options object itself: hook handlers' changes still reach the actor update, and the
 * card is not copied into the undo data midi stores.
 */
function withDamageOrigin<T>(options: T, undo = false): T {
  const uuid = foundry.utils.getProperty(options as object, "midi.itemCardUuid");
  const card = typeof uuid === "string" ? fromUuidSync(uuid) : undefined;
  // midiUndo: the damage card is putting hit points back, which is not healing
  if (options && typeof options === "object") Object.defineProperty(options, "midiUndo", { value: undo, enumerable: false, configurable: true, writable: true });
  if (options && typeof options === "object" && card instanceof ChatMessage) {
    for (const key of ["origin", "originatingMessage"]) {
      Object.defineProperty(options, key, { value: card, enumerable: false, configurable: true, writable: true });
    }
  }
  return options;
}

/**
 * The death save failures a character has after taking `amount` damage, of which `deltaTemp` came off temporary and
 * `deltaHP` off current hit points (Enforce death saves). At 0 HP: one more, two from a critical, three if the damage
 * equals or exceeds the hit point maximum. Massive damage: dropping to 0 HP with damage left over that equals or
 * exceeds the maximum is death (not with a vitality item, which takes the overflow).
 */
function deathFailuresFromDamage(actor: Actor.Implementation, damage: { amount: number, deltaTemp: number, deltaHP: number, critical: boolean, vitality: boolean }): { from: number, to: number } | undefined {
  // @ts-expect-error no dnd5e-types
  const { hp, death } = actor.system.attributes;
  // @ts-expect-error no dnd5e-types
  const isCharacter = actor.type === "character";
  if (!configSettings.enforceDeathSaves || !isCharacter || !death || !(damage.amount > 0) || actor.statuses.has("dead")
    || midiFlagOn(actor, "noDeathSaveFailureFromDamage")) return undefined;
  const from: number = death.failure ?? 0;
  const hpMax: number = hp.effectiveMax ?? hp.max;
  if (hp.value <= 0) return { from, to: damage.amount >= hpMax ? 3 : Math.min(3, from + (damage.critical ? 2 : 1)) };
  if (!damage.vitality && hp.value - damage.deltaHP <= 0 && damage.amount - damage.deltaTemp - damage.deltaHP >= hpMax) return { from, to: 3 };
  return undefined;
}

/** A damage card moving the death save failures across three marks the character dead, or undoes that. */
async function syncFailedDeathSaves(actor: Actor.Implementation | null | undefined, from: number | undefined, to: number | undefined) {
  if (!actor || from === undefined || to === undefined) return;
  if (from < 3 && to >= 3) await applyFailedDeathSaves(actor);
  else if (from >= 3 && to < 3) await revertFailedDeathSaves(actor);
}

interface ReverseDamageCardData {
  damageList: SerializedDamageListEntry[];
  autoApplyDamage: string;
  chatCardUuid?: string,
  charName: string,
  actorId: string,
  actorUuid?: string,
  forceApply: boolean,
  updateOptions: any,
}

/** What a client sends (the names may be missing: the GM's card falls back) */
type ReverseDamageCardRequest = Omit<ReverseDamageCardData, "charName" | "actorId" | "actorUuid" | "chatCardUuid" | "forceApply">
  & { charName?: string | null, actorId?: string | null, actorUuid?: string | null, chatCardUuid?: string | null, forceApply?: boolean };

/** autoApplyDamage modes that make a damage card for the hits / also one for the misses */
const DAMAGE_CARD_MODES = ["yesCard", "noCard", "yesCardNPC", "yesCardMisses", "noCardMisses"];
const MISS_CARD_MODES = ["yesCardMisses", "noCardMisses"];

/** Whether createReverseDamageCard would apply damage or make a card: decided from the world's settings, the same on every client */
function reverseDamageCardActs(data: Pick<ReverseDamageCardData, "damageList" | "autoApplyDamage"> & { forceApply?: boolean }): boolean {
  const hits = data.damageList.some(di => di.wasHit);
  if (hits && (data.autoApplyDamage.includes("yes") || data.forceApply || DAMAGE_CARD_MODES.includes(data.autoApplyDamage))) return true;
  return MISS_CARD_MODES.includes(data.autoApplyDamage) && data.damageList.some(di => !di.wasHit);
}

/**
 * The damage applied and its card made, by the GM (asked of the GM from a player's client; none when it would do
 * nothing, so no query is sent); the cards' uuids
 */
export async function requestReverseDamageCard(data: ReverseDamageCardRequest, workflow?: Workflow): Promise<string[]> {
  if (!reverseDamageCardActs(data)) return [];
  const reply = (await timedAwaitExecuteAsGM("createReverseDamageCard", data)) as ReverseDamageCardReply | undefined;
  // The damage the GM applied: its creatures' damaged rules, here, with the use (no lookup on the GM's side)
  if (reply?.applied?.length) {
    const entries = recoverDamageListFromJSON(data.damageList);
    for (const targetUuid of reply.applied) {
      const entry = entries.find(e => e.targetUuid === targetUuid);
      const token = fromUuidSync(targetUuid, { strict: false });
      if (entry && token instanceof TokenDocument && (entry.hpDamage > 0 || (entry.totalDamage ?? 0) > 0))
        await raiseDamaged(token as TokenDocument.Implementation, entry as unknown as Record<string, unknown>, workflow);
    }
  }
  return reply?.cardIds ?? [];
}

/** The cards made, and the targets whose damage was applied (their damaged rules raised by the request) */
interface ReverseDamageCardReply { cardIds: string[], applied: string[] }

async function createReverseDamageCard(data: ReverseDamageCardData): Promise<ReverseDamageCardReply> {
  const reply: ReverseDamageCardReply = { cardIds: [], applied: [] };
  if (!reverseDamageCardActs(data)) return reply;
  const newDamageList = recoverDamageListFromJSON(data.damageList);
  let id: string | undefined;
  if (data.damageList.some(di => di.wasHit)) {
    id = await createDamageCard({ ...data, damageList: newDamageList, applied: reply.applied }, true);
    if (id) reply.cardIds.push(id);
  }
  if (data.damageList.some(di => !di.wasHit) && MISS_CARD_MODES.includes(data.autoApplyDamage)) {
    id = await createDamageCard({ ...data, damageList: newDamageList }, false);
    if (id) reply.cardIds.push(id);
  }
  return reply;
}

export interface DamageListContextEntry {
  isCharacter: boolean;
  isNpc: boolean;
  actorUuid: string;
  targetUuid: string;
  displayUuid: string;
  tokenId?: string;
  tokenImg: string;
  tokenVideoSrc?: string;
  hpDamage: number;
  abshpDamage: number;
  tempDamage: number;
  totalDamage: number;
  rawTotalDamage?: number;
  halfDamage: number;
  doubleDamage: number;
  playerViewTotalDamage: number;
  absDamage: number;
  tokenName: string;
  dmgSign: string;
  damageItem: DamageListEntry;
  oldVitality?: number;
  newVitality?: number;
  vitalityIncrease?: boolean;
  tempHpIncrease?: boolean;
  hpChanged?: boolean;
  tempHpChanged?: boolean;
  vitalityChanged?: boolean;
  tempMaxChanged?: boolean;
  noChange?: boolean;
  buttonId: string;
  iconPrefix: string;
  tooltip?: string;
  isHealing: boolean;
  absRawTotalDamage: number;
  absPlayerViewTotalDamage: number;
  // Direct vitality damage/healing (not overflow)
  vitalityDamage?: number;
  absVitalityDamage?: number;
  vitalityDamageIsHealing?: boolean;
}

/** A damage card row from its stored values: what undo would do (`showUndoMode`), else the damage as applied. */
function updateDamageCardDisplay(
  html: HTMLElement,
  actorUuid: string,
  undoEntry: RecoveredUndoEntry,
  showUndoMode: boolean
): void {
  const displayUuid = actorUuid.replaceAll(".", "");
  const { oldHP, newHP, oldTempHP, newTempHP, oldVitality, newVitality, oldTempMax, newTempMax } = undoEntry;

  const isHealing = showUndoMode;

  // Undo runs from the actor's current values, not the stored new ones: damage may have been applied again since
  let fromHP: number, toHP: number, fromTempHP: number, toTempHP: number;
  let fromVitality: number | undefined, toVitality: number | undefined;
  let fromTempMax: number | undefined, toTempMax: number | undefined;

  if (showUndoMode) {
    const actor = fromActorUuid(actorUuid);
    // @ts-expect-error no dnd5e types
    fromHP = actor?.system.attributes.hp.value ?? newHP ?? 0;
    // @ts-expect-error no dnd5e types
    fromTempHP = actor?.system.attributes.hp.temp ?? newTempHP ?? 0;
    toHP = oldHP ?? 0;
    toTempHP = oldTempHP ?? 0;

    if (oldTempMax !== undefined) {
      // @ts-expect-error no dnd5e types
      fromTempMax = actor?.system.attributes.hp.tempmax ?? newTempMax ?? 0;
      toTempMax = oldTempMax;
    }

    const vitalityItem = getVitalityItem(actor);
    if (vitalityItem && oldVitality !== undefined) {
      const { spent: currentSpent, max: maxUses } = vitalityUses(vitalityItem);
      fromVitality = maxUses - currentSpent;
      toVitality = oldVitality;
    }
  } else {
    fromHP = oldHP ?? 0;
    toHP = newHP ?? 0;
    fromTempHP = oldTempHP ?? 0;
    toTempHP = newTempHP ?? 0;
    fromVitality = oldVitality;
    toVitality = newVitality;
    fromTempMax = oldTempMax;
    toTempMax = newTempMax;
  }

  const hpDelta = Math.abs((toHP ?? 0) - (fromHP ?? 0));
  const tempHpDelta = Math.abs((toTempHP ?? 0) - (fromTempHP ?? 0));
  const vitalityDelta = Math.abs((toVitality ?? 0) - (fromVitality ?? 0));
  const tempMaxDelta = Math.abs((toTempMax ?? 0) - (fromTempMax ?? 0));

  const totalDamage = hpDelta + tempHpDelta;

  const hpChanged = hpDelta > 0;
  const tempHpChanged = tempHpDelta > 0;
  const vitalityChanged = vitalityDelta > 0;
  const tempMaxChanged = tempMaxDelta > 0;
  const noChange = !hpChanged && !tempHpChanged && !vitalityChanged && !tempMaxChanged;

  const totalSpan = html.querySelector<HTMLSpanElement>(`#dmg-total-${displayUuid}`);
  const tempSpan = html.querySelector<HTMLSpanElement>(`#dmg-temp-${displayUuid}`);
  const hpSpan = html.querySelector<HTMLSpanElement>(`#dmg-hp-${displayUuid}`);
  const noChangeSpan = html.querySelector<HTMLSpanElement>(`#dmg-nochange-${displayUuid}`);
  const vitalitySpan = html.querySelector<HTMLSpanElement>(`#dmg-vitality-${displayUuid}`);
  const directVitalitySpan = html.querySelector<HTMLSpanElement>(`#dmg-vit-direct-${displayUuid}`);
  const tempMaxSpan = html.querySelector<HTMLSpanElement>(`#dmg-tempmax-${displayUuid}`);

  if (totalSpan) {
    const hasDamage = totalDamage > 0;
    totalSpan.classList.toggle("midi-qol-dmg-hidden", !hasDamage && noChange);
    totalSpan.classList.toggle("midi-qol-dmg-healing", isHealing);
    const signSpan = totalSpan.querySelector<HTMLSpanElement>(".dmg-total-sign");
    if (signSpan) signSpan.textContent = isHealing ? "+" : "-";
    const valueSpan = totalSpan.querySelector<HTMLSpanElement>(".dmg-total-value");
    if (valueSpan) valueSpan.textContent = String(Math.trunc(totalDamage));
  }

  if (directVitalitySpan) {
    directVitalitySpan.classList.toggle("midi-qol-dmg-hidden", !vitalityChanged);
    directVitalitySpan.classList.toggle("midi-qol-dmg-healing", isHealing);
    const signSpan = directVitalitySpan.querySelector<HTMLSpanElement>(".dmg-vit-sign");
    if (signSpan) signSpan.textContent = isHealing ? "+" : "-";
    const valueSpan = directVitalitySpan.querySelector<HTMLSpanElement>(".dmg-vit-value");
    if (valueSpan) valueSpan.textContent = String(Math.trunc(vitalityDelta));
  }

  if (tempSpan) {
    tempSpan.classList.toggle("midi-qol-dmg-hidden", !tempHpChanged);
    tempSpan.classList.toggle("midi-qol-dmg-healing", (toTempHP ?? 0) > (fromTempHP ?? 0));
    const tempOld = tempSpan.querySelector<HTMLSpanElement>(".dmg-temp-old");
    const tempNew = tempSpan.querySelector<HTMLSpanElement>(".dmg-temp-new");
    if (tempOld) tempOld.textContent = String(Math.trunc(fromTempHP ?? 0));
    if (tempNew) tempNew.textContent = String(Math.trunc(toTempHP ?? 0));
  }

  if (hpSpan) {
    hpSpan.classList.toggle("midi-qol-dmg-hidden", !hpChanged);
    hpSpan.classList.toggle("midi-qol-dmg-healing", isHealing);
    const hpOld = hpSpan.querySelector<HTMLSpanElement>(".dmg-hp-old");
    const hpNew = hpSpan.querySelector<HTMLSpanElement>(".dmg-hp-new");
    if (hpOld) hpOld.textContent = String(Math.trunc(fromHP ?? 0));
    if (hpNew) hpNew.textContent = String(Math.trunc(toHP ?? 0));
  }

  if (vitalitySpan) {
    if (vitalityChanged && fromVitality !== undefined && toVitality !== undefined) {
      vitalitySpan.classList.remove("midi-qol-dmg-hidden");
      vitalitySpan.classList.toggle("midi-qol-dmg-healing", toVitality > fromVitality);
      const vitOld = vitalitySpan.querySelector<HTMLSpanElement>(".dmg-vit-old");
      const vitNew = vitalitySpan.querySelector<HTMLSpanElement>(".dmg-vit-new");
      if (vitOld) vitOld.textContent = String(Math.trunc(fromVitality));
      if (vitNew) vitNew.textContent = String(Math.trunc(toVitality));
    } else {
      vitalitySpan.classList.add("midi-qol-dmg-hidden");
    }
  }

  // tempmax: a max HP reduction
  if (tempMaxSpan) {
    if (tempMaxChanged && fromTempMax !== undefined && toTempMax !== undefined) {
      tempMaxSpan.classList.remove("midi-qol-dmg-hidden");
      const tmOld = tempMaxSpan.querySelector<HTMLSpanElement>(".dmg-tempmax-old");
      const tmNew = tempMaxSpan.querySelector<HTMLSpanElement>(".dmg-tempmax-new");
      if (tmOld) tmOld.textContent = String(Math.trunc(fromTempMax));
      if (tmNew) tmNew.textContent = String(Math.trunc(toTempMax));
    } else {
      tempMaxSpan.classList.add("midi-qol-dmg-hidden");
    }
  }

  if (noChangeSpan) {
    noChangeSpan.classList.toggle("midi-qol-dmg-hidden", !noChange);
  }
}

/** Marks the actor's row applied or not, then sets the header: HP Updated, Not Updated, or Updated (X/Y). */
function updateHPStatusHeader(html: HTMLElement, actorUuid?: string, applied?: boolean): void {
  if (actorUuid) {
    const displayUuid = actorUuid.replaceAll(".", "");
    // -classic: older cards
    const row = html.querySelector<HTMLElement>(`.midi-qol-dmg-row[data-actor-uuid="${displayUuid}"], .midi-qol-dmg-row-classic[data-actor-uuid="${displayUuid}"]`);
    if (row) {
      row.dataset.hpApplied = applied ? "true" : "false";
    }
  }

  const allRows = html.querySelectorAll<HTMLElement>(".midi-qol-dmg-row[data-actor-uuid], .midi-qol-dmg-row-classic[data-actor-uuid]");
  if (allRows.length === 0) return;

  let appliedCount = 0;
  let totalCount = 0;
  allRows.forEach(row => {
    if (row.dataset.actorUuid) {
      totalCount++;
      if (row.dataset.hpApplied === "true") appliedCount++;
    }
  });

  // The span, keeping the caret icon
  const headerText = html.querySelector<HTMLElement>("#midi-qol-dmg-header .midi-qol-dmg-header-text");
  if (headerText) {
    if (appliedCount === 0) {
      headerText.textContent = i18n("midi-qol.HPNotUpdated");
    } else if (appliedCount === totalCount) {
      headerText.textContent = i18n("midi-qol.HPUpdated");
    } else {
      headerText.textContent = `${i18n("midi-qol.HPUpdated")} (${appliedCount}/${totalCount})`;
    }
  }
}

/**
 * The modification labels for one calculated damage entry: what applied (`active`), and a trait the target has that
 * was ignored or downgraded (in `potential`, dnd5e 6.1, but not `active`).
 */
export function damageDetailMods(di: DamageDescription, options?: DamageApplicationOptions): string[] {
  let allMods: string[] = [];
  for (const cat of ["modification", "resistance", "vulnerability", "immunity",
    "absorption", "DR", "saved", "uncannyDodge", "spell", "magic", "nonmagic"]) {
    if (damageActiveHas(di, cat)) allMods.push(cat);
  }
  if (di.active?.threshold) allMods.push("threshold");
  for (const cat of ["immunity", "resistance", "vulnerability"]) {
    if (!damageChangeHas(di, "potential", cat) || damageActiveHas(di, cat)) continue;
    const downgrade = options?.downgrade;
    const downgraded = cat !== "vulnerability" && (downgrade === true || !!downgrade?.has(di.type) || !!downgrade?.has(ALL_DAMAGE_KEY));
    allMods.push(`${cat} ${downgraded ? "downgraded" : "ignored"}`);
  }
  if ((di.allActives?.length ?? 0) > 0) allMods = allMods.concat(di.allActives!);
  return allMods;
}

/** The card tooltip's per-entry display data, taken from the CALCULATED damage detail. */
export function buildDamageMods(damageDetail?: DamageDescription[], options?: DamageApplicationOptions): DamageModDisplay[] {
  return (damageDetail ?? []).map(di => ({
    type: di.type, value: di.displayValue ?? di.value, mods: damageDetailMods(di, options)
  }));
}

function generateDamageTooltip(damageItem: DamageListEntry, tokenName?: string): string {
  // Older cards stored the labels beside a raw list
  const entries = damageItem.damageMods ?? buildDamageMods(damageItem.calculatedDamages, damageItem.options);
  const tooltipList = entries.map(e => {
    const mods = (e.mods.length > 0) ? `| ${e.mods.join(",")}` : "";
    return `${e.value > 0 ? Math.floor(e.value) : Math.ceil(e.value)} ${{ ...GameSystemConfig.damageTypes, ...GameSystemConfig.healingTypes }[e.type === "" ? "none" : e.type]?.label ?? "none"} ${mods}`
  }).map(s => s.replaceAll(",,", ",").replaceAll(",,", ","));

  const toolTipHeader: string[] = [];
  if (damageItem.calculatedDamages) {
    if (damageItem.newHP !== damageItem.oldHP) toolTipHeader.push(`HP: ${damageItem.oldHP} -> ${damageItem.newHP}`);
    if ((damageItem.newTempHP ?? 0) !== (damageItem.oldTempHP ?? 0)) toolTipHeader.push(`TempHP: ${damageItem.oldTempHP} -> ${damageItem.newTempHP}`);
    if ((damageItem.newVitality ?? 0) !== (damageItem.oldVitality ?? 0)) toolTipHeader.push(`Vitality: ${damageItem.oldVitality} -> ${damageItem.newVitality}`);
    if ((damageItem.newTempMax ?? 0) !== (damageItem.oldTempMax ?? 0)) toolTipHeader.push(`Max HP: ${damageItem.oldTempMax} -> ${damageItem.newTempMax}`);
    if (damageItem.superSaver) toolTipHeader.push("Super Saved");
    else if (damageItem.semiSuperSaver) toolTipHeader.push("Semi Super Saved");
    else if (damageItem.saved) toolTipHeader.push("Saved");
    if (damageItem.uncannyDodge) toolTipHeader.push("Uncanny Dodge");
    if (damageItem.details?.length > 0) toolTipHeader.push(...damageItem.details);
  }
  const parts: string[] = [];
  if (tokenName) parts.push(`<b>${tokenName}</b>`);
  parts.push(...(toolTipHeader ?? []), ...(tooltipList ?? []));
  return parts.join("<br>");
}

async function prepareDamageListItems(
  data: {
    damageList: DamageListEntry[];
    autoApplyDamage: string;
    forceApply: boolean;
    updateOptions: any;
    /** Filled with the targets whose damage was applied (made, not cancelled; asked for when not awaited) */
    applied?: string[];
  },
  templateData: {
    damageApplied: string;
    damageWasApplied?: boolean;
    damageList: DamageListContextEntry[];
    needsButtonAll: boolean;
    showNPC?: boolean,
    playerButtons?: boolean;
  },
  tokenDataList: DamageListEntry[],
  createPromises: boolean = false,
  showNPC: boolean = true,
  doHits: boolean = true,
  /** Rebuilding a stored card: the stored figures stand (a recompute from current HP would subtract the damage again). */
  fromStoredData: boolean = false
): Promise<void> {
  const damageList = data.damageList;
  let promises: Promise<any>[] = [];

  for (let damageItem of damageList) {
    let { targetUuid, actorId, actorUuid, oldHP, newHP, hpDamage, wasHit } = damageItem;
    if (doHits && !wasHit) continue;
    if (!doHits && wasHit) continue;
    let tokenDocument = fromUuidSync(targetUuid) as TokenDocument.Implementation | null;
    let actor = fromUuidSync(actorUuid) as Actor.Implementation | null;

    if (!actor) {
      if (debugEnabled > 0) warn(`GMAction: reverse damage card could not find actor to update HP targetUuid ${targetUuid} actorUuid ${actorUuid}`);
      continue;
    }
    if (!showNPC && !actor.hasPlayerOwner) continue;

    // @ts-expect-error no dnd5e-types
    if (!fromStoredData && actor.isOwner && (data.autoApplyDamage !== "yesCardNPC" || actor.type !== "character")) {
      // @ts-expect-error no dnd5e-types
      const hp = actor.system.attributes.hp;
      const { change: amount, vitality: vitalityDamage, tempMax, deltaTemp, deltaHP, newTempHP, temp: tempGranted } = hpChangeFromDetail(damageItem.calculatedDamages, hp);
      const { amount: rawAmount, healing: rawHealing, vitality: rawVitality } = calculateDamageAmounts(damageItem.damages);
      damageItem.totalDamage = damageItem.calculatedDamages.reduce((acc, d) => acc + (!["temphp", "midi-none", "vitality", "maximum"].includes(d.type) ? d.value : 0), 0);
      // The detail decides; hpDamage only disagrees when something changed one without the other (use MidiQOL.modifyDamageBy).
      // hpDamage may exceed what the creature has left (a macro setting overkill damage): the applied change is clamped.
      if (Math.clamp(hpDamage, -hp.damage, hp.value) !== deltaHP && tempMax === 0)
        error(`damage list entry for ${actor.name}: hpDamage ${hpDamage} but its damage detail gives ${deltaHP}; applying the detail`);
      const updates: Actor.UpdateData = {
        // @ts-expect-error no dnd5e-types
        "system.attributes.hp.temp": newTempHP,
        "system.attributes.hp.value": hp.value - deltaHP
      };
      // Positive tempMax reduces max HP. From the stored value, as dnd5e does: the prepared one includes effects, which
      // would then be stored and added again
      // @ts-expect-error no dnd5e-types
      const sourceTempMax: number = actor.system._source?.attributes?.hp?.tempmax ?? 0;
      if (tempMax !== 0) {
        updates["system.attributes.hp.tempmax"] = sourceTempMax - tempMax;
      }

      damageItem.newTempHP = updates["system.attributes.hp.temp"];
      damageItem.newHP = updates["system.attributes.hp.value"];
      damageItem.oldTempMax = sourceTempMax;
      damageItem.newTempMax = updates["system.attributes.hp.tempmax"] ?? damageItem.oldTempMax;
      damageItem.hpDamage = deltaHP;
      damageItem.tempDamage = deltaTemp;
      damageItem.rawTotalDamage = rawAmount + rawHealing + rawVitality;

      const vitalityItem = getVitalityItem(actor);
      // Run after the actor update (applyCalculatedDamage resolved)
      let vitalityItemUpdate: (() => Promise<unknown>) | undefined;

      if (vitalityItem) {
        // Vitality is recorded even when unchanged, so undo can restore it
        const { spent: currentSpent, max: maxUses } = vitalityUses(vitalityItem);

        damageItem.oldVitalitySpent = currentSpent;
        damageItem.oldVitality = maxUses - currentSpent;
        damageItem.newVitalitySpent = currentSpent;
        damageItem.newVitality = maxUses - currentSpent;

        let newSpent = currentSpent;

        // Vitality damage type: positive damages, negative heals
        if (vitalityDamage !== 0) {
          if (vitalityDamage > 0) {
            newSpent = Math.min(maxUses, currentSpent + Math.floor(vitalityDamage));
          } else {
            newSpent = Math.max(0, currentSpent + Math.ceil(vitalityDamage));
          }
        }

        // Damage past 0 HP overflows into vitality
        if (updates["system.attributes.hp.value"] <= 0 && amount > 0) {
          const overflowDamage = amount - (hp.temp + hp.value);

          if (overflowDamage > 0) {
            newSpent = Math.min(maxUses, newSpent + overflowDamage);
          }
        }

        if (newSpent !== currentSpent) {
          damageItem.newVitalitySpent = newSpent;
          damageItem.newVitality = maxUses - newSpent;

          if (createPromises && doHits && (data.autoApplyDamage.includes("yes") || data.forceApply)) {
            // @ts-expect-error item update for uses.spent
            vitalityItemUpdate = () => vitalityItem.update({ "system.uses.spent": newSpent });
          }
        }
      }

      const deathFailures = deathFailuresFromDamage(actor, { amount, deltaTemp, deltaHP, critical: !!damageItem.critical, vitality: !!vitalityItem });
      if (deathFailures) {
        damageItem.oldDeathFailures = deathFailures.from;
        damageItem.newDeathFailures = deathFailures.to;
        updates["system.attributes.death.failure"] = deathFailures.to;
      }

      if (createPromises && doHits && (data.autoApplyDamage.includes("yes") || data.forceApply)) {
        // midi has handled vitality: dnd5e.preApplyDamage's non-midi vitality handling must not
        if (vitalityItemUpdate) (damageItem.options as any).midiVitalityHandled = true;
        const applyOptions = withDamageOrigin(damageItem.options as DamageApplicationOptions) as unknown as Record<string, unknown>;
        // A request's own damage: its damaged rules are raised by the request (not stored on the card)
        if (data.applied) Object.defineProperty(applyOptions, RULES_RAISED_OPTION, { value: true, enumerable: false, configurable: true, writable: true });
        // The calculation options went on the update as they did when midi made the update itself
        const updateOptions = foundry.utils.mergeObject(damageItem.options, data.updateOptions ?? {}, { inplace: false }) as Record<string, unknown>;
        // The vitality item's update does the wounded check (updateActor's is skipped)
        if (vitalityItemUpdate) updateOptions.midiVitalityUpdatePending = true;
        const summary = {
          damages: damageItem.calculatedDamages.filter(d => !["vitality", "midi-none"].includes(d.type)),
          amount, temp: tempGranted, tempMax
        };
        const deathUpdate = deathFailures ? { "system.attributes.death.failure": deathFailures.to } : undefined;
        // dnd5e's applyDamage clamps the value against a lowered maximum with crossed bounds (a loss larger than the
        // value raises it): midi's figure (hpChangeFromDetail) replaces it in the update
        const hpUpdate = tempMax !== 0 ? { "system.attributes.hp.value": updates["system.attributes.hp.value"] } : undefined;
        // dnd5e.applyDamage fires only when no handler cancelled the damage, before applyDamage returns
        let applied = false;
        afterDamageApplied(applyOptions, async () => { applied = true; });
        if (data.applied && data.updateOptions?.awaitDamageApplication === false) data.applied.push(targetUuid);
        const updatePromise = applyCalculatedDamage(actor, summary, { updateOptions, updates: deathUpdate || hpUpdate ? { ...deathUpdate, ...hpUpdate } : undefined }, applyOptions).then(async updatedActor => {
          if (!applied) return updatedActor;
          if (data.applied && data.updateOptions?.awaitDamageApplication !== false) data.applied.push(targetUuid);
          // checkWounded runs from the vitality item's updateItem hook
          if (vitalityItemUpdate) await vitalityItemUpdate();
          await syncFailedDeathSaves(updatedActor ?? actor, damageItem.oldDeathFailures, damageItem.newDeathFailures);
          return updatedActor;
        });
        promises.push(updatePromise);
      }
    }
    tokenDataList.push({
      ...damageItem,
      targetUuid,
      actorUuid,
      actorId,
      totalDamage: Math.abs(Math.trunc(damageItem.totalDamage)),
      updateOptions: data.updateOptions ?? {}
    });

    let img = tokenDocument?.texture.src || actor.img as string;
    // @ts-expect-error no dnd5e-types
    if (configSettings.usePlayerPortrait && actor.type === "character")
      img = actor.img as string;
    // An animated token: carry the video source, not createThumbnail's base64 data URI; the thumbnail is made on
    // render (resolveTokenThumbnails).
    let tokenVideoSrc: string | undefined;
    if (foundry.helpers.media.VideoHelper.hasVideoExtension(img)) {
      tokenVideoSrc = img;
      const portrait = actor.img as string | undefined;
      img = portrait && !foundry.helpers.media.VideoHelper.hasVideoExtension(portrait)
        ? portrait
        : "icons/svg/mystery-man.svg";
    }

    // tempDamage isn't stored on the card: derived from the temp HP figures, or a redrawn card shows NaN
    const tempDamageApplied = damageItem.tempDamage ?? ((damageItem.oldTempHP ?? 0) - (damageItem.newTempHP ?? 0));
    const playerViewTotalDamage = damageItem.hpDamage + tempDamageApplied;
    const isHealing = (damageItem.rawTotalDamage ?? 0) < 0 || playerViewTotalDamage < 0;
    // Direct vitality damage/healing (not overflow)
    const vitalityEnabled = !!vitalityItemName();
    const directVitalityDamage = vitalityEnabled ? calculateDamageAmounts(damageItem.damages ?? damageItem.calculatedDamages ?? []).vitality : 0;
    let listItem: DamageListContextEntry = {
      isCharacter: actor.hasPlayerOwner,
      isNpc: !actor.hasPlayerOwner,
      actorUuid,
      targetUuid,
      displayUuid: actorUuid.replaceAll(".", ""),
      tokenId: tokenDocument?.id ?? undefined,
      tokenImg: img,
      tokenVideoSrc,
      hpDamage,
      abshpDamage: Math.abs(damageItem.hpDamage),
      tempDamage: (damageItem.newTempHP ?? 0) - (damageItem.oldTempHP ?? 0),
      totalDamage: Math.abs(Math.trunc(damageItem.totalDamage)),
      rawTotalDamage: damageItem.rawTotalDamage,
      halfDamage: Math.abs(Math.floor(damageItem.totalDamage / 2)),
      doubleDamage: Math.abs(damageItem.totalDamage * 2),
      playerViewTotalDamage,
      absDamage: Math.abs(damageItem.hpDamage),
      tokenName: (tokenDocument?.name && configSettings.useTokenNames) ? tokenDocument.name ?? actor.name : actor.name,
      dmgSign: damageItem.hpDamage < 0 ? "+" : "-",
      damageItem,
      oldVitality: damageItem.oldVitality,
      newVitality: damageItem.newVitality,
      vitalityIncrease: (damageItem.newVitality ?? 0) > (damageItem.oldVitality ?? 0),
      tempHpIncrease: (damageItem.newTempHP ?? 0) > (damageItem.oldTempHP ?? 0),
      hpChanged: newHP !== oldHP,
      tempHpChanged: (damageItem.newTempHP ?? 0) !== (damageItem.oldTempHP ?? 0),
      vitalityChanged: (damageItem.newVitality ?? 0) !== (damageItem.oldVitality ?? 0),
      tempMaxChanged: (damageItem.newTempMax ?? 0) !== (damageItem.oldTempMax ?? 0),
      noChange: newHP === oldHP && (damageItem.newTempHP ?? 0) === (damageItem.oldTempHP ?? 0) && (damageItem.newVitality ?? 0) === (damageItem.oldVitality ?? 0) && (damageItem.newTempMax ?? 0) === (damageItem.oldTempMax ?? 0),
      buttonId: actorUuid,
      // @ts-expect-error no dnd5e-types
      iconPrefix: (data.autoApplyDamage === "yesCardNPC" && actor.type === "character") ? "*" : "",
      isHealing,
      absRawTotalDamage: Math.abs(damageItem.rawTotalDamage ?? 0),
      absPlayerViewTotalDamage: Math.abs(playerViewTotalDamage),
      // Direct vitality damage/healing (not overflow)
      vitalityDamage: directVitalityDamage,
      absVitalityDamage: Math.abs(directVitalityDamage),
      vitalityDamageIsHealing: directVitalityDamage < 0,
    };

    listItem.tooltip = generateDamageTooltip(damageItem, listItem.tokenName);

    templateData.damageList.push(listItem);
  }
  const allPromises = Promise.all(promises).then((allPromised) => {
    if (debugEnabled > 0) warn("GMAction.prepareDamageListItems: all promises completed", allPromised);
  });
  const promisesStart = Date.now();
  if (data.updateOptions?.awaitDamageApplication !== false) {
    await allPromises;
    debug("GMAction.prepareDamageListItems: awaited all promises", Date.now() - promisesStart);
  }
}

/** Whether players are shown their view of a hits card: the playerDamageCard setting, and with playerCardDamageDifferent only when some damage was modified. */
function showsPlayerView(damageList: DamageListEntry[]): boolean {
  if (configSettings.playerDamageCard === "none") return false;
  if (!configSettings.playerCardDamageDifferent) return true;
  return damageList.some(damageItem => {
    const { amount: rawAmount, healing: rawHealing } = calculateDamageAmounts(damageItem.damages);
    // damages holds healing as positive values while hpDamage is negative for healing
    return rawAmount - rawHealing !== damageItem.hpDamage;
  });
}

/** The id of the card the damage came from, when it is still in the log. */
function damageCardOrigin(chatCardUuid: string | undefined): string | null {
  const { documentType, id } = (chatCardUuid ? foundry.utils.parseUuid(chatCardUuid) : null) ?? {};
  return documentType === "ChatMessage" && id && game.messages?.has(id) ? id : null;
}

/**
 * One damage card serves the GM and the players: each sees their own view of it (DamageCardMessage). It is public
 * when players are shown their view, otherwise whispered to the GMs. A misses card is GM-only.
 */
async function createDamageCard(
  data: {
    damageList: DamageListEntry[];
    autoApplyDamage: string;
    chatCardUuid?: string,
    forceApply: boolean,
    updateOptions: any,
    actorUuid?: string,
    charName: string,
    actorId: string,
    applied?: string[],
  },
  doHits: boolean = true
): Promise<string | undefined> {
  const damageList = data.damageList;
  let tokenDataList: DamageListEntry[] = [];
  let chatCardUuid: string | undefined;
  // Before the list is prepared: that recomputes hpDamage from the actors' current HP
  const playerView = doHits && showsPlayerView(damageList);
  const damageWasApplied = (doHits && (["yes", "yesCard", "yesCardMisses"].includes(data.autoApplyDamage) || data.forceApply));
  let templateData = {
    damageWasApplied,
    damageApplied: damageWasApplied ? i18n("midi-qol.HPUpdated") : data.autoApplyDamage === "yesCardNPC" ? i18n("midi-qol.HPNPCUpdated") : i18n("midi-qol.HPNotUpdated"),
    damageList: [] as DamageListContextEntry[],
    needsButtonAll: false
  };
  await prepareDamageListItems(data, templateData, tokenDataList, true, true, doHits)
  templateData.needsButtonAll = damageList.length > 1;
  if (DAMAGE_CARD_MODES.includes(data.autoApplyDamage)) {
    const speaker = ChatMessage.getSpeaker();
    speaker.alias = game.user?.name;
    let chatData: ChatMessage.CreateData = {
      speaker: playerView
        ? { scene: getCanvas()?.scene?.id, alias: data.charName, actor: data.actorId }
        : { scene: getCanvas()?.scene?.id, alias: game.user?.name },
      content: "",
      whisper: playerView ? [] : ChatMessage.getWhisperRecipients("GM").filter(u => (u as User).active).map(u => u.id),
      type: DAMAGE_MESSAGE_TYPE,
      system: {
        playerView, doHits, autoApplyDamage: data.autoApplyDamage, forceApply: data.forceApply,
        showNPC: ["npcplayerresults", "npcplayerbuttons"].includes(configSettings.playerDamageCard),
        playerButtons: ["playerbuttons", "npcplayerbuttons"].includes(configSettings.playerDamageCard),
        origin: damageCardOrigin(data.chatCardUuid)
      } satisfies DamageCardOptions & { origin: string | null },
      flags: { [MODULE_ID]: { ...prepareDamageListForFlag(tokenDataList), damageRecord: DAMAGE_RECORD_VERSION, actorUuid: data.actorUuid } }
    };
    chatData.style = CONST.CHAT_MESSAGE_STYLES.OTHER;
    chatCardUuid = (await ChatMessage.create(chatData))?.uuid;
  }
  return chatCardUuid;
}

export let processUndoDamageCard = (message: ChatMessage.Implementation, html: HTMLElement, _data: unknown) => {
  if (!message.flags?.[MODULE_ID]?.undoDamage) return true;

  let button = html.querySelector<HTMLButtonElement>("#all-reverse");
  button?.addEventListener("click", (ev) => {
    (async () => {
      const undoFlag = message.flags?.[MODULE_ID]?.undoDamage ?? foundry.utils.getProperty(message, "flags.midi-qol.undoDamage") as StoredUndoEntry[];
      const undoDamageData = recoverUndoListFromFlag(message, undoFlag);
      if (undoDamageData) for (let { actorUuid, oldTempHP, oldHP, oldTempMax, newHP, newTempMax, oldDeathFailures, newDeathFailures, options: calcDamageOptions, updateOptions } of undoDamageData) {
        if (!actorUuid) continue;
        const applyButton = html.querySelector<HTMLButtonElement>(`#apply-${actorUuid.replaceAll(".", "")}`);
        applyButton?.children[0].classList.add("midi-qol-enable-damage-button");
        applyButton?.children[0].classList.remove("midi-qol-disable-damage-button");
        const reverseButton = html.querySelector<HTMLButtonElement>(`#reverse-${actorUuid.replaceAll(".", "")}`);
        reverseButton?.children[0].classList.remove("midi-qol-enable-damage-button");
        reverseButton?.children[0].classList.add("midi-qol-disable-damage-button");
        const multiplierSelect = html.querySelector<HTMLSelectElement>(`#dmg-multiplier-${actorUuid.replaceAll(".", "")}`);
        if (multiplierSelect) multiplierSelect.value = "calc";
        let actor = fromActorUuid(actorUuid);
        const updates: Actor.UpdateData = {
          //@ts-expect-error no dnd5e-types
          "system.attributes.hp.temp": oldTempHP ?? 0,
          "system.attributes.hp.value": oldHP ?? 0
        };
        if (newTempMax! - oldTempMax!) updates["system.attributes.hp.tempmax"] = oldTempMax;
        if (oldDeathFailures !== undefined) updates["system.attributes.death.failure"] = oldDeathFailures;
        const undoItem = undoDamageData.find(d => d.actorUuid === actorUuid);
        const vitalityItem = getVitalityItem(actor);
        let vitalityUpdated = false;
        if (vitalityItem && undoItem?.oldVitalitySpent !== undefined) {
          // @ts-expect-error item update for uses.spent
          await vitalityItem.update({ "system.uses.spent": undoItem.oldVitalitySpent });
          vitalityUpdated = true;
        }
        if (actor?.isOwner) {
          // midiVitalityUpdatePending: the vitality item's update does the wounded check
          const mergedOptions = foundry.utils.mergeObject(calcDamageOptions ?? {}, updateOptions ?? {}, { inplace: false }) as Record<string, unknown>;
          if (vitalityUpdated) mergedOptions.midiVitalityUpdatePending = true;
          const hookOptions = withDamageOrigin((calcDamageOptions ?? {}) as Record<string, unknown>, true);
          if (await applyStoredHP(actor, newHP - oldHP, updates as Record<string, unknown>, hookOptions, mergedOptions)) {
            if (undoItem) updateDamageCardDisplay(html, actorUuid, undoItem, false);
            updateHPStatusHeader(html, actorUuid, false);
            await syncFailedDeathSaves(actor, newDeathFailures, oldDeathFailures);
          }
        }
        ev.stopPropagation();
      }
    })();
  });

  button = html.querySelector<HTMLButtonElement>("#all-apply");
  button?.addEventListener("click", (ev) => {
    (async () => {
      const undoFlag = message.flags?.[MODULE_ID]?.undoDamage ?? foundry.utils.getProperty(message, "flags.midi-qol.undoDamage") as StoredUndoEntry[];
      const undoDamageData = recoverUndoListFromFlag(message, undoFlag);
      if (undoDamageData) for (let { actorUuid, newHP, newTempHP, newTempMax, oldHP, oldTempMax, oldDeathFailures, newDeathFailures, options: calcDamageOptions, updateOptions } of undoDamageData) {
        if (!actorUuid) continue;
        let actor = fromActorUuid(actorUuid);
        const applyButton = html.querySelector<HTMLButtonElement>(`#apply-${actorUuid.replaceAll(".", "")}`);
        applyButton?.children[0].classList.add("midi-qol-disable-damage-button");
        applyButton?.children[0].classList.remove("midi-qol-enable-damage-button");
        const reverseButton = html.querySelector<HTMLButtonElement>(`#reverse-${actorUuid.replaceAll(".", "")}`);
        reverseButton?.children[0].classList.remove("midi-qol-disable-damage-button");
        reverseButton?.children[0].classList.add("midi-qol-enable-damage-button");
        log(`Setting HP to ${newTempHP} and ${newHP} ${actor?.name} ${actorUuid}`);
        const update = { "system.attributes.hp.temp": newTempHP ?? 0, "system.attributes.hp.value": newHP ?? 0 } as Actor.UpdateData;
        if (newTempMax! - oldTempMax!) update["system.attributes.hp.tempmax"] = newTempMax;
        if (newDeathFailures !== undefined) update["system.attributes.death.failure"] = newDeathFailures;
        // dnd5e's amount is the damage applied: the HP lost going from oldHP to newHP
        const amount = (oldHP ?? 0) - (newHP ?? 0);
        const applyItem = undoDamageData.find(d => d.actorUuid === actorUuid);
        const vitalityItem = getVitalityItem(actor);
        let vitalityUpdated = false;
        if (vitalityItem && applyItem?.newVitalitySpent !== undefined) {
          // @ts-expect-error item update for uses.spent
          await vitalityItem.update({ "system.uses.spent": applyItem.newVitalitySpent });
          vitalityUpdated = true;
        }
        // midiVitalityUpdatePending: the vitality item's update does the wounded check
        const options = foundry.utils.mergeObject(calcDamageOptions ?? {}, updateOptions ?? {}, { inplace: false }) as any;
        // The card's vitality is set here: the vitality overflow handling must not add to it
        if (vitalityUpdated) options.midiVitalityUpdatePending = options.midiVitalityHandled = true;
        if (actor?.isOwner && await applyStoredHP(actor, amount, update as Record<string, unknown>, withDamageOrigin(options as Record<string, unknown>), options)) {
          if (applyItem) updateDamageCardDisplay(html, actorUuid, applyItem, true);
          updateHPStatusHeader(html, actorUuid, true);
          await syncFailedDeathSaves(actor, oldDeathFailures, newDeathFailures);
        }
        ev.stopPropagation();
      }
    })();
  })

  const undoFlag = message.flags?.[MODULE_ID]?.undoDamage ?? foundry.utils.getProperty(message, "flags.midi-qol.undoDamage") as StoredUndoEntry[];
  const undoDamageData = recoverUndoListFromFlag(message, undoFlag);
  undoDamageData?.forEach((undoEntry) => {
    const { actorUuid, oldTempHP, oldHP, oldTempMax, newHP, newTempHP, newTempMax, damages: rawDamageDetail, options: calcDamageOptions, updateOptions, oldVitalitySpent, newVitalitySpent, oldDeathFailures, newDeathFailures } = undoEntry;
    // A multiplier the GM picks recalculates the damage as rolled with the target's options (saves, ignores, damage
    // reduction), the multiplier replaced
    const withMultiplier = (multiplier: number): DamageApplicationOptions => ({ ...copyDamageOptions(calcDamageOptions), ...(updateOptions ?? {}), multiplier });
    if (!actorUuid) return;
    let button = html.querySelector<HTMLButtonElement>(`#reverse-${actorUuid.replaceAll(".", "")}`);
    button?.addEventListener("click", (ev) => {
      (ev.currentTarget as HTMLElement)?.children[0].classList.add("midi-qol-disable-damage-button");
      (ev.currentTarget as HTMLElement)?.children[0].classList.remove("midi-qol-enable-damage-button");
      const otherButton = html.querySelector<HTMLButtonElement>(`#apply-${actorUuid.replaceAll(".", "")}`);
      otherButton?.children[0].classList.remove("midi-qol-disable-damage-button");
      otherButton?.children[0].classList.add("midi-qol-enable-damage-button");
      const multiplierSelect = html.querySelector<HTMLSelectElement>(`#dmg-multiplier-${actorUuid.replaceAll(".", "")}`);
      if (multiplierSelect) multiplierSelect.value = "calc";
      (async () => {
        let actor = fromActorUuid(actorUuid);
        log(`Setting HP back to ${oldTempHP} and ${oldHP} ${actor?.name} ${actorUuid}`);
        const amount = newHP - oldHP;
        const updates: Actor.UpdateData =
        {
          //@ts-expect-error no dnd5e-types
          "system.attributes.hp.temp": oldTempHP ?? 0,
          "system.attributes.hp.value": oldHP ?? 0
        };
        if (newTempMax! - oldTempMax!) updates["system.attributes.hp.tempmax"] = oldTempMax;
        if (undoEntry.oldDeathFailures !== undefined) updates["system.attributes.death.failure"] = undoEntry.oldDeathFailures;
        const vitalityItem = getVitalityItem(actor);
        let vitalityUpdated = false;
        if (vitalityItem && oldVitalitySpent !== undefined) {
          // @ts-expect-error item update for uses.spent
          await vitalityItem.update({ "system.uses.spent": oldVitalitySpent });
          vitalityUpdated = true;
        }
        if (actor?.isOwner) {
          // midiVitalityUpdatePending: the vitality item's update does the wounded check
          const options = foundry.utils.mergeObject(calcDamageOptions ?? {}, updateOptions ?? {}, { inplace: false }) as Record<string, unknown>;
          if (vitalityUpdated) options.midiVitalityUpdatePending = true;
          const hookOptions = withDamageOrigin((calcDamageOptions ?? {}) as Record<string, unknown>, true);
          if (await applyStoredHP(actor, amount, updates as Record<string, unknown>, hookOptions, options)) {
            updateDamageCardDisplay(html, actorUuid, undoEntry, false);
            updateHPStatusHeader(html, actorUuid, false);
            await syncFailedDeathSaves(actor, undoEntry.newDeathFailures, undoEntry.oldDeathFailures);
          }
        }
        ev.stopPropagation();
      })();
    });

    button = html.querySelector<HTMLButtonElement>(`#apply-${actorUuid.replaceAll(".", "")}`);
    button?.addEventListener("click", (ev) => {
      (ev.currentTarget as HTMLElement)?.children[0].classList.add("midi-qol-disable-damage-button");
      (ev.currentTarget as HTMLElement)?.children[0].classList.remove("midi-qol-enable-damage-button");
      const otherButton = html.querySelector<HTMLButtonElement>(`#reverse-${actorUuid.replaceAll(".", "")}`);
      otherButton?.children[0].classList.remove("midi-qol-disable-damage-button");
      otherButton?.children[0].classList.add("midi-qol-enable-damage-button");
      const multiplierSelect = html.querySelector<HTMLSelectElement>(`#dmg-multiplier-${actorUuid.replaceAll(".", "")}`);
      let multiplierString = multiplierSelect?.value;
      const mults: Record<string, number> = { "-1": -1, "x1": 1, "x0.25": 0.25, "x0.5": 0.5, "x2": 2 };

      (async () => {
        let actor = fromActorUuid(actorUuid);
        if (multiplierString === "calc") {
          // "=": the stored HP values, as reverse applies the old ones. dnd5e's amount is the damage applied: the HP lost going from oldHP to newHP
          const amount = (oldHP ?? 0) - (newHP ?? 0);
          const updates: Actor.UpdateData = {
            //@ts-expect-error no dnd5e-types
            "system.attributes.hp.temp": newTempHP ?? 0,
            "system.attributes.hp.value": newHP ?? 0
          };
          if (newTempMax! - oldTempMax!) updates["system.attributes.hp.tempmax"] = newTempMax;
          if (newDeathFailures !== undefined) updates["system.attributes.death.failure"] = newDeathFailures;
          const vitalityItem = getVitalityItem(actor);
          let vitalityUpdated = false;
          if (vitalityItem && newVitalitySpent !== undefined) {
            // @ts-expect-error item update for uses.spent
            await vitalityItem.update({ "system.uses.spent": newVitalitySpent });
            vitalityUpdated = true;
          }
          // midiVitalityUpdatePending: the vitality item's update does the wounded check
          const options = foundry.utils.mergeObject(calcDamageOptions ?? {}, updateOptions ?? {}, { inplace: false }) as any;
          // The card's vitality is set here: the vitality overflow handling must not add to it
          if (vitalityUpdated) options.midiVitalityUpdatePending = options.midiVitalityHandled = true;
          if (actor?.isOwner && await applyStoredHP(actor, amount, updates as Record<string, unknown>, withDamageOrigin(options as Record<string, unknown>), options)) {
              updateDamageCardDisplay(html, actorUuid, undoEntry, true);
              updateHPStatusHeader(html, actorUuid, true);
            await syncFailedDeathSaves(actor, oldDeathFailures, newDeathFailures);
          }
        } else {
          const applyOptions: DamageApplicationOptions = withMultiplier(mults[multiplierString ?? "x1"] ?? 1);

          // @ts-expect-error no dnd5e types
          const preApplyHP = actor?.system.attributes.hp.value ?? 0;
          // @ts-expect-error no dnd5e types
          const preApplyTempHP = actor?.system.attributes.hp.temp ?? 0;

          // Vitality and maximum damage are applied separately from HP
          const hpDamageDetail = rawDamageDetail?.filter(d => d.type !== "vitality" && d.type !== "maximum") ?? [];

          const calculatedDamages: DamageDescription[] = foundry.utils.deepClone(actor?.calculateDamage(hpDamageDetail, applyOptions) || []);
          let totalMultipliedHpDamage = 0;
          for (const dmg of calculatedDamages) {
            if (dmg.type !== "temphp" && !["midi-none", "none", "vitality"].includes(dmg.type)) {
              totalMultipliedHpDamage += dmg.value;
            }
          }
          totalMultipliedHpDamage = Math.trunc(totalMultipliedHpDamage);

          const multiplier = mults[multiplierString ?? "x1"] ?? 1;
          let multipliedVitalityDamage = 0;
          let multipliedTempMaxDamage = 0;
          for (const d of rawDamageDetail ?? []) {
            if (d.type === "vitality") {
              multipliedVitalityDamage += d.value * multiplier;
            } else if (d.type === "maximum") {
              multipliedTempMaxDamage += d.value * multiplier;
            }
          }
          multipliedVitalityDamage = Math.trunc(multipliedVitalityDamage);
          multipliedTempMaxDamage = Math.trunc(multipliedTempMaxDamage);

          const vitalityItem = getVitalityItem(actor);
          const { spent: currentSpent, max: maxUses } = vitalityUses(vitalityItem);
          let newSpent = currentSpent;

          if (vitalityItem) {
            // Direct vitality damage first (negative heals), then the HP overflow
            if (multipliedVitalityDamage > 0) {
              newSpent = Math.min(maxUses, currentSpent + multipliedVitalityDamage);
            } else if (multipliedVitalityDamage < 0) {
              newSpent = Math.max(0, currentSpent + multipliedVitalityDamage);
            }

            if (totalMultipliedHpDamage > 0) {
              const tempAbsorbed = Math.min(preApplyTempHP, totalMultipliedHpDamage);
              const hpAbsorbed = Math.min(preApplyHP, totalMultipliedHpDamage - tempAbsorbed);
              const overflowDamage = totalMultipliedHpDamage - tempAbsorbed - hpAbsorbed;
              if (overflowDamage > 0) {
                newSpent = Math.min(maxUses, newSpent + overflowDamage);
              }
            } else if (totalMultipliedHpDamage < 0) {
              // Healing restores vitality first, then HP
              const healingAmount = Math.abs(totalMultipliedHpDamage);
              const vitalityMissing = newSpent;
              const vitalityRestored = Math.min(vitalityMissing, healingAmount);

              if (vitalityRestored > 0) {
                newSpent = newSpent - vitalityRestored;

                // The multiplier scaled down to the healing left for HP
                const remainingHealing = healingAmount - vitalityRestored;
                if (remainingHealing > 0) {
                  const scaleFactor = remainingHealing / healingAmount;
                  applyOptions.multiplier = (applyOptions.multiplier ?? 1) * scaleFactor;
                } else {
                  applyOptions.multiplier = 0;
                }
              }
            }
          }

          // Death save failures, as when the damage was first applied; the card's undo restores them
          const tempLost = Math.min(preApplyTempHP, Math.max(0, totalMultipliedHpDamage));
          const deathFailures = actor ? deathFailuresFromDamage(actor, {
            amount: totalMultipliedHpDamage, deltaTemp: tempLost, deltaHP: Math.min(preApplyHP, Math.max(0, totalMultipliedHpDamage) - tempLost),
            critical: false, vitality: !!vitalityItem   // the stored entry does not say whether the hit was critical
          }) : undefined;

          if (!actor) return;
          // Vitality is updated here, not by the damage hook
          applyOptions.midiVitalityHandled = true;
          const vitalityChanges = !!vitalityItem && newSpent !== currentSpent;
          // One update: the death save failures and the max HP reduction (from the stored value, as dnd5e) with the HP
          const updates: Record<string, unknown> = {};
          if (deathFailures) updates["system.attributes.death.failure"] = deathFailures.to;
          if (multipliedTempMaxDamage !== 0) {
            // @ts-expect-error no dnd5e types
            updates["system.attributes.hp.tempmax"] = (actor.system._source?.attributes?.hp?.tempmax ?? 0) - multipliedTempMaxDamage;
          }
          const forwarded: Record<string, unknown> = { ...(updateOptions ?? {}) };
          // The vitality item's update does the wounded check
          if (vitalityChanges) forwarded.midiVitalityUpdatePending = true;
          let applied = false;
          afterDamageApplied(applyOptions as unknown as Record<string, unknown>, async () => { applied = true; });
          await applyDamageWithOptions(actor, hpDamageDetail, { updateOptions: forwarded, updates }, applyOptions as unknown as Record<string, unknown>);
          if (!applied) return;
          if (deathFailures) {
            undoEntry.oldDeathFailures ??= deathFailures.from;
            undoEntry.newDeathFailures = deathFailures.to;
            await syncFailedDeathSaves(actor, deathFailures.from, deathFailures.to);
          }
          if (vitalityChanges) {
            // @ts-expect-error item update for uses.spent
            await vitalityItem.update({ "system.uses.spent": newSpent });
          }

          updateDamageCardDisplay(html, actorUuid, undoEntry, true);
          updateHPStatusHeader(html, actorUuid, true);
        }
      })();
    });

    // A multiplier change previews the damage
    const displayUuidForSelect = actorUuid.replaceAll(".", "");
    const multiplierSelect = html.querySelector<HTMLSelectElement>(`#dmg-multiplier-${displayUuidForSelect}`);
    multiplierSelect?.addEventListener("change", async (ev) => {
      const actor = fromActorUuid(actorUuid);
      if (!actor) return;

      const multiplierString = (ev.target as HTMLSelectElement).value;
      const mults: Record<string, number> = { "-1": -1, "x1": 1, "x0.25": 0.25, "x0.5": 0.5, "x2": 2 };
      const displayUuid = actorUuid.replaceAll(".", "");

      // @ts-expect-error no dnd5e types
      const currentHP = actor.system.attributes.hp.value ?? 0;
      // @ts-expect-error no dnd5e types
      const currentTempHP = actor.system.attributes.hp.temp ?? 0;
      // @ts-expect-error no dnd5e types
      const maxHP = actor.system.attributes.hp.max ?? 0;

      // "=" is what was applied (an older card kept only the raw damage); another multiplier recalculates as Apply will
      const calculatedDamages: DamageDescription[] = multiplierString === "calc" && !undoEntry.damageMods ? undoEntry.calculatedDamages
        : foundry.utils.deepClone(actor.calculateDamage(rawDamageDetail, multiplierString === "calc" ? copyDamageOptions(calcDamageOptions) : withMultiplier(mults[multiplierString ?? "x1"] ?? 1)) || []);

      // Truncated towards 0, as damage is applied; vitality and maximum are shown separately
      let totalDamage = 0;
      let tempHpDamage = 0;
      let multipliedVitalityDamage = 0;
      let multipliedTempMaxDamage = 0;
      for (const dmg of calculatedDamages) {
        if (dmg.type === "temphp") {
          tempHpDamage += dmg.value;
        } else if (dmg.type === "vitality") {
          multipliedVitalityDamage += dmg.value;
        } else if (dmg.type === "maximum") {
          multipliedTempMaxDamage += dmg.value;
        } else if (!["midi-none", "none"].includes(dmg.type)) {
          totalDamage += dmg.value;
        }
      }
      totalDamage = Math.trunc(totalDamage);
      tempHpDamage = Math.trunc(tempHpDamage);
      multipliedVitalityDamage = Math.trunc(multipliedVitalityDamage);
      multipliedTempMaxDamage = Math.trunc(multipliedTempMaxDamage);

      let newTempHP = currentTempHP;
      let newHP = currentHP;
      const isHealing = totalDamage < 0;

      if (tempHpDamage > 0) {
        newTempHP = Math.max(currentTempHP, tempHpDamage);
      }

      if (isHealing) {
        let healingRemaining = Math.abs(totalDamage);
        // Vitality is restored first: the vitality display below corrects newHP
        newHP = Math.min(maxHP, currentHP + healingRemaining);
      } else {
        let remainingDamage = totalDamage;
        if (currentTempHP > 0 && remainingDamage > 0) {
          const tempAbsorbed = Math.min(currentTempHP, remainingDamage);
          newTempHP = currentTempHP - tempAbsorbed;
          remainingDamage -= tempAbsorbed;
        }
        newHP = Math.max(0, currentHP - remainingDamage);
      }

      const totalSpan = html.querySelector<HTMLSpanElement>(`#dmg-total-${displayUuid}`);
      const tempSpan = html.querySelector<HTMLSpanElement>(`#dmg-temp-${displayUuid}`);
      const hpSpan = html.querySelector<HTMLSpanElement>(`#dmg-hp-${displayUuid}`);
      const noChangeSpan = html.querySelector<HTMLSpanElement>(`#dmg-nochange-${displayUuid}`);
      const tempMaxSpan = html.querySelector<HTMLSpanElement>(`#dmg-tempmax-${displayUuid}`);

      // @ts-expect-error no dnd5e types
      const currentTempMax = actor.system.attributes.hp.tempmax ?? 0;
      const newTempMax = currentTempMax - multipliedTempMaxDamage;
      const tempMaxChanged = multipliedTempMaxDamage !== 0;

      const vitalityItem = getVitalityItem(actor);
      let currentVitality = 0;
      if (vitalityItem) {
        const { spent: currentSpent, max: maxUses } = vitalityUses(vitalityItem);
        currentVitality = maxUses - currentSpent;
      }

      // Shown at most what HP, temp HP and vitality can absorb
      const maxAbsorbable = currentTempHP + currentHP + currentVitality;
      const cappedDamage = isHealing ? Math.abs(totalDamage) : Math.min(Math.abs(totalDamage), maxAbsorbable);
      const absTotalDamage = Math.trunc(cappedDamage);

      const hpChanged = newHP !== currentHP;
      const tempHpChanged = newTempHP !== currentTempHP;
      // The total shows even at 0 HP (the damage goes to vitality)
      const hasDamageToApply = absTotalDamage > 0;
      const noChange = !hpChanged && !tempHpChanged && !hasDamageToApply && !tempMaxChanged;

      if (totalSpan) {
        totalSpan.classList.toggle("midi-qol-dmg-hidden", !hasDamageToApply);
        totalSpan.classList.toggle("midi-qol-dmg-healing", isHealing);
        // The children, never the parent's textContent: that would discard .dmg-total-sign/.dmg-total-value, which
        // updateDamageCardDisplay writes only if present, freezing the total.
        const signSpan = totalSpan.querySelector<HTMLSpanElement>(".dmg-total-sign");
        if (signSpan) signSpan.textContent = isHealing ? "+" : "-";
        const valueSpan = totalSpan.querySelector<HTMLSpanElement>(".dmg-total-value");
        if (valueSpan) valueSpan.textContent = String(absTotalDamage);
      }

      if (tempSpan) {
        tempSpan.classList.toggle("midi-qol-dmg-hidden", !tempHpChanged);
        tempSpan.classList.toggle("midi-qol-dmg-healing", newTempHP > currentTempHP);
        const tempOld = tempSpan.querySelector<HTMLSpanElement>(".dmg-temp-old");
        const tempNew = tempSpan.querySelector<HTMLSpanElement>(".dmg-temp-new");
        if (tempOld) tempOld.textContent = String(Math.trunc(currentTempHP));
        if (tempNew) tempNew.textContent = String(Math.trunc(newTempHP));
      }

      if (hpSpan) {
        hpSpan.classList.toggle("midi-qol-dmg-hidden", !hpChanged);
        hpSpan.classList.toggle("midi-qol-dmg-healing", isHealing);
        const hpOld = hpSpan.querySelector<HTMLSpanElement>(".dmg-hp-old");
        const hpNew = hpSpan.querySelector<HTMLSpanElement>(".dmg-hp-new");
        if (hpOld) hpOld.textContent = String(Math.trunc(currentHP));
        if (hpNew) hpNew.textContent = String(Math.trunc(newHP));
      }

      if (tempMaxSpan) {
        tempMaxSpan.classList.toggle("midi-qol-dmg-hidden", !tempMaxChanged);
        const tmOld = tempMaxSpan.querySelector<HTMLSpanElement>(".dmg-tempmax-old");
        const tmNew = tempMaxSpan.querySelector<HTMLSpanElement>(".dmg-tempmax-new");
        if (tmOld) tmOld.textContent = String(Math.trunc(currentTempMax));
        if (tmNew) tmNew.textContent = String(Math.trunc(newTempMax));
      }

      if (noChangeSpan) {
        noChangeSpan.classList.toggle("midi-qol-dmg-hidden", !noChange);
      }

      const vitalitySpan = html.querySelector<HTMLSpanElement>(`#dmg-vitality-${displayUuid}`);
      const directVitalitySpan = html.querySelector<HTMLSpanElement>(`#dmg-vit-direct-${displayUuid}`);
      const maxVitality = vitalityUses(vitalityItem).max;
      if (vitalityItem) {
        let newVitality = currentVitality;

        // Direct vitality damage first (negative heals)
        if (multipliedVitalityDamage > 0) {
          newVitality = Math.max(0, currentVitality - multipliedVitalityDamage);
        } else if (multipliedVitalityDamage < 0) {
          newVitality = Math.min(maxVitality, currentVitality - multipliedVitalityDamage);
        }

        if (isHealing) {
          // Healing restores vitality first, then HP
          const healingAmount = Math.abs(totalDamage);
          const vitalityMissing = maxVitality - newVitality;
          const vitalityRestored = Math.min(vitalityMissing, healingAmount);
          newVitality = newVitality + vitalityRestored;
          const remainingHealing = healingAmount - vitalityRestored;
          newHP = Math.min(maxHP, currentHP + remainingHealing);
        } else if (newHP <= 0 && totalDamage > 0) {
          // Overflow past 0 HP to vitality
          const tempAbsorbed = Math.min(currentTempHP, totalDamage);
          const hpAbsorbed = Math.min(currentHP, totalDamage - tempAbsorbed);
          const overflowDamage = totalDamage - tempAbsorbed - hpAbsorbed;
          if (overflowDamage > 0) {
            newVitality = Math.max(0, newVitality - overflowDamage);
          }
        }

        const vitalityChanged = newVitality !== currentVitality;
        const vitalityIncrease = newVitality > currentVitality;

        if (directVitalitySpan) {
          const hasDirectVitality = multipliedVitalityDamage !== 0;
          const directVitalityIsHealing = multipliedVitalityDamage < 0;
          directVitalitySpan.classList.toggle("midi-qol-dmg-hidden", !hasDirectVitality);
          directVitalitySpan.classList.toggle("midi-qol-dmg-healing", directVitalityIsHealing);
          const signSpan = directVitalitySpan.querySelector<HTMLSpanElement>(".dmg-vit-sign");
          if (signSpan) signSpan.textContent = directVitalityIsHealing ? "+" : "-";
          const valueSpan = directVitalitySpan.querySelector<HTMLSpanElement>(".dmg-vit-value");
          if (valueSpan) valueSpan.textContent = String(Math.abs(multipliedVitalityDamage));
        }

        if (vitalitySpan) {
          vitalitySpan.classList.toggle("midi-qol-dmg-hidden", !vitalityChanged);
          vitalitySpan.classList.toggle("midi-qol-dmg-healing", vitalityIncrease);

          const vitOld = vitalitySpan.querySelector<HTMLSpanElement>(".dmg-vit-old");
          const vitNew = vitalitySpan.querySelector<HTMLSpanElement>(".dmg-vit-new");
          if (vitOld) vitOld.textContent = String(Math.trunc(currentVitality));
          if (vitNew) vitNew.textContent = String(Math.trunc(newVitality));
        }

        // HP after the vitality restored
        if (isHealing && hpSpan) {
          const hpNew = hpSpan.querySelector<HTMLSpanElement>(".dmg-hp-new");
          if (hpNew) hpNew.textContent = String(Math.trunc(newHP));
          const hpChangedAfterVitality = newHP !== currentHP;
          hpSpan.classList.toggle("midi-qol-dmg-hidden", !hpChangedAfterVitality);
        }
      } else {
        if (vitalitySpan) vitalitySpan.classList.add("midi-qol-dmg-hidden");
        if (directVitalitySpan) directVitalitySpan.classList.add("midi-qol-dmg-hidden");
      }
    });

    // A token image: click selects and pans to the token, right-click opens the actor sheet
    const allTokenImgs = html.querySelectorAll<HTMLImageElement>(`img.midi-qol-target-name`);
    allTokenImgs.forEach((img) => {
      const parent = img.closest(".midi-qol-tooltip");
      if (!parent) return;
      const hasOurElements = parent.querySelector(`#dmg-total-${actorUuid.replaceAll(".", "")}`);
      if (!hasOurElements) return;

      img.addEventListener("click", (ev) => {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const tokenId = img.id;
        const token = canvas.tokens?.get(tokenId);
        if (token) {
          token.control({ releaseOthers: !ev.shiftKey });
          const center = token.center;
          canvas.animatePan({ x: center.x, y: center.y });
        }
      }, { capture: true });

      img.addEventListener("contextmenu", (ev) => {
        ev.preventDefault();
        ev.stopImmediatePropagation();
        const actor = fromActorUuid(actorUuid);
        if (actor) {
          actor.sheet?.render(true);
        }
      }, { capture: true });
    });
  })

  return true;
}

async function _moveToken(data: { tokenUuid: string, newCenter: { x: number, y: number, elevation?: number, level?: string }, options?: MoveTokenOptions }): Promise<any> {
  const tokenDocument = fromUuidSync(data.tokenUuid) as TokenDocument.Implementation | undefined;
  if (!tokenDocument || !canvas.grid || !tokenDocument.object) {
    const message = `moveToken | token not found or canvas not ready: ${data.tokenUuid}`;
    error(message);
    TroubleShooter.recordError(new Error("moveToken failed"), message);
    return;
  }
  const targetToken = tokenDocument.object;
  const { animate = true, teleport = false, ignoreWalls = false, ignoreTokens = false, autoRotate = true } = data.options ?? {};
  // Snapped as the token snaps: an even-sized token's centre is a grid corner, not a square's centre
  const snapped = tokenDocument.getSnappedPosition({ x: data.newCenter.x - targetToken.w / 2, y: data.newCenter.y - targetToken.h / 2 });
  const newPosition: Record<string, any> = { x: snapped.x, y: snapped.y };
  if (data.newCenter.elevation !== undefined) newPosition.elevation = data.newCenter.elevation;
  if (data.newCenter.level) newPosition.level = data.newCenter.level;
  // teleport uses dnd5e's "blink" action (as its Teleport activity does); walls and tokens are ignored below. Otherwise
  // midi's "forced" action: moved without its own movement (no cost, never provokes), as dnd5e's fall and CAT's catForce
  const action = teleport ? "blink" : (data.options?.action ?? "forced");
  const waypoint = { ...newPosition, action, snapped: true };
  const moveOptions: Record<string, any> = { constrainOptions: { ignoreWalls: teleport || ignoreWalls, ignoreCost: true, ignoreTokens: teleport || ignoreTokens }, autoRotate };
  // Use animate: false for instant moves — this skips Foundry's #onUpdateAnimation entirely,
  // avoiding a Foundry core crash when the animation path is empty (e.g. movement fully blocked)
  if (teleport || !animate) moveOptions.animate = false;
  return tokenDocument.move(waypoint, moveOptions);
}


/** dnd5e's applyDamage on an actor the asking user can't change (a door trap) */
async function _applyDamageToActor(data: { actorUuid: string, damages: { value: number, type: string }[] }): Promise<void> {
  const actor = fromActorUuid(data.actorUuid);
  await (actor as unknown as { applyDamage?(d: object[]): Promise<unknown> } | null)?.applyDamage?.(data.damages);
}

/** Several tokens of one scene moved in one update (a grappler and the creature it drags: interactions/grapple.ts) */
async function _moveTokensTogether(data: { sceneUuid: string, instructions: Record<string, object>, options?: object }): Promise<Record<string, boolean> | undefined> {
  const scene = fromUuidSync(data.sceneUuid) as Scene.Implementation | null;
  if (!scene) return undefined;
  return (scene as unknown as { moveTokens(instructions: object, options?: object): Promise<Record<string, boolean>> }).moveTokens(data.instructions, data.options ?? {});
}

async function _moveTokenAwayFromPoint(data: { targetUuid: string, point: { x: number, y: number }, distance: number, options?: MoveTokenOptions }): Promise<void> {
  const targetToken = tokenOf(tokenFor(data.targetUuid));
  const targetTokenDocument = tokenFor(targetToken);
  if (!canvas || !canvas.dimensions || !canvas.grid || !targetToken || !data.point || !targetTokenDocument?.uuid) {
    const message = `moveTokenAwayFromPoint | token not found or canvas not ready: ${data.targetUuid}`;
    error(message);
    TroubleShooter.recordError(new Error("moveTokenAwayFromPoint failed"), message);
    return;
  }
  const ray = new foundry.canvas.geometry.Ray(data.point, tokenSourceCenter(targetToken));
  const pixelDistance = data.distance / canvas.dimensions.distance * canvas.dimensions.size;
  const newCenter = ray.project(1 + pixelDistance / ray.distance);
  await _moveToken({ tokenUuid: targetTokenDocument.uuid, newCenter, options: data.options });
}

async function _teleportToken(data: { tokenUuid: string, destination: TeleportTokenDestination }): Promise<void> {
  const originToken = fromUuidSync(data.tokenUuid) as TokenDocument.Implementation | undefined;
  if (!originToken?.object || !canvas.grid) {
    const message = `teleportToken | token not found or canvas not ready: ${data.tokenUuid}`;
    error(message);
    TroubleShooter.recordError(new Error("teleportToken failed"), message);
    return;
  }
  const dest = data.destination;
  const originScene = originToken.parent;
  if (!originScene) {
    const message = `teleportToken | token has no parent scene: ${data.tokenUuid}`;
    error(message);
    TroubleShooter.recordError(new Error("teleportToken failed"), message);
    return;
  }
  const destScene = dest.sceneUuid ? fromUuidSync(dest.sceneUuid) as Scene.Implementation | undefined : originScene;
  if (!destScene) {
    const message = `teleportToken | destination scene not found: ${dest.sceneUuid}`;
    error(message);
    TroubleShooter.recordError(new Error("teleportToken failed"), message);
    return;
  }
  const sameScene = !dest.sceneUuid || destScene.id === originScene.id;
  if (sameScene) {
    await _moveToken({ tokenUuid: data.tokenUuid, newCenter: { x: dest.x, y: dest.y, elevation: dest.elevation }, options: { teleport: true } });
    return;
  }
  // Cross-scene: the steps of Foundry's TeleportTokenRegionBehaviorType._teleportToken, whose API needs a destination
  // region, not coordinates. Review on Foundry upgrades (client-esm/data/region-behaviors/teleport-token.mjs).
  const targetToken = originToken.object;
  const snappedCenter = canvas.grid.getSnappedPoint({ x: dest.x, y: dest.y }, { mode: CONST.GRID_SNAPPING_MODES.CENTER });
  const topLeft = { x: snappedCenter.x - targetToken.w / 2, y: snappedCenter.y - targetToken.h / 2 };
  const tokenData = originToken.toObject();
  tokenData._id = foundry.utils.randomID();
  tokenData.x = topLeft.x;
  tokenData.y = topLeft.y;
  if (dest.elevation !== undefined) tokenData.elevation = dest.elevation;
  if (!tokenData.actorLink) {
    repointCopiedDependentsSource(tokenData.delta, `${destScene.uuid}.Token.${tokenData._id}.Actor.${tokenData.actorId}`,
      path => !!actorEmbeddedByPath(originToken.actor, path));
  }
  const newToken = await TokenDocument.implementation.create(tokenData, { parent: destScene, keepId: true });
  if (!newToken) {
    const message = `teleportToken | failed to create token on destination scene: ${destScene.uuid}`;
    error(message);
    TroubleShooter.recordError(new Error("teleportToken failed"), message);
    return;
  }
  for (const combat of game.combats ?? []) {
    const toUpdate: { _id: string, sceneId: string, tokenId: string }[] = [];
    for (const combatant of combat.combatants) {
      if (combatant.sceneId === originScene.id && combatant.tokenId === originToken.id) {
        toUpdate.push({ _id: combatant.id!, sceneId: destScene.id!, tokenId: newToken.id! });
      }
    }
    if (toUpdate.length) await combat.updateEmbeddedDocuments("Combatant", toUpdate);
  }
  await originToken.delete();
  // Pull the owning user to the destination scene
  const ownerUser = game.users?.find(u => u.active && !u.isGM && u.character?.id === originToken.actorId);
  if (ownerUser && ownerUser.viewedScene === originScene.id) {
    (game.socket as any).emit("pullToScene", destScene.id, ownerUser.id);
  }
}

/**
 * An action save on the player's client: confirm using the action, then roll. Asked through the request core
 * (ACTION_SAVE_REQUEST): its dialog closes when the request is answered for the player (a GM, the time-out), and a
 * confirmation after that is dropped.
 */
export async function rollActionSave(data: { actorUuid: string; effectName: string; saveDetails: SaveDetails; displayOptions: object }, request?: IncomingRequest) {
  const { DialogV2 } = foundry.applications.api;
  const actor = fromActorUuid(data.actorUuid);
  // The inbox (the hub, while it runs): roll (a mode) or decline there
  const mode = await askRollInline(request, `${actor?.name ?? ""}: ${data.effectName}`, { hint: i18n("midi-qol.Inbox.ActionSave"), decline: true });
  if (mode === "settled" || mode === "none") return undefined;
  if (mode !== "dialog") {
    if (request && (request.settledHow || !await request.claim())) return undefined;
    return rollAbility({ saveDetails: data.saveDetails, displayOptions: { ...data.displayOptions, fastForward: true, inboxMode: mode } });
  }
  const confirmed = await DialogV2.confirm({
    window: { title: `${actor?.name ?? ""}: ${data.effectName}` },
    content: `<p>${actor?.name} &mdash; use your action to roll against ${data.effectName}?</p>`,
    rejectClose: false,
    render: (_event: Event, dialog: foundry.applications.api.DialogV2) => { request?.onSettled(() => { void dialog.close(); }); }
  });
  if (!confirmed) return undefined;
  if (request && (request.settledHow || !await request.claim())) return undefined;
  return rollAbility({ saveDetails: data.saveDetails, displayOptions: data.displayOptions });
}

type SerializedDamageOptions = Omit<DamageApplicationOptions, "downgrade" | "ignore"> & {
  downgrade?: true | string[];
  ignore?: true | {
    immunity: true | string[];
    resistance: true | string[];
    vulnerability: true | string[];
    modification: true | string[];
    superSaver?: true | string[];
    semiSuperSaver?: true | string[];
    saved?: true | string[];
    DR?: string[];
  };
};

export interface SerializedDamageListEntry extends Omit<DamageListEntry, "options" | "calculatedDamages" | "damages" | "damageDetail" | "rawDamageDetail" | "calcDamageOptions" | "damageDetails" | "healingAdjustedTotalDamage"> {
  calculatedDamages: DamageDescriptionObject[];
  damages: DamageDescriptionObject[];
  options: SerializedDamageOptions;
}

/** Older cards: midi's names for the record, per-category copies, and damageDetail the raw list */
interface LegacySerializedDamageListEntry extends Omit<SerializedDamageListEntry, "calculatedDamages" | "damages" | "options"> {
  damageDetail: DamageDescriptionObject[];
  rawDamageDetail?: DamageDescriptionObject[];
  calcDamageOptions: SerializedDamageOptions;
  damageDetails?: Record<string, DamageDescriptionObject[]>;
}
/**
 * The members of a damage-list entry stored on `flags.midi-qol.undoDamage` (narrower than the socket payload), for
 * both the projection and its types: a member not listed is a compile error. To store another field, add it here.
 */
const PERSISTED_UNDO_FIELDS = ["actorUuid", "targetUuid", "wasHit",
  "oldHP", "newHP", "oldTempHP", "newTempHP", "oldTempMax", "newTempMax",
  "oldVitality", "newVitality", "oldVitalitySpent", "newVitalitySpent",
  "oldDeathFailures", "newDeathFailures", "hpDamage"] as const;

/** `flags.midi-qol.damageRecord`, written on damage cards for a later format change; not read (each entry's format is detected) */
export const DAMAGE_RECORD_VERSION = 3;

/** Members carried verbatim; those below need their encoding changed and are handled explicitly. */
type PersistedUndoFields = Pick<DamageListEntry, typeof PERSISTED_UNDO_FIELDS[number]>;

/**
 * The decisions taken when the damage was applied, which the card needs beyond its entries to be drawn from data.
 * Stored, so a later settings change doesn't restyle an old card.
 */
export interface DamageCardOptions {
  /** Players are shown the card, through the player view */
  playerView: boolean;
  doHits: boolean;
  autoApplyDamage: string;
  forceApply: boolean;
  showNPC: boolean;
  playerButtons?: boolean;
}

/**
 * What is written to `flags.midi-qol.undoDamage`: the target's calculated damage (what was applied), its options and
 * HP before and after. Its raw damage is one of the card's `flags.midi-qol.rawDamage` lists (`rawIndex`), stored once.
 */
export interface PersistedUndoEntry extends PersistedUndoFields {
  calculatedDamages: DamageDescriptionObject[];
  rawIndex: number;
  options: SerializedDamageOptions;
  updateOptions: any;
}

/** An entry on an older card: the raw list, with the tooltip's labels and totals beside it */
interface LegacyPersistedUndoEntry extends Omit<PersistedUndoEntry, "calculatedDamages" | "rawIndex" | "options"> {
  damageDetail: DamageDescriptionObject[];
  rawDamageDetail?: DamageDescriptionObject[];
  calcDamageOptions: SerializedDamageOptions;
  damageMods?: DamageModDisplay[];
  totalDamage?: number;
  rawTotalDamage?: number;
}

/** What a card's `flags.midi-qol.undoDamage` holds, by when it was written */
export type StoredUndoEntry = PersistedUndoEntry | LegacyPersistedUndoEntry | LegacySerializedDamageListEntry;

/** A stored entry with its Sets and DamageDescriptions rehydrated, and the figures worked out from them. */
export type RecoveredUndoEntry = Omit<PersistedUndoEntry, "calculatedDamages" | "options" | "rawIndex"> & {
  calculatedDamages: DamageDescription[];
  damages: DamageDescription[];
  options: DamageListEntry["options"];
  /** Older cards */
  damageMods?: DamageModDisplay[];
  totalDamage: number;
  rawTotalDamage: number;
};

/** `options.midi` outputs: midi's dnd5e.preApplyDamage handler rewrites them on every replay, so they aren't stored. */
const RECOMPUTED_MIDI_OPTIONS = ["updates", "amount"];

/** `options.midi` members the message already has: not stored, put back by recoverUndoListFromFlag. */
const DUPLICATED_MIDI_OPTIONS = ["targetUuid", "sourceActorUuid"];

/**
 * The `options` scopes stored: midi's and dnd5e's DamageApplicationOptions. Other modules' (RPG Damage Numbers'
 * `RPGDN`) are display state for a card already drawn.
 */
const PERSISTED_DAMAGE_OPTIONS = ["midi", "ignore", "downgrade", "invertHealing", "multiplier",
  "midiIgnoreComputed", "ignoreTarget"];

/** For storage on the card: the socket serialiser's output, less what the flag doesn't need (never re-encoded). */
export function prepareDamageListForFlag(damageList: DamageListEntry[]): { undoDamage: PersistedUndoEntry[], rawDamage: DamageDescriptionObject[][] } {
  const rawDamage: DamageDescriptionObject[][] = [];
  const rawKeys: string[] = [];
  const undoDamage = prepareDamageListToJSON(damageList).map(entry => {
    const kept = Object.fromEntries(PERSISTED_UNDO_FIELDS
      .filter(field => entry[field] !== undefined)
      .map(field => [field, entry[field]])) as PersistedUndoFields;
    const { midi, ...otherOptions } = entry.options ?? {};
    const keptOptions = Object.fromEntries(Object.entries(otherOptions)
      .filter(([key]) => PERSISTED_DAMAGE_OPTIONS.includes(key)));
    // Targets usually share their raw damage: each distinct list once
    const rawKey = JSON.stringify(entry.damages ?? []);
    let rawIndex = rawKeys.indexOf(rawKey);
    if (rawIndex < 0) { rawIndex = rawKeys.push(rawKey) - 1; rawDamage.push(entry.damages ?? []); }
    return {
      ...kept,
      calculatedDamages: entry.calculatedDamages,
      rawIndex,
      options: midi
        ? {
          ...keptOptions,
          midi: Object.fromEntries(Object.entries(midi).filter(([key]) =>
            !RECOMPUTED_MIDI_OPTIONS.includes(key) && !DUPLICATED_MIDI_OPTIONS.includes(key)))
        } as SerializedDamageOptions
        : keptOptions as SerializedDamageOptions,
      updateOptions: entry.updateOptions
    };
  });
  return { undoDamage, rawDamage };
}

/** Build a damage card's context from the message. Shared by card creation and the sub-type render. */
export async function buildDamageCardContext(
  message: ChatMessage.Implementation,
  card: DamageCardOptions,
  asPlayer: boolean
): Promise<{
  damageApplied: string;
  damageWasApplied: boolean;
  damageList: DamageListContextEntry[];
  needsButtonAll: boolean;
  showNPC: boolean;
  playerButtons?: boolean;
}> {
  const flags: any = message.flags?.[MODULE_ID];
  const damageList = recoverUndoListFromFlag(message, flags?.undoDamage ?? []) as unknown as DamageListEntry[];
  // Must match what card creation computes: it decides which of apply/undo is the live button.
  const damageWasApplied = card.doHits
    && (["yes", "yesCard", "yesCardMisses"].includes(card.autoApplyDamage) || card.forceApply);
  const templateData = {
    damageWasApplied,
    damageApplied: damageWasApplied ? i18n("midi-qol.HPUpdated")
      : card.autoApplyDamage === "yesCardNPC" ? i18n("midi-qol.HPNPCUpdated") : i18n("midi-qol.HPNotUpdated"),
    damageList: [] as DamageListContextEntry[],
    needsButtonAll: damageList.length > 1,
    showNPC: asPlayer ? card.showNPC : true,
    playerButtons: card.playerButtons
  };
  // createPromises false: this builds the display only, it must never re-apply damage
  await prepareDamageListItems(
    { damageList, autoApplyDamage: card.autoApplyDamage, forceApply: card.forceApply, updateOptions: {} },
    templateData, [], false, templateData.showNPC, card.doHits, true);
  if (asPlayer) templateData.playerButtons = !!card.playerButtons && templateData.damageList.some(listItem => listItem.isCharacter);
  return templateData;
}

/** A use's damage as applied: the entries of its damage cards (shown or hidden), found from its usage card */
export function useDamageList(useCardId: string): RecoveredUndoEntry[] {
  return messagesFrom(useCardId, DAMAGE_MESSAGE_TYPE).flatMap(message => recoverUndoListFromFlag(message, message.flags?.[MODULE_ID]?.undoDamage ?? []));
}

/**
 * Recovers stored entries with the socket path's decoding; older messages' full socket shape works too. Puts back the
 * DUPLICATED_MIDI_OPTIONS the flag doesn't carry (midi's dnd5e.preApplyDamage handler reads `midi.sourceActorUuid`),
 * only where absent.
 */
function recoverUndoListFromFlag(message: ChatMessage.Implementation,
  damageList: StoredUndoEntry[]): RecoveredUndoEntry[] {
  const flags = message?.flags?.[MODULE_ID];
  const sourceActorUuid = flags?.actorUuid;
  const rawDamage = (flags?.rawDamage ?? []) as DamageDescriptionObject[][];
  return (damageList ?? []).map(stored => {
    // Each entry says which format it is in: a copied entry may sit on a card without the record's flags
    const isRecord = "calculatedDamages" in stored;
    let serialized: SerializedDamageListEntry;
    if (isRecord) {
      const { rawIndex, ...persisted } = stored as PersistedUndoEntry;
      // No raw list on this card: the recovery falls back to the calculated damage
      serialized = { ...persisted, damages: rawDamage[rawIndex ?? 0] } as SerializedDamageListEntry;
    } else {
      // An older card: its damageDetail is the raw list
      const { damageDetail, rawDamageDetail, calcDamageOptions, damageDetails: _copies, ...legacy } = stored as LegacySerializedDamageListEntry;
      serialized = { ...legacy, calculatedDamages: damageDetail, damages: rawDamageDetail ?? damageDetail, options: calcDamageOptions } as SerializedDamageListEntry;
    }
    const [entry] = recoverDamageListFromJSON([serialized]);
    const midi = entry.options?.midi;
    if (midi) {
      midi.targetUuid ??= entry.targetUuid;
      if (sourceActorUuid) midi.sourceActorUuid ??= sourceActorUuid;
    }
    const totalDamage = isRecord || entry.totalDamage === undefined ? appliedTotal(entry.calculatedDamages) : entry.totalDamage;
    const rawTotalDamage = isRecord || entry.rawTotalDamage === undefined ? rawTotal(entry.damages) : entry.rawTotalDamage;
    return { ...entry, totalDamage, rawTotalDamage };
  });
}

/** The damage card's total: the calculated damage, without temp HP and the HP pools */
function appliedTotal(damageDetail: DamageDescription[]): number {
  return Math.abs(Math.trunc(damageDetail.reduce((acc, d) => acc + (!["temphp", "midi-none", "vitality", "maximum"].includes(d.type) ? d.value : 0), 0)));
}

/** The damage as rolled, healing and vitality included */
function rawTotal(rawDamageDetail: DamageDescription[]): number {
  const { amount, healing, vitality } = calculateDamageAmounts(rawDamageDetail);
  return amount + healing + vitality;
}

export function prepareDamageListToJSON(damageList: DamageListEntry[]): SerializedDamageListEntry[] {
  // The clone has none of an entry's deprecated accessors (not enumerable)
  return foundry.utils.deepClone(damageList).map(({ options, calculatedDamages, damages, ...entry }) => {
    const { downgrade, ignore } = options;
    let newIgnore: true | Record<string, true | string[]> | undefined;
    if (ignore === true) newIgnore = ignore;
    else if (ignore) {
      newIgnore = {};
      for (const [key, value] of Object.entries(ignore)) {
        if (value instanceof Set) newIgnore[key] = Array.from(value);
        else if (value) newIgnore[key] = value;
      }
    }
    return {
      ...entry,
      options: {
        ...options,
        downgrade: downgrade instanceof Set ? Array.from(downgrade) : downgrade,
        ignore: newIgnore as SerializedDamageOptions["ignore"]
      },
      calculatedDamages: prepareDamageDetailToJSON(calculatedDamages),
      damages: prepareDamageDetailToJSON(damages)
    };
  });
}

function prepareDamageDetailToJSON(damageDetail?: DamageDescription[]): DamageDescriptionObject[] {
  return (damageDetail ?? []).map(d => ({ ...d, properties: Array.from(d.properties ?? []) }));
}

function recoverDamageListFromJSON(damageList: SerializedDamageListEntry[]): DamageListEntry[] {
  return foundry.utils.deepClone(damageList).map(({ options, calculatedDamages, damages, ...entry }) => {
    const { downgrade, ignore } = options;
    let newIgnore: true | Record<string, true | Set<string>> | undefined;
    if (ignore === true) newIgnore = ignore;
    else if (ignore) {
      newIgnore = {};
      for (const [key, value] of Object.entries(ignore)) {
        if (value instanceof Array) newIgnore[key] = new Set(value);
        else if (value) newIgnore[key] = value;
      }
    }
    const recoveredCalculated = recoverDamageDetailFromJSON(calculatedDamages);
    return withDeprecatedDamageFields({
      ...entry,
      options: {
        ...options,
        downgrade: downgrade instanceof Array ? new Set(downgrade) : downgrade,
        ignore: newIgnore as DamageListEntry["options"]["ignore"]
      } as DamageListEntry["options"],
      calculatedDamages: recoveredCalculated,
      damages: damages ? recoverDamageDetailFromJSON(damages) : recoveredCalculated
    });
  });
}

function recoverDamageDetailFromJSON(damageDetail?: DamageDescriptionObject[]): DamageDescription[] {
  return (damageDetail ?? []).map(d => ({ ...d, properties: new Set(d.properties) }));
}


async function _midiRegionTriggerActivity(data: {
  activityUuid: string;
  targetUuids: string[];
  castLevel: number;
  sourceActorUuid: string;
}) {
  const { MidiRegionActivityBehaviorType } = await import("./regionBehaviors/MidiRegionActivityBehaviorType.js");
  return MidiRegionActivityBehaviorType._executeTriggerActivity(data);
}

/**
 * A player's round advance, redone by the GM so the auto initiative reroll is rolled once, by the GM, inside the round
 * update. Only when the player could have advanced the combat themselves.
 */
async function _advanceCombatRound(this: { socketdata?: { userId?: string } }, data: { combatUuid: string, changed: { round: number, turn?: number | null }, options?: object }) {
  const combat = fromUuidSync(data.combatUuid) as Combat.Implementation | null;
  const user = game.users?.get(this?.socketdata?.userId ?? "");
  if (!combat || !user || (combat.round ?? 0) >= data.changed.round) return;
  if (!combat.combatant?.testUserPermission(user, "OWNER")) return;
  return combat.update(data.changed, data.options);
}

// Updating a region and creating its behaviours need scene write permission players lack: one round trip for a
// player-cast region spell (Spirit Guardians). Called through MidiActivityMixin's writeRegion(), which skips the socket
// for a caller with permission.
// The region was just created on the caller's client, and its create broadcast may arrive after this message (socket
// events are in order per connection, so it will): poll briefly.
async function _setupRegion(data: { regionUuid: string; update?: any; behaviors?: any[] }) {
  let regionDoc = fromUuidSync(data.regionUuid) as RegionDocument.Implementation | null;
  const deadline = Date.now() + 2000;
  while (!regionDoc && Date.now() < deadline) {
    await new Promise(r => setTimeout(r, 25));
    regionDoc = fromUuidSync(data.regionUuid) as RegionDocument.Implementation | null;
  }
  if (!regionDoc) {
    error(`midi-qol | setupRegion: region ${data.regionUuid} not found within 2s`);
    return;
  }
  if (data.update && Object.keys(data.update).length > 0) {
    await regionDoc.update(data.update);
  }
  if (data.behaviors?.length) {
    return regionDoc.createEmbeddedDocuments("RegionBehavior", data.behaviors as any);
  }
}
