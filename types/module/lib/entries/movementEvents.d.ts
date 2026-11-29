export declare const ENTERS_REACH = "entersReach";
export declare const LEAVES_REACH = "leavesReach";
export declare const MOVED = "moved";
export declare const ENTERS_SPACE = "entersSpace";
export declare const SPACE_ENTERED = "spaceEntered";
/** Whether the actor has its own entries for the event (not near ones: the reach events are about a particular bearer) */
export declare function hasOwnEntries(eventId: string, actor: Actor.Implementation): boolean;
/** The reach event for a bearer, with the mover where it is now (the move split there) */
export declare function raiseReachEvent(eventId: typeof ENTERS_REACH | typeof LEAVES_REACH, bearer: TokenDocument.Implementation, mover: TokenDocument.Implementation, data: {
    movementAction: string;
    reach: number;
}): Promise<void>;
export declare function registerMovementEvents(): void;
