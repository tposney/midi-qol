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
}
/** A change's stored text as the value its field takes */
export declare function changeValue(value: unknown): unknown;
/** The base item with the overlay applied (a copy: neither is changed), and what the overlay added and changed */
export declare function mergeOverlay(base: Stored, overlay: Stored): {
    merged: Stored;
    marks: OverlayMarks;
};
export {};
