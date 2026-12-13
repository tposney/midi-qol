export interface HPRange {
    atLeast: number;
    atMost: number;
    kills: number;
    varies?: boolean;
}
/**
 * What an attack's total tells of AC: a hit, at most the total; a miss, more than it. One that contradicts the range
 * means the AC changed (a spell, an effect): the range starts again from it.
 */
export declare function narrowAC(range: {
    atLeast?: number;
    atMost?: number;
}, hit: boolean, total: number): void;
/** A kill's HP range (low to high) added to a kind's: narrowed while kills agree, spanning all once one contradicts */
export declare function narrowHP(range: HPRange | undefined, low: number, high: number): HPRange;
