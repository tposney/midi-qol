/** "min" / "average" / "max", or a position in the die's range: 0 the lowest face, 1 the highest */
export type DicePosition = "min" | "average" | "max" | number;
/** Faces per die size, in the order rolled:`{ faces: { d20: [17, 4] }, rest: "average" }` */
export interface DiceScript {
    /** A face, or faces in the order rolled; past the last face the die follows `rest` */
    faces: Partial<Record<`d${number}`, number | number[]>>;
    /** Every other die (random when absent) */
    rest?: DicePosition;
}
export type FixedDice = DicePosition | DiceScript;
/** The uniform value whose face is `value` on any die */
export declare function uniformFor(value: DicePosition): number;
/** The scripted face for the next die of `faces` sides, if the script names one */
export declare function scriptedFace(script: DiceScript, faces: number): number | undefined;
/** Once, at init */
export declare function installFixedDice(moduleId: string): void;
/**
 * Run `fn` with every die fixed (nothing fixed when `value` is undefined)
 * @param value "min", "average", "max" or a position 0-1 for every die, or a script of faces per die size
 * @param fn what to run; dice rolled until it settles are fixed
 */
export declare function withFixedDice<T>(value: FixedDice | undefined, fn: () => Promise<T>): Promise<T>;
/**
 * A save or check answered without being rolled (a friendly target's fixed result, a missing tool, nobody able to roll)
 * as a proper dnd5e D20Roll totalling `total`: its die fixed on 20 for a success, 1 for a failure (10 when the outcome
 * isn't known), the rest a modifier (`1d20 + 79`, `1d20 - 2`), so the die reads as the outcome does; dnd5e reads a
 * natural 20 or 1 as it does any roll's. Its outcome is set as a rolled one's is: `options.target` (dnd5e's isSuccess /
 * isFailure) and `options.success` (midi's).
 * @param total the total it stands for
 * @param outcome the DC when known (its target); `success` when the outcome is fixed whatever the DC (else the total
 * against the DC decides)
 */
export declare function fixedD20Roll(total: number, outcome?: {
    dc?: number;
    success?: boolean;
}): Promise<Roll>;
