import { getDistance } from "../services/distance/service.js";

/*
 * Reactions about another creature. Every reaction trigger is about a creature: the one attacked, hit, damaged or
 * saving, the one casting (isCast). Its own reactions are asked as always. Then each other creature with a reaction
 * whose activity reacts for creatures within its reach (midiProperties.reactsFor "reach"), the creature within that
 * reach, is asked too (Workflow#askReactionsStep): Shield of the Cavalier's Protective Field ("you or an ally you can
 * see within 5 feet"), Counterspell ("a creature you can see within 60 feet casting a spell"). Any other reaction is
 * only ever about its own creature (Hellish Rebuke), whatever its condition says.
 *
 * The condition names the creatures as every condition does: `self` the reacting creature, `target` the one the
 * trigger is about, `source` the one using the activity (the attacker, the caster), each with isSelf, isAlly, isSeen,
 * seesYou and distance (utils addConditionCreatures).
 */

type ReachActivity = {
  type?: string, activation?: { type?: string }, midiProperties?: { reactsFor?: string },
  activity?: { id?: string },
  range?: { value?: number | string | null, units?: string },
  target?: { template?: { type?: string, size?: number | string | null, units?: string } }
};

/** Whether an activity reacts for creatures within its reach, not only its own */
export function reactsForOthers(activity: ReachActivity | undefined): boolean {
  return activity?.midiProperties?.reactsFor === "reach";
}

/**
 * How far from its creature a reaction reaches another (feet): its range in feet; touch 5; Self with an area, the
 * area's size (an emanation: those in it); otherwise undefined (only its own creature).
 */
export function reactionReach(activity: ReachActivity): number | undefined {
  const range = activity.range;
  const value = Number(range?.value);
  if (range?.units === "ft" && Number.isFinite(value) && value > 0) return value;
  if (range?.units === "touch") return 5;
  const template = activity.target?.template;
  const size = Number(template?.size);
  if ((range?.units === "self" || !range?.units) && template?.type && Number.isFinite(size) && size > 0 && (template.units ?? "ft") === "ft") return size;
  return undefined;
}

/** Feet between two tokens (-1: not measurable) */
export function feetBetween(a: TokenDocument.Implementation, b: TokenDocument.Implementation): number {
  if (!a.object || !b.object || a.parent !== b.parent) return -1;
  return getDistance(a.object, b.object, { wallsBlock: false });
}

/** Whether `about` is within the activity's reach of `reactor` */
export function withinReach(activity: ReachActivity, reactor: TokenDocument.Implementation, about: TokenDocument.Implementation): boolean {
  const reach = reactionReach(activity);
  if (reach === undefined) return false;
  const distance = feetBetween(reactor, about);
  return distance >= 0 && distance <= reach;
}

/** The other creatures on the scene with a reaction for creatures within its reach that reaches `about` */
export function reactorsFor(about: TokenDocument.Implementation, exclude: readonly (TokenDocument.Implementation | undefined)[] = []): TokenDocument.Implementation[] {
  const scene = about.parent;
  if (!scene) return [];
  const found: TokenDocument.Implementation[] = [];
  for (const token of scene.tokens) {
    if (token === about || exclude.includes(token) || token.hidden || !token.actor) continue;
    const reaches = token.actor.items.some(item => {
      const activities = (item.system as { activities?: Iterable<ReachActivity> & { get?(id: string): ReachActivity | undefined } }).activities;
      for (const activity of activities ?? []) {
        if (activity.activation?.type !== "reaction") continue;
        // A forward is checked as the activity it forwards to
        const checked = activity.type === "forward" && activity.activity?.id ? activities?.get?.(activity.activity.id) ?? activity : activity;
        if (!reactsForOthers(activity) && !reactsForOthers(checked)) continue;
        if (withinReach(checked, token, about)) return true;
      }
      return false;
    });
    if (reaches) found.push(token);
  }
  return found;
}
