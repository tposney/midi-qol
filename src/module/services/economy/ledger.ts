import { MODULE_ID, getStaticID, i18n } from "../../../midi-qol.js";
import { enforceLevel } from "./enforce.js";
import { configSettings } from "../../settings.js";
import { runReactionSpend, type ReactionSpendPoint } from "../../lib/creaturePoints.js";
import { intercept } from "../../api/contracts.js";
import { USE_ORDER } from "../../steps/usePoints.js";
import { deprecation, RELEASES } from "../../lib/compatLine.js";
import { asyncHooksCall, asyncHooksCallAll, createEffectWithId, deleteEffectIfPresent, getBonusActionEffect, getReactionEffect, isBeingDeleted, isInCombat, queueActorEffects } from "../../utils.js";

/*
 * The action economy ledger: a budget kind's spends in a window are counted on one window effect on the actor, the
 * kind's marker (dnd5ereaction000, dnd5ebonusaction), made from its status effect. The window ends when the effect
 * expires, by whatever expiry it has, so resets are effect expiry, never the ledger's. A later spend updates the count
 * in place; the effect's changes put the count in `flags.midi-qol.actions.*`, which the ledger reads.
 * Budgets are actor flags set by effects (`reactionsMax`, `reactionsReset`: eachTurn / rest / never; a rest, and time
 * passing out of combat, end every window whatever its reset). Writes go through
 * the actor's effect queue so spends on one actor never race; the fixed id keeps one window per kind.
 * Modules add kinds with MidiQOL.economy.registerKind (flags `<id>`/`<id>Used`/`<id>Max`/`<id>Reset`).
 */

/** midi's own kinds */
export type CoreBudgetKindId = "action" | "bonus" | "reaction";
/** A budget kind: midi's own, or one a module registered */
export type BudgetKindId = CoreBudgetKindId | (string & {});

interface BudgetKind {
  id: BudgetKindId;
  /** Shown by HUDs */
  label: string;
  img?: string;
  /** The budget when the actor has no `<id>Max` flag */
  defaultMax?: number;
  /** The window effect's id: a status's (the marker) or its own */
  windowId: () => string;
  flags: { exhausted: string, used: string, max: string, round: string, reset: string };
  /** Tracked for this actor: the enforce setting (all, display only, this actor type); the action always */
  tracked: (actor: Actor.Implementation) => boolean;
}


const bySetting = (setting: () => string) => (actor: Actor.Implementation) => enforceLevel(setting(), actor) !== "off";

const KINDS: Record<string, BudgetKind> = {
  // The turn's window (action, attacksLeft, leveledSpell). Not a status: no token icon or HUD toggle
  action: {
    id: "action", label: "DND5E.Action", windowId: () => getStaticID("turn"),
    flags: { exhausted: "action", used: "actionsUsed", max: "actionsMax", round: "actionCombatRound", reset: "actionsReset" },
    tracked: () => true
  },
  reaction: {
    id: "reaction", label: "DND5E.Reaction", img: "modules/midi-qol/icons/reaction.svg", windowId: () => getStaticID("reaction"),
    flags: { exhausted: "reaction", used: "reactionsUsed", max: "reactionsMax", round: "reactionCombatRound", reset: "reactionsReset" },
    tracked: bySetting(() => configSettings.enforceReactions)
  },
  bonus: {
    id: "bonus", label: "DND5E.BonusAction", img: "modules/midi-qol/icons/bonus-action.svg", windowId: () => getStaticID("bonusaction"),
    flags: { exhausted: "bonus", used: "bonusActionsUsed", max: "bonusActionsMax", round: "bonusActionCombatRound", reset: "bonusActionsReset" },
    tracked: bySetting(() => configSettings.enforceBonusActions)
  }
};

/** What a module gives to add a budget kind */
export interface BudgetKindDefinition {
  /** A short id: its window effect's id is made from it, its flags are named after it */
  id: string;
  label: string;
  img?: string;
  /** The budget when the actor has no `<id>Max` flag (default 1) */
  max?: number;
  /** Tracked for this actor (default: always) */
  tracked?: (actor: Actor.Implementation) => boolean;
}

/**
 * Adds a budget kind (MidiQOL.economy.registerKind); returns its removal
 * @param definition the kind's id, label, image, default budget and which actors it is tracked for
 */
export function registerBudgetKind(definition: BudgetKindDefinition): () => void {
  const id = definition.id;
  if (["action", "bonus", "reaction"].includes(id)) throw new Error(`midi-qol | ${id} is a built-in budget kind`);
  KINDS[id] = {
    id, label: definition.label, img: definition.img, defaultMax: definition.max, windowId: () => getStaticID(id),
    flags: { exhausted: id, used: `${id}Used`, max: `${id}Max`, round: `${id}CombatRound`, reset: `${id}Reset` },
    tracked: definition.tracked ?? (() => true)
  };
  return () => { delete KINDS[id]; };
}

/**
 * Every budget kind: midi's three, then the registered ones; given an actor, whether each is tracked for it
 * @param ref an actor, or a token for its actor
 */
export function budgetKinds(ref?: ActorRef): { id: BudgetKindId, label: string, img?: string, core: boolean, tracked?: boolean }[] {
  const actor = actorOf(ref);
  return Object.values(KINDS).map(kind => ({ id: kind.id, label: i18n(kind.label), img: kind.img, core: ["action", "bonus", "reaction"].includes(kind.id),
    ...(actor ? { tracked: kind.tracked(actor) } : {}) }));
}

/** A window's counters besides its count: `flags.midi-qol.actions.<name>` (attacksLeft, leveledSpell, objectInteraction) */
export type WindowCounters = Record<string, number | boolean>;

export interface BudgetState {
  used: number;
  max: number;
  /** used >= max */
  exhausted: boolean;
  /** The window effect, while one is open */
  window?: ActiveEffect.Implementation;
  /** The window's counters (the turn window's attacksLeft, leveledSpell...) */
  counters: WindowCounters;
}

type ActorRef = Actor.Implementation | TokenDocument.Implementation | null | undefined;

function actorOf(ref: ActorRef): Actor.Implementation | undefined {
  if (!ref) return undefined;
  return ref instanceof TokenDocument ? ref.actor ?? undefined : ref;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object";
}

/** One of the actor's `flags.midi-qol.actions` values (budgets: reactionsMax, attacksMax...) */
export function actionFlag(actor: Actor.Implementation, name: string): unknown {
  return actionFlags(actor)[name];
}

function actionFlags(actor: Actor.Implementation): Record<string, unknown> {
  const flags: unknown = actor.getFlag(MODULE_ID, "actions");
  return isRecord(flags) ? flags : {};
}

/** The kind's window as created: the reaction and bonus action markers from their status effects; the turn's own */
function template(kind: BudgetKindId): ActiveEffect.Implementation | undefined {
  if (kind === "reaction") return getReactionEffect();
  if (kind === "bonus") return getBonusActionEffect();
  const own = KINDS[kind];
  const data: ActiveEffect.CreateData = {
    _id: own.windowId(), name: kind === "action" ? i18n("midi-qol.Economy.TurnWindow") : i18n(own.label), img: own.img ?? "icons/svg/clockwork.svg",
    // showIcon 0: CONST.ACTIVE_EFFECT_SHOW_ICON.NEVER
    showIcon: 0,
    duration: { expiry: "targetStart" }, flags: { dae: { specialDuration: ["combatEnd", "shortRest"] } }
  };
  return new ActiveEffect.implementation(data);
}

const CORE_FLAGS = (kind: BudgetKind) => new Set([kind.flags.exhausted, kind.flags.used, kind.flags.round]);

/** The open window's counters, from its changes */
function windowCounters(window: ActiveEffect.Implementation | undefined, kind: BudgetKind): WindowCounters {
  const counters: WindowCounters = {};
  const prefix = `flags.${MODULE_ID}.actions.`;
  // @ts-expect-error fvtt-types v14 ActiveEffect
  for (const change of window?.system.changes ?? []) {
    if (typeof change.key !== "string" || !change.key.startsWith(prefix)) continue;
    const name = change.key.slice(prefix.length);
    if (CORE_FLAGS(kind).has(name)) continue;
    counters[name] = change.value === "true" ? true : change.value === "false" ? false : numberOf(change.value, 0);
  }
  return counters;
}

function numberOf(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** The ledger's own writes: a window created or its count changed without it was written directly */
const LEDGER_WRITE = { midiLedger: true };

/** Is the kind tracked for this actor */
export function isTracked(ref: ActorRef, kindId: BudgetKindId): boolean {
  const actor = actorOf(ref);
  return !!actor && !!KINDS[kindId]?.tracked(actor);
}

/** The kind whose window `effect` is, if it is one */
export function windowKind(effect: ActiveEffect.Implementation): BudgetKindId | undefined {
  return (Object.values(KINDS) as BudgetKind[]).find(kind => kind.windowId() === effect.id)?.id;
}

/**
 * The window's turn-start expiry has come but core's registry (active GM, a moment after the combat update) hasn't
 * removed it yet: treat it as closed, so a spend opens a new window rather than raising a count about to be deleted.
 */
function expiryDue(effect: ActiveEffect.Implementation): boolean {
  const combat = game.combat;
  const expiry = (effect.duration as { expiry?: string | null } | undefined)?.expiry;
  if (!combat?.started || !expiry || !expiry.endsWith("Start")) return false;
  const remaining = (effect.duration as { remaining?: number | null }).remaining;
  if (typeof remaining === "number" && Number.isFinite(remaining) && remaining > 0) return false;
  if (effect.isExpiryEvent("turnStart", { combat, round: combat.round, turn: combat.turn } as never)) return true;
  // The bearer's turn started since the window opened, and the combat has already moved on (turns advanced quickly)
  if (expiry !== "turnStart" && expiry !== "targetStart") return false;
  const start = (effect as unknown as { start?: { combat?: unknown, round?: number | null, turn?: number | null } | null }).start;
  const bearer = combat.turns.findIndex(c => c.actor === effect.parent);
  if (start?.combat !== combat || bearer < 0 || typeof start.round !== "number" || typeof start.turn !== "number") return false;
  const [round, turn] = bearer > start.turn ? [start.round, bearer] : [start.round + 1, bearer];
  return combat.round > round || (combat.round === round && (combat.turn ?? 0) >= turn);
}

/** Resolves once the effect is gone (or after `ms`): its expiry, already under way, removes it */
function goneOrTimeout(actor: Actor.Implementation, id: string, ms: number): Promise<void> {
  if (!actor.effects.has(id)) return Promise.resolve();
  return new Promise(resolve => {
    const done = () => { clearTimeout(timer); Hooks.off("deleteActiveEffect", hook); resolve(); };
    const hook = Hooks.on("deleteActiveEffect", (effect: ActiveEffect.Implementation) => { if (effect.id === id && effect.parent === actor) done(); });
    const timer = setTimeout(done, ms);
  });
}

/**
 * The kind's window, when it is ending (its expiry due on this turn change, or a delete of it under way): waited for, so
 * the count starts again and nothing updates it as it goes (core's expiry and DAE's run outside the actor's queue)
 */
async function settleEndingWindow(actor: Actor.Implementation, kind: BudgetKind) {
  const ending = actor.effects.get(kind.windowId());
  if (ending && (expiryDue(ending) || isBeingDeleted(ending))) await goneOrTimeout(actor, ending.id!, 2000);
}

/**
 * A kind's budget for an actor (or a token's actor)
 * @param ref the actor, or a token for its actor
 * @param kindId the budget kind's id
 */
export function budget(ref: ActorRef, kindId: BudgetKindId): BudgetState {
  const actor = actorOf(ref);
  const kind = KINDS[kindId];
  if (!actor || !kind) return { used: 0, max: 1, exhausted: false, counters: {} };
  const flags = actionFlags(actor);
  // An ended window still present (expired or disabled) is closed; a spend replaces it
  const effect = actor.effects.get(kind.windowId());
  const window = effect?.active && !expiryDue(effect) ? effect : undefined;
  // The count comes only from an open window (an old world's stored `actions.action` flag is not a count): an ended
  // window's changes may still apply until it is removed
  const used = window ? numberOf(flags[kind.flags.used], 0) : 0;
  const max = numberOf(flags[kind.flags.max], kind.defaultMax ?? 1);
  // A Bonus Action is taken on your own turn (2024 Rules Glossary): a combatant has none on another's
  const offTurn = kindId === "bonus" && !!game.combat?.started && game.combat.combatant?.actor !== actor && game.combat.combatants.some(c => c.actor === actor);
  return { used, max, exhausted: used >= max || offTurn, window, counters: windowCounters(window, kind) };
}

/**
 * The ledger for an actor or token: each budget kind's state (MidiQOL.economy.ledger)
 * @param ref the actor, or a token for its actor
 */
export function ledger(ref: ActorRef): Record<CoreBudgetKindId, BudgetState> & Record<string, BudgetState> {
  const registered = Object.keys(KINDS).filter(id => !["action", "bonus", "reaction"].includes(id));
  return { action: budget(ref, "action"), bonus: budget(ref, "bonus"), reaction: budget(ref, "reaction"),
    ...Object.fromEntries(registered.map(id => [id, budget(ref, id)])) };
}

function windowChanges(actor: Actor.Implementation, kind: BudgetKind, count: number, counters: WindowCounters = {}) {
  const max = numberOf(actionFlags(actor)[kind.flags.max], kind.defaultMax ?? 1);
  return [
    { key: `flags.${MODULE_ID}.actions.${kind.flags.exhausted}`, type: "override", value: String(count >= max) },
    { key: `flags.${MODULE_ID}.actions.${kind.flags.used}`, type: "override", value: String(count) },
    { key: `flags.${MODULE_ID}.actions.${kind.flags.round}`, type: "override", value: String(game.combat?.round ?? false) },
    ...Object.entries(counters).map(([name, value]) => ({ key: `flags.${MODULE_ID}.actions.${name}`, type: "override", value: String(value) }))
  ];
}

/** A new window effect for the kind, its expiry from the actor's reset flag */
function newWindow(actor: Actor.Implementation, kind: BudgetKind, count: number, counters: WindowCounters): ActiveEffect.Implementation | undefined {
  const effect = template(kind.id)?.clone({}, { keepId: true });
  if (!effect) return undefined;
  // @ts-expect-error fvtt-types v14 ActiveEffect
  effect.updateSource({ origin: actor.uuid, "system.changes": windowChanges(actor, kind, count, counters) });
  const reset = actionFlags(actor)[kind.flags.reset];
  if (reset === "eachTurn") effect.updateSource({ duration: { value: 1, units: "turns" } });
  if (reset === "rest") effect.updateSource({ duration: { expiry: null }, flags: { dae: { specialDuration: ["shortRest"] } } });
  if (reset === "never") effect.updateSource({ duration: { expiry: null }, flags: { dae: { specialDuration: [] } } });
  return effect;
}

/**
 * Spends a kind (MidiQOL.economy.spend): opens the window or raises its count; `count` 0 only sets `counters`.
 * The reaction and bonus action pre hooks may cancel (they get the window as it will be).
 * @param ref the actor, or a token for its actor
 * @param kindId the budget kind's id
 * @param options `count`: how many are spent (default 1); `counters`: the window's counters to set
 */
export async function spend(ref: ActorRef, kindId: BudgetKindId, options: { count?: number, counters?: WindowCounters } = {}): Promise<void> {
  const actor = actorOf(ref);
  const kind = KINDS[kindId];
  if (!actor || !kind || !kind.tracked(actor)) return;
  const by = options.count ?? 1;
  const current = budget(actor, kindId);
  const effect = newWindow(actor, kind, current.used + by, { ...current.counters, ...options.counters });
  if (!effect) return;
  // Hook names literal so tools/surface.mjs lists them
  let allowed: boolean | undefined = true;
  if (kindId === "reaction") allowed = await runReactionSpend(actor, effect);
  else if (kindId === "bonus") allowed = await asyncHooksCall("midi-qol.preSetBonusActionUsed", actor, effect);
  if (allowed === false) return;
  await queueActorEffects(actor, async () => {
    await settleEndingWindow(actor, kind);
    // Counted again in the queue: another spend may have landed since
    const now = budget(actor, kindId);
    const changes = windowChanges(actor, kind, now.used + by, { ...now.counters, ...options.counters });
    // @ts-expect-error fvtt-types v14 ActiveEffect
    if (now.window) await now.window.update({ "system.changes": changes }, LEDGER_WRITE);
    else {
      // An expiring window is being removed by core's registry on the active GM: wait rather than race it
      const ended = actor.effects.get(kind.windowId());
      if (ended && expiryDue(ended)) await goneOrTimeout(actor, ended.id!, 2000);
      await deleteEffectIfPresent(actor, kind.windowId());
      const data = effect.toObject();
      foundry.utils.setProperty(data, "system.changes", changes);
      await createEffectWithId(actor, data, LEDGER_WRITE);
    }
  });
  if (kindId === "reaction") await asyncHooksCallAll("midi-qol.setReactionUsed", actor, effect);
  else if (kindId === "bonus") await asyncHooksCallAll("midi-qol.setBonusActionUsed", actor, effect);
}

/**
 * Give one back (MidiQOL.economy.refund; a use undone): the count lowered, the window closed at none
 * @param ref the actor, or a token for its actor
 * @param kindId the budget kind's id
 */
export async function refund(ref: ActorRef, kindId: BudgetKindId): Promise<void> {
  const actor = actorOf(ref);
  const kind = KINDS[kindId];
  if (!actor || !kind) return;
  await queueActorEffects(actor, async () => {
    await settleEndingWindow(actor, kind);
    const now = budget(actor, kindId);
    if (!now.window) return;
    const count = now.used - 1;
    if (count <= 0 && !Object.keys(now.counters).length) await deleteEffectIfPresent(actor, now.window.id);
    // @ts-expect-error fvtt-types v14 ActiveEffect
    else await now.window.update({ "system.changes": windowChanges(actor, kind, Math.max(count, 0), now.counters) }, LEDGER_WRITE);
  });
}

/**
 * Close the kind's window (MidiQOL.economy.reset): a rest, or setReactionUsed(actor, false)
 * @param ref the actor, or a token for its actor
 * @param kindId the budget kind's id
 */
export async function reset(ref: ActorRef, kindId: BudgetKindId): Promise<void> {
  const actor = actorOf(ref);
  const kind = KINDS[kindId];
  if (!actor || !kind) return;
  await queueActorEffects(actor, () => deleteEffectIfPresent(actor, kind.windowId()));
}



const FACADES: Record<BudgetKindId, { label: string, facade: string }> = {
  reaction: { label: "reaction", facade: "MidiQOL.setReactionUsed(actor) / MidiQOL.economy.spend(actor, \"reaction\")" },
  bonus: { label: "bonus action", facade: "MidiQOL.setBonusActionUsed(actor) / MidiQOL.economy.spend(actor, \"bonus\")" },
  action: { label: "turn", facade: "MidiQOL.setActionUsed(actor) / MidiQOL.economy.spend(actor, \"action\")" }
};

/** A window written directly (a macro or module creating the marker, or changing its count) */
function warnDirectWrite(kind: BudgetKindId, verb: string) {
  deprecation(`midi-qol | midi's ${FACADES[kind].label} marker was ${verb} directly: use ${FACADES[kind].facade}, which counts it on the economy ledger and queues the change with the actor's other effect changes`,
    { since: RELEASES.first, until: RELEASES.usedHooks, once: true });
}

function economyChanged(effect: ActiveEffect.Implementation, change: "created" | "updated" | "deleted") {
  const kind = windowKind(effect);
  const actor = effect.parent;
  if (!kind || !(actor instanceof Actor)) return undefined;
  Hooks.callAll("midi-qol.economyChanged", { actor, kind, effect, change });
  return kind;
}

/**
 * Fires `midi-qol.economyChanged` ({ actor, kind, effect, change }) on every client whatever wrote the window; a write
 * not through the ledger is warned about on the client that made it.
 */
export function setupLedgerEvents() {
  // The old hook: midi's handler on the reaction point (a listener returning false keeps the reaction)
  intercept<ReactionSpendPoint>("reaction.spend", "midi-qol.hooks", async context => {
    if (await asyncHooksCall("midi-qol.preSetReactionUsed", context.actor, context.effect) === false) context.cancel();
  }, { priority: USE_ORDER.hooks });
  const byLedger = (options: object) => "midiLedger" in options && options.midiLedger === true;
  Hooks.on("createActiveEffect", (effect, options, userId) => {
    const kind = economyChanged(effect, "created");
    if (kind && userId === game.user?.id && !byLedger(options)) warnDirectWrite(kind, "created");
  });
  Hooks.on("updateActiveEffect", (effect, changed, options, userId) => {
    const kind = economyChanged(effect, "updated");
    if (kind && userId === game.user?.id && !byLedger(options) && foundry.utils.hasProperty(changed, "system.changes")) warnDirectWrite(kind, "changed");
  });
  Hooks.on("deleteActiveEffect", (effect: ActiveEffect.Implementation) => { economyChanged(effect, "deleted"); });
  // Time passing out of combat ends the windows core doesn't expire (reset "rest" / "never"), for the scene's creatures
  Hooks.on("updateWorldTime", (_time: number, delta: number) => {
    if (!(delta > 0) || !game.users?.activeGM?.isSelf) return;
    for (const token of canvas?.scene?.tokens ?? []) {
      const actor = token.actor;
      if (!actor || isInCombat(actor)) continue;
      for (const kind of Object.values(KINDS)) if (actor.effects.get(kind.windowId())?.isTemporary === false) void reset(actor, kind.id);
    }
  });
}

/**
 * Routes the reaction and bonus action status toggles through the ledger: on spends, off closes the window.
 * Undefined (left to core) for other statuses or an untracked kind.
 */
export async function toggleBudgetStatus(actor: Actor.Implementation, statusId: string, active: boolean | undefined): Promise<boolean | undefined> {
  const kind: BudgetKindId | undefined = statusId === "reaction" ? "reaction" : statusId === "bonusaction" ? "bonus" : undefined;
  if (!kind || !isTracked(actor, kind)) return undefined;
  const open = !!budget(actor, kind).window;
  const on = active ?? !open;
  if (on && !open) await spend(actor, kind);
  else if (!on && open) await reset(actor, kind);
  return !!budget(actor, kind).window;
}
