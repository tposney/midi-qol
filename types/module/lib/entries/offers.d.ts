import { type UsageChoices } from "../usage.js";
import { type PromptPools } from "../promptCosts.js";
import type { FoundEntry } from "./types.js";
import { type PromptControlData } from "../../services/promptControls/service.js";
export interface OfferOption {
    key: string;
    label: string;
    img?: string;
    description?: string;
    cost?: string;
    group?: string;
    stacks?: boolean;
    /** The pools it draws on (lib/promptCosts.ts): options that can't all be paid from one pool are one choice */ pools?: PromptPools; /** Shown once it is ticked (the promptControls service) */
    controls?: PromptControlData[];
}
/** An entry's toggle key on its actor: its documents' ids and its id (no dots: a flag key) */
export declare function toggleKey(f: FoundEntry): string;
export declare function togglesOf(actor: Actor.Implementation | undefined): Record<string, boolean>;
export declare function toggleOn(f: FoundEntry): boolean;
export declare function setToggle(actor: Actor.Implementation, key: string, on: boolean): Promise<void>;
/** What an entry is called in a prompt: its label, else its activity's, item's or effect's name */
export declare function entryLabel(f: FoundEntry): string;
/**
 * What a prompt calls an offered entry. An entry a registered rule gives someone's item (their own copy of a feature,
 * whatever it is called) goes by the item's name, with the entry's label after it when the rule has several entries
 * for the item; an item's own entry goes by its label.
 */
export declare function offerName(f: FoundEntry): string;
type Usable = {
    id?: string;
    uuid?: string;
    name?: string;
    img?: string;
    item?: Item.Implementation;
    uses?: {
        max?: number | string | null;
        value?: number;
        spent?: number;
    };
    update?(data: object): Promise<unknown>;
};
/** The activity an entry names (`activity`: by id, identifier or name, on the entry's item; an activity home is its own) */
export declare function entryActivity(f: FoundEntry): Usable | undefined;
/**
 * An entry whose activity has consumption targets is paid through dnd5e before it runs (its resources only: no
 * action, no slot); false if dnd5e refused (not enough left; dnd5e says why). Other entries pay after (spendEntryCost).
 */
export declare function payEntryConsumption(f: FoundEntry, scaling?: number): Promise<boolean>;
/** The scaling values the entry's activity's consumption allows (a wand's charges, a slot's levels); none: it doesn't scale */
export declare const entryScaling: (f: FoundEntry) => UsageChoices | undefined;
/** Scaling choices with the values a rule's `scalingIf` refuses (each tried as `scaling`) shown but not chosen */
export declare function scalingAllowed(choices: UsageChoices | undefined, f: FoundEntry, conditionData: Record<string, unknown>): Promise<UsageChoices | undefined>;
/** entryScaling, less what the rule's `scalingIf` refuses */
export declare const offeredScaling: (f: FoundEntry, conditionData: Record<string, unknown>) => Promise<UsageChoices | undefined>;
type PoolItem = Item.Implementation & {
    identifier?: string;
    system: {
        uses?: {
            value?: number;
            max?: number | string | null;
            spent?: number;
        };
    };
};
export type PoolReceipt = {
    item: PoolItem;
    taken: number;
}[];
/** The entry's `cost`: how much, the actor's items it is paid from (those with uses), what is left in them, its name */
export declare function poolCost(f: FoundEntry): {
    amount: number;
    pools: PoolItem[];
    left: number;
    label: string;
    from: string[];
} | undefined;
/** Pay the entry's `cost` from its pools in order: what was taken (to give back), false when there isn't enough */
export declare function payEntryPools(f: FoundEntry): Promise<PoolReceipt | false>;
export declare function refundEntryPools(receipt: PoolReceipt): Promise<void>;
/** The entry can be paid for */
export declare function costAllows(f: FoundEntry): boolean;
/** costAllows, and an activity that consumes for itself can pay (dnd5e's check) */
export declare function canPay(f: FoundEntry, scaling?: number): Promise<boolean>;
export declare function spendEntryCost(f: FoundEntry): Promise<void>;
export declare function offerOption(f: FoundEntry, key: string): OfferOption;
/**
 * Ask the actor's owner which of `options` to take (keys); none on a time-out, a GM's "none" or a closed dialog.
 * `own`: offered during the actor's own use (the player save time-out), else a reaction (the reaction time-out)
 */
export declare function askOffers(actor: Actor.Implementation, title: string, options: OfferOption[], detail?: string, own?: boolean): Promise<string[]>;
/** What was taken: its keys, and each taken option's control values (promptControls) */
export interface OfferAnswer {
    keys: string[];
    values: Record<string, Record<string, unknown>>;
}
/** The options taken, with the values of their controls */
export declare function askOfferChoices(actor: Actor.Implementation, title: string, options: OfferOption[], detail?: string, own?: boolean): Promise<OfferAnswer>;
export declare const ENTRY_OFFER_REQUEST = "midi-qol.entryOffer";
/**
 * The actor's toggles: key, label, on (MidiQOL.entries.toggles)
 * @param actor the actor whose items in use and applied effects offer the toggles
 */
export declare function listToggles(actor: Actor.Implementation): {
    key: string;
    label: string;
    on: boolean;
}[];
/**
 * The sheet's Toggles and choices control: each toggle entry a checkbox; each standing choice a select; each remembered choice kept or forgotten; saved on the actor
 * @param actor the actor whose toggles and choices are edited
 */
export declare function editToggles(actor: Actor.Implementation): Promise<void>;
export declare function registerEntryOffers(): void;
export {};
