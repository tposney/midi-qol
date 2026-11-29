import { type FieldOption } from "./editorServices.js";
import type { FoundEntry } from "./types.js";
export interface ConfigField {
    key: string;
    label: string;
    type: "select" | "number" | "text" | "checkbox";
    /** select: its values, or a named list (entryOptions) with values of the field's own first */
    options?: readonly FieldOption[] | {
        list: string;
        extra?: readonly FieldOption[];
    };
    default?: unknown;
    /**
     * The default for a creature's item, by the creature (`flags.cat.identifier`, else its name slugified): one
     * automation for an item many creatures share (Swallow: the Giant Toad's damage at the end of its turn)
     */
    byCreature?: Record<string, unknown>;
    hint?: string;
}
type ConfigItem = {
    getFlag?(scope: string, key: string): unknown;
} | undefined;
/** The item's settings: its own, else its rule's (an overlay's) */
export declare function configSpec(item: ConfigItem): ConfigField[];
/** A field's default for the item: its creature's, else the field's */
export declare function fieldDefault(field: ConfigField, item: ConfigItem): unknown;
/** The item's settings: each field's value, else its default */
export declare function configValues(item: ConfigItem): Record<string, unknown>;
export declare function configOptions(field: ConfigField): FieldOption[];
/** The item an entry belongs to: its own, its activity's, or the item an effect came from */
export declare function entryItem(f: FoundEntry): Item.Implementation | undefined;
export {};
