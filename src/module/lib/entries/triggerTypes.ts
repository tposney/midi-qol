import { entryHomeOf } from "./homes.js";

/*
 * Which triggers the entry editor offers, by what the rule is on. A type is namespaced: `actor.<actor type>`
 * (actor.npc), `object.<kind>` (object.door: its home's typeOf), or the bare `actor` / `object` for every type of
 * that kind. Each registration adds to a type's list; an event no list names is not offered (a rule may still
 * name it in its JSON).
 *   MidiQOL.entries.registerEvent("my-module.knocked", { label: "Someone knocks" });
 *   MidiQOL.entries.registerTriggers("object.door", ["my-module.knocked"]);
 */

const lists = new Map<string, Set<readonly string[]>>();

/**
 * Adds the events to the type's triggers; the returned function takes them off again
 * @param type what the rule is on: `actor.<actor type>`, `object.<kind>`, or the bare `actor` / `object`
 * @param eventIds ids of the events to offer for it
 */
export function registerTriggers(type: string, eventIds: readonly string[]): () => void {
  const list = [...eventIds];
  if (!lists.has(type)) lists.set(type, new Set());
  lists.get(type)!.add(list);
  return () => { lists.get(type)?.delete(list); };
}

/** A registered type applies to a rule's type: the same, its kind (actor for actor.npc), or one of a bare kind's types */
const applies = (registered: string, type: string) => registered === type || type.startsWith(`${registered}.`) || registered.startsWith(`${type}.`);

/**
 * The events offered for a type
 * @param type what the rule is on, as given to registerTriggers; its kind's and (for a bare kind) its types' lists count too
 */
export function triggersFor(type: string): Set<string> {
  const out = new Set<string>();
  for (const [registered, sets] of lists) if (applies(registered, type)) for (const list of sets) for (const id of list) out.add(id);
  return out;
}

type Owned = { documentName?: string, type?: string, parent?: unknown, actor?: unknown, item?: unknown };
const isActor = (doc: unknown): doc is Actor.Implementation => doc instanceof Actor;

/** What a rule's home is on: its actor's type (none: every actor), or its object's */
export function triggerTypeOf(document: unknown): string {
  const provider = entryHomeOf(document);
  if (provider) {
    const kind = provider.typeOf?.(document);
    return kind ? `object.${kind}` : "object";
  }
  const doc = document as Owned | undefined;
  const actor = isActor(doc) ? doc : isActor(doc?.actor) ? doc.actor : isActor(doc?.parent) ? doc.parent
    : isActor((doc?.item as Owned | undefined)?.actor) ? (doc!.item as Owned).actor : isActor((doc?.parent as Owned | undefined)?.actor) ? (doc!.parent as Owned).actor : undefined;
  return isActor(actor) ? `actor.${actor.type}` : "actor";
}
