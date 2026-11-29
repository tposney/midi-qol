export declare const STAND_ACTION = "stand";
export declare function registerStandAction(): void;
/**
 * The movement standing up takes: flags.midi-qol.movement.standCost when a feature sets it (the Athlete feat's Hop Up:
 * 5), else half the creature's speed for the movement action, rounded down; undefined when it can't stand (speed 0)
 */
export declare function standCost(token: TokenDocument.Implementation, action?: string): number | undefined;
/** Whether a move with these waypoints stands a prone creature up first (its own movement, not a crawl) */
export declare function standsUp(token: TokenDocument.Implementation, waypoints: readonly {
    action?: string;
}[]): boolean;
/** A prone creature stands where it is (half its speed in combat; free out of combat) */
export declare function standUp(ref: TokenDocument.Implementation): Promise<boolean>;
export declare function setupProneStanding(): void;
