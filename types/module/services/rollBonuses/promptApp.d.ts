import { type BonusPhase } from "./rules.js";
import { type OfferedBonus, type RollBonusQuery } from "./service.js";
import { type PromptResponses } from "../../lib/promptCosts.js";
import { DialogCountdown } from "../../lib/dialogCountdown.js";
import type { IncomingRequest } from "../../lib/requests.js";
import type { Workflow } from "../../Workflow.js";
/** A row of the prompt: a bonus (its candidate), or the prompt's skip */
export interface BonusPromptButton {
    icon: string;
    label: string;
    tooltip?: string;
    key?: string;
    candidate?: OfferedBonus;
    callback?: (dialog: BonusPromptApp, button: BonusPromptButton) => unknown;
}
/** What a bonus prompt provider's `open` is given: the roll, its optional bonuses and midi's handlers */
export interface BonusPromptData {
    actor: Actor.Implementation;
    title: string;
    /** The roll as this user may see it (HTML) */
    content: string;
    currentRoll: Roll;
    rollHTML: string;
    close: () => unknown;
    /** Filled in by the prompt */
    buttons?: Record<string, BonusPromptButton>;
    timeout: number;
    item?: Item;
    candidates: OfferedBonus[];
    onCandidate: (dialog: BonusPromptApp, button: {
        candidate: OfferedBonus;
    }) => Promise<void>;
    /** Asked through the request core: shows the requester's deadline; closes when answered for the player */
    request?: IncomingRequest;
    /** Another part's rows shown after the bonuses (a failed save's reactions) */
    responses?: PromptResponses;
    /** The use whose roll it is (none for a roll outside a use) */
    workflow?: Workflow;
    /** The roll's bonus query and phase, passed to a bonus's configure */
    bonusQuery: RollBonusQuery;
    bonusPhase: BonusPhase;
}
declare const BonusPromptApp_base: import("fvtt-types/src/foundry/client/applications/api/handlebars-application.mjs").default.Mix<typeof import("fvtt-types/src/foundry/client/applications/api/application.mjs").default>;
export declare class BonusPromptApp extends BonusPromptApp_base {
    #private;
    data: BonusPromptData;
    countdown: DialogCountdown;
    rollExpanded: boolean;
    constructor(data: BonusPromptData);
    static PARTS: {
        dialog: {
            id: string;
            classes: string[];
            template: string;
        };
    };
    static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions;
    get title(): string;
    /** A row's handler run (Apply runs each ticked row's) */
    choose(button: BonusPromptButton): Promise<void>;
    close(options?: foundry.applications.api.ApplicationV2.ClosingOptions): Promise<void | this>;
    _prepareContext(options: any): Promise<{
        content: string;
        entries: ({
            checked: boolean;
            standingKey: string;
            standingLabel: string;
            choice: import("./standing.js").StandingChoice;
            id: string;
            label: string;
            controls: string[] | undefined;
            disabled: string | undefined;
            icon: string | undefined;
            img: string | undefined;
            tooltip: string | undefined;
            badges: string[];
            pools: string | undefined;
        } | {
            checked: boolean;
            standingKey?: undefined;
            standingLabel?: undefined;
            choice?: undefined;
            id: string;
            label: string;
            controls: string[] | undefined;
            disabled: string | undefined;
            icon: string | undefined;
            img: string | undefined;
            tooltip: string | undefined;
            badges: string[];
            pools: string | undefined;
        } | {
            checked: boolean | undefined;
            id: string;
            label: string;
            img?: string;
            tooltip?: string;
            badges: string[];
            pools?: string;
            standingKey?: string;
            standingLabel?: string;
            choice?: string;
            choices?: {
                value: string;
                label: string;
            }[];
        })[];
        standingChoices: {
            value: import("./standing.js").StandingChoice;
            label: string;
        }[];
        tabs?: Record<string, import("fvtt-types/src/foundry/client/applications/api/application.mjs").default.Tab>;
    }>;
    _onRender(context: any, options: any): Promise<void>;
    /** Applies the ticked bonuses in the order shown, each through its own handler. */
    applyTicked(): Promise<void>;
}
export {};
