/** Pulsing rings around tokens, seen only by this client, e.g. the tokens a choice applies to. */
export interface TokenHighlight {
    /** Pulse this token's ring brighter (the one being acted on); none when omitted. */
    setActive(token?: Token.Implementation): void;
    remove(): void;
}
export interface TokenHighlightOptions {
    /** Ring colour, default the user's colour. */
    color?: number;
}
/**
 * Draws pulsing rings around tokens, seen only by this client, until `remove()` or the canvas is torn down.
 * @param tokens the tokens to ring
 * @param options `color`: the ring colour, default the user's
 */
export declare function highlightTokens(tokens: Iterable<Token.Implementation>, { color }?: TokenHighlightOptions): TokenHighlight;
