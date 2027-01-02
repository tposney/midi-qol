import { register } from "../../api/services.js";
import { countCost } from "../../rules/optionalFlags.js";
import { acBonusCandidates, optionalACKey } from "../../utils.js";
import { flagFields } from "../rollBonuses/optionalFlags.js";
import { collectBonusCandidates, type OfferedBonus, type RollBonusQuery } from "../rollBonuses/service.js";
import { standingKey } from "../rollBonuses/standing.js";
import type { ResponseCandidate, ResponseQuery } from "./service.js";
import type { FailedSaveBonusSpec } from "../../lib/failedSaveResponse.js";

/*
 * The optional roll bonuses asked in the reaction prompt, as the reactions service's candidates: a defender's AC
 * bonuses when attacked or hit, a failed save's bonuses. They are listed here, on the asking client, so what filters
 * candidates (another contributor's adjust, the reaction already taken) applies to them; the reacting player's client
 * still applies them (their dice, their resources), leaving out those dropped here. A bonus costing the reaction is a
 * reaction; any other is offered whatever the reaction's state. A forced bonus is no offer: it is applied whenever its
 * count allows.
 */

/** Whether taking the bonus costs its creature's reaction: its declared cost, or a flag's count */
export function bonusCostsReaction(candidate: OfferedBonus): boolean {
  if (candidate.cost?.actions?.reaction?.cost) return true;
  const flag = flagFields(candidate);
  if (!flag) return false;
  const counts = foundry.utils.getProperty(flag.flagOwner, flag.flagKey) as { count?: unknown, countAlt?: unknown } | undefined;
  return [counts?.count, counts?.countAlt].some(count => countCost(count, flag.flagKey)?.key === "reaction");
}

/** A failed roll's fail bonuses: its roller's candidates after the result */
export function failBonusCandidates(actor: Actor.Implementation, roll: Roll, rollType: string, rollAbility: string | undefined): Promise<OfferedBonus[]> {
  const kind = rollType.startsWith("save") ? "save" : rollType.startsWith("skill") ? "skill" : "check";
  const id = rollAbility || undefined;
  const query: RollBonusQuery = { kind, actor, ...(kind === "skill" ? { skill: id } : { ability: id }) };
  return collectBonusCandidates(query, "postResult", roll, { success: false });
}

/** The prompt key of a bonus: what the reacting client matches its own candidates with */
export const bonusOfferKey = (prefix: "ac" | "bonus", candidate: OfferedBonus) => `${prefix}:${candidate.id}`;

/** A client's candidates without those the asking client dropped and, its reaction spent, those costing it */
export function bonusesLeft(candidates: OfferedBonus[], prefix: "ac" | "bonus", told: { droppedBonuses?: unknown, reactionSpent?: unknown }): OfferedBonus[] {
  const dropped: unknown[] = Array.isArray(told.droppedBonuses) ? told.droppedBonuses : [];
  return candidates.filter(candidate => !dropped.includes(bonusOfferKey(prefix, candidate)) && !(told.reactionSpent && bonusCostsReaction(candidate)));
}

interface Listed { prefix: "ac" | "bonus", optional: OfferedBonus[], forced: number }
const listed = new WeakMap<ResponseQuery, Promise<Listed | undefined>>();

async function list(query: ResponseQuery): Promise<Listed | undefined> {
  // Another creature's trigger: its reactions about others only, no bonuses of its own
  if (query.about && query.about !== query.target) return undefined;
  const spec = query.options?.failedSaveBonus as FailedSaveBonusSpec | undefined;
  let prefix: Listed["prefix"], candidates: OfferedBonus[] | undefined;
  if (spec) {
    const ability = spec.selector.split(".")[1];
    prefix = "bonus";
    candidates = await failBonusCandidates(query.actor, Roll.fromJSON(spec.result) as Roll, spec.rollType, ability === "all" ? undefined : ability);
  } else {
    if (!optionalACKey(query.triggerType)) return undefined;
    const acNow = await new Roll(`${foundry.utils.getProperty(query.actor, "system.attributes.ac.value") ?? 10}`).roll();
    prefix = "ac";
    candidates = (await acBonusCandidates(query.actor, query.target.uuid ?? undefined, query.source?.uuid, query.triggerType, acNow, query.options))?.candidates;
  }
  if (!candidates) return undefined;
  return { prefix, optional: candidates.filter(c => c.optional), forced: candidates.filter(c => !c.optional).length };
}

const listFor = (query: ResponseQuery) => {
  let found = listed.get(query);
  if (!found) listed.set(query, found = list(query));
  return found;
};

async function bonusOffers(query: ResponseQuery): Promise<ResponseCandidate[]> {
  const found = await listFor(query);
  if (!found) return [];
  return found.optional.map(candidate => ({
    offer: {
      key: bonusOfferKey(found.prefix, candidate), label: candidate.flagLabel ?? candidate.label, img: candidate.img, description: candidate.description,
      standingKey: standingKey(candidate), client: true as const,
      ...(bonusCostsReaction(candidate) ? { cost: { actions: { reaction: 1 } } } : {})
    }
  }));
}

/**
 * A query's bonuses as its asker counts them: how many are still offered, how many are forced, and those listed that
 * the service dropped (`kept`: the keys collectResponses returned). A contributor that didn't run drops none.
 */
export async function bonusesAsked(query: ResponseQuery, kept: ReadonlySet<string>): Promise<{ offered: number, forced: number, dropped: string[] }> {
  const ran = listed.has(query);
  const found = await listFor(query);
  if (!found) return { offered: 0, forced: 0, dropped: [] };
  const keys = found.optional.map(candidate => bonusOfferKey(found.prefix, candidate));
  const dropped = ran ? keys.filter(key => !kept.has(key)) : [];
  return { offered: keys.length - dropped.length, forced: found.forced, dropped };
}

export function registerBonusOffers(): void {
  register("responses", "midi-qol.bonuses", { for: bonusOffers }, { label: "midi-qol.ItemView.Section.bonuses" });
}
