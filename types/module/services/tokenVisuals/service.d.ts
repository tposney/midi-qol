import { defineService } from "../../api/services.js";
export declare const TOKEN_VISUAL_KINDS: readonly ["duplicates", "blur", "glow", "shield", "shimmer"];
/** As stored on an effect */
export interface VisualSpec {
    kind: string;
    count?: number | string;
    color?: string;
    file?: string;
}
/** What a token should show, one per kind */
export interface TokenVisual {
    kind: string;
    count?: number;
    color?: string;
    file?: string;
    /** The effect it comes from (the first, when several show the kind) */
    effectUuid: string;
}
export interface TokenVisualsProvider {
    /** The kinds it draws; others are not passed to it */
    kinds: readonly string[];
    /** It plays a visual's `file` (a Sequencer database path or a file) */
    files?: boolean;
    /** Make the token show exactly these (an empty list: nothing of midi's) */
    show(token: TokenDocument.Implementation, visuals: readonly TokenVisual[]): void | Promise<void>;
}
declare module "../../api/services.js" {
    interface MidiServices {
        tokenVisuals: TokenVisualsProvider;
    }
}
export declare let tokenVisualsService: ReturnType<typeof defineService<TokenVisualsProvider>>;
export declare function defineTokenVisualsService(): void;
/** The providers that may draw, best first: available and not switched off */
export declare function usableTokenVisualProviders(): {
    id: string;
    label: string;
    provider: TokenVisualsProvider;
}[];
/** The provider that draws a visual: the best usable one that draws its kind (and plays its file, when it has one) */
export declare function tokenVisualProviderFor(visual: {
    kind: string;
    file?: string;
}, usable?: {
    id: string;
    label: string;
    provider: TokenVisualsProvider;
}[]): {
    id: string;
    label: string;
    provider: TokenVisualsProvider;
} | undefined;
/** A visual's count: a number, or a formula over the effect's entry state */
export declare function visualCount(count: number | string, effect: ActiveEffect.Implementation): number | undefined;
/**
 * What `token` should show: its actor's applied effects' visuals
 * @param token the token whose actor's effects are read
 */
export declare function tokenVisuals(token: TokenDocument.Implementation): TokenVisual[];
/**
 * Bring `token` up to date; `force`: even when nothing seems to have changed (it was redrawn)
 * @param token the token whose visuals are shown
 * @param force show them even when they are what was last shown
 */
export declare function refreshTokenVisuals(token: TokenDocument.Implementation, force?: boolean): Promise<unknown>;
/** Every token on the canvas */
export declare function refreshAllTokenVisuals(force?: boolean): Promise<unknown>;
export declare function setupTokenVisuals(): void;
