import { itemIsMagical } from "../utils.js";

/*
 * An effect given to a creature from a spell or a Magical item is magical (dnd5e's `system.magical`), as dnd5e marks
 * the spell's or item's own effects: dnd5e's antimagic status then suppresses it (Antimagic Field, Counter Mage's
 * Abjuration-Breaker) whether or not its source was marked. A concentration effect is left alone: suppressing it would
 * hide the concentration while it lasts.
 */

/** The item an effect's origin names: the item itself, or the item its activity or effect belongs to */
function originItem(origin: string | null | undefined): Item.Implementation | undefined {
  let found: unknown = origin ? fromUuidSync(origin, { strict: false }) : undefined;
  while (found && !(found instanceof Item) && (found as { parent?: unknown }).parent) found = (found as { parent?: unknown }).parent;
  return found instanceof Item ? found : undefined;
}

export function registerMagicalEffects(): void {
  Hooks.on("preCreateActiveEffect", effect => {
    const created = effect as ActiveEffect.Implementation;
    if (!(created.parent instanceof Actor) || created.statuses?.has("concentrating")) return;
    if (foundry.utils.getProperty(created, "system.magical")) return;
    if (!itemIsMagical(originItem(created.origin))) return;
    const update: Record<string, unknown> = { "system.magical": true };
    created.updateSource(update);
  });
}
