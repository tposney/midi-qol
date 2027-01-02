/** Redraw a token (its visibility, size and alpha) after it goes in or comes out */
export declare function redrawInside(token: TokenDocument.Implementation | undefined): void;
export declare function registerInsideLookSetting(): void;
/** How a token inside another is drawn: its visibility (libWrapper, the public isVisible) and its ghost look */
export declare function setupInsideLook(): void;
