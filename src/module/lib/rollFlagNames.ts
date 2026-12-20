import type { AdvantageFlags, RollModifierFlags } from "./RollModifierTracker.js";

type AdvantageFlagNames = Pick<AdvantageFlags, "advantageFlags" | "disadvantageFlags" | "noAdvantageFlags" | "noDisadvantageFlags"
  | "sourceAdvantageFlags" | "sourceDisadvantageFlags" | "sourceNoAdvantageFlags" | "sourceNoDisadvantageFlags">;

/**
 * A roll's advantage, disadvantage, noAdvantage and noDisadvantage flags for its scopes ("all", "attack.mwak",
 * "save.dex"...; an empty scope is left out), and for `grants` scopes the opponent's `grants.*` flags
 * @param scopes what the roll is, from widest to narrowest
 * @param grants the scopes the opponent can grant for; none: no grants flags
 */
export function advantageFlagNames(scopes: (string | false | undefined)[], grants?: (string | false | undefined)[]): AdvantageFlagNames {
  const named = (kind: string, list: (string | false | undefined)[]) => list.filter((scope): scope is string => !!scope).map(scope => `${kind}.${scope}`);
  return {
    advantageFlags: named("advantage", scopes), disadvantageFlags: named("disadvantage", scopes),
    noAdvantageFlags: named("noAdvantage", scopes), noDisadvantageFlags: named("noDisadvantage", scopes),
    ...(grants ? {
      sourceAdvantageFlags: named("grants.advantage", grants), sourceDisadvantageFlags: named("grants.disadvantage", grants),
      sourceNoAdvantageFlags: named("grants.noAdvantage", grants), sourceNoDisadvantageFlags: named("grants.noDisadvantage", grants)
    } : {})
  };
}

/**
 * A roll's fail and success flags for its scopes, with the dnd5e roll fields whose fail/success conditions apply
 * @param scopes what the roll is ("all", "ability.all", "save.school.evo"...; an empty scope is left out)
 * @param fieldPaths the dnd5e roll fields ("abilities.dex.save.roll")
 */
export function failSuccessFlags(scopes: (string | false | undefined)[], fieldPaths: string[]): RollModifierFlags {
  const named = (kind: string) => scopes.filter((scope): scope is string => !!scope).map(scope => `${kind}.${scope}`);
  return { failFlags: named("fail"), successFlags: named("success"), maxFlags: [], minFlags: [], fieldPaths };
}
