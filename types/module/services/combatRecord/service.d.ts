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
export interface CombatRecordProvider {
    events?(query: EventsQuery): RecordEvent[];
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
