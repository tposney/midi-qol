import { cardSourceActor } from "./cardState.js";
import { reveals, revealedSaveDetail } from "../services/revealPolicy/service.js";
import { safeGetGameSetting } from "../settings.js";
import { playersSee, playersSeeFor } from "./playersSee.js";

/**
 * Asked of the reveal policy (services/revealPolicy), whose default provider is the rule below.
 * Who sees what of a save: one rule for midi's saves section, its damage lines, the save messages and dnd5e's
 * summaries of them, and the DC in save requests. A card's challenge (its DC, and its NPC targets' results) is the
 * caster's: dnd5e's challenge visibility "player" shows it to players when the caster has a player owner, whoever
 * clicked; the caster's owners always see it. A player character's (or player-owned NPC's) result is shown unless
 * "none". midi's save display then decides how much of a visible result is shown.
 */

export type SaveDisplayLevel = "none" | "dice" | "total" | "outcome" | "gm";
/**
 * How saves are shown: "none" when midi doesn't check them, else Save results (lib/playersSee.ts, a scene's level
 * applied; for a card, its scene and a View as a player copy's unsaved values)
 */
export function saveDisplayLevel(scene?: Scene.Implementation | null, card?: ChatMessage.Implementation | null): SaveDisplayLevel {
  const see = card ? playersSeeFor(card) : playersSee(scene);
  if (see.autoCheckSaves === "none") return "none";
  return (["dice", "total", "outcome", "gm"].includes(see.saveResults) ? see.saveResults : "total") as SaveDisplayLevel;
}

/** The actor whose challenge a card is: the one that used the activity. */
export function cardActor(card: ChatMessage.Implementation | null | undefined): Actor.Implementation | undefined {
  if (!card) return undefined;
  return cardSourceActor(card) ?? card.speakerActor ?? undefined;
}

/** Whether `user` sees the challenge of a card used by `caster`. */
export function challengeVisible(caster: Actor.Implementation | null | undefined, user: User.Implementation | null | undefined = game.user, card?: ChatMessage.Implementation): boolean {
  return reveals({ subject: "challenge", user, caster: caster ?? undefined, card });
}

/** Whether players who don't own `caster` see the challenge of a card it used. */
export function challengeVisibleToPlayers(caster: Actor.Implementation | null | undefined): boolean {
  switch (safeGetGameSetting("dnd5e", "challengeVisibility")) {
    case "all": return true;
    case "player": return !!caster?.hasPlayerOwner;
    default: return false;
  }
}

/** Whether `user` sees a target's save result on a card used by `caster`; `playerOwned`: the target has a player owner. */
export function canSeeSaveResult(caster: Actor.Implementation | null | undefined, playerOwned: boolean, user: User.Implementation | null | undefined = game.user, card?: ChatMessage.Implementation): boolean {
  return reveals({ subject: "saveResult", user, caster: caster ?? undefined, playerOwned, card });
}

/** Whether `user` sees a player character's save outcome: as canSeeSaveResult, or its owner unless whisper/gmOnly (as dnd5e shows a roll's challenge to its roller). */
export function canSeePlayerOutcome(caster: Actor.Implementation | null | undefined, target: Actor.Implementation | null | undefined, user: User.Implementation | null | undefined = game.user, card?: ChatMessage.Implementation): boolean {
  if (canSeeSaveResult(caster, true, user, card)) return true;
  return !!(target && user && target.testUserPermission(user, "OWNER")) && saveDisplayLevel(undefined, card) !== "gm";
}

/** How much of a visible save a player sees: the dice for player characters and allShow, else the total or just the outcome. */
export function saveDetail(playerOwned: boolean, card?: ChatMessage.Implementation): "outcome" | "total" | "dice" {
  return revealedSaveDetail({ playerOwned, card });
}
