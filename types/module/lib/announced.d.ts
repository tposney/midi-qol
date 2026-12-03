export interface Announcer {
    /** Tell the others this client's list if it has changed (`again`: whatever it is) */
    announce(again?: boolean): void;
    /** Whether that user's client has announced the id */
    has(userId: string, id: string): boolean;
    /** The active users, other than this one, whose client has announced the id */
    hearing(id: string): User.Implementation[];
    /** Whether no other client has announced anything */
    readonly empty: boolean;
    /** By user: what their client announced */
    known(): Record<string, string[]>;
}
/** An announcer for `channel`; `mine` is this client's list. Call at init: it registers its query and its hooks */
export declare function announcer(channel: string, mine: () => string[]): Announcer;
