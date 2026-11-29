type Holder = {
    actor: Actor.Implementation;
    items: Item.Implementation[];
    effects: ActiveEffect.Implementation[];
};
/** The actors carrying a copy: world actors, then unlinked tokens with their own copy */
export declare function sampleCopies(): Holder[];
export declare function removeSampleCopies(holders?: Holder[]): Promise<number>;
export declare function setupSampleRetirement(): void;
export {};
