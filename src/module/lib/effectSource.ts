import { MODULE_ID } from "../../midi-qol.js";

/**
 * The item an effect came from and the item effect it copies, never by name: an item's own effect is its own source;
 * an applied copy has dnd5e's record (`system.origin`: its activity and the effect profile), else its `origin` (an
 * item, an activity, or a concentration effect whose origin is the spell); a rule's copy has midi's `fromEffect`
 */
export function effectSource(effect: ActiveEffect.Implementation): { item?: Item.Implementation, effectId?: string } {
  if (effect.parent instanceof Item) return { item: effect.parent as Item.Implementation, effectId: effect.id ?? undefined };
  const lookup = (uuid: unknown) => typeof uuid === "string" && uuid ? fromUuidSync(uuid, { strict: false }) as { item?: unknown, origin?: unknown } | null : null;
  const recorded = (effect.system as { origin?: { activity?: string, profile?: string } }).origin;
  let found = lookup(recorded?.activity ?? effect.origin);
  if (found instanceof ActiveEffect) found = lookup(found.origin);
  const item = (found instanceof Item ? found : found?.item instanceof Item ? found.item : undefined) as Item.Implementation | undefined;
  const effectId = recorded?.profile ?? foundry.utils.getProperty(effect, `flags.${MODULE_ID}.fromEffect`) as string | undefined;
  return { item, effectId };
}

/**
 * One of an item's effects as a rule names it: by id, else by name (hand-written rules; an enchantment's rider copy,
 * which dnd5e gives a new id)
 */
export function itemEffect(item: Item.Implementation | null | undefined, ref: unknown): ActiveEffect.Implementation | undefined {
  if (!item || typeof ref !== "string" || !ref) return undefined;
  return (item.effects.get(ref) ?? item.effects.getName(ref) ?? undefined) as ActiveEffect.Implementation | undefined;
}

/** `hasEffect`'s ref: an item identifier, or `{ item?, effect?, origin? }` (identifier, source effect id, the copy's origin) */
export type EffectRef = string | { item?: string, effect?: string, origin?: string };

export function matchesEffect(effect: ActiveEffect.Implementation, ref: EffectRef): boolean {
  const want = typeof ref === "string" ? { item: ref } : ref;
  if (!want?.item && !want?.effect && !want?.origin) return false;
  if (want.origin && effect.origin !== want.origin) return false;
  const { item, effectId } = want.item || want.effect ? effectSource(effect) : {};
  if (want.item && (item?.system as { identifier?: string } | undefined)?.identifier !== want.item) return false;
  return !want.effect || effectId === want.effect || effect.id === want.effect;
}

/** The creature's applied effects matching `ref` */
export function effectsMatching(actor: Actor.Implementation | null | undefined, ref: EffectRef): ActiveEffect.Implementation[] {
  return actor ? [...actor.appliedEffects].filter(effect => matchesEffect(effect as ActiveEffect.Implementation, ref)) as ActiveEffect.Implementation[] : [];
}
