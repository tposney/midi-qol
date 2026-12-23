import type { Activity } from "../../../globals.js";
import { type BudgetKindId } from "../economy/ledger.js";
import { type ScenePoint } from "../perception/service.js";
/** midi's kinds, and those a module registers (registerTargetKind) */
export type InteractionTargetKind = "self" | "creature" | "door" | "wall" | (string & {});
/** What an interaction acts on: a placeable, or an item the creature carries (a container, by a module's target kind) */
export type InteractionTarget = TokenDocument.Implementation | WallDocument.Implementation | TileDocument.Implementation | RegionDocument.Implementation | Item.Implementation;
/**
 * What an interaction costs this turn: the ledger's kinds, and `object`: the free object interaction (the turn window's
 * objectInteraction counter, with the Doors and object interactions setting), or the action once it is used (2024:
 * the Utilize action)
 */
export type InteractionCost = Partial<Record<BudgetKindId | "object", number>>;
export interface InteractionContext {
    id: string;
    /** The creature acting */
    subject: TokenDocument.Implementation;
    /** What it acts on: a creature's token, a door (wall), a module's kind of placeable, or none for self */
    target?: InteractionTarget;
    targetKind: InteractionTargetKind;
    /** Free data from the caller (a choice already made; `event`, the click that started it) */
    options: Record<string, unknown>;
}
/** The click that started the interaction: its Shift, Alt and Ctrl decide a roll's dialog and mode, as on a sheet */
export declare const interactionEvent: (context: InteractionContext) => Event | undefined;
export interface InteractionDefinition {
    label: string;
    icon?: string;
    img?: string;
    /** A tooltip */
    hint?: string;
    targets: InteractionTargetKind | readonly InteractionTargetKind[];
    /** Feet from the subject to a creature or a door; "reach": the subject's melee reach. None: any distance. The GM's
     * row for the interaction (the Interactions tab) overrides it. */
    range?: number | "reach";
    /** The subject must be able to see the target (walls, darkness, its senses: the perception service). Default true
     * for an interaction with a target, false for one on itself; the GM's row overrides it. */
    sight?: boolean;
    /** Interactions doing one thing to different kinds of object (a door's, a chest's Pick the lock) share a reach rule:
     * one row on the Interactions tab (labelled `label`, a lang key), stored under `id` */
    reachGroup?: {
        id: string;
        label: string;
    };
    /** Whether the GM sets its range and sight on the Interactions tab. Default: when it acts on a target (one on oneself
     * is never measured). False when something else decides: an activity's own range, a range the rules fix. */
    reachSetting?: boolean;
    /** What doing it costs this turn (in a running combat); a function when it depends on what is done (decided before it runs) */
    cost?: InteractionCost | ((context: InteractionContext) => InteractionCost);
    /** The reason it can't be done now (a string), or nothing when it can */
    available?(context: InteractionContext): string | undefined | null | false | void;
    /** Whether it is offered at all here (Escape only to a grappled creature); default: always */
    relevant?(context: InteractionContext): boolean;
    /** An action item's activity used against the target (its use charges its own cost); false: the choice was cancelled */
    activity?(context: InteractionContext): Activity | undefined | null | false | Promise<Activity | undefined | null | false>;
    run?(context: InteractionContext): Promise<unknown> | unknown;
    /** Listing order (higher first) */
    priority?: number;
    /**
     * Several offers of this interaction on one target, each its own label (an object's "Pull the lever", "Examine"):
     * offered as `<id>#<variant id>`; cost, available and run see the chosen one as `options.variant`
     */
    variants?(context: InteractionContext): readonly InteractionVariant[];
}
/** One of an interaction's offers on a target */
export interface InteractionVariant {
    id: string;
    label: string;
    icon?: string;
    img?: string;
    hint?: string;
}
export interface InteractionOffer {
    id: string;
    label: string;
    icon?: string;
    img?: string;
    hint?: string;
    /** Why it can't be done now; absent: it can */
    reason?: string;
}
export declare function registerInteraction(id: string, definition: InteractionDefinition): () => void;
export declare function unregisterInteraction(id: string): boolean;
type TargetRef = InteractionTarget | Token.Implementation | foundry.canvas.placeables.PlaceableObject.Any | null | undefined;
/**
 * A kind of thing an interaction can act on. midi registers creature, door and wall; a module registers its own (a
 * chest tile, a trap region, an item pile token), asked first by priority, so a pile's token is a pile, not a creature.
 *   MidiQOL.interactions.registerTargetKind("my-module.chest", { claim: ref => isChest(ref) ? ref : undefined, priority: 10 });
 */
export interface TargetKindDefinition {
    /** The document this kind acts on when the reference (a placeable or its document) is one of its kind; else undefined */
    claim(ref: unknown, subject: TokenDocument.Implementation): InteractionTarget | undefined;
    /** Where the target is, for range and sight; default: its centre */
    points?(target: InteractionTarget, subject: TokenDocument.Implementation): ScenePoint[];
    /** Feet from the subject; default: to the nearest of its points */
    distance?(subject: TokenDocument.Implementation, target: InteractionTarget): number;
    /** Its name in the reasons ("only a door"): a lang key */
    label?: string;
    priority?: number;
}
export declare function registerTargetKind(id: string, definition: TargetKindDefinition): () => void;
export type ReachRange = number | "reach" | "any";
export interface InteractionReachRule {
    range: ReachRange;
    sight: boolean;
}
export interface ReachQuery {
    id: string;
    subject: TokenDocument.Implementation;
    target: InteractionTarget;
    kind: InteractionTargetKind;
    rule: InteractionReachRule;
    points: ScenePoint[];
    /** Feet, from the kind's measure */
    distance: number;
}
export interface InteractionReachProvider {
    /** Why the subject can't reach the target for this interaction, or nothing when it can */
    reason(query: ReachQuery): string | undefined;
}
declare module "../../api/services.js" {
    interface MidiServices {
        interactionReach: InteractionReachProvider;
    }
}
/** The GM's rows: interaction id -> { range, sight } */
export declare function storedReach(): Record<string, Partial<InteractionReachRule>>;
/**
 * An interaction's rule as its definition gives it
 * @param id the interaction's id
 */
export declare function defaultReachRule(id: string): InteractionReachRule;
/** Where an interaction's rule is stored: its reach group, else its own id */
export declare function reachKey(id: string): string;
/**
 * An interaction's rule: the GM's row (its group's), else the definition's default
 * @param id the interaction's id
 */
export declare function reachRule(id: string): InteractionReachRule;
/** The Interactions tab's rows: one per reach group or ungrouped interaction, its rule and default (its first member's) */
export declare function reachRows(): {
    id: string;
    label: string;
    targets: InteractionTargetKind[];
    rule: InteractionReachRule;
    fallback: InteractionReachRule;
}[];
export declare function setReachRule(id: string, rule: Partial<InteractionReachRule> | null): Promise<void>;
/**
 * Whether the subject reaches the target under the interaction's rule (or the given one): the reason it doesn't
 * @param id the interaction's id
 * @param subject the token of the creature interacting
 * @param target what the interaction acts on
 * @param kind the target's kind (creature, door, wall, a module's own): how points and distance are measured
 * @param rule the range and sight rule checked (default: the interaction's)
 */
export declare function reachReason(id: string, subject: TokenDocument.Implementation, target: InteractionTarget, kind: InteractionTargetKind, rule?: InteractionReachRule): string | undefined;
export declare function registerInteractionBasics(): void;
/**
 * Whether the subject has anything to do with the target at all (wherever it stands)
 * @param subjectRef the creature interacting: its token or token document
 * @param targetRef what it would act on: a document or its placeable
 */
export declare function hasInteractions(subjectRef: TargetRef, targetRef: TargetRef): boolean;
/**
 * What the subject is offered against the target (none: itself): every interaction for that kind of target, with the reason it can't be done now
 * @param subjectRef the creature interacting: its token or token document
 * @param targetRef what it would act on: a document or its placeable; none: the subject itself
 * @param options passed to each interaction's definition in its context
 */
export declare function availableInteractions(subjectRef: TargetRef, targetRef?: TargetRef, options?: Record<string, unknown>): InteractionOffer[];
export interface InteractionResult {
    done: boolean;
    reason?: string;
    result?: unknown;
}
/**
 * Do an interaction: refused with its reason when it can't be done now
 * @param id the interaction's id, or a variant's offer id (`<id>#<variant>`)
 * @param subjectRef the creature interacting: its token or token document
 * @param targetRef what it acts on: a document or its placeable; none: the subject itself
 * @param options passed to the interaction's definition in its context
 */
export declare function runInteraction(id: string, subjectRef: TargetRef, targetRef?: TargetRef, options?: Record<string, unknown>): Promise<InteractionResult>;
export declare function registeredInteractions(): {
    id: string;
    label: string;
    targets: InteractionTargetKind[];
    range?: number | "reach";
    sight?: boolean;
}[];
/** The skills a Search can be made with (the GM's setting: Perception and Investigation by default) */
export declare function searchSkills(): string[];
export declare const interactionsApi: {
    register: typeof registerInteraction;
    unregister: typeof unregisterInteraction;
    available: typeof availableInteractions;
    run: typeof runInteraction;
    list: typeof registeredInteractions;
    searchSkills: typeof searchSkills;
    has: typeof hasInteractions;
    registerTargetKind: typeof registerTargetKind;
    targetKind: (subject: TargetRef, ref: TargetRef) => InteractionTargetKind | undefined;
    reach: {
        rule: typeof reachRule;
        defaultRule: typeof defaultReachRule;
        set: typeof setReachRule;
        reason: typeof reachReason;
        rows: typeof reachRows;
    };
};
export {};
