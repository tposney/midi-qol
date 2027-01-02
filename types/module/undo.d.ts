import { type LedgerSnapshot } from "./services/economy/ledger.js";
import { UndoData, Workflow } from "./Workflow.js";
export declare let undoDataQueue: UndoData[];
interface UndoDataDirect {
    id: string;
    userId: string;
    userName: string;
    itemName: string;
    itemUuid: string;
    actorUuid: string;
    actorName: string;
    isReaction: boolean;
    tokendocUuid?: string;
    chatCardUuids?: string[];
    templateUuids?: string[];
    sequencerUuid?: string;
    itemCardUuid?: string;
    targets?: {
        actorUuid: string;
        tokenUuid: string;
    }[];
}
export declare function queueUndoDataDirect(undoDataDef: UndoDataDirect): void;
export declare function _queueUndoDataDirect(undoDataDef: UndoDataDirect): void;
/** Starts the workflow's undo entry. */
export declare function saveUndoData(workflow: Workflow): Promise<boolean>;
export declare function createTargetData(tokenUuid: string | null): {
    tokenUuid: string;
    actorUuid: string;
    actorData: Actor.Source | undefined;
    tokenData: TokenDocument.Source | undefined;
    ledger: LedgerSnapshot;
} | undefined;
/** Snapshots the workflow's actor and token. */
export declare function startUndoWorkflow(undoData: UndoData): boolean;
/**
 * Record messages a use produced that aren't linked to its card (another module's rolls, a re-posted card), on its undo
 * entry (`id`, the workflow's id; none: the most recent entry). Messages linked to the card are found when undoing.
 */
export declare function addUndoChatCards(data: {
    id?: string;
    chatCardUuids: string[];
}): void;
/**
 * Records the targets after preamble complete, as uuids only: an entry's snapshots can run to megabytes, so the GM's
 * client looks the documents up itself.
 */
export declare function saveTargetsUndoData(workflow: Workflow): Promise<any>;
/**
 * A message for the most recent undo entry to remove (API). Messages linked to the use's card need not be added.
 * @param message the chat message, or a promise of it
 */
export declare function addUndoChatMessage(message: ChatMessage.Implementation): Promise<void>;
/** Log this client's undo queue and the byte sizes of it and the started-uses queue (the queue is kept on the GM's client). */
export declare function showUndoQueue(): void;
/** This client's undo queue, most recent use first; filled only on the GM's client. */
export declare function getUndoQueue(): UndoData[];
export declare function queueUndoData(data: UndoData): boolean;
export declare function addQueueEntry(queue: UndoData[], data: UndoData): void;
/** Undo the most recent use on the GM's client, with any reactions recorded after it; resolves to false when the queue is empty. */
export declare function undoMostRecentWorkflow(): Promise<any>;
/**
 * Drop the most recent use's undo entry without undoing it (reaction entries after it are dropped too); resolves to the
 * entry, or false when the queue is empty.
 */
export declare function removeMostRecentWorkflow(): Promise<any>;
export declare function undoTillWorkflow(workflowId: string, undoTarget: boolean, removeWorkflow?: boolean): Promise<boolean>;
export declare function _undoMostRecentWorkflow(): Promise<false | void>;
/**
 * The hub's Undo (on the GM's client, where the queue is): the caller's most recent use, only when it is the most recent
 * use of all (undo is a stack: an older use would undo everyone's newer ones first). A player needs Players may undo
 * their last use. Returns a reason when refused.
 */
export declare function _undoLastUseOf(this: {
    socketdata?: {
        userId?: string;
    };
} | void): Promise<true | string>;
export declare function _removeMostRecentWorkflow(): Promise<false | UndoData | undefined>;
export declare function getRemoveUndoEffects(effectsData: ActiveEffect.Source[], actor: Actor.Implementation): string[];
export declare function undoWorkflow(undoData?: UndoData): Promise<void>;
export {};
