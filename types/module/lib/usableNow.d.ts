import type { Activity } from "../../globals.js";
type UsableActivity = Activity & {
    activity?: {
        id?: string;
    };
    relativeUUID?: string;
    _prepareUsageConfig?(config: object): object;
    _prepareUsageUpdates?(config: object, options: object): Promise<unknown>;
};
/**
 * Whether the creature could use the activity now, the action economy aside (MidiQOL.economy.usableNow): dnd5e
 * allows it, an attuned item, a prepared spell with a slot of its level or higher, and dnd5e's consumption check
 * passes (uses, quantity). A forward (dnd5e's free casting of a granted spell) is checked as the activity it forwards
 * to, paying the forward's consumption, with no slot.
 * @param activity the activity
 * @param actor the creature (default: the activity's)
 * @param options `ignoreSpellLimits`: a spell's preparation, slot and consumption not checked (*Ignore spell reaction restriction*)
 */
export declare function usableNow(activity: UsableActivity, actor?: Actor.Implementation | undefined, options?: {
    ignoreSpellLimits?: boolean;
}): Promise<boolean>;
export interface Uses {
    /** The activity or item whose uses they are */
    holder: Item.Implementation | Activity;
    kind: "activity" | "item";
    value: number;
    max: number;
    spent: number;
    /** Spend up to `n` (default 1), no more than are left: how many were spent */
    spend(n?: number): Promise<number>;
    /** Give back up to `n` (default 1) */
    refund(n?: number): Promise<void>;
}
/**
 * The uses that count for an activity or item (MidiQOL.economy.uses): an activity's own when it has them, else its
 * item's; an item's. None when neither has a maximum.
 * @param document an activity or an item
 * @param options `itemOnly`: an activity's item's uses, not its own
 */
export declare function usesOf(document: Activity | Item.Implementation | null | undefined, options?: {
    itemOnly?: boolean;
}): Uses | undefined;
export {};
