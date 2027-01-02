/*
 * A combat starting (round 0 to 1), on every client: the player who asked (a user setting in the Player settings
 * window) gets Foundry's combat tracker in a window of its own, unless it is already popped out. Only for a combat
 * they are shown (the viewed scene's, or one with no scene).
 */
export const TRACKER_POPOUT_SETTING = "combatTrackerPopout";

export function registerTrackerPopout() {
  game.settings?.register("midi-qol", TRACKER_POPOUT_SETTING as never,
    { name: "midi-qol.TrackerPopout.Name", hint: "midi-qol.TrackerPopout.Hint", scope: "user", config: false, type: Boolean, default: false } as never);
  Hooks.on("updateCombat", (combat: Combat.Implementation, changed: { round?: number }) => {
    if (changed.round !== 1 || (combat.previous?.round ?? 0) !== 0 || !combat.started) return;
    if (game.settings?.get("midi-qol", TRACKER_POPOUT_SETTING as never) !== true) return;
    if (combat.scene && combat.scene !== canvas?.scene) return;
    const tracker = ui.combat as unknown as { popout?: { rendered?: boolean }, renderPopout?(): unknown } | undefined;
    if (!tracker?.popout?.rendered) tracker?.renderPopout?.();
  });
}
