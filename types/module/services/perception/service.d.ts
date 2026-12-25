import { defineService } from "../../api/services.js";
/** "sight": the sight detection modes and blindsight; "all": every mode the observer has. */
export type SenseModes = "sight" | "all" | string[];
export interface SenseQuery {
    modes?: SenseModes;
    /** Check a token without sight as if it had sight, whatever Force vision when checking is set to. */
    forceVision?: boolean;
}
/**
 * What a hide (the Hiding condition) is. "invisible": the 2024 rules, the hide carries the Invisible status, for every
 * other creature alike. "perObserver": the hider is hidden from the observers `hiddenFrom` says (midi patches Foundry's
 * detection tests to ask, only while this is the form). "none": neither (another module decides: Perceptive).
 */
export type HideForm = "invisible" | "perObserver" | "none";
export interface PerceptionProvider {
    /**
     * Detection mode ids the observer senses the target with ([] = none), or undefined when it can't judge.
     * Token documents, as everywhere in midi's services; a provider that needs the canvas token reads `document.object`.
     */
    senses(observer: TokenDocument.Implementation, target: TokenDocument.Implementation, query: SenseQuery): string[] | undefined;
    /** What a hide is (midi's: the Hidden setting) */
    hideForm?(): HideForm | undefined;
    /** Per observer hiding: whether a hiding target is hidden from the observer; runs inside detection tests, so it must not change either token. */
    hiddenFrom?(target: TokenDocument.Implementation, observer: TokenDocument.Implementation): boolean | undefined;
    imprecise?(modeId: string): boolean | undefined;
    /**
     * Whether the observer could see any of the points (a place, not a token: nothing there is tested, so a hiding or
     * invisible creature at it doesn't matter): walls, darkness it can't see through, its sight modes. Generic actions ask
     * it for their sight rule (a door, a chest, where a hidden creature is), Search included.
     */
    seesPoints?(observer: TokenDocument.Implementation, points: ScenePoint[]): boolean | undefined;
}
export interface ScenePoint {
    x: number;
    y: number;
    elevation?: number;
}
/** midi's provider always answers */
interface MidiPerceptionProvider extends PerceptionProvider {
    senses(observer: TokenDocument.Implementation, target: TokenDocument.Implementation, query: SenseQuery): string[];
    hideForm(): HideForm;
    hiddenFrom(target: TokenDocument.Implementation, observer: TokenDocument.Implementation): boolean;
    imprecise(modeId: string): boolean;
    seesPoints(observer: TokenDocument.Implementation, points: ScenePoint[]): boolean;
}
export declare const midiPerception: MidiPerceptionProvider;
declare module "../../api/services.js" {
    interface MidiServices {
        perception: PerceptionProvider;
    }
}
export declare let perceptionService: ReturnType<typeof defineService<PerceptionProvider>> | undefined;
export declare function definePerceptionService(): void;
export declare const askingForRules: () => boolean;
export declare function sensesModes(observer: TokenDocument.Implementation, target: TokenDocument.Implementation, query: SenseQuery): string[];
/** What a hide is: the provider's answer, else midi's (the Hidden setting) */
export declare function hideForm(): HideForm;
export declare function isHiddenFrom(target: TokenDocument.Implementation, observer: TokenDocument.Implementation): boolean;
export declare function isImprecise(modeId: string): boolean;
export declare function seesPoints(observer: TokenDocument.Implementation, points: ScenePoint[]): boolean;
export {};
