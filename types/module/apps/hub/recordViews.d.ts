/** "Since your last turn", on the creature's turn: how many things, and the card that says them (totals, then each) */
export declare function sinceLastTurn(token: TokenDocument.Implementation | undefined): {
    count: number;
    card: string;
} | undefined;
/** What is known about each of the user's targets (Around me) */
export declare function knowledgeHtml(): string;
