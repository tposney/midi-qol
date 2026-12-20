import type { QueueSaveRollOptions, SaveDetails, TokenOrDocument } from "../../../globals.js";
import { type WaitChoice, type WaitChoiceSpec } from "../../lib/playerWaits.js";
import { type SaveRequestKind } from "../../utils.js";
type SaveResult = Roll[] | Roll | null;
/** The use: for its saves' player-list entries */
export interface PendingSavesHost {
    owner: object;
    itemName(): string;
    gmChoices(saveDetails: SaveDetails, player: User, showRoll: boolean): Partial<Record<WaitChoice, WaitChoiceSpec<SaveResult>>>;
    answeredBy?(message: ChatMessage.Implementation): void;
}
export declare class PendingSaves {
    #private;
    constructor(host?: PendingSavesHost);
    /** Keyed by the token's uuid (random for a token with none). `waiting`: still this save, for a deadline to check before taking over */
    wait(target: TokenOrDocument, kind?: SaveRequestKind): {
        key: string;
        promise: Promise<SaveResult>;
        waiting: () => boolean;
    };
    has(key: string | null | undefined): boolean;
    /** False when none waits at `key` */
    answer(key: string | null | undefined, value: SaveResult | Roll.Any): boolean;
    /** Nothing else answers `key` while the caller rolls (a takeover) or after a GM answered */
    take(key: string | null | undefined): ((value: SaveResult) => void) | undefined;
    /**
     * By the token's uuid when the answer's scene gives one that waits (a token id is unique only within a scene), else by
     * the id alone (an answer whose speaker scene isn't the token's)
     */
    keyForToken(tokenId: string | null | undefined, sceneId?: string | null): string | undefined;
    /** In the order asked */
    keysForActor(actorUuid: string | null | undefined): string[];
    answerActor(actorUuid: string | null | undefined, roll: SaveResult | Roll.Any): boolean;
    /** Only a roll of the kind asked for answers (not initiative, nor another roll). A hook handler: always true */
    answerMessage(message: ChatMessage.Implementation): true;
    /** Not asked through the request core, so listed here for the GM to answer; not the GM's own */
    withPlayerWait(options: QueueSaveRollOptions, answer: Promise<SaveResult>): Promise<SaveResult>;
    get size(): number;
    keys(): string[];
}
export {};
