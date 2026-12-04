import { Registry } from "../api/registry.js";

/*
 * midi's damage calculation as steps: what midi does to a target's damage inside dnd5e's calculation,
 * each step registered by id so it can be replaced or turned off. They run in dnd5e's two calculation hooks
 * (preCalculateDamage, then calculateDamage after dnd5e's resistances), in the order the "save / DR order" setting
 * picks. The damageModifiers stages (bonus, flat and percent reduction, complete) are steps here too. Other modules
 * add steps with a placement (before/after a step). No Foundry here.
 */

export type DamageCalculationPhase = "pre" | "calculate";
/** The setting: DRSaveDr = DR, then saves; SaveDRDr = saves, then DR (both before resistances); SaveDrDR = saves, then DR after resistances. */
export type SaveDROrder = "DRSaveDr" | "SaveDRDr" | "SaveDrDR" | string;

/** A step's run: false cancels the damage application. */
export type DamageCalculationRun<P> = (params: P) => boolean | void;

/** Where another module's step runs: before or after a step (midi's or another placed one), else at the end of `phase`. */
export interface DamageCalculationPlacement {
  /** The phase when the anchor is not in the order (default "calculate"); with an anchor, the anchor's phase wins. */
  phase?: DamageCalculationPhase;
  before?: string;
  after?: string;
}

/** midi's own steps of each phase, in order, for a save / DR order. */
function midiOrder(phase: DamageCalculationPhase, order: SaveDROrder): string[] {
  if (phase === "pre") {
    const savesAndDR = order === "DRSaveDr" ? ["midi-qol.damageReduction"]
      : order === "SaveDRDr" ? ["midi-qol.saves", "midi-qol.damageReduction"]
      : order === "SaveDrDR" ? ["midi-qol.saves"] : [];
    return ["midi-qol.sourceIgnores", "midi-qol.dropUnmatchedOtherDamage", "midi-qol.uncannyDodge", "midi-qol.modifiers.bonus",
      ...savesAndDR, "midi-qol.modifiers.flatReduction", "midi-qol.absorption"];
  }
  return ["midi-qol.restoreAbsorption", ...(order === "DRSaveDr" ? ["midi-qol.saves"] : []), "midi-qol.traitMultipliers",
    "midi-qol.customResistances", "midi-qol.modifiers.percentReduction", ...(order === "SaveDrDR" ? ["midi-qol.damageReduction"] : []),
    "midi-qol.challengeModeArmor", "midi-qol.modifiers.complete"];
}

const steps = new Registry<DamageCalculationRun<any>, { placement?: DamageCalculationPlacement }>();

/**
 * The steps of each phase, in order, for a save / DR order: midi's, with placed steps put in, in registration order.
 * @param phase the phase whose steps are wanted: "pre" or "calculate"
 * @param order the "save / DR order" setting's value
 */
export function damageCalculationOrder(phase: DamageCalculationPhase, order: SaveDROrder): string[] {
  const phases: Record<DamageCalculationPhase, string[]> = { pre: midiOrder("pre", order), calculate: midiOrder("calculate", order) };
  for (const { id, meta: { placement } } of steps.list()) {
    if (!placement) continue;
    const anchor = placement.before ?? placement.after;
    const home = (["pre", "calculate"] as const).find(p => anchor && phases[p].includes(anchor));
    const list = phases[home ?? placement.phase ?? "calculate"];
    if (!home) list.push(id);
    else list.splice(list.indexOf(anchor!) + (placement.before ? 0 : 1), 0, id);
  }
  return phases[phase];
}

/**
 * Register (or replace, by id) a damage calculation step. midi's ids are already in the order; another id runs only
 * with a placement. Replacing a step keeps its place unless a new placement is given.
 * @param id the step's id
 * @param run the step; returning false cancels the damage application
 * @param placement the step it runs before or after, else the phase it is put at the end of
 */
export function registerDamageCalculationStep<P>(id: string, run: DamageCalculationRun<P>, placement?: DamageCalculationPlacement): void {
  steps.set(id, run, {}, { placement: placement ?? steps.get(id)?.meta.placement });
}

/**
 * A registered step's run (to wrap or restore it).
 * @param id the step's id
 */
export function getDamageCalculationStep<P>(id: string): DamageCalculationRun<P> | undefined {
  return steps.get(id)?.value;
}

/**
 * Turn a step off: it is skipped (a placed step leaves the order).
 * @param id the step's id
 */
export function removeDamageCalculationStep(id: string): boolean {
  return steps.delete(id);
}

/** Runs a phase's steps in order; false when one cancels. Unregistered steps are skipped. */
export function runDamageCalculation<P>(phase: DamageCalculationPhase, order: SaveDROrder, params: P): boolean {
  for (const id of damageCalculationOrder(phase, order)) {
    const run = steps.get(id)?.value;
    if (run && run(params) === false) return false;
  }
  return true;
}
