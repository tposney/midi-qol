import { ObjectSettings } from "./ObjectSettings.js";
import type { Activity } from "../../globals.js";
type RulesDocument = (Item.Implementation | ActiveEffect.Implementation) & {
    update(data: object): Promise<unknown>;
};
/** A module's document that holds rules (registerHome: Midi QOL World's objects) */
type HomeDocument = foundry.abstract.Document.Any & {
    update(data: object): Promise<unknown>;
};
/** An activity: its rules are its `midiEntries` */
type RuledActivity = Activity & {
    uuid: string;
    name?: string;
    item?: Item.Implementation;
    midiEntries?: unknown;
    regionBehavior?: {
        enabled?: boolean;
    };
    update(data: object, operation?: object): Promise<unknown>;
};
type Ruled = RulesDocument | HomeDocument | RuledActivity;
/**
 * Midi's rules form for a document (an item with its activities' and effects' rules, an effect, an activity, a
 * module's object): its Midi QOL settings at the Rules part, one window per document, brought to the front when open
 * @param doc the document
 * @param rule a rule shown open: what holds it, its id
 * @returns the window
 */
export declare function openRulesAt(doc: Ruled & {
    uuid: string;
}, rule?: {
    uuid: string;
    id: string;
}): ObjectSettings;
/** Asks, naming what the rules can't say, then replaces the effect's OverTime changes by rules; opens its Rules part */
export declare function convertOvertimeAsked(effect: ActiveEffect.Implementation): Promise<boolean>;
/** Asks, naming the lines that stay in the table, then keeps the item's on-use macro lines as rules; opens its Rules part */
export declare function convertOnUseAsked(item: Item.Implementation): Promise<boolean>;
export declare function registerEntriesPart(): void;
export {};
