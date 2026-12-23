import { actionKindsOf, movementBudget } from "./movementRules.js";
export { actionKindsOf, movementBudget };
export interface MovementState {
    /** The cost of the movement made this turn (the token's recorded history) */
    spent: number;
    /** The creature's speed for the movement action (walk where it has none of its own) */
    speed: number;
    /** Dashes taken this turn */
    dashes: number;
    allowed: number;
    remaining: number;
    action: string;
    units: string;
    /** Spent is core's recorded movement history, so a planned move's own history cost counts (midi's provider) */
    history?: boolean;
}
/** The extra movement the economy says was taken this turn */
export interface MovementExtras {
    /** Dashes taken (the turn window's counter; the Dashing status set by hand counts as one) */
    dashes: number;
}
export interface MovementProvider {
    /** The token's movement for a movement action with the extras taken, or undefined where nothing limits it */
    state(token: TokenDocument.Implementation, action: string, extras: MovementExtras): MovementState | undefined;
}
declare module "../../api/services.js" {
    interface MidiServices {
        movement: MovementProvider;
    }
}
type MovementRef = Actor.Implementation | TokenDocument.Implementation;
/** dnd5e's speed for a movement action, after conditions, bonus and multiplier; walk where the creature has none */
export declare function speedFor(actor: Actor.Implementation | null | undefined, action: string): number;
/** The extra movement the actor took this turn: the Dashing status says whether, the turn window's counter how many */
export declare function movementExtras(actor: Actor.Implementation): MovementExtras;
/** midi's provider: the combat turn, from the token's recorded movement history (none outside its combat) */
export declare const midiMovement: MovementProvider;
export declare function defineMovementService(): void;
/**
 * The token's movement this turn, from the movement service (midi's: while its combat is running)
 * @param ref the token, or an actor for its token
 * @param action the movement action (default: the token's)
 */
export declare function movementState(ref: MovementRef, action?: string): MovementState | undefined;
export declare const DASHING = "dashing";
export declare const DISENGAGED = "disengaged";
/**
 * A Dash taken: counted on the turn window and the Dashing status set
 * @param actor the actor dashing
 */
export declare function takeDash(actor: Actor.Implementation): Promise<void>;
/**
 * A Disengage taken: the Disengaged status until the turn's end
 * @param actor the actor disengaging
 */
export declare function takeDisengage(actor: Actor.Implementation): Promise<void>;
/**
 * Disengaged: midi's status, or Gambit's Premades' flag (CPR's Disengage items set it)
 * @param actor the actor asked about; false without one
 */
export declare function isDisengaged(actor: Actor.Implementation | null | undefined): boolean;
/** A use of a Dash or Disengage activity takes it (dnd5e's Cunning Action, CPR's Dash and Disengage items, a monster's) */
export declare function setupMovementActions(): void;
/**
 * Forced movement, in dnd5e's form: a movement action that uses none of the creature's movement (costMultiplier 0:
 * dnd5e's fall, Foundry's displace, CAT's catForce, midi's forced) or a teleport. It costs nothing and never provokes.
 * @param action the movement action's id (a key of CONFIG.Token.movement.actions)
 * @param token the token moved, given to the action's cost function
 */
export declare function isForcedAction(action: string | undefined | null, token?: TokenDocument.Implementation): boolean;
interface MoveWaypoint {
    action?: string;
}
export interface PlannedMove {
    method?: string;
    passed?: {
        cost?: number;
        waypoints?: readonly MoveWaypoint[];
    };
    pending?: {
        cost?: number;
        waypoints?: readonly MoveWaypoint[];
    };
    history?: {
        cost?: number;
    };
    constrainOptions?: {
        ignoreCost?: boolean;
    };
}
export type MoveVerdict = {
    verdict: "free";
} | {
    verdict: "ok" | "warn" | "refuse";
    total: number;
    allowed: number;
    remaining: number;
    units: string;
};
/**
 * A move checked against the budget: free (not counted), within it, or past it (warned or refused, as the setting says)
 * @param token the token moving
 * @param move the planned move: its method, its passed and pending waypoints and their costs
 * @param options `gm`: whether the mover is a GM (default: this user); `policy`: used in place of the Enforce movement setting
 */
export declare function checkMovement(token: TokenDocument.Implementation, move: PlannedMove, options?: {
    gm?: boolean;
    policy?: string;
}): MoveVerdict;
export declare function setupMovementEnforcement(): void;
