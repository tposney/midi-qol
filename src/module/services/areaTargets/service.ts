import { defineService, entries, reportServiceProblem } from "../../api/services.js";

/*
 * Which creatures an area contains, for targeting by an area (a template's region, during placement and after). midi
 * asks with the creatures that may be targeted at all (disposition, self, defeated: the activity's and the Auto target
 * setting's rules); the answer is which of them are in the area. Two services:
 *
 * areaTargets (single): the test itself. midi's own goes by the centres of the squares a creature covers; its adapter
 * for Levels Volumetric Templates is used while that module is active, unless the table chooses otherwise
 * (configSettings.services.areaTargets.provider). A provider that can't answer (undefined) leaves it to midi's own.
 *
 *   MidiQOL.services.register("areaTargets", "my-module", {
 *     contains: ({ region, candidates }) => candidates.filter(t => MyGeometry.inside(region, t)).map(t => t.id)
 *   }, { label: "My Module", priority: 20, available: () => game.modules.get("my-module")?.active });
 *
 * areaTargetRules (contributors): changes to that answer, each adding or removing creatures, lowest priority first so
 * the highest has the last word. midi's own: a creature both sides of a cone pass through is in the cone. A rule
 * registered `optional` can be switched off in the settings.
 *
 *   MidiQOL.services.register("areaTargetRules", "my-module.rule", {
 *     adjust: ({ region, candidates }, inside) => ({ remove: candidates.filter(t => myException(region, t)).map(t => t.id) })
 *   }, { label: "My rule", optional: true });
 *
 * Asked on every pointer move while an area is placed: answers are synchronous and should be cheap.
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

export interface AreaTargetsProvider {
  /** The ids of the candidates in the area; undefined when it can't answer (midi's own test answers) */
  contains(query: AreaTargetsQuery): Iterable<string> | undefined;
}

export interface AreaTargetRule {
  /** Candidates to add to or remove from the answer (`inside`: the answer so far) */
  adjust(query: AreaTargetsQuery, inside: ReadonlySet<string>): AreaTargetsChange | undefined | void;
}

declare module "../../api/services.js" {
  interface MidiServices { areaTargets: AreaTargetsProvider, areaTargetRules: AreaTargetRule }
}

/** midi's own provider: the one that answers when the provider in use can't */
export const MIDI_AREA_TARGETS = "midi-qol";

export let areaTargetsService: ReturnType<typeof defineService<AreaTargetsProvider>>;
export let areaTargetRulesService: ReturnType<typeof defineService<AreaTargetRule>>;

export function defineAreaTargetsService() {
  areaTargetsService = defineService<AreaTargetsProvider>("areaTargets", { step: "targeting",
    kind: "single",
    label: "midi-qol.Services.Name.areaTargets", description: "midi-qol.Services.About.areaTargets"
  });
  areaTargetRulesService = defineService<AreaTargetRule>("areaTargetRules", { step: "targeting",
    kind: "contributors",
    label: "midi-qol.Services.Name.areaTargetRules", description: "midi-qol.Services.About.areaTargetRules"
  });
}

/**
 * The answer: the provider's (midi's own when it can't answer), then every rule's change, last to first. Only
 * candidates are ever in it. A provider or rule that throws is reported and passed over.
 * @param provider the provider in use
 * @param own midi's own provider, asked when `provider` gives no answer
 * @param rules highest priority first
 */
export function combineAreaTargets(provider: AreaTargetsProvider | undefined, own: AreaTargetsProvider | undefined, rules: readonly AreaTargetRule[],
  query: AreaTargetsQuery, problem: (message: string, err: unknown) => void = () => undefined): Set<string> {
  const candidates = new Set(query.candidates.map(token => token.id).filter((id): id is string => !!id));
  const inside = new Set<string>();
  for (const asked of provider === own ? [provider] : [provider, own]) {
    if (!asked) continue;
    try {
      const answer = asked.contains(query);
      if (answer === undefined) continue;
      for (const id of answer) if (candidates.has(id)) inside.add(id);
      break;
    } catch (err) {
      problem("contains failed; midi's own test answers", err);
    }
  }
  for (const rule of [...rules].reverse()) {
    try {
      const change = rule.adjust(query, inside);
      for (const id of change?.add ?? []) if (candidates.has(id)) inside.add(id);
      for (const id of change?.remove ?? []) inside.delete(id);
    } catch (err) {
      problem("a rule's adjust failed; its change is left out", err);
    }
  }
  return inside;
}

/** The ids of the candidates the area contains */
export function areaTargetIds(query: AreaTargetsQuery): Set<string> {
  const own = entries("areaTargets").find(entry => entry.id === MIDI_AREA_TARGETS)?.provider;
  return combineAreaTargets(areaTargetsService?.get() ?? own, own, areaTargetRulesService?.all() ?? [], query,
    (message, err) => reportServiceProblem("areaTargets", "provider", message, err));
}
