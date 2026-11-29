import { type WorldTarget } from "./worldTarget.js";
export interface ObjectProfile {
    name?: string;
    ac: number;
    hp: {
        value?: number;
        max: number;
    };
    /** Damage threshold: a hit dealing less does nothing */
    dt?: number;
    /** Damage modification (dnd5e's traits.dm): one amount for the chosen types ("all": every damage type), as the
     * config saves it; by type ({ slashing: -5 }); or as text ("-5": all damage; "slashing: -5, piercing: -3") */
    dm?: DamageModification | Record<string, number> | string;
    di?: string[];
    dr?: string[];
    dv?: string[];
    /** At 0 HP: open (a lock holder: open, lock broken), destroy (deleted), none */
    onZero?: "open" | "destroy" | "none";
    /** false: never attackable, whatever its kind's default */
    attackable?: boolean;
    /** A preset (2024 DMG, Breaking Objects): the material gives the AC, the size the hit points; "custom": ac and hp */
    material?: ObjectMaterial | "custom";
    size?: ObjectSize;
}
/** 2024 DMG Object Armor Class by material */
export declare const OBJECT_MATERIALS: {
    readonly cloth: 11;
    readonly glass: 13;
    readonly wood: 15;
    readonly stone: 17;
    readonly iron: 19;
    readonly mithral: 21;
    readonly adamantine: 23;
};
export type ObjectMaterial = keyof typeof OBJECT_MATERIALS;
/** 2024 DMG Object Hit Points by size, fragile or resilient */
export declare const OBJECT_SIZES: {
    readonly tinyFragile: 2;
    readonly tinyResilient: 5;
    readonly smallFragile: 3;
    readonly smallResilient: 10;
    readonly mediumFragile: 4;
    readonly mediumResilient: 18;
    readonly largeFragile: 5;
    readonly largeResilient: 27;
};
export type ObjectSize = keyof typeof OBJECT_SIZES;
export interface DamageModification {
    types?: string[];
    amount?: number;
}
export interface ObjectDefaults {
    applies(doc: WorldTarget): boolean;
    profile(doc: WorldTarget): ObjectProfile;
}
export declare function registerObjectDefaults(id: string, definition: ObjectDefaults): () => void;
/** Its object profile: its kind's default under its own flag; none when it isn't attackable */
export declare function objectProfile(ref: unknown): ObjectProfile | undefined;
/** "slashing: -5, piercing: -3" as damage modification by type */
export declare function parseModification(text: string, allTypes?: string[]): Record<string, number>;
/** Damage modification in any of its forms as an amount by damage type ("all" or no types chosen: every type) */
export declare function modificationByType(dm: ObjectProfile["dm"], allTypes: string[]): Record<string, number>;
/** Whether a use may target objects: its target affects objects, or it is an attack, weapon or spell (the rule, on by
 * default: any attack may target an object; user, 2026-11-29) */
export declare function useTargetsObjects(activity: {
    type?: string;
    target?: {
        affects?: {
            type?: string;
        };
    };
} | undefined): boolean;
export declare const isObjectStandIn: (token: unknown) => boolean;
export declare const standInObject: (token: TokenDocument.Implementation) => WorldTarget | undefined;
/** GMAction objectStandIn: the placeable's stand-in, made if needed (only for an attackable placeable) */
export declare function gmObjectStandIn(uuid: string, from?: {
    x: number;
    y: number;
}): Promise<string | undefined>;
/** The stand-in a use by this user adds to its targets: its world target's, when the use may target objects */
export declare function useStandIn(activity: {
    type?: string;
    target?: {
        affects?: {
            type?: string;
        };
    };
} | undefined, subject?: TokenDocument.Implementation): Promise<TokenDocument.Implementation | undefined>;
export declare function sweepStandIns(delay?: number): void;
export declare function setupObjects(): void;
export declare const objectsApi: {
    profile: typeof objectProfile;
    registerDefaults: typeof registerObjectDefaults;
    isStandIn: (token: unknown) => boolean;
    standInObject: (token: TokenDocument.Implementation) => WorldTarget | undefined;
    targetsObjects: typeof useTargetsObjects;
};
