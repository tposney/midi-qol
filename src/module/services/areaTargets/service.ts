import { defineService, reportServiceProblem } from "../../api/services.js";

/*
 * areaTargets (contributors): which creatures an area contains, for targeting by an area (a template's region, during
 * placement and after). midi asks with the creatures that may be targeted at all (disposition, self, defeated: the
 * activity's and the Auto target setting's rules); the service answers which of them are in the area.
 *
 * A contributor may give the whole answer (`contains`) and may change an answer (`adjust`):
 *   - the answer is the highest-priority contributor's `contains` that gives one (undefined: the next one's turn);
 *     midi's own geometry is at priority 0, its use of Levels Volumetric Templates at 10
 *   - every contributor's `adjust` then adds to or removes from it, lowest priority first, so the highest has the
 *     last word
 *
 *   MidiQOL.services.register("areaTargets", "my-module", {
 *     adjust: ({ region, candidates }, inside) => ({ add: candidates.filter(t => myRule(region, t)).map(t => t.id) })
 *   });
 *
 * Called on every pointer move while an area is placed: answers are synchronous and should be cheap.
 */

export interface AreaTargetsQuery {
  /** The area: possibly unsaved (the one being placed) */
  region: RegionDocument.Implementation;
  /** The creatures that may be targeted, on the area's scene */
  candidates: readonly TokenDocument.Implementation[];
  /** The creature the area is from (its user), when known */
  source?: TokenDocument.Implementation;
  /** Walls stop the area (the Auto target setting's walls block choices) */
  wallsBlock: boolean;
  /** The Auto target action in force */
  autoTarget: string;
}

export interface AreaTargetsChange { add?: Iterable<string>, remove?: Iterable<string> }

export interface AreaTargetsContributor {
  /** The ids of the candidates in the area; undefined to leave the answer to the next contributor */
  contains?(query: AreaTargetsQuery): Iterable<string> | undefined;
  /** Candidates to add to or remove from the answer (`inside`: the answer so far) */
  adjust?(query: AreaTargetsQuery, inside: ReadonlySet<string>): AreaTargetsChange | undefined | void;
}

declare module "../../api/services.js" {
  interface MidiServices { areaTargets: AreaTargetsContributor }
}

export let areaTargetsService: ReturnType<typeof defineService<AreaTargetsContributor>>;

export function defineAreaTargetsService() {
  areaTargetsService = defineService<AreaTargetsContributor>("areaTargets", {
    kind: "contributors",
    description: "Which creatures an area contains: a contributor gives the answer (contains) or changes it (adjust)"
  });
}

/**
 * The contributors' answer: the first `contains` that gives one, then every `adjust`, last to first. Only candidates
 * are ever in it. A contributor that throws is reported and passed over.
 * @param contributors highest priority first
 */
export function combineAreaTargets(contributors: readonly AreaTargetsContributor[], query: AreaTargetsQuery,
  problem: (message: string, err: unknown) => void = () => undefined): Set<string> {
  const candidates = new Set(query.candidates.map(token => token.id).filter((id): id is string => !!id));
  const inside = new Set<string>();
  for (const contributor of contributors) {
    if (!contributor?.contains) continue;
    try {
      const answer = contributor.contains(query);
      if (answer === undefined) continue;
      for (const id of answer) if (candidates.has(id)) inside.add(id);
      break;
    } catch (err) {
      problem("contains failed; the next contributor answers", err);
    }
  }
  for (const contributor of [...contributors].reverse()) {
    if (!contributor?.adjust) continue;
    try {
      const change = contributor.adjust(query, inside);
      for (const id of change?.add ?? []) if (candidates.has(id)) inside.add(id);
      for (const id of change?.remove ?? []) inside.delete(id);
    } catch (err) {
      problem("adjust failed; its change is left out", err);
    }
  }
  return inside;
}

/** The ids of the candidates the area contains: the contributors' answer */
export function areaTargetIds(query: AreaTargetsQuery): Set<string> {
  return combineAreaTargets(areaTargetsService?.all() ?? [], query, (message, err) => reportServiceProblem("areaTargets", "contributor", message, err));
}
