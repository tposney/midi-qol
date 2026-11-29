/** An item that is an option chosen as a use starts (a Metamagic feature): the hub doesn't list it as a use */
export declare function isCastingOption(item: Item.Implementation | null | undefined): boolean;
/** The hub's hint on a spell cast with an action: an option the caster can pay for makes it a bonus action (Quickened) */
export declare function bonusActionHint(item: Item.Implementation | null | undefined, activation: string): string | undefined;
export declare function registerCastingOffers(): void;
