import type { TokenOrDocument } from "../../globals.js";
import type { WorkflowOptions } from "../Workflow.js";
import { type RecordFacts, type RecordSet, type StateKey } from "./cardState.js";
import { TokenDocumentSet } from "./tokenDocumentSet.js";
/** The record facts of a token's save */
declare const SAVE_FACTS: readonly ["saveTotal", "saveCover", "saveMode", "saveAttribution"];
export type SaveFacts = Pick<RecordFacts, typeof SAVE_FACTS[number]>;
export declare const RECORD_VALUES: readonly ["otherDamage", "ammunitionDamage", "preSelected"];
/**
 * `value` with only what survives JSON (primitives, arrays and plain objects of them): class instances (an Event, a
 * module's session object) are left out. Undefined if nothing does.
 */
export declare function jsonSafe(value: unknown): unknown;
/** A damageContributions contribution of a use: its key (contributor#n), its message's role and its rolls */
export interface DamageContribution {
    key: string;
    role: string;
    rolls: Roll[];
}
/**
 * The workflow's stored fields: kept in memory, written to its card (lib/cardState.ts) through the card's update cache.
 * The card is read only when the workflow is rebuilt from it (load). Writing undefined forgets the value.
 */
export declare class CardStateStore {
    #private;
    /** `write`: updates by path, queued with the card's next update; `persistRolls`: the card's rolls */
    constructor(write: (updates: Record<string, unknown>) => void, persistRolls: () => void);
    /** What the card holds, for a workflow rebuilt from it (a card with a workflow recorded: fromChatCardUuid): its state, its records' token sets and its rolls */
    load(card: ChatMessage.Implementation): void;
    /** The damage contributions read back from their messages (loadDamageMessages), for the workflow's ledger */
    loadedContributions: DamageContribution[];
    scalar<T>(key: StateKey | "attackRollCount" | "damageRollCount", dflt: T): T;
    setScalar<T>(key: StateKey | "attackRollCount" | "damageRollCount", value: T, storeAs?: (value: T) => unknown): void;
    /** The workflow's tokens in set `field`: the same TokenDocumentSet each time, so changes made in place are written (syncTokenSets) */
    tokenSet(field: RecordSet): TokenDocumentSet;
    setTokenSet(field: RecordSet, tokens: Set<TokenOrDocument> | undefined, store?: boolean): void;
    /**
     * The sets as they are now, written where they differ from what was last written: macros change them in place
     * (`workflow.saves.add(token)`), which no setter sees. Before each card write (Workflow#flushCardWrites).
     */
    syncTokenSets(): void;
    setClass(name: string): void;
    /** The flow the workflow follows: written with the card's next flush */
    setFlow(id: string | undefined): void;
    /** The step the workflow is in: written with the card's next flush */
    setStep(id: string | undefined): void;
    /** The save facts by token uuid */
    saves(): ReadonlyMap<string, SaveFacts>;
    /** Every token's save facts forgotten and cleared from its record (the saves are asked again) */
    clearSaves(): void;
    /** The hits rows: each token's row facts; a token whose row went (a re-rolled attack) has its row cleared */
    setHitRows(rows: [TokenDocument.Implementation, RecordFacts][]): void;
    /** A per-token value on the records for the tokens given, cleared from tokens that had one */
    setRecordValues(field: typeof RECORD_VALUES[number], values: Map<TokenDocument.Implementation, true | number>): void;
    /** The damage tray's matches: the matched tokens flagged in the records, and the state marked as worked out */
    setDamageMatches(kind: "otherDamage" | "ammunitionDamage", matches: TokenDocumentSet | undefined): void;
    /** The workflow's options, stored as `stored` gives them; the pre-selected targets go in the records */
    setWorkflowOptions(options: WorkflowOptions, stored: (options: WorkflowOptions) => WorkflowOptions): void;
    /** A token's facts on the card besides its sets: its save row (UsageCardMessage), the damage tray's detail */
    setRecordFacts(document: TokenDocument.Implementation, facts: RecordFacts): void;
    /** Rolls are written as the card's `message.rolls` */
    roll(key: string): Roll | undefined;
    setRoll(key: string, roll: Roll | undefined): void;
    rolls(key: string): Roll[] | undefined;
    setRolls(key: string, rolls: Roll[] | undefined): void;
}
export {};
