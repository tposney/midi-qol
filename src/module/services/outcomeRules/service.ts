import { defineService, reportServiceProblem } from "../../api/services.js";

/*
 * Two contributors services for rules that decide an outcome once a roll is made (rollModifiers' contributors
 * answer before the roll):
 *
 * - saveOutcome: whether a save succeeded, and what it lets through of damage a save halves. midi's answer is total >= DC
 *   (a roll decided outright, such as Legendary Resistance's, keeps its result; total cover saves); a contributor may
 *   answer instead (the first answer, highest priority first). A use's save is asked again each time its roll changes.
 *   `usesCriticals`: a natural 20 or 1 matters to it, so a save roll keeps them. midi's: critical saves (a rule),
 *   Sculpt Spells / Careful Spell (src/rules/sculptCareful.ts).
 *     MidiQOL.services.register("saveOutcome", "my-module.nat20", { usesCriticals: true, for: q => q.critical ? { success: true } : undefined });
 *
 * - attackOutcome: whether a hit on a target is a critical, at the hit check (the target's AC known): a contributor's
 *   answer overrides the roll's critical, with its reason.
 *     MidiQOL.services.register("attackOutcome", "my-module.margin", { for: q => ({ critical: q.total >= q.ac + 5, label: "By 5" }) });
 */

export interface SaveOutcomeQuery {
  total: number;
  dc: number;
  /** A natural 20 / 1 on the roll */
  critical: boolean;
  fumble: boolean;
  actor?: Actor.Implementation;
  /** The creature saving and the use asking, when a use's save is judged (not for a save rolled on its own) */
  target?: TokenDocument.Implementation;
  workflow?: unknown;
}

export interface SaveOutcomeAnswer {
  success: boolean;
  /**
   * What the save lets through of damage a save halves: "super" none on a success, half on a failure (Evasion);
   * "semi" none on a success, all on a failure
   */
  saver?: "super" | "semi";
}

export interface SaveOutcomeContributor {
  usesCriticals?: boolean;
  for(query: SaveOutcomeQuery): SaveOutcomeAnswer | undefined;
}

export interface AttackOutcomeQuery {
  total: number;
  ac: number;
  critical: boolean;
  /** The attack's targets (one target: a margin rule applies) */
  targetCount: number;
  workflow?: unknown;
}

export interface AttackOutcomeContributor {
  for(query: AttackOutcomeQuery): { critical: boolean, key: string, label: string } | undefined;
}

declare module "../../api/services.js" {
  interface MidiServices { saveOutcome: SaveOutcomeContributor, attackOutcome: AttackOutcomeContributor }
}

export let saveOutcomeService: ReturnType<typeof defineService<SaveOutcomeContributor>>;
export let attackOutcomeService: ReturnType<typeof defineService<AttackOutcomeContributor>>;

export function defineOutcomeServices() {
  saveOutcomeService = defineService<SaveOutcomeContributor>("saveOutcome", { step: "saves",
    kind: "contributors",
    label: "midi-qol.Services.Name.saveOutcome", description: "midi-qol.Services.About.saveOutcome"
  });
  attackOutcomeService = defineService<AttackOutcomeContributor>("attackOutcome", { step: "hit",
    kind: "contributors",
    label: "midi-qol.Services.Name.attackOutcome", description: "midi-qol.Services.About.attackOutcome"
  });
}

/** A contributor's answer on the save, if one gives one */
export function saveOutcomeAnswer(query: SaveOutcomeQuery): SaveOutcomeAnswer | undefined {
  for (const contributor of saveOutcomeService?.all() ?? []) {
    try {
      const answer = contributor.for(query);
      if (answer) return answer;
    } catch (err) { reportServiceProblem("saveOutcome", "contributor", "for failed", err); }
  }
  return undefined;
}

/** A contributor's answer on whether the save succeeded, if one gives one */
export const saveOutcomeOverride = (query: SaveOutcomeQuery): boolean | undefined => saveOutcomeAnswer(query)?.success;

/** The save's outcome: a contributor's answer, else total >= DC */
export function saveSucceeded(query: SaveOutcomeQuery): boolean {
  return saveOutcomeOverride(query) ?? query.total >= query.dc;
}

/** A natural 20 or 1 on a save matters to an available contributor */
export const saveCriticalsCount = () => (saveOutcomeService?.all() ?? []).some(c => c.usesCriticals);

/** A contributor's verdict on a hit's critical, if one gives one */
export function attackCritical(query: AttackOutcomeQuery): { critical: boolean, key: string, label: string } | undefined {
  for (const contributor of attackOutcomeService?.all() ?? []) {
    try {
      const answer = contributor.for(query);
      if (answer) return answer;
    } catch (err) { reportServiceProblem("attackOutcome", "contributor", "for failed", err); }
  }
  return undefined;
}
