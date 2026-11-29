import { i18n } from "../../midi-qol.js";
import { safeGetGameSetting } from "../settings.js";
import { asyncHooksCallAll } from "../utils.js";
import { Activity } from "../../globals.js";
import { isAfterCast, isSpellRunning } from "../lib/afterCast.js";

//@ts-expect-error
const ActivityChoiceDialog = dnd5e.applications?.activity?.ActivityChoiceDialog;

// create()'s list, reused by _prepareContext so the prune hook fires once per use
const pendingChoices = new WeakMap();

/** dnd5e's context for one choice; `uses` from dnd5e 6.1 */
type ActivityChoiceContext = { id: string, name: string, img: string, sort: number, uses?: { value: number, max: number } | null,
  /** Used after its spell is cast (lib/afterCast); `running`: the spell is running */
  afterCast?: boolean, running?: boolean };

export class MidiActivityChoiceDialog extends ActivityChoiceDialog {
  declare _prepareActivityContext: (activity: Activity) => ActivityChoiceContext;
  declare element: HTMLElement;

  /** The item's usable activities after midi's filter and the `midi-qol.itemUseActivitySelect` prune hook, as dnd5e's
   *  choice contexts, sorted. The dialog and the item-use entry points both decide from this. */
  static async getActivities(item: Item.Implementation) {
    // @ts-expect-error no dnd5e types — item.system.activities / item.flags.dnd5e aren't typed
    const all = [...item.system.activities];
    const activities = all
      .filter(a => a.canUse !== false && !a.isRider && !a.midiProperties?.automationOnly && !a.inProgress)
      // dnd5e's own context (6.1 adds the activity's uses); it reads nothing from the dialog
      .map(a => {
        const context = this.prototype._prepareActivityContext(a);
        return isAfterCast(a) ? { ...context, afterCast: true, running: isSpellRunning(item) } : context;
      })
      // After-cast activities last (their spell not running: greyed below "After casting")
      .sort((a, b) => Number(!!a.afterCast) - Number(!!b.afterCast) || a.sort - b.sort);
    await asyncHooksCallAll("midi-qol.itemUseActivitySelect", { activities, item });
    return activities;
  }

  /** The activity to use: null when none survives (skip the item), the only one without a dialog unless
   *  chooseActivity, else the one picked (null if dismissed). */
  static async create(item: Item.Implementation, { chooseActivity, ...options }: { chooseActivity?: boolean } & Record<string, unknown> = {}) {
    const activities = await this.getActivities(item);
    if (activities.length === 0) return null;
    // @ts-expect-error no dnd5e types
    if (activities.length === 1 && !chooseActivity) return item.system.activities.get(activities[0].id);
    pendingChoices.set(item, activities);
    return super.create(item, options);
  }

  // For the linter only
  get item() { return super.item };

  async _prepareContext(options) {
    let controlHint;
    if ( safeGetGameSetting("dnd5e", "controlHints") ) {
      controlHint = i18n("DND5E.Controls.Activity.FastForwardHint");
      controlHint = controlHint.replace(
        "<left-click>",
        `<img src="systems/dnd5e/icons/svg/mouse-left.svg" alt="${i18n("DND5E.Controls.LeftClick")}">`
      );
    }
    // Recomputed only when the dialog wasn't opened through create()
    const activities = pendingChoices.get(this.item) ?? await MidiActivityChoiceDialog.getActivities(this.item);
    return {
      ...await super._prepareContext(options),
      controlHint,
      activities
    };
  }

  /** After-cast activities: a divider before them, greyed while their spell isn't running (still usable) */
  async _onRender(context: { activities?: ActivityChoiceContext[] }, options: object) {
    await super._onRender(context, options);
    const after = (context.activities ?? []).filter(a => a.afterCast);
    if (!after.length) return;
    const element = this.element;
    after.forEach((a, index) => {
      const li = element.querySelector(`[data-activity-id="${a.id}"]`)?.closest("li");
      if (!li) return;
      if (!a.running) li.classList.add("midi-qol-after-cast-idle");
      if (index === 0) li.insertAdjacentHTML("beforebegin", `<li class="midi-qol-after-cast-divider">${i18n("midi-qol.AfterCast.Divider")}</li>`);
    });
  }
}
