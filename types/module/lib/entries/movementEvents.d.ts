export declare const ENTERS_REACH = "entersReach";
export declare const LEAVES_REACH = "leavesReach";
export declare const MOVED = "moved";
export declare const ENTERS_SPACE = "entersSpace";
export declare const SPACE_ENTERED = "spaceEntered";
export declare const LEAVES_DISTANCE = "leavesDistance";
export declare const ENTERS_DISTANCE = "entersDistance";
/** A distance one of the mover's own rules watches: within feet of the anchor, the rules on `holder` */
export interface DistanceWatch {
    anchor: TokenDocument.Implementation;
    within: number;
    enters: boolean;
    leaves: boolean;
    holder: string;
    key: string;
}
/** The distances the mover's own rules watch as it moves (leavesDistance / entersDistance) */
export declare function distanceWatches(mover: TokenDocument.Implementation): DistanceWatch[];
/** A watched distance crossed by the mover (the move split there): true when a rule stopped the move */
export declare function raiseDistanceEvent(eventId: typeof LEAVES_DISTANCE | typeof ENTERS_DISTANCE, mover: TokenDocument.Implementation, watch: DistanceWatch, movementAction: string): Promise<boolean>;
/** Whether the actor has its own entries for the event (not near ones: the reach events are about a particular bearer) */
export declare function hasOwnEntries(eventId: string, actor: Actor.Implementation): boolean;
/** The reach event for a bearer, with the mover where it is now (the move split there) */
export declare function raiseReachEvent(eventId: typeof ENTERS_REACH | typeof LEAVES_REACH, bearer: TokenDocument.Implementation, mover: TokenDocument.Implementation, data: {
    movementAction: string;
    reach: number;
}): Promise<void>;
export declare function registerMovementEvents(): void;
