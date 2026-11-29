type TokenObject = foundry.canvas.placeables.Token;
/** Redraw a token (its visibility, size and alpha) after it goes in or comes out */
export declare function redrawInside(token: TokenDocument.Implementation | undefined): void;
export declare function registerInsideLookSetting(): void;
/** The wrappers patching.ts registers (libWrapper, WRAPPER): token method → wrapper */
export declare const INSIDE_LOOK_WRAPPERS: [string, (this: TokenObject, wrapped: () => never) => unknown][];
export {};
