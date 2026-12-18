import type { Entry } from "./types.js";
/** The item an entry document belongs to (itself, an activity's, an item effect's); none for an effect on an actor */
export declare function entryRoot(document: EntryDocument): Item.Implementation | undefined;
/** An activity, item or effect: what the editor reads and writes (method-style update, so a document's own fits) */
export interface EntryDocument {
    uuid: string | null;
    name?: string | null;
    isOwner?: boolean;
    update(data: object): Promise<unknown>;
    delete?(): Promise<unknown>;
    getFlag?(scope: string, key: string): unknown;
}
/**
 * Documents whose rules only a GM edits, whatever the world lets players do (a carried container, whose lock a player
 * must not read or change): the guard answers false for them. Returns the function taking it off.
 *   MidiQOL.entries.restrictEditing("my-module.containers", doc => doc instanceof Item && doc.type === "container" ? false : undefined);
 * @param id the guard's id; registering the same id again replaces it
 * @param guard given a document a player owns: false keeps its rules to the GM, anything else leaves it alone
 */
export declare function restrictEntryEditing(id: string, guard: (document: object) => boolean | undefined): () => void;
/** Whether the user may edit a document's entries: GMs; its owners when the world allows players and no module keeps it to the GM */
export declare function canEditEntries(document: {
    isOwner?: boolean;
} | null | undefined): boolean;
/** Where an activity, an item or an effect keeps its entries (written out: this module loads before MODULE_ID is set) */
export declare const ENTRIES_PATH = "flags.midi-qol.entries";
/** An activity's entries (its flags, as an item's and an effect's), from the activity or its data */
export declare function activityEntries(activity: unknown): unknown[] | undefined;
/** Whether a document is an activity (dnd5e's pseudo-document) */
export declare function isActivity(document: EntryDocument): document is EntryDocument & {
    item?: Item.Implementation;
};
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
export declare function setEntryHomesListener(listener: () => void): void;
export declare function registerEntryHome(id: string, provider: EntryHomeProvider): () => void;
/** The provider whose documents these are, if any */
export declare function entryHomeOf(document: unknown): EntryHomeProvider | undefined;
export declare function entriesOfDocument(document: EntryDocument): Entry[];
