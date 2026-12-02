import type { Workflow } from "../Workflow.js";
import { type Interceptor } from "../api/contracts.js";
export interface UsePoint {
    readonly workflow: Workflow;
    /** The step's id (`midi-qol.AttackRollComplete`) */
    readonly step: string;
    readonly phase: "pre" | "post";
    /** `pre<name>` / `post<name>`: what the onUse pass and the hook are called */
    readonly pass: string;
    /** A step inserted where something happens inside another step (a reaction trigger): no rule events or cues */
    readonly inline: boolean;
    readonly cancelled: boolean;
    /** Cancel the use, as a hook returning false does; the handlers after this one don't run */
    cancel(): void;
}
/** Where midi's own handlers sit on every point of a use (higher first) */
export declare const USE_ORDER: Readonly<{
    readonly onUse: 400;
    readonly rules: 300;
    readonly cues: 200;
    readonly hooks: 100;
}>;
export declare const usePointId: (phase: "pre" | "post", name: string) => string;
/** One of midi's own handlers, on every point of a use */
export declare function addUseAdapter(id: string, priority: number, handler: Interceptor<UsePoint>): void;
/** Declare the point before or after the step called `name` */
export declare function declareUsePoint(phase: "pre" | "post", name: string): {
    run(context: UsePoint): Promise<UsePoint>;
    readonly intercepted: boolean;
};
/** Run the point; false when a handler cancelled the use */
export declare function runUsePoint(workflow: Workflow, phase: "pre" | "post", step: string, name: string, inline?: boolean): Promise<boolean>;
export interface UsePassPoint {
    readonly workflow: Workflow;
    /** The onUse pass name (`preAttackRoll`) */
    readonly pass: string;
    /** What the point is about (what the pass's macros are given as options): see the point's description */
    readonly data: Readonly<Record<string, unknown>>;
    readonly cancelled: boolean;
    /** What the point's description says cancelling does; where it says nothing, nothing. The handlers after this one don't run */
    cancel(): void;
}
/** The passes and what each is about; "Cancel:" says what cancel() does there */
export declare const USE_PASSES: Readonly<Record<string, string>>;
type Own = (context: UsePassPoint) => unknown;
/** Run a pass's point: `own` is the pass as midi runs it (its macros), a handler like the others; false when cancelled */
export declare function runUsePass(workflow: Workflow, pass: keyof typeof USE_PASSES, own: Own, data?: Record<string, unknown>): Promise<boolean>;
export {};
