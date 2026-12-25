import { configSettings, safeGetGameSetting } from "../settings.js";
import { tokenFor } from "./tokenResolver.js";
import { settingsOf } from "./viewer.js";
import type { PlayersSeeSettings } from "./playersSeeRules.js";

/*
 * What players see, as every display reads it: the world's settings (midi's and dnd5e's). Per viewer questions go
 * through the reveal policy (services/revealPolicy), whose default provider applies lib/playersSeeRules.ts to these.
 */
export interface PlayersSee extends PlayersSeeSettings {
  gmAttackDisplay: string;
  gmDamageDisplay: string;
  gmAttackDsn: string;
  gmDamageDsn: string;
  showReactionAttackRoll: string;
  /** A friendly NPC's results are shown as a player character's */
  friendlyAsPlayers: boolean;
}

/** The panel's dnd5e controls, as the Overview's levels name them */
const CONTROL_FIELDS: Record<string, keyof PlayersSee> = { dnd5eAttackRollVisibility: "attackRollVisibility", dnd5eChallengeVisibility: "challengeVisibility" };

function worldPlayersSee(): PlayersSee {
  return {
    autoCheckHit: configSettings.autoCheckHit,
    autoCheckSaves: configSettings.autoCheckSaves,
    attackRollVisibility: safeGetGameSetting("dnd5e", "attackRollVisibility") ?? "all",
    hitResults: configSettings.hitResults ?? "all",
    challengeVisibility: safeGetGameSetting("dnd5e", "challengeVisibility") ?? "player",
    saveResults: configSettings.saveResults ?? "total",
    playerDamageCard: configSettings.playerDamageCard ?? "none",
    playerDamageButtons: !!configSettings.playerDamageButtons,
    gmAttackDisplay: configSettings.gmAttackDisplay ?? "full",
    gmDamageDisplay: configSettings.gmDamageDisplay ?? "full",
    gmAttackDsn: configSettings.gmAttackDsn ?? "show",
    gmDamageDsn: configSettings.gmDamageDsn ?? "show",
    showReactionAttackRoll: configSettings.showReactionAttackRoll ?? "all",
    friendlyAsPlayers: !!configSettings.friendlyAsPlayers
  };
}

/** The What players see values among a form's (the settings panel's, unsaved), by PlayersSee field */
function pendingValues(world: PlayersSee, pending: Readonly<Record<string, unknown>>): Partial<PlayersSee> {
  const values: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(pending)) {
    const field = CONTROL_FIELDS[name] ?? name;
    if (field in world && value !== undefined) values[field] = value;
  }
  return values as Partial<PlayersSee>;
}

/**
 * What players see: the world's settings, with unsaved ones (View as a player, from the settings panel) over them
 * @param pending unsaved values by setting or panel control name
 */
export function playersSee(pending?: Readonly<Record<string, unknown>>): PlayersSee {
  const see = worldPlayersSee();
  return pending ? { ...see, ...pendingValues(see, pending) } : see;
}

/** What players see for a card: the unsaved values a View as a player copy carries applied */
export function playersSeeFor(card: ChatMessage.Implementation | null | undefined): PlayersSee {
  return playersSee(settingsOf(card));
}

/**
 * Whether players are shown `actor`'s results as a player character's: it has a player owner, or it is a friendly NPC
 * and "Friendly NPCs count as player characters" is on, or its own flag says so (`flags.midi-qol.playersSeeAsPlayer`)
 */
export function countsAsPlayer(actor: Actor.Implementation | null | undefined, see: PlayersSee = playersSee()): boolean {
  if (!actor) return false;
  if (actor.hasPlayerOwner) return true;
  const own = foundry.utils.getProperty(actor, "flags.midi-qol.playersSeeAsPlayer");
  if (typeof own === "boolean") return own;
  if (!see.friendlyAsPlayers) return false;
  return tokenFor(actor)?.disposition === CONST.TOKEN_DISPOSITIONS.FRIENDLY;
}
