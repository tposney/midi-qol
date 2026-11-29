export interface Rect {
    x: number;
    y: number;
    width: number;
    height: number;
}
export interface Point {
    x: number;
    y: number;
}
export declare function spacesEntered<T>(start: Rect, path: readonly Point[], others: readonly {
    key: T;
    rect: Rect;
}[], gridSize: number): T[];
