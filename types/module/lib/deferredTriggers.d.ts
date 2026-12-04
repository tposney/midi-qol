import { type DeferredUse } from "./deferred.js";
export type DeferredTriggerOn = "attack" | "cast" | "use" | "turnStart" | "turnEnd" | "enters" | "leaves";
export interface DeferredTrigger {
    on: DeferredTriggerOn;
    /** Default "hostile" */
    who?: "hostile" | "ally" | "any" | string;
    /** Feet from the readier (enters/leaves: required; others: else the activity's range) */
    within?: number;
}
/** What a prompt answers */
export interface DeferredAnswer {
    release: boolean;
    targets?: string[];
}
/** What a prompt is given */
export interface DeferredPromptData {
    id: string;
    readier?: string;
    subject?: string;
    reason: string;
    label: string;
    /** What happened (a module words its own reason from these) */
    on?: DeferredTriggerOn;
    within?: number;
    item?: string;
}
export declare const DEFAULT_PROMPT = "midi-qol.deferredPrompt";
export declare const triggerOf: (use: DeferredUse) => DeferredTrigger | undefined;
/**
 * The readier's token: its card's speaker, else the actor's
 * @param use the readied use
 */
export declare function readierOf(use: DeferredUse): TokenDocument.Implementation | undefined;
export declare function whoMatches(trigger: DeferredTrigger, readier: TokenDocument.Implementation, subject: TokenDocument.Implementation): boolean;
/**
 * Ask the readier's owner whether to release now; released at the creature (or the prompt's targets)
 * @param use the readied use
 * @param subject the triggering creature's token: the target when released, unless the prompt chose others
 * @param reason what happened, given to the prompt
 * @param options `awaitUse`: wait for the released use to finish (up to a minute); `on`, `item`: the trigger and item name given to the prompt
 */
export declare function offerRelease(use: DeferredUse, subject: TokenDocument.Implementation | undefined, reason: string, { awaitUse, on, item }?: {
    awaitUse?: boolean;
    on?: DeferredTriggerOn;
    item?: string;
}): Promise<boolean>;
/** The readied uses a creature's action sets off, asked about one after another */
export declare function raiseTrigger(on: DeferredTriggerOn, subject: TokenDocument.Implementation | undefined, reason: string, item?: string): Promise<void>;
/** A distance around a readier a mover's path is checked against */
export interface MovementWatch {
    use: DeferredUse;
    readier: TokenDocument.Implementation;
    within: number;
    enters: boolean;
    leaves: boolean;
}
/** What the deferredTriggers service's provider answers */
export interface DeferredTriggerProvider {
    /** A creature started or ended its turn, or made a use (attack, cast, any use): what it sets off */
    event?(event: {
        on: Exclude<DeferredTriggerOn, "enters" | "leaves">;
        subject: TokenDocument.Implementation;
        reason: string;
        item?: string;
    }): Promise<void> | void;
    /** The distances around readiers a mover's path is checked against (midi stops it where one is crossed) */
    movementWatches?(mover: TokenDocument.Implementation): MovementWatch[];
    /** A watched distance was crossed; the mover waits until this resolves */
    crossed?(crossing: {
        watch: MovementWatch;
        mover: TokenDocument.Implementation;
        kind: "enters" | "leaves";
        reason: string;
    }): Promise<void> | void;
}
declare module "../api/services.js" {
    interface MidiServices {
        deferredTriggers: DeferredTriggerProvider;
    }
}
/** midi's watchers for this mover, from the active provider (none when it has none) */
export declare function movementWatches(mover: TokenDocument.Implementation): MovementWatch[];
/** A watched distance crossed (opportunity.ts, the mover stopped): the active provider decides */
export declare function watchCrossed(watch: MovementWatch, mover: TokenDocument.Implementation, kind: "enters" | "leaves", reason: string): Promise<void>;
/** Before `midi-qol.registerServices` */
export declare function defineDeferredTriggersService(): void;
/** Whether a provider watches triggers now */
export declare const watchesTriggers: () => boolean;
export declare function registerDeferredTriggers(): void;
