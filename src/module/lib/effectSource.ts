import { MODULE_ID } from "../../midi-qol.js";
import type { Activity } from "../../globals.js";
import { isEffectFilter, judgeEffect, type EffectFilter, type EffectFacts as FilterFacts } from "./entries/effectFilter.js";

/** An item's identifier as dnd5e reads it (`item.identifier`): the stored one, else its name's slug (a hand-made item stores none) */
export function itemIdentifier(item: Item.Implementation | null | undefined): string | undefined {
  return (item as { identifier?: string } | null | undefined)?.identifier || undefined;
}

/** An effect on an item that is the item's own (worn, or a template it applies), not an applied enchantment */
export function isOwnItemEffect(effect: ActiveEffect.Implementation): effect is ActiveEffect.Implementation & { parent: Item.Implementation } {
  return effect.parent instanceof Item && !(effect as { isAppliedEnchantment?: boolean }).isAppliedEnchantment;
}

/** The activity that applied an effect (dnd5e's system.origin, DAE's flags.dae.activity), while it still exists */
export function applyingActivity(effect: ActiveEffect.Implementation): Activity | undefined {
  const uuid = (foundry.utils.getProperty(effect, "system.origin.activity") ?? effect.flags?.dae?.activity) as string | undefined;
  const activity = uuid ? fromUuidSync(uuid, { strict: false }) : undefined;
  return activity && typeof activity === "object" && "item" in activity ? activity as unknown as Activity : undefined;
}

/**
 * An item's own effect linked on purpose to another creature's item (or another item of its own): its origin names one
 * that exists (a weapon a spell creates, naming the spell). A copied item's leftover origin is removed as it is created
 * (lib/originCleanup.ts); one naming a compendium or sidebar item, or nothing that exists, is no link.
 */
function linkedItem(effect: ActiveEffect.Implementation & { parent: Item.Implementation }): Item.Implementation | undefined {
  const origin = effect.origin;
  const own = effect.parent.uuid ?? "";
  if (typeof origin !== "string" || !origin || origin === own || origin.startsWith(`${own}.`) || !/(^|\.)Actor\./.test(origin)) return undefined;
  const item = getItemFromEffectOrigin(origin);
  return item?.actor && item !== effect.parent ? item : undefined;
}

/**
 * The item an effect came from: an item's own effect, the item it is linked to, else its own item; else the activity that applied it; else the item its
 * origin leads to (an item, an activity, or a concentration effect whose origin is the spell)
 */
export function effectSourceItem(effect: ActiveEffect.Implementation): Item.Implementation | undefined {
  if (isOwnItemEffect(effect)) return linkedItem(effect) ?? effect.parent;
  const applying = applyingActivity(effect) as { item?: Item.Implementation } | undefined;
  if (applying?.item) return applying.item;
  if (typeof effect.origin !== "string" || !effect.origin) return undefined;
  const bearer = (effect.parent instanceof Actor ? effect.parent : effect.parent?.actor) as Actor.Implementation | null | undefined;
  return getItemFromEffectOrigin(effect.origin, [], bearer);
}

/** The creature an effect came from: its source item's actor, else the actor (or token's actor) its origin names */
export function effectSourceActor(effect: ActiveEffect.Implementation): Actor.Implementation | undefined {
  const item = effectSourceItem(effect);
  if (item?.actor) return item.actor as Actor.Implementation;
  let origin: unknown = typeof effect.origin === "string" && effect.origin ? fromUuidSync(effect.origin, { strict: false }) : undefined;
  if (origin instanceof TokenDocument) origin = origin.actor;
  while (origin && !(origin instanceof Actor)) origin = (origin as { parent?: unknown }).parent;
  return origin instanceof Actor ? origin as Actor.Implementation : undefined;
}

/** The item an effect came from and the item effect it copies (dnd5e's profile, or a rule's copy's midi `fromEffect`) */
export function effectSource(effect: ActiveEffect.Implementation): { item?: Item.Implementation, effectId?: string } {
  if (isOwnItemEffect(effect)) return { item: effectSourceItem(effect), effectId: effect.id ?? undefined };
  const recorded = (effect.system as { origin?: { profile?: string } }).origin;
  const effectId = recorded?.profile ?? foundry.utils.getProperty(effect, `flags.${MODULE_ID}.fromEffect`) as string | undefined;
  return { item: effectSourceItem(effect), effectId };
}

/**
 * One of an item's effects as a rule names it: by id, else by name (hand-written rules; an enchantment's rider copy,
 * which dnd5e gives a new id)
 */
export function itemEffect(item: Item.Implementation | null | undefined, ref: unknown): ActiveEffect.Implementation | undefined {
  if (!item || typeof ref !== "string" || !ref) return undefined;
  return (item.effects.get(ref) ?? item.effects.getName(ref) ?? undefined) as ActiveEffect.Implementation | undefined;
}

/**
 * `hasEffect`'s ref: an item identifier, `{ item?, effect?, origin? }` (identifier, source effect id, the copy's origin),
 * or an effect filter (`{ statuses?, fromTypes?, ... }`: an effect removal would end it; Hallow's ward)
 */
export type EffectRef = string | { item?: string, effect?: string, origin?: string } | EffectFilter;

type SpellFlags = { castData?: { castLevel?: number, baseLevel?: number } };

/** What an effect on `actor` is, for a filter */
export function effectFilterFacts(effect: ActiveEffect.Implementation, actor: Actor.Implementation): FilterFacts {
  const midi = (effect.flags as Record<string, SpellFlags | undefined>)[MODULE_ID];
  const dnd5e = (effect.flags as Record<string, { spellLevel?: number | { value?: number }, item?: { type?: string } } | undefined>).dnd5e;
  const item = effectSourceItem(effect) as (Item.Implementation & { system: { level?: number, duration?: { units?: string } } }) | undefined;
  // dnd5e's item types (spell) aren't in the core types
  const itemType: string | undefined = item?.type;
  const fromSpell = itemType === "spell" || dnd5e?.item?.type === "spell";
  const flagged = typeof dnd5e?.spellLevel === "number" ? dnd5e.spellLevel : dnd5e?.spellLevel?.value;
  const level = midi?.castData?.castLevel ?? midi?.castData?.baseLevel ?? flagged ?? (itemType === "spell" ? item?.system.level : undefined);
  const isSpell = fromSpell || !!midi?.castData || flagged !== undefined;
  const creator = item?.actor;
  return {
    statuses: [...effect.statuses],
    changeKeys: ((effect.system as { changes?: { key?: string }[] } | undefined)?.changes ?? []).map(c => c.key ?? ""),
    ...(isSpell ? { spell: { ...(typeof level === "number" ? { level } : {}), instantaneous: itemType === "spell" && item?.system.duration?.units === "inst" } } : {}),
    originType: (creator?.system as { details?: { type?: { value?: string } } } | undefined)?.details?.type?.value,
    concentration: effect.statuses.has("concentrating"),
    fromOwnItem: !!effect.transfer && !!creator && creator === actor
  };
}

export function matchesEffect(effect: ActiveEffect.Implementation, ref: EffectRef): boolean {
  if (isEffectFilter(ref)) {
    const actor = (effect.parent instanceof Actor ? effect.parent : effect.parent?.actor) as Actor.Implementation | null | undefined;
    return !!actor && judgeEffect(effectFilterFacts(effect, actor), ref).verdict === "end";
  }
  const want = typeof ref === "string" ? { item: ref } : ref as { item?: string, effect?: string, origin?: string };
  if (!want?.item && !want?.effect && !want?.origin) return false;
  if (want.origin && effect.origin !== want.origin) return false;
  const { item, effectId } = want.item || want.effect ? effectSource(effect) : {};
  if (want.item && itemIdentifier(item) !== want.item) return false;
  return !want.effect || effectId === want.effect || effect.id === want.effect;
}

/** The creature's applied effects matching `ref` */
export function effectsMatching(actor: Actor.Implementation | null | undefined, ref: EffectRef): ActiveEffect.Implementation[] {
  return actor ? [...actor.appliedEffects].filter(effect => matchesEffect(effect as ActiveEffect.Implementation, ref)) as ActiveEffect.Implementation[] : [];
}

/**
 * The item an effect's origin leads to. `bearer`: the actor with the effect, whose own copy stands in for an origin left inside the compendium it was imported from.
 * @param origin the origin uuid: an item's, or an activity's or effect's, which is followed to its item
 * @param alreadyVisited origins already followed; one met again gives undefined, so a loop of origins ends
 * @param bearer the actor with the effect; its item with the same id answers for a compendium origin
 */
export function getItemFromEffectOrigin(origin: string, alreadyVisited: string[] = [], bearer?: Actor.Implementation | null): Item.Implementation | undefined {
  let originItem: Item.Implementation | undefined;
  if (alreadyVisited.includes(origin)) return;
  // Not strict: an origin inside a compendium (an imported creature's effect) can't be read synchronously
  const originDoc = fromUuidSync(origin, { strict: false }) as ActiveEffect.Implementation | Item.Implementation | Activity | undefined;
  if (originDoc instanceof Item) return originDoc;
  if (originDoc?.item instanceof Item) return originDoc.item;
  if (originDoc?.parent instanceof Item) {
    originItem = originDoc.parent;
  } else if (typeof originDoc?.origin === "string") {
    originItem = getItemFromEffectOrigin(originDoc.origin, [...alreadyVisited, origin]);
  }
  // Unresolved (grandchild embedded documents on synthetic actors): strip the ActiveEffect or Activity segment
  if (!originItem && (origin.includes(".ActiveEffect.") || origin.includes(".Activity."))) {
    const itemUuid = origin.replace(/\.(?:ActiveEffect|Activity)\.[^.]+$/, "");
    let item = fromUuidSync(itemUuid, { strict: false });
    // If the UUID contains .Actor. segment (synthetic token), try without it
    if (!(item instanceof Item) && itemUuid.includes(".Actor.")) {
      const withoutActor = itemUuid.replace(/\.Actor\.[^.]+/, "");
      item = fromUuidSync(withoutActor, { strict: false });
    }
    if (item instanceof Item) originItem = item;
  }
  // Item ids survive an import
  if (!originItem && bearer && origin.startsWith("Compendium.")) originItem = bearer.items.get(/\.Item\.([^.]+)/.exec(origin)?.[1] ?? "");
  return originItem;
}
