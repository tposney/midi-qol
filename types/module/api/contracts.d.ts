export interface Declared {
    id: string;
    description: string; /** Raised on every client; a handler picks where it runs (`on`) */
    placed?: boolean;
}
export interface FactOptions {
    priority?: number; /** A placed fact: the client that runs the handler (the fact's places; default "gm") */
    on?: string;
}
export type FactHandler<P = unknown> = (payload: Readonly<P>) => unknown;
export type Interceptor<C = unknown> = (context: C) => unknown;
/** Declare a fact; what it returns raises it */
export declare function defineFact<P extends object>(id: string, description: string, options?: {
    here?: (place: string, payload: Readonly<P>) => boolean;
}): {
    raise(payload: P): void;
    readonly heard: boolean;
};
/** Hear a fact (MidiQOL.facts.register); what it returns stops hearing it */
export declare function onFact<P = unknown>(fact: string, id: string, handler: FactHandler<P>, options?: FactOptions): () => void;
/** Every fact raised so far has been delivered (tests) */
export declare function factsDelivered(): Promise<void>;
/** Declare an interception point; what it returns runs it */
export declare function definePoint<C extends object>(id: string, description: string, options?: {
    stopped?: (context: C) => boolean;
}): {
    run(context: C): Promise<C>;
    readonly intercepted: boolean;
};
/** Step in at a point (MidiQOL.interception.register); what it returns steps out */
export declare function intercept<C = unknown>(point: string, id: string, handler: Interceptor<C>, options?: {
    priority?: number;
}): () => void;
export declare const factsApi: {
    register: typeof onFact;
    list: () => Declared[];
};
export declare const interceptionApi: {
    register: typeof intercept;
    list: () => Declared[];
};
