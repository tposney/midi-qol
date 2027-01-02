/** Hiding is a matter of who looks */
export declare const hidesPerObserver: () => boolean;
/**
 * A detection mode's visibility test run as the vision source's token, for the per-observer hidden status
 * (DetectionMode#testVisibility: lib/obscuringAreas.ts holds midi's one wrapper of it)
 */
export declare function testAsObserver<T>(visionSource: {
    object?: unknown;
} | undefined, run: () => T): T;
export declare function initHiding(): void;
export declare const HIDING = "hiding";
export declare const DEFAULT_DC = 15;
export declare function hidingConditionId(): string | undefined;
/**
 * The creature's hide: its Hiding condition
 * @param actor the creature
 */
export declare function hidingCondition(actor: Actor.Implementation | null | undefined): import("fvtt-types/src/foundry/common/abstract/embedded-collection.mjs").default.GetReturn<ActiveEffect.Stored<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>, undefined>;
/**
 * The hide's DC, if the creature has a Hiding condition
 * @param actor the creature
 */
export declare function hiddenDC(actor: Actor.Implementation | null | undefined): number | undefined;
export declare function passivePerception(actor: Actor.Implementation | null | undefined): number;
/**
 * Whether a hiding target is hidden from `viewer`: the perception service's answer (per observer hiding; false when a
 * hide is the Invisible condition)
 * @param target the hiding creature's token
 * @param viewer the token looking for it
 */
export declare function hiddenFrom(target: TokenDocument.Implementation, viewer: TokenDocument.Implementation): boolean;
export type HideRequirement = "enforce" | "tell" | "off";
/**
 * Ends a hide
 * @param actor the hiding creature; nothing is done for one not hiding
 */
export declare function endHide(actor: Actor.Implementation | null | undefined): Promise<void>;
/**
 * The creature hides with this DC to find it, if it can hide where it stands (else false): an earlier hide ends first
 * @param actor the creature that hides
 * @param dc the DC to find it, stored on the condition
 * @param options `card`: the uuid of the card the hide was made on, where it is reported
 */
export declare function markHidden(actor: Actor.Implementation, dc: number, options?: {
    card?: string;
}): Promise<boolean>;
export declare function registerHidingHooks(): void;
