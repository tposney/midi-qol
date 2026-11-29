import { checkMovement, isDisengaged, isForcedAction, movementState, takeDash, takeDisengage } from "./movement.js";
import { footprintDistance, meleeReach, possibleReactors, provokes } from "./opportunity.js";
import { standUp } from "./prone.js";
import { budget, ledger, refund, reset, spend, registerBudgetKind, budgetKinds } from "./ledger.js";
import { cost, grantAttacks, grantedAttacks } from "./cost.js";
import { economyPolicy, issues } from "./issues.js";
/**
 * MidiQOL.economy (M4): the ledger (each kind's window), spend, refund, reset; what a use costs and why it can't be
 * used now; the actor's policy per kind; cost and issue contributors
 */
export declare const economyApi: {
    ledger: typeof ledger;
    budget: typeof budget;
    spend: typeof spend;
    refund: typeof refund;
    reset: typeof reset;
    cost: typeof cost;
    issues: typeof issues;
    policy: typeof economyPolicy;
    registerKind: typeof registerBudgetKind;
    kinds: typeof budgetKinds;
    movement: typeof movementState;
    checkMovement: typeof checkMovement;
    takeDash: typeof takeDash;
    takeDisengage: typeof takeDisengage;
    isDisengaged: typeof isDisengaged;
    isForcedAction: typeof isForcedAction;
    standUp: typeof standUp;
    grantAttacks: typeof grantAttacks;
    grantedAttacks: typeof grantedAttacks;
    opportunity: {
        meleeReach: typeof meleeReach;
        footprintDistance: typeof footprintDistance;
        possibleReactors: typeof possibleReactors;
        provokes: typeof provokes;
    };
    costContributors: {
        register: typeof import("./cost.js").registerCostContributor;
        entries: () => string[];
    };
    issueContributors: {
        register: typeof import("./issues.js").registerIssueContributor;
        entries: () => string[];
    };
};
