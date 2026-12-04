import { TokenOrDocument } from "../../globals.js";
export declare const CONTEST_NOTE_KIND = "midi-qol.contest";
export type ContestNoteData = {
    flavor: string;
    sides: Record<"source" | "target", {
        name: string;
        uuid?: string;
        label: string;
    }>;
    /** A roll was never made. */
    incomplete?: boolean;
};
export declare function setupContestNote(): void;
/**
 * A contest: each side's owner (else the GM) is asked for their check, skill check or save, and the totals compared.
 * With a card, the contest is drawn as a note on it; otherwise the result is its own message. `result` is the source's
 * total less the target's, undefined when a roll is invalid or missing.
 * @param data `source`, `target`: each a `token`, `rollType` ("abil"/"test", "skill" or "save"), `ability` (or skill)
 * and `rollOptions`; `rollOptions`: for both; `itemCardUuid`: the card for the note; `flavor`; `displayResults`: false
 * shows nothing; `success`, `failure`, `drawn`: called with the rolls on that outcome
 */
export declare function contestedRoll(data: {
    source: {
        rollType: string;
        ability: string;
        token: TokenOrDocument | string;
        rollOptions: any;
    };
    target: {
        rollType: string;
        ability: string;
        token: TokenOrDocument | string;
        rollOptions: any;
    };
    displayResults: boolean;
    itemCardUuid: string;
    flavor: string;
    rollOptions: any;
    success: (results: any) => {};
    failure: (results: any) => {};
    drawn: (results: any) => {};
}): Promise<{
    result: number | undefined;
    rolls: any[];
}>;
