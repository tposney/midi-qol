import { register } from "./api/services.js";
import { catForcedMovement } from "./services/forcedMovement/service.js";
import { registerWorkflowOptionsSchema } from "./lib/workflowOptionsCodec.js";

/** midi's sample items, overlays, sample effects and their CAT macros (a module of its own, recommended) */
export const CONTENT_MODULE_ID = "midi-qol-content";

/** CAT's push and pull for midi's forcedMovement service, registered for CAT until CAT registers its own. The sample
 * items' macros and their registration with CAT are the content module's. */
export function setupCATIntegration() {
  // workflowOptions.cat: CAT's open store for its passes (workflowUtils.setWorkflowProperty), used by CPR too
  if (game.modules.get("cat")?.active) registerWorkflowOptionsSchema("cat", "json");
  Hooks.once("catReady", () => {
    if (typeof globalThis.cat?.utils?.tokenUtils?.slideToken === "function")
      register("forcedMovement", "cat", catForcedMovement, { label: "CAT", priority: 10, available: () => !!game.modules.get("cat")?.active });
  });
}
