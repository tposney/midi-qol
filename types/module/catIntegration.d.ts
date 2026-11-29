/** midi's sample items, overlays, sample effects and their CAT macros (a module of its own, recommended) */
export declare const CONTENT_MODULE_ID = "midi-qol-content";
/** CAT's push and pull for midi's forcedMovement service, registered for CAT until CAT registers its own. The sample
 * items' macros and their registration with CAT are the content module's. */
export declare function setupCATIntegration(): void;
