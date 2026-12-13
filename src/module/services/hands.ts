import { MODULE_ID, i18n } from "../../midi-qol.js";
import { combatOfToken } from "../lib/tokenResolver.js";
import { registerInteraction, runInteraction } from "./interactions/registry.js";
import { configSettings } from "../settings.js";
import { budget, spend } from "./economy/ledger.js";
import { attacksMax } from "./economy/cost.js";
import { atUsePass } from "../steps/usePoints.js";

/*
 * Hands: the weapon sets a creature switches between (as Argon's and DAS's), each a main hand and an off hand; the
 * active set is what it holds. Stored on the actor (`flags.midi-qol.hands`, item ids), seeded until first changed: a
 * character's equipped weapons and shield, then a ranged weapon; an NPC's action and bonus-action weapons, one set per pair.
 *
 * Switching is the interaction `midi-qol.hands`. A character's switch equips the set's items and unequips the other
 * sets' items; an NPC's only changes which set is shown. Cost: donning or doffing a shield is the Utilize action;
 * changing a single weapon during the Attack action is free while an attack has a draw or stow left (2024 rules);
 * otherwise the free object interaction.
 *
 * A thrown weapon leaves the hand until picked up; a combat's end gives it back. A stack (quantity over 1) stays in hand.
 */

/** A set: its main hand and off hand (item ids) */
export type HandSet = [string | null, string | null];
export interface Hands {
  sets: HandSet[];
  active: number;
  /** Weapons thrown and not yet picked up (item ids): out of hand, their slot waits for them */
  thrown?: string[];
}
export const MIN_SETS = 2;
export const MAX_SETS = 4;
export const MAIN = 0;
export const OFF = 1;
const HANDS_INTERACTION = "midi-qol.hands";

type Wieldable = Item.Implementation & { system: { identifier?: string, equipped?: boolean, type?: { value?: string },
  properties?: Set<string>, armor?: { value?: number }, activities?: Iterable<{ type?: string, activation?: { type?: string } }> } };
const sys = (item: Item.Implementation) => (item as Wieldable).system;

export const isShield = (item: Item.Implementation | null | undefined) => !!item && (item.type as string) === "equipment" && sys(item).type?.value === "shield";
const isWeapon = (item: Item.Implementation | null | undefined) => !!item && (item.type as string) === "weapon" && sys(item).identifier !== "unarmed-strike";
/** What a hand can hold: a weapon (not the unarmed strike) or a shield */
export const wieldable = (item: Item.Implementation | null | undefined) => isWeapon(item) || isShield(item);
export const isTwoHanded = (item: Item.Implementation | null | undefined) => isWeapon(item) && !!sys(item!).properties?.has("two");
const isLight = (item: Item.Implementation | null | undefined) => isWeapon(item) && !!sys(item!).properties?.has("lgt");
const isVersatile = (item: Item.Implementation | null | undefined) => isWeapon(item) && !!sys(item!).properties?.has("ver");
const isRanged = (item: Item.Implementation) => ["simpleR", "martialR"].includes(sys(item).type?.value ?? "");
/** An NPC (or a transformed creature): sets from its attacks, nothing equipped or unequipped */
const npcLike = (actor: Actor.Implementation) => (actor.type as string) === "npc" || !!(actor.flags as { dnd5e?: { isPolymorphed?: boolean } }).dnd5e?.isPolymorphed;
/** The activation of the item's first attack (an NPC's action or bonus-action weapon) */
const attackActivation = (item: Item.Implementation) => [...(sys(item).activities ?? [])].find(a => a.type === "attack")?.activation?.type;

/** The sets a creature starts with, from what it has */
export function seedHands(actor: Actor.Implementation): Hands {
  const items = actor.items.filter(wieldable);
  if (npcLike(actor)) {
    const main = items.filter(i => isWeapon(i) && attackActivation(i) === "action");
    const off = items.filter(i => isWeapon(i) && attackActivation(i) === "bonus");
    const count = Math.min(MAX_SETS, Math.max(MIN_SETS, main.length, off.length));
    const sets = Array.from({ length: count }, (_, i): HandSet => [main[i]?.id ?? null, isTwoHanded(main[i]) ? null : off[i]?.id ?? null]);
    return { sets, active: 0 };
  }
  const equipped = items.filter(i => !!sys(i).equipped);
  const main = equipped.find(i => isWeapon(i) && !isRanged(i)) ?? equipped.find(isWeapon);
  const off = isTwoHanded(main) ? undefined : equipped.find(i => i !== main && isLight(i) && isLight(main)) ?? equipped.find(isShield);
  const ranged = items.find(i => isWeapon(i) && isRanged(i) && i !== main && i !== off);
  return { sets: [[main?.id ?? null, off?.id ?? null], [ranged?.id ?? null, null]], active: 0 };
}

/**
 * The creature's hands: stored (items gone or no longer holdable dropped), else seeded
 * @param actor the creature
 */
export function handsOf(actor: Actor.Implementation): Hands {
  const stored = actor.getFlag(MODULE_ID, "hands");
  if (!stored || !Array.isArray(stored.sets)) return seedHands(actor);
  const valid = (id: unknown) => typeof id === "string" && wieldable(actor.items.get(id)) ? id : null;
  const sets = stored.sets.slice(0, MAX_SETS).map((set): HandSet => [valid(set?.[MAIN]), valid(set?.[OFF])]);
  while (sets.length < MIN_SETS) sets.push([null, null]);
  const active = Number.isInteger(stored.active) && stored.active >= 0 && stored.active < sets.length ? stored.active : 0;
  const thrown = Array.isArray(stored.thrown) ? stored.thrown.filter((id: unknown): id is string => typeof id === "string" && !!actor.items.get(id)) : [];
  return { sets, active, ...(thrown.length ? { thrown } : {}) };
}

/**
 * What a set holds: its items, and whether the off hand is taken by a two-handed main weapon
 * @param actor the creature
 * @param hands its hands (default: as stored)
 * @param index the set (default: the active one)
 */
export function heldIn(actor: Actor.Implementation, hands: Hands = handsOf(actor), index = hands.active) {
  const [mainId, offId] = hands.sets[index] ?? [null, null];
  const away = new Set(hands.thrown ?? []);
  const main = mainId && !away.has(mainId) ? actor.items.get(mainId) : undefined;
  const off = offId && !away.has(offId) ? actor.items.get(offId) : undefined;
  const thrownMain = mainId && away.has(mainId) ? actor.items.get(mainId) : undefined;
  const thrownOff = offId && away.has(offId) ? actor.items.get(offId) : undefined;
  return { main, off, blocked: isTwoHanded(main), thrownMain, thrownOff };
}

/**
 * The ammunition a held weapon uses (dnd5e's last for its attack, else the first that fits) and how much is left
 * @param item the weapon; undefined unless it uses ammunition
 */
export function ammunitionOf(item: Item.Implementation | null | undefined): { name: string, quantity: number } | undefined {
  if (!item || !isWeapon(item) || !sys(item).properties?.has("amm")) return undefined;
  const options = ((item.system as { ammunitionOptions?: { item: Item.Implementation, value: string }[] }).ammunitionOptions ?? []);
  const attack = [...(sys(item).activities ?? [])].find(a => a.type === "attack") as { id?: string } | undefined;
  const last = attack?.id ? item.getFlag("dnd5e" as never, `last.${attack.id}.ammunition` as never) as string | undefined : undefined;
  const chosen = options.find(o => o.value === last)?.item ?? options[0]?.item;
  if (!chosen) return { name: "", quantity: 0 };
  return { name: chosen.name ?? "", quantity: Number((chosen.system as { quantity?: number }).quantity ?? 0) };
}

export async function saveHands(actor: Actor.Implementation, hands: Hands): Promise<void> {
  await actor.setFlag(MODULE_ID, "hands", { sets: hands.sets.map(set => [set[MAIN], set[OFF]] as HandSet), active: hands.active, thrown: hands.thrown ?? [] });
  Hooks.callAll("midi-qol.handsChanged", actor, hands);
}

const copyOf = (hands: Hands): Hands => ({ sets: hands.sets.map(set => [set[MAIN], set[OFF]] as HandSet), active: hands.active, ...(hands.thrown?.length ? { thrown: [...hands.thrown] } : {}) });

/**
 * An item put in a hand of a set: a two-handed weapon takes both hands, a shield goes to the off hand, the main hand is
 * filled first; moved, not copied, within the set. Undefined when it can't be held there (an off hand behind a
 * two-handed weapon, an item that isn't a weapon or shield).
 * @param actor the creature whose item it is
 * @param hands the hands as they are (not changed: a copy is returned)
 * @param index the set
 * @param hand the hand asked for: MAIN (0) or OFF (1)
 * @param itemId the item's id
 */
export function placeInHand(actor: Actor.Implementation, hands: Hands, index: number, hand: number, itemId: string): Hands | undefined {
  const item = actor.items.get(itemId);
  if (!wieldable(item) || index < 0 || index >= MAX_SETS) return undefined;
  const next = copyOf(hands);
  while (next.sets.length <= index) next.sets.push([null, null]);
  const set = next.sets[index];
  for (const h of [MAIN, OFF]) if (set[h] === itemId) set[h] = null;
  if (isTwoHanded(item)) {
    next.sets[index] = [itemId, null];
    return next;
  }
  const main = set[MAIN] ? actor.items.get(set[MAIN]!) : undefined;
  const toOff = isShield(item) || (hand === OFF && !!main);
  if (toOff) {
    if (isTwoHanded(main)) return undefined;
    set[OFF] = itemId;
  } else set[MAIN] = itemId;
  return next;
}

/**
 * A hand emptied: an off-hand weapon moves to an emptied main hand (a shield stays)
 * @param actor the creature whose hands they are
 * @param hands the hands as they are (not changed: a copy is returned)
 * @param index the set
 * @param hand the hand emptied: MAIN (0) or OFF (1)
 */
export function clearHand(actor: Actor.Implementation, hands: Hands, index: number, hand: number): Hands {
  const next = copyOf(hands);
  const set = next.sets[index];
  if (!set) return next;
  set[hand] = null;
  if (hand === MAIN && set[OFF] && isWeapon(actor.items.get(set[OFF]!))) [set[MAIN], set[OFF]] = [set[OFF], null];
  return next;
}

/** One more (empty) set, up to the most */
export function addSet(hands: Hands): Hands {
  const next = copyOf(hands);
  if (next.sets.length < MAX_SETS) next.sets.push([null, null]);
  return next;
}

/** A set removed (not below the fewest); the active one follows */
export function removeSet(hands: Hands, index: number): Hands {
  const next = copyOf(hands);
  if (next.sets.length <= MIN_SETS || !next.sets[index]) return next;
  next.sets.splice(index, 1);
  if (next.active > index || next.active >= next.sets.length) next.active = Math.max(0, next.active - 1);
  return next;
}

/**
 * The mode an attack with this weapon is made in, as it is held: the off hand's weapon off-hand (thrown off-hand when
 * thrown), a versatile main-hand weapon two-handed with the off hand free, one-handed otherwise; undefined when it isn't
 * held (or the mode isn't one the attack offers). `current`: the mode the attack would otherwise use.
 * @param actor the attacker
 * @param item the weapon attacked with
 * @param offered the modes the attack offers
 * @param current the mode the attack would otherwise use; a thrown one stays thrown
 */
export function handsAttackMode(actor: Actor.Implementation | null | undefined, item: Item.Implementation | null | undefined, offered: string[], current?: string): string | undefined {
  if (!actor || !item?.id || !isWeapon(item)) return undefined;
  const { main, off } = heldIn(actor);
  const thrown = !!current?.startsWith("thrown");
  let mode: string | undefined;
  if (off?.id === item.id && main?.id !== item.id) mode = thrown ? "thrown-offhand" : "offhand";
  else if (main?.id === item.id && !thrown && isVersatile(item)) mode = off ? "oneHanded" : "twoHanded";
  return mode && offered.includes(mode) ? mode : undefined;
}

/** The items a switch to set `index` equips or unequips (those in one set and not the other) */
function changedBy(hands: Hands, index: number): string[] {
  const from = new Set(hands.sets[hands.active]?.filter((id): id is string => !!id));
  const to = new Set(hands.sets[index]?.filter((id): id is string => !!id));
  return [...from, ...to].filter(id => from.has(id) !== to.has(id));
}

/** 2024: the Attack action's attacks each let the creature draw or stow one weapon; those made, less those used */
function attackDrawsLeft(actor: Actor.Implementation): number {
  const counters = budget(actor, "action").counters;
  if (counters.attacksLeft === undefined) return 0;
  const made = attacksMax(actor) - Number(counters.attacksLeft ?? 0);
  return Math.max(0, made - Number(counters.attackDraws ?? 0));
}

/** What a switch to set `index` costs (a shield's don/doff the action, a single weapon during the Attack action free) */
function switchCost(actor: Actor.Implementation, index: number): { action?: number, object?: number, free?: boolean } {
  const changed = changedBy(handsOf(actor), index);
  if (changed.some(id => isShield(actor.items.get(id)))) return { action: 1 };
  if (changed.length <= 1 && attackDrawsLeft(actor) > 0) return { free: true };
  return { object: 1 };
}

/**
 * Switch to a set: the interaction (its cost in combat); with midi's interactions or Free object interaction off, at
 * once and free
 * @param token the creature's token
 * @param index the set switched to
 */
export async function switchHands(token: TokenDocument.Implementation, index: number): Promise<{ done: boolean, reason?: string }> {
  // What a switch costs (the free object interaction, a shield's action) is counted only with Free object interaction
  // on (off by default): without it a switch is made at once and costs nothing
  if (configSettings.interactions !== false && configSettings.objectInteractions === true) return runInteraction(HANDS_INTERACTION, token, undefined, { index });
  const actor = token.actor as Actor.Implementation | null;
  const hands = actor ? handsOf(actor) : undefined;
  if (!actor || !hands?.sets[index]) return { done: false, reason: i18n("midi-qol.Hands.NoSet") };
  await activate(actor, hands, index);
  return { done: true };
}

async function activate(actor: Actor.Implementation, hands: Hands, index: number) {
  hands.active = index;
  await saveHands(actor, hands);
  await equipActive(actor, hands);
}

/**
 * The next (1) or previous (-1) set
 * @param token the creature's token
 * @param direction 1 for the next set, -1 for the previous
 */
export function cycleHands(token: TokenDocument.Implementation, direction: 1 | -1) {
  const actor = token.actor as Actor.Implementation | null;
  if (!actor) return undefined;
  const { sets, active } = handsOf(actor);
  return switchHands(token, (active + direction + sets.length) % sets.length);
}

/** Equip the active set's items, unequip the other sets' (a character's; nothing else is touched) */
async function equipActive(actor: Actor.Implementation, hands: Hands): Promise<void> {
  if (npcLike(actor)) return;
  const wanted = new Set(hands.sets[hands.active].filter((id): id is string => !!id));
  const others = new Set(hands.sets.flat().filter((id): id is string => !!id && !wanted.has(id)));
  const updates = [...wanted, ...others].flatMap(id => {
    const item = actor.items.get(id);
    const equip = wanted.has(id);
    return item && !!sys(item).equipped !== equip ? [{ _id: id, "system.equipped": equip }] : [];
  });
  if (updates.length) await actor.updateEmbeddedDocuments("Item", updates as never);
}

export function registerHands() {
  registerInteraction(HANDS_INTERACTION, {
    label: "midi-qol.Hands.Switch",
    icon: "fa-solid fa-shuffle",
    targets: "self",
    cost: ({ subject, options }) => {
      const actor = subject.actor as Actor.Implementation | null;
      if (!actor || typeof options.index !== "number") return { object: 1 };
      const { free: _free, ...cost } = switchCost(actor, options.index);
      return cost;
    },
    // Only when a set is named (the hub, the keys): not in the Token HUD's list
    relevant: ({ options }) => typeof options.index === "number",
    available: ({ subject, options }) => {
      const actor = subject.actor as Actor.Implementation | null;
      const hands = actor ? handsOf(actor) : undefined;
      const index = options.index as number;
      if (!hands?.sets[index]) return i18n("midi-qol.Hands.NoSet");
      return hands.active === index ? i18n("midi-qol.Hands.Current") : undefined;
    },
    run: async ({ subject, options }) => {
      const actor = subject.actor as Actor.Implementation | null;
      if (!actor) return false;
      const hands = handsOf(actor);
      if (!hands.sets[options.index as number]) return false;
      // A free switch uses one attack's draw/stow allowance; the subject's own combat, not the one being viewed
      if (combatOfToken(subject) && switchCost(actor, options.index as number).free)
        await spend(actor, "action", { count: 0, counters: { attackDraws: Number(budget(actor, "action").counters.attackDraws ?? 0) + 1 } });
      await activate(actor, hands, options.index as number);
    }
  });
}

const PICK_UP_INTERACTION = "midi-qol.handsPickUp";

/**
 * A thrown weapon picked up: back in its hand (in combat, the object interaction)
 * @param token the creature's token
 * @param itemId the thrown weapon's id
 */
export function pickUpThrown(token: TokenDocument.Implementation, itemId: string) {
  if (configSettings.interactions === false) {
    const actor = token.actor as Actor.Implementation | null;
    return actor ? returnThrown(actor, itemId).then(() => ({ done: true })) : Promise.resolve({ done: false });
  }
  return runInteraction(PICK_UP_INTERACTION, token, undefined, { itemId });
}

async function returnThrown(actor: Actor.Implementation, itemId?: string) {
  const hands = handsOf(actor);
  if (!hands.thrown?.length) return;
  const next = copyOf(hands);
  next.thrown = itemId ? hands.thrown.filter(id => id !== itemId) : [];
  await saveHands(actor, next);
}

/** A held weapon thrown: out of hand until picked up (a stack keeps one in hand) */
async function onAttackRolled(workflow: { actor?: Actor.Implementation | null, item?: Item.Implementation | null, attackMode?: string }) {
  const { actor, item } = workflow;
  if (!actor?.isOwner || !item?.id || !workflow.attackMode?.startsWith("thrown")) return;
  if (Number((item.system as { quantity?: number }).quantity ?? 1) > 1) return;
  const hands = handsOf(actor);
  if (!hands.sets[hands.active]?.includes(item.id) || hands.thrown?.includes(item.id)) return;
  await saveHands(actor, { ...copyOf(hands), thrown: [...(hands.thrown ?? []), item.id] });
}

/** Thrown weapons leave the hand; a combat's end gives them back (the active GM) */
export function watchThrownWeapons() {
  atUsePass("attackRollComplete", "midi-qol.hands", workflow => { void onAttackRolled(workflow).catch(err => console.warn("midi-qol | hands", err)); });
  Hooks.on("deleteCombat", (combat: Combat.Implementation) => {
    if (!game.user?.isActiveGM) return;
    for (const combatant of combat.combatants) {
      const actor = combatant.actor as Actor.Implementation | null;
      if (actor && handsOf(actor).thrown?.length) void returnThrown(actor).catch(err => console.warn("midi-qol | hands", err));
    }
  });
  registerInteraction(PICK_UP_INTERACTION, {
    label: "midi-qol.Hands.PickUp",
    icon: "fa-solid fa-hand",
    targets: "self",
    cost: { object: 1 },
    relevant: ({ options }) => typeof options.itemId === "string",
    available: ({ subject, options }) => {
      const actor = subject.actor as Actor.Implementation | null;
      return actor && handsOf(actor).thrown?.includes(options.itemId as string) ? undefined : i18n("midi-qol.Hands.NotThrown");
    },
    run: async ({ subject, options }) => {
      const actor = subject.actor as Actor.Implementation | null;
      if (!actor) return false;
      await returnThrown(actor, options.itemId as string);
    }
  });
}

/** The next / previous set keys: the controlled token's (unbound by default) */
export function registerHandsKeys() {
  const cycle = (direction: 1 | -1) => () => {
    const token = canvas?.tokens?.controlled[0]?.document as TokenDocument.Implementation | undefined;
    if (!token?.actor?.isOwner) return false;
    void cycleHands(token, direction)?.then(result => { if (!result.done && result.reason) ui.notifications?.warn(result.reason); });
    return true;
  };
  game.keybindings?.register(MODULE_ID, "HandsNext", { name: "midi-qol.Hands.NextKey", hint: "midi-qol.Hands.KeyHint", editable: [], onDown: cycle(1) });
  game.keybindings?.register(MODULE_ID, "HandsPrevious", { name: "midi-qol.Hands.PreviousKey", hint: "midi-qol.Hands.KeyHint", editable: [], onDown: cycle(-1) });
}

/** A creature's weapon sets (main hand and off hand): read, switch, cycle, place and clear them, and thrown weapons picked up. */
export const handsApi = { get: handsOf, held: heldIn, ammunition: ammunitionOf, pickUp: pickUpThrown, attackMode: handsAttackMode, switch: switchHands, cycle: cycleHands, place: placeInHand, clear: clearHand, save: saveHands };
