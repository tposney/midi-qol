/**
 * An activity's area behaviour (dnd5e's list, beside Difficult Terrain): moving in the area costs `multiplier` feet per
 * foot, by core's Modify Movement Cost behaviour for every movement action it has a difficulty for (Plant Growth: 4).
 */
export function registerMovementCostActivityBehavior(): void {
  const base = globalThis.dnd5e?.dataModels?.regionBehavior?.BaseActivityBehavior;
  if (!base || !CONFIG.DND5E?.activityBehaviorTypes) return;
  class MovementCostActivityBehavior extends base {
    static defineSchema() {
      return { multiplier: new foundry.data.fields.NumberField({ required: true, initial: 2, min: 0, max: 5, step: 0.25,
        label: "TYPES.RegionBehavior.modifyMovementCost", hint: "TYPES.HINTS.RegionBehavior.modifyMovementCost" }) };
    }

    createBehaviorData(): object | false {
      const difficulties = CONFIG.RegionBehavior.dataModels.modifyMovementCost?.schema.fields.difficulties;
      if (!(difficulties instanceof foundry.data.fields.SchemaField)) return false;
      const multiplier = (this as unknown as { multiplier: number }).multiplier;
      return { type: "modifyMovementCost", system: { difficulties: Object.fromEntries(Object.keys(difficulties.fields).map(action => [action, multiplier])) } };
    }
  }
  CONFIG.DND5E.activityBehaviorTypes.movementCost = { label: "TYPES.RegionBehavior.modifyMovementCost", icon: "icons/svg/walk.svg", model: MovementCostActivityBehavior };
}
