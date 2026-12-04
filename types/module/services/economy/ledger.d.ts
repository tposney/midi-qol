/** midi's own kinds */
export type CoreBudgetKindId = "action" | "bonus" | "reaction";
/** A budget kind: midi's own, or one a module registered */
export type BudgetKindId = CoreBudgetKindId | (string & {});
/** What a module gives to add a budget kind */
export interface BudgetKindDefinition {
    /** A short id: its window effect's id is made from it, its flags are named after it */
    id: string;
    label: string;
    img?: string;
    /** The budget when the actor has no `<id>Max` flag (default 1) */
    max?: number;
    /** Tracked for this actor (default: always) */
    tracked?: (actor: Actor.Implementation) => boolean;
}
/**
 * Adds a budget kind (MidiQOL.economy.registerKind); returns its removal
 * @param definition the kind's id, label, image, default budget and which actors it is tracked for
 */
export declare function registerBudgetKind(definition: BudgetKindDefinition): () => void;
/**
 * Every budget kind: midi's three, then the registered ones; given an actor, whether each is tracked for it
 * @param ref an actor, or a token for its actor
 */
export declare function budgetKinds(ref?: ActorRef): {
    id: BudgetKindId;
    label: string;
    img?: string;
    core: boolean;
    tracked?: boolean;
}[];
/** A window's counters besides its count: `flags.midi-qol.actions.<name>` (attacksLeft, leveledSpell, objectInteraction) */
export type WindowCounters = Record<string, number | boolean>;
export interface BudgetState {
    used: number;
    max: number;
    /** used >= max */
    exhausted: boolean;
    /** The window effect, while one is open */
    window?: ActiveEffect.Implementation;
    /** The window's counters (the turn window's attacksLeft, leveledSpell...) */
    counters: WindowCounters;
}
type ActorRef = Actor.Implementation | TokenDocument.Implementation | null | undefined;
/** One of the actor's `flags.midi-qol.actions` values (budgets: reactionsMax, attacksMax...) */
export declare function actionFlag(actor: Actor.Implementation, name: string): unknown;
/** Is the kind tracked for this actor */
export declare function isTracked(ref: ActorRef, kindId: BudgetKindId): boolean;
/** The kind whose window `effect` is, if it is one */
export declare function windowKind(effect: ActiveEffect.Implementation): BudgetKindId | undefined;
/**
 * A kind's budget for an actor (or a token's actor)
 * @param ref the actor, or a token for its actor
 * @param kindId the budget kind's id
 */
export declare function budget(ref: ActorRef, kindId: BudgetKindId): BudgetState;
/**
 * The ledger for an actor or token: each budget kind's state (MidiQOL.economy.ledger)
 * @param ref the actor, or a token for its actor
 */
export declare function ledger(ref: ActorRef): Record<CoreBudgetKindId, BudgetState> & Record<string, BudgetState>;
/**
 * Spends a kind (MidiQOL.economy.spend): opens the window or raises its count; `count` 0 only sets `counters`.
 * The reaction and bonus action pre hooks may cancel (they get the window as it will be).
 * @param ref the actor, or a token for its actor
 * @param kindId the budget kind's id
 * @param options `count`: how many are spent (default 1); `counters`: the window's counters to set
 */
export declare function spend(ref: ActorRef, kindId: BudgetKindId, options?: {
    count?: number;
    counters?: WindowCounters;
}): Promise<void>;
/**
 * Give one back (MidiQOL.economy.refund; a use undone): the count lowered, the window closed at none
 * @param ref the actor, or a token for its actor
 * @param kindId the budget kind's id
 */
export declare function refund(ref: ActorRef, kindId: BudgetKindId): Promise<void>;
/**
 * Close the kind's window (MidiQOL.economy.reset): a rest, or setReactionUsed(actor, false)
 * @param ref the actor, or a token for its actor
 * @param kindId the budget kind's id
 */
export declare function reset(ref: ActorRef, kindId: BudgetKindId): Promise<void>;
/**
 * Fires `midi-qol.economyChanged` ({ actor, kind, effect, change }) on every client whatever wrote the window; a write
 * not through the ledger is warned about on the client that made it.
 */
export declare function setupLedgerEvents(): void;
/**
 * Routes the reaction and bonus action status toggles through the ledger: on spends, off closes the window.
 * Undefined (left to core) for other statuses or an untracked kind.
 */
export declare function toggleBudgetStatus(actor: Actor.Implementation, statusId: string, active: boolean | undefined): Promise<boolean | undefined>;
export {};
