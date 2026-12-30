import { allows, openAttacks, type OpenAttack } from "../economy/openAttacks.js";
import { spellSlots } from "../../utils.js";
import type { Activity } from "../../../globals.js";
import { MidiActivityChoiceDialog } from "../../apps/MidiActivityChoiceDialog.js";
import { isAfterCast, isSpellRunning, isUnprepared } from "../../lib/afterCast.js";
import { requestsFor } from "../../lib/requests.js";
import { combatOfToken, tokenFor, type TokenRef } from "../../lib/tokenResolver.js";
import { configSettings } from "../../settings.js";
import { cost, grantedAttacks, type AttackGrant, type UseCost } from "../economy/cost.js";
import { economyPolicy, issues, type UseIssue } from "../economy/issues.js";
import { budget, budgetKinds, isTracked, type BudgetKindId } from "../economy/ledger.js";
import { movementState, type MovementState } from "../economy/movement.js";
import { availableGenericActions, type GenericActionOffer } from "../genericActions/registry.js";
import { genericActionTarget } from "../genericActions/objectSurface.js";
import { multiattackState, type MultiattackState } from "../multiattack/service.js";
import { checklistFor, type ChecklistItem } from "../../lib/checklist.js";
import { legendaryState } from "../multiattack/legendary.js";

/*
 * The turn model: one read of what a HUD
 * shows for a creature, computed by midi's services (the ledger, movement, cost and issues, generic actions, the request
 * core) and cached: midi's bar, an Argon adapter, any HUD reads the same legality. Recomputed lazily after a change
 * that matters (the actor, its items and effects, the combat's turn, targets, the token's position), announced once per
 * change burst with `midi-qol.turnModelChanged` (the actor's uuid); a model already read is rebuilt before the
 * announcement, so a reader's peek then has the new one.
 *
 *   const model = await MidiQOL.turnModel.get(token);   // or .peek(token) for the cached one
 */

/** An activity's own image: none when it has only its type's icon (dnd5e's default), so the item's is used */
function ownImg(activity: unknown): string | undefined {
  const { img, metadata } = activity as { img?: string, metadata?: { img?: string } };
  return img && img !== metadata?.img ? img : undefined;
}

export interface WindowState { used: number, max: number, exhausted: boolean, tracked: boolean, label: string, img?: string, core: boolean }

export interface ActivityCell {
  uuid: string;
  /** Allowed next by the creature's open Multiattack */
  multiattack?: boolean;
  /** What pays for it without another action: an open attack's source (openAttacks) */
  openAttack?: OpenAttack["source"];
  itemUuid: string;
  itemName: string;
  name: string;
  img: string;
  /** dnd5e's activation type (action, bonus, reaction, minute...) */
  activation: string;
  type: string;
  cost: UseCost;
  issues: UseIssue[];
  /** No issue that stops it (a "show" issue only marks it) */
  usable: boolean;
  /** The first issue's label, for a greyed cell's tooltip */
  reason?: string;
  uses?: { value: number, max: number };
  spellLevel?: number;
  slotsLeft?: number;
  concentration?: boolean;
  ritual?: boolean;
  /** Used after its spell is cast (inferred: lib/afterCast); `running`: that spell is running */
  afterCast?: boolean;
  running?: boolean;
  /** A spell its caster hasn't prepared */
  unprepared?: boolean;
  /** Not in midi's chooser list for its item (left out by midi's filter or a module's prune: CAT's hidden activities) */
  hidden?: boolean;
}

export interface TurnModel {
  actorUuid: string;
  tokenUuid?: string;
  inCombat: boolean;
  isTurn: boolean;
  economy: {
    windows: Record<BudgetKindId, WindowState>;
    /** Attacks left of the Attack action (Extra Attack) */
    attacksLeft: number;
    /** The weapon attacks made this turn, whatever paid for them */
    attacksMade: number;
    granted: AttackGrant[];
    /** Every attack open this turn without another action: a Multiattack's, granted ones, the Attack action's */
    openAttacks: OpenAttack[];
    objectInteraction: { tracked: boolean, used: boolean };
    movement?: MovementState;
    /** The creature's Multiattack opened this turn: attacks left (null: unbounded), uses made, the activities allowed next and used */
    multiattack?: MultiattackState;
    /** dnd5e's legendary action uses, for a creature that has them */
    legendary?: { max: number, value: number };
  };
  activities: ActivityCell[];
  genericActions: { self: GenericActionOffer[], target: GenericActionOffer[], targetUuid?: string };
  /** Requests waiting on this creature (saves, reactions, offers) */
  pending: number;
  /** The turn checklist: `start` items (now), `end` items (before ending) */
  checklist: ChecklistItem[];
  computedAt: number;
}



const combatOf = (token: TokenDocument.Implementation | undefined) => combatOfToken(token);

async function cellsOf(actor: Actor.Implementation): Promise<ActivityCell[]> {
  const cells: ActivityCell[] = [];
  for (const item of actor.items) {
    const activities = ((item.system as { activities?: { contents?: Activity[] } }).activities?.contents ?? []) as Activity[];
    // What midi's chooser would list for the item (the modules' prune hook included)
    let listed: Set<string> | undefined;
    if (activities.length) {
      try { listed = new Set((await MidiActivityChoiceDialog.getActivities(item)).map((a: { id: string }) => a.id)); }
      catch (err) { console.warn(`midi-qol | turn model: choices of ${item.name}`, err); }
    }
    for (const activity of activities) {
      const activation = String((activity as { activation?: { type?: string } }).activation?.type ?? "");
      // No activation type (dnd5e's None): kept when the chooser offers it (Quickened Spell, Regain Sorcery Points, Reckless
      // Attack), not when nothing but an automation uses it
      if ((!activation || activation === "none") && !listed?.has((activity as { id: string }).id)) continue;
      if ((activity as { midiProperties?: { automationOnly?: boolean } }).midiProperties?.automationOnly) continue;
      let found: UseIssue[] = [];
      try { found = await issues(activity); } catch (err) { console.warn(`midi-qol | turn model: issues of ${item.name}`, err); }
      // An issue stops the use only when its policy is enforce (its own, else its kind's); warn and show only mark it
      const stopping = found.filter(i => (i.policy ?? (i.kind ? economyPolicy(actor, i.kind) : "show")) === "enforce");
      const system = item.system as { uses?: { value?: number, max?: number }, level?: number, properties?: Set<string> };
      const uses = (activity as { uses?: { value?: number, max?: number } }).uses;
      const counted = uses?.max ? uses : system.uses?.max ? system.uses : undefined;
      const isSpell = (item.type as string) === "spell";
      const level = isSpell ? Number(system.level ?? 0) : undefined;
      // Slots it can be cast with: its level or higher, pact slots too
      const slots = level ? spellSlots(actor).filter(slot => slot.level >= level).reduce((sum, slot) => sum + slot.value, 0) : undefined;
      cells.push({
        uuid: activity.uuid ?? "", itemUuid: item.uuid ?? "", itemName: item.name, name: activity.name || item.name,
        img: ownImg(activity) || item.img || "", activation, type: activity.type,
        ...(isAfterCast(activity as never) ? { afterCast: true, running: isSpellRunning(item) } : {}),
        ...(isUnprepared(item) ? { unprepared: true } : {}),
        ...(listed && !listed.has((activity as { id: string }).id) ? { hidden: true } : {}),
        cost: cost(activity), issues: found, usable: stopping.length === 0, ...(found[0] ? { reason: found[0].label } : {}),
        ...(counted ? { uses: { value: Number(counted.value ?? 0), max: Number(counted.max ?? 0) } } : {}),
        ...(level !== undefined ? { spellLevel: level, slotsLeft: slots } : {}),
        ...(system.properties?.has("concentration") ? { concentration: true } : {}),
        ...(system.properties?.has("ritual") ? { ritual: true } : {})
      });
    }
  }
  return cells;
}

/**
 * The turn model for a creature, built now
 * @param ref the creature: its actor, its token or a uuid
 */
export async function buildTurnModel(ref: TokenRef): Promise<TurnModel | undefined> {
  const token = tokenFor(ref);
  const actor = token?.actor ?? (ref instanceof Actor ? ref as Actor.Implementation : undefined);
  if (!actor) return undefined;
  const combat = combatOf(token);
  const inCombat = !!combat?.started;
  const isTurn = inCombat && combat?.combatant?.tokenId === token?.id;
  const windows = Object.fromEntries(budgetKinds().map(({ id, label, img, core }) => {
    const state = budget(actor, id);
    return [id, { used: state.used, max: state.max, exhausted: state.exhausted, tracked: isTracked(actor, id), label, ...(img ? { img } : {}), core }];
  })) as Record<BudgetKindId, WindowState>;
  const turn = budget(actor, "action");
  const multiattack = multiattackState(actor);
  const activities = await cellsOf(actor);
  const open = openAttacks(actor);
  for (const cell of activities) {
    if (multiattack?.allowed.includes(cell.uuid)) cell.multiattack = true;
    const activity = open.length ? fromUuidSync(cell.uuid) as Activity | null : null;
    const covering = activity ? open.find(o => allows(o, activity, actor)) : undefined;
    if (covering) cell.openAttack = covering.source;
  }
  const target = genericActionTarget(token);
  return {
    actorUuid: actor.uuid ?? "", ...(token?.uuid ? { tokenUuid: token.uuid } : {}),
    inCombat, isTurn,
    economy: {
      windows,
      attacksLeft: Number(turn.counters.attacksLeft ?? 0),
      attacksMade: Number(turn.counters.attacks ?? 0),
      granted: grantedAttacks(actor),
      openAttacks: open,
      objectInteraction: { tracked: configSettings.objectInteractions === true, used: !!turn.counters.objectInteraction },
      ...(token ? { movement: movementState(token) } : {}),
      ...(multiattack ? { multiattack } : {}),
      ...(legendaryState(actor) ? { legendary: legendaryState(actor)! } : {})
    },
    activities,
    genericActions: {
      self: token ? availableGenericActions(token) : [],
      target: token && target ? availableGenericActions(token, target) : [],
      ...(target?.uuid ? { targetUuid: target.uuid } : {})
    },
    pending: actor.uuid ? requestsFor(actor.uuid).length : 0,
    checklist: checklistFor(actor),
    computedAt: Date.now()
  };
}

/* The cache: per actor, dropped on a change that matters; one announcement per burst */

const cache = new Map<string, Promise<TurnModel | undefined>>();
const settled = new Map<string, TurnModel>();
const dirty = new Set<string>();
let announce: ReturnType<typeof setTimeout> | undefined;

function invalidate(actorUuid: string | undefined | null) {
  if (!actorUuid) return;
  cache.delete(actorUuid);
  dirty.add(actorUuid);
  if (announce) return;
  announce = setTimeout(() => {
    announce = undefined;
    const changed = [...dirty];
    dirty.clear();
    // A model a HUD has read is rebuilt first, so the announcement's readers get the new one (peek, never the stale)
    void Promise.all(changed.map(async uuid => {
      if (settled.has(uuid)) {
        const actor = fromUuidSync(uuid) as Actor.Implementation | null;
        if (actor) { try { await getTurnModel(actor); } catch (err) { console.warn("midi-qol | turn model rebuild", err); } }
      }
      Hooks.callAll("midi-qol.turnModelChanged", uuid);
    }));
  }, 100);
}
const invalidateAll = () => { for (const uuid of [...cache.keys(), ...settled.keys()]) invalidate(uuid); };

/**
 * The creature's turn model: the cached one, else built
 * @param ref the creature: its actor, its token or a uuid
 */
export function getTurnModel(ref: TokenRef): Promise<TurnModel | undefined> {
  const actor = tokenFor(ref)?.actor ?? (ref instanceof Actor ? ref as Actor.Implementation : undefined);
  const key = actor?.uuid;
  if (!key) return Promise.resolve(undefined);
  let built = cache.get(key);
  if (!built) {
    built = buildTurnModel(ref).then(model => { if (model) settled.set(key, model); return model; });
    cache.set(key, built);
  }
  return built;
}

/**
 * The last model built for the creature, without building one (it may be stale: listen to turnModelChanged)
 * @param ref the creature: its actor, its token or a uuid
 */
export function peekTurnModel(ref: TokenRef): TurnModel | undefined {
  const key = (tokenFor(ref)?.actor ?? (ref instanceof Actor ? ref as Actor.Implementation : undefined))?.uuid;
  return key ? settled.get(key) : undefined;
}

const actorOfDoc = (doc: { parent?: unknown, actor?: unknown }): Actor.Implementation | undefined => {
  if (doc instanceof Actor) return doc as Actor.Implementation;
  const parent = doc.parent;
  if (parent instanceof Actor) return parent as Actor.Implementation;
  if (parent instanceof Item && parent.parent instanceof Actor) return parent.parent as Actor.Implementation;
  return undefined;
};

/** Whether a change to the document may change what can be done with this user's generic action target */
function concernsTarget(doc: object): boolean {
  const target = genericActionTarget(undefined);
  if (!target) return false;
  if (doc === target) return true;
  if (target instanceof TokenDocument && doc === target.actor) return true;
  return doc instanceof Item && !doc.parent;
}

export function setupTurnModel() {
  for (const hook of ["updateActor"] as const) Hooks.on(hook, (actor: Actor.Implementation) => invalidate(actor.uuid));
  for (const hook of ["createItem", "updateItem", "deleteItem", "createActiveEffect", "updateActiveEffect", "deleteActiveEffect"] as const)
    Hooks.on(hook, (doc: object) => invalidate(actorOfDoc(doc as { parent?: unknown })?.uuid));
  Hooks.on("updateToken", (token: TokenDocument.Implementation) => invalidate(token.actor?.uuid));
  Hooks.on("midi-qol.economyChanged", ({ actor }: { actor: Actor.Implementation }) => invalidate(actor.uuid));
  // The turn, the round, targets and generic actions in reach change every creature's model
  Hooks.on("updateCombat", () => invalidateAll());
  Hooks.on("deleteCombat", () => invalidateAll());
  Hooks.on("targetToken", () => invalidateAll());
  Hooks.on("midi-qol.genericActionTargetChanged", () => invalidateAll());
  // The generic action target's state changed (a door opened, a lock picked; a ground container's, kept on its world
  // item; a targeted creature's actor): what can be done with it changes
  for (const hook of ["updateWall", "updateTile", "updateRegion", "updateToken", "updateActor", "updateItem"] as const)
    Hooks.on(hook, (doc: object) => { if (concernsTarget(doc)) invalidateAll(); });
  // A request about the creature asked or settled: its waiting count (after the request has left the held list)
  for (const hook of ["midi-qol.requestStarted", "midi-qol.requestSettled"] as const)
    Hooks.on(hook, (request: { spec?: { actorUuid?: string } }) => { setTimeout(() => invalidate(request.spec?.actorUuid), 0); });
}

/** A creature's turn model, what a HUD shows for it (what it can do and what that costs): cached, built when needed, or built now. */
export const turnModelApi = { get: getTurnModel, peek: peekTurnModel, build: buildTurnModel };
