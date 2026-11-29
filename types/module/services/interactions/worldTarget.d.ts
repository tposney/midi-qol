import type { InteractionTarget } from "./registry.js";
export type WorldTarget = WallDocument.Implementation | TileDocument.Implementation | RegionDocument.Implementation;
type Ref = WorldTarget | foundry.canvas.placeables.PlaceableObject.Any | string | null | undefined;
export declare const isWorldTargetable: (doc: unknown) => doc is WorldTarget;
/** The user's world target (default: this user's); none when it is gone */
export declare function worldTarget(user?: User.Implementation | null | undefined): WorldTarget | undefined;
/** Targets it (this user). releaseOthers (default): the user's token targets are released, as T does without Shift */
export declare function setWorldTarget(ref: Ref, { releaseOthers }?: {
    releaseOthers?: boolean;
}): Promise<WorldTarget | undefined>;
export declare function clearWorldTarget(): Promise<void>;
/** Targets it, or clears it when it is already the target */
export declare function toggleWorldTarget(ref: Ref, options?: {
    releaseOthers?: boolean;
}): Promise<WorldTarget | undefined>;
/** What an interaction of the subject acts on: its user's world target (on its scene), else the first token target */
export declare function interactionTarget(subject: TokenDocument.Implementation | undefined): InteractionTarget | undefined;
type Box = {
    x: number;
    y: number;
    width: number;
    height: number;
};
/** A tile's rectangle: its position is its anchor (Foundry 14: the centre unless changed), not its top left corner */
export declare function tileBox(tile: TileDocument.Implementation): Box;
/** The world-targetable placeable at a canvas point for this user: a hovered door, the top tile, a region it can see */
export declare function placeableAt(point: {
    x: number;
    y: number;
}): WorldTarget | undefined;
/** Redraws every active user's world target reticle on this client */
export declare function drawWorldTargets(): number;
export declare function registerWorldTargetKeybinding(): void;
export declare function setupWorldTargets(): void;
export declare const worldTargetApi: {
    get: typeof worldTarget;
    set: typeof setWorldTarget;
    clear: typeof clearWorldTarget;
    toggle: typeof toggleWorldTarget;
    at: typeof placeableAt;
    draw: typeof drawWorldTargets;
    interactionTarget: typeof interactionTarget;
};
export {};
