import { defineService } from "../../api/services.js";
export interface SaveOutcomeQuery {
    total: number;
    dc: number;
    /** A natural 20 / 1 on the roll */
    critical: boolean;
    fumble: boolean;
    actor?: Actor.Implementation;
    /** The creature saving and the use asking, when a use's save is judged (not for a save rolled on its own) */
    target?: TokenDocument.Implementation;
    workflow?: unknown;
}
export interface SaveOutcomeAnswer {
    success: boolean;
    /**
     * What the save lets through of damage a save halves: "super" none on a success, half on a failure (Evasion);
     * "semi" none on a success, all on a failure
     */
    saver?: "super" | "semi";
}
export interface SaveOutcomeContributor {
    usesCriticals?: boolean;
    for(query: SaveOutcomeQuery): SaveOutcomeAnswer | undefined;
}
export interface AttackOutcomeQuery {
    total: number;
    ac: number;
    critical: boolean;
    /** The attack's targets (one target: a margin rule applies) */
    targetCount: number;
    workflow?: unknown;
}
export interface AttackOutcomeContributor {
    for(query: AttackOutcomeQuery): {
        critical: boolean;
        key: string;
        label: string;
    } | undefined;
}
declare module "../../api/services.js" {
    interface MidiServices {
        saveOutcome: SaveOutcomeContributor;
        attackOutcome: AttackOutcomeContributor;
    }
}
export declare let saveOutcomeService: ReturnType<typeof defineService<SaveOutcomeContributor>>;
export declare let attackOutcomeService: ReturnType<typeof defineService<AttackOutcomeContributor>>;
export declare function defineOutcomeServices(): void;
/** A contributor's answer on the save, if one gives one */
export declare function saveOutcomeAnswer(query: SaveOutcomeQuery): SaveOutcomeAnswer | undefined;
/** A contributor's answer on whether the save succeeded, if one gives one */
export declare const saveOutcomeOverride: (query: SaveOutcomeQuery) => boolean | undefined;
/** The save's outcome: a contributor's answer, else total >= DC */
export declare function saveSucceeded(query: SaveOutcomeQuery): boolean;
/** A natural 20 or 1 on a save matters to an available contributor */
export declare const saveCriticalsCount: () => boolean;
/** A contributor's verdict on a hit's critical, if one gives one */
export declare function attackCritical(query: AttackOutcomeQuery): {
    critical: boolean;
    key: string;
    label: string;
} | undefined;
