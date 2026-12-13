/**
 * Where CAT and midi do the same thing, only one acts. A CAT feature the GM switched on (off by default) wins and midi's
 * own steps aside, without changing either module's settings:
 * - legendaryActionsPrompt (CAT 0.1.14): CAT asks about legendary actions at turn end; midi's offers stay closed.
 * - soundEffects (a user's): CAT plays the sound of the animation chosen for an item; midi's sounds don't play for it.
 */
export declare const CAT_OWNS: {
    legendaryActions: () => boolean;
    sounds: (itemUuid: string | undefined) => boolean;
};
/** midi's sample items, overlays, sample effects and their CAT macros (a module of its own, recommended) */
export declare const CONTENT_MODULE_ID = "midi-qol-content";
/** CAT's push and pull for midi's forcedMovement service, registered for CAT until CAT registers its own. The sample
 * items' macros and their registration with CAT are the content module's. */
export declare function setupCATIntegration(): void;
