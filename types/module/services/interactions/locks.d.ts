import { type InteractionTarget, type InteractionTargetKind } from "./registry.js";
import { type ConfigPart } from "./configSection.js";
export interface Trap {
    findDC?: number;
    disarmDC?: number;
    /** What it does: an item's uuid (a feature with a save, damage or attack activity), used on whoever sets it off */
    item?: string;
    resets?: boolean;
    /** Dispositions that have found it */
    found?: number[];
    disarmed?: boolean;
    /** The GM's notes: whispered to the GM when it is found or goes off */
    notes?: string;
}
export type LockState = "open" | "closed" | "locked";
/** spiked: wedged shut (iron spikes); it won't open until forced, which pulls the spikes */
export interface LockData {
    lockDC?: number;
    forceDC?: number;
    key?: string;
    broken?: boolean;
    spiked?: boolean;
    state?: LockState;
    trap?: Trap;
    /** Who has tried what (actor uuids by action): with the One attempt rule each gets one try at each */
    tried?: Partial<Record<TriedAction, string[]>>;
}
/** The attempts that are tracked: a roll each, made once per character with the One attempt rule */
export declare const TRIED_ACTIONS: readonly ["pick", "force", "findTrap", "disarm"];
export type TriedAction = typeof TRIED_ACTIONS[number];
/** House rules a module (or the GM's macro) turns on: MidiQOL.interactions.locks.rules.oneAttempt = true. Off: any number of tries */
export declare const lockRules: {
    oneAttempt: boolean;
};
/** The changes that forget the attempts (all, or some actions') */
export declare const clearTried: (actions?: readonly TriedAction[]) => {
    [k: string]: never[];
};
export declare const LOCK_ACTIONS: readonly ["open", "close", "unlock", "lock", "pick", "force", "findTrap", "disarm"];
export type LockAction = typeof LOCK_ACTIONS[number];
type LockText = LockAction | "trapFound" | "trapLabel";
export interface LockableDefinition {
    /** The interaction target kind it is (registerTargetKind) */
    kind: InteractionTargetKind;
    /** The document carrying the record when it isn't the placeable (a chest token's container item: dropped on the map,
     * the item brings its lock and trap); default the placeable */
    source?(target: InteractionTarget): foundry.abstract.Document.Any | undefined;
    /** Whether this document is one (a door, not a plain wall) */
    holds(doc: unknown): boolean;
    /** Its holders on a scene (Search finds their traps) */
    all(scene: Scene.Implementation): InteractionTarget[];
    /** Its own state (a door's ds); default the lock part's `state`, closed when unset */
    state?(target: InteractionTarget): LockState;
    /** The changes that put it in a state (a door's ds); default the lock part's `state` */
    stateChanges?(target: InteractionTarget, state: LockState): Record<string, unknown>;
    /** Top-level fields of its state a player's change may set through the GM ("ds"); its lock and trap parts always may */
    stateFields?: string[];
    /** It sets its own trap off when it opens, however it is opened (doors: the door control too) */
    triggersOnOpen?: boolean;
    /** Whether it is in use (doors: the Doors and object interactions setting) */
    enabled?(): boolean;
    /** Lang keys replacing the generic labels and messages ("Open the door") */
    text?: Partial<Record<LockText, string>>;
    /** Listing order of its interactions (each action below the one before) */
    priority?: number;
}
export declare function lockableFor(prefix: string): LockableDefinition | undefined;
/** The lock holder this document is (its prefix), if any */
export declare function lockableOf(doc: unknown): string | undefined;
/** The holder's lock part, with its trap part as `trap` */
export declare function lockData(def: LockableDefinition, target: unknown): LockData;
export declare function lockState(def: LockableDefinition, target: InteractionTarget): LockState;
/** A holder's state or data changed (the data on its source), by the GM when this user can't (GMAction updateLockable allows only those) */
export declare function updateLockable(prefix: string, target: InteractionTarget, changes: Record<string, unknown>, options?: Record<string, unknown>): Promise<void>;
/** GMAction updateLockable: only a holder's state fields and data */
export declare function gmUpdateLockable(prefix: string, doc: unknown, changes: Record<string, unknown>, options: Record<string, unknown>): Promise<void>;
/** The holder's trap goes off on the creature: its item's activity used on it (a TrapWorkflow, on the GM), once unless it resets */
export declare function triggerTrap(prefix: string, target: InteractionTarget, token: TokenDocument.Implementation | undefined): Promise<void>;
/** GMAction runTrapItem: the trap's item (a copy on midi's trap actor, refreshed when the item changes) used on the creature */
export declare function gmRunTrapItem(itemUuid: string, tokenUuid: string): Promise<void>;
/** A lockable kind: its interactions and its Search contributor. Returns its unregistration */
export declare function registerLockable(prefix: string, def: LockableDefinition): () => void;
/** A holder's config parts (midi's Interactions section): its lock (data-midi-lock) and its trap (data-midi-trap), each
 * with its toggle; saved with the form */
export declare function lockConfigParts(prefix: string, target: unknown): {
    lock: ConfigPart;
    trap: ConfigPart;
} | undefined;
export declare const locksApi: {
    register: typeof registerLockable;
    rules: {
        oneAttempt: boolean;
    };
    clearTried: (prefix: string, target: InteractionTarget, actions?: readonly TriedAction[]) => Promise<void>;
    data: (prefix: string, target: unknown) => LockData | undefined;
    state: (prefix: string, target: InteractionTarget) => LockState | undefined;
    update: typeof updateLockable;
    trigger: typeof triggerTrap;
    configParts: typeof lockConfigParts;
};
export {};
