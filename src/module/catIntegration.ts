import { register } from "./api/services.js";
import { catForcedMovement } from "./services/forcedMovement/service.js";
import { registerWorkflowOptionsSchema } from "./lib/workflowOptionsCodec.js";
import { safeGetGameSetting } from "./settings.js";

/**
 * Where CAT and midi do the same thing, only one acts. A CAT feature the GM switched on (off by default) wins and midi's
 * own steps aside, without changing either module's settings:
 * - legendaryActionsPrompt (CAT 0.1.14): CAT asks about legendary actions at turn end; midi's offers stay closed.
 * - soundEffects (a user's): CAT plays the sound of the animation chosen for an item; midi's sounds don't play for it.
 */
export const CAT_OWNS = {
  legendaryActions: () => catSettingOn("legendaryActionsPrompt"),
  sounds: (itemUuid: string | undefined) => catSettingOn("soundEffects") && !!itemUuid && catAnimationSound(fromUuidSync(itemUuid, { strict: false }))
};

/** Whether CAT has a sound for the item: its chosen animation's sound or impact sound */
function catAnimationSound(item: unknown): boolean {
  if (!(item instanceof Item)) return false;
  const cat = globalThis.cat;
  const chosen = cat?.utils.automationUtils.getConfigValue?.(item, "animation") as { source?: string, identifier?: string } | undefined;
  const animations = cat?.lib?.constants?.animations;
  if (!chosen?.source || !chosen.identifier || !animations?.getAnimationConfig) return false;
  return ["sound", "impactSound"].some(key => !!animations.getAnimationConfig!(item, chosen.source!, chosen.identifier!, key));
}

function catSettingOn(key: string): boolean {
  return !!game.modules.get("cat")?.active && safeGetGameSetting("cat", key) === true;
}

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
