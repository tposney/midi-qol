type ArgonPanel = {
    label?: string;
    maxActions?: number | null;
    currentActions?: number | null;
    _buttons?: ArgonButton[];
    updateActionUse?(): void;
};
export type ArgonButton = {
    element?: HTMLElement | null;
    activity?: {
        uuid?: string;
    } | null;
    item?: unknown;
    parent?: ArgonButton | ArgonPanel | null;
    button1?: ArgonButton;
    button2?: ArgonButton;
    render?(): unknown;
};
export type ArgonCore = {
    prototype: {
        _onControlToken(...args: unknown[]): unknown;
    };
};
export declare function setupArgon(): void;
export {};
