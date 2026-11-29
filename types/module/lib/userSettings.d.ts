/** A user setting's value for a user (the current user's through core) */
export declare function userSettingValue(id: string, userId: string): unknown;
/** Sets a user setting for a user (the current user's through core); a GM may set another user's */
export declare function setUserSetting(id: string, value: unknown, userId: string): Promise<void>;
/** onChange only for the user a user setting belongs to: another user's change runs only the document's own handling */
export declare function setupUserSettings(): void;
