import { takenByType } from "../../damage/application.js";
import { tokenFor } from "../tokenResolver.js";
import { insideWhom, fitsInside } from "../../services/genericActions/carried.js";
import { movementState } from "../../services/economy/movement.js";
import { MODULE_ID } from "../../../midi-qol.js";
import type { Workflow } from "../../Workflow.js";
import { checkWallCollision, tokenSourceCenter } from "../../utils.js";
import { getDistance } from "../../services/distance/service.js";
import { ledger } from "../../services/economy/ledger.js";
import { outcomes } from "../outcomes.js";
import { lightLevelOf } from "../hidingSpot.js";
import { useView } from "../tags.js";
import type { FoundEntry } from "./types.js";
import type { EventContext } from "./engine.js";
import { configValues, entryItem } from "./config.js";
import { effectSourceItem, effectsMatching, type EffectRef } from "../effectSource.js";

/*
 * What an entry's `if` and `@` values read beyond midi's condition data. A rule's data has no creature's data at its
 * top level (createConditionData's `rule`): each creature is read by name (`self`, `source`, `target`, `origin`, `near`).
 * - `outcome`: this target's TargetOutcome, `outcomes` every target's (by token uuid); `taken`: what this target took
 *   from the use, by damage type and `total` (after resistances; 0 before its damage is applied);
 * - `origin` (a rule on an applied effect): whoever applied it, with the use's `item`, `activity`, `spellLevel`, `dc`
 *   (originFacts); the effect itself is `effect` (`effect.origin`: what applied it, by uuid);
 * - `self.economy`: the rule's holder's action, bonus action and reaction this turn (`used`, `left`);
 * - `entry.item`: the rule's own item, as `item` is the use's (engine.ts conditionDataFor);
 * - helpers `nearby({ within, of, filter, wallsBlock })`, `bearing(a, b)` (`{ distance, units, heading, point }`), `holding(a, ...kinds)`, `hasEffect(a, ref)`, `applied(effect)` (engine.ts), `dice.duplicates(roll, faces)` (and utils' condition helpers: `canSee`, `combat`...).
 * - `near` (a near entry): its creature, as `source` and `target` are (isAlly, isSeen, token...), `distance` from where the rule measures.
 */

type TokenLike = TokenDocument.Implementation | Token.Implementation | Actor.Implementation | null | undefined;

function tokenDocumentOf(ref: TokenLike | { token?: TokenDocument.Implementation }): TokenDocument.Implementation | undefined {
  if (!ref) return undefined;
  if (ref instanceof TokenDocument) return ref;
  if (ref instanceof Actor) return tokenFor(ref as Actor.Implementation) ?? undefined;
  if (ref instanceof Token) return ref.document;
  // A condition's creature (source, target, self...): its token
  return (ref as { token?: TokenDocument.Implementation }).token;
}

/** A target's applied damage from the use's damage list: `{ total, <type>: amount }` (healing and temporary hit points left out) */
function takenBy(workflow: Workflow, targetUuid: string, actorUuid: string | undefined): Record<string, number> {
  const entry = (workflow.damageList ?? []).find(d => d.targetUuid === targetUuid || (!!actorUuid && d.actorUuid === actorUuid));
  return takenByType(entry?.calculatedDamages);
}

function spellDCOf(item: Item.Implementation | undefined, actor: Actor.Implementation | undefined): number | undefined {
  // @ts-expect-error item.type includes dnd5e subtypes
  if (item?.type !== "spell") return undefined;
  // @ts-expect-error no dnd5e-types
  const dc: unknown = actor?.system.attributes?.spell?.dc;
  return typeof dc === "number" ? dc : undefined;
}

/** The use that applied an effect: from DAE's application record (castData) and the effect's origin */
export function originView(effect: ActiveEffect.Implementation, activity: unknown, actor: Actor.Implementation | undefined): Record<string, unknown> {
  const castData = effect.flags?.[MODULE_ID]?.castData as { castLevel?: number, baseLevel?: number, saveDC?: number } | undefined;
  const applying = activity as { item?: Item.Implementation, save?: { dc?: { value?: number } } } | undefined;
  // No applying activity (an effect a macro applied with only its origin): the item its origin names
  const item = applying?.item ?? effectSourceItem(effect);
  return {
    uuid: effect.origin,
    actor,
    item,
    activity: applying,
    spellLevel: castData?.castLevel ?? castData?.baseLevel ?? 0,
    // The recorded DC, the applying activity's, else (a spell's effect with no save of its own: Sanctuary) the caster's spell DC
    dc: castData?.saveDC ?? applying?.save?.dc?.value ?? spellDCOf(item, actor) ?? 0
  };
}

/**
 * `nearby({ within, of, filter, wallsBlock })`: the creatures within `within` feet of `of` (a token, an actor; default the
 * entry's actor), `filter` a function of the actor; `wallsBlock: true` leaves out those a wall that blocks movement (or a
 * floor between levels) separates from it, centre to centre, whatever the Walls Block Range setting
 */
function nearbyFor(defaultOf: TokenLike) {
  return (spec: { within?: number, of?: TokenLike, filter?: (actor: Actor.Implementation, token: TokenDocument.Implementation) => unknown, includeSelf?: boolean, wallsBlock?: boolean } = {}) => {
    const from = tokenDocumentOf(spec.of ?? defaultOf);
    const scene = from?.parent;
    if (!from || !scene) return [];
    const within = spec.within ?? 5;
    const found: Actor.Implementation[] = [];
    for (const token of scene.tokens) {
      const actor = token.actor;
      if (!actor || (token === from && !spec.includeSelf)) continue;
      const distance = token === from ? 0 : getDistance(from, token, { wallsBlock: false });
      if (distance < 0 || distance > within) continue;
      if (spec.wallsBlock && token !== from && checkWallCollision(tokenSourceCenter(from), tokenSourceCenter(token), { source: from, wallsBlockRange: "center" })) continue;
      try {
        if (spec.filter && !spec.filter(actor, token)) continue;
      } catch {
        continue;
      }
      found.push(actor);
    }
    return found;
  };
}

const COMPASS = ["north", "north-east", "east", "south-east", "south", "south-west", "west", "north-west"];

/** Where one creature is from another: `heading` in degrees clockwise from north (null when they share a centre) */
interface Bearing { distance: number, units: string, heading: number | null, point: string, toString(): string }

/**
 * `bearing(a, b)`: where b is from a: distance (scene units), heading, and the nearest of 8 compass points ("here"
 * when they share a centre); as text "20 ft north-east"
 */
function bearingHelper(a: TokenLike, b: TokenLike): Bearing | undefined {
  const from = tokenDocumentOf(a);
  const to = tokenDocumentOf(b);
  if (!from || !to) return undefined;
  const p = tokenSourceCenter(from);
  const q = tokenSourceCenter(to);
  const units = from.parent?.grid?.units || "ft";
  const here = p.x === q.x && p.y === q.y;
  // Canvas y points down: north is -y
  const heading = here ? null : Math.round((Math.atan2(q.x - p.x, p.y - q.y) * 180 / Math.PI + 360) % 360) % 360;
  const point = heading === null ? "here" : COMPASS[Math.round(heading / 45) % 8];
  const distance = here ? 0 : Math.round(getDistance(from, to, { wallsBlock: false }));
  return { distance, units, heading, point, toString: () => heading === null ? point : `${distance} ${units} ${point}` };
}


/** The kinds `holding` knows: dnd5e's weapon types by category, a shield, any weapon */
const HELD_KINDS: Record<string, (type: string, itemType: string) => boolean> = {
  shield: (type, itemType) => itemType === "equipment" && type === "shield",
  weapon: (_type, itemType) => itemType === "weapon",
  simple: (type, itemType) => itemType === "weapon" && type.startsWith("simple"),
  martial: (type, itemType) => itemType === "weapon" && type.startsWith("martial")
};

/** `holding(a, ...kinds)`: a (a token, an actor) has an equipped item of one of the kinds (shield, weapon, simple, martial); no kinds: a shield or a weapon */
function holdingHelper(a: TokenLike, ...kinds: string[]): boolean {
  const actor = a instanceof Actor ? a as Actor.Implementation : tokenDocumentOf(a)?.actor;
  if (!actor) return false;
  const tests = (kinds.length ? kinds : ["shield", "weapon"]).map(kind => HELD_KINDS[kind]).filter(test => !!test);
  return actor.items.some(item => {
    const system = item.system as { equipped?: boolean, type?: { value?: string } };
    return system.equipped === true && tests.some(test => test(system.type?.value ?? "", item.type));
  });
}

/** `hasEffect(a, ref)`: a (a token, an actor, a condition's creature) has an effect matching `ref`, a ref or an effect filter (lib/effectSource.ts) */
function hasEffectHelper(a: TokenLike | { actor?: Actor.Implementation }, ref: EffectRef): boolean {
  const actor = a instanceof Actor ? a : (a as { actor?: Actor.Implementation } | null)?.actor;
  return effectsMatching(actor as Actor.Implementation | undefined, ref).length > 0;
}

function insideHelper(a: TokenLike, b?: TokenLike): boolean {
  const inner = tokenDocumentOf(a);
  const carrier = inner ? insideWhom(inner) : undefined;
  if (!carrier) return false;
  return b === undefined || tokenDocumentOf(b) === carrier;
}

/** Whether two dice of `faces` faces in the roll show the same number (Chromatic Orb's leap) */
export function duplicates(roll: Roll | undefined | null, faces?: number): boolean {
  if (!roll) return false;
  const seen = new Set<number>();
  for (const die of roll.dice) {
    if (faces !== undefined && die.faces !== faces) continue;
    for (const result of die.results) {
      if (!result.active || result.discarded) continue;
      if (seen.has(result.result)) return true;
      seen.add(result.result);
    }
  }
  return false;
}

/** The numbers the dice of `size` faces show in a roll or rolls (every die when no size is given), those that count */
export function faces(rolls: Roll.Any | Roll.Any[] | undefined | null, size?: number): number[] {
  return [rolls ?? []].flat().flatMap(roll => roll.dice).filter(die => size === undefined || die.faces === size)
    .flatMap(die => die.results.filter(result => result.active && !result.discarded).map(result => result.result));
}

function economyView(actor: Actor.Implementation | undefined): Record<string, unknown> {
  const view: Record<string, unknown> = {};
  Object.defineProperty(view, "used", { enumerable: true, get: () => {
    const state = ledger(actor);
    return { action: state.action.used > 0, bonus: state.bonus.used > 0, reaction: state.reaction.used > 0 };
  } });
  // Movement this turn (spent, allowed, remaining, dashes), in combat
  Object.defineProperty(view, "movement", { enumerable: true, get: () => actor ? movementState(actor) : undefined });
  Object.defineProperty(view, "left", { enumerable: true, get: () => {
    const state = ledger(actor);
    return { action: !state.action.exhausted, bonus: !state.bonus.exhausted, reaction: !state.reaction.exhausted };
  } });
  return view;
}

/**
 * The helpers about creatures a condition may call, a rule's and an activity's target condition alike: `nearby` (around
 * `nearbyOf` unless told), `bearing`, `holding`, `hasEffect`, `inside`, `fitsInside`, `light`
 */
export function creatureHelpers(nearbyOf: TokenLike): Record<string, unknown> {
  return {
    nearby: nearbyFor(nearbyOf),
    bearing: bearingHelper,
    holding: holdingHelper,
    hasEffect: hasEffectHelper,
    // inside(a): a is inside some creature; inside(a, b): a is inside b (swallowed, engulfed: genericActions/carried.ts)
    inside: insideHelper,
    // fitsInside(a, b): a fits in the room left inside b
    fitsInside: (a: TokenLike, b: TokenLike) => { const inner = tokenDocumentOf(a), outer = tokenDocumentOf(b); return !!inner && !!outer && fitsInside(inner, outer); },
    // light(a): "bright", "dim" or "dark" where a stands, on the scene this client views
    light: (a: TokenLike) => { const token = tokenDocumentOf(a); return token ? lightLevelOf(token) : undefined; }
  };
}

/** Added to an entry's condition data (conditionDataFor) */
export function entryConditionExtras(f: FoundEntry, context: EventContext, applyingActivity: unknown, originActor: Actor.Implementation | undefined): {
  extra: Record<string, unknown>, entry: Record<string, unknown>
} {
  const workflow = context.workflow;
  const effect = f.document instanceof ActiveEffect ? f.document : undefined;
  // The rolls the entry's own actions made under a name (keepRoll): their dice, for dice.faces(name)
  // A Map: the condition data is built from a copy of plain objects, and a Map is shared, not copied
  const made = new Map<string, Roll.Any[]>();
  const extra: Record<string, unknown> = {
    ...creatureHelpers(f.near?.token ?? f.actor ?? context.actor),
    // faces: also a named contribution's dice (a rule's damage `as`)
    dice: { duplicates, made, faces: (roll: Roll.Any | Roll.Any[] | string | null | undefined, size?: number) => faces(typeof roll === "string" ? made.get(roll) ?? workflow?.contributionRolls(roll) : roll, size) }
  };
  if (workflow) {
    extra.use = useView(workflow);
    // The use's damage its rules named once rolled (damage `as`): the entry's own roll actions add to these
    extra.rolls = workflow.contributionTotals;
    const byTarget = outcomes(workflow);
    extra.outcomes = Object.fromEntries(byTarget);
    const target = context.target?.uuid;
    if (target) extra.outcome = byTarget.get(target) ?? {};
    // What this target took from the use once its damage is applied, by type and in all (after resistance and
    // vulnerability): @taken.necrotic in a heal formula (Sword of Life Stealing's temporary hit points)
    if (target && !context.taken)
      Object.defineProperty(extra, "taken", { enumerable: true, get: () => takenBy(workflow, target, context.target?.actor?.uuid ?? undefined) });
  }
  // The damage the event is about (damaged, with or without a use): what it took
  if (context.taken) extra.taken = context.taken;
  // A near entry's creature (createConditionData's `near`, a creature as source and target are): how far it is from
  // where the rule measures
  if (f.near) extra.near = { distance: f.near.distance };
  const entry: Record<string, unknown> = {};
  // The item's automation settings (lib/entries/config.ts)
  extra.config = configValues(entryItem(f), f.entry.settings);
  return { extra, entry };
}

/** A creature of the condition data (made when first read) given more, when it is made */
function extendCreature(conditionData: Record<string, unknown>, key: string, extend: (creature: Record<string, unknown>) => void): void {
  const made = Object.getOwnPropertyDescriptor(conditionData, key)?.get;
  if (!made) return;
  let creature: unknown, done = false;
  Object.defineProperty(conditionData, key, { enumerable: true, configurable: true, get: () => {
    if (!done) {
      creature = made();
      done = true;
      if (creature && typeof creature === "object") extend(creature as Record<string, unknown>);
    }
    return creature;
  } });
}

/** After createConditionData: the rule's holder's economy, `self.economy` (made with `self`, when first read) */
export function addEconomy(conditionData: Record<string, unknown>, actor: Actor.Implementation | undefined): void {
  extendCreature(conditionData, "self", self => { if (!("economy" in self)) Object.defineProperty(self, "economy", { enumerable: true, get: () => economyView(actor) }); });
}

/** After createConditionData: a rule on an applied effect's `origin` is also the use that applied it (item, activity, spellLevel, dc) */
export function addOriginFacts(conditionData: Record<string, unknown>, effect: ActiveEffect.Implementation, applyingActivity: unknown, originActor: Actor.Implementation | undefined): void {
  const facts = () => { const { item, activity, spellLevel, dc } = originView(effect, applyingActivity, originActor); return { item, activity, spellLevel, dc }; };
  // No creature applied it (a macro's effect with only castData): the use's facts alone
  if (!Object.getOwnPropertyDescriptor(conditionData, "origin")?.get) {
    lazyFacts(conditionData, facts);
    return;
  }
  extendCreature(conditionData, "origin", origin => {
    for (const [name, value] of Object.entries(facts())) Object.defineProperty(origin, name, { value, enumerable: true, configurable: true, writable: true });
  });
}

function lazyFacts(conditionData: Record<string, unknown>, facts: () => Record<string, unknown>): void {
  let made: Record<string, unknown> | undefined;
  Object.defineProperty(conditionData, "origin", { enumerable: true, configurable: true, get: () => made ??= facts() });
}
