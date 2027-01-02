import { defineService } from "../../api/services.js";
import { type IncomingRequest } from "../../lib/requests.js";
import type { TargetPick } from "../../apps/TargetConfirmation.js";
export interface ChooseTokensRequest {
    tokens: readonly (Token.Implementation | TokenDocument.Implementation)[];
    /** Fewest to choose (default 1; 0 allows choosing none). */
    min?: number;
    /** Most to choose (default 1). */
    max?: number;
    title?: string;
    /** What the choice is for: a line (and an image beside it) above everything else. */
    about?: {
        text: string;
        img?: string;
    };
    /** A line above the list: what to choose. */
    hint?: string;
    /** Show each token's distance from this token. */
    from?: Token.Implementation | TokenDocument.Implementation;
    /** Tokens ticked to start with. */
    preselected?: readonly (Token.Implementation | TokenDocument.Implementation)[];
    /** The creature whose choice it is: asked of its player (else the GM) with the player save countdown; none: this client */
    actor?: Actor.Implementation | null;
}
export interface ChooseTokensProvider {
    /** The chosen tokens' documents, or null when cancelled. */
    choose(request: ChooseTokensRequest): Promise<TokenDocument.Implementation[] | null>;
}
type PickTargets = (pick: TargetPick, request?: IncomingRequest) => Promise<string[] | null>;
declare module "../../api/services.js" {
    interface MidiServices {
        chooseTokens: ChooseTokensProvider;
    }
}
export declare let chooseTokensService: ReturnType<typeof defineService<ChooseTokensProvider>>;
/** `pick` is midi's dialog (passed in to keep this module free of an import cycle with activityHelpers) */
export declare function defineChooseTokensService(pick: PickTargets): void;
/**
 * The active provider's choice (midi's dialog by default): the chosen tokens' documents, or null when cancelled.
 * @param request `tokens`: those offered; `min`, `max`: how many may be chosen (default 1); `title`, `hint`: the dialog's text; `from`: the token distances are shown from; `preselected`: those ticked to start with; `actor`: whose choice it is (asked of its player)
 */
export declare function chooseTokens(request: ChooseTokensRequest): Promise<TokenDocument.Implementation[] | null>;
export {};
