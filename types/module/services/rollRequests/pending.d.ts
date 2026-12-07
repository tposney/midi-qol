import type { QueueSaveRollOptions, SaveDetails, TokenOrDocument } from "../../../globals.js";
import { type WaitChoice, type WaitChoiceSpec } from "../../lib/playerWaits.js";
import { type SaveRequestKind } from "../../utils.js";
type SaveResult = Roll[] | Roll | null;
/** What a use adds to its pending saves: the player list's entries and the record of a message that answered */
export interface PendingSavesHost {
    /** The player list's entries end with it */
    owner: object;
    /** The item a player-list entry names */
    itemName(): string;
    /** What the GM can answer a player's save with from the player list */
    gmChoices(saveDetails: SaveDetails, player: User, showRoll: boolean): Partial<Record<WaitChoice, WaitChoiceSpec<SaveResult>>>;
    /** A roll message answered a save */
    answeredBy?(message: ChatMessage.Implementation): void;
}
export declare class PendingSaves {
    #private;
    constructor(host?: PendingSavesHost);
    /** A save now waiting for its answer: its key (the token's uuid; a random one for a token with none) and its result */
    wait(target: TokenOrDocument, kind?: SaveRequestKind): {
        key: string;
        promise: Promise<SaveResult>;
    };
    has(key: string | null | undefined): boolean;
    kindOf(key: string): SaveRequestKind | undefined;
    /** A deadline for the save at `key` (the chat card's takeover); cleared when it is answered */
    setTimeout(key: string, timeout: ReturnType<typeof setTimeout>): void;
    /** Answer the save at `key`; false when none waits there */
    answer(key: string | null | undefined, value: SaveResult | Roll.Any): boolean;
    /** Stop waiting at `key` and return its resolver: nothing else answers it meanwhile (a takeover that rolls first) */
    take(key: string | null | undefined): ((value: SaveResult) => void) | undefined;
    /** Stop waiting at `key` without an answer (the GM answered from the player list) */
    cancel(key: string | null | undefined): void;
    /**
     * The key of the save a token waits for, from an answer that names the token by id (Monk's TokenBar, a chat roll's
     * speaker): by its TokenDocument uuid when the answer's scene gives one that waits (a token id is unique only within a
     * scene), else by the id alone (an answer whose speaker scene isn't the token's)
     */
    keyForToken(tokenId: string | null | undefined, sceneId?: string | null): string | undefined;
    /** The keys of the saves an actor's tokens wait for, in the order asked */
    keysForActor(actorUuid: string | null | undefined): string[];
    /** A save of this actor's (by any of its tokens) is waited for */
    awaitsActor(actor: Actor.Implementation): boolean;
    /** An actor's roll answers one of its tokens' pending saves (two tokens of one linked actor each get one); false: none waits */
    answerActor(actorUuid: string | null | undefined, roll: SaveResult | Roll.Any): boolean;
    /**
     * A roll message by a token answers its pending save: only a roll of the kind asked for (not an initiative roll, nor
     * another roll by the token). A hook handler: always true.
     */
    answerMessage(message: ChatMessage.Implementation): true;
    /**
     * A player's save that wasn't asked through the request core goes on the player list, with the GM's choices (the GM
     * answers for them); with no host, or the GM's own, it isn't listed
     * @param options the save request: its target, save details, roll and player
     * @param answer the adapter's answer for it; returned, listed or not
     */
    withPlayerWait(options: QueueSaveRollOptions, answer: Promise<SaveResult>): Promise<SaveResult>;
    get size(): number;
    /** For debugging: the keys waiting */
    keys(): string[];
}
export {};
