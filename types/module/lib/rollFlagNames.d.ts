import type { AdvantageFlags, RollModifierFlags } from "./RollModifierTracker.js";
type AdvantageFlagNames = Pick<AdvantageFlags, "advantageFlags" | "disadvantageFlags" | "noAdvantageFlags" | "noDisadvantageFlags" | "sourceAdvantageFlags" | "sourceDisadvantageFlags" | "sourceNoAdvantageFlags" | "sourceNoDisadvantageFlags">;
/** For scopes "all", "attack.mwak", "save.dex"... (an empty one is left out); `grants`: the opponent's `grants.*` scopes */
export declare function advantageFlagNames(scopes: (string | false | undefined)[], grants?: (string | false | undefined)[]): AdvantageFlagNames;
/** `fieldPaths`: the dnd5e roll fields whose fail/success conditions apply ("abilities.dex.save.roll") */
export declare function failSuccessFlags(scopes: (string | false | undefined)[], fieldPaths: string[]): RollModifierFlags;
export {};
