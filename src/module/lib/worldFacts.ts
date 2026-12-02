import { defineFact } from "../api/contracts.js";
import { calculatedDamage } from "../damage/application.js";
import { socketlibSocket } from "../GMAction.js";
import { responsibleHere } from "./responsible.js";
import { isCasting } from "./useCause.js";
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
 * Hit points come from the actor's update, which every client sees with dnd5e's previous values. Damage applied, an
 * attack rolled and an activity used are known only to the client that did them: it tells the others.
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

export const hpChanged = defineFact<HpChanged>("creature.hp.changed", "A creature's hit points or temporary hit points changed, however (hp and temp before and after, delta)", { here });
export const damaged = defineFact<DamageApplied>("creature.damaged", "A creature took damage (amount, by type when applied as damage; a direct change of hit points has no types)", { here });
export const healed = defineFact<DamageApplied>("creature.healed", "A creature regained hit points (amount, by type when applied as healing; temporary hit points are creature.tempHealed)", { here });
export const tempHealed = defineFact<DamageApplied>("creature.tempHealed", "A creature was given temporary hit points (amount: as applied, kept only when more than it had; as gained when set directly)", { here });
export const attackRolled = defineFact<AttackRolled>("attack.rolled", "A creature rolled an attack, from a use or dnd5e's own card (the item and activity, the roll's total)", { here });
export const activityUsed = defineFact<ActivityUsed>("activity.used", "A creature used an activity (the item, the activity and its type)", { here });
export const spellCast = defineFact<SpellCast>("spell.cast", "A creature cast a spell: a spell's use it chose, of an activity that spends a slot (not an area's, a tick's or a follow-up's use), with the level it was cast at", { here });

const relayed = { "creature.damaged": damaged, "creature.healed": healed, "creature.tempHealed": tempHealed, "attack.rolled": attackRolled, "activity.used": activityUsed, "spell.cast": spellCast };
type Relayed = keyof typeof relayed;

/** Raise here and on the other clients */
function tell<K extends Relayed>(id: K, payload: Parameters<typeof relayed[K]["raise"]>[0]) {
  (relayed[id] as { raise(p: typeof payload): void }).raise(payload);
  if ((game.users?.filter(user => user.active).length ?? 0) > 1) void socketlibSocket?.executeForOthers("worldFact", id, payload);
}

/** Another client's fact (GMAction's socket) */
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

export function registerWorldFacts() {
  Hooks.on("updateActor", (actor, changes, options, userId) => onUpdateActor(actor, changes, options, userId));
  Hooks.on("dnd5e.applyDamage", (actor, amount, options) => onApplyDamage(actor, Number(amount), options));
  Hooks.on("dnd5e.rollAttack", (rolls, data) => onRollAttack(rolls, data as { subject?: UsedActivity | null }));
  Hooks.on("dnd5e.postUseActivity", (activity, usage) => { onUseActivity(activity as UsedActivity, usage as { scaling?: number | false, workflow?: Workflow }); return true; });
}
