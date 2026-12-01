import type { Workflow } from "../module/Workflow.js";
export declare const CHALLENGE_ARMOR_RULE: string;
/** "none", "challenge", "scale" or "scaleNoAR" */
export declare const challengeArmorMode: () => string;
/** The rule is on: hits are checked against EC and AC */
export declare const challengeArmorOn: () => boolean;
/** Glancing hits scale their damage ("scale", "scaleNoAR") */
export declare const glancingHitsScale: () => boolean;
/** A glancing hit's damage scale: how far between EC and AC the attack got, in tenths */
export declare function glancingScale(attackTotal: number, ec: number, ar: number): number;
/**
 * The armour's effect on an attack's damage to a target: a glancing hit's scale ("scale" modes), and the AR its damage
 * is reduced by ("challenge": a glancing hit's; "scale": any hit's but a critical's; "scaleNoAR": none)
 */
export declare function challengeArmorDamage(workflow: Workflow, tokenDocument: TokenDocument.Implementation, actor: Actor.Implementation): {
    scale: number;
    ar: number;
};
/** An actor's EC and AR from its armour (midi's derived-data preparation calls this) */
export declare function prepareChallengeArmor(actor: Actor.Implementation): void;
export declare function registerChallengeModeArmorRule(): void;
