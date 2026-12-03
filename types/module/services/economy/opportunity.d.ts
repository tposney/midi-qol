import { type MovementWatch } from "../../lib/deferredTriggers.js";
import type { ResponseContributor } from "../responses/service.js";
import { meleeReach } from "./reach.js";
export { meleeReach };
interface Position {
    x: number;
    y: number;
    elevation?: number;
    width?: number;
    height?: number;
    level?: string;
}
/** Distance between two token footprints, nearest space to nearest space (diagonals by the scene's rule); gridless, edge to edge */
export declare function footprintDistance(a: Position, b: Position): number;
export interface OpportunityData {
    movementAction: string;
    forced?: boolean;
}
/** Whether the mover's leaving the reactor's reach provokes it (the "doesn't provoke" rules above) */
export declare function provokes(mover: TokenDocument.Implementation, reactor: TokenDocument.Implementation, data: OpportunityData): Promise<boolean>;
/** midi's "doesn't provoke" rules, handlers of the opportunity.provoke point in this order; a handler of default priority runs after them */
export declare const OPPORTUNITY_ORDER: Readonly<{
    readonly disengaged: 300;
    readonly flags: 200;
    readonly hooks: 100;
}>;
/** The hostiles that could take an opportunity attack at the mover now: in its combat, a reaction left, seeing it, a melee attack */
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
    /** A readied use watching this distance around its readier (lib/deferredTriggers.ts) */
    readied?: MovementWatch;
    key?: string;
}
export interface Crossing {
    index: number;
    leaving: Watcher[];
    entering: Watcher[];
}
/**
 * The first place on the path a watcher's reach is crossed: leaving at the last space in reach (index), entering at
 * the first space in it. Leaving first where both happen on one step (the rest is checked again after the split).
 */
export declare function firstCrossing(path: Position[], watchers: Watcher[], skip?: Set<string>): Crossing | undefined;
/** midi's opportunity attack offer: the reactor's melee attacks that reach the mover */
export declare const opportunityAttacks: ResponseContributor;
export declare function setupOpportunityAttacks(): void;
