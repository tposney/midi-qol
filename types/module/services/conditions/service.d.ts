import { defineService } from "../../api/services.js";
export interface ConditionQuery {
    expression: string;
    /** Names the expression may use: the condition's data and midi's helpers */
    sandbox: object;
    /** The expression may `await`: the result is a promise */
    isAsync: boolean;
    /** Returned when it throws or is refused */
    onErrorReturn: unknown;
    /** Told of an error, or of a refusal (`refused` true) */
    onError: (err: unknown, refused: boolean) => void;
    /** Sandbox names whose functions are all midi's helpers (`dice.duplicates(...)`) */
    namespaces: readonly string[];
    /** Read-only methods of midi's values beside the provider's own list (`w.triggerFacts()`) */
    methods: readonly string[];
}
export interface ConditionsProvider {
    evaluate(query: ConditionQuery): unknown;
}
declare module "../../api/services.js" {
    interface MidiServices {
        conditions: ConditionsProvider;
    }
}
export declare let conditionsService: ReturnType<typeof defineService<ConditionsProvider>> | undefined;
export declare function defineConditionsService(): void;
/** Evaluate a condition through the provider in use; none available: not run, `onErrorReturn` */
export declare function evaluateCondition(query: ConditionQuery): unknown;
