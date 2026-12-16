export declare const STAND_ACTION = "stand";
export declare function registerStandAction(): void;
/**
 * The movement standing up takes: flags.midi-qol.movement.standCost (Athlete: 5), else half the speed rounded down;
 * undefined at speed 0 or when standCost is "none" (Hideous Laughter): it can't stand, its moves are crawls
 */
export declare function standCost(token: TokenDocument.Implementation, action?: string): number | undefined;
/** Whether a move with these waypoints stands a prone creature up first (its own movement, not a crawl) */
export declare function standsUp(token: TokenDocument.Implementation, waypoints: readonly {
    action?: string;
}[]): boolean;
/**
 * A prone creature stands where it is (half its speed in combat; free out of combat)
 * @param ref the prone creature's token
 */
export declare function standUp(ref: TokenDocument.Implementation): Promise<boolean>;
export declare function setupProneStanding(): void;
