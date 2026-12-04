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
 * Whether a hiding target is hidden from `viewer`: the perception service's answer
 * @param target the hiding creature's token
 * @param viewer the token looking for it
 */
export declare function hiddenFrom(target: TokenDocument.Implementation, viewer: TokenDocument.Implementation): boolean;
/**
 * Ends a hide (its condition; a timer effect goes with it as its dependent)
 * @param actor the hiding creature; nothing is done for one not hiding
 */
export declare function endHide(actor: Actor.Implementation | null | undefined): Promise<void>;
/**
 * The creature hides with this DC to find it: an earlier hide ends first
 * @param actor the creature that hides
 * @param dc the DC to find it, stored on the condition
 * @param options `card`: the card the hide was reported on, stored on the condition; `timer`: an effect that ends the hide, instead of its next attack roll
 */
export declare function markHidden(actor: Actor.Implementation, dc: number, options?: {
    card?: string;
    timer?: ActiveEffect.Implementation;
}): Promise<void>;
