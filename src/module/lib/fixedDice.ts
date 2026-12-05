/*
 * Fixed dice for a use: every die rolled while a use with `workflowOptions.fixedDice` is executing shows the face
 * asked for. Foundry 14 maps every random draw to a face in DiceTerm#mapRandomFace (randomFace and the Mersenne
 * fulfilment method both go through it) and has no per-roll seed, so midi wraps mapRandomFace. Code that sets
 * CONFIG.Dice.randomUniform itself (tests) changes the draw only, so a fixed use still shows its faces.
 */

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

const active: FixedDice[] = [];
/** How many of each die size a script has given (a script object is one use's dice, across its runs) */
const given = new WeakMap<DiceScript, Map<number, number>>();

/** The uniform value whose face is `value` on any die */
export function uniformFor(value: DicePosition): number {
  if (value === "max") return 0;
  if (value === "average") return 0.5;
  const position = value === "min" ? 0 : Math.min(1, Math.max(0, value));
  // ceil(position * faces): the lowest face for 0
  return Math.min(1 - 1e-9, 1 - Math.max(position, 1e-9));
}

/** The scripted face for the next die of `faces` sides, if the script names one */
export function scriptedFace(script: DiceScript, faces: number): number | undefined {
  const planned = script.faces[`d${faces}`];
  if (planned === undefined) return undefined;
  const list = Array.isArray(planned) ? planned : [planned];
  let counts = given.get(script);
  if (!counts) given.set(script, counts = new Map());
  const index = counts.get(faces) ?? 0;
  if (index >= list.length) return undefined;
  counts.set(faces, index + 1);
  return list[index];
}

let installed = false;

type LibWrapperRegister = { register(packageId: string, target: string, fn: (...args: never[]) => unknown, type: string): unknown };

/** Once, at init */
export function installFixedDice(moduleId: string): void {
  const libWrapper = (globalThis as { libWrapper?: LibWrapperRegister }).libWrapper;
  if (installed || !libWrapper) return;
  installed = true;
  libWrapper.register(moduleId, "foundry.dice.terms.DiceTerm.prototype.mapRandomFace",
    function (this: foundry.dice.terms.DiceTerm, wrapped: (u: number) => number, u: number) {
      const value = active.at(-1);
      if (value === undefined) return wrapped(u);
      if (typeof value !== "object") return wrapped(uniformFor(value));
      const faces = this.faces ?? 0;
      const face = scriptedFace(value, faces);
      if (face !== undefined) return Math.min(faces, Math.max(1, Math.round(face)));
      return wrapped(value.rest === undefined ? u : uniformFor(value.rest));
    }, "MIXED");
}

/**
 * Run `fn` with every die fixed (nothing fixed when `value` is undefined)
 * @param value "min", "average", "max" or a position 0-1 for every die, or a script of faces per die size
 * @param fn what to run; dice rolled until it settles are fixed
 */
export async function withFixedDice<T>(value: FixedDice | undefined, fn: () => Promise<T>): Promise<T> {
  if (value === undefined) return fn();
  active.push(value);
  try {
    return await fn();
  } finally {
    active.pop();
  }
}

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
export async function fixedD20Roll(total: number, outcome: { dc?: number, success?: boolean } = {}): Promise<Roll> {
  // dnd5e's D20Roll takes dnd5e's options (target)
  const D20Roll = (CONFIG.Dice as unknown as { D20Roll: new (formula: string, data?: object, options?: object) => Roll }).D20Roll;
  const success = outcome.success ?? (outcome.dc !== undefined ? total >= outcome.dc : undefined);
  const face = success === undefined ? 10 : success ? 20 : 1;
  const modifier = total - face;
  const target = success === undefined ? outcome.dc : outcome.dc !== undefined && success === total >= outcome.dc ? outcome.dc : success ? total : total + 1;
  const options = { ...(target !== undefined ? { target } : {}), ...(success !== undefined ? { success } : {}) };
  return withFixedDice({ faces: { d20: face } }, () => new D20Roll(`1d20 ${modifier < 0 ? "-" : "+"} ${Math.abs(modifier)}`, {}, options).evaluate());
}
