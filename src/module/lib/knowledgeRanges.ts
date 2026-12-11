// What attacks and kills tell of a creature's AC and HP: pure, so the unit tests load it without Foundry

export interface HPRange { atLeast: number, atMost: number, kills: number, varies?: boolean }

/**
 * What an attack's total tells of AC: a hit, at most the total; a miss, more than it. One that contradicts the range
 * means the AC changed (a spell, an effect): the range starts again from it.
 */
export function narrowAC(range: { atLeast?: number, atMost?: number }, hit: boolean, total: number) {
  if (hit) {
    if (range.atLeast !== undefined && total < range.atLeast) delete range.atLeast;
    range.atMost = Math.min(range.atMost ?? Infinity, total);
  } else {
    if (range.atMost !== undefined && total + 1 > range.atMost) delete range.atMost;
    range.atLeast = Math.max(range.atLeast ?? -Infinity, total + 1);
  }
}

/** A kill's HP range (low to high) added to a kind's: narrowed while kills agree, spanning all once one contradicts */
export function narrowHP(range: HPRange | undefined, low: number, high: number): HPRange {
  if (!range) return { atLeast: low, atMost: high, kills: 1 };
  const overlaps = low <= range.atMost && high >= range.atLeast;
  if (overlaps && !range.varies) return { atLeast: Math.max(range.atLeast, low), atMost: Math.min(range.atMost, high), kills: range.kills + 1 };
  return { atLeast: Math.min(range.atLeast, low), atMost: Math.max(range.atMost, high), kills: range.kills + 1, varies: true };
}
