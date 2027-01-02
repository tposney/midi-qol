import { type OverlayChange, type OverlayFlag, type OverlayRemoval } from "./rules.js";
import type { Entry } from "./types.js";
export type OverlayMode = "default" | "enable" | "disable";
export declare function overlayModeOf(item: Item.Implementation): OverlayMode;
/** The world setting (on unless turned off), read once (as storedSources); forgetOverlaysOn: the setting changed */
export declare function overlaysOn(): boolean;
export declare function forgetOverlaysOn(): void;
/** Whether overlays (a source's, when given) apply to the item: its own mode, else the world setting and the source's switch */
export declare function overlaysApply(item: Item.Implementation, source?: string): boolean;
/**
 * An overlay item as a rule, and its data part kept for the items it overlays
 * @param item the overlay item (its `flags.midi-qol.overlay` names the identifier); registering it again replaces its earlier registration
 * @param source who provides it: "world", or a module's id
 */
export declare function registerOverlay(item: Item.Implementation, source: string): (() => void) | undefined;
/**
 * Whether an effect (or enchantment) of an item is one its overlay takes away: the item's marker, while it acts, names
 * it. dnd5e's isSuppressed asks (patching.ts), so it is suppressed, not deleted: the overlay off, it is back.
 */
export declare function removedByOverlay(effect: ActiveEffect.Implementation): boolean;
/**
 * Whether an effect is an item's marker whose overlay may not act on the item (overlays off for it, or other automation
 * on it). dnd5e's isSuppressed asks (patching.ts): a suppressed marker's changes and what it added are left out, with
 * nothing written to the item.
 */
export declare function overlayMarkerOff(effect: ActiveEffect.Implementation): boolean;
/** The ids of an item's activities and effects its overlay takes away (while its marker acts) */
export declare function overlayRemovedParts(item: Item.Implementation): {
    activities: Set<string>;
    effects: Set<string>;
};
/** The overlay item that matches the item (whether or not overlays apply to it) */
export declare function overlayItemFor(item: Item.Implementation): Item.Implementation | undefined;
/**
 * The overlays that are for the item (identifier, ruleset, type, ids) but change an activity it lacks: an item built
 * another way than the one the overlay was written for (an older copy of it), which no overlay is applied to
 */
export declare function overlayMisfits(item: Item.Implementation): {
    overlay: Item.Implementation;
    source: string;
    missing: string[];
}[];
/**
 * How many items in the world the overlay acts on now (actors' items, and unlinked tokens' on any scene). A token's
 * items are its actor's, less those its delta changes or deletes, plus those its delta holds. Only a token whose delta
 * holds an item of an identifier the overlay is looked up under is built (token.actor), for that item: building one
 * costs ~20 ms, and the stored identifier is the built item's.
 */
export declare function overlayReach(overlay: Item.Implementation): number;
type ItemUpkeep = Item.UpdateData & {
    _id: string;
};
/**
 * Add (or replace, for a new version) the data part of the overlay matching the item, if it lacks anything. One check
 * at a time per item: settings changes and item updates each start one, and two at once would both change its marker.
 * @param item an actor's item; one not on an actor is left alone
 * @param upkeep given: what is to be kept on the item itself (itemUpkeep) is added to it, for its actor's one write
 */
export declare function applyOverlayData(item: Item.Implementation, upkeep?: ItemUpkeep[]): Promise<boolean>;
/** The matching overlay's name and version, for an item's view */
export declare function overlayNoteFor(item: Item.Implementation): {
    name: string;
    version: string;
    stands: boolean;
    uuid: string;
} | undefined;
/**
 * "Make it mine": what its overlay gives an actor's item becomes the item's own (the changed fields written, the
 * overlay's entries stored on the item, its activities and its effects, what the overlay added kept), and overlays
 * are switched off for it. False when no overlay is acting on the item.
 */
export declare function adoptOverlay(item: Item.Implementation): Promise<boolean>;
/** On the active GM: an item created on an actor, or with its actor, gets its overlay's data part; at ready, the world's actors' items */
export declare function watchOverlayData(): void;
/** The world setting changed (every client): rules looked up again and markers prepared again; the active GM brings the items' own data up to date */
export declare function overlaySettingChanged(): Promise<void>;
export declare function applyOverlayDataToWorld(): Promise<void>;
/**
 * The overlays in a compendium, registered as rules of `source` (a module's id; midi's own pack at ready), and their
 * data parts brought to the world's items (the active GM, once registrations settle)
 * @param packId the Item compendium's id
 * @param source who provides the overlays: a module's id
 * @param options `quiet`: no world pass of its own (registerOverlayPacks: one after them all)
 */
export declare function registerOverlayPack(packId: string, source: string, options?: {
    quiet?: boolean;
}): Promise<number>;
/**
 * A compendium's overlays no longer registered (the GM unmarked it)
 * @param packId the compendium's id
 */
export declare function unregisterOverlayPack(packId: string): number;
export declare const OVERLAY_PACKS_SETTING = "OverlayPacks";
/** Every overlay compendium registered: those marked in a manifest, then the GM's */
export declare function registerOverlayPacks(): Promise<number>;
export interface OverlaySourceRow {
    id: string;
    label: string;
    priority: number;
    fallback: number;
    on: boolean;
}
/** Every source with an overlay or a rule, highest priority first, for the settings panel */
export declare function overlaySources(): OverlaySourceRow[];
/** The panel's rows stored: a source left on at its own priority is not stored */
export declare function setOverlaySources(rows: {
    id?: string;
    priority?: number | string;
    on?: boolean;
}[]): Promise<void>;
export declare function registerOverlayPackSetting(): void;
/** The GM marks an Item compendium as holding overlays, or not (a manifest's mark can't be changed) */
export declare function watchOverlayPackMenu(): void;
export declare function registerWorldOverlays(): number;
/** What an overlay carries for an item against its base: its changed fields, entries, and the activities and effects the base lacks */
export interface OverlayDiff {
    changes: OverlayChange[];
    /** By activity id: a stub with its entries (the base has the activity), or the whole activity */
    activities: Record<string, unknown>;
    effects: ActiveEffect.CreateData[];
    ownEntries?: Entry[];
    /** Differences an overlay can't carry (a list can't be one change) */
    unsaid: string[];
    /** The base's activities and effects the item no longer has, or that the overlay carries in their place */
    removes: OverlayRemoval[];
    /** A base part's id and the id of the overlay's part carried in its place */
    replaces?: Record<string, string>;
}
/**
 * What an overlay of the item against its base carries; nothing is written. A part the base has with other data is
 * carried whole and the base's removed (an activity also when its applied effects or a list differ).
 * @param item the changed item
 * @param base the item it was made from
 */
export declare function overlayDiff(item: Item.Implementation, base: Item.Implementation): OverlayDiff;
/**
 * An item in memory that takes writes without saving them: the editor's working copy of an overlay's result. Its
 * update, flags and effects change its own data only; its activities' updates go through it (dnd5e's updateActivity).
 */
export declare function workingItem(data: Record<string, unknown>): Item.Implementation;
/**
 * The overlay item rewritten from the item it makes (the editor's working copy) against its base: its changed fields,
 * entries, and the activities and effects the base lacks; its version raised so overlaid items follow. Returns what it
 * couldn't carry.
 */
export declare function writeOverlayFrom(overlay: Item.Implementation, working: Item.Implementation, base: Item.Implementation, diff?: OverlayDiff): Promise<string[]>;
export declare function setOverlayOpener(open: (overlay: Item.Implementation) => void): void;
/**
 * Edit an item as an overlay: the world's overlay for its identifier (made empty when there is none, against the
 * item's compendium source), to open in the entry editor as the item it makes.
 * @param item the item to overlay: a compendium's own, or one with a compendium source
 */
export declare function overlayToEdit(item: Item.Implementation): Promise<Item.Implementation | undefined>;
/**
 * The difference between an item and its base (its compendium source) as a world overlay item: the item's entries if
 * changed; an effect or activity the base has, as a stub with its entries if they changed; one the base lacks, whole
 * (the data part). Saving again for the same identifier updates that overlay and its version. Registered at once.
 * @param item the changed item; it needs a compendium source to compare with
 */
export declare function saveAsOverlay(item: Item.Implementation): Promise<Item.Implementation | undefined>;
export declare function watchOverlayAuthoring(): void;
export interface AutomationRow {
    item: string;
    identifier?: string;
    status: string;
    detail?: string;
}
export interface OverlayRow {
    name: string;
    source: string;
    identifier: string;
    rules?: string;
    version: string;
    baseChanged?: boolean;
    base?: string;
}
/** For each of the actor's items with an identifier something matches: what automates it, or why an overlay doesn't */
export declare function actorAutomation(actor: Actor.Implementation): AutomationRow[];
/** The registered overlays, each with whether its base changed since it was saved */
export declare function overlayRows(): Promise<OverlayRow[]>;
/** For the TroubleShooter: the world's actors and the viewed scene's unlinked tokens, those with anything to show */
export declare function automationReport(): Promise<{
    actors: {
        name: string;
        rows: AutomationRow[];
    }[];
    overlays: OverlayRow[];
}>;
export interface OverlaySummaryRow {
    index: number;
    key: string;
    path: string;
    label: string;
    value: string;
    condition: boolean;
}
export interface OverlaySummary {
    identifier: string;
    rules?: string;
    type?: string;
    version: string;
    base?: {
        name: string;
        uuid: string;
    };
    baseChanged?: boolean;
    /** Its changed fields: the item's, then each activity's */
    groups: {
        label: string;
        rows: OverlaySummaryRow[];
    }[];
    /** What else it carries: activities and effects, whole (the base lacks them) or only their entries */
    parts: {
        kind: "activity" | "effect";
        name: string;
        whole: boolean | undefined;
        entries: number; /** Taken away from the base */
        removed?: true;
        enchantment?: boolean;
    }[];
    entries: number;
}
/** An item the overlay is for: the base it was saved against, else an item of its identifier in the world or dnd5e's packs */
export declare function overlayBase(overlay: Item.Implementation, flag: OverlayFlag): Promise<Item.Implementation | undefined>;
export declare function overlaySummary(overlay: Item.Implementation): Promise<OverlaySummary | undefined>;
/** One changed field of an overlay set (or, with no value, removed); its version raised so overlaid items follow */
export declare function setOverlayChange(overlay: Item.Implementation, index: number, value: string | undefined): Promise<void>;
export {};
