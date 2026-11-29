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
/** A glancing hit's effect on a target's damage: a scale ("scale" modes) or the armour's reduction ("challenge") */
export declare function glancingDamage(workflow: Workflow, tokenDocument: TokenDocument.Implementation, actor: Actor.Implementation): {
    scale: number;
    ar: number;
};
/** An actor's EC and AR from its armour (midi's derived-data preparation calls this) */
export declare function prepareChallengeArmor(actor: Actor.Implementation): void;
export declare function registerChallengeModeArmorRule(): void;
