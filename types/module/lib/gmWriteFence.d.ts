export declare const GM_UPDATABLE: Record<string, true | readonly string[]>;
/** Embedded documents a GM deletes for a user who can't */
export declare const GM_DELETABLE: readonly string[];
/**
 * Whether a GM may make this update for another user
 * @param kind the document's documentName, or "placeable" for a scene's document with no entry of its own
 */
export declare function gmMayUpdate(kind: string, update: Record<string, unknown>): boolean;
