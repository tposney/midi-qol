import type { Entry, EntryHome } from "../lib/entries/types.js";
import { type EntryDocument, type Home, type Draft, type EditorState } from "./entryEditorState.js";
/** The item's (or the document's) homes and entries as stored, `document`'s home the one being edited */
export declare function load(ed: EditorState, document: EntryDocument): void;
/** A document's home: its entries as stored (drafts), and the activity's card, the item's settings, an effect's changes */
export declare function homeOf(ed: EditorState, d: EntryDocument): Home;
/** Activities titled by what they do (one an area runs by that), named by their own name or, with none, the item's */
export declare function relabelActivities(ed: EditorState): void;
/** Whether anything differs from what was read */
export declare function dirty(ed: EditorState): boolean;
export declare function homeKind(ed: EditorState): EntryHome;
/** What a home's entries are about by default: an enchantment's are its enchanted item's (its uses), not a bearer's */
export declare function subject(ed: EditorState, h?: Home): EntryHome;
/** A button's home (`data-home`) becomes the home being edited */
export declare function goHome(ed: EditorState, target: HTMLElement): void;
export declare function draftOf(ed: EditorState, entry: Entry): Draft;
export declare function problemsOf(ed: EditorState, draft: Draft, drafts?: Draft[]): string[];
/** The item whose activities an entry may name (the activity's item, the item, an effect's item) */
export declare function editedItem(ed: EditorState): Item.Implementation | undefined;
/** The entry as it is saved: its JSON fields parsed, empty fields left out */
export declare function entryForSave(draft: Draft): Entry;
export declare function readSheetHead(ed: EditorState, data: Record<string, unknown>): void;
/** The item update for the header's edits (only what changed) */
export declare function sheetUpdate(ed: EditorState): Record<string, unknown>;
/** The sheet's header: the item's image, name and description (as edited) */
export declare function sheetHeadContext(ed: EditorState): Promise<{
    name: string;
    img: import("fvtt-types/src/foundry/common/data/fields.mjs").FilePathField.InitializedType<{
        categories: ["IMAGE"];
        initial: (data: unknown) => string;
    }>;
    description: string;
    enriched: string;
} | undefined>;
