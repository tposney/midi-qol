type TokenObject = foundry.canvas.placeables.Token;
type Mode = "select" | "target";
/** The tokens at a canvas point the user sees (for "select", only those they can select), in the picker's order */
export declare function tokenStack(point: {
    x: number;
    y: number;
}, mode: Mode): TokenObject[];
export declare function closeStackPicker(): void;
/** Show the stack's portraits at the screen point (none for a single token) */
export declare function showStackPicker(stack: TokenObject[], screen: {
    x: number;
    y: number;
}, mode: Mode): void;
type ClickEvent = {
    clientX?: number;
    clientY?: number;
    shiftKey?: boolean;
    getLocalPosition?(target: unknown): {
        x: number;
        y: number;
    };
};
/** After a click that selects or targets: the picker on a stack; selecting, the one token there the user can select */
export declare function stackPickerAfterClick(event: ClickEvent, mode?: Mode): void;
/** The token layer's left click (on no token the user can control): the one there that is theirs, or the picker */
export declare function tokenLayerClickWrapper(this: unknown, wrapped: (event: ClickEvent) => unknown, event: ClickEvent): unknown;
export declare function registerStackPicker(): void;
export {};
