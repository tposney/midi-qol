import { type OfferedBonus } from "../rollBonuses/service.js";
import type { ResponseQuery } from "./service.js";
/** Whether taking the bonus costs its creature's reaction: its declared cost, or a flag's count */
export declare function bonusCostsReaction(candidate: OfferedBonus): boolean;
/** A failed roll's fail bonuses: its roller's candidates after the result */
export declare function failBonusCandidates(actor: Actor.Implementation, roll: Roll, rollType: string, rollAbility: string | undefined): Promise<OfferedBonus[]>;
/** The prompt key of a bonus: what the reacting client matches its own candidates with */
export declare const bonusOfferKey: (prefix: "ac" | "bonus", candidate: OfferedBonus) => string;
/** A client's candidates without those the asking client dropped and, its reaction spent, those costing it */
export declare function bonusesLeft(candidates: OfferedBonus[], prefix: "ac" | "bonus", told: {
    droppedBonuses?: unknown;
    reactionSpent?: unknown;
}): OfferedBonus[];
/**
 * A query's bonuses as its asker counts them: how many are still offered, how many are forced, and those listed that
 * the service dropped (`kept`: the keys collectResponses returned). A contributor that didn't run drops none.
 */
export declare function bonusesAsked(query: ResponseQuery, kept: ReadonlySet<string>): Promise<{
    offered: number;
    forced: number;
    dropped: string[];
}>;
export declare function registerBonusOffers(): void;
