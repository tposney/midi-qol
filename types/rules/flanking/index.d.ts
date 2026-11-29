import type { Workflow } from "../../module/Workflow.js";
export declare const FLANKED_MODES: readonly string[];
export declare const FLANKING_MODES: readonly string[];
/** The rule's mode ("off": the rule is off) */
export declare function currentFlankingMode(): string;
export declare const isFlankedMode: () => boolean;
export declare const isFlankingMode: () => boolean;
type Verdict = {
    kind: "flanking" | "flanked";
} | undefined;
/** Whether this attack flanks (one melee attack on one target): its statuses marked as it is worked out */
export declare function flankingVerdict(workflow: Workflow): Promise<Verdict>;
/** The attack was flanking (as decided when its roll was made) */
export declare function attackFlanked(workflow: Workflow): boolean;
export declare const FLANKING_RULE: string;
export declare function registerCheckFlankingRule(): void;
export {};
