import type { QueueSaveRollOptions, SaveDetails, SelectOptions, TokenOrDocument } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import { MIDI_ROLL_ADAPTERS } from "./ids.js";
import type { AdapterAnswer, RollAdapter, RollMode, RollRequest, RollTarget } from "./types.js";
export { MIDI_ROLL_ADAPTERS };
/** What midi's adapters read of a target in a use: the workflow's own request */
export declare const midiTarget: (target: RollTarget) => QueueSaveRollOptions;
/** A request's target id for a creature: its token's uuid, else its actor's */
export declare function saveTargetId(creature: TokenOrDocument | Actor.Implementation): string;
/**
 * A creature as a request's target: who rolls it and the adapter its setting names (rollSettingsFor, or the caller's)
 * @param creature its token, or an actor
 * @param who the user who rolls it (none: midi's automatic roll) and the adapter that asks
 * @param mode midi's advantage decision
 * @param options what midi's own adapters need (`midi`)
 */
export declare function rollTargetFor(creature: TokenOrDocument | Actor.Implementation, who: {
    player?: User | null;
    adapter?: string;
}, mode?: RollMode, options?: Record<string, unknown>): RollTarget;
/** What a caller with no workflow adds to the player's ask (`target.options.ask`): a contest's card note, an effect's name */
export interface PlayerAsk {
    saveDetails?: Partial<SaveDetails>;
    displayOptions?: Record<string, unknown>;
    effectName?: string;
}
/**
 * A concentration check asked from dnd5e's concentration card, with no workflow: rolled as midi's settings say for
 * its creature (rollRequests: the player's dialog, the card itself, a module that can roll it); otherwise the owner is
 * asked when connected, else the GM rolls it (with the dialog for autoDialog)
 * @param actor the concentrating creature
 * @param token its token, when the card names one
 * @param dc the check's DC
 * @param card the card asking for it, which the chat-card adapter waits on
 */
export declare function requestConcentrationCheck(actor: Actor.Implementation, token: TokenDocument.Implementation | undefined, dc: number, card: ChatMessage.Implementation): Promise<import("./types.js").RollResult[]>;
/** midi rolls it: on the owner's or a GM's client (auto, autoDialog), or here; the workflow's automatic roll */
export declare function workflowAutoRoll(workflow: Workflow): (target: RollTarget) => Promise<AdapterAnswer>;
/** midi's own adapters, by id: another module that claims some targets can hand others to one of these */
export declare const midiRollAdapters: Record<string, RollAdapter>;
export declare function registerMidiRollAdapters(): void;
/**
 * A save setting's choices (playerRollSaves, rollNPCSaves, rollNPCLinkedSaves): midi's own, then each registered
 * adapter; one that can't answer (its module not active) is listed but can't be chosen.
 * @param own midi's own choices
 * @param notAvailable the text added to an adapter that can't answer
 */
export declare function withRollAdapters(own: SelectOptions, notAvailable: string): SelectOptions;
/** The adapter a save setting's value names, if it names one */
export declare const settingAdapter: (setting: string) => string | undefined;
/**
 * Who rolls a creature's save or check, and the adapter midi's settings name to ask for it (a module's adapter may
 * claim it first; none: midi's automatic roll). The setting is the players', or the GM's for a linked or an unlinked
 * NPC. `simulate` turns off the roll modules and the GM's prompt.
 * @param target the creature: its token, or an actor (a linked one's setting)
 * @param simulate a simulated roll
 */
export declare function rollSettingsFor(target: TokenOrDocument | Actor.Implementation, simulate: boolean): {
    player: User | undefined;
    showRollDialog: boolean;
    GMprompt: string;
    adapter: string | undefined;
};
/**
 * Who asks a creature for an action save, a contest side or a rule's save by another creature: the module adapter its
 * save setting names when that one takes the request, else `player`'s dialog (none: midi rolls it)
 */
export declare function askerFor(creature: TokenOrDocument | Actor.Implementation, player: User | undefined, request: Omit<RollRequest, "targets">): {
    player?: User;
    adapter?: string;
};
/** The save settings that name an adapter that can't answer: the setting's key and the adapter */
export declare function unavailableSettingAdapters(settings: Record<string, string>): {
    key: string;
    adapter: string;
    label: string;
}[];
