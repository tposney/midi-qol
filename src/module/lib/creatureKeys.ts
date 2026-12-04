import { slug } from "./multiattack.js";

/**
 * The creature's keys: its compendium source, then `id:<identifier>` (CAT's actor identifier, else its name's slug; a token's base actor's name too)
 * @param actor the creature, a token's actor included
 */
export function creatureKeys(actor: Actor.Implementation): string[] {
  const stats = (actor as { _stats?: { compendiumSource?: string | null } })._stats;
  const base = (actor as { token?: { baseActor?: { _stats?: { compendiumSource?: string | null } } } | null }).token?.baseActor;
  const source = stats?.compendiumSource ?? base?._stats?.compendiumSource ?? (actor.flags as { core?: { sourceId?: string } })?.core?.sourceId;
  const identifier = (actor.flags as { cat?: { identifier?: string } })?.cat?.identifier ?? slug(actor.name ?? "");
  // A token renamed on the scene ("Red Ettin") is still its base actor
  const baseName = (actor as { token?: { baseActor?: { name?: string | null } } | null }).token?.baseActor?.name;
  const ids = [identifier, baseName ? slug(baseName) : ""].filter((id, i, all) => id && all.indexOf(id) === i);
  return [...(source ? [source] : []), ...ids.map(id => `id:${id}`)];
}
