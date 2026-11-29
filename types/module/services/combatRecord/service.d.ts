import { defineService } from "../../api/services.js";
export type RecordKind = "attacked" | "saved" | "damaged" | "healed" | "effectGained" | "effectEnded";
export interface RecordEvent {
    kind: RecordKind;
    round: number;
    turn: number;
    /** Who did it, as the viewer may know it */
    source?: {
        uuid?: string;
        name: string;
    };
    /** What was used */
    item?: string;
    /** damaged / healed */
    amount?: number;
    damageType?: string;
    /** effectGained / effectEnded */
    effect?: string;
    outcome?: "hit" | "miss" | "critical" | "success" | "failure";
}
export interface Knowledge {
    /** The kind, as known ("Orc") */
    name: string;
    /** From hits and misses: its AC is at least / at most this */
    ac?: {
        atLeast?: number;
        atMost?: number;
    };
    saves?: {
        ability: string;
        seen: number;
        succeeded: number;
    }[];
    resists?: string[];
    immune?: string[];
    vulnerable?: string[];
    /** Attacks, spells and features seen used */
    uses?: string[];
    /** Anything else the provider records (Study, a check, what the GM grants) */
    notes?: string[];
}
export interface EventsQuery {
    /** Token document uuid */
    subject: string;
    /** Since the subject's last turn ended, or since a point in its combat */
    since: "lastTurn" | {
        round: number;
        turn: number;
    };
    kinds?: RecordKind[];
    viewer: User.Implementation;
}
export interface KnowledgeQuery {
    /** Token document uuid of the creature */
    subject: string;
    viewer: User.Implementation;
    /** One character's knowledge (an actor uuid), else the viewer's */
    by?: string;
}
export interface CombatRecordProvider {
    events?(query: EventsQuery): RecordEvent[];
    knowledge?(query: KnowledgeQuery): Knowledge | undefined;
}
declare module "../../api/services.js" {
    interface MidiServices {
        combatRecord: CombatRecordProvider;
    }
}
export declare let combatRecordService: ReturnType<typeof defineService<CombatRecordProvider>>;
export declare function defineCombatRecordService(): void;
/** The active provider's events (none without one, or on its failure) */
export declare function recordEvents(query: Omit<EventsQuery, "viewer"> & {
    viewer?: User.Implementation;
}): RecordEvent[];
/** The active provider's knowledge of a creature */
export declare function recordKnowledge(query: Omit<KnowledgeQuery, "viewer"> & {
    viewer?: User.Implementation;
}): Knowledge | undefined;
