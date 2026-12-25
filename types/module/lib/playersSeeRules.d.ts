import { type AttackRollVisibility, type HitResults, type SaveResults } from "./playersSeeMigration.js";
export interface PlayersSeeSettings {
    /** Hits are checked: "none" | "all" */
    autoCheckHit: string;
    /** Saves are rolled and checked: "none" | "all" */
    autoCheckSaves: string;
    /** dnd5e's: "all" (results and AC), "hideAC" (results), "none" */
    attackRollVisibility: AttackRollVisibility | string;
    /** midi's: as dnd5e's, and "hideTargets" (not who an attack was made at either) */
    hitResults: HitResults | string;
    /** dnd5e's: DCs and the results of other creatures' saves: "all", "player" (a player's caster), "none" */
    challengeVisibility: string;
    /** How much of a visible save players see; "gm": no save results at all, their own included */
    saveResults: SaveResults | string;
    /** Damage shown to players: "none", "playerresults" (player characters'), "npcplayerresults" (NPCs' too) */
    playerDamageCard: string;
    playerDamageButtons: boolean;
}
/** The viewer and the use. "Player" here means counted as a player character (a player owner, or the exceptions) */
export interface RevealFacts {
    isGM: boolean;
    ownsCaster?: boolean;
    ownsTarget?: boolean;
    casterIsPlayer?: boolean;
    targetIsPlayer?: boolean;
}
export type RuleSubject = "challenge" | "saveResult" | "hitResult" | "ac" | "hitTargets" | "resistances" | "hpState";
/** The attack visibility that applies: the stricter of midi's Hit results and dnd5e's */
export declare function attackVisibility(s: PlayersSeeSettings): AttackRollVisibility;
export declare function hitResultsShown(s: PlayersSeeSettings): boolean;
/** Whether the damage card shows a target's damage to players */
export declare function damageShown(s: PlayersSeeSettings, targetIsPlayer: boolean | undefined): boolean;
export declare function playersSeeRule(s: PlayersSeeSettings, subject: RuleSubject, f: RevealFacts): boolean;
/** How much of a visible save is shown: a player character's dice, else Save results */
export declare function saveDetailRule(s: PlayersSeeSettings, targetIsPlayer: boolean): "outcome" | "total" | "dice";
/** NPCs' save messages are public (their dice shown), else whispered to the GM */
export declare function npcSaveMessagesPublic(s: PlayersSeeSettings): boolean;
/** The DC is kept out of players' roll dialogs and roll requests */
export declare function dcWithheldFromRolls(s: PlayersSeeSettings): boolean;
