/** For sending: each Roll as `{ midiRoll: data }` */
export declare function encodeRolls(value: unknown, depth?: number): unknown;
/** For receiving: each `{ midiRoll: data }` a Roll again */
export declare function decodeRolls(value: unknown, depth?: number): unknown;
