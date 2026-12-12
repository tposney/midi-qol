import type { BonusEffect } from "../../services/rollBonuses/rules.js";

/* Reading an action's own fields (the flat format: `{ type, ...fields }`). Pure: no Foundry. */

const BONUS_KINDS = new Set(["add", "reroll", "mode", "replace", "outcome", "critical", "custom", "activity"]);
const isBonusEffect = (effect: Record<string, unknown>): effect is Record<string, unknown> & BonusEffect => typeof effect.kind === "string" && BONUS_KINDS.has(effect.kind);

/** A bonus action's effect: its own fields (`kind`, `formula`...), less the action's controls */
export function bonusEffectOf(action: Record<string, unknown>): BonusEffect | undefined {
  if (action.type !== "bonus") return undefined;
  const { type: _t, if: _i, then: _th, else: _e, on: _o, label: _l, rolls: _r, when: _w, spendIf: _s, for: _f, to: _to, ...effect } = action;
  return isBonusEffect(effect) ? effect : undefined;
}

const CHANGE_FIELDS = ["activation", "range", "duration", "components", "school", "spellLevel", "damageDie", "saveDC"] as const;

/** The change a change action makes: its own fields (`retype` as damageType) */
export function changeSpec(action: Record<string, unknown>): Record<string, unknown> {
  const spec: Record<string, unknown> = {};
  for (const field of CHANGE_FIELDS) if (action[field] !== undefined) spec[field] = action[field];
  if (action.retype !== undefined) spec.damageType = action.retype;
  return spec;
}
