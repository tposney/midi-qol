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
/** The scene flag holding a "What players see" level id (the Overview row's) */
export declare const SCENE_LEVEL_FLAG = "playersSee";
/** A scene's "What players see" level id, if it sets one */
export declare function sceneLevel(scene: Scene.Implementation | null | undefined): string | undefined;
/** The values a "What players see" level sets, by PlayersSee field */
export declare function levelValues(levelId: string): Partial<PlayersSee> | undefined;
/**
 * What players see on `scene` (default: the scene being viewed): the world's settings, with unsaved ones (View as a
 * player, from the settings panel) over them, and the scene's level over those
 * @param scene the scene of the card or use; null for the world's settings alone
 * @param pending unsaved values by setting or panel control name
 */
export declare function playersSee(scene?: Scene.Implementation | null, pending?: Readonly<Record<string, unknown>>): PlayersSee;
/** What players see for a card: its scene, and the unsaved values a View as a player copy carries */
export declare function playersSeeFor(card: ChatMessage.Implementation | null | undefined): PlayersSee;
/** The scene a chat message's use was on */
export declare function messageScene(message: ChatMessage.Implementation | null | undefined): Scene.Implementation | null | undefined;
/**
 * Whether players are shown `actor`'s results as a player character's: it has a player owner, or it is a friendly NPC
 * and "Friendly NPCs count as player characters" is on, or its own flag says so (`flags.midi-qol.playersSeeAsPlayer`)
 */
export declare function countsAsPlayer(actor: Actor.Implementation | null | undefined, see?: PlayersSee): boolean;
/** The scene's What players see level, in its settings' Visibility tab: none (the world's settings) or a level */
export declare function registerScenePlayersSee(): void;
