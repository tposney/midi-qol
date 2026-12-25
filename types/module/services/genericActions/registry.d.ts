import type { Activity } from "../../../globals.js";
import { type BudgetKindId } from "../economy/ledger.js";
import { type ScenePoint } from "../perception/service.js";
import type { Workflow } from "../../Workflow.js";
/** midi's kinds, and those a module registers (registerTargetKind) */
export type GenericActionTargetKind = "self" | "creature" | "door" | "wall" | (string & {});
/** What a generic action acts on: a placeable, or an item the creature carries (a container, by a module's target kind) */
export type GenericActionTarget = TokenDocument.Implementation | WallDocument.Implementation | TileDocument.Implementation | RegionDocument.Implementation | Item.Implementation;
/**
 * What a generic action costs this turn: the ledger's kinds, and `object`: the free object interaction (the turn window's
 * objectInteraction counter, with the Doors and object interactions setting), or the action once it is used (2024:
 * the Utilize action)
 */
export type GenericActionCost = Partial<Record<BudgetKindId | "object", number>>;
export interface GenericActionContext {
    id: string;
    /** The creature acting */
    subject: TokenDocument.Implementation;
    /** What it acts on: a creature's token, a door (wall), a module's kind of placeable, or none for self */
    target?: GenericActionTarget;
    targetKind: GenericActionTargetKind;
    /** Free data from the caller (a choice already made; `event`, the click that started it) */
    options: Record<string, unknown>;
}
/** The click that started the generic action: its Shift, Alt and Ctrl decide a roll's dialog and mode, as on a sheet */
export declare const genericActionEvent: (context: GenericActionContext) => Event | undefined;
export interface GenericActionDefinition {
    label: string;
    icon?: string;
    img?: string;
    /** A tooltip */
    hint?: string;
    targets: GenericActionTargetKind | readonly GenericActionTargetKind[];
    /** Feet from the subject to a creature or a door; "reach": the subject's melee reach. None: any distance. The GM's
     * row for the generic action (the Generic Actions tab) overrides it. */
    range?: number | "reach";
    /** The subject must be able to see the target (walls, darkness, its senses: the perception service). Default true
     * for a generic action with a target, false for one on itself; the GM's row overrides it. */
    sight?: boolean;
    /** Generic actions doing one thing to different kinds of object (a door's, a chest's Pick the lock) share a reach rule:
     * one row on the Generic Actions tab (labelled `label`, a lang key), stored under `id` */
    reachGroup?: {
        id: string;
        label: string;
    };
    /** Whether the GM sets its range and sight on the Generic Actions tab. Default: when it acts on a target (one on oneself
     * is never measured). False when something else decides: an activity's own range, a range the rules fix. */
    reachSetting?: boolean;
    /** What doing it costs this turn (in a running combat); a function when it depends on what is done (decided before it runs) */
    cost?: GenericActionCost | ((context: GenericActionContext) => GenericActionCost);
    /** The reason it can't be done now (a string), or nothing when it can */
    available?(context: GenericActionContext): string | undefined | null | false | void;
    /** Whether it is offered at all here (Escape only to a grappled creature); default: always */
    relevant?(context: GenericActionContext): boolean;
    /** An action item's activity used against the target (its use charges its own cost); false: the choice was cancelled */
    activity?(context: GenericActionContext): Activity | undefined | null | false | Promise<Activity | undefined | null | false>;
    run?(context: GenericActionContext): Promise<unknown> | unknown;
    /** Listing order (higher first) */
    priority?: number;
    /**
     * Several offers of this generic action on one target, each its own label (an object's "Pull the lever", "Examine"):
     * offered as `<id>#<variant id>`; cost, available and run see the chosen one as `options.variant`
     */
    variants?(context: GenericActionContext): readonly GenericActionVariant[];
}
/** One of a generic action's offers on a target */
export interface GenericActionVariant {
    id: string;
    label: string;
    icon?: string;
    img?: string;
    hint?: string;
}
export interface GenericActionOffer {
    id: string;
    label: string;
    icon?: string;
    img?: string;
    hint?: string;
    /** Why it can't be done now; absent: it can */
    reason?: string;
}
export declare function registerGenericAction(id: string, definition: GenericActionDefinition): () => void;
export declare function unregisterGenericAction(id: string): boolean;
export interface ActionProvider {
    /** Its name in the GM's choice (a lang key, or text) */
    label: string;
    /** Whether it can carry the action out here (its module active, the creature has what it needs); default: it can */
    applies?(context: GenericActionContext): boolean;
    /** Carries the action out; false: nothing was done (cancelled) */
    perform(context: GenericActionContext): Promise<unknown> | unknown;
    /** It charges what it costs itself (an item's use): the action's cost is neither checked nor spent */
    chargesCost?: boolean;
}
export declare function registerActionProvider(actionId: string, providerId: string, provider: ActionProvider): () => void;
/** The GM's choices: action id -> provider id */
export declare function storedProviders(): Record<string, string>;
/** An action's providers, and the one the GM chose (none: its own way) */
export declare function actionProviders(actionId: string): {
    id: string;
    label: string;
    chosen: boolean;
}[];
export declare function setActionProvider(actionId: string, providerId: string | null): Promise<void>;
/** The provider that uses the creature's own item for an action (midi registers it for Hide and Search) */
export declare const ITEM_PROVIDER = "midi-qol.item";
/** The check activities of the creature's item with this identifier (an action item: Hide, Search), in the item's order */
export declare function ownChecks(actor: Actor.Implementation | null | undefined, identifier: string): Activity[];
/**
 * An activity used to carry an action out (a provider's: the creature's own item): the use is marked with the action,
 * so the item's own hide or search rule leaves the result to the action
 * @returns the use's workflow, or nothing when it was not completed
 */
export declare function useForAction(context: GenericActionContext, activity: Activity): Promise<Workflow | undefined>;
type TargetRef = GenericActionTarget | Token.Implementation | foundry.canvas.placeables.PlaceableObject.Any | null | undefined;
/**
 * A kind of thing a generic action can act on. midi registers creature, door and wall; a module registers its own (a
 * chest tile, a trap region, an item pile token), asked first by priority, so a pile's token is a pile, not a creature.
 *   MidiQOL.genericActions.registerTargetKind("my-module.chest", { claim: ref => isChest(ref) ? ref : undefined, priority: 10 });
 */
export interface TargetKindDefinition {
    /** The document this kind acts on when the reference (a placeable or its document) is one of its kind; else undefined */
    claim(ref: unknown, subject: TokenDocument.Implementation): GenericActionTarget | undefined;
    /** Where the target is, for range and sight; default: its centre */
    points?(target: GenericActionTarget, subject: TokenDocument.Implementation): ScenePoint[];
    /** Feet from the subject; default: to the nearest of its points */
    distance?(subject: TokenDocument.Implementation, target: GenericActionTarget): number;
    /** Its name in the reasons ("only a door"): a lang key */
    label?: string;
    priority?: number;
}
export declare function registerTargetKind(id: string, definition: TargetKindDefinition): () => void;
export type ReachRange = number | "reach" | "any";
export interface GenericActionReachRule {
    range: ReachRange;
    sight: boolean;
}
export interface ReachQuery {
    id: string;
    subject: TokenDocument.Implementation;
    target: GenericActionTarget;
    kind: GenericActionTargetKind;
    rule: GenericActionReachRule;
    points: ScenePoint[];
    /** Feet, from the kind's measure */
    distance: number;
}
export interface GenericActionReachProvider {
    /** Why the subject can't reach the target for this generic action, or nothing when it can */
    reason(query: ReachQuery): string | undefined;
}
declare module "../../api/services.js" {
    interface MidiServices {
        genericActionReach: GenericActionReachProvider;
    }
}
/** The GM's rows: generic action id -> { range, sight } */
export declare function storedReach(): Record<string, Partial<GenericActionReachRule>>;
/**
 * A generic action's rule as its definition gives it
 * @param id the generic action's id
 */
export declare function defaultReachRule(id: string): GenericActionReachRule;
/** Where a generic action's rule is stored: its reach group, else its own id */
export declare function reachKey(id: string): string;
/**
 * A generic action's rule: the GM's row (its group's), else the definition's default
 * @param id the generic action's id
 */
export declare function reachRule(id: string): GenericActionReachRule;
/** The Generic Actions tab's rows: one per reach group or ungrouped generic action, its rule and default (its first member's) */
export declare function reachRows(): {
    id: string;
    label: string;
    targets: GenericActionTargetKind[];
    rule: GenericActionReachRule;
    fallback: GenericActionReachRule;
}[];
/**
 * The settings panel's choices: a field for each action that can be carried out in more than its own way (whoever
 * registered the action or the providers), blank for built in
 */
export declare function providerChoices(): {
    id: string;
    field: foundry.data.fields.DataField.Any;
    value: string;
}[];
export declare function setReachRule(id: string, rule: Partial<GenericActionReachRule> | null): Promise<void>;
/**
 * Whether the subject reaches the target under the generic action's rule (or the given one): the reason it doesn't
 * @param id the generic action's id
 * @param subject the token of the creature interacting
 * @param target what the generic action acts on
 * @param kind the target's kind (creature, door, wall, a module's own): how points and distance are measured
 * @param rule the range and sight rule checked (default: the generic action's)
 */
export declare function reachReason(id: string, subject: TokenDocument.Implementation, target: GenericActionTarget, kind: GenericActionTargetKind, rule?: GenericActionReachRule): string | undefined;
export declare function registerGenericActionBasics(): void;
/**
 * Whether the subject has anything to do with the target at all (wherever it stands)
 * @param subjectRef the creature interacting: its token or token document
 * @param targetRef what it would act on: a document or its placeable
 */
export declare function hasGenericActions(subjectRef: TargetRef, targetRef: TargetRef): boolean;
/**
 * What the subject is offered against the target (none: itself): every generic action for that kind of target, with the reason it can't be done now
 * @param subjectRef the creature interacting: its token or token document
 * @param targetRef what it would act on: a document or its placeable; none: the subject itself
 * @param options passed to each generic action's definition in its context
 */
export declare function availableGenericActions(subjectRef: TargetRef, targetRef?: TargetRef, options?: Record<string, unknown>): GenericActionOffer[];
export interface GenericActionResult {
    done: boolean;
    reason?: string;
    result?: unknown;
}
/**
 * Do a generic action: refused with its reason when it can't be done now
 * @param id the generic action's id, or a variant's offer id (`<id>#<variant>`)
 * @param subjectRef the creature interacting: its token or token document
 * @param targetRef what it acts on: a document or its placeable; none: the subject itself
 * @param options passed to the generic action's definition in its context; `paid: true`: already paid for (a rule's
 *   `act`), so it costs nothing more, whichever way it is carried out
 */
export declare function runGenericAction(id: string, subjectRef: TargetRef, targetRef?: TargetRef, options?: Record<string, unknown>): Promise<GenericActionResult>;
export declare function registeredGenericActions(): {
    id: string;
    label: string;
    targets: GenericActionTargetKind[];
    range?: number | "reach";
    sight?: boolean;
}[];
/** The skills a Search can be made with (the GM's setting: Perception and Investigation by default) */
export declare function searchSkills(): string[];
export declare const genericActionsApi: {
    register: typeof registerGenericAction;
    unregister: typeof unregisterGenericAction;
    available: typeof availableGenericActions;
    run: typeof runGenericAction;
    list: typeof registeredGenericActions;
    searchSkills: typeof searchSkills;
    has: typeof hasGenericActions;
    registerTargetKind: typeof registerTargetKind;
    targetKind: (subject: TargetRef, ref: TargetRef) => GenericActionTargetKind | undefined;
    reach: {
        rule: typeof reachRule;
        defaultRule: typeof defaultReachRule;
        set: typeof setReachRule;
        reason: typeof reachReason;
        rows: typeof reachRows;
    };
    providers: {
        register: typeof registerActionProvider;
        list: typeof actionProviders;
        set: typeof setActionProvider;
    };
};
export {};
