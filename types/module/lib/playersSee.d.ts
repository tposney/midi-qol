import type { PlayersSeeSettings } from "./playersSeeRules.js";
export interface PlayersSee extends PlayersSeeSettings {
    gmAttackDisplay: string;
    gmDamageDisplay: string;
    gmAttackDsn: string;
    gmDamageDsn: string;
    showReactionAttackRoll: string;
    /** A friendly NPC's results are shown as a player character's */
    friendlyAsPlayers: boolean;
}
/**
 * What players see: the world's settings, with unsaved ones (View as a player, from the settings panel) over them
 * @param pending unsaved values by setting or panel control name
 */
export declare function playersSee(pending?: Readonly<Record<string, unknown>>): PlayersSee;
/** What players see for a card: the unsaved values a View as a player copy carries applied */
export declare function playersSeeFor(card: ChatMessage.Implementation | null | undefined): PlayersSee;
/**
 * Whether players are shown `actor`'s results as a player character's: it has a player owner, or it is a friendly NPC
 * and "Friendly NPCs count as player characters" is on, or its own flag says so (`flags.midi-qol.playersSeeAsPlayer`)
 */
export declare function countsAsPlayer(actor: Actor.Implementation | null | undefined, see?: PlayersSee): boolean;
