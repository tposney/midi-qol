import type { RollProcessConfig } from "../../globals.js";
/** The cover waiting for this actor's Dexterity save (the latest use's, if several wait) */
export declare function pendingSaveCover(actor: Actor.Implementation | null | undefined): number | undefined;
/**
 * A Dexterity save a use waits for: its cover is the use's, in dnd5e's own cover part. Called from midi's save
 * wrapper's own preRoll handler, registered as the roll starts, so it runs after every module's preRollSavingThrow
 * hook (Simple Cover's sets the cover too)
 */
export declare function coverTheSave(config: RollProcessConfig): void;
export declare function setupSaveCover(): void;
