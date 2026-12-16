import { takenByType } from "../../damage/application.js";
import { tokenFor } from "../tokenResolver.js";
import { insideWhom, fitsInside } from "../../services/interactions/carried.js";
import { movementState } from "../../services/economy/movement.js";
import { MODULE_ID } from "../../../midi-qol.js";
import type { Workflow } from "../../Workflow.js";
import { canSee as midiCanSee, checkWallCollision, tokenSourceCenter } from "../../utils.js";
import { getDistance } from "../../services/distance/service.js";
import { ledger } from "../../services/economy/ledger.js";
import { outcomes } from "../outcomes.js";
import { tagsView } from "../tags.js";
import type { FoundEntry } from "./types.js";
import type { EventContext } from "./engine.js";
import { configValues, entryItem } from "./config.js";
import { effectsMatching, type EffectRef } from "../effectSource.js";

/*
 * What an entry's `if` and `@` values read beyond midi's condition data.
 * - `use`: the current use (activity, item, actor, token, spellLevel, targets, choices, tags);
 * - `outcome`: this target's TargetOutcome, `outcomes` every target's (by token uuid); `taken`: what this target took
 *   from the use, by damage type and `total` (after resistances; 0 before its damage is applied);
 * - `entry.origin`: the use that applied the effect (actor, item, activity, spellLevel, dc), `entry.owner`;
 * - `actor.economy`: the actor's action, bonus action and reaction this turn (`used`, `left`);
 * - helpers `nearby({ within, of, filter, wallsBlock })`, `canSee(a, b)`, `bearing(a, b)` (`{ distance, units, heading, point }`), `holding(a, ...kinds)`, `hasEffect(a, ref)`, `dice.duplicates(roll, faces)`.
 * - `near` (a near entry): `{ token, distance, ally }`, the creature the event is about (ally: its disposition is the holder's).
 */

type TokenLike = TokenDocument.Implementation | Token.Implementation | Actor.Implementation | null | undefined;

function tokenDocumentOf(ref: TokenLike): TokenDocument.Implementation | undefined {
  if (!ref) return undefined;
  if (ref instanceof TokenDocument) return ref;
  if (ref instanceof Actor) return tokenFor(ref as Actor.Implementation) ?? undefined;
  return (ref as Token.Implementation).document;
}

/** A target's applied damage from the use's damage list: `{ total, <type>: amount }` (healing and temporary hit points left out) */
function takenBy(workflow: Workflow, targetUuid: string, actorUuid: string | undefined): Record<string, number> {
  const entry = (workflow.damageList ?? []).find(d => d.targetUuid === targetUuid || (!!actorUuid && d.actorUuid === actorUuid));
  return takenByType(entry?.calculatedDamages);
}

/** The use as entries read it */
export function useView(workflow: Workflow): Record<string, unknown> {
  const view: Record<string, unknown> = {};
  const define = (key: string, get: () => unknown) => Object.defineProperty(view, key, { get, enumerable: true });
  define("workflow", () => workflow);
  define("activity", () => workflow.activity);
  define("item", () => workflow.item);
  define("actor", () => workflow.actor);
  define("token", () => workflow.token?.document ?? workflow.token);
  define("spellLevel", () => workflow.spellLevel);
  define("targets", () => workflow.targets?.documents ?? []);
  define("choices", () => workflow.choices);
  define("tags", () => tagsView(workflow));
  return view;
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
  let originItem: unknown = applying?.item ?? (effect.origin ? fromUuidSync(effect.origin, { strict: false }) : undefined);
  while (originItem && !(originItem instanceof Item) && (originItem as { parent?: unknown }).parent) originItem = (originItem as { parent?: unknown }).parent;
  const item = originItem instanceof Item ? originItem as Item.Implementation : undefined;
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

function canSeeHelper(a: TokenLike, b: TokenLike): boolean {
  const from = tokenDocumentOf(a);
  const to = tokenDocumentOf(b);
  if (!from || !to) return false;
  try {
    return midiCanSee(from, to);
  } catch {
    return false;
  }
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

/** `hasEffect(a, ref)`: a (a token, an actor, a condition's creature) has an effect matching `ref` (lib/effectSource.ts) */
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

/** Added to an entry's condition data (conditionDataFor) */
export function entryConditionExtras(f: FoundEntry, context: EventContext, applyingActivity: unknown, originActor: Actor.Implementation | undefined): {
  extra: Record<string, unknown>, entry: Record<string, unknown>
} {
  const workflow = context.workflow;
  const effect = f.document instanceof ActiveEffect ? f.document : undefined;
  const extra: Record<string, unknown> = {
    nearby: nearbyFor(f.near?.token ?? f.actor ?? context.actor),
    canSee: canSeeHelper,
    bearing: bearingHelper,
    holding: holdingHelper,
    hasEffect: hasEffectHelper,
    // inside(a): a is inside some creature; inside(a, b): a is inside b (swallowed, engulfed: interactions/carried.ts)
    inside: insideHelper,
    // fitsInside(a, b): a fits in the room left inside b
    fitsInside: (a: TokenLike, b: TokenLike) => { const inner = tokenDocumentOf(a), outer = tokenDocumentOf(b); return !!inner && !!outer && fitsInside(inner, outer); },
    dice: { duplicates },
    // The running combat (its round and turn), null when none has started: `!combat` for out of combat
    combat: game.combat?.started ? { round: game.combat.round, turn: game.combat.turn } : null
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
    if (target && !(context.event as { damage?: { calculatedDamages?: unknown } } | undefined)?.damage?.calculatedDamages)
      Object.defineProperty(extra, "taken", { enumerable: true, get: () => takenBy(workflow, target, context.target?.actor?.uuid ?? undefined) });
  }
  // The damage the event is about (damaged, with or without a use): what it took
  const eventDamage = (context.event as { damage?: { calculatedDamages?: { type?: string, value?: number }[] } } | undefined)?.damage;
  if (eventDamage?.calculatedDamages) Object.defineProperty(extra, "taken", { enumerable: true, get: () => takenByType(eventDamage.calculatedDamages) });
  // A near entry's creature: its token, how far, and whether it is the holder's ally (same disposition)
  if (f.near) {
    const own = tokenFor(f.actor);
    extra.near = { token: f.near.token, distance: f.near.distance, ally: !!own && own.disposition === f.near.token.disposition };
  }
  const entry: Record<string, unknown> = { owner: f.actor };
  if (effect) entry.origin = originView(effect, applyingActivity, originActor);
  // The item's automation settings (lib/entries/config.ts)
  extra.config = configValues(entryItem(f), f.entry.settings);
  return { extra, entry };
}

/** After createConditionData (which rebuilds `actor`): the actor's economy */
export function addEconomy(conditionData: Record<string, unknown>, actor: Actor.Implementation | undefined): void {
  const view = conditionData.actor;
  if (view && typeof view === "object") (view as Record<string, unknown>).economy = economyView(actor);
}
