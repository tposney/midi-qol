import { defineService, reportServiceProblem } from "../../api/services.js";

/*
 * targetAC (contributors): changes to the AC an attack is tested against, for one target, on top of midi's own
 * (the target's AC, cover and what reduces it, the target descriptor's modifier). Every contributor is asked; their
 * deltas are added and each is shown on the hit card under its label. The same answer reaches the hit check, the
 * attack preview, the roll dialog and active defence, so contributors answer synchronously. Total cover stays a miss.
 *   MidiQOL.services.register("targetAC", "my-module.mounted", { for: q => isMounted(q.target) ? { delta: 2, label: "Mounted" } : undefined });
 */

export interface TargetACQuery {
  attacker: TokenDocument.Implementation;
  target: TokenDocument.Implementation;
  activity?: unknown;
  /** The use, at its hit check (not for a preview or the roll dialog) */
  workflow?: unknown;
}

export interface TargetACContribution {
  delta: number;
  label: string;
  /** An image for the card's icon (else a shield) */
  img?: string;
}

export interface TargetACContributor {
  for(query: TargetACQuery): TargetACContribution | undefined;
}

declare module "../../api/services.js" {
  interface MidiServices { targetAC: TargetACContributor }
}

export let targetACService: ReturnType<typeof defineService<TargetACContributor>>;

export function defineTargetACService() {
  targetACService = defineService<TargetACContributor>("targetAC", { step: "hit",
    kind: "contributors",
    label: "midi-qol.Services.Name.targetAC", description: "midi-qol.Services.About.targetAC"
  });
}

/** Every contributor's change to the target's AC (non-zero, finite deltas only) */
export function targetACContributions(query: TargetACQuery): TargetACContribution[] {
  const found: TargetACContribution[] = [];
  for (const contributor of targetACService?.all() ?? []) {
    try {
      const answer = contributor.for(query);
      if (!answer) continue;
      if (typeof answer.delta !== "number" || !Number.isFinite(answer.delta)) reportServiceProblem("targetAC", "contributor", "delta is not a finite number");
      else if (answer.delta) found.push(answer);
    } catch (err) { reportServiceProblem("targetAC", "contributor", "for failed", err); }
  }
  return found;
}
