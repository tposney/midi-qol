import type { Activity, RollDialogConfig, RollMessageConfig, RollProcessConfig } from "../../globals.js";
import { type AddedActivity } from "../lib/addedActivities.js";
type RollDamage = (config?: RollProcessConfig, dialog?: RollDialogConfig, message?: RollMessageConfig) => Promise<Roll[] | void>;
/** The MIXED wrap registered on `type`'s rollDamage */
export declare function rollDamageWrapper(type: string): (this: Activity, wrapped: RollDamage, config?: RollProcessConfig, dialog?: RollDialogConfig, message?: RollMessageConfig) => Promise<void | Roll<import("fvtt-types/src/utils/index.mjs").EmptyObject>[]>;
/** The damage (and formula) dialog by the activity's Force damage dialog property, else by fast-forward */
export declare function dialogByProperty(activity: Activity, config: RollProcessConfig): boolean;
/**
 * Roll the other damage: each of the use's added activities rolls its own (the item's own other activity, the loaded
 * ammunition's activity: SRD ammunition such as Arrow of Slaying carries its damage on an activity of its own).
 * An activity added as the use ran is rolled once: a later roll of the others keeps its rolls.
 * @param only roll just these (one added after the use's damage was rolled), keeping the others' rolls
 * @returns The other damage rolls, or undefined if none were rolled
 */
export declare function rollOtherDamage(activity: Activity, config: RollProcessConfig, dialog: RollDialogConfig, only?: AddedActivity[]): Promise<Roll[] | undefined>;
/** midi's damage roll on each type it adopted, and its damage configuration; once, from setupActivities */
export declare function installDamageRolls(): void;
export {};
