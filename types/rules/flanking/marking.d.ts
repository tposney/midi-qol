export declare function markFlanking(token?: Token.Implementation | null, target?: Token.Implementation | null): Promise<boolean>;
export declare function chackFlanking(user: User.Implementation, target: Token.Implementation, targeted: boolean): Promise<boolean>;
/**
 * Update the flanking highlight overlay. Called when token selection or targeting changes.
 * Highlights grid cells around the current target where an ally could stand to create
 * a flanking condition with the currently selected token using icon sprites.
 */
export declare function updateFlankingHighlight(): Promise<void>;
