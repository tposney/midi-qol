import { defineService } from "../../api/services.js";
import { getTokenDocument } from "../../utils.js";
export interface Point {
    x: number;
    y: number;
}
export type ForcedDirection = "push" | "pull" | "slide";
export interface ForcedMoveRequest {
    token: TokenDocument.Implementation;
    direction: ForcedDirection;
    /** In the scene's units, positive; a hook may change it (0 cancels) */
    distance: number;
    /** push: away from it; pull: towards it */
    source?: TokenDocument.Implementation;
    /** push / pull from or towards a point when there is no source token (an area's centre) */
    point?: Point;
    /** slide: the direction in degrees (0 = east, clockwise) */
    angle?: number;
}
export interface ForcedMoveResult {
    /** How far the creature was moved (0: not moved) */
    moved: number;
}
export interface ForcedMovementProvider {
    move(request: ForcedMoveRequest): Promise<ForcedMoveResult>;
}
declare module "../../api/services.js" {
    interface MidiServices {
        forcedMovement: ForcedMovementProvider;
    }
}
export declare let forcedMovementService: ReturnType<typeof defineService<ForcedMovementProvider>>;
/** midi's forced movement action: as dnd5e's `fall` and CAT's `catForce`, never chosen by a user, costing nothing */
export declare const FORCED_ACTION = "forced";
export declare function registerForcedAction(): void;
/** The angle (radians) the request moves the token along, or undefined when it has no direction */
export declare function forcedAngle(request: ForcedMoveRequest): number | undefined;
/** A pull goes no nearer than adjacent to its source (or onto its point) */
export declare function forcedDistance(request: ForcedMoveRequest): number;
/** midi's provider: along the line in whole spaces, short of an occupied space; walls stop it (Foundry's move) */
export declare const midiForcedMovement: ForcedMovementProvider;
/** CAT's slideToken (CAT 0.1.x), registered for CAT by midi's CAT integration */
export declare const catForcedMovement: ForcedMovementProvider;
export declare function defineForcedMovementService(): void;
type TokenRef = Parameters<typeof getTokenDocument>[0];
declare function run(request: ForcedMoveRequest): Promise<ForcedMoveResult>;
/** Move a creature without using its movement (push, pull, slide), through the forced movement provider (midi's, or CAT's). */
export declare const forcedMovement: {
    push(target: TokenRef, options: {
        from: TokenRef | Point;
        distance: number;
    }): Promise<ForcedMoveResult>;
    pull(target: TokenRef, options: {
        towards: TokenRef | Point;
        distance: number;
    }): Promise<ForcedMoveResult>;
    slide(target: TokenRef, options: {
        angle: number;
        distance: number;
    }): Promise<{
        moved: number;
    }>;
    move: typeof run;
};
export {};
