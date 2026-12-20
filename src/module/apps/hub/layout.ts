/*
 * The hub's layouts, per user (the Turn HUD window): normal, compact or tablet; its size (a percentage scaling all of
 * it); and keys (off by default): while the hub runs, 1-9 and 0 use the bar's buttons and Shift+1-9 open its tabs, in
 * place of the hotbar's number keys.
 */

import { hudChanged } from "../../services/turnModel/hud.js";

export const LAYOUT_SETTING = "hubLayout";
export const KEYS_SETTING = "hubKeys";
export const AROUND_SETTING = "hubAroundMe";
export const TURN_CARD_SETTING = "hubTurnCard";
export const TRACKER_POPOUT_SETTING = "combatTrackerPopout";
export const SCALE_SETTING = "hubScale";
export const INBOX_SETTING = "hubInbox";
export const INBOX_PULSE_SETTING = "hubInboxPulse";
export const COLLAPSED_SETTING = "hubCollapsed";
const LAYOUTS = ["normal", "compact", "tablet"] as const;

/** A hub setting (shown in midi's Turn HUD window, not Foundry's list): its name and hint `midi-qol.<label>.Name/Hint` */
export function hubSetting(key: string, label: string, type: StringConstructor | NumberConstructor | BooleanConstructor, value: unknown, extra: Record<string, unknown> = {}) {
  game.settings?.register("midi-qol", key as never, { name: `midi-qol.${label}.Name`, hint: `midi-qol.${label}.Hint`, scope: "user", config: false, type, default: value, ...extra } as never);
}
const redraw = { onChange: () => void hudChanged() };

export function registerLayoutSettings() {
  hubSetting(LAYOUT_SETTING, "HubLayout", String, "normal", { choices: Object.fromEntries(LAYOUTS.map(l => [l, `midi-qol.HubLayout.${l}`])), ...redraw });
  hubSetting(SCALE_SETTING, "HubScale", Number, 110, { range: { min: 80, max: 150, step: 5 }, ...redraw });
  // The table's choice (the GM's), not each player's
  hubSetting(AROUND_SETTING, "HubAround", Boolean, false, { scope: "world", ...redraw });
  // Each player's own: Foundry's combat tracker popped out as a combat they can see starts
  hubSetting(TRACKER_POPOUT_SETTING, "TrackerPopout", Boolean, false);
  hubSetting(TURN_CARD_SETTING, "HubTurnCard", Boolean, false);
  hubSetting(KEYS_SETTING, "HubKeys", Boolean, false, redraw);
  hubSetting(INBOX_SETTING, "HubInbox", Boolean, false);
  hubSetting(INBOX_PULSE_SETTING, "HubInboxPulse", Boolean, true, redraw);
  // Hidden to a tab (its header's button, the tab or the keybinding)
  hubSetting(COLLAPSED_SETTING, "HubCollapsed", Boolean, false, redraw);
}

const layout = () => String(game.settings?.get("midi-qol", LAYOUT_SETTING as never) ?? "normal");
export const keysOn = () => game.settings?.get("midi-qol", KEYS_SETTING as never) === true;
/** The hub's size as a factor (the setting is a percentage) */
export const hubScale = () => scale();
const scale = () => {
  const percent = Number(game.settings?.get("midi-qol", SCALE_SETTING as never));
  return Number.isFinite(percent) && percent >= 50 && percent <= 200 ? percent / 100 : 1.1;
};

const barButtons = (element: HTMLElement) => Array.from(element.querySelectorAll<HTMLElement>(".midi-hub-bar .midi-hub-use"));
const tabs = (element: HTMLElement) => Array.from(element.querySelectorAll<HTMLElement>(".midi-hub-tabs .midi-hub-tab"));

/** The layout's class, and the keyed buttons numbered */
export function applyLayout(element: HTMLElement) {
  for (const l of LAYOUTS) element.classList.toggle(`midi-hub-layout-${l}`, layout() === l);
  // Its size: the CSS zooms the docked hub (or the hub window's content) by it
  element.style.setProperty("--midi-hub-zoom", String(scale()));
  // Its tooltips too: Foundry draws them outside the hub (#tooltip), with the hub's class (data-tooltip-class)
  document.documentElement.style.setProperty("--midi-hub-zoom", String(scale()));
  const keys = keysOn();
  element.classList.toggle("midi-hub-keys", keys);
  barButtons(element).forEach((button, index) => {
    if (keys && index < 10) button.dataset.key = String((index + 1) % 10);
    else delete button.dataset.key;
  });
}

/** Saves and other roll requests are answered in the hub instead of their dialogs (a user setting, off by default) */
export const inboxOn = () => game.settings?.get("midi-qol", INBOX_SETTING as never) === true;
/** The hub's border pulses while a request waits in it (a user setting, on by default) */
export const inboxPulseOn = () => game.settings?.get("midi-qol", INBOX_PULSE_SETTING as never) === true;

/** The hub is hidden to a tab (a user setting) */
export const collapsedOn = () => game.settings?.get("midi-qol", COLLAPSED_SETTING as never) === true;

/** The turn card is shown (a user setting, off by default) */
export const turnCardOn = () => game.settings?.get("midi-qol", TURN_CARD_SETTING as never) === true;
/** The Around me tab is shown (the table's setting, off by default) */
export const aroundMeOn = () => game.settings?.get("midi-qol", AROUND_SETTING as never) === true;

/**
 * A combat starting (round 0 to 1), on every client: the player who asked gets Foundry's combat tracker in a window of
 * its own, unless it is already popped out. Only for a combat they are shown (the viewed scene's, or one with no scene).
 */
export function setupTrackerPopout() {
  Hooks.on("updateCombat", (combat: Combat.Implementation, changed: { round?: number }) => {
    if (changed.round !== 1 || (combat.previous?.round ?? 0) !== 0 || !combat.started) return;
    if (game.settings?.get("midi-qol", TRACKER_POPOUT_SETTING as never) !== true) return;
    if (combat.scene && combat.scene !== canvas?.scene) return;
    const tracker = ui.combat as unknown as { popout?: { rendered?: boolean }, renderPopout?(): unknown } | undefined;
    if (!tracker?.popout?.rendered) tracker?.renderPopout?.();
  });
}
