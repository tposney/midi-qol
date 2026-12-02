import { type ConvertedEntry } from "./overtimeConvert.js";
import type { Entry } from "./types.js";
/** An effect's OverTime changes as entries */
export declare function overtimeEntries(effect: ActiveEffect.Implementation, actor: Actor.Implementation): Entry[];
/** How many OverTime changes an effect has (each may be converted to rules) */
export declare const overtimeChangeCount: (effect: ActiveEffect.Implementation) => number;
/** An effect's OverTime changes as the rules that say the same, and what they can't say (overtimeConvert.ts) */
export declare function overtimeConversion(effect: ActiveEffect.Implementation): {
    entries: ConvertedEntry[];
    problems: string[];
};
/**
 * An effect's OverTime changes replaced by rules: the rules added to its own, the changes removed. Its counts under way
 * (`flags.midi-qol.overtime`) are the rules' counts too. Returns what the rules couldn't say; nothing is changed when
 * no change converts.
 */
export declare function convertOvertime(effect: ActiveEffect.Implementation): Promise<{
    converted: number;
    problems: string[];
}>;
/** An effect's counts under way: saves and fails still to go, made permanent */
export declare function overtimeProgress(effect: ActiveEffect.Implementation): {
    savesRemaining?: number;
    failsRemaining?: number;
    permanent?: boolean;
} | undefined;
/** An effect's ActivityOverTime changes as entries: each a use of the named activity at the turn it chooses */
export declare function activityOvertimeEntries(effect: ActiveEffect.Implementation): Entry[];
/** A player's roll from an action save's card (chatMessageHandling), answered by the effect's actionSave entry */
export declare const ACTION_ROLL = "overtime.actionRoll";
export declare function registerOvertimeEntries(): void;
