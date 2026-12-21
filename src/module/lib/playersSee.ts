import { configSettings, safeGetGameSetting } from "../settings.js";
import { tokenFor } from "./tokenResolver.js";
import { settingsOf } from "./viewer.js";
import type { PlayersSeeSettings } from "./playersSeeRules.js";
import { SETTINGS_FEATURES } from "./settingsFeatures.js";

/*
 * What players see, as every display reads it: the world's settings (midi's and dnd5e's), with the level a scene sets
 * (its "What players see" in the scene's settings) over them for cards and uses on that scene. Per viewer questions go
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

/** The scene flag holding a "What players see" level id (the Overview row's) */
export const SCENE_LEVEL_FLAG = "playersSee";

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

/** A scene's "What players see" level id, if it sets one */
export function sceneLevel(scene: Scene.Implementation | null | undefined): string | undefined {
  const level = scene ? foundry.utils.getProperty(scene, `flags.midi-qol.${SCENE_LEVEL_FLAG}`) : undefined;
  return typeof level === "string" && level ? level : undefined;
}

/** The values a "What players see" level sets, by PlayersSee field */
export function levelValues(levelId: string): Partial<PlayersSee> | undefined {
  const level = SETTINGS_FEATURES.find(f => f.id === "playersSee")?.levels.find(l => l.id === levelId);
  if (!level) return undefined;
  const values: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(level.values)) values[CONTROL_FIELDS[key] ?? key] = value;
  return values as Partial<PlayersSee>;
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
 * What players see on `scene` (default: the scene being viewed): the world's settings, with unsaved ones (View as a
 * player, from the settings panel) over them, and the scene's level over those
 * @param scene the scene of the card or use; null for the world's settings alone
 * @param pending unsaved values by setting or panel control name
 */
export function playersSee(scene?: Scene.Implementation | null, pending?: Readonly<Record<string, unknown>>): PlayersSee {
  let see = worldPlayersSee();
  if (pending) see = { ...see, ...pendingValues(see, pending) };
  const level = sceneLevel(scene === undefined ? canvas?.scene : scene);
  const values = level ? levelValues(level) : undefined;
  return values ? { ...see, ...values } : see;
}

/** What players see for a card: its scene, and the unsaved values a View as a player copy carries */
export function playersSeeFor(card: ChatMessage.Implementation | null | undefined): PlayersSee {
  return playersSee(card ? messageScene(card) : undefined, settingsOf(card));
}

/** The scene a chat message's use was on */
export function messageScene(message: ChatMessage.Implementation | null | undefined): Scene.Implementation | null | undefined {
  const id = message?.speaker?.scene;
  return id ? game.scenes?.get(id) ?? undefined : undefined;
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

/** The scene's What players see level, in its settings' Visibility tab: none (the world's settings) or a level */
export function registerScenePlayersSee() {
  Hooks.on("renderSceneConfig", (app: { document?: Scene.Implementation }, element: HTMLElement) => {
    if (!game.user?.isGM || element.querySelector(".midi-qol-scene-players-see")) return;
    const tab = element.querySelector('.tab[data-tab="visibility"]');
    const feature = SETTINGS_FEATURES.find(f => f.id === "playersSee");
    if (!tab || !feature) return;
    const current = sceneLevel(app.document);
    // None chosen: the world's settings (the hint says so)
    const options = [`<option value="">—</option>`,
      ...feature.levels.map(l => `<option value="${l.id}" ${l.id === current ? "selected" : ""}>${foundry.utils.escapeHTML(game.i18n?.localize(l.label) ?? l.id)}</option>`)];
    const group = document.createElement("div");
    group.className = "form-group midi-qol-scene-players-see";
    group.innerHTML = `<label>${game.i18n?.localize("midi-qol.PlayersSee.Scene.Name")}</label>
      <div class="form-fields"><select name="flags.midi-qol.${SCENE_LEVEL_FLAG}">${options.join("")}</select></div>
      <p class="hint">${game.i18n?.localize("midi-qol.PlayersSee.Scene.Hint")}</p>`;
    tab.append(group);
  });
}
