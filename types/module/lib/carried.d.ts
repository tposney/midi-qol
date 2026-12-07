/** midi's namespace on an operation's options (MODULE_ID, written out: this file loads before it is set) */
export declare const CARRIED = "midi-qol";
export type NotCarried = "timeout" | "unsent" | "gone" | "dropped";
export interface CarriedKind<T> {
    /** The value for a write's options; undefined: nothing to carry */
    carry(items: T[]): unknown;
    /** Nothing carried them: no write within their wait, the write wasn't made, the document was deleted, or dropped */
    notCarried(documentUuid: string, items: T[], why: NotCarried): void;
    /** Another user's operation carried this kind's value */
    receive(value: unknown): void;
    /** This client's own operation carried it (it is on its way to the others) */
    sent?(value: unknown): void;
}
export declare function registerCarriedKind<T>(key: string, kind: CarriedKind<T>): void;
/**
 * Wait for the document's next write
 * @param documentUuid the document whose write carries it
 * @param key the kind
 * @param item what is carried
 * @param waitMs at most this long; then the kind's notCarried ("timeout"). None: until a write, or dropped after a minute
 */
export declare function hold<T>(documentUuid: string, key: string, item: T, waitMs?: number): void;
/** Stop waiting: what the kind had waiting for the document's write, in order */
export declare function release<T>(documentUuid: string, key: string): T[];
/**
 * A write of the document about to be made (utils _updateAction): the options that carry what waits for it, and what
 * was taken (for carriedNotMade). Undefined when nothing waits.
 */
export declare function takeCarried(documentUuid: string): {
    options: Record<string, unknown>;
    taken: Map<string, unknown[]>;
} | undefined;
/** The write that was to carry them wasn't made (nothing to change, rejected) */
export declare function carriedNotMade(documentUuid: string, taken: Map<string, unknown[]>): void;
/** Put a kind's value on an operation being made now: into its options */
export declare function carryOn(options: Record<string, unknown>, key: string, value: unknown): void;
export declare function registerCarried(): void;
