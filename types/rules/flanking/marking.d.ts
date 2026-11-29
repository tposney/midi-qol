export declare function markFlanking(token?: Token.Implementation | null, target?: Token.Implementation | null): Promise<boolean>;
export declare function chackFlanking(user: User.Implementation, target: Token.Implementation, targeted: boolean): Promise<boolean>;
/** Redraws the icons on the cells around the target where an ally could stand to flank it with the controlled token. */
export declare function updateFlankingHighlight(): Promise<void>;
