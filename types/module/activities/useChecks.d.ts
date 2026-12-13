import { MidiActivity } from "./midiActivity.js";
import { ActivityUseConfiguration, RollDialogConfig, RollMessageConfig } from "../../globals.js";
import { Workflow } from "../Workflow.js";
export declare function setupCanSeeSense(activity: MidiActivity, usage: {
    workflow?: Workflow;
}): Promise<void>;
export declare function preTargetingChecks(activity: MidiActivity, usage: ActivityUseConfiguration, dialog: RollDialogConfig, message: RollMessageConfig, optionsConfig?: any): Promise<boolean>;
export declare function preChatChecks(activity: MidiActivity, usage: ActivityUseConfiguration, dialog: RollDialogConfig, message: RollMessageConfig, optionsConfig?: any): Promise<boolean>;
export interface EconomyCheckOptions {
    checkReaction?: boolean;
    checkAoO?: boolean;
    checkBonusAction?: boolean;
}
/**
 * A warning the user making the use answers (Enforce actions: warn), listed among the player waits: yes goes on. No
 * deadline; a GM answering from the player list goes on (a warning, not a refusal); closed, the use is cancelled
 */
export declare function confirmUse(actor: Actor.Implementation | null | undefined, title: string, content: string): Promise<boolean>;
/**
 * The use's reaction (an attack outside its turn is an opportunity attack) and bonus action against the economy's
 * policy: enforce refuses, warn asks. Classifies the use (workflow.AoO, itemUsesReaction, itemUsesBonusAction) for the
 * charge after the card. False: the use stops.
 */
export declare function economyChecks(activity: MidiActivity, usage: ActivityUseConfiguration, options: EconomyCheckOptions): Promise<boolean>;
export declare function postChatCardChecks(activity: MidiActivity, usage: ActivityUseConfiguration, dialog: RollDialogConfig, message: RollMessageConfig, optionsConfig?: any): Promise<boolean>;
