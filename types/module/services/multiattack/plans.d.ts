import { openMultiattack } from "./run.js";
import { multiattackState } from "./service.js";
import { MultiattackRunSheet } from "../../apps/multiattack/MultiattackRunSheet.js";
import { MultiattackPlanEditor } from "../../apps/multiattack/MultiattackPlanEditor.js";
import { creatureKeys } from "../../lib/creatureKeys.js";
import { parseMultiattack, resolvePlan, type MultiattackPlan } from "../../lib/multiattack.js";
/** "none": nothing gave a plan (`skipped` says why sources were passed over) */
export type PlanSource = "gm" | "registered" | "parsed" | "guess" | "none";
export interface PlanLookup {
    /** Absent when the source is "none" */
    plan?: MultiattackPlan;
    source: PlanSource;
    /** The registration it came from */
    provider?: string;
    /** The creature's Multiattack feature */
    item: Item.Implementation;
    /** The key a GM's plan is stored under */
    key: string;
    /** Why earlier sources were passed over */
    skipped?: string[];
}
/**
 * A multiattackPlans provider: plans keyed by compendium uuid or `id:<actor identifier>`, a URL of such a JSON object,
 * or a lookup. Returning no plan (or one naming attacks the creature lacks) passes to the next provider.
 *
 *   MidiQOL.services.register("multiattackPlans", "my-module", { url: "modules/my-module/plans.json" }, { priority: 10 });
 */
export interface PlanProvider {
    plans?: Record<string, {
        item?: string;
        plan: MultiattackPlan;
    } | MultiattackPlan>;
    url?: string;
    lookup?: (actor: Actor.Implementation, keys: string[]) => MultiattackPlan | undefined | Promise<MultiattackPlan | undefined>;
}
declare module "../../api/services.js" {
    interface MidiServices {
        multiattackPlans: PlanProvider;
    }
}
/** Before `midi-qol.registerServices`: providers (midi's table among them) register in that hook */
export declare function defineMultiattackPlansService(): void;
export declare const isMultiattackItem: (item: Item.Implementation) => boolean;
export declare function multiattackItem(actor: Actor.Implementation | null | undefined): Item.Implementation | undefined;
export declare const spellInfo: (uuid: string) => {
    name: string | undefined;
    identifier: string | null;
} | undefined;
export declare function planKey(actor: Actor.Implementation): string;
/**
 * The GM saves a plan for this creature (every copy with the same source shares it); null removes it
 * @param actor the creature
 * @param plan the plan saved; null removes the saved one
 */
export declare function setGmPlan(actor: Actor.Implementation, plan: MultiattackPlan | null): Promise<void>;
export declare function multiattackPlan(actor: Actor.Implementation | null | undefined): Promise<PlanLookup | undefined>;
export declare function setupMultiattackPlans(): void;
/** A creature's Multiattack plan (the GM's, a provider's, parsed from its text or guessed) and its runs: look up, set, start and show them. */
export declare const multiattackApi: {
    plan: typeof multiattackPlan;
    providers: () => string[];
    setPlan: typeof setGmPlan;
    key: typeof planKey;
    keys: typeof creatureKeys;
    item: typeof multiattackItem;
    parse: typeof parseMultiattack;
    resolve: typeof resolvePlan;
    open: (actor: Actor.Implementation) => import("./run.js").MultiattackRun | undefined;
    state: typeof multiattackState;
    start: typeof openMultiattack;
    sheet: (actor: Actor.Implementation) => MultiattackRunSheet;
    edit: (actor: Actor.Implementation) => Promise<MultiattackPlanEditor>;
    sampleCopies: () => Actor<"character" | "encounter" | "faction" | "group" | "npc" | "vehicle" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>[];
    removeSampleCopies: () => Promise<number>;
};
