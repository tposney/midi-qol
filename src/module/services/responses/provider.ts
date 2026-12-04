import type { Activity } from "../../../globals.js";
import { configSettings } from "../../settings.js";
import { debugEnabled, warn } from "../../../midi-qol.js";
import { evalReactionActivationCondition, isActivityType, maxCastLevel, reactionTriggerLabelFor } from "../../utils.js";
import type { ResponseContributor } from "./service.js";
import { TroubleShooter } from "../../apps/TroubleShooter.js";
import { eventDataFor } from "../../lib/entries/responseEvents.js";
import { allItemEntries } from "../../lib/entries/engine.js";
import { activityOf } from "../../lib/entries/config.js";
import { reactsForOthers, withinReach } from "../../lib/reactionReach.js";
import { keyResponders, registerResponderKeys } from "../../lib/entries/engine.js";
import { REACTION_TRIGGERS } from "../../steps/reactionTriggers.js";

/*
 * midi's own reaction contributor: the creature's items with a reaction activity it can use now (attuned, prepared,
 * a slot or uses left, the reaction not spent unless it costs none) whose reaction condition is met (no condition: the
 * attack hit). Its condition also has `event`, as an entry's has; the activity is used on the reacting player's client
 * (its slot, its targets), not as an entry.
 */
/** The activities an item's entries name as their cost (`activity`), an overlay's entries included */
function entryCostActivities(item: Item.Implementation): Set<string> {
  return new Set(allItemEntries(item).map(f => typeof f.entry.activity === "string" ? activityOf(item, f.entry.activity)?.id : undefined).filter((id): id is string => typeof id === "string"));
}

/** The triggers asked only by name, and the registry key an item naming one is under */
const NAMED_LABELS = REACTION_TRIGGERS.filter(trigger => trigger.named).map(trigger => trigger.label);
const namedKey = (label: string) => `reaction.${label}`;

/**
 * The named triggers an item's reactions name in their conditions (`reaction === "isCrit"`): of the activities
 * midiItemReactions would offer (a reaction activation, not a cast's cached spell item), with a cast's spell's and a
 * forward's activity's conditions, as it reads them
 */
export function namedReactionLabels(item: Item.Implementation): string[] {
  if (item.getFlag("dnd5e", "cachedFor")) return [];
  // @ts-expect-error no dnd5e-types
  const activities = item.system.activities as { get(id: string): { reactionCondition?: string } | undefined, [Symbol.iterator](): Iterator<Activity> } | undefined;
  if (!activities) return [];
  const named = new Set<string>();
  for (const activity of activities) {
    if (!String(activity.effectiveActivationType ?? activity.activation?.type ?? "").includes("reaction")) continue;
    const forwarded = (activity.type as string) === "forward" ? activities.get((activity as { activity?: { id?: string } }).activity?.id ?? "") : undefined;
    const conditions = [activity.reactionCondition, forwarded?.reactionCondition,
      ...((activity as { cachedSpell?: { system?: { activities?: Iterable<{ reactionCondition?: string }> } } }).cachedSpell?.system?.activities ?? [])].map(c => typeof c === "string" ? c : (c as { reactionCondition?: string } | undefined)?.reactionCondition);
    for (const label of NAMED_LABELS) if (conditions.some(condition => typeof condition === "string" && condition.includes(label))) named.add(label);
  }
  return [...named];
}

/**
 * Whether one of these creatures has a reaction that names the trigger label: from the responders registry (items
 * are on it under the triggers they name, added as they are prepared), so the usual answer, nobody, costs a lookup
 */
export function namesReactionTrigger(actors: readonly (Actor.Implementation | null | undefined)[], label: string): boolean {
  const candidates = keyResponders(namedKey(label));
  if (!candidates?.size) return false;
  let found = false;
  for (const uuid of candidates) {
    const actor = actors.find(a => a?.uuid && uuid.startsWith(`${a.uuid}.`));
    if (!actor) continue;
    const item = fromUuidSync(uuid, { strict: false });
    if (item instanceof Item && namedReactionLabels(item).includes(label)) found = true;
    else candidates.delete(uuid);
  }
  return found;
}

/** Whether anything at all is on the registry for the trigger (before looking for who is near) */
export function anyNamesReactionTrigger(label: string): boolean {
  return !!keyResponders(namedKey(label))?.size;
}

/** Items are on the registry under the named triggers their reactions name */
export function registerNamedReactions(): void {
  registerResponderKeys("midi-qol.namedReactions", item => namedReactionLabels(item).map(namedKey));
}

export const midiItemReactions: ResponseContributor = {
  // Reactions about another creature: those that react for creatures within their reach (lib/reactionReach.ts)
  aboutOthers: true,
  async for({ target, usedReaction, triggerType, options, eventId, about }) {
    if (!target.actor) return [];
    const other = about && about !== target ? about : undefined;
    const reactions: Activity[] = [];
    const maxLevel = maxCastLevel(target.actor);
    const items = target.actor.items;
    for (let item of items) {
      // @ts-expect-error no clue when this can happen
      const theItem: Item.Implementation = item instanceof Item ? item : item.baseItem;
      // @ts-expect-error no dnd5e-types
      if (!theItem.system.activities) continue;
      // If the spell is a proxy for a cast ativity skip
      if (!!item.getFlag("dnd5e", "cachedFor")) continue;
      // An activity an entry names as its cost is offered as that entry (lib/entries/responseEvents.ts), not again here
      const entryCosts = entryCostActivities(theItem);
      // @ts-expect-error no dnd5e-types
      for (let activity of theItem.system.activities) {
        try {
          if (entryCosts.has(activity.id)) continue;
          const activationType = activity.effectiveActivationType ?? activity.activation?.type;
          if (!activationType?.includes("reaction")) continue;
          // What dnd5e would refuse (a spell under 6.1's antimagic status, its own visibility rules) isn't offered
          if (activity.canUse === false) continue;
          if (activationType !== "reaction") {
            console.warn(`midi-qol | itemReaction | item ${item.name} ${activity.name} has a reaction type of ${activationType} which is deprecated - please update to reaction and reaction conditions`)
          }
          if ((activity.activation?.value ?? 1) > 0 && usedReaction) continue; // TODO can't specify 0 cost reactions in dnd5e 4.x - have to find another way
          // @ts-expect-error no dnd5e-types
          if (!item.system.attuned && item.system.attunement === "required") continue;
          let reactionCondition = activity.reactionCondition;
          // For cast activities, also check the spell's reaction condition from the activity that will be used
          if (isActivityType(activity, "cast") && activity.cachedSpell) {
            const spell = activity.cachedSpell;
            // The first usable activity is what spell.use() uses
            const spellActivity = spell.system?.activities?.filter((a: any) => a.canUse)?.[0];
            const spellCondition = spellActivity?.reactionCondition || "";
            if (reactionCondition && spellCondition) {
              reactionCondition = `(${reactionCondition}) && (${spellCondition})`;
            } else {
              reactionCondition = reactionCondition || spellCondition;
            }
          }
          // A forward (dnd5e's free casting of a granted spell) is checked as the activity it forwards to
          // @ts-expect-error no dnd5e-types
          const forwarded = activity.type === "forward" ? theItem.system.activities.get(activity.activity?.id) : undefined;
          if (activity.type === "forward" && !forwarded) continue;
          if (forwarded?.reactionCondition)
            reactionCondition = reactionCondition ? `(${reactionCondition}) && (${forwarded.reactionCondition})` : forwarded.reactionCondition;
          // @ts-expect-error no dnd5e-types
          const isSpell = item.type === "spell";
          if (isSpell) {
            if (configSettings.ignoreSpellReactionRestriction) {
              reactions.push(activity);
              continue;
            }
            // @ts-expect-error no dnd5e-types
            if (item.system.prepared === 0 && item.system.method === "spell") continue;
            // No slot of the required level left
            // @ts-expect-error no dnd5e-types
            if (!forwarded && item.system.level > 0 && !["atwill", "innate"].includes(item.system.method) && item.system.level > maxLevel) continue;
          }

          // dnd5e's consumption checks; as dnd5e's forward use, the forwarded activity pays the forward's consumption
          const checked = forwarded ?? activity;
          const config = checked._prepareUsageConfig(forwarded
            ? { create: false, cause: { activity: activity.relativeUUID }, consume: { resources: false, spellSlot: false } }
            : { create: false });
          if (isSpell) foundry.utils.setProperty(config, "consume.spellSlot", false);
          const canUse = await checked._prepareUsageUpdates(config, { returnErrors: true });
          if (canUse instanceof Array) continue; // insufficient uses available
          // Another creature's trigger: only a reaction about another creature that reaches it
          if (other && !((reactsForOthers(activity) || reactsForOthers(forwarded)) && withinReach(forwarded ?? activity, target, other))) continue;
          if (!reactionCondition) {
            reactionCondition = 'reaction === "isHit"';
          }
          // `self` the reacting creature, `target` the one the trigger is about; the event (attack total and AC, the
          // save, the damage worked out) as entries see it
          const returnvalue = await evalReactionActivationCondition(options.workflow, reactionCondition, other ?? target, { async: true, self: target,
            extraData: { reaction: reactionTriggerLabelFor(triggerType), eventId,
              event: eventDataFor(options.workflow, other ?? target, eventId) ?? options?.event ?? {} } });
          if (debugEnabled > 0) warn(`for ${target.actor.name} ${theItem.name} using condition ${reactionCondition} condition ${returnvalue}`, options.workflow?.conditionData);
          if (!returnvalue) continue;
          reactions.push(activity);
        } catch (err) {
          // One activity that can't be checked doesn't cost the actor its other reactions
          const message = `midi-qol | fetching reactions: ${item.name}, ${activity.name} could not be checked`;
          console.error(message, err);
          TroubleShooter.recordError(err, message);
        }
      }
    }
    return reactions.map(activity => ({ activityUuid: activity.uuid }));
  }
};
