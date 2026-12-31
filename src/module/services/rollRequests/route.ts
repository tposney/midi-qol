import type { AdapterAnswer, AdapterSupport, RollAdapter, RollRequest, RollResult, RollTarget } from "./types.js";

/*
 * Which adapter asks each target of a request, and which targets midi rolls itself: a module adapter that claims the
 * target, else the adapter the settings name for it; either only if it can say the request (its `supports`). The rest,
 * and targets whose roller is "auto", get the automatic roll. Pure: no Foundry.
 */

/** Whether an adapter can say a request: its kind, a choice of several, a tool, a hidden DC */
export function supportsRequest(support: AdapterSupport, request: RollRequest): boolean {
  if (support.kinds !== "any" && !support.kinds.includes(request.kind)) return false;
  const { abilities = [], skills = [], tools = [] } = request.choices;
  if (support.choices === "one" && abilities.length + skills.length + tools.length > 1) return false;
  if (!support.tools && tools.length) return false;
  if (!support.hiddenDC && request.dc !== undefined && !request.showDC) return false;
  return (["action", "contest", "rule"] as const).every(tag => !request.tags[tag] || support.tags?.includes(tag));
}

export interface Routed {
  /** Each adapter's targets, in request order */
  batches: Map<string, RollTarget[]>;
  /** Rolled by midi itself */
  automatic: RollTarget[];
  /** Why a target the settings sent to an adapter was rolled automatically instead: the adapter, and the reason */
  fallbacks: { target: RollTarget, adapter: string, reason: "unavailable" | "unsupported" }[];
}

/**
 * @param request the request
 * @param adapters the available adapters, by id (claims are asked in this order)
 * @param claimed whether an adapter claims a target (a failing claim is the caller's to report: false here)
 */
export function routeRequest(request: RollRequest, adapters: ReadonlyMap<string, RollAdapter>,
  claimed: (id: string, adapter: RollAdapter, target: RollTarget) => boolean): Routed {
  const routed: Routed = { batches: new Map(), automatic: [], fallbacks: [] };
  const add = (id: string, target: RollTarget) => routed.batches.set(id, [...(routed.batches.get(id) ?? []), target]);
  for (const target of request.targets) {
    const claimant = [...adapters].find(([id, adapter]) => !!adapter.claims && supportsRequest(adapter.supports, request) && claimed(id, adapter, target));
    if (claimant) { add(claimant[0], target); continue; }
    const id = target.roller.kind === "auto" ? undefined : target.adapter;
    if (!id) { routed.automatic.push(target); continue; }
    const adapter = adapters.get(id);
    if (!adapter) routed.fallbacks.push({ target, adapter: id, reason: "unavailable" });
    else if (!supportsRequest(adapter.supports, request)) routed.fallbacks.push({ target, adapter: id, reason: "unsupported" });
    else { add(id, target); continue; }
    routed.automatic.push(target);
  }
  return routed;
}

/** What a result reads of a roll: dnd5e's D20Roll, or any roll with a total */
interface RollFacts { total?: number, isCritical?: boolean, isFumble?: boolean, d20?: { total?: number } }

/**
 * A target's result from its answer: the first roll is the one decided, its success by `decide` when there is a DC
 * @param answered the target, how it was answered and by which adapter
 * @param answer the adapter's (or the automatic roll's) answer
 * @param dc the request's DC
 * @param decide midi's decision (saveOutcome)
 */
export function resultFor(answered: { targetId: string, how: RollResult["how"], adapter?: string }, answer: AdapterAnswer,
  dc: number | undefined, decide: (query: { total: number, dc: number, critical: boolean, fumble: boolean }) => boolean): RollResult {
  const rolls = (Array.isArray(answer) ? answer : answer ? [answer] : []).filter(Boolean);
  const roll = rolls[0] ?? null;
  const facts = roll as unknown as RollFacts | null;
  const result: RollResult = { targetId: answered.targetId, roll, rolls, how: answered.how, ...(answered.adapter ? { adapter: answered.adapter } : {}) };
  if (typeof facts?.total !== "number") return result;
  result.total = facts.total;
  // dnd5e's critical getters throw on a roll with no d20 (a fixed number): only a d20 roll has them
  const d20 = typeof facts.d20?.total === "number";
  if (d20) result.natural = facts.d20!.total;
  if (dc !== undefined) result.success = decide({ total: facts.total, dc, critical: d20 && !!facts.isCritical, fumble: d20 && !!facts.isFumble });
  return result;
}
