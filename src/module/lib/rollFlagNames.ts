import type { AdvantageFlags, RollModifierFlags } from "./RollModifierTracker.js";

type AdvantageFlagNames = Pick<AdvantageFlags, "advantageFlags" | "disadvantageFlags" | "noAdvantageFlags" | "noDisadvantageFlags"
  | "sourceAdvantageFlags" | "sourceDisadvantageFlags" | "sourceNoAdvantageFlags" | "sourceNoDisadvantageFlags">;

/** For scopes "all", "attack.mwak", "save.dex"... (an empty one is left out); `grants`: the opponent's `grants.*` scopes */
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

/** `fieldPaths`: the dnd5e roll fields whose fail/success conditions apply ("abilities.dex.save.roll") */
export function failSuccessFlags(scopes: (string | false | undefined)[], fieldPaths: string[]): RollModifierFlags {
  const named = (kind: string) => scopes.filter((scope): scope is string => !!scope).map(scope => `${kind}.${scope}`);
  return { failFlags: named("fail"), successFlags: named("success"), maxFlags: [], minFlags: [], fieldPaths };
}
