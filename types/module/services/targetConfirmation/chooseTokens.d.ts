import { defineService } from "../../api/services.js";
export interface ChooseTokensRequest {
    tokens: readonly (Token.Implementation | TokenDocument.Implementation)[];
    /** Fewest to choose (default 1; 0 allows choosing none). */
    min?: number;
    /** Most to choose (default 1). */
    max?: number;
    title?: string;
    /** A line above the list. */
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
/** The ticked tokens' indexes; no more than `max` ticked, the confirm button only with at least `min` */
export declare function registerChooseTokensForm(): void;
declare module "../../api/services.js" {
    interface MidiServices {
        chooseTokens: ChooseTokensProvider;
    }
}
export declare let chooseTokensService: ReturnType<typeof defineService<ChooseTokensProvider>>;
export declare function defineChooseTokensService(): void;
/**
 * The active provider's choice (midi's dialog by default): the chosen tokens' documents, or null when cancelled.
 * @param request `tokens`: those offered; `min`, `max`: how many may be chosen (default 1); `title`, `hint`: the dialog's text; `from`: the token distances are shown from; `preselected`: those ticked to start with; `actor`: whose choice it is (asked of its player)
 */
export declare function chooseTokens(request: ChooseTokensRequest): Promise<TokenDocument.Implementation[] | null>;
