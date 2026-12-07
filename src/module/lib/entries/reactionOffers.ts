import type { Activity } from "../../../globals.js";
import { register } from "../../api/services.js";
import type { ResponseCandidate, ResponseQuery } from "../../services/responses/service.js";
import { maxCastLevel } from "../../utils.js";
import { Workflow } from "../../Workflow.js";
import { tokenFor } from "../tokenResolver.js";
import { collectEntries, holds, registerAction, registerEvent, runEvent, type ActionRun, type EventContext } from "./engine.js";

/*
 * What a creature's reaction prompt offers, changed by its rules. While the prompt is made, for every trigger (an
 * attack, a hit, damage, a save, a move, a cast, an opportunity attack), the reactions service's adjust stage raises
 * `reactionOffers` for the reacting creature: event.reaction is the trigger as reaction conditions read it
 * (isOpportunity, isHit...), event.creature / event.creatureToken the creature it comes from (the attacker, the mover,
 * the caster; also the event's target), event.cause what asked for an opportunity attack (leavesReach for midi's, the
 * rule's event for the opportunityAttack action: entersReach for Polearm Master). The action changes the list:
 *
 *   { type: "reactionOffers", replace?: true, keep?: "<condition>", remove?: "<condition>", add?: "<condition>" }
 *
 * in that order: replace drops every activity offered, keep and remove filter them, add offers the creature's own
 * activities that it can use now (a spell prepared, with a slot) and that match. Each condition is evaluated for each
 * activity with `offered`: { activity, item, castingTime (its activation type), singleTarget (one creature, no area) }.
 * Offers that aren't activities (rules' own reactions, AC bonuses) are left as they are. Whatever is chosen is used
 * as the creature's reaction (War Caster: a spell instead of an opportunity attack).
 */

export const REACTION_OFFERS = "reactionOffers";

/** The list the event's actions change */
interface OfferList { candidates: ResponseCandidate[] }

type ActivityLike = Activity & {
  target?: { template?: { type?: string }, affects?: { type?: string, count?: string | number | null } },
  _prepareUsageConfig?(config: object): object, _prepareUsageUpdates?(config: object, options: object): Promise<unknown>
};

/** What a condition reads about an activity on offer */
function offeredData(activity: ActivityLike) {
  const affects = activity.target?.affects;
  const singleTarget = !activity.target?.template?.type && !!affects?.type && affects.type !== "self" && (Number(affects.count) || 1) === 1;
  return { activity, item: activity.item, castingTime: activity.activation?.type ?? "", singleTarget };
}

async function matches(expression: unknown, activity: ActivityLike, run: ActionRun): Promise<boolean> {
  return typeof expression === "string" && await holds(expression, { ...run.conditionData, offered: offeredData(activity) });
}

/** Whether the creature could use the activity now: dnd5e allows it, a spell is prepared with a slot, uses are left */
async function usableNow(activity: ActivityLike, actor: Actor.Implementation): Promise<boolean> {
  const item = activity.item as Item.Implementation | undefined;
  if (!item || activity.canUse === false || item.getFlag("dnd5e", "cachedFor")) return false;
  const system = item.system as { prepared?: number, method?: string, level?: number, attuned?: boolean, attunement?: string };
  if (system.attunement === "required" && !system.attuned) return false;
  if ((item.type as string) === "spell") {
    if (system.prepared === 0 && system.method === "spell") return false;
    if ((system.level ?? 0) > 0 && !["atwill", "innate"].includes(system.method ?? "") && (system.level ?? 0) > maxCastLevel(actor)) return false;
  }
  if (!activity._prepareUsageConfig || !activity._prepareUsageUpdates) return true;
  const config = activity._prepareUsageConfig({ create: false });
  if ((item.type as string) === "spell") foundry.utils.setProperty(config, "consume.spellSlot", false);
  return !Array.isArray(await activity._prepareUsageUpdates(config, { returnErrors: true }));
}

const activityOf = (candidate: ResponseCandidate): ActivityLike | undefined =>
  candidate.activityUuid ? fromUuidSync(candidate.activityUuid, { strict: false }) as unknown as ActivityLike | undefined : undefined;

/** `{ type: "reactionOffers", replace?, keep?, remove?, add? }` at reactionOffers: what the bearer's reaction prompt offers. `keep` / `remove` / `add` are conditions on an activity (`offered.item...`); `add` offers the bearer's own matching activities usable now; `replace` drops the others */
async function reactionOffersAction(run: ActionRun) {
  const list = (run.context.event as { offers?: OfferList } | undefined)?.offers;
  if (!list) return { success: false };
  const action = run.action as { replace?: unknown, keep?: unknown, remove?: unknown, add?: unknown };
  const before = list.candidates.length;
  let candidates = action.replace === true ? list.candidates.filter(c => !c.activityUuid) : [...list.candidates];
  const kept: ResponseCandidate[] = [];
  for (const candidate of candidates) {
    const activity = activityOf(candidate);
    if (activity && action.keep !== undefined && !await matches(action.keep, activity, run)) continue;
    if (activity && action.remove !== undefined && await matches(action.remove, activity, run)) continue;
    kept.push(candidate);
  }
  candidates = kept;
  let added = 0;
  if (action.add !== undefined) {
    const actor = run.found.actor ?? run.context.actor;
    const offered = new Set(candidates.map(c => c.activityUuid).filter(Boolean));
    for (const item of actor.items) {
      const activities = (item.system as { activities?: Iterable<ActivityLike> }).activities ?? [];
      for (const activity of activities) {
        if (!activity.uuid || offered.has(activity.uuid)) continue;
        if (!await matches(action.add, activity, run) || !await usableNow(activity, actor)) continue;
        candidates.push({ activityUuid: activity.uuid });
        offered.add(activity.uuid);
        added++;
      }
    }
  }
  list.candidates = candidates;
  return { success: added > 0 || candidates.length !== before };
}

/** The reactions service's adjust stage: the reacting creature's rules at reactionOffers */
async function adjustOffers(query: ResponseQuery, candidates: readonly ResponseCandidate[]): Promise<readonly ResponseCandidate[] | undefined> {
  const actor = query.actor;
  const workflow = query.workflow instanceof Workflow ? query.workflow : undefined;
  const from = query.source ?? query.about;
  const list: OfferList = { candidates: [...candidates] };
  const context: EventContext = {
    actor, ...(workflow ? { workflow } : {}), ...(from ? { target: from } : {}),
    event: { reaction: query.trigger, triggerType: query.triggerType, eventId: query.eventId, creature: from?.actor, creatureToken: from,
      bearerToken: tokenFor(query.target), usedReaction: query.usedReaction, cause: query.options?.cause, offers: list }
  };
  if (!collectEntries(REACTION_OFFERS, context).length) return undefined;
  await runEvent(REACTION_OFFERS, context);
  return list.candidates;
}

export function registerReactionOffers() {
  registerEvent(REACTION_OFFERS, { label: "The bearer's reaction prompt is made: what it offers (event.reaction: the trigger)" });
  registerAction("reactionOffers", reactionOffersAction);
  register("responses", "midi-qol.reactionOffers", { aboutOthers: true, adjust: adjustOffers }, { label: "midi-qol.Services.Member.reactionOffers" });
}
