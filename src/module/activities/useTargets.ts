import { tokenFor, tokenOf } from "../lib/tokenResolver.js";
import { MidiActivity } from "./midiActivity.js";
import { TokenDocumentSet, memberCount } from "../lib/tokenDocumentSet.js";
import { ActivityUseConfiguration, RollDialogConfig, RollMessageConfig } from "../../globals.js";
import { error, i18nFormat } from "../../midi-qol.js";
import { activityTargetFilter } from "../lib/targetFilter.js";
import { TroubleShooter } from "../apps/TroubleShooter.js";
import { configSettings } from "../settings.js";
import { activityHasAreaTarget, activityTargetsSelf, getActivityAutoTargetAction, getOrCreateTokenForActor, validTargetTokens, userTargetsKeepingUndrawn, updateUserTargets, isValidTarget } from "../utils.js";
import { preTemplateTargets, requiresTargetConfirmation } from "./activityHelpers.js";
import { useStandIns } from "../services/genericActions/objectSurface.js";

/* A use's targets: set up from the caller, the player and the activity; confirmed. */

/**
 * Sets a use's targets on its workflow: those it was given, the player's (confirmed when target confirmation applies),
 * or the actor's token for a self-targeting activity, less any failing the activity's target condition. Returns false
 * without a workflow or when confirmation is cancelled.
 * @param activity the activity being used
 * @param config the use's configuration: its `workflow` and `midiOptions`
 * @param dialog dnd5e's dialog configuration (not read)
 * @param message dnd5e's message configuration (not read)
 */
/**
 * A player's attack whose only target is the attacker (their own token targeted by mistake): true when Confirm attacks
 * on yourself (user setting) is on and the use leaves target confirmation to the user. Its targets: those snapshot at
 * the use's start, else the user's.
 */
function attacksOwnToken(activity: MidiActivity, config: ActivityUseConfiguration): boolean {
  if (activity.type !== "attack" || !activity.actor) return false;
  if (["none", "never"].includes(config.midiOptions?.workflowOptions?.targetConfirmation ?? "")) return false;
  // CONFIG.debug.midiConfirmSelfAttack: true/false overrides the setting (tests)
  const forced = (CONFIG.debug as { midiConfirmSelfAttack?: boolean }).midiConfirmSelfAttack;
  if (forced === false || (forced !== true && game.settings?.get("midi-qol", "ConfirmSelfAttack") === false)) return false;
  const snapshot = config.midiOptions?.workflowOptions?.preSelectedTargetUuids;
  const targets = snapshot?.length ? snapshot.map(uuid => fromUuidSync(uuid) as TokenDocument.Implementation | null) : [...(game.user?.targets ?? [])].map(t => t.document);
  return targets.length === 1 && targets[0]?.actor === activity.actor;
}

export async function setupTargets(activity: MidiActivity, config: ActivityUseConfiguration, dialog: RollDialogConfig, message: RollMessageConfig): Promise<boolean> {
  if (!config.workflow) {
    const errMessage = "MidiQOL | MidiActivity | setupTargets | No workflow found";
    error(errMessage);
    TroubleShooter.recordError(new Error("No workflow found"), errMessage);
    return false;
  }
  const workflow = config.workflow;
  // Given targets are the use's, unless its area picks them (an area that doesn't auto-target keeps them: Daylight on
  // an object, its emanation following the creature given)
  const hasTargetsToUse = memberCount(config.midiOptions?.targetsToUse) > 0
    && (!activityHasAreaTarget(activity) || getActivityAutoTargetAction(activity) === "none");
  const isSelfTargetActivity = activityTargetsSelf(activity);
  // Attacking its own token: warned, and the target confirmation shown so the right target can be picked
  if (!hasTargetsToUse && attacksOwnToken(activity, config)) {
    const why = i18nFormat("midi-qol.ConfirmSelfAttack.Warning", { actor: activity.actor?.name ?? "", item: activity.item?.name ?? activity.name ?? "" });
    ui.notifications?.warn(why);
    foundry.utils.setProperty(config, "midiOptions.workflowOptions.targetConfirmation", "always");
    foundry.utils.setProperty(config, "midiOptions.targetConfirmationReason", why);
  }
  // The player's targets are the use's targets only where the player decides (confirmation) or the use took the
  // player's targets: an automated use (given its targets) and self-targeting leave them alone
  let syncUserTargets = false;
  if (!isSelfTargetActivity && (requiresTargetConfirmation(activity, config.midiOptions ?? {})
    || configSettings.enforceSingleWeaponTarget)) {
    syncUserTargets = true;
    // The confirmation dialog shows the player's targets: the given ones, when the use was given some
    if (hasTargetsToUse) {
      const given = config.midiOptions!.targetsToUse!;
      const tokenIds = (given instanceof TokenDocumentSet ? given.documents : Array.from(given)).map(t => (t as Token | TokenDocument).id).filter((id): id is string => !!id);
      updateUserTargets(tokenIds);
    }
    if (!(await preTemplateTargets(activity, config.midiOptions ?? {})))
      return false;
    // Confirmation was shown: the user's final selection, keeping given targets with no canvas token (it can't show them)
    workflow.setTargets(validTargetTokens(hasTargetsToUse ? userTargetsKeepingUndrawn(config.midiOptions!.targetsToUse) : new Set(game.user?.targets)));
  } else if (hasTargetsToUse) {
    // Straight from the given set: game.user.targets may be changed by concurrent effects
    workflow.setTargets(validTargetTokens(config.midiOptions!.targetsToUse!));
    // Given its targets: later states keep them rather than re-reading the user's, which another use can change meanwhile.
    workflow.workflowOptions.ignoreUserTargets = true;
  } else {
    let selfTarget = activityTargetsSelf(activity);
    // @ts-expect-error no dnd5e-types
    if (activity.item.type === "tool" && !activity.target?.affects.type)
      selfTarget = true;
    if (!selfTarget) {
      // The use took the player's targets (unless told to ignore them)
      syncUserTargets = !config.midiOptions?.ignoreUserTargets;
      // The snapshot taken at the start of use(), before any await: concurrent workflows may clear
      // game.user.targets (updateUserTargets([])) during async gaps
      const snapshotUuids = config.midiOptions?.workflowOptions?.preSelectedTargetUuids;
      const ignoreUser = config.midiOptions?.ignoreUserTargets;
      const userTargets = snapshotUuids?.length ? new TokenDocumentSet(snapshotUuids) : ignoreUser ? new Set<Token.Implementation>() : new Set(game.user?.targets);
      workflow.setTargets(validTargetTokens(userTargets));
    } else {
      foundry.utils.setProperty(config, "midiOptions.workflowOptions.targetConfirmation", "none");
      let potentialTarget = tokenOf(tokenFor(activity.actor, { create: true }));
      workflow.setTargets(new Set());
      if (potentialTarget) workflow.setTargets(workflow.targets.add(potentialTarget));
    }
  }
  // The activity's target condition: those that don't meet it are not its targets (the confirmation dialog, when shown,
  // already refused them). An area's are filtered as its template's are worked out
  const filter = isSelfTargetActivity || activityHasAreaTarget(activity) ? undefined : activityTargetFilter(activity, workflow);
  if (filter) {
    const refused = workflow.targets.documents.filter(document => !filter(document));
    if (refused.length) {
      workflow.setTargets(new Set(workflow.targets.documents.filter(document => filter(document))));
      ui.notifications?.warn(i18nFormat("midi-qol.TargetCondition.Refused", { names: refused.map(document => document.name).join(", "), activity: activity.name ?? activity.item?.name ?? "" }));
    }
  }
  // A use that may target objects: the stand-ins a provider gives it (the user's targeted object's) are among its targets
  if (!hasTargetsToUse && !isSelfTargetActivity && !config.midiOptions?.ignoreUserTargets) {
    const standIns = (await useStandIns(activity as never, tokenFor(activity.actor) ?? undefined)).filter(token => !workflow.targets.documents.includes(token));
    if (standIns.length) workflow.setTargets(new Set([...workflow.targets.documents, ...standIns]));
  }
  if (canvas.scene && syncUserTargets) {
    const tokensIdsToUse: Array<string | null> = workflow.targets.tokens.filter(t => isValidTarget(t, { standIns: true })).map(t => t.id);
    updateUserTargets(tokensIdsToUse);
  }
  return true;
}

export async function confirmTargets(activity: MidiActivity): Promise<void> {
}
