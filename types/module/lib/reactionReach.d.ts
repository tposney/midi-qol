type ReachActivity = {
    type?: string;
    activation?: {
        type?: string;
    };
    midiProperties?: {
        reactsFor?: string;
    };
    activity?: {
        id?: string;
    };
    range?: {
        value?: number | string | null;
        units?: string;
    };
    target?: {
        template?: {
            type?: string;
            size?: number | string | null;
            units?: string;
        };
    };
};
/** Whether an activity reacts for creatures within its reach, not only its own */
export declare function reactsForOthers(activity: ReachActivity | undefined): boolean;
/**
 * How far from its creature a reaction reaches another (feet): its range in feet; touch 5; Self with an area, the
 * area's size (an emanation: those in it); otherwise undefined (only its own creature).
 */
export declare function reactionReach(activity: ReachActivity): number | undefined;
/** Feet between two tokens (-1: not measurable) */
export declare function feetBetween(a: TokenDocument.Implementation, b: TokenDocument.Implementation): number;
/** Whether `about` is within the activity's reach of `reactor` */
export declare function withinReach(activity: ReachActivity, reactor: TokenDocument.Implementation, about: TokenDocument.Implementation): boolean;
/** The other creatures on the scene with a reaction for creatures within its reach that reaches `about` */
export declare function reactorsFor(about: TokenDocument.Implementation, exclude?: readonly (TokenDocument.Implementation | undefined)[]): TokenDocument.Implementation[];
export {};
