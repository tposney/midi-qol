import { i18n } from "../../../midi-qol.js";
import { movementWatches, watchCrossed, type DeferredMoveKind, type MovementWatch, type WatchAnchor } from "../../lib/deferredTriggers.js";
import { tokenFor, combatOfToken } from "../../lib/tokenResolver.js";
import type { Activity } from "../../../globals.js";
import { configSettings } from "../../settings.js";
import { canSee, checkIncapacitated, createConditionData, doReactions, evalAllConditionsAsync, getTokenDocument, hasNoReactionsMarker, hasUsedReaction, midiFlag, createSquareGridProxy } from "../../utils.js";
import type { ResponseContributor } from "../responses/service.js";
import { meleeAttacks, meleeReach } from "./reach.js";
import { ENTERS_DISTANCE, ENTERS_REACH, LEAVES_DISTANCE, LEAVES_REACH, distanceWatches, hasOwnEntries, raiseDistanceEvent, raiseReachEvent, type DistanceWatch } from "../../lib/entries/movementEvents.js";

export { meleeReach };
import { isDisengaged, isForcedAction, speedFor } from "./movement.js";
import { intercept } from "../../api/contracts.js";
import { runOpportunity, type OpportunityPoint } from "../../lib/creaturePoints.js";
import { atUsePass } from "../../steps/usePoints.js";

/*
 * Opportunity attacks. A creature leaving a hostile's reach by its own movement provokes. The move is refused in
 * preMoveToken and made again in two parts: up to the last space in reach, the attack offered through the reaction
 * prompt, then the rest (unless the mover can no longer move). Each part is its own movement, so Ctrl+Z gives each back.
 * Not provoking:
 *  - forced movement and teleports (isForcedAction), undo, `midiOpportunity: { provokes: false }`;
 *  - Disengaged (midi's status, Gambit's oaImmunity) unless the reactor has flags.midi-qol.ignoreDisengage;
 *  - flags.midi-qol.noOpportunityAttacks on the mover: a condition with the reactor as `target`, `movementAction` and
 *    `attackedThisTurn` (the mover attacked the reactor this turn: Mobile, Fancy Footwork), true for always (Flyby:
 *    `movementAction === "fly"`);
 *  - the hook midi-qol.preOpportunityAttack (mover, reactor, data) returning false, for anything else.
 * Each of the last three is a handler of the point opportunity.provoke (lib/creaturePoints.ts), in that order.
 */

const OPPORTUNITY = "reactionopportunity";

interface Position { x: number, y: number, elevation?: number, width?: number, height?: number, level?: string }
interface PathWaypoint extends Position { action?: string, intermediate?: boolean, explicit?: boolean, [key: string]: unknown }

/**
 * Distance between two token footprints at given positions (a path's points before the move happens), nearest space
 * to nearest space (diagonals by the scene's rule); gridless, edge to edge, or as squares with *Gridded gridless*.
 * Placed tokens are measured by the distance service (getDistance).
 * @param a one footprint: its position, elevation and size in grid spaces
 * @param b the other footprint
 */
export function footprintDistance(a: Position, b: Position): number {
  const grid = canvas!.grid!.isGridless && configSettings.griddedGridless ? createSquareGridProxy() : canvas!.grid!;
  const size = grid.size;
  const dz = Math.abs((a.elevation ?? 0) - (b.elevation ?? 0));
  if (grid.isGridless) {
    const aw = (a.width ?? 1) * size, ah = (a.height ?? 1) * size, bw = (b.width ?? 1) * size, bh = (b.height ?? 1) * size;
    const dx = Math.max(0, b.x - (a.x + aw), a.x - (b.x + bw)), dy = Math.max(0, b.y - (a.y + ah), a.y - (b.y + bh));
    return Math.hypot(Math.hypot(dx, dy) / size * grid.distance, dz);
  }
  // The nearest spaces of the two footprints (the same space where they overlap)
  const nearest = (a0: number, a1: number, b0: number, b1: number): [number, number] =>
    a1 < b0 ? [a1, b0] : b1 < a0 ? [a0, b1] : [Math.max(a0, b0), Math.max(a0, b0)];
  const span = (p: Position, along: "x" | "y") => {
    const start = Math.round(p[along] / size);
    return [start, start + Math.max(1, Math.round((along === "x" ? p.width : p.height) ?? 1)) - 1];
  };
  const [ax0, ax1] = span(a, "x"), [ay0, ay1] = span(a, "y"), [bx0, bx1] = span(b, "x"), [by0, by1] = span(b, "y");
  const [cax, cbx] = nearest(ax0, ax1, bx0, bx1), [cay, cby] = nearest(ay0, ay1, by0, by1);
  const centre = (col: number, row: number, elevation: number) => ({ x: (col + 0.5) * size, y: (row + 0.5) * size, elevation });
  return grid.measurePath([centre(cax, cay, a.elevation ?? 0), centre(cbx, cby, b.elevation ?? 0)] as never, {} as never).distance;
}

/** Attacks made this combat turn: attacker actor uuid → target token uuids (Mobile, Fancy Footwork) */
const attacked = new Map<string, Set<string>>();
let attackedTurn = "";
function turnKey(): string { const c = game.combat; return c ? `${c.id}:${c.round}:${c.turn}` : ""; }
function attackedThisTurn(mover: Actor.Implementation, reactor: TokenDocument.Implementation): boolean {
  return turnKey() === attackedTurn && !!attacked.get(mover.uuid ?? "")?.has(reactor.uuid ?? "");
}

export interface OpportunityData { movementAction: string, forced?: boolean }

/**
 * Whether the mover's leaving the reactor's reach provokes it (the "doesn't provoke" rules above)
 * @param mover the token moving
 * @param reactor the token whose reach it leaves
 * @param data `movementAction`: the move's movement action; `forced`: forced movement, which never provokes
 */
export async function provokes(mover: TokenDocument.Implementation, reactor: TokenDocument.Implementation, data: OpportunityData): Promise<boolean> {
  const actor = mover.actor, reactorActor = reactor.actor;
  if (!actor || !reactorActor || data.forced) return false;
  return runOpportunity({ mover, reactor, movementAction: data.movementAction, attackedThisTurn: attackedThisTurn(actor, reactor) });
}

/** midi's "doesn't provoke" rules, handlers of the opportunity.provoke point in this order; a handler of default priority runs after them */
export const OPPORTUNITY_ORDER = Object.freeze({ disengaged: 300, flags: 200, hooks: 100 });

async function disengagedRule(context: OpportunityPoint) {
  const actor = context.mover.actor, reactorActor = context.reactor.actor;
  if (!actor || !reactorActor || !isDisengaged(actor)) return;
  if (!(await evalAllConditionsAsync(reactorActor, midiFlag("ignoreDisengage"), createConditionData({ actor: reactorActor, target: context.mover })))) context.cancel();
}

async function noOpportunityAttacksRule(context: OpportunityPoint) {
  const actor = context.mover.actor;
  if (!actor) return;
  const conditionData = createConditionData({ actor, target: context.reactor, extraData: { movementAction: context.movementAction, attackedThisTurn: context.attackedThisTurn } });
  if (await evalAllConditionsAsync(actor, midiFlag("noOpportunityAttacks"), conditionData)) context.cancel();
}

function hookRule(context: OpportunityPoint) {
  if (Hooks.call("midi-qol.preOpportunityAttack", context.mover, context.reactor, { movementAction: context.movementAction }) === false) context.cancel();
}

/**
 * The hostiles that could take an opportunity attack at the mover now: in its combat, a reaction left, seeing it, a melee attack
 * @param mover the token moving
 */
export function possibleReactors(mover: TokenDocument.Implementation): { token: TokenDocument.Implementation, reach: number }[] {
  const combat = combatOfToken(mover);
  if (!combat?.started || !mover.actor) return [];
  const reactors: { token: TokenDocument.Implementation, reach: number }[] = [];
  for (const combatant of combat.combatants) {
    const token = combatant.token as TokenDocument.Implementation | null;
    const actor = token?.actor;
    if (!token || !actor || token === mover || token.parent !== mover.parent) continue;
    if ((token as { level?: string }).level !== (mover as { level?: string }).level) continue;
    if (token.disposition * mover.disposition !== -1) continue;
    if (hasUsedReaction(actor) || hasNoReactionsMarker(actor) || checkIncapacitated(actor, false, false)) continue;
    if (!actor.items.some(item => meleeAttacks(item).length > 0)) continue;
    if (mover.object && token.object && !canSee(token, mover, { forceVision: true })) continue;
    reactors.push({ token, reach: meleeReach(actor) });
  }
  return reactors;
}

/** A creature whose reach matters to a move: an opportunity attack on leaving it, its own reach events */
interface Watcher {
  token: TokenDocument.Implementation, reach: number, attacks: boolean, enters: boolean, leaves: boolean,
  /** Starting a move, or moving, within reach (a readied "moves" trigger) */
  moves?: boolean,
  /** Reach is measured from this space instead of `token` (a readied trigger's place) */
  anchor?: WatchAnchor,
  /** A readied use watching this distance around its readier (lib/deferredTriggers.ts) */
  readied?: MovementWatch, key?: string,
  /** A distance the mover's own rule watches around its anchor (`token`): leavesDistance / entersDistance */
  distance?: DistanceWatch
}
export interface Crossing { index: number, leaving: Watcher[], entering: Watcher[] }

const leaveKey = (w: Watcher) => `${w.key ?? w.token.uuid}:leave`;
const enterKey = (w: Watcher) => `${w.key ?? w.token.uuid}:enter`;

/** The creatures whose reach the mover's path is checked against (in its running combat, on its level) */
function watchersFor(mover: TokenDocument.Implementation): Watcher[] {
  // Readied uses watch in or out of combat
  const readied: Watcher[] = movementWatches(mover).map(watch =>
    ({ token: watch.readier, reach: watch.within, attacks: false, enters: watch.enters, leaves: watch.leaves, moves: watch.moves,
      ...(watch.anchor ? { anchor: watch.anchor } : {}), readied: watch, key: `readied:${watch.use.id}` }));
  // The mover's own rules' distances, in or out of combat (Compelled Duel's 30 feet from the caster)
  readied.push(...distanceWatches(mover).map(watch =>
    ({ token: watch.anchor, reach: watch.within, attacks: false, enters: watch.enters, leaves: watch.leaves, distance: watch, key: `distance:${watch.key}` })));
  const combat = combatOfToken(mover);
  if (!combat?.started || !mover.actor) return readied;
  const watchers = new Map<string, Watcher>();
  if (configSettings.opportunityAttacks === "prompt")
    for (const { token, reach } of possibleReactors(mover)) watchers.set(token.uuid ?? token.id ?? "", { token, reach, attacks: true, enters: false, leaves: false });
  for (const combatant of combat.combatants) {
    const token = combatant.token as TokenDocument.Implementation | null;
    const actor = token?.actor;
    if (!token || !actor || token === mover || token.parent !== mover.parent) continue;
    if ((token as { level?: string }).level !== (mover as { level?: string }).level) continue;
    const enters = hasOwnEntries(ENTERS_REACH, actor), leaves = hasOwnEntries(LEAVES_REACH, actor);
    if (!enters && !leaves) continue;
    const key = token.uuid ?? token.id ?? "";
    const known = watchers.get(key);
    watchers.set(key, { token, reach: known?.reach ?? meleeReach(actor), attacks: !!known?.attacks, enters, leaves });
  }
  return [...watchers.values(), ...readied];
}

/**
 * The first place on the path a watcher's reach is crossed: leaving at the last space in reach (index), entering at
 * the first space in it. Leaving first where both happen on one step (the rest is checked again after the split). A
 * "moves" watcher is crossed where the move starts, if that is in reach, else where it enters it.
 */
export function firstCrossing(path: Position[], watchers: Watcher[], skip: Set<string> = new Set()): Crossing | undefined {
  const inReach = (p: Position, w: Watcher) => footprintDistance(p, w.anchor ?? w.token) <= w.reach + 1e-6;
  const starting = path.length > 1 ? watchers.filter(w => w.moves && !skip.has(enterKey(w)) && inReach(path[0], w)) : [];
  if (starting.length) return { index: 0, leaving: [], entering: starting };
  // A rule's distance (not a reach): already beyond it, a step farther away is leaving too (closer is allowed)
  const fartherOut = (from: Position, to: Position, w: Watcher) => !!w.distance && !inReach(from, w) && footprintDistance(to, w.token) > footprintDistance(from, w.token) + 1e-6;
  for (let i = 1; i < path.length; i++) {
    const leaving = watchers.filter(w => (w.attacks || w.leaves) && !skip.has(leaveKey(w))
      && ((inReach(path[i - 1], w) && !inReach(path[i], w)) || fartherOut(path[i - 1], path[i], w)));
    if (leaving.length) return { index: i - 1, leaving, entering: [] };
    const entering = watchers.filter(w => (w.enters || w.moves) && !skip.has(enterKey(w)) && !inReach(path[i - 1], w) && inReach(path[i], w));
    if (entering.length) return { index: i, leaving: [], entering };
  }
  return undefined;
}

interface PlannedMove {
  method?: string;
  origin?: PathWaypoint;
  passed?: { waypoints?: readonly PathWaypoint[] };
  pending?: { waypoints?: readonly PathWaypoint[] };
  autoRotate?: boolean; showRuler?: boolean; constrainOptions?: object;
}
interface MidiMoveOptions { midiOpportunity?: { provokes?: boolean, offered?: string[] } }

const WAYPOINT_FIELDS = ["x", "y", "elevation", "width", "height", "depth", "shape", "level", "action", "snapped", "explicit", "checkpoint"];
const waypoint = (w: PathWaypoint) => Object.fromEntries(WAYPOINT_FIELDS.filter(k => w[k] !== undefined).map(k => [k, w[k]]));

/** A mover that can't go on after the attack: down, incapacitated, its speed 0 (Sentinel, grappled) */
function stopped(mover: TokenDocument.Implementation, action: string): boolean {
  const actor = mover.actor;
  if (!actor) return true;
  const hp = (actor.system as { attributes?: { hp?: { value?: number } } }).attributes?.hp?.value;
  return (hp !== undefined && hp <= 0) || !!checkIncapacitated(actor, false, false) || speedFor(actor, action) <= 0;
}

async function animationDone(token: TokenDocument.Implementation) {
  const promise = (token.object as { movementAnimationPromise?: Promise<unknown> } | null)?.movementAnimationPromise;
  if (promise) await promise.catch(() => undefined);
}

/** What a readied trigger's prompt says the mover did */
function readiedReason(watch: MovementWatch, kind: DeferredMoveKind, name: string): string {
  const key = kind === "leaves" ? "Left" : kind === "moves" ? "Moved" : watch.anchor ? "EnteredPlace" : "Entered";
  return i18n(`midi-qol.Deferred.${key}`).replace("{name}", name);
}

/**
 * A forced move or teleport (not stopped: it isn't the creature's own) that took a creature into, out of or within a
 * readied trigger's distance: asked about once it has landed, on the client that moved it
 */
function onForcedMove(mover: TokenDocument.Implementation, movement: { method?: string, origin?: Position, passed?: { waypoints?: readonly PathWaypoint[] } }, user: User.Implementation | undefined) {
  if (!user?.isSelf || movement.method === "undo") return;
  const waypoints = movement.passed?.waypoints ?? [];
  const end = waypoints.at(-1);
  if (!end || !movement.origin || !waypoints.some(w => isForcedAction(w.action, mover))) return;
  const watches = movementWatches(mover);
  if (!watches.length) return;
  const size = { width: mover.width, height: mover.height };
  const from: Position = { elevation: mover.elevation, ...size, ...movement.origin }, to: Position = { ...from, ...end };
  const name = mover.name ?? "";
  void (async () => {
    await animationDone(mover);
    for (const watch of watches) {
      const anchor = watch.anchor ?? watch.readier;
      const was = footprintDistance(from, anchor) <= watch.within + 1e-6, now = footprintDistance(to, anchor) <= watch.within + 1e-6;
      const kind: DeferredMoveKind | undefined = watch.leaves && was && !now ? "leaves" : watch.enters && !was && now ? "enters" : watch.moves && (was || now) ? "moves" : undefined;
      if (kind) await watchCrossed(watch, mover, kind, readiedReason(watch, kind, name));
    }
  })().catch(err => console.error("midi-qol | readied trigger on a forced move", err));
}

/**
 * The split move: up to the crossing, then what happens there (leavesReach entries, opportunity attacks, entersReach
 * entries), then the rest (checked again for the next crossing) unless the mover can't go on
 */
async function splitMove(mover: TokenDocument.Implementation, path: PathWaypoint[], crossing: Crossing, provoked: Watcher[], move: PlannedMove, handled: string[], action: string) {
  const common = { method: move.method, autoRotate: move.autoRotate, showRuler: move.showRuler, constrainOptions: move.constrainOptions };
  const { index } = crossing;
  const explicit = path.slice(1, index).filter(w => !w.intermediate);
  const rest = path.slice(index + 1).filter((w, i, list) => !w.intermediate || i === list.length - 1);
  const options = { ...common, midiOpportunity: { offered: handled } };
  if (index > 0) {
    await mover.move([...explicit, { ...waypoint(path[index]), explicit: true }].map(w => waypoint(w as PathWaypoint)) as never, options as never);
    await animationDone(mover);
  }
  const moverName = mover.name ?? "";
  let halted = false;
  for (const w of crossing.leaving.filter(w => w.leaves)) {
    if (w.distance) halted = await raiseDistanceEvent(LEAVES_DISTANCE, mover, w.distance, action) || halted;
    else if (w.readied) await watchCrossed(w.readied, mover, "leaves", readiedReason(w.readied, "leaves", moverName));
    else await raiseReachEvent(LEAVES_REACH, w.token, mover, { movementAction: action, reach: w.reach });
  }
  for (const w of provoked) {
    try { await doReactions(w.token, mover.uuid, null, OPPORTUNITY, { opportunity: true, cause: LEAVES_REACH }); }
    catch (err) { console.error("midi-qol | opportunity attack", err); }
  }
  for (const w of crossing.entering) {
    if (w.distance) halted = await raiseDistanceEvent(ENTERS_DISTANCE, mover, w.distance, action) || halted;
    else if (w.readied) await watchCrossed(w.readied, mover, w.readied.moves ? "moves" : "enters", readiedReason(w.readied, w.readied.moves ? "moves" : "enters", moverName));
    else await raiseReachEvent(ENTERS_REACH, w.token, mover, { movementAction: action, reach: w.reach });
  }
  // A rule stopped it here (leavesDistance's abort), or it can't go on
  if (halted) ui.notifications?.info(i18n("midi-qol.Movement.Stopped").replace("{name}", moverName));
  if (halted || !rest.length || stopped(mover, String(rest.at(-1)?.action ?? "walk"))) return;
  await mover.move(rest.map(waypoint) as never, options as never);
}

/** preMoveToken: a move crossing a watcher's reach is refused and made again split there (async, after the hook) */
function onPreMove(mover: TokenDocument.Implementation, move: PlannedMove, options: MidiMoveOptions): boolean | void {
  if (options.midiOpportunity?.provokes === false || ["undo", "paste", "config"].includes(move.method ?? "")) return;
  const all = [...(move.passed?.waypoints ?? []), ...(move.pending?.waypoints ?? [])];
  // Forced movement and teleports are not the creature's own: they neither provoke nor raise reach events
  if (!all.length || all.some(w => isForcedAction(w.action))) return;
  const watchers = watchersFor(mover);
  if (!watchers.length) return;
  const origin = move.origin ?? { x: mover.x, y: mover.y, elevation: mover.elevation, width: mover.width, height: mover.height };
  const path = (mover as unknown as { getCompleteMovementPath(w: PathWaypoint[]): PathWaypoint[] }).getCompleteMovementPath([origin, ...all]);
  const skip = new Set(options.midiOpportunity?.offered ?? []);
  const crossing = firstCrossing(path, watchers, skip);
  if (!crossing) return;
  const handled = [...skip, ...crossing.leaving.map(leaveKey), ...crossing.entering.map(enterKey)];
  // The doesn't-provoke rules are async (conditions): checked before the move is made again
  void (async () => {
    const action = String(path[crossing.index + 1]?.action ?? path[crossing.index]?.action ?? (mover as { movementAction?: string }).movementAction ?? "walk");
    const provoked: Watcher[] = [];
    for (const w of crossing.leaving.filter(w => w.attacks)) if (await provokes(mover, w.token, { movementAction: action })) provoked.push(w);
    if (!provoked.length && !crossing.entering.length && !crossing.leaving.some(w => w.leaves)) {
      // Nothing happens here: the move goes on as planned, these not asked again on it
      await mover.move(all.map(waypoint) as never, { method: move.method, autoRotate: move.autoRotate, showRuler: move.showRuler, constrainOptions: move.constrainOptions, midiOpportunity: { offered: handled } } as never);
      return;
    }
    await splitMove(mover, path, crossing, provoked, move, handled, action);
  })().catch(err => console.error("midi-qol | opportunity attack move", err));
  return false;
}

/** An attack an opportunity attack can be: a melee attack made as an Attack action at one creature (not a bonus action's, not an area's) */
export function isOpportunityAttack(activity: Activity): boolean {
  const target = (activity as { target?: { template?: { type?: string } } }).target;
  return activity.activation?.type === "action" && !target?.template?.type;
}

/** midi's opportunity attack offer: the reactor's melee attacks that reach the mover (rules change it at reactionOffers) */
export const opportunityAttacks: ResponseContributor = {
  for({ actor, triggerType, usedReaction, options }) {
    if (triggerType !== OPPORTUNITY || !options?.opportunity || usedReaction) return [];
    const candidates: { activityUuid: string }[] = [];
    for (const item of actor.items) {
      const system = item.system as { equipped?: boolean, type?: { value?: string } };
      if ((item.type as string) === "weapon" && system.equipped === false && system.type?.value !== "natural") continue;
      for (const activity of meleeAttacks(item)) if (activity.uuid && isOpportunityAttack(activity)) candidates.push({ activityUuid: activity.uuid });
    }
    return candidates;
  }
};

export function setupOpportunityAttacks() {
  intercept<OpportunityPoint>("opportunity.provoke", "midi-qol.disengaged", disengagedRule, { priority: OPPORTUNITY_ORDER.disengaged });
  intercept<OpportunityPoint>("opportunity.provoke", "midi-qol.noOpportunityAttacks", noOpportunityAttacksRule, { priority: OPPORTUNITY_ORDER.flags });
  intercept<OpportunityPoint>("opportunity.provoke", "midi-qol.hooks", hookRule, { priority: OPPORTUNITY_ORDER.hooks });
  Hooks.on("preMoveToken", (token, move, options) => onPreMove(token, move as unknown as PlannedMove, options as unknown as MidiMoveOptions));
  Hooks.on("moveToken", (token, movement, _operation, user) => onForcedMove(token, movement as never, user as User.Implementation | undefined));
  atUsePass("attackRollComplete", "midi-qol.opportunity", async workflow => {
    const key = turnKey();
    if (key !== attackedTurn) { attacked.clear(); attackedTurn = key; }
    const uuid = workflow.actor?.uuid;
    if (!uuid) return;
    const set = attacked.get(uuid) ?? new Set<string>();
    for (const target of workflow.targets ?? []) { const doc = tokenFor(target as never); if (doc?.uuid) set.add(doc.uuid); }
    attacked.set(uuid, set);
  });
}
