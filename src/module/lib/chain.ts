import { chooseTokens } from "../services/targetConfirmation/chooseTokens.js";
import { getDistance } from "../services/distance/service.js";
import type { Activity } from "../../globals.js";
import { activityTargetFilter } from "./targetFilter.js";
import type { UseConsume } from "./useConsume.js";

/*
 * Chaining (Chain Lightning, Chromatic Orb, Sweeping Attack, Superior Hunter's Prey, Words of Creation): new targets chosen among the creatures near the one the
 * use reached, never one the chain already took. Trigger Activity's "near" targets and entries' `near` choice use it.
 */

/** What a chain carries from one use to the next (workflowOptions.chain) */
export interface ChainState {
  /** Tokens the chain has taken (every use's targets) */
  taken: string[];
  /** Triggered uses so far */
  leaps: number;
  /** The most triggered uses (evaluated by the chain's first use) */
  limit: number;
}

export type NearDisposition = "any" | "enemy" | "ally";

/** `to: "near"`: `wallsBlock: false`: those behind a wall too */
export interface NearSpec { within?: number, max?: string, disposition?: NearDisposition, of?: "self" | "target", withTarget?: boolean, withSelf?: boolean, wallsBlock?: boolean }

/**
 * A use of an activity that a rule's `use` action or Trigger Activity's settings ask for, whatever event it is made at.
 * `rollAs`, `chain` and the use's own words for `to` are read only for one made from a use (Workflow.triggerActivity).
 */
export interface UseSpec {
  /** The activity; by name for Workflow.triggerActivity: "this" (the use's own), an id or identifier on its item, else a UUID */
  activity: Activity | string;
  /** self, targets, hitTargets, missedTargets, failedSaves, saveTargets, near, retarget, area */
  to?: string;
  /** self, firstTarget, firstHitTarget, firstMissedTarget, firstSaveTarget, firstFailedSaveTarget */
  rollAs?: string;
  /** A condition (the first target as target) */
  condition?: string;
  /** What the use is for, told to whoever picks its creatures: the rule's label */
  about?: string;
  /** dnd5e's scaling it is used at: the rule's own, chosen as it paid */
  scaling?: number;
  /** What the use spends: false nothing, true all it costs, or by part (lib/useConsume.ts) */
  consume?: boolean | UseConsume;
  configure?: boolean;
  /** The most triggered uses along a chain (a formula); absent: once */
  chain?: string;
  /** `max`: how many (a formula; "all": every one, none picked); `of: "target"`: around the use's first target, hit or
   * missed (default: its first hit, else its first target); `withTarget`: that creature is one of them (Ice Knife's burst) */
  near?: NearSpec;
  /** Explicit targets (a rule's `to: "target"`: its event's target) */
  targetUuids?: string[];
  /** Near: around this token instead of the use's first hit or target */
  anchor?: string;
  /** Near: the token whose allies and enemies they are, never one of them, whose player picks (the rule's holder); absent: the use's */
  side?: string;
  /** A summon activity's creatures created at these places, not placed by the user; `place: "target"`: where the first target is */
  placements?: { x: number, y: number, elevation?: number }[];
  place?: "target";
  /** The activity's own template placed here, its targets those inside (`place: "area"`); no place: no use */
  templateAt?: () => { x: number, y: number } | undefined;
  /** The attack and damage rolls' ability ("spellcasting": the triggering spell's, the rule's item's): True Strike's weapon attack */
  ability?: string;
  /**
   * A rule's `use` action: the rule's data, which `condition`, `chain` and `near.max` read; given a target (the
   * condition's: the first one the activity goes to) when the rule's event has none. Absent: Trigger Activity's own
   * settings, read with the use's data
   */
  data?: (target?: TokenDocument.Implementation) => Record<string, unknown>;
  /** Runs the use (a rule's `rollModifier` on its targets' rolls) */
  around?: (activityUuid: string, targetUuids: string[], use: () => Promise<unknown>) => Promise<unknown>;
}

/** The activity a trigger names: "this" (the triggering activity), on its item by id, then identifier, else by UUID */
export async function resolveTriggerActivity(from: Activity | undefined, ref: string): Promise<Activity | undefined> {
  const id = ref;
  if (id === "this") return from;
  // @ts-expect-error no dnd5e-types
  const activities = from?.item?.system.activities as { find(fn: (a: Activity) => boolean): Activity | undefined } | undefined;
  const found = activities?.find(a => a.id === id) ?? activities?.find(a => (a as { identifier?: string }).identifier === id);
  if (found) return found;
  const byUuid = id.includes(".") ? await fromUuid(id) : undefined;
  return byUuid ? byUuid as unknown as Activity : undefined;
}

export interface NearQuery {
  anchor: TokenDocument.Implementation;
  /** Feet from the anchor */
  within: number;
  /** Disposition relative to `source` */
  disposition?: NearDisposition;
  source?: TokenDocument.Implementation | null;
  /** The source may be offered too */
  withSource?: boolean;
  /** Token UUIDs never offered (the anchor and what the chain took are always left out; the source unless `withSource`) */
  exclude?: Iterable<string>;
  /** Only these (the triggered activity's target condition) */
  filter?: (token: TokenDocument.Implementation) => boolean;
  /** False: walls between don't leave a token out (default: they do) */
  wallsBlock?: boolean;
}

/** A chain's limit or a near count: a formula over the data given (a rule's; Trigger Activity's: the activity's roll data); 0 when it can't be read */
export function evaluateChainLimit(formula: string | undefined, data: Record<string, unknown>): number {
  if (!formula) return 0;
  try {
    const value = new Roll(formula, data).evaluateSync({ strict: false }).total;
    return Number.isFinite(value) ? Number(value) : 0;
  } catch { return 0; }
}

/** The tokens within `within` of the anchor that may be chosen, nearest first */
export function nearCandidates(query: NearQuery): TokenDocument.Implementation[] {
  const scene = query.anchor.parent;
  if (!scene) return [];
  const exclude = new Set(query.exclude ?? []);
  if (query.anchor.uuid) exclude.add(query.anchor.uuid);
  if (query.source?.uuid && !query.withSource) exclude.add(query.source.uuid);
  const sourceDisposition = query.source?.disposition ?? 0;
  const out: { token: TokenDocument.Implementation, distance: number }[] = [];
  for (const token of scene.tokens) {
    if (!token.uuid || exclude.has(token.uuid) || !token.actor || token.hidden) continue;
    if (query.disposition === "ally" && token.disposition !== sourceDisposition) continue;
    if (query.disposition === "enemy" && (token.disposition === sourceDisposition || token.disposition === CONST.TOKEN_DISPOSITIONS.NEUTRAL)) continue;
    const distance = getDistance(query.anchor, token, { wallsBlock: query.wallsBlock !== false });
    if (distance < 0 || !Number.isFinite(distance) || distance > query.within) continue;
    if (query.filter && !query.filter(token)) continue;
    out.push({ token, distance });
  }
  return out.sort((a, b) => a.distance - b.distance).map(o => o.token);
}

/** What a pick is for, told to the one picking: the rule's words (else its activity's name) and its item */
export interface PickAbout { text: string, item?: Item.Implementation | null }

/**
 * Up to `max` of the candidates: asked when the actor has a player owner (the nearest ticked), else the nearest.
 * Undefined when the dialog was closed (none taken).
 */
export async function pickNearTargets(candidates: TokenDocument.Implementation[], max: number, { actor, about, within, anchor }: { actor?: Actor.Implementation | null, about: PickAbout, within: number, anchor: TokenDocument.Implementation }): Promise<TokenDocument.Implementation[] | undefined> {
  if (max <= 0 || !candidates.length) return [];
  if (!actor?.hasPlayerOwner) return candidates.slice(0, max);
  const feet = game.i18n?.format("midi-qol.Creature.near.feet", { n: String(within) }) ?? String(within);
  const picked = await chooseTokens({ tokens: candidates, min: 0, max, actor, title: `${about.item?.name ?? about.text} \u2014 ${actor.name}`, about: { text: about.text, img: about.item?.img ?? undefined },
    hint: game.i18n?.format("midi-qol.Chain.Pick", { max: String(max), within: feet, anchor: anchor.name ?? "" }) ?? "", preselected: candidates.slice(0, max) });
  return picked ?? undefined;
}

/**
 * `to: "near"`: the creatures within `near.within` feet of the anchor a use goes to, by disposition to `side` (one of
 * them only with `withSelf`) and the activity's target condition. `max` (a formula over `data`): that many, picked by the side's player or
 * the nearest; none or "all": every one. `withTarget`: the anchor too.
 */
export async function nearTargets(query: { anchor: TokenDocument.Implementation, side?: TokenDocument.Implementation | null, near?: NearSpec,
  exclude?: Iterable<string>, activity: Activity, data: Record<string, unknown>, about: PickAbout }): Promise<TokenDocument.Implementation[]> {
  const { anchor, near } = query;
  const within = Number(near?.within ?? 30);
  const candidates = nearCandidates({ anchor, within, disposition: near?.disposition ?? "any", source: query.side,
    exclude: query.exclude, filter: activityTargetFilter(query.activity), wallsBlock: near?.wallsBlock !== false, withSource: near?.withSelf });
  const every = near?.max === undefined || near.max === "" || near.max === "all";
  const picked = every ? candidates
    : await pickNearTargets(candidates, Math.max(0, Math.floor(evaluateChainLimit(near?.max, query.data))), { actor: query.side?.actor, about: query.about, within, anchor }) ?? [];
  return near?.withTarget ? [anchor, ...picked] : picked;
}
