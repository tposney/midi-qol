import type { Workflow } from "../../Workflow.js";
import { defineService, entries, reportServiceProblem } from "../../api/services.js";

/*
 * reactions (contributors): the reactions a creature is offered when something happens to it. A contributor
 * names candidate activities; midi asks the creature's player through the request core (lib/requests.ts). midi's own
 * contributor offers the creature's items with a reaction activity whose reaction condition is met
 * (services/responses/provider.ts). Another module's framework registers its own, and stops prompting itself.
 *
 *   MidiQOL.services.register("responses", "my-module.parry", {
 *     for: ({ actor, trigger }) => trigger === "isHit" ? [{ activityUuid: parryUuid, wouldChange: ({ attackTotal, ac }) => attackTotal < ac + 3 }] : []
 *   });
 * A candidate may be an offer instead of an activity (`{ offer: { key, label, img, take(query) } }`):
 * listed in the same prompt, its `take` run on the asking client; it may give back a new AC.
 *
 * Once every contributor has offered, each contributor with `adjust` (contract 3) is given the whole list, in
 * registration order, and returns what is offered instead: fewer, more or other candidates (War Caster's spells in
 * place of an opportunity attack, a feature allowing only its own weapon). midi's rules answer here through the
 * `reactionOffers` event (lib/entries/reactionOffers.ts).
 */

export interface ResponseQuery {
  /** The use it responds to (none for a reaction asked outside a use) */
  workflow: Workflow | undefined;
  /** The reacting creature's token. */
  target: TokenDocument.Implementation;
  actor: Actor.Implementation;
  /** midi's trigger type (reaction, reactionattacked, reactiondamage...). */
  triggerType: string;
  /** The reaction condition's `reaction` value: isHit, isMissed, isAttacked, isDamaged, isSaveFailure... */
  trigger: string;
  triggeringRoll?: Roll | null;
  /** The reacting creature has used its reaction this round. */
  usedReaction: boolean;
  /** The event this is (lib/entries: attacked, hit, missed, saveRequested, saveFailed, saveSucceeded, damaging, healing) */
  eventId?: string;
  /**
   * The creature the trigger is about when it is not the reacting one (an ally attacked: Protective Field; a creature
   * casting: Counterspell). Only contributors with `aboutOthers` are asked then (lib/reactionReach.ts).
   */
  about?: TokenDocument.Implementation;
  /** The creature the trigger comes from: the attacker, the mover (an opportunity attack), the caster */
  source?: TokenDocument.Implementation;
  options: any;
}

/** What a reaction prompt's choice gives back: a reaction used (name, uuid), a new AC (an AC bonus) */
export type ResponseAnswer = {
  name?: string, uuid?: string, ac?: number, itemName?: string, itemUuid?: string,
  /** A failed save's roll after the bonuses taken in the same prompt (Roll JSON), and whether it now succeeds */
  saveRoll?: string, saveSucceeded?: boolean,
  /** The target's acOnAttack flag gives the attack Disadvantage: the attacker's use applies it */
  imposeDisadvantage?: boolean,
  /** A bonus costing the reaction was applied with the answer */
  reactionTaken?: boolean
};

/**
 * A choice that is not a whole activity (an entry's reaction or ask, an AC bonus). Shown in the reaction
 * prompt beside the activities; `take` runs on the client that asked (the use's), not the reacting player's.
 */
export interface ResponseOffer {
  /** Unique within its contributor */
  key: string;
  label: string;
  img?: string;
  /** The prompt's tooltip */
  description?: string;
  /**
   * Whether taking it could change the outcome, when the contributor can tell (false: hidden from a player
   * who hasn't turned on Show every bonus offer); undefined: always shown
   */
  canMatter?: boolean;
  /** The key of the player's standing choice on it: one that survives its document being made again (an effect a spell applies each cast); default its contributor and key */
  standingKey?: string;
  /**
   * What responding costs, in the economy's terms (`{ actions: { reaction: 1 } }`; none: free). midi offers it only while
   * the creature can pay; `take` spends it. A response is not only a dnd5e reaction: a free one, a legendary
   * resistance, an opportunity attack or a readied use released are the same kind of offer.
   */
  cost?: { actions?: Partial<Record<"reaction" | "bonus" | "action", number>> };
  /** Applied by the reacting player's client, which finds it by `key` (a roll bonus: bonusOffers.ts); it has no `take` */
  client?: true;
  take?(query: ResponseQuery): Promise<ResponseAnswer | void> | ResponseAnswer | void;
}

export type ResponseCandidate = {
  /** Whether using it could change what happened (a hit it can't turn into a miss: no). Not offered when false; a throw counts as true. */
  wouldChange?: (query: ResponseQuery) => boolean | Promise<boolean>;
} & ({
  /** The activity used when it is chosen (on the reacting player's client). */
  activityUuid: string;
  offer?: undefined;
} | {
  offer: ResponseOffer;
  activityUuid?: undefined;
});

export interface ResponseContributor {
  /** It offers reactions about another creature (query.about); without it, it is asked only about its own creature */
  aboutOthers?: boolean;
  for?(query: ResponseQuery): readonly ResponseCandidate[] | undefined | Promise<readonly ResponseCandidate[] | undefined>;
  /** The candidates every contributor offered (with earlier adjustments): what is offered instead; undefined leaves them */
  adjust?(query: ResponseQuery, candidates: readonly ResponseCandidate[]): readonly ResponseCandidate[] | undefined | Promise<readonly ResponseCandidate[] | undefined>;
}

declare module "../../api/services.js" {
  interface MidiServices { responses: ResponseContributor }
}

export let responsesService: ReturnType<typeof defineService<ResponseContributor>>;

export function defineResponsesService() {
  responsesService = defineService<ResponseContributor>("responses", { setBy: ["doReactions", "gmDoReactions", "opportunityAttacks"], step: "use",
    kind: "contributors",
    contract: 3,
    label: "midi-qol.ItemView.Section.reactions", description: "midi-qol.Services.About.responses"
  });
}

/** The candidate's identity: its activity, or its contributor's offer key */
const candidateKey = (contributor: string, candidate: ResponseCandidate) => candidate?.activityUuid ?? (candidate?.offer ? `${contributor}:${candidate.offer.key}` : undefined);

/**
 * Every contributor's candidates, as the adjusting contributors leave them, that could change the result, once each
 * (a failing contributor is reported and skipped).
 */
export async function collectResponses(query: ResponseQuery): Promise<{ contributor: string, candidate: ResponseCandidate }[]> {
  const providers = entries<ResponseContributor>("responses").filter(({ provider }) => !query.about || query.about === query.target || provider.aboutOthers);
  const offered = new Map<ResponseCandidate, string>();
  for (const { id, provider } of providers) {
    if (!provider.for) continue;
    try { for (const candidate of await provider.for(query) ?? []) if (candidate) offered.set(candidate, id); }
    catch (err) { reportServiceProblem("responses", id, "failed", err); }
  }
  let list = [...offered.keys()];
  for (const { id, provider } of providers) {
    if (!provider.adjust) continue;
    try {
      const adjusted = await provider.adjust(query, list);
      if (!adjusted) continue;
      list = adjusted.filter(Boolean);
      for (const candidate of list) if (!offered.has(candidate)) offered.set(candidate, id);
    }
    catch (err) { reportServiceProblem("responses", id, "adjust failed", err); }
  }
  const found: { contributor: string, candidate: ResponseCandidate }[] = [];
  const seen = new Set<string>();
  for (const candidate of list) {
    const id = offered.get(candidate)!;
    const key = candidateKey(id, candidate);
    if (!key || seen.has(key)) continue;
    if (candidate.offer?.cost?.actions?.reaction && query.usedReaction) continue;
    let changes = true;
    try { changes = candidate.wouldChange ? !!(await candidate.wouldChange(query)) : true; }
    catch (err) { reportServiceProblem("responses", id, `wouldChange failed for ${key}`, err); }
    if (!changes) continue;
    seen.add(key);
    found.push({ contributor: id, candidate });
  }
  return found;
}
