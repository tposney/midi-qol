type Renderable = {
    prototype: {
        _renderInner(...args: unknown[]): Promise<unknown>;
    };
};
export type ArgonCore = {
    ARGON: {
        MAIN: {
            BUTTONS: {
                ItemButton: Renderable;
                ActionButton: Renderable;
                ButtonPanelButton: Renderable;
            };
        };
    };
    prototype: {
        _onControlToken(...args: unknown[]): unknown;
    };
};
export declare function setupArgon(): void;
export {};
