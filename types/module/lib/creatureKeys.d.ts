/**
 * The creature's keys: its compendium source, then `id:<identifier>` (CAT's actor identifier, else its name's slug; a token's base actor's name too)
 * @param actor the creature, a token's actor included
 */
export declare function creatureKeys(actor: Actor.Implementation): string[];
