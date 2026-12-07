import { defineService } from "../../api/services.js";
import type { AdapterAnswer, AdapterEntry, RollAdapter, RollRequest, RollRequestContext, RollResult, RollTarget } from "./types.js";
declare module "../../api/services.js" {
    interface MidiServices {
        rollRequests: RollAdapter;
    }
}
export declare let rollRequestsService: ReturnType<typeof defineService<RollAdapter>>;
export declare function defineRollRequestsService(): void;
/** What a target of a request was given: its adapter's entry, or the automatic roll */
export interface RollAnswer extends AdapterEntry {
    targetId: string;
    how: RollResult["how"];
    /** The adapter asked (none: the automatic roll) */
    adapter?: string;
}
/** The kind's own roll for a target, with no dialog: midi's automatic roll when the caller gives none */
export declare function kindRoll(request: RollRequest, target: RollTarget): Promise<AdapterAnswer>;
/**
 * Ask for every target's roll: each adapter once with its targets, the rest rolled automatically. Answers come back in
 * the request's target order.
 * @param request the request, one per use
 * @param context `listen` for hooks heard until every answer is in; `autoRoll` the caller's own automatic roll
 */
export declare function requestRolls(request: RollRequest, context: RollRequestContext): RollAnswer[];
/**
 * Every target's result once its answer is in, its success decided by midi (saveOutcome) when the request has a DC.
 * A target's request card goes as soon as its own answer is in.
 */
export declare function settleRolls(request: RollRequest, answers: RollAnswer[]): Promise<RollResult[]>;
/**
 * A whole request: asked, waited for, decided. For callers with no workflow (a rule's save, an action save).
 * @param request the request
 * @param context as requestRolls'; `listen` defaults to hooks removed when every answer is in
 */
export declare function rollRequest(request: RollRequest, context?: Partial<RollRequestContext>): Promise<RollResult[]>;
