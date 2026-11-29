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
/** The creature's hands: stored (items gone or no longer holdable dropped), else seeded */
export declare function handsOf(actor: Actor.Implementation): Hands;
/** What a set holds: its items, and whether the off hand is taken by a two-handed main weapon */
export declare function heldIn(actor: Actor.Implementation, hands?: Hands, index?: number): {
    main: import("fvtt-types/src/foundry/common/abstract/embedded-collection.mjs").default.GetReturn<Item.Stored<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>, undefined>;
    off: import("fvtt-types/src/foundry/common/abstract/embedded-collection.mjs").default.GetReturn<Item.Stored<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>, undefined>;
    blocked: boolean;
    thrownMain: import("fvtt-types/src/foundry/common/abstract/embedded-collection.mjs").default.GetReturn<Item.Stored<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>, undefined>;
    thrownOff: import("fvtt-types/src/foundry/common/abstract/embedded-collection.mjs").default.GetReturn<Item.Stored<"base" | import("fvtt-types/src/foundry/common/abstract/document.mjs").default.ModuleSubType>, undefined>;
};
/** The ammunition a held weapon uses (dnd5e's last for its attack, else the first that fits) and how much is left */
export declare function ammunitionOf(item: Item.Implementation | null | undefined): {
    name: string;
    quantity: number;
} | undefined;
export declare function saveHands(actor: Actor.Implementation, hands: Hands): Promise<void>;
/**
 * An item put in a hand of a set: a two-handed weapon takes both hands, a shield goes to the off hand, the main hand is
 * filled first; moved, not copied, within the set. Undefined when it can't be held there (an off hand behind a
 * two-handed weapon, an item that isn't a weapon or shield).
 */
export declare function placeInHand(actor: Actor.Implementation, hands: Hands, index: number, hand: number, itemId: string): Hands | undefined;
/** A hand emptied: an off-hand weapon moves to an emptied main hand (a shield stays) */
export declare function clearHand(actor: Actor.Implementation, hands: Hands, index: number, hand: number): Hands;
/** One more (empty) set, up to the most */
export declare function addSet(hands: Hands): Hands;
/** A set removed (not below the fewest); the active one follows */
export declare function removeSet(hands: Hands, index: number): Hands;
/**
 * The mode an attack with this weapon is made in, as it is held: the off hand's weapon off-hand (thrown off-hand when
 * thrown), a versatile main-hand weapon two-handed with the off hand free, one-handed otherwise; undefined when it isn't
 * held (or the mode isn't one the attack offers). `current`: the mode the attack would otherwise use.
 */
export declare function handsAttackMode(actor: Actor.Implementation | null | undefined, item: Item.Implementation | null | undefined, offered: string[], current?: string): string | undefined;
/** Switch to a set: the interaction (its cost in combat); with midi's interactions off, at once and free */
export declare function switchHands(token: TokenDocument.Implementation, index: number): Promise<{
    done: boolean;
    reason?: string;
}>;
/** The next (1) or previous (-1) set */
export declare function cycleHands(token: TokenDocument.Implementation, direction: 1 | -1): Promise<{
    done: boolean;
    reason?: string;
}> | undefined;
export declare function registerHands(): void;
/** A thrown weapon picked up: back in its hand (in combat, the object interaction) */
export declare function pickUpThrown(token: TokenDocument.Implementation, itemId: string): Promise<{
    done: boolean;
}>;
/** Stage 3's watches: thrown weapons leave the hand; a combat's end gives them back (the active GM) */
export declare function watchThrownWeapons(): void;
/** The next / previous set keys: the controlled token's (unbound by default) */
export declare function registerHandsKeys(): void;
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
