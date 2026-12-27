import { tokenFor } from "../tokenResolver.js";
import type { Workflow } from "../../Workflow.js";
import { collectEntries, keyResponders, registerEvent, runEffectEvent, runEvent, type EventContext } from "./engine.js";
import { raiseCreatureCue } from "../cues.js";
import { intercept, onFact } from "../../api/contracts.js";
import type { ReactionSpendPoint } from "../creaturePoints.js";
import { USE_ORDER } from "../../steps/usePoints.js";
import type { HpChanged } from "../worldFacts.js";
import { effectSourceActor } from "../effectSource.js";


/*
 * The bearer's events. Raised for the creature itself, its items and
 * applied effects (`who: "bearer"` / `"owner"`), and for near entries about it.
 * - droppedToZero, bloodied: its hit points crossed 0 or half (any change, midi's or not: the creature.hp.changed
 *   fact); dies: it gained the dead status; gainsCondition: it gained a status (event.status, once per status an
 *   effect brings: Disengaged for Sentinel; event.effect; the source the creature whose item, activity or
 *   enchantment made the effect). The bearer is the target of each. Raised on the active GM, once; droppedToZero and
 *   bloodied on every client, each rule run by the client responsible for its creature.
 * - attacks, casts: it makes an attack, casts a spell (raised by its use's steps: useEvents); dealsDamage: its use
 *   damaged someone (the target).
 */

/** The event for the actor; `about` its source and target (the bearer is the target of what happens to it) */
async function raise(eventId: string, actor: Actor.Implementation | null | undefined, event: Record<string, unknown>, workflow?: Workflow, mine = false,
  about: Pick<EventContext, "source" | "target"> = { target: tokenFor(actor) ?? undefined }): Promise<void> {
  if (!actor) return;
  const context: EventContext = { actor, event, ...about, ...(workflow ? { workflow } : {}), ...(mine ? { mine } : {}) };
  if (!collectEntries(eventId, context).length) return;
  await runEvent(eventId, context);
}

/** Its hit points crossed 0 or half: from the world's fact, on every client, each running the rules of the creatures it is responsible for */
function onHpChanged({ actorUuid, hp }: Readonly<HpChanged>) {
  const actor = fromUuidSync(actorUuid, { strict: false });
  if (!(actor instanceof Actor) || hp.after === hp.before) return;
  const event = { hp: { before: hp.before, after: hp.after, max: hp.max } };
  if (hp.before > 0 && hp.after <= 0) {
    void raise("droppedToZero", actor, event, undefined, true);
    if (game.user?.isActiveGM) raiseCreatureCue("creature.dropped", tokenFor(actor));
  }
  if (hp.before > hp.max / 2 && hp.after <= hp.max / 2 && hp.after > 0) void raise("bloodied", actor, event, undefined, true);
}

/** The creature an effect is on: its actor, or for an enchantment on an owned item the item's owner */
function effectBearer(effect: ActiveEffect.Implementation): Actor.Implementation | undefined {
  const enchanted = effect.parent instanceof Item && (effect as { isAppliedEnchantment?: boolean }).isAppliedEnchantment ? effect.parent.actor : undefined;
  return (effect.parent instanceof Actor ? effect.parent : enchanted) as Actor.Implementation | undefined;
}

/** The effect ends (deleted, or disabled: DAE's Mark Expired): its own `ended` entries, on the active GM */
function onEffectEnded(effect: ActiveEffect.Implementation, options?: { "expiry-reason"?: string }) {
  if (!game.user?.isActiveGM) return;
  const bearer = effectBearer(effect);
  if (!bearer) return;
  // Why (DAE's expiry reason on the delete), and whether its time ran out rather than something ending it early
  const reason = options?.["expiry-reason"] ?? "";
  // After what the time that ended it brought (its timePassed entries)
  void (passing.get(effect) ?? Promise.resolve()).then(() => runEffectEvent("ended", effect, bearer, { reason, expired: reason.startsWith("duration-expired") }))
    .catch(err => console.warn(`midi-qol | ended entries of ${effect.name}`, err));
}

const passing = new WeakMap<ActiveEffect.Implementation, Promise<unknown>>();

/**
 * World time passed: the `timePassed` entries of the effects that have one (the registry's, no search), on the active
 * GM. event.minutes: the whole minutes of the effect's own time completed by it.
 */
function onTimePassed(time: number, delta: number) {
  if (!(delta > 0) || !game.user?.isActiveGM) return;
  for (const uuid of keyResponders("timePassed") ?? []) {
    const effect = fromUuidSync(uuid, { strict: false });
    const bearer = effect instanceof ActiveEffect && !effect.disabled ? effectBearer(effect) : undefined;
    if (!bearer) continue;
    const { start, duration } = effect as unknown as { start?: { time?: number }, duration: { seconds?: number | null } };
    const from = start?.time ?? time - delta;
    const at = (t: number) => Math.max(0, Math.min(t - from, duration.seconds ?? Infinity));
    const event = { minutes: Math.floor(at(time) / 60) - Math.floor(at(time - delta) / 60) };
    passing.set(effect as ActiveEffect.Implementation, runEffectEvent("timePassed", effect as ActiveEffect.Implementation, bearer, event)
      .catch(err => console.warn(`midi-qol | timePassed entries of ${(effect as ActiveEffect.Implementation).name}`, err)));
  }
}

/** The effect starts (created on a creature, or switched back on): its own `started` entries, on the active GM */
function onEffectStarted(effect: ActiveEffect.Implementation) {
  if (!game.user?.isActiveGM || effect.disabled) return;
  const bearer = effectBearer(effect);
  if (!bearer) return;
  void runEffectEvent("started", effect, bearer).catch(err => console.warn(`midi-qol | started entries of ${effect.name}`, err));
}

const createdAt = (effect: ActiveEffect.Implementation) => effect._stats?.createdTime ?? 0;
/** dnd5e's own effect for a status (its fixed id): DAE adds one mirroring an effect that brings the status (dnd6) */
const isStatusEffect = (effect: ActiveEffect.Implementation, status: string) =>
  !!effect.id && (CONFIG.statusEffects as { id?: string, _id?: string }[]).some(s => s.id === status && s._id === effect.id);

/**
 * Whether the effect brings the status to its creature: none of its other effects had it before this one was made.
 * DAE's status mirror comes in a later operation and brings nothing while another effect has the status; an effect
 * made in the same operation as another with the status (no module does this today) isn't counted as having had it.
 */
function brings(effect: ActiveEffect.Implementation, status: string): boolean {
  const others = (effect.parent as Actor.Implementation).effects.filter(o => o !== effect && !o.disabled && o.statuses.has(status));
  if (isStatusEffect(effect, status)) return !others.length;
  return !others.some(o => createdAt(o) < createdAt(effect));
}

function onCreateEffect(effect: ActiveEffect.Implementation) {
  if (!game.user?.isActiveGM || !(effect.parent instanceof Actor)) return;
  const actor = effect.parent;
  if (effect.statuses.has("dead") && brings(effect, "dead")) void raise("dies", actor, { effect });
  // Each status it brings that no other effect of the creature gave it already
  const source = effectSourceActor(effect);
  for (const status of effect.statuses) if (brings(effect, status))
    void raise("gainsCondition", actor, { effect, status }, undefined, false, { target: tokenFor(actor) ?? undefined, ...(source ? { source } : {}) });
}

/**
 * Whether the creature's rules refuse a condition it is about to be given (gainingCondition: an `abort`). Asked by a
 * use's effects and statuses and by a rule's `effect` action; a condition given any other way is not asked about.
 * @param source the creature giving it
 */
export async function refusesCondition(actor: Actor.Implementation, status: string, source?: Actor.Implementation | null): Promise<boolean> {
  let refused = false;
  const context: EventContext = { actor, target: tokenFor(actor) ?? undefined, ...(source ? { source } : {}), event: { status, cancel: () => { refused = true; } } };
  if (!collectEntries("gainingCondition", context).length) return false;
  await runEvent("gainingCondition", context);
  return refused;
}

/** Whether the rules of an effect that gives the creature the condition refuse its ending (losingCondition: an `abort`) */
export async function keepsCondition(actor: Actor.Implementation, status: string): Promise<boolean> {
  let kept = false;
  for (const effect of actor.effects.filter(e => !e.disabled && e.statuses.has(status)))
    await runEffectEvent("losingCondition", effect, actor, { status, cancel: () => { kept = true; } });
  return kept;
}

/** The effect no longer gives these statuses (deleted, disabled, or stripped of them): each one no other effect gives is lost */
function onStatusesGone(effect: ActiveEffect.Implementation, statuses: Iterable<string>) {
  if (!game.user?.isActiveGM || !(effect.parent instanceof Actor)) return;
  const actor = effect.parent;
  for (const status of statuses) {
    if (actor.effects.some(other => other !== effect && !other.disabled && other.statuses.has(status))) continue;
    void raise("losesCondition", actor, { effect, status });
  }
}

const dealt = new WeakSet<Workflow>();

/** The use damaged a target: the user's dealsDamage, once per use */
export async function raiseDealsDamage(workflow: Workflow, target: TokenDocument.Implementation | undefined): Promise<void> {
  if (dealt.has(workflow)) return;
  dealt.add(workflow);
  await raise("dealsDamage", workflow.actor, {}, workflow, false, target ? { target } : {});
}

export function registerBearerEvents() {
  registerEvent("droppedToZero", { label: "The bearer drops to 0 hit points" });
  registerEvent("bloodied", { label: "The bearer drops to half its hit points or fewer" });
  registerEvent("dies", { label: "The bearer dies (the dead status)" });
  registerEvent("gainsCondition", { label: "The bearer gains a condition or status (event.status)" });
  registerEvent("gainingCondition", { label: "The bearer is about to be given a condition by a use or a rule (event.status; abort: it isn't given)" });
  registerEvent("losesCondition", { label: "The bearer loses a condition or status (event.status): no effect of its own gives it any more" });
  registerEvent("losingCondition", { label: "A rule is about to end a condition this effect gives its bearer (event.status; abort: it isn't ended)" });
  registerEvent("attacks", { label: "The bearer makes an attack" });
  registerEvent("casts", { label: "The bearer casts a spell" });
  registerEvent("dealsDamage", { label: "The bearer's use deals damage" });
  registerEvent("spendingReaction", { label: "The bearer is about to spend its reaction, however (abort: it isn't spent)" });
  intercept<ReactionSpendPoint>("reaction.spend", "midi-qol.rules", async context => {
    await runEvent("spendingReaction", { actor: context.actor, source: context.actor, event: { cancel: () => context.cancel() } });
  }, { priority: USE_ORDER.rules });
  onFact<HpChanged>("creature.hp.changed", "midi-qol.bearerEvents", onHpChanged, { on: "all" });
  Hooks.on("createActiveEffect", effect => { onCreateEffect(effect); onEffectStarted(effect); });
  // The statuses an effect gave before a change that may take them (carried with the update to every client)
  type Had = { midiHadStatuses?: string[] };
  Hooks.on("preUpdateActiveEffect", (effect, changed, options) => {
    if ("statuses" in changed || changed.disabled === true) (options as unknown as Had).midiHadStatuses = effect.disabled ? [] : [...effect.statuses];
  });
  Hooks.on("updateActiveEffect", (effect, _changed, options) => {
    const had = (options as unknown as Had).midiHadStatuses;
    if (had?.length) onStatusesGone(effect, had.filter(status => effect.disabled || !effect.statuses.has(status)));
  });
  Hooks.on("deleteActiveEffect", effect => { if (!effect.disabled) onStatusesGone(effect, effect.statuses); });
  registerEvent("ended", { label: "The effect holding the entry ends (deleted or disabled; event.reason: why, event.expired: its time ran out)" });
  Hooks.on("deleteActiveEffect", (effect, options) => onEffectEnded(effect, options as { "expiry-reason"?: string }));
  registerEvent("timePassed", { label: "World time passes while the effect holding the entry lasts (event.minutes: whole minutes of its time completed)" });
  Hooks.on("updateWorldTime", onTimePassed);
  registerEvent("started", { label: "The effect holding the entry starts (applied, or switched back on)" });
  Hooks.on("updateActiveEffect", (effect, changes) => {
    const disabled = (changes as { disabled?: boolean }).disabled;
    if (disabled === true) onEffectEnded(effect);
    else if (disabled === false) onEffectStarted(effect);
  });
}
