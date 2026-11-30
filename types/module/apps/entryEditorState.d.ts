import type { ActionField } from "../lib/entries/engine.js";
import type { Entry, EntryHome } from "../lib/entries/types.js";
import type { OverlaySummary } from "../lib/entries/overlays.js";
import type { OverlayMarks } from "../lib/entries/overlayMerge.js";
import type { OnUseRow, CardEdits } from "../lib/entries/activityCard.js";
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
/** The same entries three ways: read as sentences, as a form, as JSON */
export type View = "sentence" | "form" | "json";
/** The views offered; "form" is still accepted when opening: the sentence view with its pane open */
export declare const VIEWS: readonly View[];
export type OverlayShow = "result" | "changes" | "base" | "overlay";
export declare const OVERLAY_SHOWS: readonly OverlayShow[];
/**
 * One document of the window: the item, one of its activities or one of its effects. `stored`: its entries as they
 * were read (only a changed home is written); an activity's `choices`: its midiChoices as JSON.
 */
export type Home = {
    document: EntryDocument;
    kind: EntryHome;
    label: string;
    /** An activity or effect to delete when the editor saves */
    removed?: boolean;
    runByArea?: boolean;
    drafts: Draft[];
    stored: string;
    choices?: string;
    choicesStored?: string;
    choicesProblem?: string;
    card?: CardEdits;
    cardValues?: Record<string, unknown>;
    /** The item's automation settings: the owner's values and the fields (JSON) as edited, and as read */
    settings?: {
        values: Record<string, unknown>;
        stored: string;
        spec: string;
        specStored: string;
        problem?: string;
    };
    /** An effect's changes as edited (key, type, value; their other fields kept), where they are stored, and as read */
    changes?: {
        rows: Record<string, unknown>[];
        path: string;
        stored: string;
        ends: string[];
        endsStored: string;
    };
};
export type Draft = {
    entry: Entry;
    raw: {
        do: string;
        choose: string;
        json?: string;
    };
    problems: string[];
};
export declare const NEAR = "near";
export declare const VERB_KIND = "verb:";
/** Actions whose then / else run on their roll's result */
export declare const BRANCHING: Set<string>;
/** A use's steps that come before its outcomes (the hit or miss, the saves' results): drawn above a card's branches */
export declare const BEFORE_OUTCOMES: Set<string>;
/** Every card's own condition */
export declare const CONDITION_FIELD: ActionField;
/** Events that mean something only on an effect (its ending, its origin's turn) */
export declare const WHO_CHOICES: string[];
/** An effect's changes as stored, and where (dnd5e 6 / Foundry 14: system.changes; before: changes) */
export declare function changesOf(effect: ActiveEffect.Implementation): {
    rows: Record<string, unknown>[];
    path: string;
    stored: string;
    ends: string[];
    endsStored: string;
};
export declare const CHANGE_MODES: Record<string, string>;
/** A change's key as the system labels its field (an item's for an enchantment or an item's effect, else an actor's), else the key */
export declare function changeLabel(effect: ActiveEffect.Implementation, key: string): string;
/** What an effect does while it lasts: its statuses, its changes, how long */
export declare function effectSummary(document: unknown): {
    statuses: string;
    changes: string[];
    duration: string;
} | undefined;
/** Whether the user may edit a document's entries: GMs; its owners when the world allows players */
export declare function canEditEntries(document: {
    isOwner?: boolean;
} | null | undefined): boolean;
export declare const OFFERS: string[];
export declare const LIMITS: string[];
/** Whether a document keeps its entries in `midiEntries` (an activity), else in its midi flags */
export declare function isActivity(document: EntryDocument): document is EntryDocument & {
    midiEntries?: unknown[];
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
export declare function registerEntryHome(id: string, provider: EntryHomeProvider): () => void;
/** The provider whose documents these are, if any */
export declare function entryHomeOf(document: unknown): EntryHomeProvider | undefined;
export declare function entriesOfDocument(document: EntryDocument): Entry[];
/**
 * What an open editor holds: its homes and their drafts, what is selected and open, an overlay's base. The editor's
 * parts (entryEditor*.ts) are functions of it.
 */
export declare class EditorState {
    /** The item's documents that can hold entries (or the one document, for an effect on an actor) */
    homes: Home[];
    /** The home being edited */
    at: number;
    root: Item.Implementation | undefined;
    selected: number;
    /** Sentence view: each entry's last recorded run is shown */
    showRuns: boolean;
    /** Saved: closing needs no question */
    saved: boolean;
    /** Sentence view: the selected entry's form is open under its sentence */
    expanded: boolean;
    /** The home whose recipes are shown (sentence view) */
    recipes: number | undefined;
    view: View;
    /** The entry whose trigger picker is open (sentence view) */
    picker: number | undefined;
    /** A field to put the cursor in after the next render (a sentence's part clicked) */
    focus: string | undefined;
    /** Sentence view: the part of the open entry a chip opened (who, if, choose, action:<path>); the rest is hidden */
    only: string | undefined;
    /** The pane's closed-by-default sections the user has opened */
    /** Optional fields chosen from an "Add an option" list and not yet filled in, of the entry in the pane */
    revealed: Set<string>;
    revealedFor: Draft | undefined;
    /** The activity home whose card's fields are open */
    cardOpen: number | undefined;
    /** Which of them: a chip's field shown in place, under the line it is on ("all": the whole block) */
    cardField: string | undefined;
    cardPlace: string | undefined;
    /** The item's on-use macros as edited (every activity's use runs them) */
    onUse: {
        rows: OnUseRow[];
        stored: string;
    } | undefined;
    /** "+ add what it does" open */
    addWhatOpen: boolean;
    /** The section whose "+" menu is open (uses, reactions, triggers, bonuses, effects) */
    sectionMenu: string | undefined;
    /** The side pane open on the current home's own parts (its choices, settings, an effect's changes) */
    pane: boolean;
    /**
     * An overlay item opened: drawn as the item it makes (its base with it applied, what it adds and changes marked),
     * read-only. `show`: that, only what it changes, its base alone, or the overlay item itself (as stored, editable).
     */
    overlay: {
        item: Item.Implementation;
        base?: Item.Implementation;
        marks?: OverlayMarks;
        summary?: OverlaySummary;
        show: OverlayShow;
        resolved: boolean;
    } | undefined;
    /** The "+ effect" form as filled in so far */
    effectForm: {
        what: string;
        name: string;
        duration: string;
        units: string;
        repeat: boolean;
        param: string;
    };
    get jsonView(): boolean;
    get document(): EntryDocument;
    get drafts(): Draft[];
    /** The entry's own choice of targets while its action cards are built (For / To can name it) */
    cardsChoice: {
        id: string;
        name: string;
        kind: string;
    } | undefined;
    /** The sheet's header edits: name, image, description */
    sheetEdits: {
        name?: string;
        img?: string;
        description?: string;
    };
    /** The item's sheet (EntrySheet), not an editor beside it */
    sheet: boolean;
    /** Other modules' panes (lib/entries/editorSections.ts): each one's fields as edited, and as first drawn */
    sections: Record<string, {
        values: Record<string, unknown>;
        stored?: string;
    }>;
}
