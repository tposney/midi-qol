/*
 * Whose rules an actor runs, and whether it stands in for an object. An actor's data may name another document whose
 * rules are its rules (`system.rulesDocument`: Midi QOL World's object stand-in names its door or tile); every other
 * actor runs its own. An object stand-in is an actor dnd5e doesn't count as a creature (`system.isCreature`) whose
 * data names one: midi gives it no wounded or dead marker and counts it as a target only where objects are.
 * Vehicles are also not creatures to dnd5e, and are left as they are (decided 2026-12-29: docs/ObjectStandIns).
 */
type NamingData = { isCreature?: boolean, rulesDocument?: unknown };
const dataOf = (actor: Actor.Implementation | null | undefined) => actor?.system as NamingData | undefined;

/** Whether the actor stands in for an object: not a creature, and its data names whose rules it runs */
export function isObjectStandIn(actor: Actor.Implementation | null | undefined): boolean {
  const data = dataOf(actor);
  return !!data && !data.isCreature && "rulesDocument" in data;
}

/** The document whose rules the actor runs: the one its data names (none when that is gone), else the actor itself */
export function rulesDocumentOf(actor: Actor.Implementation): foundry.abstract.Document.Any | undefined {
  const data = dataOf(actor);
  if (!data || !("rulesDocument" in data)) return actor;
  return data.rulesDocument instanceof foundry.abstract.Document ? data.rulesDocument : undefined;
}
