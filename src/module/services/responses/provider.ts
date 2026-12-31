import type { Activity } from "../../../globals.js";
import { configSettings, safeGetGameSetting } from "../../settings.js";
import { debugEnabled, MODULE_ID, warn } from "../../../midi-qol.js";
import { evalReactionActivationCondition, isActivityType, reactionTriggerLabelFor } from "../../utils.js";
import { usableNow } from "../../lib/usableNow.js";
import type { ResponseContributor, ResponseQuery } from "./service.js";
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
          if (activationType !== "reaction") {
            console.warn(`midi-qol | itemReaction | item ${item.name} ${activity.name} has a reaction type of ${activationType} which is deprecated - please update to reaction and reaction conditions`)
          }
          if ((activity.activation?.value ?? 1) > 0 && usedReaction) continue; // TODO can't specify 0 cost reactions in dnd5e 4.x - have to find another way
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
          // What dnd5e would refuse (6.1's antimagic, its visibility rules), an item not attuned, a spell not prepared or
          // without a slot, uses run out: not offered (a spell with Ignore spell reaction restriction: offered regardless)
          // @ts-expect-error no dnd5e-types
          const isSpell = item.type === "spell";
          if (!await usableNow(activity, target.actor, { ignoreSpellLimits: !!configSettings.ignoreSpellReactionRestriction })) continue;
          if (isSpell && configSettings.ignoreSpellReactionRestriction) {
            reactions.push(activity);
            continue;
          }
          // Another creature's trigger: only a reaction about another creature that reaches it
          if (other && !((reactsForOthers(activity) || reactsForOthers(forwarded)) && withinReach(forwarded ?? activity, target, other))) continue;
          if (!reactionCondition) {
            reactionCondition = 'reaction === "isHit"';
          }
          // `self` the reacting creature, `target` the one the trigger is about; the event (attack total and AC, the
          // save, the damage worked out) as entries see it
          const returnvalue = await evalReactionActivationCondition(options.workflow, reactionCondition, other ?? target, { async: true, self: target,
            // The trigger as rules read it (event.reaction); `reaction` is the reaction condition's own long-standing name
            extraData: { reaction: reactionTriggerLabelFor(triggerType), eventId,
              event: { ...(eventDataFor(options.workflow, other ?? target, eventId) ?? options?.event ?? {}), reaction: reactionTriggerLabelFor(triggerType) } } });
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
    return reactions.map(activity => {
      const bonus = acOnlyBonus(activity);
      return { activityUuid: activity.uuid, ...(bonus === undefined ? {} : { wouldChange: (query: ResponseQuery) => acBonusCouldMatter(query, bonus) }) };
    });
  }
};

/** What a reaction adds to its creature's AC when that is all it does (Shield: effects adding a number to ac.bonus) */
function acOnlyBonus(activity: Activity): number | undefined {
  const { type, effects, item } = activity as unknown as { type: string, effects?: { _id?: string }[], item?: Item.Implementation };
  if (type !== "utility" || !effects?.length || !item) return undefined;
  let sum = 0;
  for (const ref of effects) {
    const effect = item.effects.get(ref._id ?? "");
    if (!effect?.changes.length) return undefined;
    for (const change of effect.changes as unknown as { key: string, type?: string, mode?: number, value: unknown }[]) {
      if (change.key !== "system.attributes.ac.bonus" || !(change.type === "add" || change.mode === 2) || !Number.isNumeric(change.value)) return undefined;
      sum += Number(change.value);
    }
  }
  return sum;
}

/** An AC bonus at an attack (attacked, hit): no help against a critical, or when the total beats the AC with it too */
function acBonusCouldMatter(query: ResponseQuery, bonus: number): boolean {
  if (safeGetGameSetting(MODULE_ID, "ShowAllBonusOffers") || (query.about && query.about !== query.target)) return true;
  if (!["attacked", "hit"].includes(query.eventId ?? "")) return true;
  const event = eventDataFor(query.workflow, query.target, query.eventId) ?? {};
  const total = Number(event.total), ac = Number(event.ac);
  if (event.critical) return false;
  return !Number.isFinite(total) || !Number.isFinite(ac) || (total >= ac) !== (total >= ac + bonus);
}
