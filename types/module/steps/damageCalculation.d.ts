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
/**
 * The steps of each phase, in order, for a save / DR order: midi's, with placed steps put in, in registration order.
 * @param phase the phase whose steps are wanted: "pre" or "calculate"
 * @param order the "save / DR order" setting's value
 */
export declare function damageCalculationOrder(phase: DamageCalculationPhase, order: SaveDROrder): string[];
/**
 * Register (or replace, by id) a damage calculation step. midi's ids are already in the order; another id runs only
 * with a placement. Replacing a step keeps its place unless a new placement is given.
 * @param id the step's id
 * @param run the step; returning false cancels the damage application
 * @param placement the step it runs before or after, else the phase it is put at the end of
 */
export declare function registerDamageCalculationStep<P>(id: string, run: DamageCalculationRun<P>, placement?: DamageCalculationPlacement): void;
/**
 * A registered step's run (to wrap or restore it).
 * @param id the step's id
 */
export declare function getDamageCalculationStep<P>(id: string): DamageCalculationRun<P> | undefined;
/**
 * Turn a step off: it is skipped (a placed step leaves the order).
 * @param id the step's id
 */
export declare function removeDamageCalculationStep(id: string): boolean;
/** Runs a phase's steps in order; false when one cancels. Unregistered steps are skipped. */
export declare function runDamageCalculation<P>(phase: DamageCalculationPhase, order: SaveDROrder, params: P): boolean;
