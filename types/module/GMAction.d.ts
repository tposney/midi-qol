import { type IncomingRequest } from "./lib/requests.js";
import { DamageDescriptionObject, Workflow } from "./Workflow.js";
import { DamageApplicationOptions, DamageDescription, DamageListEntry, DamageModDisplay, SaveDetails } from "../globals.js";
export declare let socketlibSocket: any;
export declare let setupSocket: () => void;
/**
 * midi's socket for other modules and macros (`MidiQOL.socket()`): socketlib's calls, with executeAsGM sent to midi's choice
 * of GM (preferred GM, then a GM on the caller's scene). Nothing is checked here: a check in the caller's client can be
 * bypassed, so any restriction belongs in the handler on the receiving side.
 */
export declare class SaferSocket {
    #private;
    constructor(socketlibSocket: any);
    executeAsGM(handler: any, ...args: any[]): Promise<any>;
    executeAsUser(handler: any, userId: any, ...args: any[]): any;
    executeForAllGMs(handler: any, ...args: any[]): any;
    executeForOtherGMs(handler: any, ...args: any[]): any;
    /** The name this method had (it called a method socketlib doesn't have) */
    executeForOtherGMS(handler: any, ...args: any[]): any;
    executeForEveryone(handler: any, ...args: any[]): any;
    executeForOthers(handler: any, ...args: any[]): any;
    executeForUsers(handler: any, recipients: any, ...args: any[]): any;
}
export declare function cancelWorkflow(data: {
    workflowId: string;
    itemCardUuid: string;
}): Promise<void>;
/** A GM action (unTimedExecuteAsGM) told which user asked for it (`data.playerId`) */
export declare function timedExecuteAsGM(toDo: string, data: any): Promise<any>;
export declare function preferredActiveGM(): User | null;
/** Run a GM action on a GM's client (a Foundry query): the preferred GM on the caller's scene, the caller if a GM there, a GM there, the preferred GM, else the active GM */
export declare function unTimedExecuteAsGM(toDo: string, ...args: unknown[]): Promise<any>;
/** A document to write: Foundry's own, seen as only what is used here */
type Writable = {
    isOwner: boolean;
    uuid: string | null;
    update(data: object): Promise<unknown>;
};
type Holder = {
    isOwner: boolean;
    uuid: string | null;
    deleteEmbeddedDocuments(type: string, ids: string[]): Promise<unknown>;
    getEmbeddedCollection(type: string): unknown;
};
/** A document updated by this user when it may, else by a GM (lib/gmWriteFence: which documents and fields) */
export declare function updateDocument(document: Writable, updates: Record<string, unknown>): Promise<unknown>;
/** Embedded documents deleted by this user when it may, else by a GM */
export declare function deleteDocuments(parent: Holder, type: string, ids: string[]): Promise<unknown>;
export declare function initGMActionSetup(): void;
/**
 * A roll made for a player by someone else (rollAbility's forUserId): the player sees it as they would have seen their own
 * roll in that mode, so a private or self roll is whispered to them too; a blind or public one is left as it is.
 */
export declare function whisperRollToPlayer(message: ChatMessage.Implementation): void;
/** A mode picked in the hub's inbox: set on each roll as dnd5e's roll dialog sets its button's (_finalizeConfig), after
 * dnd5e computed one from advantage and disadvantage (applyKeybindings); dnd5e keeps a mode already set */
export declare function registerInboxRollMode(): void;
/** The request type a player's client answers with its roll dialog (rollAbility with the request) */
export declare const SAVE_REQUEST = "midi-qol.save";
/** An action save's roll (the player confirms using their action, then rolls) */
export declare const ACTION_SAVE_REQUEST = "midi-qol.actionSave";
/** An ActivityOverTime use on its owner's client */
export declare const ACTIVITY_OVERTIME_REQUEST = "midi-qol.activityOverTime";
export declare function rollAbility(data: {
    saveDetails: SaveDetails;
    displayOptions?: {
        fastForward?: boolean;
        chatMessage?: boolean;
        rollMode?: string;
        showTargetDC?: boolean;
        /** Rolled for this player by someone else: shown to them as their own roll would have been */
        forUserId?: string;
        /** Rolled for another player's creature with no GM connected: nobody here may answer its prompts */
        unattended?: boolean;
        /** Already picked in the hub's inbox (an action save): rolled with that mode, as the dialog's button */
        inboxMode?: "normal" | "advantage" | "disadvantage";
    };
}, request?: IncomingRequest): Promise<unknown>;
interface ReverseDamageCardData {
    damageList: SerializedDamageListEntry[];
    autoApplyDamage: string;
    chatCardUuid?: string;
    charName: string;
    actorId: string;
    actorUuid?: string;
    forceApply: boolean;
    updateOptions: any;
}
/** What a client sends (the names may be missing: the GM's card falls back) */
type ReverseDamageCardRequest = Omit<ReverseDamageCardData, "charName" | "actorId" | "actorUuid" | "chatCardUuid" | "forceApply"> & {
    charName?: string | null;
    actorId?: string | null;
    actorUuid?: string | null;
    chatCardUuid?: string | null;
    forceApply?: boolean;
};
/**
 * The damage applied and its card made, by the GM (asked of the GM from a player's client; none when it would do
 * nothing, so no query is sent); the cards' uuids
 */
export declare function requestReverseDamageCard(data: ReverseDamageCardRequest, workflow?: Workflow): Promise<string[]>;
export interface DamageListContextEntry {
    isCharacter: boolean;
    isNpc: boolean;
    actorUuid: string;
    targetUuid: string;
    displayUuid: string;
    tokenId?: string;
    tokenImg: string;
    tokenVideoSrc?: string;
    hpDamage: number;
    abshpDamage: number;
    tempDamage: number;
    totalDamage: number;
    rawTotalDamage?: number;
    halfDamage: number;
    doubleDamage: number;
    playerViewTotalDamage: number;
    absDamage: number;
    tokenName: string;
    dmgSign: string;
    damageItem: DamageListEntry;
    oldVitality?: number;
    newVitality?: number;
    vitalityIncrease?: boolean;
    tempHpIncrease?: boolean;
    hpChanged?: boolean;
    tempHpChanged?: boolean;
    vitalityChanged?: boolean;
    tempMaxChanged?: boolean;
    noChange?: boolean;
    buttonId: string;
    iconPrefix: string;
    tooltip?: string;
    isHealing: boolean;
    absRawTotalDamage: number;
    absPlayerViewTotalDamage: number;
    vitalityDamage?: number;
    absVitalityDamage?: number;
    vitalityDamageIsHealing?: boolean;
}
/**
 * The modification labels for one calculated damage entry: what applied (`active`), and a trait the target has that
 * was ignored or downgraded (in `potential`, dnd5e 6.1, but not `active`).
 */
export declare function damageDetailMods(di: DamageDescription, options?: DamageApplicationOptions): string[];
/** The card tooltip's per-entry display data, taken from the CALCULATED damage detail. */
export declare function buildDamageMods(damageDetail?: DamageDescription[], options?: DamageApplicationOptions): DamageModDisplay[];
export declare let processUndoDamageCard: (message: ChatMessage.Implementation, html: HTMLElement, _data: unknown) => boolean;
/**
 * An action save on the player's client: confirm using the action, then roll. Asked through the request core
 * (ACTION_SAVE_REQUEST): its dialog closes when the request is answered for the player (a GM, the time-out), and a
 * confirmation after that is dropped.
 */
export declare function rollActionSave(data: {
    actorUuid: string;
    effectName: string;
    saveDetails: SaveDetails;
    displayOptions: object;
}, request?: IncomingRequest): Promise<unknown>;
type SerializedDamageOptions = Omit<DamageApplicationOptions, "downgrade" | "ignore"> & {
    downgrade?: true | string[];
    ignore?: true | {
        immunity: true | string[];
        resistance: true | string[];
        vulnerability: true | string[];
        modification: true | string[];
        superSaver?: true | string[];
        semiSuperSaver?: true | string[];
        saved?: true | string[];
        DR?: string[];
    };
};
export interface SerializedDamageListEntry extends Omit<DamageListEntry, "options" | "calculatedDamages" | "damages" | "damageDetail" | "rawDamageDetail" | "calcDamageOptions" | "damageDetails" | "healingAdjustedTotalDamage"> {
    calculatedDamages: DamageDescriptionObject[];
    damages: DamageDescriptionObject[];
    options: SerializedDamageOptions;
}
/** Older cards: midi's names for the record, per-category copies, and damageDetail the raw list */
interface LegacySerializedDamageListEntry extends Omit<SerializedDamageListEntry, "calculatedDamages" | "damages" | "options"> {
    damageDetail: DamageDescriptionObject[];
    rawDamageDetail?: DamageDescriptionObject[];
    calcDamageOptions: SerializedDamageOptions;
    damageDetails?: Record<string, DamageDescriptionObject[]>;
}
/**
 * The members of a damage-list entry stored on `flags.midi-qol.undoDamage` (narrower than the socket payload), for
 * both the projection and its types: a member not listed is a compile error. To store another field, add it here.
 */
declare const PERSISTED_UNDO_FIELDS: readonly ["actorUuid", "targetUuid", "wasHit", "oldHP", "newHP", "oldTempHP", "newTempHP", "oldTempMax", "newTempMax", "oldVitality", "newVitality", "oldVitalitySpent", "newVitalitySpent", "oldDeathFailures", "newDeathFailures", "hpDamage"];
/** `flags.midi-qol.damageRecord`, written on damage cards for a later format change; not read (each entry's format is detected) */
export declare const DAMAGE_RECORD_VERSION = 3;
/** Members carried verbatim; those below need their encoding changed and are handled explicitly. */
type PersistedUndoFields = Pick<DamageListEntry, typeof PERSISTED_UNDO_FIELDS[number]>;
/**
 * The decisions taken when the damage was applied, which the card needs beyond its entries to be drawn from data.
 * Stored, so a later settings change doesn't restyle an old card.
 */
export interface DamageCardOptions {
    /** Players are shown the card, through the player view */
    playerView: boolean;
    doHits: boolean;
    autoApplyDamage: string;
    forceApply: boolean;
    showNPC: boolean;
    playerButtons?: boolean;
}
/**
 * What is written to `flags.midi-qol.undoDamage`: the target's calculated damage (what was applied), its options and
 * HP before and after. Its raw damage is one of the card's `flags.midi-qol.rawDamage` lists (`rawIndex`), stored once.
 */
export interface PersistedUndoEntry extends PersistedUndoFields {
    calculatedDamages: DamageDescriptionObject[];
    rawIndex: number;
    options: SerializedDamageOptions;
    updateOptions: any;
}
/** An entry on an older card: the raw list, with the tooltip's labels and totals beside it */
interface LegacyPersistedUndoEntry extends Omit<PersistedUndoEntry, "calculatedDamages" | "rawIndex" | "options"> {
    damageDetail: DamageDescriptionObject[];
    rawDamageDetail?: DamageDescriptionObject[];
    calcDamageOptions: SerializedDamageOptions;
    damageMods?: DamageModDisplay[];
    totalDamage?: number;
    rawTotalDamage?: number;
}
/** What a card's `flags.midi-qol.undoDamage` holds, by when it was written */
export type StoredUndoEntry = PersistedUndoEntry | LegacyPersistedUndoEntry | LegacySerializedDamageListEntry;
/** A stored entry with its Sets and DamageDescriptions rehydrated, and the figures worked out from them. */
export type RecoveredUndoEntry = Omit<PersistedUndoEntry, "calculatedDamages" | "options" | "rawIndex"> & {
    calculatedDamages: DamageDescription[];
    damages: DamageDescription[];
    options: DamageListEntry["options"];
    /** Older cards */
    damageMods?: DamageModDisplay[];
    totalDamage: number;
    rawTotalDamage: number;
};
/** For storage on the card: the socket serialiser's output, less what the flag doesn't need (never re-encoded). */
export declare function prepareDamageListForFlag(damageList: DamageListEntry[]): {
    undoDamage: PersistedUndoEntry[];
    rawDamage: DamageDescriptionObject[][];
};
/** Build a damage card's context from the message. Shared by card creation and the sub-type render. */
export declare function buildDamageCardContext(message: ChatMessage.Implementation, card: DamageCardOptions, asPlayer: boolean): Promise<{
    damageApplied: string;
    damageWasApplied: boolean;
    damageList: DamageListContextEntry[];
    needsButtonAll: boolean;
    showNPC: boolean;
    playerButtons?: boolean;
}>;
/** A use's damage as applied: the entries of its damage cards (shown or hidden), found from its usage card */
export declare function useDamageList(useCardId: string): RecoveredUndoEntry[];
export declare function prepareDamageListToJSON(damageList: DamageListEntry[]): SerializedDamageListEntry[];
export {};
