/** midi's own kinds */
export type CoreBudgetKindId = "action" | "bonus" | "reaction";
/** A budget kind: midi's own, or one a module registered */
export type BudgetKindId = CoreBudgetKindId | (string & {});
/** What a module gives to add a budget kind */
export interface BudgetKindDefinition {
    /** A short id: its stamp and its flags are named after it */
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
    /** A window is open: the kind was spent, or a counter set, and its window hasn't ended */
    open: boolean;
    /** The window's counters (the turn window's attacksLeft, leveledSpell...) */
    counters: WindowCounters;
    /** Attacks granted on the window (Flurry of Blows, the Light property's extra attack) */
    grants: WindowGrant[];
}
/** `count` attacks granted on a kind's window, usable by attacks `filter` allows, each spending `spends` (none: already paid) */
export interface WindowGrant {
    filter: string;
    spends?: BudgetKindId;
    count: number;
}
type ActorRef = Actor.Implementation | TokenDocument.Implementation | null | undefined;
/** One of the actor's `flags.midi-qol.actions` values (budgets: reactionsMax, attacksMax...) */
export declare function actionFlag(actor: Actor.Implementation, name: string): unknown;
/** Is the kind tracked for this actor */
export declare function isTracked(ref: ActorRef, kindId: BudgetKindId): boolean;
/**
 * A rest gives every window back (dnd5e.preRestCompleted): its count goes in dnd5e's own rest update, so the rest a
 * caller awaits includes it, and nothing is written to a combatant that may be gone by then
 */
export declare function noteRest(actor: Actor.Implementation, updateData: Record<string, unknown>): void;
/** The actor's windows as stored on each of its combatants (for undo): the combatant's uuid to its stamps */
export type LedgerSnapshot = Record<string, Record<string, unknown>>;
export declare function ledgerSnapshot(actor: Actor.Implementation | null | undefined): LedgerSnapshot;
/** The windows put back as they were snapshotted (an undo): a combatant snapshotted with none has its windows removed */
export declare function restoreLedger(snapshot: LedgerSnapshot | undefined): Promise<void>;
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
 * The reaction and bonus action pre hooks may cancel (they get the marker as it would be). Nothing outside a combat.
 * @param ref the actor, or a token for its actor
 * @param kindId the budget kind's id
 * @param options `count`: how many are spent (default 1); `counters`: the window's counters to set; `grants`: the
 * window's granted attacks, in place of those it has
 */
export declare function spend(ref: ActorRef, kindId: BudgetKindId, options?: {
    count?: number;
    counters?: WindowCounters;
    grants?: WindowGrant[];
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
 * The reaction and bonus action status toggles (token HUD, toggleStatusEffect): on spends one, whatever the enforce
 * setting, off closes the window. Nothing to mark outside a combat (false). Undefined (left to core) for other statuses.
 */
export declare function toggleBudgetStatus(actor: Actor.Implementation, statusId: string, active: boolean | undefined): Promise<boolean | undefined>;
/** The markers shown for a creature (token icons, its combat tracker row): its spent reaction and bonus action */
export declare function markerIcons(actor: Actor.Implementation | null | undefined): {
    img: string;
    name: string;
}[];
/** Each marker's status and whether it is spent; undefined for a creature in no running combat, where there is nothing to mark */
export declare function markerStates(actor: Actor.Implementation | null | undefined): {
    status: string;
    spent: boolean | undefined;
}[];
/**
 * `flags.midi-qol.actions.<name>` as the markers' changes used to set them (reactionsUsed, reaction...), read from the
 * ledger when asked for: hidden from copies of the flags, and deprecated for MidiQOL.economy.budget.
 */
export declare function defineLegacyActionFlags(actor: Actor.Implementation): void;
/**
 * `midi-qol.economyChanged` ({ actor, kind, combatant }) on every client when a window is written; the token's markers
 * redrawn then and when the combat moves on (a window ends with no write; core redraws the tracker at both). A marker effect made directly (a macro, a module)
 * is counted on the ledger in its place.
 */
export declare function setupLedgerEvents(): void;
export {};
