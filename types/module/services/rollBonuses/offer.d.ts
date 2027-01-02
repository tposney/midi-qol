import type { IncomingRequest } from "../../lib/requests.js";
import type { PromptResponses } from "../../lib/promptCosts.js";
import { type BonusPhase, type OfferedBonus, type RollBonusQuery } from "./service.js";
export interface OfferRollBonusesOptions {
    query: RollBonusQuery;
    phase: BonusPhase;
    /** collectBonusCandidates' candidates for the roll and phase */
    candidates: OfferedBonus[];
    title: string;
    rollType: "attackRoll" | "damageRoll" | "roll";
    /** The before and after shown (default: the Display Bonus Rolls setting, or a flag asking for it) */
    showRoll?: boolean;
    /** The use card the change is shown on, and where on it */
    card?: string | ChatMessage.Implementation;
    anchor?: string;
    /** The roll's own message data (the before and after message is based on it) */
    messageData?: object;
    /** Asked through the request core (a player's failed save bonuses) */
    request?: IncomingRequest;
    /** The roll answers a request: the requester holds the decision */
    withinRequest?: IncomingRequest;
    /** Another part's rows shown after the bonuses (a failed save's reactions) */
    responses?: PromptResponses;
    /** Chosen already (the reaction prompt's AC bonuses): applied with no prompt; [] the automatic ones only */
    preChosen?: string[];
    /** Filled with the ids of the bonuses applied */
    taken?: string[];
    timeout?: number;
    rollMode?: string;
}
/**
 * A roll's bonuses for a phase: the automatic ones (and the roller's standing choices) applied, the optional ones
 * offered to the roller in the bonus prompt, applied in the application order; the roll as changed.
 */
export declare function offerRollBonuses(roll: Roll, options: OfferRollBonusesOptions): Promise<Roll>;
