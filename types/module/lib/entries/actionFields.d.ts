import type { BonusEffect } from "../../services/rollBonuses/rules.js";
/** A bonus action's effect: its own fields (`kind`, `formula`...), less the action's controls */
export declare function bonusEffectOf(action: Record<string, unknown>): BonusEffect | undefined;
/** The change a change action makes: its own fields (`retype` as damageType) */
export declare function changeSpec(action: Record<string, unknown>): Record<string, unknown>;
