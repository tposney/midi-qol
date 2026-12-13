import { defineService } from "../../api/services.js";
import type { EntryAction, FoundEntry } from "../../lib/entries/types.js";
import type { EventContext } from "../../lib/entries/engine.js";
import type { BonusPhase, OfferedBonus, RollBonusQuery } from "../rollBonuses/service.js";
export type PromptControlType = "number" | "select" | "multi" | "checkbox" | "text";
export type PromptControlValue = string | number | boolean | readonly string[];
export interface PromptControl {
    /** The value's name: `offer.<name>`, `@bonus.inputs.<name>` */
    name: string;
    /** Shown with it */
    label?: string;
    /** A standard control */
    type?: PromptControlType;
    /** A disabled option is shown, not chosen (a spell slot with none left) */
    options?: readonly {
        value: string;
        label: string;
        disabled?: boolean;
    }[];
    /** Its value as first shown */
    default?: PromptControlValue;
    min?: number;
    max?: number;
    /** The contributor's own form (plain HTML; no listeners: `wire` adds them) */
    html?: string;
}
/** An offered entry, asked once per action of it */
export interface EntryControlQuery {
    source: "entry";
    eventId: string;
    entry: FoundEntry["entry"];
    found: FoundEntry;
    action: EntryAction;
    context: EventContext;
    conditionData: Record<string, unknown>;
}
/** An optional bonus in the bonus prompt; asked again as the prompt re-renders (a reroll's new roll) */
export interface BonusControlQuery {
    source: "bonus";
    candidate: OfferedBonus;
    query: RollBonusQuery;
    phase: BonusPhase;
    roll: Roll;
    /** The values set so far (on a re-render): a control shows them */
    values: Record<string, unknown>;
}
export type PromptControlQuery = EntryControlQuery | BonusControlQuery;
export interface PromptControlContributor {
    controls(query: PromptControlQuery): PromptControl[] | undefined | Promise<PromptControl[] | undefined>;
    /** Its own form's value, from its element (where the dialog is) */
    read?(name: string, element: HTMLElement): unknown;
    /** Its own form's listeners, when the dialog renders (a picker kept to its max) */
    wire?(element: HTMLElement): void;
}
/** A control as the dialog gets it: which contributor reads it ("" for the row's own) */
export interface PromptControlData extends PromptControl {
    contributor: string;
}
declare module "../../api/services.js" {
    interface MidiServices {
        promptControls: PromptControlContributor;
    }
}
export declare let promptControlsService: ReturnType<typeof defineService<PromptControlContributor>>;
/** The controls every contributor gives an offered entry (each of its actions asked) */
export declare function entryControlsFor(query: Omit<EntryControlQuery, "action" | "source">): Promise<PromptControlData[]>;
/** The controls every contributor gives an optional bonus */
export declare function bonusControlsFor(query: Omit<BonusControlQuery, "source">): Promise<PromptControlData[]>;
/** A control in a prompt's row: its label and form, showing `value` (else its default) */
export declare function promptControlHTML(control: PromptControlData, value?: unknown): string;
/** One control's value (`element`: its .midi-qol-offer-control) */
export declare function readPromptControl(element: HTMLElement): unknown;
/** The values of the controls in `element` */
export declare function readPromptControls(element: HTMLElement): Record<string, unknown>;
/** Wire the contributors' own forms in a rendered dialog (each contributor once) */
export declare function wirePromptControls(root: HTMLElement): void;
export declare function definePromptControlsService(): void;
