type Obj = Record<string, unknown>;
/** The old action's own key (the first known one it carries) */
export declare function legacyActionKey(action: Obj, known?: readonly string[]): string | undefined;
/** An action in the flat format; `extraKeys` are registered action keys midi doesn't know (another module's), moved as `{type, value}` */
export declare function migrateAction(action: unknown, extraKeys?: readonly string[]): unknown;
/** A who in the object format */
export declare function migrateWho(who: unknown): unknown;
/** An entry with flat actions and an object who */
export declare function migrateEntry(entry: unknown, extraKeys?: readonly string[]): unknown;
/** True when anything in the entries is still in the old format */
export declare function isLegacyEntries(entries: unknown): boolean;
export {};
