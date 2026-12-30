import { runUsePass, PASS_HOOK_HANDLER, runUsePassBy } from "../steps/usePoints.js";
import { askOwner, yesNo } from "../lib/askOwner.js";
import { tokenFor, tokenOf } from "../lib/tokenResolver.js";
import { actorCombatants } from "../patching.js";
import { MidiActivity } from "./midiActivity.js";
import { issuePolicy, issues } from "../services/economy/issues.js";
import { getDistance } from "../services/distance/service.js";
import { ActivityUseConfiguration, RollDialogConfig, RollMessageConfig } from "../../globals.js";
import { MODULE_ID, debugEnabled, error, i18n, i18nFormat, warn } from "../../midi-qol.js";
import { Workflow } from "../Workflow.js";
import { TroubleShooter } from "../apps/TroubleShooter.js";
import { checkMechanic, configSettings } from "../settings.js";
import { saveUndoData } from "../undo.js";
import { activityHasAreaTarget, activityTargetsSelf, callActivityHooks, canSee, canSense, checkActivityRange, checkTargetsSeen, checkTotalCover, checkIncapacitated, createConditionData, evalActivationCondition, evalCondition, getSpeaker, getToken, activityHasAutoPlaceTemplate, hasUsedBonusAction, hasUsedReaction, isInCombat, logIncapacitatedCheckResult, needsBonusActionCheck, needsReactionCheck, setBonusActionUsed, hasNoReactionsMarker, activityHasEmanationNoTemplate, needsAOOCheck, getConsumptionData } from "../utils.js";
import { activityHasScaledTargetCount, shouldEnforceSingleTarget } from "./activityHelpers.js";
import { isTeleportActivity } from "./teleport.js";

/*
 * The checks a use makes before targeting, before its card and once its card exists: hooks and macros,
 * incapacitation, reaction and bonus action, components, targets, range, cover and sight.
 */

export async function setupCanSeeSense(activity: MidiActivity, usage: { workflow?: Workflow }) {
  const workflow = usage.workflow;
  if (!workflow) return;
  // Sight between canvas tokens: a target with no canvas token is neither seen nor sensed
  for (let target of workflow.targets.tokens) {
    // TODO: inconsistent with no workflow.token: tokenCanSense true, targetCanSense false
    const tokenCanSense = workflow.token ? canSense(workflow.token, target, globalThis.MidiQOL.InvisibleDisadvantageVisionModes, { forceVision: true }) : true;
    const targetCanSense = workflow.token ? canSense(target, workflow.token, globalThis.MidiQOL.InvisibleDisadvantageVisionModes, { forceVision: true }) : false;
    // Per target: the targets that sense the actor (they held the actor's token, set by each target in turn)
    if (targetCanSense) workflow.targetsCanSense.add(target);
    else workflow.targetsCanSense.delete(target);
    if (tokenCanSense) workflow.tokenCanSense.add(target);
    else workflow.tokenCanSense.delete(target);
    const tokenCanSee = workflow.token ? canSee(workflow.token, target, { forceVision: true }) : true;
    const targetCanSee = workflow.token ? canSee(target, workflow.token, { forceVision: true }) : false;
    if (targetCanSee) workflow.targetsCanSee.add(target);
    else workflow.targetsCanSee.delete(target);
    if (tokenCanSee) workflow.tokenCanSee.add(target);
    else workflow.tokenCanSee.delete(target);
  }

  // Blood Sense: treat wounded targets within bloodsense range as sensed/seen
  if (workflow.token?.actor) {
    const bloodsenseRange = Number(foundry.utils.getProperty(workflow.token.actor, `flags.${MODULE_ID}.bloodsense`) ?? 0);
    if (bloodsenseRange > 0) {
      for (const target of workflow.targets.tokens) {
        if (workflow.tokenCanSense.has(target) && workflow.tokenCanSee.has(target)) continue;
        const targetToken = tokenOf(tokenFor(target));
        if (!targetToken?.actor) continue;
        // @ts-expect-error no dnd5e-types
        const hp = targetToken.actor.system.attributes?.hp;
        if (!hp || hp.value >= hp.max) continue; // not wounded
        const distance = getDistance(workflow.token, targetToken, { wallsBlock: false });
        if (distance >= 0 && distance <= bloodsenseRange) {
          workflow.tokenCanSense.add(target);
          workflow.tokenCanSee.add(target);
        }
      }
    }
  }
  workflow.recordSight();
}

export async function preTargetingChecks(activity: MidiActivity, usage: ActivityUseConfiguration, dialog: RollDialogConfig, message: RollMessageConfig, optionsConfig: any = {}): Promise<boolean> {
  const workflow = usage.workflow;
  const removeWorkflow = (workflow) => {
    return false;
  }
  if (!workflow) return false;
  let options: any = { none: false, checkAoO: true, checkReaction: true, checkBonusAction: true, checkAllowIncapacitated: false, callMacros: true, callHooks: true, checkTargets: true, checkComponents: true, checkUse: true }
  if (optionsConfig.none) options = optionsConfig;
  options = foundry.utils.mergeObject(options, optionsConfig, { insertKeys: true, overwrite: true });
  if (usage.midiOptions?.proceedChecks?.none) options = usage.midiOptions!.proceedChecks;
  options = foundry.utils.mergeObject(options, usage.midiOptions?.proceedChecks ?? {}, { insertKeys: true, overwrite: true });
  let cancelWorkflow: boolean | undefined;

  if (options.checkAllowIncapacitated && !usage.midiOptions?.workflowOptions?.allowIncapacitated && activity.actor) {
    const [incapacitated] = await issues(activity, { workflow, only: ["incapacitated"] });
    if (incapacitated) {
      logIncapacitatedCheckResult(activity.actor.name ?? "", incapacitated.label, debugEnabled > 0, true);
      if (issuePolicy(incapacitated, activity.actor) === "enforce") return removeWorkflow(usage.workflow);
    }
  }

  // A hook that says no cancels the use before the pass's macros, as at every other pass (until 14.20.0 the macros still ran here)
  const preTargetingHooks = async (point?: { cancel(): void }) => {
    if (!options.callHooks) return;
    cancelWorkflow = await callActivityHooks(activity, "midi-qol.preTargeting", { activity: activity, token: workflow.token, config: usage, dialog, message }) === false;
    cancelWorkflow ||= await callActivityHooks(activity, "midi-qol.preTargetingV2", { workflow, usage, dialog, message }) === false;
    if (cancelWorkflow) point?.cancel();
  };
  if (!workflow) await preTargetingHooks();
  else if (!await runUsePass(workflow, "preTargeting", async point => {
    if (!options.callMacros) return;
    const results = await workflow.callPassMacros("preTargeting", { data: { usage, dialog, message }, ammunition: false });
    if (results.some(i => i === false)) point.cancel();
  }, { usage, dialog, message }, preTargetingHooks)) cancelWorkflow = true;
  if (cancelWorkflow) return removeWorkflow(usage.workflow);
  return true;
}

export async function preChatChecks(activity: MidiActivity, usage: ActivityUseConfiguration, dialog: RollDialogConfig, message: RollMessageConfig, optionsConfig: any = {}): Promise<boolean> {
  const workflow = usage.workflow;
  const removeWorkflow = (workflow) => {
    return false;
  }
  if (!workflow) return false;
  let options: any = { none: false, checkReaction: true, checkBonusAction: true, checkAllowIncapacitated: false, callMacros: true, callHooks: true, checkTargets: true, checkComponents: true, checkUse: true }
  if (optionsConfig.none) options = optionsConfig;
  else
    options = foundry.utils.mergeObject(options, optionsConfig, { insertKeys: true, overwrite: true });
  if (usage.midiOptions?.proceedChecks?.none) options = usage.midiOptions.proceedChecks;
  else
    options = foundry.utils.mergeObject(options, usage.midiOptions?.proceedChecks ?? {}, { insertKeys: true, overwrite: true });

  {
    const { proceed, cancelledBy } = await runUsePassBy(workflow, "preItemRoll", async point => {
      if (!options.callMacros) return;
      const results = await workflow.callPassMacros("preItemRoll", { data: { usage, dialog, message }, ammunition: false });
      if (results.some(i => i === false)) point.cancel();
    }, { usage, dialog, message }, async point => {
      // A hook that says no, or aborts the use, stops it before the pass's macros
      if (!options.callHooks) return;
      let hookAbort = await callActivityHooks(activity, "midi-qol.preItemRoll", { activity: activity, token: workflow.token, config: usage, dialog, message }) === false;
      hookAbort ||= await callActivityHooks(activity, "midi-qol.preItemRollV2", { workflow, usage, dialog, message }) === false;
      if (hookAbort || workflow.aborted) point.cancel();
    });
    if ((options.callMacros && workflow.aborted) || !proceed) {
      const blockedByHook = cancelledBy === PASS_HOOK_HANDLER;
      console.warn(`midi-qol | ${blockedByHook ? "attack roll blocked by preItemRoll hook" : "item roll blocked by preItemRoll macro"}`);
      workflow.aborted = true;
      await workflow.performState("midi-qol.Abort")
      return removeWorkflow(workflow);
    }
  }

  if (options.checkUse && activity.useCondition && activity.effectiveActivationType !== "reaction") { // reactions condition evaluation is handled elsewhere
    if (!(await evalActivationCondition(workflow, activity.useCondition, workflow.targets.documents[0], { async: true }))) {
      const message = `${activity.useConditionReason} ${activity.actor?.name} unable to use ${activity.item.name}:${activity.name}`;
      if (!(usage.midiOptions?.noUseWarning || usage.midiOptions?.workflowOptions?.noUseWarning))
        ui.notifications?.warn(message);
      else
        console.warn(`midi-qol | preChatChecks | ${message} `);
      return removeWorkflow(workflow);
    }
  }

  // Issues acted on as the use starts (a spell's components, raging, a module's): each by its policy, enforce refuses,
  // warn tells; budget issues are the economy checks' (below), incapacitated ValidateRoll's, two-handed the roll's
  const skipped = options.checkComponents ? [] : ["noVerbal", "noSomatic", "noMaterial"];
  const atUse = (await issues(activity, { workflow })).filter(issue => !issue.kind && (issue.actedOn ?? "use") === "use" && !skipped.includes(issue.id));
  if (activity.actor) {
    const policies = atUse.map(issue => ({ issue, policy: issuePolicy(issue, activity.actor!) }));
    const refused = policies.find(p => p.policy === "enforce");
    if (refused) {
      ui.notifications?.warn(refused.issue.label);
      return removeWorkflow(usage.workflow);
    }
    for (const { issue } of policies.filter(p => p.policy === "warn")) ui.notifications?.warn(issue.label);
  }
  // The bonus action and reaction checks: here, or after dnd5e's usage dialog (use.ts), so a use option chosen there
  // (Quickened Spell) is checked at the cost it ends with
  const economyOptions: EconomyCheckOptions = { checkReaction: options.checkReaction, checkAoO: options.checkAoO, checkBonusAction: options.checkBonusAction };
  if (optionsConfig.deferEconomy) {
    workflow.deferredEconomy = { options: economyOptions, usage };
    return true;
  }
  return economyChecks(activity, usage, economyOptions);
}


export interface EconomyCheckOptions { checkReaction?: boolean, checkAoO?: boolean, checkBonusAction?: boolean }

/**
 * A warning the user making the use answers (Enforce actions: warn), listed among the player waits: yes goes on. No
 * deadline; a GM answering from the player list goes on (a warning, not a refusal); closed, the use is cancelled
 */
export async function confirmUse(actor: Actor.Implementation | null | undefined, title: string, content: string): Promise<boolean> {
  const answer = await askOwner<string>(actor, { user: game.user, kind: "confirm", title: i18n(title), content: `<p>${i18n(content)}</p>`,
    buttons: yesNo(), timeoutMs: 0, fallback: () => "yes" });
  return answer === "yes";
}

/**
 * The use's reaction (an attack outside its turn is an opportunity attack) and bonus action against the economy's
 * policy: enforce refuses, warn asks. Classifies the use (workflow.AoO, itemUsesReaction, itemUsesBonusAction) for the
 * charge after the card. False: the use stops.
 */
export async function economyChecks(activity: MidiActivity, usage: ActivityUseConfiguration, options: EconomyCheckOptions): Promise<boolean> {
  const workflow = usage.workflow;
  if (!workflow) return false;
  const removeWorkflow = (_workflow?: Workflow) => false;
  workflow.AoO = false;
  workflow.itemUsesReaction = false;
  const reactingActor = activity.actor;
  // What the use spends (lib/useConsume.ts): a part it doesn't spend isn't checked either
  const consume = workflow.consume ?? {};
  const inReactionContext = consume.reaction !== false && !!reactingActor?.inCombat;
  // Classified unless the caller says otherwise; follows checkReaction when not given. An attack per target's
  // per-target uses check no reactions (the first use did) but classify every target.
  if (inReactionContext && reactingActor && (options.checkAoO ?? options.checkReaction)) {
    const isTurn = game.combat?.combatant === actorCombatants(reactingActor)[0];
    if (!isTurn && needsAOOCheck(reactingActor) && activity.attack && activity.effectiveActivationType !== "special")
      workflow.AoO = true;
  }
  if (inReactionContext && reactingActor && options.checkReaction) {
    if (["reaction", "reactiondamage", "reactionmanual", "reactionpreattack"].includes(activity.effectiveActivationType ?? "")
      && (activity.activation?.cost ?? 1) > 0) {
      workflow.itemUsesReaction = true;
    }

    if (workflow.AoO) workflow.itemUsesReaction = true;
    // Taken as the creature's reaction (`consume.reaction: true`: a reaction prompt's, a reaction offer's), whatever its
    // casting time (War Caster's spell in place of an opportunity attack), unless it is a reaction costing none
    if (consume.reaction === true && (activity.activation?.cost ?? 1) > 0) workflow.itemUsesReaction = true;

    // The budget issue and its policy: warn asks, enforce refuses, show and off let it go
    const [reactionUsed] = workflow.itemUsesReaction && reactingActor.inCombat ? await issues(activity, { workflow, only: ["reactionUsed"] }) : [];
    const reactionPolicy = reactionUsed ? issuePolicy(reactionUsed, reactingActor) : "off";
    if (reactionUsed && reactionPolicy === "enforce") {
      ui.notifications?.warn(reactionUsed.label);
      await workflow.performState("midi-qol.Abort");
      return removeWorkflow(usage.workflow);
    }
    if (reactionPolicy === "warn") {
      const shouldRoll = await confirmUse(reactingActor, "midi-qol.EnforceReactions.Title", "midi-qol.EnforceReactions.Content");
      if (!shouldRoll) {
        await workflow.performState("midi-qol.Abort");
        return removeWorkflow(usage.workflow);
      }
    }
  }

  workflow.itemUsesBonusAction = false;
  // needsBonusActionCheck() is deliberately not in the condition: it is false for "displayOnly", so the used-bonus-
  // action marker would never be applied (setBonusActionUsed admits "displayOnly"). Only the prompt depends on it.
  if (consume.bonusAction !== false && options.checkBonusAction && activity.actor?.inCombat) {
    // A use that is the creature's reaction costs only the reaction
    workflow.itemUsesBonusAction = !workflow.itemUsesReaction && ["bonus"].includes(activity.effectiveActivationType ?? "");
    const [bonusUsed] = workflow.itemUsesBonusAction ? await issues(activity, { workflow, only: ["bonusActionUsed"] }) : [];
    const bonusPolicy = bonusUsed ? issuePolicy(bonusUsed, activity.actor) : "off";
    if (bonusUsed && bonusPolicy === "enforce") {
      ui.notifications?.warn(bonusUsed.label);
      await workflow.performState("midi-qol.Abort");
      return removeWorkflow(usage.workflow);
    }
    if (bonusPolicy === "warn") {
      const shouldRoll = await confirmUse(activity.actor, "midi-qol.EnforceBonusActions.Title", "midi-qol.EnforceBonusActions.Content");
      if (!shouldRoll) {
        await workflow.performState("midi-qol.Abort");
        return removeWorkflow(usage.workflow);
      }
    }
  }

  // The action (Enforce actions): an attack the Attack action still has, a granted one or its Multiattack's raises nothing
  if (consume.action !== false && options.checkBonusAction && activity.actor?.inCombat) {
    const [actionUsed] = await issues(activity, { workflow, only: ["actionUsed"] });
    const actionPolicy = actionUsed ? issuePolicy(actionUsed, activity.actor) : "off";
    if (actionUsed && actionPolicy === "enforce") {
      ui.notifications?.warn(actionUsed.label);
      await workflow.performState("midi-qol.Abort");
      return removeWorkflow(usage.workflow);
    }
    if (actionUsed && actionPolicy === "warn") {
      const shouldRoll = await confirmUse(activity.actor, "midi-qol.EnforceActions.Name", "midi-qol.EnforceActions.Content");
      if (!shouldRoll) {
        await workflow.performState("midi-qol.Abort");
        return removeWorkflow(usage.workflow);
      }
    }
  }
  return true;
}

export async function postChatCardChecks(activity: MidiActivity, usage: ActivityUseConfiguration, dialog: RollDialogConfig, message: RollMessageConfig, optionsConfig: any = {}): Promise<boolean> {
  const workflow = usage.workflow;
  const removeWorkflow = async (workflow: Workflow) => {
    Workflow.removeWorkflow(workflow.id);
    const consumed = getConsumptionData(workflow.chatCard);
    if (!foundry.utils.isEmpty(consumed)) {
      await workflow.activity.refund(consumed);
    }
    await Workflow.deleteAbortedCard(workflow.chatCard);
    return false
  };
  if (debugEnabled > 0)
    warn("MidiQOL | postChatCardChecks | Called", activity);
  if (!workflow) return false;
  let options: any = { none: false, checkAoO: true, checkReaction: true, checkBonusAction: true, checkAllowIncapacitated: false, callMacros: true, callHooks: true, checkTargets: true, checkComponents: true, checkUse: true }
  if (optionsConfig.none) options = optionsConfig;
  else
    options = foundry.utils.mergeObject(options, optionsConfig, { insertKeys: true, overwrite: true });
  if (usage.midiOptions?.proceedChecks?.none) options = usage.midiOptions.proceedChecks;
  else
    options = foundry.utils.mergeObject(options, usage.midiOptions?.proceedChecks ?? {}, { insertKeys: true, overwrite: true });
  try {
    // After the chat card: needs the targets
    let isEmanationTargeting = activityHasAutoPlaceTemplate(activity) || activityHasEmanationNoTemplate(activity);
    let isAoETargeting = !isEmanationTargeting && activityHasAreaTarget(activity);
    let selfTarget = activityTargetsSelf(activity);
    const inCombat = activity.actor && isInCombat(activity.actor);
    // A readied use (deferred) gets its targets when it is released
    const deferred = !!(usage.midiOptions?.workflowOptions as { deferred?: unknown } | undefined)?.deferred;
    const requiresTargets = !deferred && (configSettings.requiresTargets === "always"
      || (configSettings.requiresTargets === "tokens" && (canvas?.scene?.tokens.size ?? 0) > 0)
      || (configSettings.requiresTargets === "combat" && inCombat));
    let speaker = getSpeaker(activity.actor!);
    // A teleport's targets only come along, unless it moves nothing but them
    const teleportNeedsNoTargets = isTeleportActivity(activity)
      && !["targets", "swap"].includes(activity.midiTeleport?.movers ?? "default");

    let shouldAllowRoll = !options.checkTargets || !requiresTargets
      || (workflow.targets.count > 0)
      || teleportNeedsNoTargets
      || (activity.target?.affects.type ?? "") === ""
      || selfTarget
      || isAoETargeting // auto targeted
      || isEmanationTargeting // auto targeted
      || (!activity.attack && !activity.hasDamage && !activity.hasSave); // nothing rolled: effects only

    if (!shouldAllowRoll) {
      ui.notifications?.warn(i18n("midi-qol.noTargets"));
      return removeWorkflow(workflow);
    }

    // A scaled target count is enforced by WorkflowState_AoETargetConfirmation, where the user can adjust the targets
    // after seeing the scaled count
    let allowedTargets: number;
    const hasExplicitCount = activity.target?.affects?.count && activity.target.affects.count !== "";
    if (hasExplicitCount && !activityHasScaledTargetCount(activity)) {
      allowedTargets = Number(activity.target.affects.count);
    } else if (options.checkTargets && requiresTargets && shouldEnforceSingleTarget(activity)) {
      allowedTargets = 1;
    } else {
      allowedTargets = Infinity;
    }

    const creatureTargetTypes = ["creature", "enemy", "ally", "willing"];
    if (options.checkTargets && requiresTargets && !isEmanationTargeting && !isAoETargeting && !teleportNeedsNoTargets
        && creatureTargetTypes.includes(activity.target?.affects?.type) && workflow.targets.count === 0) {
      ui.notifications?.warn(i18n("midi-qol.noTargets"));
      if (debugEnabled > 0) warn(`${game.user?.name} attempted to roll with no targets selected`);
      return removeWorkflow(workflow);
    }

    // An area's targets are the area's: the activity's count doesn't limit them
    if (options.checkTargets && requiresTargets && workflow.targets.count > allowedTargets && !workflow.workflowOptions?.areaTargets) {
      ui.notifications?.warn(i18nFormat("midi-qol.wrongNumberTargets", { allowedTargets }));
      if (debugEnabled > 0) warn(`${game.user?.name} ${i18nFormat(`midi-qol.${MODULE_ID}.wrongNumberTargets`, { allowedTargets })}`);
      return removeWorkflow(workflow);
    }

    let tokenToUse: foundry.canvas.placeables.Token.Implementation | undefined;
    if (speaker.token) tokenToUse = canvas.tokens?.get(speaker.token);
    // Range, cover and sight are measured to the targets with a canvas token
    // An area's rule chose the targets (a region's use): the area reaches them, whatever the user's own range
    const areaTargets = !!workflow.workflowOptions?.areaTargets;
    const rangeDetails = checkActivityRange(activity, tokenToUse, new Set(workflow.targets.tokens), checkMechanic("checkRange") !== "none" && !isAoETargeting && !workflow.AoO && !areaTargets)
    if (checkMechanic("checkRange") !== "none" && !isAoETargeting && !isEmanationTargeting && !workflow.AoO && !areaTargets && speaker.token) {
      if (tokenToUse && workflow.targets.tokens.length > 0) {
        if (rangeDetails.result === "fail")
          return removeWorkflow(workflow);
        else {
          tokenToUse = rangeDetails.attackingToken?.object ?? undefined;
        }
      }
    }


    const targetsCreatures = !!activity.attack || !["", "self"].includes(activity.target?.affects?.type ?? "");
    if (!isAoETargeting && !isEmanationTargeting && targetsCreatures && !checkTotalCover(activity, tokenToUse, workflow.targets.tokens))
      return removeWorkflow(workflow);
    if (!isAoETargeting && !isEmanationTargeting && !checkTargetsSeen(activity, tokenToUse, workflow.targets.tokens))
      return removeWorkflow(workflow);

    if (!workflow) return false;
    workflow.token = tokenToUse;
    workflow.rangeDetails = rangeDetails;

    if (configSettings.undoWorkflow) await saveUndoData(workflow);

    const ammoConsumption = activity.consumption?.targets?.find(t => t.type === "ammo");
    if (ammoConsumption?.target) {
      workflow.ammunition = activity.actor?.items.get(ammoConsumption.target);
    }
  } catch (err) {
    const message = `postChatCardChecks error for ${activity.actor?.name} ${activity.name} ${activity.uuid}`;
    TroubleShooter.recordError(err, message);
    throw err;
  }
  return true;
}
