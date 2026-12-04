import type { Activity } from "../../globals.js";
export interface DeferredOptions {
    /**
     * What releases it: a description (shown, the module watches for it), or a trigger midi watches for
     * (lib/deferredTriggers.ts: `{ on, who?, within? }`)
     */
    trigger?: string | import("./deferredTriggers.js").DeferredTrigger;
    /** The request handler type that asks the owner when the trigger happens (a module's own prompt); midi's Release / Hold otherwise */
    prompt?: string;
    /** How long the owner has to decide (ms); then it holds */
    timeoutMs?: number;
    /** "turnStart": dropped at the readier's next turn start (in combat); "never": until released or dropped */
    lapse?: "turnStart" | "never";
    /** Hold concentration while readied (a readied spell); `name`: the held effect's name */
    concentration?: boolean | {
        name?: string;
    };
    /** The module's own data, kept with it */
    data?: Record<string, unknown>;
}
export interface DeferredUse {
    /** Its card's uuid: the id the service takes */
    id: string;
    card: ChatMessage.Implementation;
    actor?: Actor.Implementation | null;
    activity?: Activity | null;
    options: DeferredOptions;
    since: number;
    /** The concentration it holds (an effect uuid) */
    concentration?: string;
}
/**
 * The uses readied now.
 * @param filter `actor`: only that actor's readied uses
 */
export declare function deferredUses(filter?: {
    actor?: Actor.Implementation;
}): DeferredUse[];
/**
 * Ready an activity: its use pays its cost and waits. Resolves to its id (card uuid) once readied, undefined if it never was
 * @param activity the activity to ready
 * @param options the DeferredOptions kept with the use (`lapse` defaults to turnStart); `midiOptions`, `usage`, `dialog`, `message`: passed to completeActivityUse
 */
export declare function readyActivity(activity: Activity, options?: DeferredOptions & {
    midiOptions?: Record<string, unknown>;
    usage?: Record<string, unknown>;
    dialog?: Record<string, unknown>;
    message?: Record<string, unknown>;
}): Promise<string | undefined>;
/**
 * Release a readied use with its targets (token document uuids): run where the use runs
 * @param id the readied use's id (its card's uuid)
 * @param options `targets`: token document uuids replacing the use's targets; `reaction`: false releases without needing or spending the reaction
 */
export declare function releaseDeferred(id: string, options?: {
    targets?: string[];
    reaction?: boolean;
}): Promise<string | undefined>;
export declare function dropDeferred(id: string, options?: {
    refund?: boolean;
}): Promise<string | undefined>;
export declare function registerDeferredUses(): void;
export declare const deferredApi: {
    ready: typeof readyActivity;
    list: typeof deferredUses;
    release: typeof releaseDeferred;
    drop: typeof dropDeferred;
};
