import { type OverlayMode } from "../lib/entries/overlays.js";
import { type OverlayShow, type EditorState } from "./entryEditorState.js";
/** An overlay's base found once (the item it was saved against, else one of its identifier), then what is shown loaded */
export declare function resolveOverlay(ed: EditorState): Promise<void>;
/** Load what an overlay is shown as: its base with it applied (an item in memory, never saved), its base, or itself */
export declare function showOverlay(ed: EditorState, show: OverlayShow): void;
/** The overlay's result being edited: the working copy, whose changes Save writes to the overlay as its difference from the base */
export declare function overlayWorking(ed: EditorState): boolean;
/** An actor's item an overlay matches: the overlay's name, whether it applies to this item, and what can be done about it */
export declare function itemOverlayContext(ed: EditorState): {
    label: string;
    stands: boolean;
    modes: {
        value: OverlayMode;
        label: string;
        selected: boolean;
    }[];
} | undefined;
/** An overlay item: what it matches and what it changes, compared with its base */
export declare function overlayEditable(ed: EditorState): boolean;
/**
 * What of the working copy an overlay can't say, as it stands: a row of the base changed (the overlay only adds, so
 * the base's still runs beside it) or removed, an activity or effect of the base removed.
 */
export declare function overlayLimits(ed: EditorState): string[];
export declare function overlayContext(ed: EditorState): Promise<{
    matches: string;
    base: string;
    baseChanged: boolean | undefined;
    editable: boolean;
    working: boolean;
    reach: string;
    limits: string[];
    count: number;
    shows: {
        value: OverlayShow;
        label: string;
        active: boolean;
    }[] | undefined;
    groups: {
        label: string;
        rows: {
            index: number;
            key: string;
            label: string;
            words: string;
            code: boolean;
        }[];
    }[];
    parts: string[];
} | undefined>;
