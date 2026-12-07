import type { AdapterAnswer, AdapterSupport, RollAdapter, RollRequest, RollResult, RollTarget } from "./types.js";
/** Whether an adapter can say a request: its kind, a choice of several, a tool, a hidden DC */
export declare function supportsRequest(support: AdapterSupport, request: RollRequest): boolean;
export interface Routed {
    /** Each adapter's targets, in request order */
    batches: Map<string, RollTarget[]>;
    /** Rolled by midi itself */
    automatic: RollTarget[];
    /** Why a target the settings sent to an adapter was rolled automatically instead: the adapter, and the reason */
    fallbacks: {
        target: RollTarget;
        adapter: string;
        reason: "unavailable" | "unsupported";
    }[];
}
/**
 * @param request the request
 * @param adapters the available adapters, by id (claims are asked in this order)
 * @param claimed whether an adapter claims a target (a failing claim is the caller's to report: false here)
 */
export declare function routeRequest(request: RollRequest, adapters: ReadonlyMap<string, RollAdapter>, claimed: (id: string, adapter: RollAdapter, target: RollTarget) => boolean): Routed;
/**
 * A target's result from its answer: the first roll is the one decided, its success by `decide` when there is a DC
 * @param answered the target, how it was answered and by which adapter
 * @param answer the adapter's (or the automatic roll's) answer
 * @param dc the request's DC
 * @param decide midi's decision (saveOutcome)
 */
export declare function resultFor(answered: {
    targetId: string;
    how: RollResult["how"];
    adapter?: string;
}, answer: AdapterAnswer, dc: number | undefined, decide: (query: {
    total: number;
    dc: number;
    critical: boolean;
    fumble: boolean;
}) => boolean): RollResult;
