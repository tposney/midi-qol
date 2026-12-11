import { checkMovement, isDisengaged, isForcedAction, movementState, takeDash, takeDisengage } from "./movement.js";
import { footprintDistance, meleeReach, possibleReactors, provokes } from "./opportunity.js";
import { standUp } from "./prone.js";
import { budget, ledger, refund, reset, spend, registerBudgetKind, budgetKinds } from "./ledger.js";
import { attacksMax, cost, grantAttacks, grantedAttacks } from "./cost.js";
import { economyPolicy, issues } from "./issues.js";
import { usableNow, usesOf } from "../../lib/usableNow.js";
import { attackCoveredBy, openAttacks } from "./openAttacks.js";
import { maxCastLevel, spellSlots } from "../../utils.js";
/**
 * MidiQOL.economy: the ledger, spend, refund, reset; what a use costs and why it can't be used now; whether its
 * resources allow it now (usableNow); an activity's or item's uses, spell slots; the actor's policy per kind; cost and issue contributors
 */
export declare const economyApi: {
    ledger: typeof ledger;
    budget: typeof budget;
    spend: typeof spend;
    refund: typeof refund;
    reset: typeof reset;
    cost: typeof cost;
    issues: typeof issues;
    usableNow: typeof usableNow;
    uses: typeof usesOf;
    spellSlots: typeof spellSlots;
    maxCastLevel: typeof maxCastLevel;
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
    attacksMax: typeof attacksMax;
    grantAttacks: typeof grantAttacks;
    grantedAttacks: typeof grantedAttacks;
    openAttacks: typeof openAttacks;
    attackCoveredBy: typeof attackCoveredBy;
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
