import { type HPRange } from "./knowledgeRanges.js";
export interface Knowledge {
    /** The kind, as known ("Orc") */
    name: string;
    /** From hits and misses: its AC is at least / at most this */
    ac?: {
        atLeast?: number;
        atMost?: number;
    };
    /** From kills: its HP is at least / at most this */
    hp?: {
        atLeast: number;
        atMost: number;
        kills: number;
    };
    saves?: {
        ability: string;
        seen: number;
        succeeded: number;
    }[];
    resists?: string[];
    immune?: string[];
    vulnerable?: string[];
    conditionImmune?: string[];
    /** Attacks, spells and features seen used */
    uses?: string[];
    /** Anything else recorded (what the GM grants) */
    notes?: string[];
}
export interface KindRecord {
    name: string;
    atLeast?: number;
    atMost?: number;
    hp?: HPRange;
    saves: Record<string, {
        seen: number;
        succeeded: number;
    }>;
    resists: string[];
    immune: string[];
    vulnerable: string[];
    conditionImmune?: string[];
    uses: string[];
    notes?: string[];
}
/** What is known about the creature of `tokenUuid`, as this user may know it */
export declare function creatureKnowledge(tokenUuid: string): Knowledge | undefined;
/**
 * Whether a damage trait is the creature's own: in its own data, or given by a lasting effect of its own (an item's
 * passive effect), not by a temporary one. Unknown data (another system's): taken as its own.
 */
export declare function ownTrait(actor: Actor.Implementation, trait: "di" | "dr" | "dv", type: string): boolean;
/** For midi's tools and tests: the stored records, and records merged in (the active GM) */
export declare const knowledgeStore: {
    ownTrait: typeof ownTrait;
    records: () => Record<string, KindRecord>;
    kindName: (tokenUuid: string) => string | undefined;
    merge(records: Record<string, KindRecord | null>): Promise<void>;
};
export declare function registerCreatureKnowledge(): void;
