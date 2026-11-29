/*
 * One record per object: everything midi keeps about a placeable's interactions is at the same path on every kind of
 * document (a wall, tile, region, token, light...; a container item that brings its lock with it), a part each:
 *   flags.midi-qol.interactable: { search, lock, trap, object, access }
 * search: found by searching (search.ts); lock and trap: locks.ts; object: attackable (objects.ts); access: who may
 * use it and from how far (registry.ts). A module's holders use the same record.
 */
// The id spelled out: this is evaluated as the module loads, before midi-qol.ts has set MODULE_ID
export const RECORD = "flags.midi-qol.interactable";
export type RecordPart = "search" | "lock" | "trap" | "object" | "access";

/** A part's path, or a field's in it */
export const partPath = (part: RecordPart, field?: string) => field ? `${RECORD}.${part}.${field}` : `${RECORD}.${part}`;
/** A document's part, as stored */
export const partOf = <T>(doc: unknown, part: RecordPart): T | undefined =>
  doc && typeof doc === "object" ? foundry.utils.getProperty(doc, partPath(part)) as T | undefined : undefined;
/** Whether a change key is in one of the parts */
export const inParts = (key: string, parts: readonly RecordPart[]) =>
  parts.some(part => key === partPath(part) || key.startsWith(`${partPath(part)}.`));

/** Who may use an object and from how far, over each interaction's own rule */
export interface Access {
  /** Only the GM is offered its interactions */
  gmOnly?: boolean;
  /** Feet a creature must be within to use it, for every interaction on it */
  range?: number;
}
export const accessOf = (doc: unknown) => partOf<Access>(doc, "access");
