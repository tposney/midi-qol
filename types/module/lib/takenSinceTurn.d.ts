export type TakenSinceTurn = Record<string, number>;
export declare function takenSinceTurn(actor: Actor.Implementation | null | undefined): TakenSinceTurn;
/** From midi's dnd5e.preApplyDamage handler: the application's damage by type added to dnd5e's updates */
export declare function addTakenSinceTurn(actor: Actor.Implementation, updates: Record<string, unknown>, options: object): void;
export declare function clearTakenSinceTurn(actor: Actor.Implementation | null | undefined): Promise<void>;
export declare function registerTakenSinceTurn(): void;
