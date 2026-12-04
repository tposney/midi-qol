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
