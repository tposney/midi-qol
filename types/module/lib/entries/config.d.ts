import { type FieldOption } from "./editorServices.js";
import type { FoundEntry } from "./types.js";
import type { Activity } from "../../../globals.js";
export interface ConfigField {
    key: string;
    label: string;
    type: "select" | "number" | "text" | "checkbox";
    /**
     * select: its values, a named list (entryOptions) with values of the field's own first, or the owner's items a
     * condition admits (`type`, `name`, `identifier`, `system`: Agonizing Blast's cantrips), by identifier
     */
    options?: readonly FieldOption[] | {
        list: string;
        extra?: readonly FieldOption[];
    } | {
        items: string;
    };
    /** select: several may be chosen (one is stored as itself, several as a list) */
    multiple?: boolean;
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
/**
 * Settings for an automation's creatures from another source: a module that knows those creatures (ember-packs' for
 * Ember's swallowers) adds their values to an automation it doesn't provide, without overlaying the item. By the
 * item's identifier; each creature's values by field key.
 */
export interface CreatureSettings {
    identifier: string;
    byCreature: Record<string, Record<string, unknown>>;
}
/**
 * Register settings for an automation's creatures (also an overlay compendium's item with `flags.midi-qol.creatureSettings`)
 * @param source who provides them: a module's id; its source switch and priority apply
 * @param settings the automation's identifier and each creature's values (keyed as byCreature is)
 * @returns unregisters them
 */
export declare function registerCreatureSettings(source: string, settings: CreatureSettings): () => void;
/**
 * A field's default for the item: its creature's (another source's settings for it first, then the field's own
 * byCreature), else the field's. byCreature names a creature by its compendium source, that source's actor id (the
 * same in dnd5e's and the book's packs), its own id, or its identifier (CAT's, else its name's slug)
 */
export declare function fieldDefault(field: ConfigField, item: ConfigItem): unknown;
/** The item's settings: each field's value, else its default */
export declare function configValues(item: ConfigItem): Record<string, unknown>;
export declare function configOptions(field: ConfigField, item?: ConfigItem): FieldOption[];
/** The item's settings as a schema: what the rules form draws (a select's choices read as it is drawn) */
export declare function configSchema(item: ConfigItem): foundry.data.fields.DataSchema;
/** An item's activity by what a rule calls it: its id, else its identifier (midi's, when set) or its name */
export declare function activityOf(item: Item.Implementation | undefined, ref: unknown): Activity | undefined;
/** The item an entry belongs to: its own, its activity's, or the item an effect came from */
export declare function entryItem(f: FoundEntry): Item.Implementation | undefined;
export {};
