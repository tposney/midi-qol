import type { Activity } from "../../../globals.js";
/**
 * The tokens `activity` could be used on from `attacker`: none for an area or a space (placed, not clicked)
 * @param activity the activity to be used
 * @param attacker the token using it: range and disposition are checked against it
 */
export declare function validTargets(activity: Activity, attacker: Token.Implementation): Token.Implementation[];
/** Rings on `tokens` (cleared first) */
export declare function showHighlights(tokens: Token.Implementation[]): void;
export declare function clearHighlights(): void;
/** The chance a d20 attack with `bonus` hits `ac`, in the advantage mode (a 1 always misses, a 20 always hits) */
export declare function hitChance(bonus: number, ac: number, mode: number): number;
/** The attack's fixed bonus from its make-up formula: numbers, and other dice at their average (the d20 left out) */
export declare function averageBonus(formula: string): number | undefined;
/** What allies make possible against `target`: flanking it, a Sneak Attack opening (an ally of the attacker beside it) */
export declare function coordinationLines(attacker: Token.Implementation, target: Token.Implementation): Promise<string[]>;
