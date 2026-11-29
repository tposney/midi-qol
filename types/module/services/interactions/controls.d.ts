import { type InteractionResult, type InteractionTarget } from "./registry.js";
type Point = {
    x: number;
    y: number;
};
type Control = PIXI.Container & {
    midiTarget: InteractionTarget;
    midiCentre: Point;
};
/** The creature the user acts with: the controlled token, else their character's on this scene */
export declare function actingToken(): TokenDocument.Implementation | undefined;
/** The acting creature uses the object: the one thing it can do now, or the user's choice (ask: always the choice) */
export declare function useObject(ref: unknown, subject?: TokenDocument | undefined, { ask }?: {
    ask?: boolean;
}): Promise<InteractionResult | undefined>;
/** Redraws the controls: one on each placeable the acting creature has an interaction for (the token layer only) */
export declare function drawObjectControls(): number;
/** The drawn controls (tests, macros) */
export declare const objectControls: () => Control[];
export declare function setupObjectControls(): void;
export {};
