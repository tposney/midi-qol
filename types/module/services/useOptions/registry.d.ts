import type { Activity, ActivityUseConfiguration } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
export interface UseOption {
    /** Unique within its provider */
    id: string;
    label: string;
    img?: string;
    hint?: string;
    /** What it costs from the provider's budget (Sorcery Points) */
    cost?: number;
    /** Why it can't be chosen now (shown, greyed) */
    disabled?: string;
}
export interface UseOptionContext {
    activity: Activity;
    item: Item.Implementation;
    actor: Actor.Implementation;
    workflow: Workflow;
    /** After the dialog: dnd5e's usage config for the use */
    usageConfig?: ActivityUseConfiguration;
}
export interface UseOptionRefund {
    refund(): Promise<void>;
}
/** One of a provider's sections, when it has several (entries: a section per group) */
export interface UseOptionSection {
    id: string;
    label: string;
    options: UseOption[];
    limit?: number;
    budget?: {
        amount: number;
        label: string;
    };
}
export interface UseOptionProvider {
    /** The section's heading (a lang key or text) */
    label: string;
    offer(ctx: UseOptionContext): UseOption[] | Promise<UseOption[]>;
    /** Several sections in place of `offer`'s one; option ids are unique across them */
    sections?(ctx: UseOptionContext): UseOptionSection[] | Promise<UseOptionSection[]>;
    /** How many may be chosen together (default: any) */
    limit?(ctx: UseOptionContext): number;
    /** What the costs are paid from: the amount left and its name ("Sorcery Points") */
    budget?(ctx: UseOptionContext): {
        amount: number;
        label: string;
    } | undefined;
    /** Change the use (its copy: ctx.activity, ctx.item) and pay; false stops the use */
    apply(chosen: UseOption[], ctx: UseOptionContext): Promise<false | UseOptionRefund | void>;
}
/** What a use was offered, per provider, as plain data (the dialog and the prompt draw it) */
export interface OfferedSection {
    provider: string;
    /** A provider's own section id (sections()) */
    section?: string;
    label: string;
    options: UseOption[];
    limit?: number;
    budget?: {
        amount: number;
        label: string;
    };
}
export interface UseOptionsState {
    offered: OfferedSection[];
    refunds: UseOptionRefund[];
    /** What was taken and paid: its label and cost (in its section's budget) */
    taken?: {
        label: string;
        cost?: number;
        costLabel?: string;
    }[];
}
export declare function registerUseOptions(id: string, provider: UseOptionProvider): () => void;
/** Before dnd5e's use: what each provider offers this use (the workflow keeps it for the dialog and after) */
export declare function collectUseOptions(workflow: Workflow, activity: Activity): Promise<void>;
/** A use has something to choose (dnd5e then shows its dialog for it) */
export declare function hasUseOptions(workflow: Workflow | undefined): boolean;
type DialogConfig = ActivityUseConfiguration & {
    midiUseOptionsShown?: boolean;
    midiUseOptionsChosen?: string[];
};
/** dnd5e's usage dialog (renderActivityUsageDialog): the use's options as sections above its footer. The inputs carry no
 * name, so dnd5e's form ignores them; what is ticked goes on the dialog's config, which is the use's */
export declare function renderUseOptions(app: {
    config?: DialogConfig;
    element?: HTMLElement;
    setPosition?(): unknown;
}): void;
/** After dnd5e's dialog, on the use's copy: the chosen options applied and paid; false stops the use */
export declare function applyUseOptions(ctx: UseOptionContext & {
    usageConfig: DialogConfig;
}): Promise<boolean>;
/** The options a use took, as a note at the head of its card once it exists: one line each, with what it cost */
export declare function noteUseOptions(workflow: Workflow | undefined): Promise<void>;
/** The use stopped before its card: what its options cost is given back */
export declare function refundUseOptions(workflow: Workflow | undefined): Promise<void>;
/** Register a provider of use options: choices offered as a use starts that change only that use and pay their own cost. */
export declare const useOptionsApi: {
    register: typeof registerUseOptions;
};
export {};
