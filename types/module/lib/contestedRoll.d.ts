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
