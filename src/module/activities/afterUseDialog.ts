import { MODULE_ID } from "../../midi-qol.js";
import type { Activity, ActivityUseConfiguration, RollMessageConfig } from "../../globals.js";
import { activityPolicy, onActivityTypeAdopted } from "./activityPrototype.js";
import { economyChecks } from "./useChecks.js";
import type { MidiActivity } from "./midiActivity.js";
import { applyUseOptions, refundUseOptions, renderUseOptions } from "../services/useOptions/registry.js";

/*
 * midi's work after dnd5e's usage dialog, before anything is consumed. dnd5e's use awaits Activity#consume right after
 * the dialog and scaling, on the use's own item copy, and the card uses the activity it consumed for; so what depends on
 * the player's choices runs there: the chosen use options are applied and paid, then the bonus action and reaction
 * checks (deferred by prepareUse). A refusal ends the use (consume returns false) before any cost is spent (the
 * options' costs refunded).
 */

type AfterDialogConfig = ActivityUseConfiguration & { midiAfterDialog?: boolean, midiStopUse?: boolean };
type ItemCopy = Item.Implementation & { system: { activities: { get(id: string): Activity | undefined } } };

/** The use's activity once the dialog is answered: the copy's checks; false stops the use */
async function afterUseDialog(activity: MidiActivity, usageConfig: AfterDialogConfig, item: ItemCopy): Promise<boolean> {
  const workflow = usageConfig.workflow;
  if (!workflow) return true;
  const actor = activity.actor as Actor.Implementation | undefined;
  if (actor && !await applyUseOptions({ activity, item, actor, workflow, usageConfig })) return false;
  const deferred = workflow.deferredEconomy;
  if (!deferred) return true;
  workflow.deferredEconomy = undefined;
  if (await economyChecks(activity, deferred.usage, deferred.options)) return true;
  await refundUseOptions(workflow);
  return false;
}

export function installAfterUseDialog() {
  onActivityTypeAdopted(type => {
    if (activityPolicy(type).useRestart === false) return;
    // dnd5e's use awaits consume right after the dialog and scaling, on the use's item copy; false ends the use
    // (MIXED: a refused use never reaches dnd5e's consume)
    globalThis.libWrapper.register(MODULE_ID, `CONFIG.DND5E.activityTypes.${type}.documentClass.prototype.consume`,
      async function (this: MidiActivity, wrapped: (...args: unknown[]) => Promise<unknown>, usageConfig: AfterDialogConfig, messageConfig: RollMessageConfig) {
        // Once, for the use's own call: a type that inherits another's method is wrapped twice, and the other calls
        // (dnd5e's Consume Resource button, midi's spends) carry no workflow
        if (!usageConfig?.workflow || usageConfig.midiAfterDialog) return wrapped(usageConfig, messageConfig);
        usageConfig.midiAfterDialog = true;
        if (!await afterUseDialog(this, usageConfig, this.item as ItemCopy)) {
          usageConfig.midiStopUse = true;
          return false;
        }
        return wrapped(usageConfig, messageConfig);
      }, "MIXED");
  });
  Hooks.on("renderActivityUsageDialog", (app: Parameters<typeof renderUseOptions>[0]) => renderUseOptions(app));
}

/** dnd5e.preActivityConsumption: a use the checks after the dialog refused stops here, before any cost */
export function stoppedAfterDialog(usageConfig: ActivityUseConfiguration): boolean {
  return !!(usageConfig as AfterDialogConfig).midiStopUse;
}
