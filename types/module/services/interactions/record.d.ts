export declare const RECORD = "flags.midi-qol.interactable";
export type RecordPart = "search" | "lock" | "trap" | "object" | "access";
/** A part's path, or a field's in it */
export declare const partPath: (part: RecordPart, field?: string) => string;
/** A document's part, as stored */
export declare const partOf: <T>(doc: unknown, part: RecordPart) => T | undefined;
/** Whether a change key is in one of the parts */
export declare const inParts: (key: string, parts: readonly RecordPart[]) => boolean;
/** Who may use an object and from how far, over each interaction's own rule */
export interface Access {
    /** Only the GM is offered its interactions */
    gmOnly?: boolean;
    /** Feet a creature must be within to use it, for every interaction on it */
    range?: number;
}
export declare const accessOf: (doc: unknown) => Access | undefined;
