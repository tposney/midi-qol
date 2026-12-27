/*
 * The entry format. An entry is data on an activity, an item, an effect or an actor (`flags.midi-qol.entries`):
 * at an event, for whom, if a condition holds, within a limit, it runs its actions, each a contribution to a service
 * or a step change.
 */

/** Whose events an entry is about */
export type EntryWho =
  /** Uses of this item or activity (the default on an activity or item) */
  | { is: "this" }
  /** The creature that has the entry: any use by an item's owner; an effect's bearer (the default on an effect) */
  | { is: "self" }
  /** `self` as the engine collects it (names.ts) */
  | { is: "owner" }
  | { is: "bearer" }
  /** The creature whose use applied the effect */
  | { is: "origin" }
  /** Nobody: a stored older name the engine refuses (names.ts) */
  | { is: "none" }
  /** Someone near: the event is about a creature within `within` feet of the bearer (or of the effect's origin); `filter` an expression */
  | { is: "near", within: number | "reach", of: "self" | "bearer" | "origin" | string, filter?: string };
export type EntryWhoName = EntryWho["is"];

/** day: a day of game time; total: ever (until reset); an object's entries count on the object, others on their creature */
export interface EntryLimit { per: "turn" | "round" | "combat" | "use" | "effect" | "day" | "total", max?: number }

/** An action: its registered type and that action's own fields */
export interface EntryAction {
  type: string;
  /** Run only at this event (an entry on several) */
  on?: string;
  /** What a card or prompt calls it */
  label?: string;
  /** Run only if this midi expression holds */
  if?: string;
  /** Actions run on the result (branches.ts): a save's, a check's (ifPassed), a use's by what its activity rolls (ifHit, ifMissed) */
  ifSaved?: EntryAction[];
  ifPassed?: EntryAction[];
  ifFailed?: EntryAction[];
  ifHit?: EntryAction[];
  ifMissed?: EntryAction[];
  /** Actions run on the result of an action that rolls nothing (a macro, a move, a counter) */
  then?: EntryAction[];
  else?: EntryAction[];
  [key: string]: unknown;
}

/** An action: an object with its type */
export function isEntryAction(value: unknown): value is EntryAction {
  return !!value && typeof value === "object" && !Array.isArray(value) && "type" in value && typeof value.type === "string";
}

/** An entry: an object with an id and a list of actions */
export function isEntry(value: unknown): value is Entry {
  return !!value && typeof value === "object" && !Array.isArray(value) && "id" in value && typeof value.id === "string" && "do" in value && Array.isArray(value.do);
}

export interface Entry {
  id: string;
  on: string | string[];
  /** A list only for an `action` entry: who may take it */
  who?: EntryWho | EntryWho[];
  /** What a card or prompt calls it (an action's button) */
  label?: string;
  /** What it does, in a line for the prompt that offers it (text or a lang key) */
  description?: string;
  if?: string;
  /** "casting": chosen as the use starts (dnd5e's usage dialog, lib/entries/castingOffers.ts), run at its own event */
  offer?: "always" | "ask" | "reaction" | "toggle" | "casting";
  /** A roll event's rule with no bonus of its own, asked or a reaction: offered only after a failed (or successful) roll */
  when?: "failure" | "success";
  activity?: string;
  /** Its activity's scaling values on offer: tried for each as `scaling`; one it refuses is shown but not chosen */
  scalingIf?: string;
  cost?: EntryCost;
  choose?: Record<string, unknown>;
  limit?: EntryLimit;
  group?: string;
  /** How many of the group a use may take (default 1): a number or a midi expression; the largest on offer counts */
  groupLimit?: number | string;
  stacks?: boolean;
  /** Among an event's rules, higher runs first (default 0; equal ones in the order they are found) */
  priority?: number;
  /** The settings scope it reads (lib/entries/config.ts): that scope's values stand over the item's own */
  settings?: string;
  /** leavesDistance / entersDistance: the distance watched, in feet from `of` ("origin", or a creature's uuid) */
  distance?: { within: number | string, of?: string };
  do: EntryAction[];
}

/** Uses spent from the actor's items, by identifier and in order (Sorcery Points: Metamagic Adept's, then Font of Magic's) */
export interface EntryCost {
  amount: number | string;
  from: string[];
  /** What the uses are called ("Sorcery Points"); else the first item's name */
  label?: string;
}

/**
 * Where an entry was found. "actor": the creature's own (`flags.midi-qol.entries` on the actor), about the creature
 * whatever it uses. "object": a placeable's (a door, a tile, a region), found by a companion module's events
 * (Midi QOL World): its actor is the creature using the object; its limits are kept on the object (a lever that jams
 * after three pulls, whoever pulls it).
 */
export type EntryHome = "activity" | "item" | "effect" | "registry" | "object" | "actor";

/** An entry found for a event: where it came from, and whose it is */
export interface FoundEntry {
  entry: Entry;
  home: EntryHome;
  /** The document holding it (activity, item, effect, or an object's placeable) */
  document: foundry.abstract.Document.Any | { uuid: string };
  /** Its who, the home's default filled in */
  who: EntryWho;
  /** The actor the entry belongs to (the effect's bearer, the item's owner) */
  actor?: Actor.Implementation;
  /** Where the entry comes from: a registered rule's source (an overlay's: "midi-qol", "world"...); absent: the document's own */
  source?: string;
  /** A near entry (`who: { within }`): the creature the event is about, its token, how far */
  near?: { creature: Actor.Implementation, token: TokenDocument.Implementation, distance: number };
}
