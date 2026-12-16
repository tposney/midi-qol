import type { AnyMutableObject } from "fvtt-types/utils";
import type { RollModuleRequest, TokenOrDocument } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import type { PendingSaves } from "./pending.js";
import type { RollRequestContext } from "./types.js";
/** What a module's request needs of the use: the saves it waits for, and what its requests say */
export interface RollModuleUse {
    waits: PendingSaves;
    /** The hook whose roll messages answer: created in a trap's flow, rendered otherwise */
    rollMessageHook: "createChatMessage" | "renderChatMessageHTML";
    /** The use's roll mode in the legacy names the modules take ("roll" = public) */
    rollMode: string;
    /** Players see the DC */
    showDC: boolean;
    workflowId: string | undefined;
    /** The use's card, which the save messages link to */
    cardId: string | undefined;
    /** The save's ability, or a check's associated ability or skill (Epic Rolls' request type) */
    ability: string | undefined;
}
/** A use's description for the roll modules */
export declare function moduleUse(workflow: Workflow): RollModuleUse;
/** One request of a module's batch: every target of a use asks the same roll; the players' and the GM's are sent apart */
export interface RollModuleBatch {
    player: RollModuleRequest[];
    gm: RollModuleRequest[];
    /** save, check, skill or tool */
    rollType: string;
    abilities: string[];
    skills: string[];
    tools: string[];
    dc: number | undefined;
    /** The saves are whispered */
    whisper: boolean;
}
export interface RollModule {
    /** Send the batch (through the GM) */
    dispatch(use: RollModuleUse, batch: RollModuleBatch): void;
    /** Listen for its answers while the request is out (context.listen) */
    listen?(use: RollModuleUse, context: RollRequestContext): void;
    /** Whether a dnd5e roll config is one of its rolls (rollRequests' recognises) */
    recognises(config: object): boolean;
    /** Whether its rolls skip the roll dialog (its own setting) */
    fastForward?(): boolean;
}
/**
 * A target's entry in a module's batch: its token and actor (Monk's TokenBar and Flash Rolls name the token, Epic Rolls
 * the actor) and midi's advantage decision
 * @param target the target that saves
 * @param saveDetails the target's save details; its advantage and disadvantage are sent
 */
export declare function moduleRequest(target: TokenOrDocument, saveDetails: AnyMutableObject): RollModuleRequest;
/** Roll messages answer a chat card (and a Monk's TokenBar request, by any roll of the token): created in a trap's flow, rendered otherwise */
export declare function listenForRollMessages(use: Pick<RollModuleUse, "waits" | "rollMessageHook">, context: RollRequestContext): void;
export declare const monksTokenBar: RollModule & {
    answer(waits: PendingSaves, message: ChatMessage.Implementation, update: ChatMessage.UpdateData): boolean;
};
export declare const flashRolls: RollModule & {
    answer(waits: PendingSaves, data: {
        actorUuid: string;
        roll: Roll.Any;
        total: number;
    }): void;
};
export declare const epicRolls: RollModule;
/** Run as GM (socket monksTokenBarSaves): Monk's TokenBar's requestRoll for the batch */
export declare function monksTokenBarSaves(data: {
    tokenData: Omit<RollModuleRequest, "actorUuid">[];
    request: string;
    silent: boolean;
    showdc: boolean;
    rollMode: string;
    dc?: number;
}): void;
/** Run as GM (socket flashTokenBarSaves): Flash Rolls 5e's requestRoll for the batch */
export declare function flashTokenBarSaves(data: {
    requestType: string;
    rollKey: string;
    actorIds: string[];
    dc: number | undefined;
    advantage: boolean | undefined;
    disadvantage: boolean | undefined;
    skipRollDialog: boolean;
    sendAsRequest: boolean;
    rollMode: string | undefined;
    workflowId: string;
    originMessageId?: string;
}): void;
