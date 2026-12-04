import { defineService } from "../../api/services.js";
export interface DieChoice {
    key: string;
    roll: number;
    die: number;
    index: number;
    faces: number;
    result: number;
    label: string;
    /** What the die belongs to, for grouping (its damage type, else the roll's formula) */
    group: string;
}
/** What the picker is asked: plain data, sent to another client as it is */
export interface DicePick {
    title: string;
    prompt: string;
    max: number;
    dice: {
        key: string;
        label: string;
        group: string;
        faces?: number;
        result?: number;
    }[];
    /** Ticked to start with, and the answer when nobody answers in time */
    suggested: string[];
}
/** What the pick is for: the GM's wait chip is the roller's token and ends with its owner (a workflow) */
export interface PickContext {
    tokenUuid?: string;
    owner?: object;
    /** Seconds a player has to pick (the suggested dice taken after); undefined: the player timeout; false or 0: no countdown */
    timeout?: number | false;
}
export interface DiceRerollProvider {
    /** The keys of the dice to reroll (no more than `max`), or undefined when the roller declines */
    pick(pick: DicePick, roller?: Actor.Implementation | null, context?: PickContext): Promise<string[] | undefined>;
}
export interface PickOptions {
    max: number;
    title?: string;
    prompt?: string;
    /** Whose roll: their user picks */
    actor?: Actor.Implementation | null;
    /** Which dice may be picked (default: all that count) */
    allow?: (die: DieChoice) => boolean;
    /** The roller's token (the GM's wait chip) */
    tokenUuid?: string;
    /** What waits for the pick (a workflow): the GM's wait chip ends with it */
    owner?: object;
    /** Seconds a player has to pick (the suggested dice taken after); undefined: the player timeout; false or 0: no countdown */
    timeout?: number | false;
}
export interface RerollOptions extends PickOptions {
    keep?: "new" | "higher" | "lower";
    /** Already picked (no one is asked) */
    picked?: string[];
}
declare module "../../api/services.js" {
    interface MidiServices {
        diceReroll: DiceRerollProvider;
    }
}
export declare let diceRerollService: ReturnType<typeof defineService<DiceRerollProvider>>;
/**
 * The dice that count (active, not discarded) in the rolls
 * @param rolls the rolls whose dice are listed
 */
export declare function diceChoices(rolls: Roll[]): DieChoice[];
/**
 * The dice worth rerolling: below their average, lowest first, up to `count`
 * @param choices the dice chosen among
 * @param count the most keys returned
 */
export declare function suggestLowChoices(choices: DieChoice[], count: number): string[];
export declare const DICE_REQUEST = "midi-qol.chooseDice";
/**
 * The rolls with the dice of `keys` rerolled (copies; the others returned as they are), keeping the new, higher or lower
 * @param rolls the rolls the keys refer to
 * @param keys the keys of the dice to reroll, as `choices` gives them
 * @param keep which result counts: the new one, or the higher or lower of old and new
 */
export declare function rerollChosen(rolls: Roll[], keys: string[], keep?: RerollOptions["keep"]): Promise<Roll[]>;
/**
 * Ask the roller which dice (up to `max`) of the rolls to reroll: the keys (none when declined)
 * @param rolls the roll or rolls picked from
 * @param options `max`: the most dice; `title`, `prompt`: the dialog's text; `actor`: whose roll (their user picks); `allow`: which dice may be picked; `tokenUuid`, `owner`: for the GM's wait chip; `timeout`: seconds a player has
 */
export declare function pickDice(rolls: Roll | Roll[], options: PickOptions): Promise<string[]>;
/**
 * Ask the roller which dice (up to `max`) to reroll, then reroll them: the rolls, changed or as they were
 * @param rolls the rolls picked from
 * @param options as pick's, and `keep`: the new result, or the higher or lower; `picked`: keys already picked (no one is asked)
 */
export declare function rerollDice(rolls: Roll[], options: RerollOptions): Promise<Roll[]>;
export declare function defineDiceRerollService(): void;
