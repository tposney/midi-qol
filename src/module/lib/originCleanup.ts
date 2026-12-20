/*
 * An item copied to a creature (dragged between sheets, looted, a duplicated or imported actor's items) keeps the old
 * owner in its effects' origin: neither core nor dnd5e updates it. Removed as the item (or actor) is created, from the
 * data being created, so every create hook sees the corrected effects and nothing is updated afterwards. Only what a
 * copy leaves behind: an origin naming the item this one was copied from (its recorded source, or an item with its id).
 * An origin an automation set on purpose (a weapon a spell creates, naming the spell) names another item and is kept;
 * enchantments, riders (dnd5e's dependentOn) and a transformation's items are never touched.
 */

type EffectData = {
  type?: string, origin?: string | null,
  system?: { origin?: Record<string, string | null | undefined> },
  flags?: { core?: { originText?: string }, dae?: { itemUuid?: string }, dnd5e?: { dependentOn?: string } }
};
type ItemData = { _id?: string | null, effects?: EffectData[], flags?: { dnd5e?: { dependentOn?: string } }, _stats?: { compendiumSource?: string | null, duplicateSource?: string | null } };

const ACTOR_ITEM = /(?:^|\.)Actor\.[^.]+\.Item\.([^.]+)/;

/** The item uuid a stored origin names on a creature, and that item's id */
function namedItem(uuid: unknown): { uuid: string, id: string } | undefined {
  if (typeof uuid !== "string") return undefined;
  const match = ACTOR_ITEM.exec(uuid);
  return match ? { uuid: uuid.slice(0, match.index + match[0].length), id: match[1] } : undefined;
}

/**
 * The effect data with what a copy left of its old owner removed, or undefined when it has none
 * @param effect an effect of the item being created
 * @param item the item being created (its data: its id and recorded source)
 * @param ownUuid the item's uuid when it is known (created keeping its id): an origin naming it is its own
 */
function withoutCopiedOrigin(effect: EffectData, item: ItemData, ownUuid?: string): EffectData | undefined {
  if (effect.type === "enchantment" || effect.flags?.dnd5e?.dependentOn) return undefined;
  const recorded = effect.system?.origin ?? {};
  if (recorded.activity || recorded.effect || recorded.message) return undefined;
  const named = namedItem(recorded.item) ?? namedItem(effect.origin) ?? namedItem(effect.flags?.core?.originText);
  if (!named || named.uuid === ownUuid) return undefined;
  const sources = [item._stats?.compendiumSource, item._stats?.duplicateSource].filter(Boolean);
  if (!sources.includes(named.uuid) && named.id !== item._id) return undefined;
  const from = (uuid: unknown) => typeof uuid === "string" && (uuid === named.uuid || uuid.startsWith(`${named.uuid}.`));
  const oldActor = named.uuid.replace(/\.Item\.[^.]+$/, "");
  const copy = foundry.utils.deepClone(effect);
  if (copy.system?.origin) {
    if (from(copy.system.origin.item)) copy.system.origin.item = null;
    if (copy.system.origin.actor === oldActor) copy.system.origin.actor = null;
  }
  if (from(copy.origin)) copy.origin = null;
  // null, not deleted: the created data is merged by id, so a removed key keeps its value
  if (from(copy.flags?.core?.originText)) (copy.flags!.core as Record<string, unknown>).originText = null;
  if (from(copy.flags?.dae?.itemUuid)) (copy.flags!.dae as Record<string, unknown>).itemUuid = null;
  return copy;
}

/** The item data's effects without copied origins, or undefined when none had one */
function cleanedEffects(item: ItemData, ownUuid?: string): EffectData[] | undefined {
  if (item.flags?.dnd5e?.dependentOn || !item.effects?.length) return undefined;
  let changed = false;
  const effects = item.effects.map(effect => {
    const cleaned = withoutCopiedOrigin(effect, item, ownUuid);
    if (cleaned) changed = true;
    return cleaned ?? effect;
  });
  return changed ? effects : undefined;
}

export function setupOriginCleanup() {
  Hooks.on("preCreateItem", (item: Item.Implementation, _data: unknown, options: { keepId?: boolean }) => {
    if (!(item.parent instanceof Actor) || item.pack || item.parent.pack || item.parent.getFlag("dnd5e", "isPolymorphed" as never)) return;
    const own = options.keepId && item._source._id ? `${item.parent.uuid}.Item.${item._source._id}` : undefined;
    const effects = cleanedEffects(item._source as unknown as ItemData, own);
    if (effects) item.updateSource({ effects } as never);
  });
  // A whole actor's items (duplicated, imported, dropped from a compendium): no preCreateItem for them
  Hooks.on("preCreateActor", (actor: Actor.Implementation, _data: unknown, options: { keepId?: boolean }) => {
    if (actor.pack || actor.getFlag("dnd5e", "isPolymorphed" as never)) return;
    const actorId = options.keepId ? actor._source._id : undefined;
    const items = (actor._source as unknown as { items?: ItemData[] }).items ?? [];
    let changed = false;
    const cleaned = items.map(item => {
      const effects = cleanedEffects(item, actorId && item._id ? `Actor.${actorId}.Item.${item._id}` : undefined);
      if (!effects) return item;
      changed = true;
      return { ...item, effects };
    });
    if (changed) actor.updateSource({ items: cleaned } as never);
  });
}
