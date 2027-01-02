import type { FoundEntry } from "./types.js";
import type { EventContext } from "./engine.js";
type TokenLike = TokenDocument.Implementation | Token.Implementation | Actor.Implementation | null | undefined;
/** The use that applied an effect: from DAE's application record (castData) and the effect's origin */
export declare function originView(effect: ActiveEffect.Implementation, activity: unknown, actor: Actor.Implementation | undefined): Record<string, unknown>;
/** Whether two dice of `faces` faces in the roll show the same number (Chromatic Orb's leap) */
export declare function duplicates(roll: Roll | undefined | null, faces?: number): boolean;
/** The numbers the dice of `size` faces show in a roll or rolls (every die when no size is given), those that count */
export declare function faces(rolls: Roll.Any | Roll.Any[] | undefined | null, size?: number): number[];
/**
 * The helpers about creatures a condition may call, a rule's and an activity's target condition alike: `nearby` (around
 * `nearbyOf` unless told), `bearing`, `holding`, `hasEffect`, `inside`, `fitsInside`, `light`
 */
export declare function creatureHelpers(nearbyOf: TokenLike): Record<string, unknown>;
/** Added to an entry's condition data (conditionDataFor) */
export declare function entryConditionExtras(f: FoundEntry, context: EventContext, applyingActivity: unknown, originActor: Actor.Implementation | undefined): {
    extra: Record<string, unknown>;
    entry: Record<string, unknown>;
};
/** After createConditionData: the rule's holder's economy, `self.economy` (made with `self`, when first read) */
export declare function addEconomy(conditionData: Record<string, unknown>, actor: Actor.Implementation | undefined): void;
/** After createConditionData: a rule on an applied effect's `origin` is also the use that applied it (item, activity, spellLevel, dc) */
export declare function addOriginFacts(conditionData: Record<string, unknown>, effect: ActiveEffect.Implementation, applyingActivity: unknown, originActor: Actor.Implementation | undefined): void;
export {};
