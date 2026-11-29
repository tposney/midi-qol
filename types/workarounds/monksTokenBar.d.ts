export declare function installMonksTokenBar(): void;
/** Run a move of these tokens that Monk's movement modes must not stop (a creature dragged along) */
export declare function withMonksMovementAllowed<T>(tokenIds: (string | null | undefined)[], move: () => Promise<T>): Promise<T>;
