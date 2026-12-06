import { defineFact, dropAbout, factPlacesHeard, onHandlersChanged } from "../api/contracts.js";
import { announcer, type Announcer } from "./announced.js";
import { queryEach, registerMidiQuery } from "./midiQueries.js";
import { systemConcentrationId } from "../../midi-qol.js";
import { calculatedDamage } from "../damage/application.js";
import { responsibleUser } from "./responsible.js";
import { describeUse, isCasting, useRoles, type UseInPlainTerms } from "./useCause.js";
import type { Workflow } from "../Workflow.js";

/*
 * World facts: what happened to a creature or what it did, whoever or whatever caused it (a use, dnd5e's own card, a
 * sheet edit, another module). Each is raised from one place, after it happened, on every client, with a plain
 * payload (uuids and numbers); a handler says which client runs it (MidiQOL.facts.register's `on`):
 *   "gm"     the active GM (the default)
 *   "owner"  the creature's active player owner, else the active GM (lib/responsible.ts)
 *   "user"   the user whose action caused it
 *   "all"    every client
 * so what a fact sets off needn't all be the GM client's work. A handler that writes to a document its client
 * doesn't own still has to ask the GM.
 *
 * Temporary hit points gained are not healing: creature.tempHealed, never creature.healed.
 *
 * A fact known only to the client that did it is passed to the others where something can run for it: each client
 * tells the others which of these facts it has handlers for and where each runs (gm, owner, user, all), and the rules a
 * fact sets off are run by the clients responsible for their creatures, which the sender works out (setFactRuleRecipients).
 * A player's client with handlers placed on the GM is not sent the fact; nothing is built or sent for a fact nobody hears.
 *
 * Hit points come from the actor's update, which every client sees with dnd5e's previous values; concentration
 * starting and ending from its effect being created and deleted, which every client sees too. Damage applied, an
 * attack rolled, an activity used, a concentration save and a death save are known only to the client that did them:
 * it tells the others.
 */

interface About { actorUuid: string, userId: string }

export interface HpChanged extends About {
  hp: { before: number, after: number, max: number };
  temp: { before: number, after: number };
  /** Hit points and temporary hit points together: negative lost, positive gained */
  delta: number;
  /** Through applyDamage: a creature.damaged, creature.healed or creature.tempHealed with the amounts follows */
  applied: boolean;
}
export interface DamageApplied extends About {
  /** As calculated for the creature, before its hit points clamp it (damage at 0 hit points counts) */
  amount: number;
  /** By damage or healing type; empty when hit points were set directly */
  types: Record<string, number>;
  /** Hit points set directly (a sheet, a macro's update, a rest), not applied as damage or healing */
  direct?: boolean;
  /** The chat message the damage came from, if any */
  messageUuid?: string;
}
export interface AttackRolled extends About { itemUuid?: string, activityUuid?: string, total: number }
export interface ActivityUsed extends About { itemUuid: string, activityUuid: string, activityType: string }
export interface SpellCast extends ActivityUsed { level: number }
export interface UseFact extends About, UseInPlainTerms {
  actorUuid: string;
  /** The use's chat card: MidiQOL.Workflow.getWorkflow(messageUuid) gives the use on the client that ran it */
  messageUuid?: string;
  /** Token uuids */
  targets: string[];
  hitTargets: string[];
  failedSaves: string[];
}
export type UseCompleted = UseFact;
export interface UseEnded extends UseFact { aborted: boolean }
export interface UseAttackRolled extends UseFact { attack: { total: number, critical: boolean, fumble: boolean } }
export interface UseDamageRolled extends UseFact { damage: { total: number } }
export interface ConcentrationChanged extends About {
  effectUuid: string;
  /** What is concentrated on: the effect's origin (an activity or an item) */
  originUuid?: string;
}
export interface ConcentrationRolled extends About { dc: number, total: number, success: boolean }
export interface DeathSaveRolled extends About {
  total: number;
  success: boolean;
  critical: boolean;
  fumble: boolean;
  /** As they stand after this save (a save that ends them leaves 0) */
  successes: number;
  failures: number;
  /** What the save decided, if anything: three failures, three successes, or a natural 20 */
  outcome?: "death" | "stable" | "revive";
}

/** Whether a handler placed there runs on that user's client for the payload */
function reaches(place: string, user: User.Implementation | null | undefined, payload: Readonly<About>): boolean {
  if (!user) return false;
  switch (place) {
    case "all": return true;
    case "user": return payload.userId === user.id;
    case "owner": {
      const actor = fromUuidSync(payload.actorUuid, { strict: false });
      return responsibleUser(actor instanceof Actor ? actor : null)?.id === user.id;
    }
    default: return game.users?.activeGM?.id === user.id;
  }
}

const here = (place: string, payload: Readonly<About>): boolean => reaches(place, game.user, payload);

export const PLACES = Object.freeze(["gm", "owner", "user", "all"]);

// What a handler may be narrowed to (`about`): roles read from the payload
const actor = (payload: Readonly<About>) => payload.actorUuid;
const CREATURE = { actor };
const ACTIVITY = { actor, item: (payload: Readonly<{ itemUuid?: string }>) => payload.itemUuid, activity: (payload: Readonly<{ activityUuid?: string }>) => payload.activityUuid };
const USE = { ...useRoles((payload: Readonly<UseFact>) => payload), target: (payload: Readonly<UseFact>) => payload.targets };
const CONCENTRATION = { actor, effect: (payload: Readonly<ConcentrationChanged>) => payload.effectUuid };

export const hpChanged = defineFact<HpChanged>("creature.hp.changed", "A creature's hit points or temporary hit points changed, however (hp and temp before and after, delta)", { here, roles: CREATURE });
export const damaged = defineFact<DamageApplied>("creature.damaged", "A creature took damage (amount, by type when applied as damage; a direct change of hit points has no types)", { here, roles: CREATURE });
export const healed = defineFact<DamageApplied>("creature.healed", "A creature regained hit points (amount, by type when applied as healing; temporary hit points are creature.tempHealed)", { here, roles: CREATURE });
export const tempHealed = defineFact<DamageApplied>("creature.tempHealed", "A creature was given temporary hit points (amount: as applied, kept only when more than it had; as gained when set directly)", { here, roles: CREATURE });
export const attackRolled = defineFact<AttackRolled>("attack.rolled", "A creature rolled an attack, from a use or dnd5e's own card (the item and activity, the roll's total)", { here, roles: ACTIVITY });
export const activityUsed = defineFact<ActivityUsed>("activity.used", "A creature used an activity (the item, the activity and its type)", { here, roles: ACTIVITY });
export const spellCast = defineFact<SpellCast>("spell.cast", "A creature cast a spell: a spell's use it chose, of an activity that spends a slot (not an area's, a tick's or a follow-up's use), with the level it was cast at", { here, roles: ACTIVITY });

const USE_FACT = "who, what with, its card and its targets, those hit and those that failed a save, as known then";
export const useAttackRolled = defineFact<UseAttackRolled>("use.attackRolled", `A use's attack is rolled (the total, critical, fumble): ${USE_FACT}. Raised where the hook midi-qol.AttackRollComplete is called. An attack rolled any way at all, with or without a use, is attack.rolled`, { here, roles: USE });
export const useDamageRolled = defineFact<UseDamageRolled>("use.damageRolled", `A use's damage is rolled (the total): ${USE_FACT}. Raised where the hook midi-qol.DamageRollComplete is called`, { here, roles: USE });
export const useCompleted = defineFact<UseCompleted>("use.completed", `A use finished (not aborted): ${USE_FACT}. Raised where the hook midi-qol.RollComplete is called`, { here, roles: USE });
export const useEnded = defineFact<UseEnded>("use.ended", `A use is over, however it ended (aborted says which): ${USE_FACT}. The last thing raised about a use: once handlers narrowed to it that haven't run are dropped after it`, { here, roles: USE, ends: payload => payload.ids ?? [] });
export const concentrationStarted = defineFact<ConcentrationChanged>("concentration.started", "A creature started concentrating (its concentration effect and what it concentrates on)", { here, roles: CONCENTRATION });
export const concentrationEnded = defineFact<ConcentrationChanged>("concentration.ended", "A creature's concentration ended, however: a failed save, 0 hit points, its duration, another spell, the effect deleted", { here, roles: CONCENTRATION });
export const concentrationRolled = defineFact<ConcentrationRolled>("concentration.rolled", "A creature rolled a save to keep concentrating (the DC, the total, whether it kept it)", { here, roles: CREATURE });
export const deathSaveRolled = defineFact<DeathSaveRolled>("deathSave.rolled", "A creature rolled a death save (the total, successes and failures after it, and the outcome if it decided anything)", { here, roles: CREATURE });

const relayed = { "use.ended": useEnded, "use.attackRolled": useAttackRolled, "use.damageRolled": useDamageRolled, "use.completed": useCompleted, "concentration.rolled": concentrationRolled, "deathSave.rolled": deathSaveRolled, "creature.damaged": damaged, "creature.healed": healed, "creature.tempHealed": tempHealed, "attack.rolled": attackRolled, "activity.used": activityUsed, "spell.cast": spellCast };
type Relayed = keyof typeof relayed;

/** The relayed facts each client hears, as `id@place` (lib/announced.ts) */
let hearers: Announcer | undefined;
const WORLD_FACT = "midiWorldFact";

/** The rules' handler (left out of what a client announces) and the clients that run the rules a fact sets off */
let rules: { handler: string, recipients: (id: string, payload: Readonly<About>) => User.Implementation[] } | undefined;
/**
 * The rules engine's handler of rule events on facts, and who runs the rules a fact sets off (the clients responsible
 * for their creatures): such a fact is sent to those clients, not to every client with the handler
 */
export function setFactRuleRecipients(handler: string, recipients: (id: string, payload: Readonly<About>) => User.Implementation[]) {
  rules = { handler, recipients };
  hearers?.announce();
}

const USE_FACTS = ["use.attackRolled", "use.damageRolled", "use.completed", "use.ended"] as const;

/**
 * The other clients a relayed fact goes to: those where a handler of it runs for this payload, and those that run the
 * rules it sets off. A use's end also goes to every client with a handler of any of a use's facts, so what waits there
 * on that use is dropped.
 */
function others(id: Relayed, payload: Readonly<About>): User.Implementation[] {
  const to = new Set<User.Implementation>();
  for (const place of PLACES)
    for (const user of hearers?.hearing(`${id}@${place}`) ?? []) if (reaches(place, user, payload)) to.add(user);
  if (id === "use.ended")
    for (const fact of USE_FACTS) for (const place of PLACES) for (const user of hearers?.hearing(`${fact}@${place}`) ?? []) to.add(user);
  for (const user of rules?.recipients(id, payload) ?? []) if (!user.isSelf) to.add(user);
  return [...to];
}

/** Whether a relayed fact is worth raising: something hears it here or may on another client. A use's end always is: it ends what waits on the use */
const wanted = (id: Relayed) => id === "use.ended" || relayed[id].heard || PLACES.some(place => (hearers?.hearing(`${id}@${place}`).length ?? 0) > 0);

/** Raise here, and on the other clients it goes to (a user query to each) */
function tell<K extends Relayed>(id: K, payload: Parameters<typeof relayed[K]["raise"]>[0]) {
  (relayed[id] as { raise(p: typeof payload): void }).raise(payload);
  const to = others(id, payload as About);
  if (to.length) queryEach(to, WORLD_FACT, id, payload);
}

/** Another client's fact */
export function receiveWorldFact(id: string, payload: About) {
  const fact = (relayed as Record<string, { raise(p: About): void } | undefined>)[id];
  if (fact && typeof payload?.actorUuid === "string") fact.raise(payload);
}

export const DAMAGE_APPLIED_OPTION = "midiDamageApplied";
const TEMP_HP = "temphp";

function onUpdateActor(actor: Actor.Implementation, changes: object, options: Actor.Database.OnUpdateOptions, userId: string) {
  // @ts-expect-error no dnd5e-types: dnd5e's _preUpdate keeps the previous hp in the options
  const before = options.dnd5e?.hp as { value?: number, temp?: number } | undefined;
  if (before?.value === undefined || foundry.utils.getProperty(changes, "system.attributes.hp") === undefined) return;
  // @ts-expect-error no dnd5e-types
  const hp = actor.system.attributes?.hp as { value: number, max: number, temp?: number, effectiveMax?: number } | undefined;
  if (!hp || !actor.uuid) return;
  const temp = { before: before.temp ?? 0, after: hp.temp ?? 0 };
  const delta = (hp.value - before.value) + (temp.after - temp.before);
  if (!delta && hp.value === before.value) return;
  const applied = !!(options as Record<string, unknown>)[DAMAGE_APPLIED_OPTION];
  const about = { actorUuid: actor.uuid, userId };
  hpChanged.raise({ ...about, hp: { before: before.value, after: hp.value, max: hp.effectiveMax ?? hp.max }, temp, delta, applied });
  if (applied) return;
  // Set directly (a sheet, a macro's update): the damage, healing or temporary hit points nothing else will report
  const gained = hp.value - before.value;
  const tempGained = temp.after - temp.before;
  if (delta < 0) damaged.raise({ ...about, amount: -delta, types: {}, direct: true });
  else if (gained > 0) healed.raise({ ...about, amount: gained, types: {}, direct: true });
  if (delta >= 0 && tempGained > 0) tempHealed.raise({ ...about, amount: tempGained, types: {}, direct: true });
}

function onApplyDamage(actor: Actor.Implementation, amount: number, options: object) {
  if (!actor?.uuid || !game.user?.id) return;
  const byType = calculatedDamage(options);
  const types: Record<string, number> = {};
  for (const [type, value] of byType) if (type !== TEMP_HP) types[type] = Math.abs(value);
  const temp = Math.abs(byType.get(TEMP_HP) ?? 0);
  if (!amount && !temp) return;
  const message = (options as { originatingMessage?: { uuid?: string } }).originatingMessage?.uuid;
  const about = { actorUuid: actor.uuid, userId: game.user.id, ...(message ? { messageUuid: message } : {}) };
  if (amount) tell(amount > 0 ? "creature.damaged" : "creature.healed", { ...about, amount: Math.abs(amount), types });
  // dnd5e's amount leaves temporary hit points out: theirs is its own fact
  if (temp) tell("creature.tempHealed", { ...about, amount: temp, types: { [TEMP_HP]: temp } });
}

interface UsedActivity { uuid?: string, type?: string, actor?: Actor.Implementation | null, item?: { uuid?: string | null, type: string, system: object } }

function onRollAttack(rolls: { total?: number }[], data: { subject?: UsedActivity | null }) {
  const activity = data?.subject;
  const actor = activity?.actor;
  if (!activity || !actor?.uuid || !game.user?.id) return;
  tell("attack.rolled", { actorUuid: actor.uuid, userId: game.user.id, itemUuid: activity.item?.uuid ?? undefined, activityUuid: activity.uuid, total: rolls?.[0]?.total ?? 0 });
}

/** Whether the use casts the spell: as the `casts` event says (lib/useCause.ts); a use midi has no workflow for, by its slot */
function casts(activity: UsedActivity, usage: { workflow?: Workflow }): boolean {
  if (usage?.workflow) return isCasting(usage.workflow);
  return (activity as { consumption?: { spellSlot?: boolean } }).consumption?.spellSlot !== false;
}

function onUseActivity(activity: UsedActivity, usage: { scaling?: number | false, spell?: { slot?: string }, workflow?: Workflow }) {
  const actor = activity?.actor;
  const item = activity?.item;
  if (!actor?.uuid || !item?.uuid || !activity.uuid || !game.user?.id) return;
  const used = { actorUuid: actor.uuid, userId: game.user.id, itemUuid: item.uuid, activityUuid: activity.uuid, activityType: activity.type ?? "" };
  tell("activity.used", used);
  if (item.type !== "spell" || !casts(activity, usage)) return;
  const base = Number((item.system as { level?: number }).level ?? 0);
  tell("spell.cast", { ...used, level: base + (Number(usage?.scaling) || 0) });
}

/** A use's attack rolled, its damage rolled, the use finished, or the use over: raised by the step, after the hook of the same place */
export function raiseUseFact(id: "use.attackRolled" | "use.damageRolled" | "use.completed" | "use.ended", workflow: Workflow): void {
  const actorUuid = workflow.actor?.uuid;
  if (!actorUuid || !game.user?.id || !wanted(id)) return;
  const uuids = (set: { documents?: TokenDocument.Implementation[] } | undefined) => (set?.documents ?? []).map(token => token.uuid).filter((uuid): uuid is string => !!uuid);
  const use: UseFact = {
    ...describeUse(workflow), actorUuid, userId: game.user.id,
    targets: uuids(workflow.targets), hitTargets: uuids(workflow.hitTargets), failedSaves: uuids(workflow.failedSaves),
    ...(workflow.itemCardUuid ? { messageUuid: workflow.itemCardUuid } : {})
  };
  if (id === "use.attackRolled") tell(id, { ...use, attack: { total: workflow.attackRoll?.total ?? 0, critical: !!workflow.isCritical, fumble: !!workflow.isFumble } });
  else if (id === "use.damageRolled") tell(id, { ...use, damage: { total: workflow.damageRoll?.total ?? 0 } });
  else if (id === "use.ended") tell(id, { ...use, aborted: !!workflow.aborted });
  else tell(id, use);
}

function onConcentrationEffect(fact: typeof concentrationStarted, effect: ActiveEffect.Implementation, userId: string) {
  if (!fact.heard || !effect.statuses.has(systemConcentrationId)) return;
  const actor = effect.parent;
  if (!(actor instanceof Actor) || !actor.uuid || !effect.uuid) return;
  fact.raise({ actorUuid: actor.uuid, userId, effectUuid: effect.uuid, ...(effect.origin ? { originUuid: effect.origin } : {}) });
}

function onRollConcentration(rolls: Roll[], data: { subject?: Actor.Implementation }) {
  const actor = data?.subject;
  const all = (rolls instanceof Roll ? [rolls] : rolls ?? []) as (Roll & { isFailure?: boolean })[];
  const roll = all[0];
  if (!(actor instanceof Actor) || !actor.uuid || !roll || !game.user?.id) return;
  tell("concentration.rolled", { actorUuid: actor.uuid, userId: game.user.id, dc: Number((roll.options as { target?: number }).target ?? 10), total: roll.total ?? 0, success: !all.some(r => r.isFailure) });
}

function onRollDeathSave(rolls: Roll[], data: { outcome?: "death" | "stable" | "revive" | null, updates?: object, subject?: Actor.Implementation }) {
  const actor = data?.subject;
  const roll = (rolls instanceof Roll ? [rolls] : rolls)?.[0] as (Roll & { isCritical?: boolean, isFumble?: boolean }) | undefined;
  if (!(actor instanceof Actor) || !actor.uuid || !roll || !game.user?.id) return;
  // @ts-expect-error no dnd5e-types
  const death = actor.system.attributes?.death as { success?: number, failure?: number } | undefined;
  const after = (key: "success" | "failure") => Number((data.updates as Record<string, unknown> | undefined)?.[`system.attributes.death.${key}`] ?? death?.[key] ?? 0);
  const total = roll.total ?? 0;
  const critical = !!roll.isCritical, fumble = !critical && !!roll.isFumble;
  tell("deathSave.rolled", {
    actorUuid: actor.uuid, userId: game.user.id, total, critical, fumble,
    success: total >= Number((roll.options as { target?: number }).target ?? 10),
    successes: after("success"), failures: after("failure"), ...(data.outcome ? { outcome: data.outcome } : {})
  });
}

export function registerWorldFacts() {
  registerMidiQuery(WORLD_FACT, receiveWorldFact);
  const mine = announcer("factListeners", () => factPlacesHeard(new Set(rules ? [rules.handler] : [])).filter(key => key.split("@")[0] in relayed));
  hearers = mine;
  onHandlersChanged(kind => { if (kind === "fact") mine.announce(); });
  Hooks.on("createActiveEffect", (effect, options, userId) => onConcentrationEffect(concentrationStarted, effect, userId));
  Hooks.on("deleteActiveEffect", (effect, options, userId) => onConcentrationEffect(concentrationEnded, effect, userId));
  Hooks.on("dnd5e.rollConcentration", (rolls, data) => onRollConcentration(rolls, data));
  Hooks.on("dnd5e.rollDeathSave", (rolls, data) => { onRollDeathSave(rolls, data); });
  Hooks.on("updateActor", (actor, changes, options, userId) => onUpdateActor(actor, changes, options, userId));
  Hooks.on("dnd5e.applyDamage", (actor, amount, options) => onApplyDamage(actor, Number(amount), options));
  Hooks.on("dnd5e.rollAttack", (rolls, data) => onRollAttack(rolls, data as { subject?: UsedActivity | null }));
  Hooks.on("dnd5e.postUseActivity", (activity, usage) => { onUseActivity(activity as UsedActivity, usage as { scaling?: number | false, workflow?: Workflow }); return true; });
  // A once handler narrowed to a document that is deleted can't run: dropped. Registered last, so a fact raised from
  // the same deletion (concentration.ended, about its effect) reaches the handler first
  for (const hook of ["deleteActor", "deleteItem", "deleteActiveEffect", "deleteToken"] as const)
    Hooks.on(hook, (document: { uuid?: string | null }) => { if (document.uuid) dropAbout(document.uuid); });
}
