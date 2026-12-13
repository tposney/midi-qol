export interface Declared {
    id: string;
    description: string; /** Raised on every client; a handler picks where it runs (`on`) */
    placed?: boolean; /** What a handler may be narrowed to (`about`) */
    roles?: string[];
}
/** Role → the uuid (a use: its id) a handler is narrowed to; every role given must match */
export type About = Readonly<Record<string, string>>;
/** What a fact or point is about: role → how its uuid, or uuids, are read from the payload or context */
export type Roles<S> = Readonly<Record<string, (subject: S) => string | readonly string[] | null | undefined>>;
export interface Narrowing {
    about?: About;
}
export interface OnceOptions {
    timeout?: number;
}
export interface FactOptions extends Narrowing {
    priority?: number; /** A placed fact: the client that runs the handler (the fact's places; default "gm") */
    on?: string;
}
export interface PointOptions extends Narrowing {
    priority?: number; /** A placed point: the client that runs the handler (default: the one running the point) */
    on?: string;
}
export type FactHandler<P = unknown> = (payload: Readonly<P>) => unknown;
export type Interceptor<C = unknown> = (context: C) => unknown;
/** A context a handler may cancel: the handlers after the one that does don't run */
export interface Cancellable {
    readonly cancelled: boolean;
    cancel(): void;
}
/** The `stopped` of a point whose context is cancellable */
export declare const stopped: (context: Cancellable) => boolean;
/** A point's context from what it is about, with `cancelled` and `cancel()` */
export declare function cancellable<T extends object>(about: T): T & Cancellable;
export declare function onHandlersChanged(listener: (kind: "fact" | "placed") => void): () => void;
/** Told each fact as it is declared (the rules bridge: a fact declared after the rules that name it) */
export declare function onFactDeclared(listener: (id: string) => void): () => void;
/** Declare a fact; what it returns raises it */
export declare function defineFact<P extends object>(id: string, description: string, options?: {
    here?: (place: string, payload: Readonly<P>) => boolean;
    roles?: Roles<Readonly<P>>;
    /** The fact is the last about these (a use that is over: its ids): once handlers narrowed to them that haven't run are dropped after it */
    ends?: (payload: Readonly<P>) => readonly string[];
}): {
    raise(payload: P): void;
    readonly heard: boolean;
};
/**
 * Hear a fact (MidiQOL.facts.register); what it returns stops hearing it
 * @param fact the fact's id
 * @param id the handler's id; registering it again replaces the handler
 * @param handler called with the fact's frozen payload
 * @param options `priority`: higher is called first; `on`: the client that runs it for a placed fact (default "gm"); `about`: the roles it is narrowed to
 */
export declare function onFact<P = unknown>(fact: string, id: string, handler: FactHandler<P>, options?: FactOptions): () => void;
/**
 * Hear a fact once (MidiQOL.facts.once), as Hooks.once: removed as it runs; what it returns removes it before then
 * @param fact the fact's id
 * @param handler called with the fact's frozen payload
 * @param options as register's, and `timeout`: milliseconds after which a handler that hasn't run is dropped
 */
export declare function onceFact<P = unknown>(fact: string, handler: FactHandler<P>, options?: FactOptions & OnceOptions): () => void;
/**
 * The next time a fact is raised (MidiQOL.facts.next): its payload, or undefined when the wait is dropped (dropAbout, `timeout`)
 * @param fact the fact's id
 * @param options as register's, and `timeout`: milliseconds after which the wait is dropped
 */
export declare function nextFact<P = unknown>(fact: string, options?: FactOptions & OnceOptions): Promise<Readonly<P> | undefined>;
/**
 * What a handler was narrowed to is gone (a use ended: its id; a document deleted: its uuid, which also covers what it
 * holds): the once handlers narrowed to it are dropped, after the facts already raised have been delivered.
 */
export declare function dropAbout(uuid: string): void;
/** Every fact raised so far has been delivered (tests) */
export declare function factsDelivered(): Promise<void>;
/** Declare an interception point; what it returns runs it */
export declare function definePoint<C extends object>(id: string, description: string, options?: {
    stopped?: (context: C) => boolean;
    here?: (place: string, context: C) => boolean;
    roles?: Roles<C>;
}): {
    run(context: C): Promise<C>;
    readonly intercepted: boolean;
};
/**
 * Step in at a point (MidiQOL.interception.register); what it returns steps out
 * @param point the point's id
 * @param id the handler's id; registering it again replaces the handler
 * @param handler called with the point's context, and waited for
 * @param options `priority`: higher runs first; `on`: the client that runs it for a placed point (default: the one running the point); `about`: the roles it is narrowed to
 */
export declare function intercept<C = unknown>(point: string, id: string, handler: Interceptor<C>, options?: PointOptions): () => void;
/**
 * Step in at a point once (MidiQOL.interception.once): removed as it runs; what it returns removes it before then
 * @param point the point's id
 * @param handler called with the point's context, and waited for
 * @param options as register's, and `timeout`: milliseconds after which a handler that hasn't run is dropped
 */
export declare function interceptOnce<C = unknown>(point: string, handler: Interceptor<C>, options?: PointOptions & OnceOptions): () => void;
/** The points with a handler placed at `place` (what a client tells the others it can run) */
export declare function pointsPlaced(place: string): string[];
/** Run only a point's handlers placed at `place`, in order (the client asked to run them for another's point); stops when `stopped` says */
export declare function runPlaced<C extends object>(pointId: string, place: string, context: C, stopped?: (context: C) => boolean): Promise<void>;
export declare function stoppedBy(context: object): string | undefined;
/** The facts something hears on this client */
/**
 * Declare a fact (MidiQOL.facts.define): the call midi declares its own with. A fact already declared is refused (a
 * module can't redefine another's or midi's). Every declared fact is also a rule event, `fact:<id>`, run for the
 * creature its payload's `actorUuid` names (lib/entries/contractEvents.ts).
 */
export declare function defineOwnFact<P extends object>(id: string, description: string, options?: Parameters<typeof defineFact<P>>[2]): ReturnType<typeof defineFact<P>>;
export declare const factsApi: {
    register: typeof onFact;
    once: typeof onceFact;
    next: typeof nextFact;
    define: typeof defineOwnFact;
    list: () => Declared[];
};
export declare const interceptionApi: {
    register: typeof intercept;
    once: typeof interceptOnce;
    list: () => Declared[];
};
