import { checkMovement, isDisengaged, isForcedAction, movementState, takeDash, takeDisengage } from "./movement.js";
import { footprintDistance, meleeReach, possibleReactors, provokes } from "./opportunity.js";
import { standUp } from "./prone.js";
import { budget, ledger, refund, reset, spend, registerBudgetKind, budgetKinds } from "./ledger.js";
import { cost, costContributorsApi, grantAttacks, grantedAttacks } from "./cost.js";
import { economyPolicy, issueContributorsApi, issues } from "./issues.js";

/**
 * MidiQOL.economy: the ledger, spend, refund, reset; what a use costs and why it can't be used now; the actor's policy
 * per kind; cost and issue contributors
 */
export const economyApi = {
  ledger, budget, spend, refund, reset, cost, issues, policy: economyPolicy,
  registerKind: registerBudgetKind, kinds: budgetKinds,
  movement: movementState, checkMovement, takeDash, takeDisengage, isDisengaged, isForcedAction, standUp,
  // Attacks a use grants (Flurry of Blows, Two-Weapon Fighting), used before the action's
  grantAttacks, grantedAttacks,
  opportunity: { meleeReach, footprintDistance, possibleReactors, provokes },
  costContributors: costContributorsApi, issueContributors: issueContributorsApi
};
