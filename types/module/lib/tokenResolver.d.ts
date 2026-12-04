import { tokenOf } from "./tokenDocumentSet.js";
export { tokenOf };
type Point = {
    x: number;
    y: number;
};
export type TokenRef = Actor.Implementation | TokenDocument.Implementation | Token.Implementation | Item.Implementation | ActiveEffect.Implementation | string | null | undefined;
export interface TokenForOptions {
    /** Only this scene's tokens (default: the viewed scene's, else any scene's) */
    scene?: Scene.Implementation | null;
    /** Prefer the token nearest this one or this point (same scene) */
    near?: TokenDocument.Implementation | Point | null;
    /** A token usable on the viewed canvas: midi's stand-in when none of the actor's is drawn there */
    create?: boolean;
}
/**
 * Whether the document is midi's in-memory stand-in for an actor with no usable token
 * @param token the TokenDocument to test
 */
export declare function isEphemeralToken(token: TokenDocument.Implementation | null | undefined): boolean;
/**
 * The TokenDocument for an actor, token, uuid, item or effect (see above)
 * @param ref an actor, token document, canvas Token, item, effect, or a uuid or world actor id
 * @param options `scene`: only that scene's tokens; `near`: prefer the token nearest this token or point; `create`: midi's stand-in when none is drawn on the viewed scene
 */
export declare function tokenFor(ref: TokenRef, options?: TokenForOptions): TokenDocument.Implementation | undefined;
/**
 * The started combat a token is in. Core's `TokenDocument#combatant` looks only in the viewed combat (`game.combat`),
 * which is another one when a world runs several (a scene-less one, another scene's): every started combat is asked.
 */
export declare function combatOfToken(token: TokenDocument.Implementation | null | undefined): Combat.Implementation | undefined;
