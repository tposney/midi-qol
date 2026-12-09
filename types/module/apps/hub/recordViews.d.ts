import { type Knowledge } from "../../services/combatRecord/service.js";
/** "Since your last turn", on the creature's turn: how many things, and the card that says them (totals, then each) */
export declare function sinceLastTurn(token: TokenDocument.Implementation | undefined): {
    count: number;
    card: string;
} | undefined;
/** What is known about a creature, as chips' texts: AC range, saves seen, resistances, immunities, vulnerabilities, uses, notes */
export declare function knowledgeChips(known: Knowledge): string[];
/** What is known about each of the user's targets (Around me) */
export declare function knowledgeHtml(): string;
