import type { Activity } from "../../globals.js";
type ActivityLike = Activity & {
    id: string;
    consumption?: {
        spellSlot?: boolean;
    };
    item: Item.Implementation;
};
/** The activity is used after its spell is cast (inferred: see above) */
export declare function isAfterCast(activity: ActivityLike): boolean;
/** The spell is running: concentrated on, an effect from it on the caster, or a creature it summoned in play */
export declare function isSpellRunning(item: Item.Implementation): boolean;
/** A spell the caster hasn't prepared (one whose method prepares, left unprepared) */
export declare function isUnprepared(item: Item.Implementation): boolean;
export {};
