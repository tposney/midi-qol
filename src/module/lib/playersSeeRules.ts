import { stricterAttackVisibility, type AttackRollVisibility, type HitResults, type SaveResults } from "./playersSeeMigration.js";

/*
 * What players see: the rules, free of Foundry. revealPolicy's default provider and the card's masking ask these with
 * the effective settings (lib/playersSee.ts: the world's, with a scene's level over them) and the viewer's relation to
 * the use. A GM sees everything; the rest is for a player. Where dnd5e has a setting for the same thing, the stricter of
 * midi's and dnd5e's applies.
 */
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

function challengeToPlayers(s: PlayersSeeSettings, casterIsPlayer: boolean | undefined): boolean {
  switch (s.challengeVisibility) {
    case "all": return true;
    case "player": return !!casterIsPlayer;
    default: return false;
  }
}

/** The attack visibility that applies: the stricter of midi's Hit results and dnd5e's */
export function attackVisibility(s: PlayersSeeSettings): AttackRollVisibility {
  return stricterAttackVisibility(s.attackRollVisibility, s.hitResults === "hideTargets" ? "none" : stricterAttackVisibility(s.hitResults, "all"));
}

export function hitResultsShown(s: PlayersSeeSettings): boolean {
  return attackVisibility(s) !== "none";
}

/** Whether the damage card shows a target's damage to players */
export function damageShown(s: PlayersSeeSettings, targetIsPlayer: boolean | undefined): boolean {
  if (s.playerDamageCard === "none") return false;
  return targetIsPlayer ? true : s.playerDamageCard === "npcplayerresults";
}

export function playersSeeRule(s: PlayersSeeSettings, subject: RuleSubject, f: RevealFacts): boolean {
  if (f.isGM) return true;
  switch (subject) {
    case "challenge": return !!f.ownsCaster || challengeToPlayers(s, f.casterIsPlayer);
    case "saveResult":
      if (s.saveResults === "gm") return false;
      if (f.targetIsPlayer) return s.challengeVisibility !== "none";
      return !!f.ownsCaster || challengeToPlayers(s, f.casterIsPlayer);
    case "hitResult": return hitResultsShown(s);
    case "ac": return !!f.ownsTarget || attackVisibility(s) === "all";
    case "hitTargets": return s.hitResults !== "hideTargets";
    case "resistances":
    case "hpState": return !!f.ownsTarget || damageShown(s, f.targetIsPlayer);
  }
}

/** How much of a visible save is shown: a player character's dice, else Save results */
export function saveDetailRule(s: PlayersSeeSettings, targetIsPlayer: boolean): "outcome" | "total" | "dice" {
  if (targetIsPlayer || s.saveResults === "dice") return "dice";
  return s.saveResults === "outcome" ? "outcome" : "total";
}

/** NPCs' save messages are public (their dice shown), else whispered to the GM */
export function npcSaveMessagesPublic(s: PlayersSeeSettings): boolean {
  return s.saveResults === "dice";
}

/** The DC is kept out of players' roll dialogs and roll requests */
export function dcWithheldFromRolls(s: PlayersSeeSettings): boolean {
  return s.saveResults === "gm";
}
