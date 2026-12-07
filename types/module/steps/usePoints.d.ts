import type { Workflow } from "../Workflow.js";
import { type UseInPlainTerms, type UseQuiet } from "../lib/useCause.js";
import { type About, type Interceptor } from "../api/contracts.js";
export interface UsePoint {
    readonly workflow: Workflow;
    /** The step's id (`midi-qol.AttackRollComplete`) */
    readonly step: string;
    readonly phase: "pre" | "post";
    /** `pre<name>` / `post<name>`: what the onUse pass and the hook are called */
    readonly pass: string;
    /** A step inserted where something happens inside another step (a reaction trigger): no rule events or cues */
    readonly inline: boolean;
    /** A quiet use (workflowOptions.quiet): "" | "others" | "all". A handler that reacts to uses in general should leave a quiet one alone */
    readonly quiet: UseQuiet;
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
/** A point before or after one of a use's steps (not one of its passes) */
export declare const isUseStepPoint: (id: string) => boolean;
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
    /** A quiet use (workflowOptions.quiet): "" | "others" | "all" */
    readonly quiet: UseQuiet;
    readonly cancelled: boolean;
    /** What the point's description says cancelling does; where it says nothing, nothing. The handlers after this one don't run */
    cancel(): void;
}
/** The passes and what each is about; "Cancel:" says what cancel() does there */
export declare const USE_PASSES: Readonly<Record<string, string>>;
type Own = (context: UsePassPoint) => unknown;
/** The id of midi's handler that calls the hook beside a pass */
export declare const PASS_HOOK_HANDLER = "midi-qol.hooks";
/** Where the hook beside a pass sits: before the pass's macros, as it always was */
export declare const PASS_HOOKS: number;
/** midi's own work at a pass, waited for, before the pass's hook and macros; what it returns stops it */
export declare function atUsePass(pass: keyof typeof USE_PASSES, id: string, handler: (workflow: Workflow) => unknown): () => void;
/** midi waiting, once, for a pass of one use, item or activity (`about`); dropped if what it is about goes first. What it returns stops waiting */
export declare function onceAtUsePass(pass: keyof typeof USE_PASSES, about: About, handler: (workflow: Workflow) => unknown): () => void;
/**
 * Run a pass's point: `own` is the pass as midi runs it (its macros), `hooks` the hook called just before them, each a
 * handler like the others; false when cancelled
 */
export declare function runUsePass(workflow: Workflow, pass: keyof typeof USE_PASSES, own: Own, data?: Record<string, unknown>, hooks?: Own): Promise<boolean>;
/** As runUsePass, also saying which handler cancelled (PASS_HOOK_HANDLER: the hook did) */
export declare function runUsePassBy(workflow: Workflow, pass: keyof typeof USE_PASSES, own: Own, data?: Record<string, unknown>, hooks?: Own): Promise<{
    proceed: boolean;
    cancelledBy?: string;
}>;
export interface TargetPoint {
    /** The live use: on the client running it. On the target's client (a handler placed `on: "owner"` there) a read-only copy if it has one, else undefined */
    readonly workflow: Workflow | undefined;
    /** The use in plain terms, the same on either client */
    readonly use: TargetUse;
    /** The target pass name (`isHit`) */
    readonly pass: string;
    /** The target's token and creature */
    readonly target: TokenDocument.Implementation;
    readonly actor: Actor.Implementation | null;
    /** What the point is about (see its description); on the target's client only what could be sent */
    readonly data: Readonly<Record<string, unknown>>;
    /** True on the target's client when the use runs on another */
    readonly remote: boolean;
    readonly cancelled: boolean;
    /**
     * The handlers after this one don't run, and the use drops the target: no further effect on it (every target cancelled
     * at isTargeted aborts the use). At postTargetEffectApplication only the later handlers are skipped; to keep a use's
     * effects off one target, drop it at use.preActiveEffects (workflow.dropTargets)
     */
    cancel(): void;
}
/** A use as a target's handler sees it on any client */
export interface TargetUse extends UseInPlainTerms {
    attackTotal?: number;
    critical?: boolean;
    fumble?: boolean;
    hit?: boolean;
    saved?: boolean;
}
/** How target points reach the target's client (lib/targetPlaces.ts supplies them; none: every handler runs here) */
export interface TargetPlaces {
    here(place: string, context: TargetPoint): boolean;
    describe(workflow: Workflow, target: TokenDocument.Implementation): TargetUse;
}
export declare function setTargetPlaces(places: TargetPlaces): void;
export declare const targetPointId: (pass: string) => string;
export declare const targetStopped: (context: import("../api/contracts.js").Cancellable) => boolean;
export declare const TARGET_PASSES: Readonly<Record<string, string>>;
type TargetOwn = (context: TargetPoint) => unknown;
/** Run a target pass's point for one target: `own` is the pass as midi runs it (the target's macros); false when cancelled */
export declare function runTargetPass(workflow: Workflow, pass: keyof typeof TARGET_PASSES, target: TokenDocument.Implementation, own: TargetOwn, data?: Record<string, unknown>): Promise<boolean>;
export {};
