import { MODULE_ID } from "../../../midi-qol.js";
import type { Entry } from "./types.js";
import { isEntry } from "./types.js";

/* Where entries are kept: an activity's, an item's or an effect's flags (ENTRIES_PATH), a module's own documents */

/** The item an entry document belongs to (itself, an activity's, an item effect's); none for an effect on an actor */
export function entryRoot(document: EntryDocument): Item.Implementation | undefined {
  const parent = (document as { parent?: unknown }).parent;
  return isActivity(document) ? document.item : document instanceof Item ? document as Item.Implementation
    : parent instanceof Item ? parent as Item.Implementation : undefined;
}

/** An activity, item or effect: what the editor reads and writes (method-style update, so a document's own fits) */
export interface EntryDocument {
  uuid: string | null;
  name?: string | null;
  isOwner?: boolean;
  update(data: object): Promise<unknown>;
  delete?(): Promise<unknown>;
  getFlag?(scope: string, key: string): unknown;
}

const editGuards = new Map<string, (document: object) => boolean | undefined>();

/**
 * Documents whose rules only a GM edits, whatever the world lets players do (a carried container, whose lock a player
 * must not read or change): the guard answers false for them. Returns the function taking it off.
 *   MidiQOL.entries.restrictEditing("my-module.containers", doc => doc instanceof Item && doc.type === "container" ? false : undefined);
 * @param id the guard's id; registering the same id again replaces it
 * @param guard given a document a player owns: false keeps its rules to the GM, anything else leaves it alone
 */
export function restrictEntryEditing(id: string, guard: (document: object) => boolean | undefined): () => void {
  editGuards.set(id, guard);
  return () => void (editGuards.get(id) === guard && editGuards.delete(id));
}

/** Whether the user may edit a document's entries: GMs; its owners when the world allows players and no module keeps it to the GM */
export function canEditEntries(document: { isOwner?: boolean } | null | undefined): boolean {
  if (!document) return false;
  if (game.user?.isGM) return true;
  if (!document.isOwner || !game.settings.get(MODULE_ID, "EntryEditorPlayers")) return false;
  return ![...editGuards.values()].some(guard => guard(document) === false);
}

/** Where an activity, an item or an effect keeps its entries (written out: this module loads before MODULE_ID is set) */
export const ENTRIES_PATH = "flags.midi-qol.entries";

/** An activity's entries (its flags, as an item's and an effect's), from the activity or its data */
export function activityEntries(activity: unknown): unknown[] | undefined {
  const list: unknown = foundry.utils.getProperty(activity as object, ENTRIES_PATH);
  return Array.isArray(list) ? list : undefined;
}

/** Whether a document is an activity (dnd5e's pseudo-document) */
export function isActivity(document: EntryDocument): document is EntryDocument & { item?: Item.Implementation } {
  return (document as { documentName?: string }).documentName === "Activity";
}

/**
 * A module's documents that hold entries elsewhere (Midi QOL World's objects: a placeable's record): the editor reads
 * and saves them at `path`, as the home kind "object". `typeOf`: the object's type for its triggers (registerTriggers
 * "object.<type>").
 *   MidiQOL.entries.registerHome("my-module.objects", { claims: doc => doc instanceof TileDocument, path: "flags.my-module.entries", typeOf: () => "tile" });
 */
export interface EntryHomeProvider {
  claims(document: unknown): boolean;
  /** Where the document's entries are, from the document (`flags.midi-qol-world.interactable.entries`) */
  path: string;
  /** Its type ("door", "region"): the editor offers the triggers registered for object.<type> and object */
  typeOf?(document: unknown): string | undefined;
}
const homeProviders = new Map<string, EntryHomeProvider>();
/** Told when a home is registered (the events' registry adds its documents: engine.ts) */
let onHomesChanged: (() => void) | undefined;
export function setEntryHomesListener(listener: () => void): void { onHomesChanged = listener; }

export function registerEntryHome(id: string, provider: EntryHomeProvider): () => void {
  homeProviders.set(id, provider);
  onHomesChanged?.();
  return () => { homeProviders.delete(id); };
}
/** The provider whose documents these are, if any */
export function entryHomeOf(document: unknown): EntryHomeProvider | undefined {
  for (const provider of homeProviders.values()) {
    try { if (provider.claims(document)) return provider; } catch { /* a provider's error: not its document */ }
  }
  return undefined;
}

export function entriesOfDocument(document: EntryDocument): Entry[] {
  const provider = entryHomeOf(document);
  const list = foundry.utils.getProperty(document, provider?.path ?? ENTRIES_PATH);
  return Array.isArray(list) ? foundry.utils.deepClone(list).filter(isEntry) : [];
}
