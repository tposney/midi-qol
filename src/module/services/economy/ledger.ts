import { MODULE_ID, getStaticID, i18n } from "../../../midi-qol.js";
import { enforceLevel } from "./enforce.js";
import { configSettings } from "../../settings.js";
import { runReactionSpend, type ReactionSpendPoint } from "../../lib/creaturePoints.js";
import { intercept } from "../../api/contracts.js";
import { USE_ORDER } from "../../steps/usePoints.js";
import { deprecation, RELEASES } from "../../lib/compatLine.js";
import { asyncHooksCall, asyncHooksCallAll, deleteEffectIfPresent, getBonusActionEffect, getReactionEffect, queueActorEffects } from "../../utils.js";

/*
 * The action economy ledger: a budget kind's spends in a window are a stamp on the creature's combatant
 * (`flags.midi-qol.economy.<kind>`: the count, the window's counters, and when the window opened). A stamp is read
 * against the combat as it stands: it counts until its creature's next turn starts (reset `eachTurn`: for the turn it
 * was made in; `rest` / `never`: for the combat). Nothing ends a window, so a spend never meets one that is ending and
 * nothing is waited for; the stamp goes with its combatant. Outside a running combat nothing is tracked.
 * Budgets are actor flags set by effects (`reactionsMax`, `reactionsReset`). The reaction and bonus action markers
 * (token icon, token HUD entry) are drawn from the stamp. Writes go through the actor's effect queue so spends on one
 * actor never race on a client.
 * Modules add kinds with MidiQOL.economy.registerKind (flags `<id>Max` / `<id>Reset`).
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
  /** The status whose token icon and HUD entry show a spend of it (the reaction and bonus action markers) */
  marker?: string;
  flags: { exhausted: string, used: string, max: string, round: string, reset: string };
  /** Tracked for this actor: the enforce setting (all, display only, this actor type); the action always */
  tracked: (actor: Actor.Implementation) => boolean;
}


const bySetting = (setting: () => string) => (actor: Actor.Implementation) => enforceLevel(setting(), actor) !== "off";

const KINDS: Record<string, BudgetKind> = {
  // The turn's window (action, attacksLeft, leveledSpell): no token icon or HUD toggle
  action: {
    id: "action", label: "DND5E.Action",
    flags: { exhausted: "action", used: "actionsUsed", max: "actionsMax", round: "actionCombatRound", reset: "actionsReset" },
    tracked: () => true
  },
  reaction: {
    id: "reaction", label: "DND5E.Reaction", img: "modules/midi-qol/icons/reaction.svg", marker: "reaction",
    flags: { exhausted: "reaction", used: "reactionsUsed", max: "reactionsMax", round: "reactionCombatRound", reset: "reactionsReset" },
    tracked: bySetting(() => configSettings.enforceReactions)
  },
  bonus: {
    id: "bonus", label: "DND5E.BonusAction", img: "modules/midi-qol/icons/bonus-action.svg", marker: "bonusaction",
    flags: { exhausted: "bonus", used: "bonusActionsUsed", max: "bonusActionsMax", round: "bonusActionCombatRound", reset: "bonusActionsReset" },
    tracked: bySetting(() => configSettings.enforceBonusActions)
  }
};

/** What a module gives to add a budget kind */
export interface BudgetKindDefinition {
  /** A short id: its stamp and its flags are named after it */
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
    id, label: definition.label, img: definition.img, defaultMax: definition.max,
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
  /** A window is open: the kind was spent, or a counter set, and its window hasn't ended */
  open: boolean;
  /** The window's counters (the turn window's attacksLeft, leveledSpell...) */
  counters: WindowCounters;
  /** Attacks granted on the window (Flurry of Blows, the Light property's extra attack) */
  grants: WindowGrant[];
}

/** `count` attacks granted on a kind's window, usable by attacks `filter` allows, each spending `spends` (none: already paid) */
export interface WindowGrant {
  filter: string;
  spends?: BudgetKindId;
  count: number;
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

function numberOf(value: unknown, fallback: number): number {
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

/** Is the kind tracked for this actor */
export function isTracked(ref: ActorRef, kindId: BudgetKindId): boolean {
  const actor = actorOf(ref);
  return !!actor && !!KINDS[kindId]?.tracked(actor);
}

/**
 * A kind's window: its count, counters and granted attacks, the round and turn it opened in, and whether that was on
 * or after its creature's own turn that round. (Counter names have no dots: an update would read them as paths.)
 */
interface Stamp {
  used: number;
  counters: WindowCounters;
  grants?: WindowGrant[];
  round: number;
  turn: number;
  after: boolean;
  /** The actor's rests when it opened: a later rest ends it */
  rests?: number;
}

function isStamp(value: unknown): value is Stamp {
  return isRecord(value) && typeof value.used === "number" && typeof value.round === "number" && isRecord(value.counters);
}

function isStoredActor(actor: Actor.Implementation): actor is Actor.Stored {
  return actor.id !== null;
}

/** How many rests the actor has finished in a combat (noteRest) */
function restsOf(actor: Actor.Implementation | null | undefined): number {
  return numberOf(foundry.utils.getProperty(actor ?? {}, `flags.${MODULE_ID}.economy.rests`), 0);
}

/**
 * A rest gives every window back (dnd5e.preRestCompleted): its count goes in dnd5e's own rest update, so the rest a
 * caller awaits includes it, and nothing is written to a combatant that may be gone by then
 */
export function noteRest(actor: Actor.Implementation, updateData: Record<string, unknown>) {
  if (!combatantsOf(actor).length) return;
  updateData[`flags.${MODULE_ID}.economy.rests`] = restsOf(actor) + 1;
}

/** The actor's combatants in the running combat: none outside one */
function combatantsOf(actor: Actor.Implementation): Combatant.Implementation[] {
  const combat = game.combat;
  return combat?.started && isStoredActor(actor) ? combat.getCombatantsByActor(actor) : [];
}

/** The combatant's place in its combat's turn order */
function turnOf(combatant: Combatant.Implementation): number {
  return combatant.combat?.turns.findIndex(c => c.id === combatant.id) ?? -1;
}

/** The combatant's window of a kind, while it lasts: until its own next turn starts, or by the actor's reset flag */
function stampOf(combatant: Combatant.Implementation, kind: BudgetKind, reset: unknown): Stamp | undefined {
  const combat = combatant.combat;
  const stamp: unknown = foundry.utils.getProperty(combatant, `flags.${MODULE_ID}.economy.${kind.id}`);
  if (!combat || !isStamp(stamp) || (stamp.rests ?? 0) !== restsOf(combatant.actor)) return undefined;
  if (reset === "rest" || reset === "never") return stamp;
  const turn = combat.turn ?? 0;
  if (reset === "eachTurn") return combat.round === stamp.round && turn === stamp.turn ? stamp : undefined;
  // A combat stepped back to before the window opened has no window yet
  if (stamp.round > combat.round) return undefined;
  const ends = stamp.after ? stamp.round + 1 : stamp.round;
  return combat.round < ends || (combat.round === ends && turn < turnOf(combatant)) ? stamp : undefined;
}

/** The actor's open window of a kind (a linked actor with several combatants: the most spent) */
function openStamp(actor: Actor.Implementation, kind: BudgetKind): Stamp | undefined {
  const reset = actionFlags(actor)[kind.flags.reset];
  let open: Stamp | undefined;
  for (const combatant of combatantsOf(actor)) {
    const stamp = stampOf(combatant, kind, reset);
    if (stamp && (!open || stamp.used > open.used)) open = stamp;
  }
  return open;
}


/**
 * The count and counters written to the actor's combatants: an open window keeps when it opened, else one opens now.
 * (No options object kept between writes: core records the combat's turn on a combatant update's options.)
 */
async function writeStamp(actor: Actor.Implementation, kind: BudgetKind, used: number, counters: WindowCounters, grants: WindowGrant[]) {
  const reset = actionFlags(actor)[kind.flags.reset];
  for (const combatant of combatantsOf(actor)) {
    const combat = combatant.combat;
    if (!combat) continue;
    const turn = combat.turn ?? 0;
    const open = stampOf(combatant, kind, reset);
    const stamp: Stamp = { used, counters, grants, round: open?.round ?? combat.round, turn: open?.turn ?? turn, after: open?.after ?? turn >= turnOf(combatant), rests: restsOf(actor) };
    await combatant.update({ flags: { [MODULE_ID]: { economy: { [kind.id]: new foundry.data.operators.ForcedReplacement(stamp) } } } });
  }
}

async function clearStamp(actor: Actor.Implementation, kind: BudgetKind) {
  for (const combatant of combatantsOf(actor)) {
    if (!foundry.utils.hasProperty(combatant, `flags.${MODULE_ID}.economy.${kind.id}`)) continue;
    await combatant.update({ flags: { [MODULE_ID]: { economy: { [kind.id]: new foundry.data.operators.ForcedDeletion() } } } });
  }
}

/** The actor's windows as stored on each of its combatants (for undo): the combatant's uuid to its stamps */
export type LedgerSnapshot = Record<string, Record<string, unknown>>;

export function ledgerSnapshot(actor: Actor.Implementation | null | undefined): LedgerSnapshot {
  const snapshot: LedgerSnapshot = {};
  if (!actor) return snapshot;
  for (const combatant of combatantsOf(actor)) {
    const stamps: unknown = foundry.utils.getProperty(combatant._source, `flags.${MODULE_ID}.economy`);
    if (combatant.uuid) snapshot[combatant.uuid] = isRecord(stamps) ? foundry.utils.deepClone(stamps) : {};
  }
  return snapshot;
}

/** The windows put back as they were snapshotted (an undo): a combatant snapshotted with none has its windows removed */
export async function restoreLedger(snapshot: LedgerSnapshot | undefined) {
  for (const [uuid, stamps] of Object.entries(snapshot ?? {})) {
    const combatant = fromUuidSync(uuid, { strict: false });
    if (!(combatant instanceof Combatant)) continue;
    const now: unknown = foundry.utils.getProperty(combatant._source, `flags.${MODULE_ID}.economy`);
    if (foundry.utils.equals(isRecord(now) ? now : {}, stamps)) continue;
    await combatant.update({ flags: { [MODULE_ID]: { economy: new foundry.data.operators.ForcedReplacement(stamps) } } });
  }
}

/**
 * A kind's budget for an actor (or a token's actor)
 * @param ref the actor, or a token for its actor
 * @param kindId the budget kind's id
 */
export function budget(ref: ActorRef, kindId: BudgetKindId): BudgetState {
  const actor = actorOf(ref);
  const kind = KINDS[kindId];
  if (!actor || !kind) return { used: 0, max: 1, exhausted: false, open: false, counters: {}, grants: [] };
  const stamp = openStamp(actor, kind);
  const used = stamp?.used ?? 0;
  const max = numberOf(actionFlags(actor)[kind.flags.max], kind.defaultMax ?? 1);
  // A Bonus Action is taken on your own turn (2024 Rules Glossary): a combatant has none on another's
  const offTurn = kindId === "bonus" && !!game.combat?.started && game.combat.combatant?.actor !== actor && game.combat.combatants.some(c => c.actor === actor);
  return { used, max, exhausted: used >= max || offTurn, open: !!stamp, counters: { ...stamp?.counters }, grants: (stamp?.grants ?? []).map(g => ({ ...g })) };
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

/**
 * What the reaction and bonus action hooks are given: the marker as it was when it was an effect on the actor (its
 * status, and the count in its changes). Never saved.
 */
function hookEffect(actor: Actor.Implementation, kind: BudgetKind, count: number, counters: WindowCounters): ActiveEffect.Implementation | undefined {
  const template = kind.id === "reaction" ? getReactionEffect() : kind.id === "bonus" ? getBonusActionEffect() : undefined;
  const effect = template?.clone({}, { keepId: true });
  if (!effect) return undefined;
  const max = numberOf(actionFlags(actor)[kind.flags.max], kind.defaultMax ?? 1);
  const changes = [
    { key: `flags.${MODULE_ID}.actions.${kind.flags.exhausted}`, type: "override", value: String(count >= max) },
    { key: `flags.${MODULE_ID}.actions.${kind.flags.used}`, type: "override", value: String(count) },
    { key: `flags.${MODULE_ID}.actions.${kind.flags.round}`, type: "override", value: String(game.combat?.round ?? false) },
    ...Object.entries(counters).map(([name, value]) => ({ key: `flags.${MODULE_ID}.actions.${name}`, type: "override", value: String(value) }))
  ];
  // @ts-expect-error fvtt-types v14 ActiveEffect
  effect.updateSource({ origin: actor.uuid, "system.changes": changes });
  return effect;
}

/**
 * Spends a kind (MidiQOL.economy.spend): opens the window or raises its count; `count` 0 only sets `counters`.
 * The reaction and bonus action pre hooks may cancel (they get the marker as it would be). Nothing outside a combat.
 * @param ref the actor, or a token for its actor
 * @param kindId the budget kind's id
 * @param options `count`: how many are spent (default 1); `counters`: the window's counters to set; `grants`: the
 * window's granted attacks, in place of those it has
 */
export async function spend(ref: ActorRef, kindId: BudgetKindId, options: { count?: number, counters?: WindowCounters, grants?: WindowGrant[] } = {}): Promise<void> {
  const actor = actorOf(ref);
  const kind = KINDS[kindId];
  if (!actor || !kind || !kind.tracked(actor) || !combatantsOf(actor).length) return;
  const by = options.count ?? 1;
  const current = budget(actor, kindId);
  const effect = hookEffect(actor, kind, current.used + by, { ...current.counters, ...options.counters });
  // Hook names literal so tools/surface.mjs lists them
  let allowed: boolean | undefined = true;
  if (kindId === "reaction" && effect) allowed = await runReactionSpend(actor, effect);
  else if (kindId === "bonus" && effect) allowed = await asyncHooksCall("midi-qol.preSetBonusActionUsed", actor, effect);
  if (allowed === false) return;
  await charge(actor, kind, by, options.counters, options.grants);
  if (kindId === "reaction" && effect) await asyncHooksCallAll("midi-qol.setReactionUsed", actor, effect);
  else if (kindId === "bonus" && effect) await asyncHooksCallAll("midi-qol.setBonusActionUsed", actor, effect);
}

/** The count raised, the counters and grants set, counted in the actor's queue: another spend may have landed since */
function charge(actor: Actor.Implementation, kind: BudgetKind, by: number, counters: WindowCounters = {}, grants?: WindowGrant[]): Promise<void> {
  return queueActorEffects(actor, async () => {
    const now = budget(actor, kind.id);
    await writeStamp(actor, kind, now.used + by, { ...now.counters, ...counters }, grants ?? now.grants);
  });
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
    const now = budget(actor, kindId);
    if (!now.open) return;
    const count = now.used - 1;
    if (count <= 0 && !Object.keys(now.counters).length && !now.grants.length) await clearStamp(actor, kind);
    else await writeStamp(actor, kind, Math.max(count, 0), now.counters, now.grants);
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
  await queueActorEffects(actor, () => clearStamp(actor, kind));
}

/**
 * The reaction and bonus action status toggles (token HUD, toggleStatusEffect): on spends one, whatever the enforce
 * setting, off closes the window. Nothing to mark outside a combat (false). Undefined (left to core) for other statuses.
 */
export async function toggleBudgetStatus(actor: Actor.Implementation, statusId: string, active: boolean | undefined): Promise<boolean | undefined> {
  const kind = Object.values(KINDS).find(k => k.marker === statusId);
  if (!kind) return undefined;
  if (!combatantsOf(actor).length) return false;
  const open = budget(actor, kind.id).used > 0;
  const on = active ?? !open;
  if (on && !open) await charge(actor, kind, 1);
  else if (!on && open) await reset(actor, kind.id);
  return budget(actor, kind.id).used > 0;
}

/** The markers shown for a creature (token icons, its combat tracker row): its spent reaction and bonus action */
export function markerIcons(actor: Actor.Implementation | null | undefined): { img: string, name: string }[] {
  if (!actor || !combatantsOf(actor).length) return [];
  return Object.values(KINDS).filter(kind => kind.marker && kind.img && budget(actor, kind.id).used > 0)
    .map(kind => ({ img: kind.img ?? "", name: CONFIG.statusEffects.find(status => status.id === kind.marker)?.name ?? i18n(kind.label) }));
}

/** Each marker's status and whether it is spent; undefined for a creature in no running combat, where there is nothing to mark */
export function markerStates(actor: Actor.Implementation | null | undefined): { status: string, spent: boolean | undefined }[] {
  const inCombat = !!actor && combatantsOf(actor).length > 0;
  return Object.values(KINDS).filter(kind => kind.marker)
    .map(kind => ({ status: kind.marker as string, spent: inCombat ? budget(actor!, kind.id).used > 0 : undefined }));
}

/**
 * `flags.midi-qol.actions.<name>` as the markers' changes used to set them (reactionsUsed, reaction...), read from the
 * ledger when asked for: hidden from copies of the flags, and deprecated for MidiQOL.economy.budget.
 */
export function defineLegacyActionFlags(actor: Actor.Implementation) {
  const midiFlags: unknown = actor.flags[MODULE_ID];
  if (!isRecord(midiFlags)) return;
  const actions = isRecord(midiFlags.actions) ? midiFlags.actions : (midiFlags.actions = {});
  if (!isRecord(actions)) return;
  for (const id of ["action", "bonus", "reaction"]) {
    const kind = KINDS[id];
    const define = (name: string, value: () => unknown) => Object.defineProperty(actions, name, { enumerable: false, configurable: true,
      get: () => {
        deprecation(`midi-qol | flags.midi-qol.actions.${name} is deprecated: use MidiQOL.economy.budget(actor, "${id}") (used, exhausted) or MidiQOL.hasUsed${id === "bonus" ? "BonusAction" : id === "action" ? "Action" : "Reaction"}(actor)`,
          { since: RELEASES.first, until: RELEASES.usedHooks, once: true });
        return value();
      },
      // An effect or a macro that sets it sets a plain value in its place
      set: (given: unknown) => { Object.defineProperty(actions, name, { value: given, writable: true, enumerable: true, configurable: true }); } });
    define(kind.flags.used, () => budget(actor, id).used);
    define(kind.flags.exhausted, () => budget(actor, id).exhausted);
  }
}

/** The kind whose marker `effect` was when the markers were effects on the actor (dnd5ereaction000...) */
function legacyWindowKind(effect: ActiveEffect.Implementation): BudgetKind | undefined {
  const ids: Record<string, string> = { [getStaticID("reaction")]: "reaction", [getStaticID("bonusaction")]: "bonus", [getStaticID("turn")]: "action" };
  return effect.id ? KINDS[ids[effect.id]] : undefined;
}

function redrawMarkers(combatant: Combatant.Implementation) {
  combatant.token?.object?.renderFlags.set({ redrawEffects: true });
}

/**
 * `midi-qol.economyChanged` ({ actor, kind, combatant }) on every client when a window is written; the token's markers
 * redrawn then and when the combat moves on (a window ends with no write; core redraws the tracker at both). A marker effect made directly (a macro, a module)
 * is counted on the ledger in its place.
 */
export function setupLedgerEvents() {
  // The old hook: midi's handler on the reaction point (a listener returning false keeps the reaction)
  intercept<ReactionSpendPoint>("reaction.spend", "midi-qol.hooks", async context => {
    if (await asyncHooksCall("midi-qol.preSetReactionUsed", context.actor, context.effect) === false) context.cancel();
  }, { priority: USE_ORDER.hooks });
  Hooks.on("updateCombatant", (combatant: Combatant.Implementation, changed: object) => {
    const written: unknown = foundry.utils.getProperty(changed, `flags.${MODULE_ID}.economy`);
    if (!isRecord(written)) return;
    redrawMarkers(combatant);
    if (combatant.actor) for (const kind of Object.keys(written)) Hooks.callAll("midi-qol.economyChanged", { actor: combatant.actor, kind, combatant });
  });
  // A rest (noteRest): every window of the actor's ends
  Hooks.on("updateActor", (actor: Actor.Implementation, changed: object) => {
    if (!foundry.utils.hasProperty(changed, `flags.${MODULE_ID}.economy.rests`)) return;
    for (const combatant of combatantsOf(actor)) {
      redrawMarkers(combatant);
      for (const kind of Object.keys(KINDS)) Hooks.callAll("midi-qol.economyChanged", { actor, kind, combatant });
    }
  });
  const redrawAll = (combat: Combat.Implementation) => { for (const combatant of combat.combatants) redrawMarkers(combatant); };
  Hooks.on("updateCombat", (combat: Combat.Implementation, changed: object) => {
    if ("round" in changed || "turn" in changed || "active" in changed) redrawAll(combat);
  });
  Hooks.on("deleteCombat", redrawAll);
  Hooks.on("deleteCombatant", redrawMarkers);
  Hooks.on("createActiveEffect", (effect: ActiveEffect.Implementation, _options: object, userId: string) => {
    const kind = legacyWindowKind(effect);
    const actor = effect.parent;
    if (!kind || !(actor instanceof Actor) || userId !== game.user?.id) return;
    deprecation(`midi-qol | midi's ${kind.id} marker was created as an effect: use MidiQOL.economy.spend(actor, "${kind.id}"), which counts it on the creature's combatant; the effect is removed`,
      { since: RELEASES.first, until: RELEASES.usedHooks, once: true });
    void queueActorEffects(actor, () => deleteEffectIfPresent(actor, effect.id)).then(() => spend(actor, kind.id));
  });
}
