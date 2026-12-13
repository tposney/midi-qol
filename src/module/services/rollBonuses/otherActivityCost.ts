import { register } from "../../api/services.js";

/*
 * The cost of a use's own other activity, asked as a row of the damage roll's bonus prompt (with the scaling it may be
 * used at), beside the roll's other bonuses: taken, dnd5e spends it; not taken, the other activity is not used. One
 * without a cost is never asked, and one spent automatically (Workflow#checkOtherActivityConsumption) is not offered.
 */

export const OTHER_COST_CONTRIBUTOR = "midi-qol.otherActivity";

export function registerOtherActivityCost() {
  register("rollBonuses", OTHER_COST_CONTRIBUTOR, {
    kinds: ["damage"],
    for: async query => {
      const candidate = await query.workflow?.otherCostBonus();
      return candidate ? [candidate] : [];
    }
  }, { label: "midi-qol.Services.Member.otherActivity" });
}
