import type { OverlayRemoval } from "./rules.js";
type Stored = Record<string, unknown>;
export interface OverlayFieldChange {
    key: string;
    /** "item", or the activity's id */
    home: string;
    /** The field's path in its home ("range.units") */
    path: string;
    base: unknown;
    value: unknown;
}
export interface OverlayMarks {
    changes: OverlayFieldChange[];
    /** Ids of activities and effects the overlay adds */
    activities: string[];
    effects: string[];
    /** Entries the overlay gives: "item::<id>", "activity:<activity id>:<id>", "effect:<effect id>:<id>" */
    entries: string[];
    /** Ids of the base's activities and effects the overlay takes away */
    removed: {
        activities: string[];
        effects: string[];
    };
}
/** Whether a removal names an activity (its id, else type and name) or an effect (its id, else name) */
export declare function removalMatches(removal: OverlayRemoval, kind: "activity" | "effect", part: {
    type?: unknown;
    name?: unknown;
    id?: unknown;
    _id?: unknown;
}): boolean;
/** The overlay flag's removals, as stored */
export declare function removalsOf(flag: unknown): OverlayRemoval[];
/** A change's stored text as the value its field takes */
export declare function changeValue(value: unknown): unknown;
/** The base item with the overlay applied (a copy: neither is changed), and what the overlay added and changed */
export declare function mergeOverlay(base: Stored, overlay: Stored): {
    merged: Stored;
    marks: OverlayMarks;
};
export {};
