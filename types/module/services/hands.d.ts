/** A set: its main hand and off hand (item ids) */
export type HandSet = [string | null, string | null];
export interface Hands {
    sets: HandSet[];
    active: number;
    /** Weapons thrown and not yet picked up (item ids): out of hand, their slot waits for them */
    thrown?: string[];
}
export declare const MIN_SETS = 2;
export declare const MAX_SETS = 4;
export declare const MAIN = 0;
export declare const OFF = 1;
export declare const isShield: (item: Item.Implementation | null | undefined) => boolean;
/** What a hand can hold: a weapon (not the unarmed strike) or a shield */
export declare const wieldable: (item: Item.Implementation | null | undefined) => boolean;
export declare const isTwoHanded: (item: Item.Implementation | null | undefined) => boolean;
/** The sets a creature starts with, from what it has */
export declare function seedHands(actor: Actor.Implementation): Hands;
/**
 * The creature's hands: stored (items gone or no longer holdable dropped), else seeded
 * @param actor the creature
 */
export declare function handsOf(actor: Actor.Implementation): Hands;
/**
 * What a set holds: its items, and whether the off hand is taken by a two-handed main weapon
 * @param actor the creature
 * @param hands its hands (default: as stored)
 * @param index the set (default: the active one)
 */
export declare function heldIn(actor: Actor.Implementation, hands?: Hands, index?: number): {
    main: import("fvtt-types/src/foundry/common/abstract/embedded-collection.mjs").default.GetReturn<Item.Stored<import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "weapon" | "equipment" | "consumable" | "tool" | "loot" | "renown" | "race" | "background" | "class" | "subclass" | "spell" | "feat" | "container" | "backpack" | "facility">, undefined>;
    off: import("fvtt-types/src/foundry/common/abstract/embedded-collection.mjs").default.GetReturn<Item.Stored<import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "weapon" | "equipment" | "consumable" | "tool" | "loot" | "renown" | "race" | "background" | "class" | "subclass" | "spell" | "feat" | "container" | "backpack" | "facility">, undefined>;
    blocked: boolean;
    thrownMain: import("fvtt-types/src/foundry/common/abstract/embedded-collection.mjs").default.GetReturn<Item.Stored<import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "weapon" | "equipment" | "consumable" | "tool" | "loot" | "renown" | "race" | "background" | "class" | "subclass" | "spell" | "feat" | "container" | "backpack" | "facility">, undefined>;
    thrownOff: import("fvtt-types/src/foundry/common/abstract/embedded-collection.mjs").default.GetReturn<Item.Stored<import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType | "weapon" | "equipment" | "consumable" | "tool" | "loot" | "renown" | "race" | "background" | "class" | "subclass" | "spell" | "feat" | "container" | "backpack" | "facility">, undefined>;
};
/**
 * The ammunition a held weapon uses (dnd5e's last for its attack, else the first that fits) and how much is left
 * @param item the weapon; undefined unless it uses ammunition
 */
export declare function ammunitionOf(item: Item.Implementation | null | undefined): {
    name: string;
    quantity: number;
} | undefined;
export declare function saveHands(actor: Actor.Implementation, hands: Hands): Promise<void>;
/**
 * An item put in a hand of a set: a two-handed weapon takes both hands, a shield goes to the off hand, the main hand is
 * filled first; moved, not copied, within the set. Undefined when it can't be held there (an off hand behind a
 * two-handed weapon, an item that isn't a weapon or shield).
 * @param actor the creature whose item it is
 * @param hands the hands as they are (not changed: a copy is returned)
 * @param index the set
 * @param hand the hand asked for: MAIN (0) or OFF (1)
 * @param itemId the item's id
 */
export declare function placeInHand(actor: Actor.Implementation, hands: Hands, index: number, hand: number, itemId: string): Hands | undefined;
/**
 * A hand emptied: an off-hand weapon moves to an emptied main hand (a shield stays)
 * @param actor the creature whose hands they are
 * @param hands the hands as they are (not changed: a copy is returned)
 * @param index the set
 * @param hand the hand emptied: MAIN (0) or OFF (1)
 */
export declare function clearHand(actor: Actor.Implementation, hands: Hands, index: number, hand: number): Hands;
/** One more (empty) set, up to the most */
export declare function addSet(hands: Hands): Hands;
/** A set removed (not below the fewest); the active one follows */
export declare function removeSet(hands: Hands, index: number): Hands;
/**
 * The mode an attack with this weapon is made in, as it is held: the off hand's weapon off-hand (thrown off-hand when
 * thrown), a versatile main-hand weapon two-handed with the off hand free, one-handed otherwise; undefined when it isn't
 * held (or the mode isn't one the attack offers). `current`: the mode the attack would otherwise use.
 * @param actor the attacker
 * @param item the weapon attacked with
 * @param offered the modes the attack offers
 * @param current the mode the attack would otherwise use; a thrown one stays thrown
 */
export declare function handsAttackMode(actor: Actor.Implementation | null | undefined, item: Item.Implementation | null | undefined, offered: string[], current?: string): string | undefined;
/**
 * Switch to a set: the generic action (its cost in combat); with midi's generic actions or Free object interaction off, at
 * once and free
 * @param token the creature's token
 * @param index the set switched to
 */
export declare function switchHands(token: TokenDocument.Implementation, index: number): Promise<{
    done: boolean;
    reason?: string;
}>;
/**
 * The next (1) or previous (-1) set
 * @param token the creature's token
 * @param direction 1 for the next set, -1 for the previous
 */
export declare function cycleHands(token: TokenDocument.Implementation, direction: 1 | -1): Promise<{
    done: boolean;
    reason?: string;
}> | undefined;
export declare function registerHands(): void;
/**
 * A thrown weapon picked up: back in its hand (in combat, the object interaction)
 * @param token the creature's token
 * @param itemId the thrown weapon's id
 */
export declare function pickUpThrown(token: TokenDocument.Implementation, itemId: string): Promise<{
    done: boolean;
}>;
/** Thrown weapons leave the hand; a combat's end gives them back (the active GM) */
export declare function watchThrownWeapons(): void;
/** The next / previous set keys: the controlled token's (unbound by default) */
export declare function registerHandsKeys(): void;
/** A creature's weapon sets (main hand and off hand): read, switch, cycle, place and clear them, and thrown weapons picked up. */
export declare const handsApi: {
    get: typeof handsOf;
    held: typeof heldIn;
    ammunition: typeof ammunitionOf;
    pickUp: typeof pickUpThrown;
    attackMode: typeof handsAttackMode;
    switch: typeof switchHands;
    cycle: typeof cycleHands;
    place: typeof placeInHand;
    clear: typeof clearHand;
    save: typeof saveHands;
};
