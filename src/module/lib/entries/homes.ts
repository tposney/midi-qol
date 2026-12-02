import { MODULE_ID } from "../../../midi-qol.js";
import type { Entry } from "./types.js";
import { isEntry } from "./types.js";

/* Where entries are kept: an activity's `midiEntries`, an item's or effect's flags, a module's own documents */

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

/** Whether the user may edit a document's entries: GMs; its owners when the world allows players */
export function canEditEntries(document: { isOwner?: boolean } | null | undefined): boolean {
  if (!document) return false;
  return !!game.user?.isGM || (!!document.isOwner && !!game.settings.get(MODULE_ID, "EntryEditorPlayers"));
}

/** Whether a document keeps its entries in `midiEntries` (an activity), else in its midi flags */
export function isActivity(document: EntryDocument): document is EntryDocument & { midiEntries?: unknown[], item?: Item.Implementation } {
  return "midiEntries" in document || (document as { documentName?: string }).documentName === "Activity";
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
export function registerEntryHome(id: string, provider: EntryHomeProvider): () => void {
  homeProviders.set(id, provider);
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
  const list = provider ? foundry.utils.getProperty(document, provider.path) : isActivity(document) ? document.midiEntries : document.getFlag?.(MODULE_ID, "entries");
  return Array.isArray(list) ? foundry.utils.deepClone(list).filter(isEntry) : [];
}
