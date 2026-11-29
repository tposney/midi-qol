/**
 * Socket events on midi's module channel. `register(name, callback, { response, timeout })` adds `Socket[name](data,
 * users)`, which resolves with each user's `{ user, response }` (with `response: true`; timeout in ms, default 30 s).
 * `users`: user ids or a `Socket.USERS` value (gms, players, all, others, firstGM, self).
 * @example
 * Socket.register("rollSkill", async ({ skill, actorId }) => game.actors.get(actorId)?.rollSkill(skill), { response: true });
 * const results = await Socket.rollSkill({ skill: "acr", actorId }, "others");
 */
export declare class Socket {
    static __$callbacks: {};
    static __$stores: {};
    static __$promises: {};
    static __$socket: any;
    static USERS: {
        GMS: string;
        PLAYERS: string;
        ALL: string;
        OTHERS: string;
        FIRSTGM: string;
        SELF: string;
    };
    static __$reserved: string[];
    static __$onMessage(data: any): Promise<void>;
    static __$parseUsers(options: any): any;
    static register(eventName: any, callback: any, defaultOptions?: {}): void;
    static registerStore(storeName: any, initialValue?: {}, callback?: null): any;
}
