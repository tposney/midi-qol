import type { Activity } from "../../../globals.js";
import { register } from "../../api/services.js";
import type { ResponseCandidate, ResponseQuery } from "../../services/responses/service.js";
import { usableNow } from "../usableNow.js";
import { Workflow } from "../../Workflow.js";
import { collectEntries, holds, registerAction, registerEvent, runEvent, type ActionRun, type EventContext } from "./engine.js";

/*
 * What a creature's reaction prompt offers, changed by its rules. While the prompt is made, for every trigger (an
 * attack, a hit, damage, a save, a move, a cast, an opportunity attack), the reactions service's adjust stage raises
 * `reactionOffers` for the reacting creature: event.reaction is the trigger as reaction conditions read it
 * (isOpportunity, isHit...); the source is the creature it comes from (the attacker, the mover, the caster), the target
 * the creature it was done to (the one attacked: the reactor, or an ally for a reaction for others); event.cause what asked for an opportunity attack (leavesReach for midi's, the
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
  target?: { template?: { type?: string }, affects?: { type?: string, count?: string | number | null } }
};

/** What a condition reads about an activity on offer */
function offeredData(activity: ActivityLike) {
  const affects = activity.target?.affects;
  const singleTarget = !activity.target?.template?.type && !!affects?.type && affects.type !== "self" && (Number(affects.count) || 1) === 1;
  return { activity, item: activity.item, castingTime: activity.activation?.type ?? "", singleTarget };
}

/** A condition that was written: an empty one is none, not one that always holds */
const given = (expression: unknown) => typeof expression === "string" && !!expression.trim();

async function matches(expression: unknown, activity: ActivityLike, run: ActionRun): Promise<boolean> {
  return typeof expression === "string" && await holds(expression, { ...run.conditionData, offered: offeredData(activity) });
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
    if (activity && given(action.keep) && !await matches(action.keep, activity, run)) continue;
    if (activity && given(action.remove) && await matches(action.remove, activity, run)) continue;
    kept.push(candidate);
  }
  candidates = kept;
  let added = 0;
  if (given(action.add)) {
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
  const list: OfferList = { candidates: [...candidates] };
  // The trigger's creatures: who did it (the attacker, the mover; else the use's user), and who it was done to: the
  // creature it is about (an ally attacked), else the reactor; none when it is about its source (a creature casting)
  const from = query.source;
  const triggerTarget = query.about ? (query.about !== from ? query.about : undefined) : query.target;
  const context: EventContext = {
    actor, ...(workflow ? { workflow } : {}), ...(from ? { source: from } : {}), ...(triggerTarget ? { target: triggerTarget } : {}),
    event: { reaction: query.trigger, triggerType: query.triggerType, eventId: query.eventId, usedReaction: query.usedReaction, cause: query.options?.cause, offers: list }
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
