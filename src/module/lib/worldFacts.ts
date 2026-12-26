import { defineOwnFact, dropAbout } from "../api/contracts.js";
import { systemConcentrationId } from "../../midi-qol.js";
import { calculatedDamage, RULES_RAISED_OPTION } from "../damage/application.js";
import { responsibleHere } from "./responsible.js";
import { describeUse, isCasting, useRoles, type UseInPlainTerms } from "./useCause.js";
import { Workflow } from "../Workflow.js";
import { CARRIED, hold, registerCarriedKind } from "./carried.js";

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
 * A fact known only to the client that did it is raised there and reaches the others with a document operation they
 * receive anyway (lib/carried.ts, kind "facts"): damage applied with the actor update of its application (attached
 * where midi stamps every application), an attack, an activity and a use's facts with their use card's next write.
 * Each client raises what another's operation carried, where it has a handler (placement decides which run). With no
 * operation to ride (a concentration or death save, a use with no card, a write that didn't come within a second or
 * wasn't made), one broadcast on midi's socket, no reply. Nothing is sent for a fact this client has no handler for:
 * handlers come from the same code and world settings on every client; a use's end always goes (it drops what waits
 * on the use).
 *
 * Hit points come from the actor's update, which every client sees with dnd5e's previous values; concentration
 * starting and ending from its effect being created and deleted, which every client sees too. Damage applied, an
 * attack rolled, an activity used, a concentration save and a death save are known only to the client that did them:
 * it tells the others.
 *
 * Links: any fact may carry `messageUuid`, the chat message it comes from or is about (a use's card, a damage card, a
 * roll's message), and `workflowId`, the midi workflow behind it (its card's uuid; a workflow with no card of its own
 * has a generated id, found only while it is in memory). Each is there whenever it is known, so the same fact has them
 * on one raise and not on another (a sheet edit has neither, dnd5e's own card only a message). The use as it ran (its
 * activity scaled and changed by its rules and macros) is MidiQOL.Workflow.cardView(workflowId) on any client; for a
 * message midi didn't run, its getAssociatedActivity({ scaled: true }).
 */

export interface About extends Links { actorUuid: string, userId: string }
/** What a fact comes from: see Links above */
export interface Links { messageUuid?: string, workflowId?: string }

/** A workflow's links: its card as the message unless another is given */
function links(workflow?: Workflow | null, message?: string | null): Links {
  const workflowId = workflow?.id;
  const messageUuid = message ?? workflow?.itemCardUuid ?? undefined;
  return { ...(messageUuid ? { messageUuid } : {}), ...(workflowId ? { workflowId } : {}) };
}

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
  /** Its `damaged` rules are raised elsewhere (the request that applied it), or not at all (a damage card's undo) */
  rulesRaised?: boolean;
}
/** The activity uuid is the item's own activity; the one the use ran with is in its workflow (Links) */
export interface AttackRolled extends About { itemUuid?: string, activityUuid?: string, total: number }
export interface ActivityUsed extends About { itemUuid: string, activityUuid: string, activityType: string }
export interface SpellCast extends ActivityUsed { level: number }
export interface UseFact extends About, UseInPlainTerms {
  actorUuid: string;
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

export interface Rested extends About {
  /** dnd5e's rest type: short, long (or a custom type's id) */
  rest: string;
  /** A long rest that began a new day */
  newDay: boolean;
}
export interface ItemChanged extends About { itemUuid: string }
export interface Summoned extends About { itemUuid?: string, activityUuid?: string, /** The summoned creatures' token uuids */ tokens: string[] }
/** Whether a handler placed there runs on this client for the payload */
function here(place: string, payload: Readonly<About>): boolean {
  switch (place) {
    case "all": return true;
    case "user": return payload.userId === game.user?.id;
    case "owner": {
      const actor = fromUuidSync(payload.actorUuid, { strict: false });
      return responsibleHere(actor instanceof Actor ? actor : null);
    }
    default: return !!game.user?.isActiveGM;
  }
}

export const PLACES = Object.freeze(["gm", "owner", "user", "all"]);
/** midi's placement for a fact a module declares (`here: MidiQOL.facts.placedOn`): its payload names `actorUuid` and `userId` */
export const placedOn = here;

// What a handler may be narrowed to (`about`): roles read from the payload
const actor = (payload: Readonly<About>) => payload.actorUuid;
const CREATURE = { actor };
const ACTIVITY = { actor, item: (payload: Readonly<{ itemUuid?: string }>) => payload.itemUuid, activity: (payload: Readonly<{ activityUuid?: string }>) => payload.activityUuid };
const ITEM = { actor, item: (payload: Readonly<{ itemUuid?: string }>) => payload.itemUuid };
const USE = { ...useRoles((payload: Readonly<UseFact>) => payload), target: (payload: Readonly<UseFact>) => payload.targets };
const CONCENTRATION = { actor, effect: (payload: Readonly<ConcentrationChanged>) => payload.effectUuid };

export const hpChanged = defineOwnFact<HpChanged>("creature.hp.changed", "A creature's hit points or temporary hit points changed, however (hp and temp before and after, delta)", { here, roles: CREATURE });
export const damaged = defineOwnFact<DamageApplied>("creature.damaged", "A creature took damage (amount, by type when applied as damage; a direct change of hit points has no types)", { here, roles: CREATURE });
export const healed = defineOwnFact<DamageApplied>("creature.healed", "A creature regained hit points (amount, by type when applied as healing; temporary hit points are creature.tempHealed)", { here, roles: CREATURE });
export const tempHealed = defineOwnFact<DamageApplied>("creature.tempHealed", "A creature was given temporary hit points (amount: as applied, kept only when more than it had; as gained when set directly)", { here, roles: CREATURE });
export const attackRolled = defineOwnFact<AttackRolled>("attack.rolled", "A creature rolled an attack, from a use or dnd5e's own card (the item and activity, the roll's total)", { here, roles: ACTIVITY });
export const activityUsed = defineOwnFact<ActivityUsed>("activity.used", "A creature used an activity (the item, the activity and its type)", { here, roles: ACTIVITY });
export const spellCast = defineOwnFact<SpellCast>("spell.cast", "A creature cast a spell: a spell's use it chose, of an activity that spends a slot (not an area's, a tick's or a follow-up's use), with the level it was cast at", { here, roles: ACTIVITY });

const USE_FACT = "who, what with, its card and its targets, those hit and those that failed a save, as known then";
export const useAttackRolled = defineOwnFact<UseAttackRolled>("use.attackRolled", `A use's attack is rolled (the total, critical, fumble): ${USE_FACT}. Raised where the hook midi-qol.AttackRollComplete is called. An attack rolled any way at all, with or without a use, is attack.rolled`, { here, roles: USE });
export const useDamageRolled = defineOwnFact<UseDamageRolled>("use.damageRolled", `A use's damage is rolled (the total): ${USE_FACT}. Raised where the hook midi-qol.DamageRollComplete is called`, { here, roles: USE });
export const useCompleted = defineOwnFact<UseCompleted>("use.completed", `A use finished (not aborted): ${USE_FACT}. Raised where the hook midi-qol.RollComplete is called`, { here, roles: USE });
export const useEnded = defineOwnFact<UseEnded>("use.ended", `A use is over, however it ended (aborted says which): ${USE_FACT}. The last thing raised about a use: once handlers narrowed to it that haven't run are dropped after it`, { here, roles: USE, ends: payload => payload.ids ?? [] });
export const concentrationStarted = defineOwnFact<ConcentrationChanged>("concentration.started", "A creature started concentrating (its concentration effect and what it concentrates on)", { here, roles: CONCENTRATION });
export const concentrationEnded = defineOwnFact<ConcentrationChanged>("concentration.ended", "A creature's concentration ended, however: a failed save, 0 hit points, its duration, another spell, the effect deleted", { here, roles: CONCENTRATION });
export const concentrationRolled = defineOwnFact<ConcentrationRolled>("concentration.rolled", "A creature rolled a save to keep concentrating (the DC, the total, whether it kept it)", { here, roles: CREATURE });
export const rested = defineOwnFact<Rested>("creature.rested", "A creature finished a rest (rest: short or long, newDay)", { here, roles: CREATURE });
export const itemEquipped = defineOwnFact<ItemChanged>("item.equipped", "A creature's item was equipped", { here, roles: ITEM });
export const itemUnequipped = defineOwnFact<ItemChanged>("item.unequipped", "A creature's item was unequipped", { here, roles: ITEM });
export const itemAttuned = defineOwnFact<ItemChanged>("item.attuned", "A creature attuned to an item", { here, roles: ITEM });
export const itemUnattuned = defineOwnFact<ItemChanged>("item.unattuned", "A creature's attunement to an item ended", { here, roles: ITEM });
export const summoned = defineOwnFact<Summoned>("creature.summoned", "A creature summoned others with an activity (tokens: the summoned creatures)", { here, roles: ACTIVITY });
export const deathSaveRolled = defineOwnFact<DeathSaveRolled>("deathSave.rolled", "A creature rolled a death save (the total, successes and failures after it, and the outcome if it decided anything)", { here, roles: CREATURE });

const relayed = { "use.ended": useEnded, "use.attackRolled": useAttackRolled, "use.damageRolled": useDamageRolled, "use.completed": useCompleted, "concentration.rolled": concentrationRolled, "deathSave.rolled": deathSaveRolled, "creature.rested": rested, "creature.summoned": summoned, "creature.damaged": damaged, "creature.healed": healed, "creature.tempHealed": tempHealed, "attack.rolled": attackRolled, "activity.used": activityUsed, "spell.cast": spellCast };
type Relayed = keyof typeof relayed;

interface CarriedFact { id: Relayed, payload: About, token?: string }
const FACTS = "facts";
const FACT_MESSAGE = "midiFacts";
/** How long a fact waits for its document's next write before it is broadcast */
const FACT_WAIT_MS = 1000;
/** midi's socket channel (read when used: MODULE_ID is set after this file loads) */
const socketChannel = () => `module.${CARRIED}`;

/** Worth sending: a handler here (every client has the same) or a use's end (it drops what waits on the use) */
const wanted = (id: Relayed) => id === "use.ended" || relayed[id].heard;

/** Another client's fact */
function raiseCarried(fact: CarriedFact): void {
  const known = (relayed as Record<string, { raise(p: About): void } | undefined>)[fact?.id];
  if (known && typeof fact.payload?.actorUuid === "string") known.raise(fact.payload);
}

/** To the other active clients at once: one broadcast, no reply */
function broadcastFacts(facts: CarriedFact[]): void {
  if (!facts.length || !game.users?.some(user => !user.isSelf && user.active)) return;
  game.socket?.emit(socketChannel(), { type: FACT_MESSAGE, facts: facts.map(({ id, payload }) => ({ id, payload })) });
}

/**
 * Raise here, and send to the other clients: with `on`'s next write (a document uuid), else at once
 * @param id the fact
 * @param payload its payload
 * @param on the document whose next write carries it (a use card)
 */
function tell<K extends Relayed>(id: K, payload: Parameters<typeof relayed[K]["raise"]>[0], on?: string) {
  (relayed[id] as { raise(p: typeof payload): void }).raise(payload);
  if (!wanted(id)) return;
  const fact: CarriedFact = { id, payload: payload as About };
  if (on) hold(on, FACTS, fact, FACT_WAIT_MS);
  else broadcastFacts([fact]);
}

/** Damage facts carried on their actor update, by token: seen go here as that update is sent from this client */
const sentDamage = new Set<string>();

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
  // An application's links, from the damage facts its update carries to every client
  const carried = ((options as Record<string, unknown>)[CARRIED] as Record<string, unknown> | undefined)?.[FACTS] as CarriedFact[] | undefined;
  const from = carried?.[0]?.payload;
  const about = { actorUuid: actor.uuid, userId, ...(from?.messageUuid ? { messageUuid: from.messageUuid } : {}), ...(from?.workflowId ? { workflowId: from.workflowId } : {}) };
  hpChanged.raise({ ...about, hp: { before: before.value, after: hp.value, max: hp.effectiveMax ?? hp.max }, temp, delta, applied });
  if (applied) return;
  // Set directly (a sheet, a macro's update): the damage, healing or temporary hit points nothing else will report
  const gained = hp.value - before.value;
  const tempGained = temp.after - temp.before;
  if (delta < 0) damaged.raise({ ...about, amount: -delta, types: {}, direct: true });
  else if (gained > 0) healed.raise({ ...about, amount: gained, types: {}, direct: true });
  if (delta >= 0 && tempGained > 0) tempHealed.raise({ ...about, amount: tempGained, types: {}, direct: true });
}

/** An application's damage facts: damage or healing by amount and type, temporary hit points their own */
function damageFacts(actor: Actor.Implementation, amount: number, options: object): CarriedFact[] {
  if (!actor?.uuid || !game.user?.id) return [];
  const byType = calculatedDamage(options);
  const types: Record<string, number> = {};
  for (const [type, value] of byType) if (type !== TEMP_HP) types[type] = Math.abs(value);
  const temp = Math.abs(byType.get(TEMP_HP) ?? 0);
  const flags = options as Record<string, unknown> & { originatingMessage?: { uuid?: string }, midi?: { itemCardUuid?: string } };
  // The message applied from (a damage card), else the use's card; the use's workflow (filed under its card)
  const workflowId = flags.midi?.itemCardUuid;
  const message = flags.originatingMessage?.uuid ?? workflowId;
  const rulesRaised = !!flags[RULES_RAISED_OPTION] || !!flags.midiUndo;
  const about = { actorUuid: actor.uuid, userId: game.user.id, ...(message ? { messageUuid: message } : {}), ...(workflowId ? { workflowId } : {}), ...(rulesRaised ? { rulesRaised } : {}) };
  const facts: CarriedFact[] = [];
  if (amount) facts.push({ id: amount > 0 ? "creature.damaged" : "creature.healed", payload: { ...about, amount: Math.abs(amount), types } as DamageApplied });
  // dnd5e's amount leaves temporary hit points out: theirs is its own fact
  if (temp) facts.push({ id: "creature.tempHealed", payload: { ...about, amount: temp, types: { [TEMP_HP]: temp } } as DamageApplied });
  return facts;
}

const DAMAGE_FACTS = Symbol("midi-qol.damageFacts");

/**
 * The application's damage facts, put on its actor update's options (midi's stamp of every application,
 * dnd5e.preApplyDamage): the update every client receives carries them
 * @param actor the actor damaged
 * @param amount dnd5e's amount
 * @param options dnd5e's applyDamage options (the facts are kept on them for the application's end)
 * @returns the value for the update's carried facts, if any is worth sending
 */
export function damageFactsForUpdate(actor: Actor.Implementation, amount: number, options: object): CarriedFact[] | undefined {
  const facts = damageFacts(actor, amount, options).filter(fact => wanted(fact.id));
  if (!facts.length) return undefined;
  const token = foundry.utils.randomID();
  for (const fact of facts) fact.token = token;
  Object.defineProperty(options, DAMAGE_FACTS, { value: facts, enumerable: false, configurable: true });
  return facts;
}

function onApplyDamage(actor: Actor.Implementation, amount: number, options: object) {
  const carried = (options as Record<symbol, CarriedFact[] | undefined>)[DAMAGE_FACTS];
  const facts = carried ?? damageFacts(actor, amount, options);
  for (const fact of facts) (relayed[fact.id] as { raise(p: About): void }).raise(fact.payload);
  // Its actor update wasn't made (nothing changed) or carried nothing: sent at once
  const token = carried?.[0]?.token;
  if (token && sentDamage.delete(token)) return;
  broadcastFacts(facts.filter(fact => wanted(fact.id)));
}

interface UsedActivity { uuid?: string, type?: string, actor?: Actor.Implementation | null, item?: { uuid?: string | null, type: string, system: object } }

function onRollAttack(rolls: { total?: number }[], data: { subject?: UsedActivity | null }) {
  const activity = data?.subject;
  const actor = activity?.actor;
  if (!activity || !actor?.uuid || !game.user?.id) return;
  // With its use's card's next write (a use midi runs)
  const workflow = Workflow.workflowFor(activity as Parameters<typeof Workflow.workflowFor>[0]);
  const card = workflow?.itemCardUuid ?? undefined;
  tell("attack.rolled", { actorUuid: actor.uuid, userId: game.user.id, itemUuid: activity.item?.uuid ?? undefined, activityUuid: activity.uuid, total: rolls?.[0]?.total ?? 0, ...links(workflow) }, card);
}

/** Whether the use casts the spell: as the `casts` event says (lib/useCause.ts); a use midi has no workflow for, by its slot */
function casts(activity: UsedActivity, usage: { workflow?: Workflow }): boolean {
  if (usage?.workflow) return isCasting(usage.workflow);
  return (activity as { consumption?: { spellSlot?: boolean } }).consumption?.spellSlot !== false;
}

function onUseActivity(activity: UsedActivity, usage: { scaling?: number | false, spell?: { slot?: string }, workflow?: Workflow }, results?: { message?: { uuid?: string | null } | null }) {
  const actor = activity?.actor;
  const item = activity?.item;
  if (!actor?.uuid || !item?.uuid || !activity.uuid || !game.user?.id) return;
  // With its usage card's next write
  const card = results?.message?.uuid ?? undefined;
  const used = { actorUuid: actor.uuid, userId: game.user.id, itemUuid: item.uuid, activityUuid: activity.uuid, activityType: activity.type ?? "", ...links(usage?.workflow, card) };
  tell("activity.used", used, card);
  if (item.type !== "spell" || !casts(activity, usage)) return;
  const base = Number((item.system as { level?: number }).level ?? 0);
  tell("spell.cast", { ...used, level: base + (Number(usage?.scaling) || 0) }, card);
}

/** A use's attack rolled, its damage rolled, the use finished, or the use over: raised by the step, after the hook of the same place */
export function raiseUseFact(id: "use.attackRolled" | "use.damageRolled" | "use.completed" | "use.ended", workflow: Workflow): void {
  const actorUuid = workflow.actor?.uuid;
  if (!actorUuid || !game.user?.id || !wanted(id)) return;
  const uuids = (set: { documents?: TokenDocument.Implementation[] } | undefined) => (set?.documents ?? []).map(token => token.uuid).filter((uuid): uuid is string => !!uuid);
  const use: UseFact = {
    ...describeUse(workflow), actorUuid, userId: game.user.id,
    targets: uuids(workflow.targets), hitTargets: uuids(workflow.hitTargets), failedSaves: uuids(workflow.failedSaves),
    ...links(workflow)
  };
  // With the use card's next write
  const card = workflow.itemCardUuid ?? undefined;
  if (id === "use.attackRolled") tell(id, { ...use, attack: { total: workflow.attackRoll?.total ?? 0, critical: !!workflow.isCritical, fumble: !!workflow.isFumble } }, card);
  else if (id === "use.damageRolled") tell(id, { ...use, damage: { total: workflow.damageRoll?.total ?? 0 } }, card);
  else if (id === "use.ended") tell(id, { ...use, aborted: !!workflow.aborted }, card);
  else tell(id, use, card);
}

/** Where a concentration effect records the use that began it (stamped as it is created), for every client's fact */
const BEGUN_BY = "concentrationLinks";

/** A concentration effect created during a use: stamped with that use's links (on the creating client, before the create is sent) */
function onPreCreateConcentration(effect: ActiveEffect.Implementation) {
  const statuses = (effect._source as { statuses?: string[] }).statuses ?? [];
  const actor = effect.parent;
  if (!statuses.includes(systemConcentrationId) || !(actor instanceof Actor)) return;
  const activityUuid = foundry.utils.getProperty(effect._source, "flags.dnd5e.activity.uuid") ?? effect._source.origin;
  if (!activityUuid) return;
  const running = [...Workflow.workflows.values()].filter(w => w.actor === actor && w.activity?.uuid === activityUuid && w.currentStep !== "midi-qol.Completed").at(-1);
  const found = links(running);
  if (found.workflowId || found.messageUuid) effect.updateSource({ flags: { [CARRIED]: { [BEGUN_BY]: found } } });
}

function onConcentrationEffect(fact: typeof concentrationStarted, effect: ActiveEffect.Implementation, userId: string, options?: object) {
  if (!fact.heard || !effect.statuses.has(systemConcentrationId)) return;
  const actor = effect.parent;
  if (!(actor instanceof Actor) || !actor.uuid || !effect.uuid) return;
  // Begun: the use that began it (its stamp); ended: the use whose operation ended it, when the deletion says
  const ender = fact === concentrationEnded ? foundry.utils.getProperty(options ?? {}, "midi.itemCardUuid") as string | undefined : undefined;
  const begun = fact === concentrationStarted ? foundry.utils.getProperty(effect, `flags.${CARRIED}.${BEGUN_BY}`) as Links | undefined : undefined;
  const found: Links = ender ? { messageUuid: ender, workflowId: ender } : { ...(begun?.messageUuid ? { messageUuid: begun.messageUuid } : {}), ...(begun?.workflowId ? { workflowId: begun.workflowId } : {}) };
  fact.raise({ actorUuid: actor.uuid, userId, effectUuid: effect.uuid, ...(effect.origin ? { originUuid: effect.origin } : {}), ...found });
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

/** Equipped or attuned changed: every client sees the item's update, so each raises it (placement picks who runs) */
function onUpdateItem(item: Item.Implementation, changes: object, userId: string) {
  const actor = item.parent;
  if (!(actor instanceof Actor) || !actor.uuid || !item.uuid) return;
  const about = { actorUuid: actor.uuid, userId, itemUuid: item.uuid };
  const changed = (path: string) => foundry.utils.getProperty(changes, path) as boolean | undefined;
  const equipped = changed("system.equipped"), attuned = changed("system.attuned");
  if (equipped !== undefined) (equipped ? itemEquipped : itemUnequipped).raise(about);
  if (attuned !== undefined) (attuned ? itemAttuned : itemUnattuned).raise(about);
}

export function registerWorldFacts() {
  registerCarriedKind<CarriedFact>(FACTS, {
    carry: facts => facts.map(({ id, payload }) => ({ id, payload })),
    // Not carried (no write in time, not made, the card gone): sent at once
    notCarried: (_uuid, facts) => broadcastFacts(facts),
    receive: facts => { if (Array.isArray(facts)) for (const fact of facts) raiseCarried(fact as CarriedFact); },
    // This client's damage facts on their way with the actor update (onApplyDamage sends them otherwise)
    sent: facts => { if (Array.isArray(facts)) for (const fact of facts as CarriedFact[]) if (fact.token) sentDamage.add(fact.token); }
  });
  Hooks.once("setup", () => game.socket?.on(socketChannel(), (data: { type?: string, facts?: unknown }) => {
    if (data?.type === FACT_MESSAGE && Array.isArray(data.facts)) for (const fact of data.facts) raiseCarried(fact as CarriedFact);
  }));
  Hooks.on("preCreateActiveEffect", (effect) => { onPreCreateConcentration(effect); });
  Hooks.on("createActiveEffect", (effect, options, userId) => onConcentrationEffect(concentrationStarted, effect, userId));
  Hooks.on("deleteActiveEffect", (effect, options, userId) => onConcentrationEffect(concentrationEnded, effect, userId, options));
  Hooks.on("dnd5e.rollConcentration", (rolls, data) => onRollConcentration(rolls, data));
  Hooks.on("dnd5e.rollDeathSave", (rolls, data) => { onRollDeathSave(rolls, data); });
  // Known only to the client that rested or summoned: raised here and sent to the others
  Hooks.on("dnd5e.restCompleted" as never, ((actor: Actor.Implementation, _result: unknown, config: { type?: string, newDay?: boolean }) => {
    if (actor?.uuid && game.user?.id) tell("creature.rested", { actorUuid: actor.uuid, userId: game.user.id, rest: config?.type ?? "long", newDay: !!config?.newDay });
  }) as never);
  Hooks.on("dnd5e.postSummon" as never, ((activity: { actor?: Actor.Implementation | null, item?: Item.Implementation | null, uuid?: string }, _profile: unknown, tokens: { document?: TokenDocument.Implementation, uuid?: string }[]) => {
    const actor = activity?.actor;
    if (!actor?.uuid || !game.user?.id) return;
    tell("creature.summoned", { actorUuid: actor.uuid, userId: game.user.id, ...(activity.item?.uuid ? { itemUuid: activity.item.uuid } : {}), ...(activity.uuid ? { activityUuid: activity.uuid } : {}),
      tokens: (tokens ?? []).map(t => t instanceof TokenDocument ? t.uuid : t.document?.uuid ?? t.uuid).filter((u): u is string => !!u) });
  }) as never);
  Hooks.on("updateItem", (item, changes, _options, userId) => onUpdateItem(item, changes, userId));
  Hooks.on("updateActor", (actor, changes, options, userId) => onUpdateActor(actor, changes, options, userId));
  Hooks.on("dnd5e.applyDamage", (actor, amount, options) => onApplyDamage(actor, Number(amount), options));
  Hooks.on("dnd5e.rollAttack", (rolls, data) => onRollAttack(rolls, data as { subject?: UsedActivity | null }));
  Hooks.on("dnd5e.postUseActivity", (activity, usage, results) => {
    onUseActivity(activity as UsedActivity, usage as { scaling?: number | false, workflow?: Workflow }, results as { message?: { uuid?: string | null } | null });
    return true;
  });
  // A once handler narrowed to a document that is deleted can't run: dropped. Registered last, so a fact raised from
  // the same deletion (concentration.ended, about its effect) reaches the handler first
  for (const hook of ["deleteActor", "deleteItem", "deleteActiveEffect", "deleteToken"] as const)
    Hooks.on(hook, (document: { uuid?: string | null }) => { if (document.uuid) dropAbout(document.uuid); });
}
