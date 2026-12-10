export declare const LAYOUT_SETTING = "hubLayout";
export declare const KEYS_SETTING = "hubKeys";
export declare const AROUND_SETTING = "hubAroundMe";
export declare const TURN_CARD_SETTING = "hubTurnCard";
export declare const TRACKER_POPOUT_SETTING = "combatTrackerPopout";
export declare const SCALE_SETTING = "hubScale";
/** A hub setting (shown in midi's Turn HUD window, not Foundry's list): its name and hint `midi-qol.<label>.Name/Hint` */
export declare function hubSetting(key: string, label: string, type: StringConstructor | NumberConstructor | BooleanConstructor, value: unknown, extra?: Record<string, unknown>): void;
export declare function registerLayoutSettings(): void;
/** The layout's class, and the keyed buttons numbered */
export declare function applyLayout(element: HTMLElement): void;
/** A key press while the hub runs: a bar button or a tab; true when it was the hub's */
export declare function hubKey(element: HTMLElement, event: KeyboardEvent): boolean;
/** The turn card is shown (a user setting, off by default) */
export declare const turnCardOn: () => boolean;
/** The Around me tab is shown (the table's setting, off by default) */
export declare const aroundMeOn: () => boolean;
/**
 * A combat starting (round 0 to 1), on every client: the player who asked gets Foundry's combat tracker in a window of
 * its own, unless it is already popped out. Only for a combat they are shown (the viewed scene's, or one with no scene).
 */
export declare function setupTrackerPopout(): void;
