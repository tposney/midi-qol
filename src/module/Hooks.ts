import { tokenFor, tokenOf } from "./lib/tokenResolver.js";
import { raiseCreatureCue } from "./lib/cues.js";
import { largestReductionOnly } from "../rules/maxDRValue.js";
import { chackFlanking as checkFlanking, updateFlankingHighlight } from "../rules/flanking/marking.js";
import { saveOutcomeOverride } from "./services/outcomeRules/service.js";
import { registerDamageCalculationStep, runDamageCalculation } from "./steps/damageCalculation.js";
import { deprecation } from "./lib/compatLine.js";
import { afterDamageApplied, calculatedDamageTypes, consumeDamageApplication, runAfterDamageApplied, stampDamageApplication } from "./damage/application.js";
import { applyDamageModifierStage } from "./services/damageModifiers/service.js";
import { warn, error, debug, i18n, debugEnabled, log, GameSystemConfig, MODULE_ID, getStaticID, MIDI_IMPLYING_STATUSES } from "../midi-qol.js";
import { excludeRegionSourceEffect, moveRegionsOnTurnChange } from "./regionBehaviors/MidiRegionActivityBehaviorType.js";
import { colorChatMessageHandler, nsaMessageHandler, hideStuffHandler, hideRollUpdate, hideRollRender, checkOverTimeSaves } from "./chatMessageHandling.js";
import { preferredActiveGM, processUndoDamageCard, timedAwaitExecuteAsGM, whisperRollToPlayer } from "./GMAction.js";
import { registerOrphanAnimations } from "./lib/orphanAnimations.js";
import { addViewAsPlayerOption } from "./ChatClasses/DamageCardMessage.js";
import { damageActiveHas, untargetDeadTokens, untargetAllTokens, midiCustomEffect, removeReactionUsed, removeBonusActionUsed, expireRollEffect, removeActionUsed, setupOptionalBonusResets, clearUpdatesCache, expireEffects, processConcentrationRequestMessage, doConcentrationCheck, completeActivityUse, isAutoFastForward, areMidiKeysPressed, throttledScrollBottom, getVitalityItem, resolveItemMacro, resolveActivityMacro, doSyncRoll, getAppliedEffects, getTokenPerimeterPolygon, closestPointOnPerimeter, measurePointDistance, onUserManualTarget, toggleStatus, videoThumbnail } from "./utils.js";
import { releaseForcedNormalKeys } from "./lib/rollKeys.js";
import { computeAdvantageFlagsSync } from "./lib/RollModifierTracker.js";
import { configSettings, dragDropTargeting } from "./settings.js";
import { checkWounded, checkDeleteTemplate, preUpdateItemActorOnUseMacro, zeroHPExpiry, incapacitatedExpiry, deathSaveHook } from "./patching.js";
import { TroubleShooter } from "./apps/TroubleShooter.js";
import { Workflow } from "./Workflow.js";
import { ActorOnUseMacrosConfig } from "./apps/ActorOnUseMacroConfig.js";
import { preActivityConsumptionHook, activityConsumptionHook, midiTemplateFlags, isTemplateRegion, templateElevation, clampTemplateElevation, attachedRegionBand } from "./activities/activityHelpers.js";
import { ItemOnUseMacrosConfig } from "./apps/ItemOnUseMacrosConfig.js";
import { Activity, DamageApplicationOptions, DamageDescription } from "../globals.js";
import { registerStanchHooks } from "./lib/stanch.js";
import { MidiDependentsRegistry, repointCopiedDependents, tokenHasDependents } from "./lib/MidiDependentsRegistry.js";

export var concentrationCheckItemDisplayName = "Concentration Check";

export let readyHooks = async () => {
  Hooks.on("moveToken", (tokenDocument: TokenDocument.Implementation, movement, operation, user: User.Implementation) => {
    if (!user.isSelf) return;
    const actor = tokenDocument.actor;
    const expiredEffects = actor?.effects.filter(ef => {
      const specialDuration = ef.flags?.dae?.specialDuration;
      return !ef.disabled && !!specialDuration?.includes("isMoved");
    }) ?? [];
    if (expiredEffects.length > 0) expireEffects(actor!, expiredEffects, { "expiry-reason": "midi-qol:isMoved" });

  });

  Hooks.on("targetToken", foundry.utils.debounce(checkFlanking, 150));
  Hooks.on("targetToken", (user, token, targeted) => onUserManualTarget(user));

  const debouncedFlankingHighlight = foundry.utils.debounce(updateFlankingHighlight, 150);
  Hooks.on("controlToken", debouncedFlankingHighlight);
  Hooks.on("targetToken", debouncedFlankingHighlight);
  Hooks.on("refreshToken", debouncedFlankingHighlight);

  // v14 fires deleteRegion for a template, never deleteMeasuredTemplate
  Hooks.on("deleteRegion", async (regionDoc, options, userId) => {
    if (!isTemplateRegion(regionDoc)) return;
    await checkDeleteTemplate(regionDoc, options, userId);
  });


  // A condition gained (or switched back on) may incapacitate: the Incapacitated special duration
  Hooks.on("createActiveEffect", effect => {
    if (game.user?.isActiveGM && effect.parent instanceof Actor && effect.statuses.size) void incapacitatedExpiry(effect.parent);
  });
  Hooks.on("updateActiveEffect", (effect, changes) => {
    if (game.user?.isActiveGM && effect.parent instanceof Actor && effect.statuses.size && (changes as { disabled?: boolean }).disabled === false) void incapacitatedExpiry(effect.parent);
  });

  // Zero HP expiry and concentration; wounded/dead is patching.ts's _onUpdate wrapper
  Hooks.on("updateActor", async (actor, update, options: any, user) => {
    if (user !== game.user?.id) return;
    const hpUpdate = foundry.utils.getProperty(update, "system.attributes.hp.value");
    const temphpUpdate = foundry.utils.getProperty(update, "system.attributes.hp.temp");
    if (hpUpdate !== undefined || temphpUpdate !== undefined) {
      await zeroHPExpiry(actor, update, options, user);
      await incapacitatedExpiry(actor);
      // @ts-expect-error no dnd5e-types
      if (actor.system.attributes.hp.value <= 0 && configSettings.removeConcentration) {
        // @ts-expect-error no dnd5e-types
        await actor.endConcentration();
      }
      return;
    }
  });

  // Wounded/dead when the vitality item's uses change
  Hooks.on("updateItem", async (item, update, options, userId) => {
    if (userId !== game.user?.id) return;
    const spentUpdate = foundry.utils.getProperty(update, "system.uses.spent") as number | undefined;
    if (spentUpdate === undefined) return;

    const actor = item.actor;
    if (!actor) return;

    const vitalityItem = getVitalityItem(actor);
    if (!vitalityItem || vitalityItem.id !== item.id) return;

    // @ts-expect-error uses exists on items with uses
    const maxUses = item.system.uses?.max ?? 0;
    const newVitality = maxUses - spentUpdate;

    await checkWounded(actor, {}, {} as any, userId, newVitality);
  });

  // A direct HP edit never overflows into vitality: the value is clamped before it gets here. Only damage application
  // (GMAction.ts, actor.applyDamage()) has a damage amount to overflow.
  Hooks.on("preUpdateActor", (actor, changes, options: any, userId) => {
    consumeDamageApplication(changes, options);
    if (userId !== game.user?.id) return true;

    const shouldCheckTempHP = configSettings.tempHPDamageConcentrationCheck;
    const relevantHpChange = changes.system?.attributes?.hp;

    const isHpChangeInvalid =
      relevantHpChange &&
      !("value" in relevantHpChange) &&
      (!shouldCheckTempHP || !("temp" in relevantHpChange));

    if (
      isHpChangeInvalid ||
      // @ts-expect-error no dnd5e-types
      !actor.concentration.effects.size ||
      configSettings.doConcentrationCheck === "none" ||
      game.settings.get("dnd5e", "disableConcentration") ||
      options.noConcentrationCheck ||
      options.dnd5e?.concentrationCheck === false
    ) {
      options.noConcentrationCheck = true;
      foundry.utils.setProperty(options, "dnd5e.concentrationCheck", false);
      return true;
    }

    const hpUpdate = relevantHpChange?.value;
    const tempHpUpdate = relevantHpChange?.temp;
    //@ts-expect-error no dnd5e-types
    const hpDamage = (hpUpdate !== undefined) ? actor.system.attributes.hp.value - hpUpdate : 0;
    //@ts-expect-error no dnd5e-types
    const tempHPDamage = (tempHpUpdate !== undefined) ? actor.system.attributes.hp.temp - tempHpUpdate : 0;
    const totalDamage = tempHPDamage + hpDamage;
    if (hpDamage <= 0 && !configSettings.tempHPDamageConcentrationCheck) {
      options.noConcentrationCheck = true;
      foundry.utils.setProperty(options, "dnd5e.concentrationCheck", false);
      return true;
    }
    const isConcentrationCheck = (hpDamage > 0 || (tempHPDamage > 0 && configSettings.tempHPDamageConcentrationCheck));
    foundry.utils.setProperty(options, "dnd5e.concentrationCheck", isConcentrationCheck);
    try {
      if (configSettings.doConcentrationCheck === "item" && isConcentrationCheck) {
        //@ts-expect-error no dnd5e-types
        const concentrationDc = actor.getConcentrationDC(totalDamage);
        doConcentrationCheck(actor, concentrationDc);
      }
    } catch (err) {
      error("Error in preUpdateActor", err);
    } finally {
      return true;
    }
  })

  Hooks.on("preDeleteActiveEffect", deleteStatusWithCarriers);

  // Concentration ends with its last dependent; a transform ends with its effect
  Hooks.on("deleteActiveEffect", (deletedEffect, options: any, user) => {
    if (options.undo) return;
    if (debugEnabled > 0) console.warn("deleteActiveEffect", deletedEffect, options, user);
    if (!preferredActiveGM()?.isSelf) return;
    if (!(deletedEffect.parent instanceof CONFIG.Actor.documentClass)) return;
    if (debugEnabled > 0) warn("deleteActiveEffectHook", deletedEffect, deletedEffect.parent.name, options);
    async function changeFunc() {
      try {
        let origin = fromUuidSync(deletedEffect.origin as any, { strict: false });
        if (origin instanceof ActiveEffect && !options.noConcentrationCheck && configSettings.removeConcentrationEffects !== "none") {
          // @ts-expect-error no dnd5e-types
          if (origin.statuses?.has(CONFIG.specialStatusEffects.CONCENTRATING) && origin.getDependents()?.length === 0) {
            if ((origin?.duration?.remaining ?? 1) > 0) { // an expired origin is DAE's to remove
              await origin.delete();
            }
          }
        }
        // transformedActorUuids are the original (pre-transform) actors: revert whatever form each has now. Not while
        // the parent actor is being deleted (revertOriginalForm deletes the form, cascading to its effects).
        let transformedActorUuids = foundry.utils.getProperty(deletedEffect, "flags.midi-qol.transformedActorUuids") as string[];
        const parentActor = deletedEffect.parent as Actor.Implementation;
        const parentStillExists = parentActor?.id && (parentActor.isToken
          ? canvas.scene?.tokens?.get(parentActor.token?.id ?? "")
          : game.actors?.get(parentActor.id));
        if (transformedActorUuids && transformedActorUuids.length > 0 && parentStillExists) {
          for (let uuid of transformedActorUuids) {
            let originalActor = await fromUuid(uuid) as Actor.Implementation;
            if (!originalActor) continue;
            const actorsToRevert: Actor.Implementation[] = [];
            for (const a of game.actors ?? []) {
              //@ts-expect-error isPolymorphed - dnd5e property
              if (a.isPolymorphed && a.getFlag("dnd5e", "originalActor") === originalActor.id) {
                actorsToRevert.push(a);
              }
            }
            // Unlinked forms
            if (canvas.ready) {
              for (const token of canvas.scene?.tokens ?? []) {
                //@ts-expect-error isPolymorphed - dnd5e property
                if (token.actor?.isPolymorphed
                  && token.actor?.getFlag("dnd5e", "originalActor") === originalActor.id
                  && !actorsToRevert.some(a => a.id === token.actor!.id)) {
                  actorsToRevert.push(token.actor);
                }
              }
            }
            for (const polyActor of actorsToRevert) {
              try {
                //@ts-expect-error no dnd5e-types
                await polyActor.revertOriginalForm({});
              } catch (err) {
                console.error("Error reverting actor to original form", polyActor, err);
              }
            }
            // transformInto() copied concentration to the form, so the original still has its own
            if (actorsToRevert.length > 0) {
              const restoredActor = await fromUuid(uuid) as Actor.Implementation;
              if (restoredActor) {
                const remainingConcentration = restoredActor.effects.filter(ef =>
                  // @ts-expect-error no dnd5e-types
                  ef.statuses?.has(CONFIG.specialStatusEffects.CONCENTRATING)
                );
                for (const ce of remainingConcentration) {
                  // @ts-expect-error extra option silliness
                  await ce.delete({ noConcentrationCheck: true });
                }
              }
            }
          }
        }
        return true;
      } catch (err) {
        console.warn("Error in deleteActiveEffect", err, deletedEffect, options);
        return true;
      }
    }
    return changeFunc();
  })

  // Deleted documents take their MidiDependentsRegistry dependents with them
  Hooks.on("deleteActor", (deletedActor: Actor.Implementation, options: any, user) => {
    if (!preferredActiveGM()?.isSelf) return;
    if (options.undo) return;
    if (deletedActor.uuid) MidiDependentsRegistry.deleteDependents(deletedActor.uuid);
  });

  // Animations left by deleted documents (lib/orphanAnimations.ts)
  registerOrphanAnimations();

  Hooks.on("deleteItem", (deletedItem: Item.Implementation, options: any, user) => {
    if (!preferredActiveGM()?.isSelf) return;
    if (options.undo) return;
    if (deletedItem.uuid) MidiDependentsRegistry.deleteDependents(deletedItem.uuid);
  });

  Hooks.on("deleteAmbientLight", (deletedLight: any, options: any, user) => {
    if (!preferredActiveGM()?.isSelf) return;
    if (options.undo) return;
    MidiDependentsRegistry.deleteDependents(deletedLight.uuid);
  });

  Hooks.on("deleteToken", (deletedToken: any, options: any, user) => {
    if (!preferredActiveGM()?.isSelf) return;
    if (options.undo) return;
    MidiDependentsRegistry.deleteDependents(deletedToken.uuid);
  });

  const deletePlaceableDependents = (uuid: string | null, options: object) => {
    if (!preferredActiveGM()?.isSelf || (options as { undo?: boolean }).undo || !uuid) return;
    MidiDependentsRegistry.deleteDependents(uuid);
  };
  Hooks.on("deleteTile", (tile, options) => deletePlaceableDependents(tile.uuid, options));
  Hooks.on("deleteWall", (wall, options) => deletePlaceableDependents(wall.uuid, options));

  // Template regions are checkDeleteTemplate's (it also cascades under the MeasuredTemplate uuid)
  Hooks.on("deleteRegion", (deletedRegion: any, options: any, user) => {
    if (!preferredActiveGM()?.isSelf) return;
    if (options.undo) return;
    if (isTemplateRegion(deletedRegion)) return;
    MidiDependentsRegistry.deleteDependents(deletedRegion.uuid);
  });

  // A pasted, teleported or duplicated token, actor or scene keeps its embedded ids: re-point dependentOn flags that
  // still point into the original.
  Hooks.on("createToken", (token: TokenDocument.Implementation, options, userId: string) => {
    if (userId === game.user?.id && tokenHasDependents(token)) repointCopiedDependents(token.actor);
  });
  Hooks.on("createActor", (actor: Actor.Implementation, options, userId: string) => {
    if (userId === game.user?.id) repointCopiedDependents(actor);
  });
  Hooks.on("createScene", (scene: Scene.Implementation, options, userId: string) => {
    if (userId !== game.user?.id) return;
    for (const token of scene.tokens) if (tokenHasDependents(token)) repointCopiedDependents(token.actor);
  });

  Hooks.on("dnd5e.restCompleted", restManager);
  Hooks.on("dnd5e.preActivityConsumption", preActivityConsumptionHook);
  Hooks.on("dnd5e.activityConsumption", activityConsumptionHook);
  Hooks.on("dnd5e.rollDeathSave", deathSaveHook);
}

export async function restManager(actor: Actor.Implementation, result: { longRest: boolean; newDay: boolean }) {
  if (!actor || !result)
    return;
  const specialDuration = (effect): string[] | undefined => { return foundry.utils.getProperty(effect, "flags.dae.specialDuration") as string[] };
  const effectsToExpire = (actorRef) => {
    // the reaction/bonus action markers are removed below, through the actor's effect queue
    const markers = [getStaticID("reaction"), getStaticID("bonusaction")];
    const effects = actorRef.appliedEffects.filter(effect => !markers.includes(effect.id));
    const validEffects = effects.filter(effect => (specialDuration(effect) ?? []).length > 0);
    return {
      newDay: validEffects.filter(ef => result.newDay && specialDuration(ef)?.includes(`newDay`)),
      longRest: validEffects.filter(ef => result.longRest && specialDuration(ef)?.includes(`longRest`) && !specialDuration(ef)?.includes(`newDay`)),
      shortRest: validEffects.filter(ef => specialDuration(ef)?.includes(`shortRest`) && !specialDuration(ef)?.includes(`newDay`)),
    }
  }
  const myExpiredEffects = effectsToExpire(actor);
  if (result.longRest && myExpiredEffects.longRest.length) await expireEffects(actor, myExpiredEffects.longRest, { "expiry-reason": "midi-qol:longRest" });
  if (result.longRest && myExpiredEffects.shortRest.length) await expireEffects(actor, myExpiredEffects.shortRest, { "expiry-reason": "midi-qol:shortRest" });
  if (!result.longRest && myExpiredEffects.shortRest.length) await expireEffects(actor, myExpiredEffects.shortRest, { "expiry-reason": "midi-qol:shortRest" });
  if (result.newDay && myExpiredEffects.newDay.length) await expireEffects(actor, myExpiredEffects.newDay, { "expiry-reason": "midi-qol:newDay" });
  if (foundry.utils.getProperty(actor, "flags.midi-qol.actions.reactionsReset") !== "never") await removeReactionUsed(actor, true);
  if (foundry.utils.getProperty(actor, "flags.midi-qol.actions.bonusActionsReset") !== "never") {
    await removeActionUsed(actor, true);
    await removeBonusActionUsed(actor, true);
  }
}

/**
 * Applies a replacement effect: "statusId" or "effectUuid", optionally "|overlay"; or a macro: "function.name",
 * "Macro.name", "ItemMacro", "ItemMacro.itemNameOrUuid", "ActivityMacro", "ActivityMacro.uuid".
 */
export async function applyReplacementEffect(actor: Actor.Implementation, effectSpec: string, effect?: ActiveEffect.Implementation): Promise<void> {
  const parts = effectSpec.split("|");
  const effectIdOrUuid = parts[0].trim();
  let overlay = false;

  for (let i = 1; i < parts.length; i++) {
    const param = parts[i].trim().toLowerCase();
    if (param === "overlay" || param === "overlay=true") {
      overlay = true;
    } else if (param === "overlay=false") {
      overlay = false;
    }
  }

  if (effectIdOrUuid.startsWith("function.") || effectIdOrUuid.startsWith("Macro.") ||
    effectIdOrUuid.startsWith("ItemMacro") || effectIdOrUuid.startsWith("ActivityMacro")) {
    await executeMacroSpec(effectIdOrUuid, actor, effect);
  } else {
    const statusEffect = CONFIG.statusEffects.find(se => se.id === effectIdOrUuid);
    if (statusEffect) {
      await toggleStatus(actor, effectIdOrUuid, { active: true, overlay });
    } else {
      const sourceEffect = await fromUuid(effectIdOrUuid) as ActiveEffect.Implementation | undefined;
      if (sourceEffect) {
        const effectData = sourceEffect.toObject();
        if (overlay) {
          foundry.utils.setProperty(effectData, "flags.core.overlay", true);
        }
        await actor.createEmbeddedDocuments("ActiveEffect", [effectData]);
      }
    }
  }
}

async function executeMacroSpec(macroSpec: string, actor: Actor.Implementation, effect?: ActiveEffect.Implementation): Promise<any> {
  let macro: Macro.Implementation | undefined;
  let macroItem: Item.Implementation | undefined;
  let macroActivity: Activity | undefined;

  let originItem: Item.Implementation | undefined;
  let originActivity: Activity | undefined;
  if (effect?.origin) {
    const origin = await fromUuid(effect.origin);
    if (origin instanceof Item) {
      originItem = origin;
      // @ts-expect-error no dnd5e-types
      originActivity = origin.system.activities?.contents[0];
    } else if ((origin as any)?.item) {
      originActivity = origin as unknown as Activity;
      originItem = (origin as any).item;
    }
  }

  try {
    if (macroSpec.startsWith("function.")) {
      const funcName = macroSpec.replace("function.", "").trim();
      macro = DAE.createSyntheticMacro(
        `return await ${funcName}({ speaker, actor, token, character, item, args, scope })`,
        "replacement effect function call"
      );
      macroItem = originItem;
    } else if (macroSpec.startsWith("Macro.")) {
      const macroName = macroSpec.replace("Macro.", "").trim();
      macro = await DAE.resolveWorldMacro(macroName);
      if (!macro) {
        warn(`applyReplacementEffect | Could not find macro ${macroName}`);
        return;
      }
      if (macro.type === "chat") {
        macro.execute();
        return;
      }
      macroItem = originItem;
    } else if (macroSpec.startsWith("ItemMacro")) {
      const resolved = await resolveItemMacro(macroSpec, { actor, originItem });
      if (resolved) {
        macroItem = resolved.item;
        macro = DAE.createSyntheticMacro(resolved.macroData.command as string, String(resolved.macroData.name));
      } else if (effect) {
        const itemData = DAE.getEffectItemData(effect);
        if (itemData) {
          macroItem = itemData as unknown as Item.Implementation;
          const command = DAE.getItemMacroCommand(itemData);
          if (command) macro = DAE.createSyntheticMacro(command);
        }
      }
      if (!macro) {
        warn(`applyReplacementEffect | Could not resolve ItemMacro: ${macroSpec}`);
        return;
      }
    } else if (macroSpec.startsWith("ActivityMacro")) {
      const resolved = await resolveActivityMacro(macroSpec, { originItem, originActivity });
      if (!resolved) {
        warn(`applyReplacementEffect | Could not resolve ActivityMacro: ${macroSpec}`);
        return;
      }
      macroItem = resolved.item;
      macroActivity = resolved.activity;
      macro = resolved.macro;
    }

    if (!macro?.command) return;

    const token = tokenOf(tokenFor(actor));
    const args = [{ actor, token, effect, item: macroItem, activity: macroActivity, reason: "replacementEffect" }];
    const scope: Macro.UnknownScope = { actor, token, effect, item: macroItem, activity: macroActivity, args };

    return macro.execute(scope);
  } catch (err) {
    TroubleShooter.recordError(err, "executeMacroSpec: Error evaluating macro");
    error("Error evaluating replacement effect macro", err);
  }
}

export function initHooks() {
  registerStanchHooks();
  Hooks.on("getChatMessageContextOptions", addViewAsPlayerOption);
  if (debugEnabled > 0) warn("Init Hooks processing");
  Hooks.on("preCreateChatMessage", (message, data, options, user) => {
    if (debugEnabled > 1) debug("preCreateChatMessage entering", message, data, options, user)
    nsaMessageHandler(message, data, options, user);
    checkOverTimeSaves(message, data, options, user);
    whisperRollToPlayer(message);
    return true;
  });

  Hooks.on("updateChatMessage", (message, update, options, user) => {
    Workflow.dropReadOnlyCopy(message.uuid);
    hideRollUpdate(message, update, options, user);
    if (!update.content) return;
    const updateChatMessageStart = Date.now();
    if (message.content && (ui.chat?.isAtBottom)) {
      throttledScrollBottom();
    }
    if (debugEnabled > 1) debug("updateChatMessage processing time", Date.now() - updateChatMessageStart);
  });


  Hooks.on("combatTurnChange", moveRegionsOnTurnChange);
  // A roll a player left unmade stops being shown as waited for when its card goes. Not on a turn change: like a
  // save with no time-out, the use can still be completed, so its badge stays
  Hooks.on("deleteChatMessage", (message: ChatMessage.Implementation) => Workflow.endRollWaits(workflow => workflow.itemCardUuid === message.uuid));

  Hooks.on("updateCombat", (combat, data, options, user) => {
    if (data.round === undefined && data.turn === undefined) return;
    untargetAllTokens(combat);
    untargetDeadTokens();
  });

  Hooks.on("renderChatMessageHTML", (message, html, data) => {
    if (debugEnabled > 1) debug("render message hook ", message.id, message, html, data);
    processUndoDamageCard(message, html, data);
    resolveTokenThumbnails(html);
    colorChatMessageHandler(message, html, data);
    hideRollRender(message, html, data);
    hideStuffHandler(message, html, data);
    processConcentrationRequestMessage(message, html, data);
  });

  /** A still frame for an animated token's <img>: the card carries the video path; game.video.thumbs caches it. */
  async function resolveTokenThumbnails(html: HTMLElement) {
    for (const img of Array.from(html.querySelectorAll<HTMLImageElement>("img[data-midi-video-src]"))) {
      const src = img.dataset.midiVideoSrc;
      if (!src) continue;
      try {
        const thumb = await videoThumbnail(src);
        if (thumb) img.src = thumb;
      } catch (err) {
        // the placeholder portrait stays
        if (debugEnabled > 0) warn("Could not create a token thumbnail for", src, err);
      }
    }
  }

  Hooks.on("deleteChatMessage", (message, options, user) => {
    Workflow.deleteWorkflow(message.uuid);
    Workflow.dropReadOnlyCopy(message.uuid);
    clearUpdatesCache(message.uuid);
  });


  Hooks.on("midi-qol.RollComplete", async (workflow) => {
    if (debugEnabled > 1) debug("Finished the roll", workflow.activity?.uuid, workflow.id)
  });

  Hooks.on("applyActiveEffect", midiCustomEffect);
  Hooks.on("preCreateActiveEffect", excludeRegionSourceEffect);
  Hooks.on("preUpdateItem", preUpdateItemActorOnUseMacro);
  Hooks.on("preUpdateActor", preUpdateItemActorOnUseMacro);
  setupOptionalBonusResets();
  Hooks.on("updateCombatant", (combatant, updates, options, user) => {
    if (game.user?.id !== user) return true;
    if (combatant.actor && updates.initiative) expireRollEffect.bind(combatant.actor)("Initiative", "none");
    return true;
  });

  // Activities triggered at turn start/end and on rests
  Hooks.on("preCreateChatMessage", (message, messageData, options, userId) => {
    //@ts-expect-error no dnd5e-types
    if (!message.system?.activations) return true;
    if (configSettings.activationAutomation === "chat") return true;
    if (configSettings.activationAutomation === "none") {
      //@ts-expect-error no dnd5e-types
      message.updateSource({ "system.activations": [] });
      if (message.content?.length === 0) return false;
      return true
    }
    try {
      const activations: Set<string> = new Set();
      const activityList: any[] = [];
      //@ts-expect-error
      const actor = message.system.actor;
      //@ts-expect-error
      if (message?.system?.activations?.size > 0) {
        //@ts-expect-error
        for (let activation of message.system.activations) {
          const activity = fromUuidSync(activation, { relative: actor }) as any;
          const item = activity.item;
          const itemEnabled = item?.system.equipped !== false && (item?.system.attuned === true || item?.system.attunement !== "required");
          if (itemEnabled && activity?.target?.affects.type === "self") activityList.push(activity);
          else if (itemEnabled) activations.add(activation);
        }
      }
      //@ts-expect-error
      message.updateSource({ "system.activations": activations });
      const processActivations = async () => {
        for (let activity of activityList) {
          await completeActivityUse(activity, { midiOptions: { noUseWarning: true } }, {}, {});
        }
      }
      processActivations().catch(err => {
        const errMessage = "Activation Automation | processActivations error";
        error(errMessage, err);
        TroubleShooter.recordError(err, errMessage);
      });
    } catch (err) {
      const errMessage = "Activation Automation | preCreateChatMessage error";
      error(errMessage, err);
      TroubleShooter.recordError(err, errMessage);
    } finally {
      //@ts-expect-error no dnd5e-types
      return message.content.length === 0 && message.system.activations.size === 0 ? false : true;
    }
  });

  Hooks.once('tidy5e-sheet.ready', (api) => {
    //@ts-expect-error
    Hooks.on('tidy5e-sheet.getActivitiesForPlay', (parent, data) => {
      if (data.activities && data.activities instanceof Array) {
        // canUse keeps dnd5e's visibility settings (level limits...)
        data.activities = data.activities.filter(activity =>
          activity?.canUse !== false &&
          !activity?.midiProperties?.automationOnly &&
          !parent.flags.dnd5e?.riders?.activity?.includes(activity.id)
        );
      }
    });
    api.config.itemSummary.registerCommands([
      {
        label: i18n("midi-qol.buttons.showChatInfo"),
        enabled: (params) => true,
        iconClass: 'fas fa-info-circle',
        execute: (params) => {
          if (debugEnabled > 1) log('displayCard', params.item);
          params.item.displayCard();
        },
      },
      {
        label: i18n("midi-qol.buttons.roll"),
        enabled: (params) => ["weapon", "spell", "feat", "tool", "consumable"].includes(params.item.type),
        iconClass: 'fas fa-dice-d20',
        execute: (params) => {
          if (debugEnabled > 1) log('roll', params.item);
          Workflow.removeWorkflow(params.item.uuid);
          params.item.use({ legacy: false, event: params.event, configureDialog: true, systemCard: true }, {}, { systemCard: true });
        },
      },
      {
        label: i18n("midi-qol.buttons.attack"),
        enabled: (params) => params.item.system.activities?.some(a => a.hasAttack),
        iconClass: 'fas fa-dice-d20',
        execute: (params) => {
          if (debugEnabled > 1) log('rollAttack', params.item);
          const activity = params.item.system.activities.find(a => a.hasAttack);
          if (!activity) return;
          let configure = !isAutoFastForward("attack");
          if (areMidiKeysPressed(params.event, "RollToggle")) configure = !configure;
          activity.rollAttack({ event: params.event }, { configure }, { create: true })
        }
      },
      {
        label: i18n("midi-qol.buttons.damage"),
        enabled: (params) => params.item.system.activities?.some(a => a.hasDamage),
        iconClass: 'fas fa-dice-d20',
        execute: (params) => {
          if (debugEnabled > 1) log('rollDamage', params.item);
          const activity = params.item.system.activities.find(a => a.hasDamage);
          if (!activity) return;
          let configure = !isAutoFastForward("damage");
          if (areMidiKeysPressed(params.event, "RollToggle")) configure = !configure;
          activity.rollDamage({ event: params.event }, { configure }, { create: true })
        }
      },
      {
        label: i18n("midi-qol.buttons.versatileDamage"),
        enabled: (params) => params.item.isVersatile && params.item.system.activities?.some(a => a.hasDamage),
        iconClass: 'fas fa-hand-fist',
        execute: (params) => {
          if (debugEnabled > 1) log('rollVersatileDamage', params.item);
          const activity = params.item.system.activities.find(a => a.hasDamage);
          if (!activity) return;
          let configure = !isAutoFastForward("damage");
          if (areMidiKeysPressed(params.event, "RollToggle")) configure = !configure;
          activity.rollDamage({ event: params.event, versatile: true }, { configure }, { create: true })
        }
      }
    ]);
    return;
  });

  Hooks.once("tidy5e-sheet.ready", api => {
    if ((game.user?.role ?? CONST.USER_ROLES.PLAYER) < (configSettings.midiPropertiesTabRole ?? CONST.USER_ROLES.PLAYER)) return;

    api.registerItemHeaderControls?.({
      controls: [
        {
          icon: "fa-solid fa-gears",
          label: "Midi-QOL",
          async onClickAction() {
            new ItemOnUseMacrosConfig({ document: this.document }).render({ force: true });
          }
        }
      ]
    });
  });

  Hooks.on("getHeaderControlsActorSheetV2", (app, controls) => {
    if (configSettings.allowActorUseMacro) {
      //@ts-expect-error ApplicationV2.HeaderControlsEntry not properly defined in fvtt-types
      controls.push({
        label: i18n("midi-qol.ActorOnUseMacros"),
        icon: "fa-solid fa-gears",
        onClick: () => {
          new ActorOnUseMacrosConfig({ document: app.document }).render({ force: true });
        }
      });
    }
  })

  Hooks.on("getHeaderControlsItemSheet5e", (
    app: foundry.applications.api.DocumentSheetV2<Item>,
    controls: foundry.applications.api.ApplicationV2.HeaderControlsEntry[]
  ) => {
    if ((game.user?.role ?? CONST.USER_ROLES.PLAYER) < (configSettings.midiPropertiesTabRole ?? CONST.USER_ROLES.PLAYER)) return;
    const title = "Midi-qol";
    controls.push({
      label: title,
      icon: "fa-solid fa-gears",
      // @ts-expect-error v13-ism
      onClick: () => new ItemOnUseMacrosConfig({ document: app.document }).render({ force: true })
    });
  });

  Hooks.on('dropCanvasData', function (canvas, dropData: any) {
    if (!dragDropTargeting) return true;
    if (dropData.type !== "Item") return true;
    if (!canvas.grid) return true;
    let coords = { x: dropData.x, y: dropData.y };
    if (canvas.scene?.grid.type !== CONST.GRID_TYPES.GRIDLESS) {
      coords = canvas.grid.getCenterPoint(coords);
    }
    const targetCount = canvas.tokens?.targetObjects({
      x: coords.x - 5,
      y: coords.y - 5,
      height: 10,
      width: 10,
    }, { releaseOthers: true });
    if (targetCount === 0) {
      ui.notifications?.warn("No target selected");
      return true;
    }
    const item = fromUuidSync(dropData.uuid) as Item | undefined;
    if (!item) {
      const message = `actor / item broke for ${dropData?.uuid}`;
      error(message);
      TroubleShooter.recordError(new Error(message), message);
    }
    //@ts-expect-error no dnd5e types
    item?.use({ legacy: false }, {}, {});
    return true;
  })

  Hooks.on("dnd5e.preCalculateDamage", preCalculateDamageHandler);
  Hooks.on("dnd5e.calculateDamage", calculateDamageHandler);
}

export function setupHooks() {
}

Hooks.on("dnd5e.preRollDamage", (rollConfig, dialogConfig, messageConfig) => {
  if (!rollConfig.subject) return true;
  // @ts-expect-error no dnd5e-types
  if (rollConfig.subject.actor && rollConfig.subject.isSpell) {
    const actorSpellBonus = foundry.utils.getProperty(rollConfig.subject as Actor.Implementation, "system.bonuses.spell.all.damage");
    // @ts-expect-error no dnd5e-types
    if (actorSpellBonus) rollConfig.rolls[0].parts.push(actorSpellBonus);
  }
  return true;
});


/** Parameters passed to damage calculation functions */
interface DamageCalcParams {
  actor: Actor.Implementation;
  sourceActor?: Actor.Implementation;
  damages: DamageDescription[];
  options: DamageApplicationOptions;
}

/** Source actor trait codes that can ignore target traits */
const SOURCE_TRAIT_CONFIG: Record<string, string> = {
  idi: "immunity",
  idr: "resistance",
  idv: "vulnerability",
  ida: "absorption",
  idm: "modification",
};

/** Source trait codes dnd5e 6.1 replaces with attacker damage rules */
const DEPRECATED_SOURCE_TRAITS: Record<string, string> = {
  idi: "Ignore Immunity (dnd5e.damage.ignore.immunity)",
  idr: "Ignore Resistance (dnd5e.damage.ignore.resistance)",
  idv: "Ignore Vulnerability (dnd5e.damage.ignore.vulnerability)",
};

/** Custom resistance type matchers - maps custom resistance names to damage predicates */
type DamagePredicate = (damage: DamageDescription, bypasses?: Set<string>) => boolean;

const CUSTOM_RESISTANCE_MATCHERS: Record<string, { match: DamagePredicate; label: string }> = {
  spell: {
    match: (d) => d.properties?.has("spell") ?? false,
    label: "midi-qol.SpellDamage",
  },
  "non-spell": {
    match: (d) => !d.properties?.has("spell"),
    label: "midi-qol.NonSpellDamage",
  },
  nonSpell: {
    match: (d) => !d.properties?.has("spell"),
    label: "midi-qol.NonSpellDamage",
  },
  magical: {
    match: (d) => d.properties?.has("mgc") ?? false,
    label: "midi-qol.Magical",
  },
  "non-magical": {
    match: (d) => !d.properties?.has("mgc"),
    label: "midi-qol.NonMagical",
  },
  nonMagical: {
    match: (d) => !d.properties?.has("mgc"),
    label: "midi-qol.NonMagical",
  },
  physical: {
    match: (d, bypasses) => {
      const bypassesPresent = (d.properties ?? new Set()).intersection(bypasses ?? new Set());
      return (GameSystemConfig.damageTypes[d.type]?.isPhysical ?? false) && bypassesPresent.size === 0;
    },
    label: "midi-qol.Physical",
  },
  "non-physical": {
    match: (d) => !GameSystemConfig.damageTypes[d.type]?.isPhysical,
    label: "midi-qol.NonPhysical",
  },
  nonPhysical: {
    match: (d) => !GameSystemConfig.damageTypes[d.type]?.isPhysical,
    label: "midi-qol.NonPhysical",
  },
  "non-magical-physical": {
    match: (d) => (GameSystemConfig.damageTypes[d.type]?.isPhysical ?? false) && !d.properties?.has("mgc"),
    label: "midi-qol.NonMagicalPhysical",
  },
  nonMagicalPhysical: {
    match: (d) => (GameSystemConfig.damageTypes[d.type]?.isPhysical ?? false) && !d.properties?.has("mgc"),
    label: "midi-qol.NonMagicalPhysical",
  },
  "non-silver-physical": {
    match: (d) => (GameSystemConfig.damageTypes[d.type]?.isPhysical ?? false) && !d.properties?.has("sil"),
    label: "midi-qol.NonSilverPhysical",
  },
  nonSilverPhysical: {
    match: (d) => (GameSystemConfig.damageTypes[d.type]?.isPhysical ?? false) && !d.properties?.has("sil"),
    label: "midi-qol.NonSilverPhysical",
  },
  "non-adamant-physical": {
    match: (d) => (GameSystemConfig.damageTypes[d.type]?.isPhysical ?? false) && !d.properties?.has("ada"),
    label: "midi-qol.NonAdamantinePhysical",
  },
  nonAdamantPhysical: {
    match: (d) => (GameSystemConfig.damageTypes[d.type]?.isPhysical ?? false) && !d.properties?.has("ada"),
    label: "midi-qol.NonAdamantinePhysical",
  },
  mwak: {
    match: (d, bypasses) => {
      const bypassesPresent = (d.properties ?? new Set()).intersection(bypasses ?? new Set());
      return (d.properties?.has("mwak") ?? false) && bypassesPresent.size === 0;
    },
    label: "mwak",
  },
  rwak: {
    match: (d, bypasses) => {
      const bypassesPresent = (d.properties ?? new Set()).intersection(bypasses ?? new Set());
      return (d.properties?.has("rwak") ?? false) && bypassesPresent.size === 0;
    },
    label: "rwak",
  },
  msak: {
    match: (d) => d.properties?.has("msak") ?? false,
    label: "msak",
  },
  rsak: {
    match: (d) => d.properties?.has("rsak") ?? false,
    label: "rsak",
  },
  all: {
    match: () => true,
    label: "All",
  },
};

/** A DR key's matcher: a custom type above, else an activity type (save, other, util…) matching damage from such activities. */
function drMatcher(special: string): { match: DamagePredicate; label: string } | undefined {
  if (CUSTOM_RESISTANCE_MATCHERS[special]) return CUSTOM_RESISTANCE_MATCHERS[special];
  const actionTypes = GameSystemConfig.itemActionTypes as Record<string, string>;
  if (special === "heal" || !actionTypes?.[special]) return undefined;
  return { match: (d) => d.properties?.has(special) ?? false, label: actionTypes[special] };
}

function isDRType(type: string): boolean {
  return ["none", "midi-none"].includes(type);
}

/**
 * Set a boolean flag on damage.active, nested under `type` or `all` (e.g. `active.type.resistance`).
 * `multiplier` and `threshold` are flat — do NOT use this for those.
 */
function setDamageActiveFlag(damage: DamageDescription, flag: string, scope: "type" | "all" = "type"): void {
  damage.active ??= {};
  damage.active[scope] ??= {};
  damage.active[scope]![flag] = true;
}

function getDamageActiveFlag(damage: DamageDescription, flag: string): boolean {
  return damageActiveHas(damage, flag);
}

function shouldDowngrade(options: DamageApplicationOptions, type: string): boolean {
  return options.downgrade === true || (options.downgrade as Set<string>)?.has?.(type) === true;
}

function shouldIgnore(
  options: DamageApplicationOptions,
  category: string,
  type: string,
  actorTraits?: any,
  skipDowngrade = false
): boolean {
  if (options.ignore === true) return true;
  if (options.ignore?.[category] === true) return true;
  if (options.ignore?.[category]?.has?.(type)) return true;
  if (options.ignore?.[category]?.has?.("all")) return true;
  if (category === "immunity" && shouldDowngrade(options, type) && !skipDowngrade) return true;
  if (category === "resistance" && shouldDowngrade(options, type)) {
    if (actorTraits?.di?.value?.has(type)) return false;
    return true;
  }
  return false;
}

function computeSourceIgnores({ sourceActor, damages, options }: DamageCalcParams): void {
  if (!sourceActor || options.midiIgnoreComputed || options.ignore === true) return;

  for (const [traitCode, category] of Object.entries(SOURCE_TRAIT_CONFIG)) {
    //@ts-expect-error no dnd5e types
    const trait = sourceActor.system?.traits?.[traitCode];
    if (!trait?.value?.size) continue;
    if (options.ignore?.[category] === true) continue;

    // Past the compatibility line the deprecated source traits ignore nothing
    if (traitCode in DEPRECATED_SOURCE_TRAITS && !deprecation(`midi-qol | system.traits.${traitCode}.value is deprecated: use dnd5e's ${DEPRECATED_SOURCE_TRAITS[traitCode]} effect change (DAE migrates it)`,
      { since: "14.7.0", until: "14.9.0", once: true })) continue;

    if (!options.ignore?.[category]) {
      foundry.utils.setProperty(options, `ignore.${category}`, new Set());
    }

    for (const dt of Object.keys(GameSystemConfig.damageTypes)) {
      if (!trait.value.has(dt) && !trait.value.has("ALL") && !trait.all) continue;
      if (!damages.some(di => di.type === dt)) continue;

      // Ignored immunity is ignored outright, as dnd5e's rule
      options.ignore?.[category].add(dt);
    }
  }
  options.midiIgnoreComputed = true;
}

/** Other damage applies only where its source's condition matched the target (set by midi's tray, which lists it for all). */
function dropUnmatchedOtherDamage({ damages, options }: DamageCalcParams): void {
  const mo = options.midi;
  if (!mo) return;
  for (const damage of damages) {
    if ((damage.midiAmmunition ? mo.ammunitionApplies : mo.otherApplies) === false) damage.value = 0;
  }
}

function applySaves({ damages, options }: DamageCalcParams): void {
  const mo = options.midi;
  if (!mo || options.ignore === true) return;

  for (const damage of damages) {
    if (isDRType(damage.type)) continue;
    // What a successful save does to this damage; other and ammunition damage carry their own.
    const onSave = damage.midiSaveMultiplier ?? (damage.midiAmmunition ? mo.ammunitionSaveMultiplier : undefined) ?? mo.saveMultiplier ?? 1;
    // Super Saver (Evasion) and Semi Super Saver change only damage the save halves.
    const halvedBySave = onSave === configSettings.defaultSaveMult;
    const saved = mo.saved && !shouldIgnore(options, "saved", damage.type);
    const superSaver = mo.superSaver && halvedBySave && !shouldIgnore(options, "superSaver", damage.type);
    const semiSuperSaver = !superSaver && mo.semiSuperSaver && halvedBySave && !shouldIgnore(options, "semiSuperSaver", damage.type);

    let multiplier = 1;
    if (superSaver) {
      setDamageActiveFlag(damage, "superSaver");
      multiplier = saved ? 0 : configSettings.defaultSaveMult;
    } else if (semiSuperSaver) {
      setDamageActiveFlag(damage, "semiSuperSaver");
      multiplier = saved ? 0 : 1;
    } else if (saved) multiplier = onSave;
    if (saved && onSave !== 1) setDamageActiveFlag(damage, "saved");

    if (multiplier !== 1) {
      damage.value = damage.value * multiplier;
      foundry.utils.setProperty(damage, "active.multiplier", (damage.active?.multiplier ?? 1) * multiplier);
    }
  }
}

function applyUncannyDodge({ actor, damages, options }: DamageCalcParams): void {
  const mo = options.midi;
  if (!mo?.uncannyDodge || options.ignore === true) return;

  //@ts-expect-error no dnd5e types
  const actorTraits = actor.system?.traits ?? {};

  for (const damage of damages) {
    if (shouldIgnore(options, "uncannyDodge", damage.type, actorTraits, true)) continue;
    if (isAbsorbed(actorTraits, damage, options)) continue;
    setDamageActiveFlag(damage, "uncannyDodge");
    //@ts-expect-error multiplier exists
    foundry.utils.setProperty(damage, "multiplier", (damage.multiplier ?? 1) * 0.5);
    damage.value = damage.value * 0.5;
  }
}

function applyDamageReduction({ actor, damages, options }: DamageCalcParams): boolean {
  if (options.ignore === true) return true;
  if (options.ignore?.DR?.has("none") || options.ignore?.DR?.has("all")) return true;

  //@ts-expect-error no dnd5e types
  const actorTraits = actor.system?.traits ?? {};
  const specials = Object.keys(actorTraits?.dm?.midi ?? {});
  if (!specials.length) return true;

  if (configSettings.saveDROrder === "DRSaveDr") {
    return applyDamageReductionInline({ actor, damages, options }, specials, actorTraits);
  }

  let drAllActives: string[] = [];
  let dmAll = 0;

  const selectDamages = (predicate: (d: DamageDescription, bypasses?: Set<string>) => boolean): number => {
    const bypasses = actorTraits.dm?.bypasses ?? new Set();
    return damages.reduce((total, damage) => {
      if (damage.value === 0 || isDRType(damage.type) || isAbsorbed(actorTraits, damage, options)) return total;
      return total + (predicate(damage, bypasses) ? damage.value : 0);
    }, 0);
  };

  for (const special of specials) {
    if (options.ignore?.modification === true) continue;
    if (options.ignore?.modification?.has?.(special)) continue;

    const bypasses = actorTraits.dm?.bypasses ?? new Set();
    const dmRoll = new Roll(`${actorTraits.dm.midi[special]}`, actor.getRollData() as any);
    const dm = doSyncRoll(dmRoll, `traits.dm.midi.${special}`)?.total ?? 0;

    if (!dm) continue;

    const matcher = drMatcher(special);
    let selectedDamage: number;
    let dmActive = "";

    if (matcher) {
      selectedDamage = selectDamages((d) => !GameSystemConfig.healingTypes[d.type] && matcher.match(d, bypasses));
      if (selectedDamage > 0) dmActive = i18n(matcher.label);
    } else {
      selectedDamage = 0;
    }

    if (selectedDamage > 0 && dm) {
      let appliedDm = dm;
      if (Math.sign(selectedDamage + appliedDm) !== Math.sign(selectedDamage)) {
        appliedDm = -selectedDamage;
      }

      if (largestReductionOnly() && (appliedDm < dmAll || dmAll === 0)) {
        dmAll = appliedDm;
        drAllActives = [dmActive];
      } else if (!largestReductionOnly()) {
        drAllActives.push(dmActive);
        dmAll += appliedDm;
      }
    }
  }

  if (!dmAll) return true;

  const { totalDamage } = damages.reduce((acc, d) => {
    if (d.type === "temphp") acc.temp += d.value;
    else if (d.type !== "midi-none" && d.type !== "vitality" && !isAbsorbed(actorTraits, d, options)) acc.totalDamage += d.value;
    return acc;
  }, { totalDamage: 0, temp: 0 });

  if (Math.sign(totalDamage) !== Math.sign(dmAll + totalDamage)) {
    dmAll = -totalDamage;
  }

  if (dmAll) {
    const drEntry: DamageDescription = {
      type: "none",
      value: dmAll,
      active: { multiplier: 1 },
      // dnd5e 6.1's damage cards read every entry's `potential`
      potential: {},
      allActives: drAllActives,
      properties: new Set(),
    };
    setDamageActiveFlag(drEntry, "DR");
    damages.push(drEntry);
  }

  for (let i = damages.length - 1; i >= 0; i--) {
    if (damages[i].type === "midi-none") {
      damages.splice(i, 1);
    }
  }
  return true;
}

/**
 * DRSaveDr: DR spread proportionally over the damage entries (not a separate "none" entry), so later saves and
 * resistances see the reduced values. Specific DRs first, then dm.midi.all on what remains.
 */
function applyDamageReductionInline(
  { actor, damages, options }: DamageCalcParams,
  specials: string[],
  actorTraits: any
): boolean {
  const useMaxDR = largestReductionOnly();
  let totalDRApplied = 0;
  const drAllActives: string[] = [];

  /** Distribute drAmount (negative) proportionally across matching damage entries. Returns actual (negative) amount applied. */
  function distributeProportionally(drLabel: string, drAmount: number, predicate: (d: DamageDescription, bypasses?: Set<string>) => boolean): number {
    const bypasses = actorTraits.dm?.bypasses ?? new Set();
    const matching = damages.filter(d =>
      d.value > 0 && !isDRType(d.type) && !GameSystemConfig.healingTypes[d.type] && !isAbsorbed(actorTraits, d, options) && predicate(d, bypasses)
    );
    const totalMatching = matching.reduce((sum, d) => sum + d.value, 0);
    if (totalMatching <= 0 || drAmount >= 0) return 0;

    let effectiveDR = drAmount;
    if (Math.abs(effectiveDR) > totalMatching) effectiveDR = -totalMatching;

    for (const entry of matching) {
      const share = (entry.value / totalMatching) * Math.abs(effectiveDR);
      entry.value -= share;
    }
    return effectiveDR;
  }

  function computeDR(special: string): number {
    if (options.ignore === true) return 0;
    if (options.ignore?.modification === true) return 0;
    if (options.ignore?.modification?.has?.(special)) return 0;
    const dmRoll = new Roll(`${actorTraits.dm.midi[special]}`, actor.getRollData() as any);
    return doSyncRoll(dmRoll, `traits.dm.midi.${special}`)?.total ?? 0;
  }

  const specificSpecials = specials.filter(s => s !== "all");

  if (useMaxDR) {
    let bestDR = 0;
    let bestSpecial = "";
    let bestMatcher: { match: DamagePredicate; label: string } | undefined;

    for (const special of specificSpecials) {
      const dm = computeDR(special);
      if (!dm) continue;
      const matcher = drMatcher(special);
      if (!matcher) continue;

      const bypasses = actorTraits.dm?.bypasses ?? new Set();
      const selectedDamage = damages
        .filter(d => d.value > 0 && !isDRType(d.type) && !GameSystemConfig.healingTypes[d.type] && !isAbsorbed(actorTraits, d, options) && matcher.match(d, bypasses))
        .reduce((sum, d) => sum + d.value, 0);

      const effectiveImpact = Math.min(Math.abs(dm), selectedDamage);
      if (effectiveImpact > Math.abs(bestDR)) {
        bestDR = dm;
        bestSpecial = special;
        bestMatcher = matcher;
      }
    }

    if (bestDR && bestMatcher) {
      const applied = distributeProportionally(bestSpecial, bestDR, (d, bypasses) => bestMatcher!.match(d, bypasses));
      totalDRApplied += Math.abs(applied);
      drAllActives.push(i18n(bestMatcher.label));
    }
  } else {
    // Each sees the values the previous one left
    for (const special of specificSpecials) {
      const dm = computeDR(special);
      if (!dm) continue;
      const matcher = drMatcher(special);
      if (!matcher) continue;

      const applied = distributeProportionally(special, dm, (d, bypasses) => matcher.match(d, bypasses));
      if (applied) {
        totalDRApplied += Math.abs(applied);
        drAllActives.push(i18n(matcher.label));
      }
    }
  }

  if (specials.includes("all")) {
    const dm = computeDR("all");
    if (dm) {
      if (useMaxDR) {
        const remaining = damages
          .filter(d => d.value > 0 && !isDRType(d.type) && !GameSystemConfig.healingTypes[d.type] && !isAbsorbed(actorTraits, d, options))
          .reduce((sum, d) => sum + d.value, 0);
        const allImpact = Math.min(Math.abs(dm), remaining);

        if (allImpact > totalDRApplied) {
          // "all" reduces more: top up by the difference
          const topUp = -(allImpact - totalDRApplied);
          const applied = distributeProportionally("all (top-up)", topUp, () => true);
          totalDRApplied += Math.abs(applied);
          drAllActives.push(i18n(CUSTOM_RESISTANCE_MATCHERS["all"].label));
        }
      } else {
        const applied = distributeProportionally("all", dm, () => true);
        if (applied) {
          totalDRApplied += Math.abs(applied);
          drAllActives.push(i18n(CUSTOM_RESISTANCE_MATCHERS["all"].label));
        }
      }
    }
  }

  // Display-only entry: the card shows the DR amount
  if (totalDRApplied) {
    const drEntry: DamageDescription = {
      type: "none",
      value: 0,
      active: { multiplier: 1, inlined: true },
      potential: {},
      allActives: drAllActives,
      properties: new Set(),
      displayValue: -totalDRApplied,
    };
    setDamageActiveFlag(drEntry, "DR");
    damages.push(drEntry);
  }

  for (let i = damages.length - 1; i >= 0; i--) {
    if (damages[i].type === "midi-none") damages.splice(i, 1);
  }
  return true;
}


/** Whether the Damage Absorption trait's types (or "ALL", which excludes healing) cover this damage, unless bypassed. */
function absorbsType(absorption: { value?: Set<string>, bypasses?: Set<string> } | undefined, damage: DamageDescription): boolean {
  const types = absorption?.value;
  if (!(types instanceof Set)) return false;
  if (!types.has(damage.type) && !(types.has("ALL") && !GameSystemConfig.healingTypes[damage.type])) return false;
  const bypasses = absorption?.bypasses;
  return !(GameSystemConfig.damageTypes[damage.type]?.isPhysical && bypasses?.size
    && [...(damage.properties ?? [])].some(property => bypasses.has(property)));
}

/** Whether the actor's Damage Absorption trait heals this damage (and the source doesn't ignore absorption). */
type AbsorptionTraits = { da?: { value?: Set<string>; bypasses?: Set<string>; [type: string]: unknown } };
function isAbsorbed(actorTraits: AbsorptionTraits, damage: DamageDescription, options: DamageApplicationOptions): boolean {
  if (isDRType(damage.type) || damage.type === "midi-none" || GameSystemConfig.healingTypes[damage.type]) return false;
  if (actorTraits.da?.[damage.type] === undefined && !absorbsType(actorTraits.da, damage)) return false;
  return !shouldIgnore(options, "absorption", damage.type, actorTraits);
}

/**
 * Absorption heals by the damage dealt (the published absorbers are also immune to the type), so the target's own
 * reductions must not shrink it. Noted before dnd5e's calculation and restored after it, see restoreAbsorbedDamage.
 */
function noteAbsorbedDamage({ actor, damages, options }: DamageCalcParams): void {
  //@ts-expect-error no dnd5e types
  const actorTraits = actor.system?.traits ?? {};
  for (const damage of damages) {
    if (isAbsorbed(actorTraits, damage, options)) damage.midiAbsorbed = { value: damage.value, active: foundry.utils.deepClone(damage.active ?? {}) };
    else delete damage.midiAbsorbed;
  }
}

/** Undo dnd5e's modification, immunity, resistance and vulnerability on absorbed damage; the card's multiplier still applies. */
function restoreAbsorbedDamage({ damages, options }: DamageCalcParams): void {
  const multiplier = options.multiplier ?? 1;
  for (const damage of damages) {
    if (!damage.midiAbsorbed) continue;
    damage.value = damage.midiAbsorbed.value * multiplier;
    damage.active = foundry.utils.deepClone(damage.midiAbsorbed.active ?? {});
    damage.active.multiplier = (damage.active.multiplier ?? 1) * multiplier;
  }
}

function applyTraitMultipliers({ actor, damages, options }: DamageCalcParams): void {
  if (options.midi?.noCalc) return;

  //@ts-expect-error no dnd5e types
  const actorTraits = actor.system?.traits ?? {};

  for (const damage of damages) {
    const hasResistance = damageActiveHas(damage, "resistance");
    const hasVulnerability = damageActiveHas(damage, "vulnerability");
    if (hasResistance) {
      damage.value = damage.value * 2 * configSettings.damageResistanceMultiplier;
      damage.active ??= {};
      damage.active.multiplier = (damage.active.multiplier ?? 1) * 2 * configSettings.damageResistanceMultiplier;
    }
    if (hasVulnerability) {
      damage.active ??= {};
      damage.active.multiplier = (damage.active.multiplier ?? 1) / 2 * configSettings.damageVulnerabilityMultiplier;
      damage.value = damage.value / 2 * configSettings.damageVulnerabilityMultiplier;
    }
    const absorptionValue = actorTraits.da?.[damage.type] ?? (absorbsType(actorTraits.da, damage) ? -1 : undefined);
    if (absorptionValue !== undefined && !shouldIgnore(options, "absorption", damage.type, actorTraits)) {
      const multiplier = Number(absorptionValue) ?? -1;
      damage.active ??= {};
      damage.active.multiplier = (damage.active.multiplier ?? 1) * multiplier;
      damage.value *= multiplier;
      damage.damage = damage.value;
      setDamageActiveFlag(damage, "absorption");
    }
  }
}

function applyCustomResistances({ actor, damages, options }: DamageCalcParams): void {
  const categories = { di: "immunity", dr: "resistance", dv: "vulnerability", da: "absorption" } as const;
  const traitMultipliers = {
    dr: configSettings.damageResistanceMultiplier,
    di: configSettings.damageImmunityMultiplier,
    da: -1,
    dv: configSettings.damageVulnerabilityMultiplier,
  };

  //@ts-expect-error no dnd5e types
  const actorTraits = actor.system?.traits ?? {};

  for (const trait of ["da", "dv", "di", "dr"] as const) {
    const traitData = actorTraits[trait];
    if (!traitData) continue;

    const bypasses = traitData.bypasses ?? new Set();
    const customs = [
      ...((traitData.custom ?? "").split(";").map((s: string) => s.trim())),
      ...Object.keys(traitData.midi ?? {}),
    ].filter((c: string) => c !== "");

    for (let custom of customs) {
      const normalizedCustom = Object.keys(GameSystemConfig.customDamageResistanceTypes ?? {})
        .find(key => (GameSystemConfig.customDamageResistanceTypes[key] as string).toLowerCase() === custom.toLowerCase()) ?? custom;

      const matcher = CUSTOM_RESISTANCE_MATCHERS[custom] ?? CUSTOM_RESISTANCE_MATCHERS[normalizedCustom];

      for (const damage of damages) {
        if (damage.type === "midi-none") continue;
        if (GameSystemConfig.healingTypes[damage.type]) continue;
        if (trait !== "da" && damage.midiAbsorbed) continue;
        if (getDamageActiveFlag(damage, categories[trait])) continue;
        if (getDamageActiveFlag(damage, custom)) continue;

        const matches = matcher
          ? matcher.match(damage, bypasses)
          : damage.properties?.has(custom);

        if (!matches) continue;
        // What would apply with nothing ignored (dnd5e 6.1's `potential`): the damage tray lists its buttons from it
        if (trait !== "da") ((damage.potential ??= {}).type ??= {})[categories[trait]] = true;
        if (shouldIgnore(options, categories[trait], damage.type, actorTraits)) continue;
        if (shouldIgnore(options, custom, damage.type, actorTraits)) continue;

        setDamageActiveFlag(damage, GameSystemConfig.customDamageResistanceTypes?.[normalizedCustom] ?? custom);
        setDamageActiveFlag(damage, categories[trait]);

        damage.active ??= {};
        let multiplier = traitMultipliers[trait];
        const daOverride = actorTraits.da?.midi?.[custom] ?? actorTraits.da?.midi?.all;
        if (daOverride && Number.isNumeric(daOverride)) {
          multiplier = Number(daOverride);
        }

        damage.active.multiplier = (damage.active.multiplier ?? 1) * multiplier;
        damage.value = damage.value * multiplier;
        damage.damage = damage.value;
      }
    }
  }
}

function recalculateTotals({ damages }: DamageCalcParams): void {
  //@ts-expect-error amount exists on damages array
  damages.amount = 0;
  //@ts-expect-error temp exists on damages array
  damages.temp = 0;
  //@ts-expect-error tempMax exists on damages array
  damages.tempMax = 0;

  for (const damage of damages) {
    if (damage.active?.inlined) continue;
    if (damage.type === "temphp") {
      //@ts-expect-error
      damages.temp += damage.value;
    } else if (damage.type === "maximum") {
      //@ts-expect-error
      damages.tempMax += damage.value;
    } else {
      //@ts-expect-error
      damages.amount += damage.value;
    }
  }

  //@ts-expect-error
  damages.amount = damages.amount > 0 ? Math.floor(damages.amount) : Math.ceil(damages.amount);

  //@ts-expect-error
  if (damages.amount < 0) {
    for (const damage of damages) {
      if (damage.type === "none" && getDamageActiveFlag(damage, "DR") && !damage.active?.inlined) {
        //@ts-expect-error
        damage.value -= damages.amount;
        //@ts-expect-error
        damages.amount = 0;
        break;
      }
    }
  }
}

function calculateTotalDamage({ damages, options }: DamageCalcParams): number {
  return damages.reduce((total, damage) => {
    if (damage.active?.inlined) return total;
    let value = damage.value;
    if (options.invertHealing !== false && damage.type === "healing") value = -value;
    if (damage.type === "temphp" || damage.type === "midi-none" || damage.type === "maximum") value = 0;
    return total + value;
  }, 0);
}

/** Entries a damageModifiers change may touch: damage, not healing, temp HP, display-only or absorbed entries. */
function countsAsDamage(actor: Actor.Implementation, options: DamageApplicationOptions) {
  // @ts-expect-error no dnd5e-types
  const traits: AbsorptionTraits = actor.system?.traits ?? {};
  return (damage: DamageDescription) => !isDRType(damage.type) && !damage.active?.inlined && !GameSystemConfig.healingTypes[damage.type]
    && !["temphp", "maximum", "vitality"].includes(damage.type) && !isAbsorbed(traits, damage, options);
}

/** Challenge mode armor's AR (rules/challengeModeArmor.ts decides it, per target): the damage reduced by it, to no less than 0 */
function applyArmorReduction({ actor, damages, options }: DamageCalcParams) {
  const ar = Number(options.midi?.challengeModeAR ?? 0);
  if (!(ar > 0)) return true;
  const total = damages.filter(countsAsDamage(actor, options)).reduce((sum, damage) => sum + damage.value, 0);
  if (!(total > 0)) return true;
  const entry: DamageDescription = {
    type: "none", value: -Math.min(ar, total), active: { multiplier: 1 }, potential: {}, properties: new Set(),
    allActives: [`${i18n("midi-qol.ChallengeModeArmor.Name")} (AR ${ar})`]
  };
  setDamageActiveFlag(entry, "DR");
  damages.push(entry);
  return true;
}

/** midi's damage calculation steps, by id (steps/damageCalculation.ts runs them in the setting's order) */
const modifierStage = (stage: Parameters<typeof applyDamageModifierStage>[0]) => ({ actor, sourceActor, damages, options }: DamageCalcParams) =>
  applyDamageModifierStage(stage, actor, sourceActor, damages, options, countsAsDamage(actor, options));
registerDamageCalculationStep<DamageCalcParams>("midi-qol.sourceIgnores", computeSourceIgnores);
registerDamageCalculationStep<DamageCalcParams>("midi-qol.dropUnmatchedOtherDamage", dropUnmatchedOtherDamage);
registerDamageCalculationStep<DamageCalcParams>("midi-qol.uncannyDodge", applyUncannyDodge);
registerDamageCalculationStep<DamageCalcParams>("midi-qol.modifiers.bonus", modifierStage("bonus"));
registerDamageCalculationStep<DamageCalcParams>("midi-qol.saves", applySaves);
registerDamageCalculationStep<DamageCalcParams>("midi-qol.damageReduction", applyDamageReduction);
registerDamageCalculationStep<DamageCalcParams>("midi-qol.challengeModeArmor", applyArmorReduction);
registerDamageCalculationStep<DamageCalcParams>("midi-qol.modifiers.flatReduction", modifierStage("flatReduction"));
registerDamageCalculationStep<DamageCalcParams>("midi-qol.absorption", noteAbsorbedDamage);
registerDamageCalculationStep<DamageCalcParams>("midi-qol.restoreAbsorption", restoreAbsorbedDamage);
registerDamageCalculationStep<DamageCalcParams>("midi-qol.traitMultipliers", applyTraitMultipliers);
registerDamageCalculationStep<DamageCalcParams>("midi-qol.customResistances", applyCustomResistances);
registerDamageCalculationStep<DamageCalcParams>("midi-qol.modifiers.percentReduction", modifierStage("percentReduction"));
registerDamageCalculationStep<DamageCalcParams>("midi-qol.modifiers.complete", modifierStage("complete"));

function preCalculateDamageHandler(actor: Actor.Implementation, damages: DamageDescription[], options: DamageApplicationOptions) {
  try {
    if (options.midi?.noCalc) return true;

    const sourceActor = options.midi?.sourceActorUuid
      ? fromUuidSync(options.midi.sourceActorUuid) as Actor.Implementation | undefined
      : undefined;
    const params = { actor, sourceActor, damages, options };

    // midi's calculation steps (steps/damageCalculation.ts), in the order the save / DR order setting picks
    if (!runDamageCalculation("pre", configSettings.saveDROrder, params)) return false;
    foundry.utils.setProperty(options, "midi.totalDamage", calculateTotalDamage(params));
    if (Hooks.call("midi-qol.dnd5ePreCalculateDamage", actor, damages, options) === false) return false;
  } catch (err) {
    const message = `Error in preCalculateDamage`;
    error(message, err);
    TroubleShooter.recordError(err, message);
  }
  return true;
}

function calculateDamageHandler(actor: Actor.Implementation, damages: DamageDescription[], options: DamageApplicationOptions) {
  try {
    if (options.midi?.noCalc) return true;

    const sourceActor = options.midi?.sourceActorUuid
      ? fromUuidSync(options.midi.sourceActorUuid) as Actor.Implementation | undefined
      : undefined;
    const params = { actor, sourceActor, damages, options };

    if (!runDamageCalculation("calculate", configSettings.saveDROrder, params)) return false;
    recalculateTotals(params);
    if (Hooks.call("midi-qol.dnd5eCalculateDamage", actor, damages, options) === false) return false;
  } catch (err) {
    error(err);
  }
  return true;
}

Hooks.on("dnd5e.preApplyDamage", (actor, amount, updates, options) => {
  let extraUpdateOptions: Record<string, unknown> | undefined;
  if (updates["system.attributes.hp.temp"]) updates["system.attributes.hp.temp"] = Math.floor(updates["system.attributes.hp.temp"]);

  // Vitality overflow for damage midi didn't already overflow (actor.applyDamage() calls)
  const vitalityItem = getVitalityItem(actor);
  if (amount > 0 && vitalityItem && !options.midiVitalityHandled) {
    // @ts-expect-error no dnd5e-types
    const currentHP = actor.system.attributes.hp.value ?? 0;
    // @ts-expect-error no dnd5e-types
    const currentTempHP = actor.system.attributes.hp.temp ?? 0;
    const totalHP = currentTempHP + currentHP;

    if (amount > totalHP) {
      const overflowDamage = amount - totalHP;

      // @ts-expect-error uses exists on items with uses
      const currentSpent = vitalityItem.system.uses?.spent ?? 0;
      // @ts-expect-error uses exists on items with uses
      const maxUses = vitalityItem.system.uses?.max ?? 0;
      const newSpent = Math.min(maxUses, currentSpent + overflowDamage);

      options.midiVitalityHandled = true;
      // On the actor update, so its updateActor wounded check is skipped: the vitality item's update does it
      extraUpdateOptions = { midiVitalityUpdatePending: true };
      // @ts-expect-error item update for uses.spent
      afterDamageApplied(options, () => vitalityItem.update({ "system.uses.spent": newSpent }));
    }
  }
  stampDamageApplication(updates, options, extraUpdateOptions);

  if (options.midi) {
    foundry.utils.setProperty(options, "midi.amount", amount);
    foundry.utils.setProperty(options, "midi.updates", updates);
  }
  return true;
});

Hooks.on("dnd5e.applyDamage", (actor, amount, options) => {
  runAfterDamageApplied(options);
  void expireOnDamage(actor as Actor.Implementation, Number(amount), calculatedDamageTypes(options));
});

/**
 * Damage or healing however applied (midi's, dnd5e's buttons, a macro's applyDamage): the actor's effects that end
 * when it is damaged or healed (DAE special durations isDamaged / isHealed), after the damage is applied: the one place
 * they end, for a workflow's damage too (it applies through actor.applyDamage). `amount` is before clamping, so damage
 * at 0 HP counts. `isDamaged.<type>` ends on damage (or healing) of that type.
 */
async function expireOnDamage(actor: Actor.Implementation, amount: number, types: Set<string>) {
  if (!amount || !actor?.uuid) return;
  const kind = amount > 0 ? "isDamaged" : "isHealed";
  const ending = new Set([kind, ...[...types].map(type => `isDamaged.${type}`)]);
  const effects = getAppliedEffects(actor, { includeEnchantments: true })
    .filter(ef => ((ef.flags?.dae?.specialDuration ?? []) as string[]).some(duration => ending.has(duration))).map(ef => ef.uuid);
  if (effects.length) await timedAwaitExecuteAsGM("removeEffectUuids", { actorUuid: actor.uuid, effects, options: { "expiry-reason": `midi-qol:${kind}` } });
}

Hooks.on("dnd5e.preRollConcentration", (rollConfig, dialogConfig, messageConfig) => {
  // Advantage is patching.ts's rollTypeHandlers["concentration"]
  if (rollConfig.workflowOptions?.noConcentrationCheck) return false;
  return true;
})

Hooks.on("dnd5e.rollConcentration", (rolls, { subject }) => {
  if (!subject || !(subject instanceof CONFIG.Actor.documentClass)) {
    const message = "dnd5e.rollConcentration hook called with non-actor";
    TroubleShooter.recordError(new Error(message), message);
    error(message, subject);
    return;
  }
  if (rolls instanceof Roll) rolls = [rolls];
  let failed = false;
  for (let roll of rolls) {
    // @ts-expect-error no dnd5e-types
    if (roll.isFailure) failed = true;
  }
  // Statistics count concentration saves from this cue
  raiseCreatureCue("concentration.rolled", tokenFor(subject), { actor: subject, outcome: { save: { ability: "con", success: !failed, critical: false, fumble: false } } });
  // The "item" path handles criticalSaves and endConcentration via its own workflow/macros
  if (configSettings.doConcentrationCheck === "item") return;
  for (let roll of rolls) {
    // @ts-expect-error no dnd5e-types
    if (roll.isCritical && saveOutcomeOverride({ total: roll.total ?? 0, dc: Number(roll.options.target ?? Infinity), critical: true, fumble: false }) === true) roll.options.success = true;
  }
  if (configSettings.removeConcentration && failed) {
    // @ts-expect-error no dnd5e-types
    subject.endConcentration();
  }
});



// midi's placement constraints for `TemplatePlacement`, on its config: the wrapped `_place` (patching.ts) applies them
// while the template is dragged, without looking up the activity.
Hooks.on("dnd5e.preCreateMeasuredTemplate", (activity, placementConfig: Record<string, unknown>) => {
  placementConfig.activity = activity;
  const flags = midiTemplateFlags(activity);
  if (flags.maxRange !== undefined) placementConfig.midiMaxRange = flags.maxRange;

  if (!configSettings.constrainTemplatePlacement) return true;
  // Cones and rays with no meaningful range originate from the caster's own border.
  const shapeType = GameSystemConfig.areaTargetTypes?.[activity.target?.template?.type]?.template;
  const range = activity.range;
  const units = range?.units;
  const isSelfRange = units === "self" || units === "none"
    || (!range?.value && !range?.long && units !== "touch");
  if (isSelfRange && (shapeType === "cone" || shapeType === "ray")) placementConfig.midiAnchorToToken = true;
  // A cube originating from the caster has a face against the caster's space (Thunderwave)
  if (isSelfRange && shapeType === "rect") placementConfig.midiCubeAgainstToken = true;
  return true;
});

// midi's flags on an activity's template regions before they are created (dnd5e 6 passes the region data
// `TemplatePlacement.fromActivity` will create); preCreateRegion reads them back for the range limit.
Hooks.on("dnd5e.createMeasuredTemplate", (activity, regionData: Record<string, any>[]) => {
  const flags = midiTemplateFlags(activity);
  for (const data of regionData) {
    for (const [key, value] of Object.entries(flags)) foundry.utils.setProperty(data, `flags.${MODULE_ID}.${key}`, value);
    if (Number.isFinite(data.elevation?.bottom)) {
      // A height dnd5e (or the placement) gave the region stands: only kept within its level
      data.elevation = clampTemplateElevation({ topInclusive: true, top: null, ...data.elevation }, data.levels?.[0]);
      continue;
    }
    const placed = templateElevation(activity, data.shapes?.[0], data.levels?.[0], data.attachment?.token);
    if (!placed) continue;
    data.elevation = { ...data.elevation, ...placed.elevation };
    foundry.utils.setProperty(data, `flags.${MODULE_ID}.band`, true);
    if (placed.area) foundry.utils.setProperty(data, `flags.${MODULE_ID}.area`, placed.area);
    foundry.utils.setProperty(data, `flags.${MODULE_ID}.reach`, placed.reach);
  }
  return true;
});

// A banded area that follows a token: core moves it with the token, shifting its band and changing its level. Measure it
// again from the token and keep it within the new level (core's shift keeps a band clipped by the old floor or ceiling).
Hooks.on("updateRegion", (region: RegionDocument.Implementation, changes: Record<string, unknown>) => {
  if (!("elevation" in changes || "levels" in changes || "attachment" in changes)) return;
  if (!preferredActiveGM()?.isSelf) return;
  const placed = attachedRegionBand(region);
  if (!placed) return;
  const { bottom, top, topInclusive } = region._source.elevation as { bottom: number | null, top: number | null, topInclusive: boolean };
  const wanted = placed.elevation;
  if (bottom === wanted.bottom && top === wanted.top && topInclusive === wanted.topInclusive) return;
  region.update({ elevation: wanted } as RegionDocument.UpdateData).catch(err => console.warn("midi-qol | attached area elevation", err));
});

// The range limit: v14 fires preCreateRegion for a template, never preCreateMeasuredTemplate
Hooks.on("preCreateRegion", (regionDoc, regionData, options, userId) => {
  if (!isTemplateRegion(regionData)) return true;
  if (userId !== game.user?.id) return true;

  const midiFlags = regionDoc.flags?.[MODULE_ID] as { maxRange?: number, sourceTokenUuid?: string } | undefined;
  const maxRange = midiFlags?.maxRange;
  if (!maxRange) return true;

  const sourceTokenUuid = midiFlags?.sourceTokenUuid;
  if (!sourceTokenUuid) return true;

  const tokenDoc = fromUuidSync(sourceTokenUuid) as TokenDocument.Implementation | null;
  const token = tokenDoc?.object;
  if (!token) return true;

  const shape = regionDoc.shapes?.at?.(0) as any;
  if (!shape) return true;
  const templateX = shape.x as number | undefined;
  const templateY = shape.y as number | undefined;
  if (templateX === undefined || templateY === undefined) return true;

  const poly = getTokenPerimeterPolygon(token);
  const closest = closestPointOnPerimeter(poly, templateX, templateY);
  const distance = measurePointDistance(closest, { x: templateX, y: templateY });
  const tolerance = (canvas?.dimensions?.distance ?? 5) / 2;
  if (distance <= maxRange + tolerance) return true;

  ui.notifications?.warn(i18n("midi-qol.TemplateOutOfRange"));
  return false;
});

// Midi's Shift+Alt+Ctrl forced normal roll, for every d20 roll. The V2 hooks fire after midi's own pre-roll hooks,
// which still read the keys (Roll Toggle, the dialog's default button); death saves are not a d20Test.
Hooks.on("dnd5e.preRollD20TestV2", (config, dialog) => releaseForcedNormalKeys(config, dialog));
Hooks.on("dnd5e.preRollDeathSaveV2", (config, dialog) => releaseForcedNormalKeys(config, dialog));
// flags.midi-qol.noDeathSaves (Stable, with the condition rules): no death save
Hooks.on("dnd5e.preRollDeathSaveV2", config => {
  const subject = (config as { subject?: Actor.Implementation }).subject;
  if (!subject?.flags?.[MODULE_ID]?.noDeathSaves) return true;
  ui.notifications?.info(game.i18n?.format("midi-qol.NoDeathSaves", { name: subject.name ?? "" }) ?? "");
  return false;
});

Hooks.on("dnd5e.preConfigureInitiative", (actor, rollConfig) => {
  let { parts, data, options } = rollConfig;
  //@ts-expect-error no dnd5e-types
  const init: string = actor.system.attributes.init?.ability || GameSystemConfig.defaultAbilities?.initiative || "dex";
  // dnd5e decides from midi's flags (dnd5e's own initiative flags too), any advantage the caller passed and the
  // initiative roll mode fields and advantage rules, so suppression and overrides apply across all of them.
  const system = game.system?.id;
  const tracker = computeAdvantageFlagsSync(actor, {
    advantageFlags: ["advantage.all", "advantage.check.all", `advantage.check.${init}`, `flags.${system}.initiativeAdv`],
    disadvantageFlags: ["disadvantage.all", "disadvantage.check.all", `disadvantage.check.${init}`, `flags.${system}.initiativeDisadv`],
    noAdvantageFlags: ["noAdvantage.all", "noAdvantage.initiative", `flags.${system}.initiativeNoAdv`],
    noDisadvantageFlags: ["noDisadvantage.all", "noDisadvantage.initiative", `flags.${system}.initiativeNoDisadv`],
    systemRollModeFields: [`abilities.${init}.check.roll.mode`, "attributes.init.roll.mode", "rolls.ability.check.mode"],
    systemRules: { category: "check", rollData: { ...actor.getRollData(), roll: { ability: init, type: "initiative" } } }
  }, { advantage: !!options.advantage, disadvantage: !!options.disadvantage });
  ({ advantage: options.advantage, disadvantage: options.disadvantage } = tracker.dnd5eVerdict);

  if (foundry.utils.getProperty(actor, `flags.${game.system?.id}.initiativeHalfProficiency`) && !parts.includes("@prof")) {
    parts.push("@prof");
    // @ts-expect-error
    data.prof = new globalThis.dnd5e.documents.Proficiency(data.attributes.prof, 0.5, false);
  }
});

/** Status documents midi is deleting together with the statuses that carry them. */
const carrierDeletes = new Set<string | null>();

/**
 * Deleting a status while one of midi's statuses carries it (Invisible while the self-ending Invisible is on, from the
 * sheet, the token HUD or a macro): the delete is cancelled and redone with the carriers in the same operation. One
 * render, and DAE's dependent conditions never see the carrier alone and put the plain status back.
 */
function deleteStatusWithCarriers(effect: ActiveEffect.Implementation, options: object, userId: string): boolean | void {
  const actor = effect.parent;
  if (!(actor instanceof Actor) || !effect.id || carrierDeletes.has(effect.uuid)) return;
  const carriers = Object.entries(MIDI_IMPLYING_STATUSES).filter(([, implied]) => effect.id === getStaticID(implied))
    .map(([status]) => getStaticID(status)).filter(id => actor.effects.has(id));
  if (!carriers.length) return;
  const uuid = effect.uuid;
  carrierDeletes.add(uuid);
  actor.deleteEmbeddedDocuments("ActiveEffect", [effect.id, ...carriers])
    .catch(err => { if (!/does not exist/.test(String(err?.message ?? err))) error("midi-qol | deleteStatusWithCarriers", err); })
    .finally(() => carrierDeletes.delete(uuid));
  return false;
}
