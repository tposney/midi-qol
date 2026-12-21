import { defineService, reportServiceProblem } from "../../api/services.js";
import { countsAsPlayer, playersSee, playersSeeFor } from "../../lib/playersSee.js";
import { playersSeeRule, saveDetailRule } from "../../lib/playersSeeRules.js";

/*
 * revealPolicy (single): what a user may learn of a use. midi's display settings are the default provider (dnd5e's
 * challenge visibility, Auto Check Saves, Auto Check Hit); a provider answering undefined leaves it to them.
 *
 *   MidiQOL.services.register("revealPolicy", "my-module", {
 *     reveals: ({ subject, user, target }) => subject === "ac" ? user.isGM || target?.hasPlayerOwner : undefined
 *   }, { priority: 10 });
 *
 * Subjects: "challenge" (a card's DC and its NPC targets' results, the caster's challenge), "saveResult" (a target's
 * save outcome), "hitResult" (hit or miss), "ac" (a target's AC at the attack), "tableResult" (an activity's table
 * result), "attacker" (what acts on a creature, for its reaction prompt: by default, unless the creature can't see it),
 * "resistances" (a target's resistances, immunities and vulnerabilities as its damage shows them) and "hpState" (the
 * hit points a target lost or gained: by default its owners, and others as Player Damage Card shows them), and
 * "hiddenAttacker" (a hidden token acting: by default only its owners; asked per viewer by the cues), "hitTargets" (who an
 * attack was made at). "Player" in midi's rules is lib/playersSee.ts countsAsPlayer (a player owner, or the exceptions).
 * Names are the tokenNames service's. `saveDetail` says how much of a visible save is shown.
 */

export type RevealSubject = "challenge" | "saveResult" | "hitResult" | "ac" | "hitTargets" | "tableResult" | "attacker" | "resistances" | "hpState" | "hiddenAttacker";
export type SaveDetail = "outcome" | "total" | "dice";

export interface RevealQuery {
  subject: RevealSubject;
  user: User.Implementation;
  /** The actor whose use it is */
  caster?: Actor.Implementation;
  /** The target */
  target?: Actor.Implementation;
  /** The target has a player owner (saves: a player character's result) */
  playerOwned?: boolean;
  card?: ChatMessage.Implementation;
  /** "attacker": the target can see the creature acting on it */
  seen?: boolean;
}

export interface SaveDetailQuery { user?: User.Implementation, caster?: Actor.Implementation, playerOwned: boolean, card?: ChatMessage.Implementation }

export interface RevealPolicyProvider {
  /** May `user` learn this? undefined: leave it to midi's settings */
  reveals?(query: RevealQuery): boolean | undefined;
  /** How much of a visible save `user` sees; undefined: midi's settings */
  saveDetail?(query: SaveDetailQuery): SaveDetail | undefined;
}

declare module "../../api/services.js" {
  interface MidiServices { revealPolicy: RevealPolicyProvider }
}

export let revealPolicyService: ReturnType<typeof defineService<RevealPolicyProvider>>;

/* midi's settings: the default provider (lib/playersSeeRules.ts on the effective settings, lib/playersSee.ts) */
function owns(user: User.Implementation, actor: Actor.Implementation | undefined): boolean {
  return !!actor && actor.testUserPermission(user, "OWNER");
}

/** The settings that apply: the card's (its scene, a View as a player copy's unsaved values), else the viewed scene's */
const settingsFor = (card: ChatMessage.Implementation | undefined) => card ? playersSeeFor(card) : playersSee();

export function midiReveals(query: RevealQuery): boolean {
  const { subject, user, caster, target } = query;
  if (user.isGM) return true;
  switch (subject) {
    case "tableResult": return true;
    case "attacker": return query.seen !== false;
    case "hiddenAttacker": return owns(user, caster);
    case "challenge": case "saveResult": case "hitResult": case "ac": case "hitTargets": case "resistances": case "hpState": {
      const see = settingsFor(query.card);
      return playersSeeRule(see, subject, {
        isGM: false, ownsCaster: owns(user, caster), ownsTarget: owns(user, target),
        casterIsPlayer: countsAsPlayer(caster, see), targetIsPlayer: query.playerOwned ?? countsAsPlayer(target, see)
      });
    }
    default: return true;
  }
}

export function midiSaveDetail(query: SaveDetailQuery): SaveDetail {
  return saveDetailRule(settingsFor(query.card), query.playerOwned);
}

export function defineRevealPolicyService() {
  revealPolicyService = defineService<RevealPolicyProvider>("revealPolicy", {
    kind: "single",
    label: "midi-qol.Services.Name.revealPolicy", description: "midi-qol.Services.About.revealPolicy"
  });
  revealPolicyService.register("midi-qol", { reveals: midiReveals, saveDetail: midiSaveDetail }, { label: "midi-qol.Services.Member.displaySettings" });
}

type QueryFor<Q> = Omit<Q, "user"> & { user?: User.Implementation | null };

/** The active provider's answer, if it isn't midi's own and it gives one */
export function providerReveals(query: QueryFor<RevealQuery>): boolean | undefined {
  const user = query.user ?? game.user;
  if (!user) return undefined;
  const provider = revealPolicyService?.get();
  if (!provider?.reveals || provider.reveals === midiReveals) return undefined;
  try {
    const answer = provider.reveals({ ...query, user });
    return typeof answer === "boolean" ? answer : undefined;
  } catch (err) {
    reportServiceProblem("revealPolicy", "active provider", `reveals(${query.subject}) failed; midi's settings are used`, err);
    return undefined;
  }
}

/**
 * May `query.user` (default: this user) learn `query.subject`: the active provider, else midi's settings
 * @param query `subject`: what would be learned; `user`: who asks; `caster`, `target`: the use's actor and the target; `playerOwned`: the target has a player owner; `card`: the use's card; `seen`: for "attacker", whether the target sees it
 */
export function reveals(query: QueryFor<RevealQuery>): boolean {
  const user = query.user ?? game.user;
  if (!user) return false;
  return providerReveals(query) ?? midiReveals({ ...query, user });
}

/** How much of a visible save `user` sees: the active provider, else midi's settings */
export function revealedSaveDetail(query: QueryFor<SaveDetailQuery>): SaveDetail {
  const full: SaveDetailQuery = { ...query, user: query.user ?? game.user ?? undefined };
  const provider = revealPolicyService?.get();
  if (provider?.saveDetail && provider.saveDetail !== midiSaveDetail) {
    try {
      const answer = provider.saveDetail(full);
      if (answer === "outcome" || answer === "total" || answer === "dice") return answer;
    } catch (err) {
      reportServiceProblem("revealPolicy", "active provider", "saveDetail failed; midi's settings are used", err);
    }
  }
  return midiSaveDetail(full);
}
