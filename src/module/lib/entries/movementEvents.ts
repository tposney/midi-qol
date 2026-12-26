import { tokenFor, combatOfToken } from "../tokenResolver.js";
import { addRollNoteMove } from "./rollNotes.js";
import { doReactions } from "../../utils.js";
import { forcedMovement, type Point } from "../../services/forcedMovement/service.js";
import { isForcedAction } from "../../services/economy/movement.js";
import { insideOf, partlyInside, placeBeside, placeInside, placeOutside } from "../../services/genericActions/carried.js";
import { spacesEntered, type Rect } from "../spaceEntry.js";
import { holderOf, collectEntries, eventSource, keepRoll, registerAction, registerEvent, runEvent, type ActionRun, type EventContext } from "./engine.js";
import type { FoundEntry } from "./types.js";
import { actorsFor, olderWord, tokensFor } from "./useEvents.js";
import { effectSourceActor } from "../effectSource.js";
import { regionShapeOrigin } from "../../activities/activityHelpers.js";

/*
 * Movement events and actions.
 * - reachEntered / reachLeft: raised for the bearer when a creature enters or leaves its reach by its own movement in
 *   a running combat (not forced movement, not a teleport): the mover is the source, the bearer the target. The move
 *   is split at that space (services/economy/opportunity.ts),
 *   so the entry's actions happen with the mover there (Polearm Master's Reactive Strike, Sentinel).
 * - entersSpace: raised for a creature after its own move (not forced, not a teleport) for each creature whose space
 *   the move entered for the first time (lib/spaceEntry.ts), in the order it reached them: the mover the source, the
 *   entered creature the target; before `moved` (the Gelatinous Cube's Engulf).
 * - spaceEntered: raised for each of those creatures, the mover the source and the entered creature the target: a
 *   creature walking into a Gelatinous Cube's space (Ooze Cube).
 * - leavesDistance / entersDistance: raised for a creature whose own move (not forced, not a teleport) crosses a distance
 *   one of its own rules watches (`distance: { within, of }`: within that many feet of `of`, "origin" or a creature's
 *   uuid), at the last space within it / the first space in it; the move is split there (services/economy/opportunity.ts)
 *   and an `abort` ends it there (Compelled Duel: can't willingly move more than 30 feet from the caster). Only the
 *   rules on the effect or item holding the crossed distance run: the mover the source, the anchor the target; `event.within`.
 * - moved: raised about a creature after any move of it, the mover the source (event.forced for forced movement and
 *   teleports; near entries hear it): event.travelled, event.cost, event.movementAction, event.from, event.to. In a running combat its reaction items
 *   with `reaction === "isMoved"` are then offered (the reactionmoved trigger, the same event as `event`).
 * - `{ type: "move", place: "inside" | "beside", from?, to? }`: the subjects put centred in `from`'s space, or on the nearest
 *   free space next to it (services/genericActions/carried.ts), at once and through anything.
 * - `{ type: "move", place: "outside", to? }`: the creatures partly in the use's area (not fully contained: some of their
 *   spaces in it), or `to`, put on the nearest unoccupied space wholly outside it (Protective Field).
 * - `{ type: "opportunityAttack" }`: the bearer is offered its melee attacks against the source (the mover) as its reaction.
 * - `{ type: "move", push | pull | slide: feet, angle?, from?, to? }`: the subjects pushed away from, or pulled towards,
 *   `from` (user: the use's token, default; bearer; area: the centre of the use's area), or slid at `angle` degrees,
 *   by midi's forcedMovement service (CAT's push when CAT is active). `to`: target (default: the event's target, else
 *   the use's hit targets / failed saves / targets), or any creature word (self, source, targets...).
 */

export const REACH_ENTERED = "reachEntered";
export const REACH_LEFT = "reachLeft";
export const MOVED = "moves";
export const ENTERS_SPACE = "entersSpace";
export const SPACE_ENTERED = "spaceEntered";
export const LEAVES_DISTANCE = "leavesDistance";
export const ENTERS_DISTANCE = "entersDistance";

/** A distance one of the mover's own rules watches: within feet of the anchor, the rules on `holder` */
export interface DistanceWatch { anchor: TokenDocument.Implementation, within: number, enters: boolean, leaves: boolean, holder: string, key: string }

/** The creature a rule's distance is measured from: the effect's origin, or a creature by uuid */
function anchorOf(f: FoundEntry, of: string | undefined, mover: TokenDocument.Implementation): TokenDocument.Implementation | undefined {
  if (!of || of === "origin") {
    const origin = f.document instanceof ActiveEffect ? effectSourceActor(f.document as ActiveEffect.Implementation) : undefined;
    return origin ? tokenFor(origin, { scene: mover.parent, near: mover }) ?? undefined : undefined;
  }
  const found = fromUuidSync(of, { strict: false });
  if (found instanceof TokenDocument) return found as TokenDocument.Implementation;
  return found instanceof Actor ? tokenFor(found as Actor.Implementation, { scene: mover.parent, near: mover }) ?? undefined : undefined;
}

/** The distances the mover's own rules watch as it moves (leavesDistance / entersDistance) */
export function distanceWatches(mover: TokenDocument.Implementation): DistanceWatch[] {
  const actor = mover.actor;
  if (!actor) return [];
  const watches = new Map<string, DistanceWatch>();
  for (const eventId of [LEAVES_DISTANCE, ENTERS_DISTANCE]) {
    for (const f of collectEntries(eventId, { actor } as EventContext)) {
      const within = Number(f.entry.distance?.within);
      const holder = (f.document as { uuid?: string | null }).uuid;
      const anchor = anchorOf(f, f.entry.distance?.of, mover);
      if (!Number.isFinite(within) || !holder || !anchor || anchor === mover || anchor.parent !== mover.parent) continue;
      const key = `${holder}:${anchor.uuid}:${within}`;
      const watch = watches.get(key) ?? { anchor, within, enters: false, leaves: false, holder, key };
      if (eventId === LEAVES_DISTANCE) watch.leaves = true;
      else watch.enters = true;
      watches.set(key, watch);
    }
  }
  return [...watches.values()];
}

/** A watched distance crossed by the mover (the move split there): true when a rule stopped the move */
export async function raiseDistanceEvent(eventId: typeof LEAVES_DISTANCE | typeof ENTERS_DISTANCE, mover: TokenDocument.Implementation, watch: DistanceWatch, movementAction: string): Promise<boolean> {
  const actor = mover.actor;
  if (!actor) return false;
  let stop = false;
  const context: EventContext = { actor, only: watch.holder, source: mover, target: watch.anchor,
    event: { within: watch.within, movementAction, cancel: () => { stop = true; } } };
  try { await runEvent(eventId, context); }
  catch (err) { console.error(`midi-qol | ${eventId} entries of ${actor.name}`, err); }
  return stop;
}

/** Whether the actor has its own entries for the event (not near ones: the reach events are about a particular bearer) */
export function hasOwnEntries(eventId: string, actor: Actor.Implementation): boolean {
  return collectEntries(eventId, { actor } as EventContext).some(f => !f.near);
}

/** The reach event for a bearer, with the mover where it is now (the move split there) */
export async function raiseReachEvent(eventId: typeof REACH_ENTERED | typeof REACH_LEFT, bearer: TokenDocument.Implementation, mover: TokenDocument.Implementation, data: { movementAction: string, reach: number }) {
  const actor = bearer.actor;
  if (!actor || !mover.actor) return;
  const context: EventContext = { actor, source: mover, target: bearer, event: { ...data } };
  try { await runEvent(eventId, context); }
  catch (err) { console.error(`midi-qol | ${eventId} entries of ${actor.name}`, err); }
}

type TokenSet = { documents?: TokenDocument.Implementation[] } | undefined;
const documentsOf = (set: TokenSet) => set?.documents ?? [];

/** Who a movement action moves */
function moveSubjects(run: ActionRun): TokenDocument.Implementation[] {
  const { context, found } = run;
  const to = typeof run.action.to === "string" ? run.action.to : "target";
  if (to === "self") {
    const bearer = holderOf(run);
    const token = tokenFor(bearer, { near: context.target ?? null });
    return token ? [token] : [];
  }
  // The event's source by its own token (the one that moved)
  const source = to === "source" ? eventSource(context) : undefined;
  if (source instanceof TokenDocument) return [source as TokenDocument.Implementation];
  if (context.target && (to === "target" || typeof run.action.to !== "string")) return [context.target];
  // Named: the creatures the word names, by their tokens beside the mover
  if (typeof run.action.to === "string")
    return tokensFor(to, run, "target", context.target);
  const workflow = context.workflow;
  if (!workflow) return [];
  if (workflow.activity?.attack) return documentsOf(workflow.hitTargets as TokenSet);
  const failed = documentsOf(workflow.failedSaves as TokenSet);
  const saves = documentsOf(workflow.saves as TokenSet);
  if (failed.length || saves.length) return failed;
  return documentsOf(workflow.targets as TokenSet);
}

/** The centre of the area the use placed (a region on Foundry 14) */
function areaCentre(run: ActionRun): Point | undefined {
  const area = (run.context.workflow as { template?: { shapes?: { type?: string, x?: number, y?: number }[], object?: { bounds?: { x: number, y: number, width: number, height: number } } } } | undefined)?.template;
  // At an area's own event (a turn starting in it): that area's
  const region: unknown = run.context.event?.region;
  const placed = !area && typeof region === "string" && region ? fromUuidSync(region, { strict: false }) : undefined;
  if (placed instanceof RegionDocument) return regionShapeOrigin(placed);
  const shape = area?.shapes?.[0];
  if (shape && ["circle", "ellipse"].includes(shape.type ?? "") && typeof shape.x === "number" && typeof shape.y === "number") return { x: shape.x, y: shape.y };
  const b = area?.object?.bounds;
  return b ? { x: b.x + b.width / 2, y: b.y + b.height / 2 } : undefined;
}

function moveSource(run: ActionRun, from: unknown): TokenDocument.Implementation | Point | undefined {
  if (from === "area") return areaCentre(run);
  const near = { near: run.context.target ?? null };
  const holder = () => tokenFor(holderOf(run), near) ?? undefined;
  if (from === "self") return holder();
  // No `from` (or a word of an older vocabulary): the use's user, else the rule's holder
  if (typeof from !== "string" || olderWord(run.found.entry.id, from)) {
    const useToken = run.context.workflow?.token as { document?: TokenDocument.Implementation } | TokenDocument.Implementation | undefined;
    return useToken ? (useToken instanceof TokenDocument ? useToken : useToken.document) : holder();
  }
  // A creature by its word, as an action's `to` names one: the event's source or target by its own token
  const named = from === "source" ? eventSource(run.context) : from === "target" ? run.context.target : undefined;
  if (named instanceof TokenDocument) return named;
  const [actor] = actorsFor(from, run, "self");
  return actor ? tokenFor(actor, near) ?? undefined : undefined;
}

async function amount(value: unknown, run: ActionRun): Promise<number> {
  if (typeof value === "number") return value;
  if (typeof value !== "string" || !value.trim()) return 0;
  try { return (await new Roll(value, run.conditionData).evaluate()).total ?? 0; }
  catch { return 0; }
}

/** The area the use placed (a region on Foundry 14) */
function useArea(run: ActionRun): RegionDocument.Implementation | undefined {
  const area = (run.context.workflow as { template?: unknown } | undefined)?.template;
  return area instanceof RegionDocument ? area as RegionDocument.Implementation : undefined;
}

/** `{ type: "move", place: "outside", to? }`: the creatures partly in the use's area (default), or `to`, put outside it */
async function placeOutsideAction(run: ActionRun) {
  const area = useArea(run);
  if (!area?.parent) return { success: false };
  const subjects = typeof run.action.to === "string" ? moveSubjects(run) : area.parent.tokens.filter(t => !!t.actor && !t.hidden && partlyInside(t, area));
  let moved = false;
  for (const token of subjects) moved = (await placeOutside(token, area)) || moved;
  return { success: moved };
}

/** `{ type: "move", push?, pull?, slide?, angle?, from?, place?, to? }`: forced movement of the subjects (`to`; default the event's target), away from or towards `from` (the user, the bearer, an area); `place`: inside, beside or outside a creature or area */
async function moveAction(run: ActionRun) {
  const spec = run.action as { push?: unknown, pull?: unknown, slide?: unknown, angle?: unknown, from?: unknown, place?: unknown, as?: unknown };
  if (spec.place === "outside") return placeOutsideAction(run);
  const subjects = moveSubjects(run);
  if (!subjects.length) return { success: false };
  let moved = false;
  // as: the feet moved (the least, of several creatures) kept as rolls.<as> for the entry's later actions
  const keep = (feet: number) => {
    if (typeof spec.as === "string" && spec.as) keepRoll(run, spec.as, Math.min((run.conditionData.rolls as Record<string, number> | undefined)?.[spec.as] ?? Infinity, feet));
  };
  for (const token of subjects) {
    if (spec.slide !== undefined) {
      const distance = await amount(spec.slide, run);
      const slid = (await forcedMovement.slide(token, { angle: Number(spec.angle) || 0, distance })).moved;
      keep(slid);
      if (slid > 0) await addRollNoteMove(run, token, "slide", slid);
      moved = slid > 0 || moved;
      continue;
    }
    const source = moveSource(run, spec.from);
    if (!source || source === token) continue;
    if (spec.place === "inside" || spec.place === "beside") {
      if (!(source instanceof TokenDocument)) continue;
      moved = (await (spec.place === "inside" ? placeInside(token, source) : placeBeside(token, source))) || moved;
      continue;
    }
    const pulling = spec.pull !== undefined;
    const distance = await amount(pulling ? spec.pull : spec.push, run);
    const done = (pulling ? await forcedMovement.pull(token, { towards: source, distance }) : await forcedMovement.push(token, { from: source, distance })).moved;
    // The use's card says so, under the save that allowed it
    keep(done);
    if (done > 0) await addRollNoteMove(run, token, pulling ? "pull" : "push", done);
    moved = done > 0 || moved;
  }
  return { success: moved };
}

/**
 * One creature's reaction offered against another: its melee attacks at it and its reaction items for an opportunity
 * (the rule action, a world generic action it may punish: a failed pickpocket). The usual checks: incapacitated, reaction
 * used, its owner's reaction setting.
 */
export async function offerOpportunity(reactor: TokenDocument.Implementation, against: TokenDocument.Implementation, cause?: string): Promise<{ taken: boolean, name?: string }> {
  if (!reactor || !against?.uuid) return { taken: false };
  const result = await doReactions(reactor, against.uuid, null, "reactionopportunity", { opportunity: true, ...(cause ? { cause } : {}) });
  return result?.name ? { taken: true, name: result.name } : { taken: false };
}

/** `{ opportunityAttack: true }`: the bearer's melee attacks offered against the event's source (the mover), as its reaction */
async function opportunityAttackAction(run: ActionRun) {
  const source = eventSource(run.context);
  // The source (the mover, the attacker), else a near entry's creature (Sentinel: the one that disengaged), else the target
  const creature = (source instanceof TokenDocument ? source as TokenDocument.Implementation : undefined) ?? run.found.near?.token ?? run.context.target;
  const bearer = tokenFor(holderOf(run), { scene: creature?.parent ?? null, near: creature ?? null });
  if (!creature?.uuid || !bearer) return { success: false };
  return { success: (await offerOpportunity(bearer, creature, run.eventId)).taken };
}

type MoveWaypoint = { x?: number, y?: number, action?: string };

/** The tokens whose spaces the move entered, in order (not those inside the mover: they go with it) */
function enteredTokens(token: TokenDocument.Implementation, origin: { x?: number, y?: number, width?: number, height?: number } | undefined, path: readonly MoveWaypoint[]): TokenDocument.Implementation[] {
  const scene = token.parent;
  const size = canvas?.grid?.size ?? scene?.grid.size ?? 100;
  if (!scene || typeof origin?.x !== "number" || typeof origin.y !== "number") return [];
  const rectOf = (t: { x: number, y: number, width: number, height: number }): Rect => ({ x: t.x, y: t.y, width: t.width * size, height: t.height * size });
  const start = rectOf({ x: origin.x, y: origin.y, width: origin.width ?? token.width, height: origin.height ?? token.height });
  const carried = new Set(insideOf(token));
  const others = scene.tokens.filter(t => t !== token && !t.hidden && !!t.actor && !carried.has(t))
    .map(t => ({ key: t, rect: rectOf({ x: t._source.x, y: t._source.y, width: t.width, height: t.height }) }));
  const points = path.filter((w): w is MoveWaypoint & { x: number, y: number } => typeof w.x === "number" && typeof w.y === "number");
  return spacesEntered(start, points, others, size);
}

/** After any move: `entersSpace` for each creature its own move entered, `moves` about it, then its isMoved reactions, on the moving user's client */
function onMoveToken(token: TokenDocument.Implementation, movement: { method?: string, passed?: { distance?: number, cost?: number, waypoints?: readonly MoveWaypoint[] }, origin?: Point & { width?: number, height?: number }, destination?: Point }, user: User.Implementation | undefined) {
  if (!user?.isSelf || !token.actor || movement.method === "undo") return;
  const action = movement.passed?.waypoints?.at(-1)?.action ?? "walk";
  const event = {
    travelled: movement.passed?.distance ?? 0, cost: movement.passed?.cost ?? 0, movementAction: action, forced: isForcedAction(action, token),
    from: movement.origin, to: movement.destination
  };
  const context: EventContext = { actor: token.actor, source: token, event };
  void (async () => {
    if (!event.forced && token.actor) {
      const mine = collectEntries(ENTERS_SPACE, { actor: token.actor } as EventContext).length > 0;
      for (const entered of enteredTokens(token, movement.origin, movement.passed?.waypoints ?? [])) {
        if (!entered.actor) continue;
        if (mine) await runEvent(ENTERS_SPACE, { actor: token.actor, source: token, target: entered, event: { movementAction: action } });
        if (collectEntries(SPACE_ENTERED, { actor: entered.actor } as EventContext).length)
          await runEvent(SPACE_ENTERED, { actor: entered.actor, source: token, target: entered, event: { movementAction: action } });
      }
    }
    if (collectEntries(MOVED, context).length) await runEvent(MOVED, context);
    // Reactions are turn-timed: in a running combat only
    if (combatOfToken(token) && token.uuid)
      await doReactions(token, token.uuid, null, "reactionmoved", { event });
  })().catch(err => console.error(`midi-qol | moved entries / reactions of ${token.name}`, err));
}

export function registerMovementEvents() {
  registerEvent(REACH_ENTERED, { label: "A creature enters the bearer's reach (its own movement, in combat)" });
  registerEvent(REACH_LEFT, { label: "A creature leaves the bearer's reach (its own movement, in combat)" });
  registerEvent(LEAVES_DISTANCE, { label: "The creature's own move would take it beyond the rule's distance (abort: it stops there)" });
  registerEvent(ENTERS_DISTANCE, { label: "The creature's own move comes within the rule's distance" });
  registerEvent(MOVED, { label: "The creature moves (event.travelled: feet; event.forced for forced movement)" });
  registerEvent(ENTERS_SPACE, { label: "The creature's own move entered another creature's space (once each per move)" });
  registerEvent(SPACE_ENTERED, { label: "Another creature's own move entered the creature's space (once per move)" });
  registerAction("move", moveAction);
  registerAction("opportunityAttack", opportunityAttackAction, { reaction: true });
  Hooks.on("moveToken", (token, movement, _operation, user) => onMoveToken(token, movement as never, user as User.Implementation | undefined));
}
