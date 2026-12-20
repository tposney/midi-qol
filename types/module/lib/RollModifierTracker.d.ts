import { RollDialogConfig, RollProcessConfig } from "../../globals.js";
import { MidiOptions } from "../utils.js";
export type AdvantageAttributionType = 'ADV' | 'DIS' | 'NOADV' | 'NODIS' | 'CRIT' | 'NOCRIT' | 'FUMBLE' | 'NOFUMBLE' | 'SUCCESS' | 'FAIL' | 'MIN' | 'MAX';
/** type -> source -> displayName */
export type AdvantageAttributionMap = Partial<Record<AdvantageAttributionType, Record<string, string>>>;
/** An attribution map as the old Set of "${type}:${source}" strings */
export declare function attributionKeys(map: AdvantageAttributionMap): Set<string>;
type AttributionCallback = (type: AdvantageAttributionType, source: string, displayName: string) => void;
export interface RollModifierFlags {
    failFlags: string[];
    successFlags: string[];
    maxFlags: string[];
    minFlags: string[];
    /** dnd5e roll fields (e.g. "abilities.dex.save.roll") whose fail/success conditions apply to the roll */
    fieldPaths?: string[];
}
export interface CriticalModifierFlags {
    criticalFlags: string[];
    noCriticalFlags: string[];
    fumbleFlags: string[];
    noFumbleFlags: string[];
}
export interface RollModifierResult {
    autoFail: boolean;
    autoSuccess: boolean;
    max: number | undefined;
    min: number | undefined;
}
export interface AdvantageFlags {
    advantageFlags: string[];
    disadvantageFlags: string[];
    systemRollModeFields: string[];
    /** dnd5e advantage rules (`dnd5e.advantage` changes) for this roll, filtered by its roll data */
    systemRules?: {
        category: "save" | "check" | "attack";
        rollData: object;
        item?: Item.Implementation;
    };
    noAdvantageFlags?: string[];
    noDisadvantageFlags?: string[];
    /** Grants flags checked on the source actor (workflow.actor, e.g. the caster) */
    sourceAdvantageFlags?: string[];
    sourceDisadvantageFlags?: string[];
    sourceNoAdvantageFlags?: string[];
    sourceNoDisadvantageFlags?: string[];
}
/** A label for a midi-qol flag path (without `flags.midi-qol.`). */
export declare function getFlagDisplayName(flag: string): string;
type AdvantageType = 'ADV' | 'DIS';
/**
 * One side (advantage or disadvantage) of a roll: midi's sources for it as dnd5e counts them (sources, a suppression,
 * an override), with attribution. Whether the roll has the side is the owning tracker's verdict.
 */
export declare class AdvantageDisadvantageTracker {
    #private;
    constructor(type: AdvantageType, addAttribution: AttributionCallback, verdict: () => boolean);
    get get(): Readonly<{
        active: boolean;
        count: number;
        suppressed: boolean;
        override: boolean;
    }>;
    /** Whether at least one source has been added */
    get isAdded(): boolean;
    get count(): number;
    get isSuppressed(): boolean;
    get hasOverride(): boolean;
    /** Whether the roll has this side */
    get isActive(): true | undefined;
    add(source?: string, displayName?: string): void;
    /** Remove every source; a suppression or override stays */
    clear(): void;
    suppress(source?: string, displayName?: string): void;
    /** Force this side, as a dnd5e override does: a suppression of it still applies */
    setOverride(source?: string, displayName?: string): void;
    clearOverride(): void;
    reset(): void;
    /** Restore from toJSON's `get`; older data has `active` instead of a count */
    restore(state: {
        active?: boolean;
        count?: number;
        suppressed: boolean;
        override: boolean;
    }): void;
}
type CritType = 'CRIT' | 'FUMBLE';
/** Critical or fumble state, with attribution. */
export declare class CriticalFumbleTracker {
    #private;
    constructor(type: CritType, addAttribution: AttributionCallback);
    get get(): Readonly<{
        natural: boolean;
        forced: boolean;
        suppressed: boolean;
        override: boolean | undefined;
    }>;
    /** From the dice */
    get isNatural(): boolean;
    /** By a flag */
    get isForced(): boolean;
    get isSuppressed(): boolean;
    get hasOverride(): boolean;
    get overrideValue(): boolean | undefined;
    /** override, else not when suppressed, else natural or forced */
    get isActive(): boolean;
    setNatural(source: string, displayName?: string): void;
    force(source: string, displayName?: string): void;
    suppress(source: string, displayName?: string): void;
    /** Wins over everything else: true forces, false prevents */
    setOverride(value: boolean, source: string, displayName?: string): void;
    clearOverride(): void;
    reset(): void;
    restore(state: {
        natural: boolean;
        forced: boolean;
        suppressed: boolean;
        override: boolean | undefined;
    }): void;
}
/**
 * An attack's critical or fumble against one target: the roll's part (its die, the attacker's flags, a called critical)
 * with the target's (its grants and threshold, its defence roll, the rules and hooks that decided for it). An override
 * decides, the target's first; then a suppression on either side; then natural or forced on either side.
 */
export declare function decideAgainst(roll: CriticalFumbleTracker, target?: CriticalFumbleTracker): boolean;
/** Auto-fail, auto-success, min and max, with attribution. */
export declare class RollValueTracker {
    #private;
    constructor(addAttribution: AttributionCallback);
    get get(): Readonly<{
        willFail: boolean;
        willSucceed: boolean;
        minValue: number;
        maxValue: number;
    }>;
    get willFail(): boolean;
    get willSucceed(): boolean;
    get minValue(): number;
    get maxValue(): number;
    get hasMin(): boolean;
    get hasMax(): boolean;
    fail(source: string, displayName?: string): void;
    succeed(source: string, displayName?: string): void;
    /** Raises the minimum; a lower value is ignored */
    min(value: number, source: string, displayName?: string): void;
    /** Sets the minimum, even lower than the current one */
    forceMin(value: number, source: string, displayName?: string): void;
    /** Lowers the maximum; a higher value is ignored */
    max(value: number, source: string, displayName?: string): void;
    /** Sets the maximum, even higher than the current one */
    forceMax(value: number, source: string, displayName?: string): void;
    reset(): void;
    restore(state: {
        willFail: boolean;
        willSucceed: boolean;
        minValue: number;
        maxValue: number;
    }): void;
}
/**
 * A roll's modifiers and where each came from: advantage and disadvantage, critical and fumble, automatic success or
 * failure, minimum and maximum.
 */
export declare class RollModifierTracker {
    #private;
    readonly advantage: AdvantageDisadvantageTracker;
    readonly disadvantage: AdvantageDisadvantageTracker;
    readonly critical: CriticalFumbleTracker;
    readonly fumble: CriticalFumbleTracker;
    readonly modifiers: RollValueTracker;
    constructor();
    /**
     * `source`: an identifier such as 'flanking'
     * @param type what the source contributes: ADV, DIS, CRIT, FUMBLE...
     * @param source the source's identifier, the key within its type
     * @param displayName the source's name as shown
     */
    addAttribution(type: AdvantageAttributionType, source: string, displayName: string): void;
    get attribution(): AdvantageAttributionMap;
    /** @deprecated since 14.20.0: a copy of `attribution` as "${type}:${source}" strings; changing it changes nothing */
    get legacyAttribution(): Set<string>;
    /** midi's sources as dnd5e's advantage counts */
    get counts(): AdvantageCounts;
    /**
     * The roll's dnd5e roll mode fields and advantage rules take part in the verdict
     * @param actor the rolling actor, whose system data holds the fields
     * @param fields paths of the roll mode fields in the actor's system data; added to those already given for this actor
     * @param rules dnd5e's advantage rules for the roll (category, item, roll data); omitted keeps those already given
     */
    useDnd5eSources(actor: Actor.Implementation, fields: string[], rules?: AdvantageFlags["systemRules"]): void;
    /** dnd5e's verdict on midi's sources with the roll's own, before held keys: what midi gives the roll config */
    get dnd5eVerdict(): {
        advantage: boolean;
        disadvantage: boolean;
    };
    /** The sides any of the roll's known sources (midi's, its dnd5e roll mode fields and rules) asks for, before suppression */
    get claims(): {
        advantage: boolean;
        disadvantage: boolean;
    };
    /** ADV_MODE: ADVANTAGE, DISADVANTAGE or NORMAL */
    get advantageMode(): number;
    /**
     * The roll as made, where it differs from the verdict: dnd5e adds held keys to the roll after everything else, and
     * the roll dialog's choice replaces it.
     * @param mode the advantage mode the roll was made with; undefined changes nothing
     * @param dialogShown the roll dialog was shown, so a difference is its choice rather than held keys
     */
    reconcileWithRoll(mode: number | undefined, dialogShown: boolean): void;
    setFinalMode(mode: number, source: string, displayName: string): void;
    get hasAdvantage(): true | undefined;
    get hasDisadvantage(): true | undefined;
    get isCritical(): boolean;
    get isFumble(): boolean;
    reset(): void;
    toJSON(): object;
    restore(data: ReturnType<RollModifierTracker["toJSON"]> & Record<string, any>): void;
}
/**
 * The roll's advantage sources on a tracker: midi's flags (each kind's first that holds), the opponent's grants, and
 * the roll's dnd5e roll mode fields and advantage rules, which dnd5e combines with them.
 */
export declare function computeAdvantageFlags(actor: Actor.Implementation, flags: AdvantageFlags, options: MidiOptions, tracker?: RollModifierTracker): Promise<RollModifierTracker>;
/** computeAdvantageFlags for a synchronous hook (initiative); conditions are evaluated synchronously */
export declare function computeAdvantageFlagsSync(actor: Actor.Implementation, flags: AdvantageFlags, options: MidiOptions, tracker?: RollModifierTracker): RollModifierTracker;
type AdvantageCounts = {
    override: number | null;
    advantages: {
        count: number;
        suppressed: boolean;
    };
    disadvantages: {
        count: number;
        suppressed: boolean;
    };
};
/** Evaluates fail/success/min/max flags into the tracker; applyRollModifiers then applies them to the config. */
export declare function computeRollModifiers(actor: Actor.Implementation, flags: RollModifierFlags, tracker: RollModifierTracker, options?: {
    workflow?: any;
}): void;
/**
 * Applies the tracker's fail/success/min/max to the roll config (an auto result skips the dialog) and returns them.
 * @param options - the roll's value for auto-fail (default 1) and auto-success (default 99)
 */
export declare function applyRollModifiers(tracker: RollModifierTracker, config: RollProcessConfig, dialog: RollDialogConfig, options?: {
    failValue?: number;
    successValue?: number;
}): RollModifierResult;
/** The actor's critical/noCritical/fumble/noFumble flags on the tracker: each kind's first that holds */
export declare function computeCriticalModifiers(actor: Actor.Implementation, flags: CriticalModifierFlags, tracker: RollModifierTracker, options?: {
    workflow?: any;
    actionType?: string;
}): Promise<void>;
/** Evaluates a target's grants.critical/noCritical/fumble/noFumble flags into the tracker, attributed to targetName. */
export declare function computeTargetCriticalModifiers(targetActor: Actor.Implementation, targetName: string, flags: CriticalModifierFlags, tracker: RollModifierTracker, options?: {
    workflow?: any;
    grantsActor?: Actor.Implementation;
}): Promise<void>;
/**
 * Hands midi's advantage verdict to dnd5e without discarding dnd5e's own. dnd5e merges the caller's config over the
 * advantage it derives, so a falsy value erases native advantage. Each side is granted, denied, or left untouched:
 * `undefined` is an own key to `mergeObject` and overwrites like `false`, and deleting would drop dnd5e's derived
 * value (in a `preRoll*` hook) or the caller's request.
 */
export declare function applyTrackerAdvantage(config: RollProcessConfig, tracker: RollModifierTracker): void;
export {};
