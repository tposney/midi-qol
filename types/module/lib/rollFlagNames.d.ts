import type { AdvantageFlags, RollModifierFlags } from "./RollModifierTracker.js";
type AdvantageFlagNames = Pick<AdvantageFlags, "advantageFlags" | "disadvantageFlags" | "noAdvantageFlags" | "noDisadvantageFlags" | "sourceAdvantageFlags" | "sourceDisadvantageFlags" | "sourceNoAdvantageFlags" | "sourceNoDisadvantageFlags">;
/**
 * A roll's advantage, disadvantage, noAdvantage and noDisadvantage flags for its scopes ("all", "attack.mwak",
 * "save.dex"...; an empty scope is left out), and for `grants` scopes the opponent's `grants.*` flags
 * @param scopes what the roll is, from widest to narrowest
 * @param grants the scopes the opponent can grant for; none: no grants flags
 */
export declare function advantageFlagNames(scopes: (string | false | undefined)[], grants?: (string | false | undefined)[]): AdvantageFlagNames;
/**
 * A roll's fail and success flags for its scopes, with the dnd5e roll fields whose fail/success conditions apply
 * @param scopes what the roll is ("all", "ability.all", "save.school.evo"...; an empty scope is left out)
 * @param fieldPaths the dnd5e roll fields ("abilities.dex.save.roll")
 */
export declare function failSuccessFlags(scopes: (string | false | undefined)[], fieldPaths: string[]): RollModifierFlags;
export {};
