export type LightLevel = "bright" | "dim" | "dark";
type ElevatedPoint = {
    x: number;
    y: number;
    elevation: number;
};
/** The light at a point: bright (global light or a light's bright radius), dim (a light's dim radius), else dark; inside darkness, dark */
export declare function lightLevelAt(point: ElevatedPoint): LightLevel;
/** The light where a creature stands (its centre) */
export declare function lightLevelOf(token: TokenDocument.Implementation): LightLevel;
export interface HidingSpot {
    /** Every enemy that sees the hider with nothing to hide behind (empty: it can hide) */
    seenBy: TokenDocument.Implementation[];
}
/**
 * Whether the creature can hide where it is: the enemies that see it with nothing to hide behind
 * @param hider the hiding creature's token
 */
export declare function hidingSpot(hider: TokenDocument.Implementation): HidingSpot;
export {};
