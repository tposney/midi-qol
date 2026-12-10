import { checkMovement, isDisengaged, isForcedAction, movementState, takeDash, takeDisengage } from "./movement.js";
import { footprintDistance, meleeReach, possibleReactors, provokes } from "./opportunity.js";
import { standUp } from "./prone.js";
import { budget, ledger, refund, reset, spend, registerBudgetKind, budgetKinds } from "./ledger.js";
import { attacksMax, cost, costContributorsApi, grantAttacks, grantedAttacks } from "./cost.js";
import { economyPolicy, issueContributorsApi, issues } from "./issues.js";
import { usableNow, usesOf } from "../../lib/usableNow.js";
import { attackCoveredBy, openAttacks } from "./openAttacks.js";
import { maxCastLevel, spellSlots } from "../../utils.js";

/**
 * MidiQOL.economy: the ledger, spend, refund, reset; what a use costs and why it can't be used now; whether its
 * resources allow it now (usableNow); an activity's or item's uses, spell slots; the actor's policy per kind; cost and issue contributors
 */
export const economyApi = {
  ledger, budget, spend, refund, reset, cost, issues, usableNow, uses: usesOf, spellSlots, maxCastLevel, policy: economyPolicy,
  registerKind: registerBudgetKind, kinds: budgetKinds,
  movement: movementState, checkMovement, takeDash, takeDisengage, isDisengaged, isForcedAction, standUp,
  // The Attack action's attacks (flags.midi-qol.actions.attacksMax, else the Extra Attack features)
  attacksMax,
  // Attacks a use grants (Flurry of Blows, Two-Weapon Fighting), used before the action's
  grantAttacks, grantedAttacks,
  // Every attack open this turn without another action (Multiattack, granted, the Attack action's) and which one pays
  openAttacks, attackCoveredBy,
  opportunity: { meleeReach, footprintDistance, possibleReactors, provokes },
  costContributors: costContributorsApi, issueContributors: issueContributorsApi
};
