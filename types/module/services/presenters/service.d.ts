import { defineService } from "../../api/services.js";
import type { Cue, ViewerPreferences } from "../../lib/cues.js";
export type PresenterChannel = "visual" | "sound" | "text";
export declare const PRESENTER_CHANNELS: readonly PresenterChannel[];
/** What a visual presenter's play may return besides a promise (stage 2) */
export interface PresentationPlay {
    /** Resolves when the impact has landed: a use waiting for animations waits for it (capped) */
    landed?: Promise<unknown>;
    /** Keep the use's instantaneous template until landed (capped) */
    holdTemplate?: boolean;
}
export interface Presenter {
    channel: PresenterChannel;
    /** Whether it plays this cue (the first that claims it in the user's order does) */
    claims(cue: Cue): boolean | Promise<boolean>;
    /**
     * Plays the cue. A visual presenter may return a promise for "the impact has landed", or a PresentationPlay; a use
     * waits for it only with the world setting "Wait for animations" (and only where the use runs). Never awaited by
     * sounds or text.
     */
    play(cue: Cue): unknown;
    /** Undo of a use (on the client that ran it, where its cues were raised): end what it is still showing for the use */
    stop?(useId: string): unknown;
}
declare module "../../api/services.js" {
    interface MidiServices {
        presenters: Presenter;
    }
}
export declare let presentersService: ReturnType<typeof defineService<Presenter>> | undefined;
export declare function definePresentersService(): void;
/** A presentation of a use (raised here) that a wait for animations waits for */
export declare function trackPresentation(useId: string | undefined, presentation: Promise<unknown>): void;
/** "Wait for animations" (seconds; 0: off) */
export declare function presentationWaitMs(): number;
/** Waits for the use's presentations so far to land, up to `capMs` */
export declare function presentationLanded(useId: string | undefined, capMs: number): Promise<void> | undefined;
/** Resolves when the presentations holding the use's template have landed (capped); forgets the use */
export declare function releaseTemplateHolds(useId: string | undefined): Promise<void>;
/** An undone use: every presenter that can stops what it shows for it; its waits and holds are dropped */
export declare function stopPresentations(useId: string): Promise<void>;
/** This client's player's presentation preferences (user settings) */
export declare function viewerPreferences(): ViewerPreferences;
/**
 * Present a cue on this client: per channel, the first presenter that claims it. The cue carries this player's
 * preferences (cue.viewer); with Show animations off the visual channel is skipped, except where the use runs (a
 * presenter that broadcasts plays for the others there and leaves this user out: cue.visualAudience).
 */
export declare function presentCue(cue: Cue): Promise<void>;
