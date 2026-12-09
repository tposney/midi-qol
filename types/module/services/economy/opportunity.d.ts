import { type MovementWatch, type WatchAnchor } from "../../lib/deferredTriggers.js";
import type { Activity } from "../../../globals.js";
import type { ResponseContributor } from "../responses/service.js";
import { meleeReach } from "./reach.js";
import { type DistanceWatch } from "../../lib/entries/movementEvents.js";
export { meleeReach };
interface Position {
    x: number;
    y: number;
    elevation?: number;
    width?: number;
    height?: number;
    level?: string;
}
/**
 * Distance between two token footprints at given positions (a path's points before the move happens), nearest space
 * to nearest space (diagonals by the scene's rule); gridless, edge to edge, or as squares with *Gridded gridless*.
 * Placed tokens are measured by the distance service (getDistance).
 * @param a one footprint: its position, elevation and size in grid spaces
 * @param b the other footprint
 */
export declare function footprintDistance(a: Position, b: Position): number;
export interface OpportunityData {
    movementAction: string;
    forced?: boolean;
}
/**
 * Whether the mover's leaving the reactor's reach provokes it (the "doesn't provoke" rules above)
 * @param mover the token moving
 * @param reactor the token whose reach it leaves
 * @param data `movementAction`: the move's movement action; `forced`: forced movement, which never provokes
 */
export declare function provokes(mover: TokenDocument.Implementation, reactor: TokenDocument.Implementation, data: OpportunityData): Promise<boolean>;
/** midi's "doesn't provoke" rules, handlers of the opportunity.provoke point in this order; a handler of default priority runs after them */
export declare const OPPORTUNITY_ORDER: Readonly<{
    readonly disengaged: 300;
    readonly flags: 200;
    readonly hooks: 100;
}>;
/**
 * The hostiles that could take an opportunity attack at the mover now: in its combat, a reaction left, seeing it, a melee attack
 * @param mover the token moving
 */
export declare function possibleReactors(mover: TokenDocument.Implementation): {
    token: TokenDocument.Implementation;
    reach: number;
}[];
/** A creature whose reach matters to a move: an opportunity attack on leaving it, its own reach events */
interface Watcher {
    token: TokenDocument.Implementation;
    reach: number;
    attacks: boolean;
    enters: boolean;
    leaves: boolean;
    /** Starting a move, or moving, within reach (a readied "moves" trigger) */
    moves?: boolean;
    /** Reach is measured from this space instead of `token` (a readied trigger's place) */
    anchor?: WatchAnchor;
    /** A readied use watching this distance around its readier (lib/deferredTriggers.ts) */
    readied?: MovementWatch;
    key?: string;
    /** A distance the mover's own rule watches around its anchor (`token`): leavesDistance / entersDistance */
    distance?: DistanceWatch;
}
export interface Crossing {
    index: number;
    leaving: Watcher[];
    entering: Watcher[];
}
/**
 * The first place on the path a watcher's reach is crossed: leaving at the last space in reach (index), entering at
 * the first space in it. Leaving first where both happen on one step (the rest is checked again after the split). A
 * "moves" watcher is crossed where the move starts, if that is in reach, else where it enters it.
 */
export declare function firstCrossing(path: Position[], watchers: Watcher[], skip?: Set<string>): Crossing | undefined;
/** An attack an opportunity attack can be: a melee attack made as an Attack action at one creature (not a bonus action's, not an area's) */
export declare function isOpportunityAttack(activity: Activity): boolean;
/** midi's opportunity attack offer: the reactor's melee attacks that reach the mover (rules change it at reactionOffers) */
export declare const opportunityAttacks: ResponseContributor;
export declare function setupOpportunityAttacks(): void;
