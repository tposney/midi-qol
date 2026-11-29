import { i18n } from "../../midi-qol.js";
import { setUserSetting, userSettingValue } from "../lib/userSettings.js";
import { AROUND_SETTING, KEYS_SETTING, LAYOUT_SETTING, SCALE_SETTING, TRACKER_POPOUT_SETTING, TURN_CARD_SETTING } from "./hub/layout.js";
import { CLICK_TO_ATTACK_SETTING, clickToAttackAllowed } from "../services/clickToAttack/service.js";
import { REMINDERS_SETTING } from "./hub/reminders.js";
import {
  HUD_ROLES, PLAYER_ROLES, cycleHud, hudApi, hudChoice, hudChoices, hudProvider, playerChoice, setHudChoice, tableChoice,
  type HudProvider, type HudRole, type HudSettings, type HudTool
} from "../services/turnModel/hud.js";

/*
 * The Player settings window (Configure Settings: midi-qol, Player settings; also the switcher and
 * MidiQOL.hud.openSettings()): midi's settings that are each player's own, in groups by what they are about, with the
 * HUDs. A player sees and sets their own; a GM their own, and any player's from the list at the top. The settings of
 * midi's hub show only while midi's hub is that player's combat HUD (the turn checklist only while it is not: the hub
 * shows the turn itself).
 *
 * M7b: the HUDs, one choice per player. Their combat HUD ("Table default" follows the GM's); the party and turn
 * order HUDs, the table's (the same on every client: the GM chooses them here or in midi's config, players see them).
 * Then the settings of the HUDs in use, as each described them when it registered (tabs of registered settings drawn as
 * Foundry's settings form draws them, world settings only for the GM; a module's tabs shown once, a tab with roles only
 * while one of them uses that module), its tools, its credit. Saved as they change. Opened from Configure Settings
 * (midi-qol: Turn HUD), midi's config, the switcher, or MidiQOL.hud.openSettings().
 */

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;
export type SettingConfig = { namespace: string, key: string, scope: string, name?: string, hint?: string, type?: unknown, choices?: Record<string, string>,
  range?: { min?: number, max?: number, step?: number }, default?: unknown, input?: unknown };

/** The GM's picker of the players shown beside their own settings */
const USERS_FIELD = "midi-qol-hud.users";
const BASE_WIDTH = 660;
const COLUMN_WIDTH = 210;

/** A role's choice field's name */
const choiceName = (role: HudRole) => `midi-qol-hud.${role}`;

/** A form field for a registered setting, as core's SettingsConfig builds one */
export function fieldFor(setting: SettingConfig) {
  const fields = foundry.data.fields;
  let field: foundry.data.fields.DataField.Any;
  if (setting.type instanceof fields.DataField) field = setting.type as foundry.data.fields.DataField.Any;
  else if (setting.type === Boolean) field = new fields.BooleanField({ initial: Boolean(setting.default ?? false) });
  else if (setting.type === Number) field = new fields.NumberField({ required: true, choices: setting.choices, initial: setting.default as number,
    min: setting.range?.min, max: setting.range?.max, step: setting.range?.step });
  else field = new fields.StringField({ required: true, choices: setting.choices });
  Object.assign(field, { name: `${setting.namespace}.${setting.key}`, label: i18n(setting.name ?? setting.key), hint: i18n(setting.hint ?? "") });
  return field;
}

export function settingConfig(key: string): SettingConfig | undefined {
  return game.settings?.settings.get(key as never) as SettingConfig | undefined;
}

/** A setting the user may change here: registered, and world settings only for the GM; for another user (the GM), not
 * a client setting (kept in that user's browser) */
export function editable(setting: SettingConfig | undefined, userId: string = game.userId ?? ""): setting is SettingConfig {
  if (!setting || (setting.scope === "world" && !game.user?.isGM)) return false;
  return userId === game.userId || setting.scope !== "client";
}

/** A setting's value for the user being edited */
export function settingValue(setting: SettingConfig, userId: string): unknown {
  const id = `${setting.namespace}.${setting.key}`;
  return setting.scope === "user" ? userSettingValue(id, userId) : game.settings?.get(setting.namespace as never, setting.key as never);
}

/** The HUDs in use, one per module (providers sharing a settings object): the roles each fills */
function inUse(userId: string): { provider: HudProvider, roles: HudRole[] }[] {
  const found: { provider: HudProvider, settings?: HudSettings, roles: HudRole[] }[] = [];
  for (const role of HUD_ROLES) {
    const provider = hudProvider(hudChoice(role, userId));
    if (!provider) continue;
    const same = found.find(f => (f.settings && f.settings === provider.settings) || f.provider === provider);
    if (same) same.roles.push(role);
    else found.push({ provider, settings: provider.settings, roles: [role] });
  }
  return found;
}

const HUB = "midi-qol.hub";
/** The groups' settings, in order; `hub`: only while midi's hub is the player's combat HUD, `notHub`: only while it is not */
const GROUPS: readonly { id: string, keys: readonly string[], hub?: boolean }[] = [
  { id: "presentation", keys: ["PresentationVolume", "PresentationVisuals", "PresentationReducedMotion"] },
  { id: "targeting", keys: ["TargetConfirmation", "AutoRemoveTargets", CLICK_TO_ATTACK_SETTING, "DragDropTarget"] },
  { id: "turn", keys: [TRACKER_POPOUT_SETTING] },
  { id: "hub", keys: [LAYOUT_SETTING, SCALE_SETTING, KEYS_SETTING, TURN_CARD_SETTING, REMINDERS_SETTING, AROUND_SETTING], hub: true }
];
const NOT_HUB = ["turnChecklist"];
/** Set by its own control here (the combat HUD), or not a preference to show */
const ELSEWHERE = new Set(["turnHud", "turnOrderHud", "PresenterOrder"]);
/** Object-valued settings: no form field; their editor, opened for one player */
const OBJECT_EDITORS: Record<string, (userId: string) => void> = {
  TargetConfirmation: userId => {
    void import("./TargetConfirmationConfig.js").then(({ TargetConfirmationConfig }) => new TargetConfirmationConfig({ userId }).render({ force: true }));
  }
};
const OBJECT_TEXT: Record<string, { name: string, hint: string }> = {
  TargetConfirmation: { name: "midi-qol.TargetConfirmationConfig.Name", hint: "midi-qol.TargetConfirmationConfig.Hint" }
};

const SKIP_DEAD_CONFIG = "combatTrackerConfig";
const SKIP_DEAD = "skipDefeated";

export class TurnHudConfig extends HandlebarsApplicationMixin(ApplicationV2) {
  // Typed: declarations can't name the private static handlers it lists
  static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions = {
    id: "midi-qol-turn-hud",
    tag: "form" as const,
    classes: ["midi-qol", "midi-qol-turn-hud", "midi-qol-player-settings"],
    window: { title: "midi-qol.PlayerSettings.Title", icon: "fa-solid fa-users-gear", resizable: true, contentClasses: ["standard-form"] },
    position: { width: BASE_WIDTH, height: 780 },
    form: { submitOnChange: true, closeOnSubmit: false, handler: TurnHudConfig.#onChange },
    actions: { hudTool: TurnHudConfig.#onTool, hudOwnSettings: TurnHudConfig.#onOwnSettings, editObject: TurnHudConfig.#onEditObject, resetObject: TurnHudConfig.#onResetObject }
  };

  static PARTS = { body: { template: "modules/midi-qol/templates/apps/TurnHud/turnHud.hbs", scrollable: [".midi-qol-turn-hud-tabs-body"] } };

  /** The tools and own-settings openers drawn, by index (their buttons carry the index) */
  #tools: HudTool[] = [];
  #own: (() => void)[] = [];
  /** The players a GM has added beside their own settings (a column each) */
  #others: string[] = [];

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const isGM = !!game.user?.isGM;
    // The user's own settings, then (a GM) a column for each player added
    const userId = game.userId ?? "";
    const self = true;
    this.#others = isGM ? this.#others.filter(id => id !== userId && !!game.users?.get(id)) : [];
    const shown = [userId, ...this.#others];
    const usersField = isGM ? Object.assign(new foundry.data.fields.SetField(new foundry.data.fields.StringField({ required: true,
      choices: Object.fromEntries((game.users?.contents ?? []).filter(u => !u.isSelf).map(u => [u.id, u.name ?? ""])) })),
    { name: USERS_FIELD, label: i18n("midi-qol.PlayerSettings.Add"), hint: i18n("midi-qol.PlayerSettings.AddHint") }) : undefined;
    this.#tools = [];
    this.#own = [];
    // The HUDs any user shown has in use, one per module: the roles it fills for any of them
    const huds: ReturnType<typeof inUse> = [];
    for (const id of shown) for (const used of inUse(id)) {
      const same = huds.find(h => (h.provider.settings && h.provider.settings === used.provider.settings) || h.provider === used.provider);
      if (same) same.roles = [...new Set([...same.roles, ...used.roles])];
      else huds.push({ provider: used.provider, roles: [...used.roles] });
    }
    const tabs = huds.flatMap(({ provider, roles }) => (provider.settings?.tabs ?? []).map(tab => ({ owner: provider.label, roles, tab })))
      .filter(({ tab, roles: used }) => !tab.roles || tab.roles.some(r => used.includes(r)))
      .map(({ owner, tab }) => {
        // A row per setting, a cell per user shown: a player's own setting for each, the table's or this device's for the GM alone
        const entries = tab.keys.map(settingConfig).filter(setting => editable(setting, userId)).map(setting => {
          const field = fieldFor(setting);
          return {
            label: i18n(setting.name ?? setting.key), hint: i18n(setting.hint ?? ""),
            cells: shown.map((id, index): Record<string, unknown> => {
              if (setting.scope !== "user" && index > 0) return { blank: true };
              const name = `${setting.namespace}.${setting.key}|${id}`;
              const value = settingValue(setting, id);
              // A setting drawn by its own function (a colour, a key): its element as it is
              if (typeof setting.input === "function") {
                const drawn = (setting.input as (field: unknown, config: object) => unknown)(field, { name, value, localize: true });
                return { html: drawn instanceof HTMLElement ? drawn.outerHTML : String(drawn ?? "") };
              }
              return { field, name, value };
            })
          };
        });
        const tools = (tab.tools ?? []).filter(tool => !tool.gmOnly || isGM).map(tool => {
          this.#tools.push(tool);
          return { index: this.#tools.length - 1, label: i18n(tool.label), hint: tool.hint ? i18n(tool.hint) : "",
            icon: tool.icon ?? "fa-solid fa-gear", button: i18n(tool.button ?? tool.label) };
        });
        return { id: `${owner}-${tab.id}`.slugify(), label: i18n(tab.label), icon: tab.icon, entries, tools };
      }).filter(tab => tab.entries.length || tab.tools.length);
    const active = tabs.some(t => t.id === this.tabGroups.hud) ? this.tabGroups.hud : tabs[0]?.id;
    if (active) this.tabGroups.hud = active;
    const credits = huds.filter(h => h.provider.credit).map(h => h.provider.credit);
    // A HUD's own settings window edits the current user's
    const ownSettings = huds.filter(h => self && h.provider.openSettings).map(h => {
      this.#own.push(() => h.provider.openSettings?.());
      return { index: this.#own.length - 1, label: h.provider.label };
    });
    // The GM's: core's Skip Defeated (the combat tracker's own setting, shown where turns are run from)
    // core registers it as a SchemaField: its fields are the setting's parts
    const trackerConfig = game.settings?.settings.get(`core.${SKIP_DEAD_CONFIG}`) as { type?: { fields?: Record<string, foundry.data.fields.DataField.Any> } } | undefined;
    const skipField = trackerConfig?.type?.fields?.[SKIP_DEAD];
    const skipDead = isGM && skipField ? { field: skipField, value: !!(game.settings?.get("core", SKIP_DEAD_CONFIG as never) as Record<string, unknown> | undefined)?.[SKIP_DEAD] } : undefined;
    type Cell = Record<string, unknown>;
    const blank: Cell = { blank: true };
    const hubFor = (id: string) => hudChoice("combat", id) === HUB;
    // A setting as a row: its label and hint once, then a cell per user shown (a table's setting: the GM's own cell only)
    const rowOf = (key: string, applies: (id: string) => boolean = () => true): Record<string, unknown>[] => {
      const setting = settingConfig(`midi-qol.${key}`);
      if (!setting || !editable(setting, userId) || !shown.some(applies)) return [];
      const object = setting.type === Object || setting.type === Array;
      if (object && !OBJECT_EDITORS[key]) return [];
      const blocked = key === CLICK_TO_ATTACK_SETTING && !clickToAttackAllowed();
      const cells = shown.map((id, index): Cell => {
        if (!applies(id) || (setting.scope !== "user" && index > 0)) return blank;
        if (object) {
          const changed = !foundry.utils.isEmpty(foundry.utils.diffObject((setting.default ?? {}) as object, (settingValue(setting, id) ?? {}) as object));
          return { object: true, key, userId: id, changed, status: i18n(changed ? "midi-qol.PlayerSettings.Changed" : "midi-qol.PlayerSettings.Default") };
        }
        return { field: fieldFor(setting), name: `midi-qol.${key}|${id}`, value: settingValue(setting, id), disabled: blocked };
      });
      return [{ label: i18n(setting.name ?? OBJECT_TEXT[key]?.name ?? key), hint: i18n(setting.hint ?? OBJECT_TEXT[key]?.hint ?? ""),
        note: blocked ? i18n("midi-qol.ClickToAttack.NotAllowed") : "", cells }];
    };
    // The HUDs: a player's own (combat, turn order) per user; the table's (party) the GM's to set, shown to a player
    const roleRows = HUD_ROLES.map(role => {
      const mine = PLAYER_ROLES.includes(role);
      const label = i18n(`midi-qol.Hud.Role.${role}`);
      const missingFor = (id: string) => { const chosen = hudChoice(role, id); return chosen !== "foundry" && chosen !== "none" && !hudProvider(chosen); };
      const cells = shown.map((id, index): Cell => {
        if (mine) return { field: new foundry.data.fields.StringField({ required: true, choices: hudChoices(role, { withDefault: true }) }), name: `${choiceName(role)}|${id}`, value: playerChoice(role, id) };
        if (index > 0) return blank;
        if (!isGM) return { readOnly: true, shown: hudChoices(role)[hudChoice(role, id)] ?? hudChoice(role, id) };
        return { field: new foundry.data.fields.StringField({ required: true, choices: hudChoices(role) }), name: `${choiceName(role)}|${id}`, value: tableChoice(role) };
      });
      return { label, hint: i18n(mine ? `midi-qol.Hud.RoleHint.${role}` : isGM ? "midi-qol.Hud.TableRoleHint" : "midi-qol.Hud.SetByGM"),
        note: shown.some(missingFor) ? i18n("midi-qol.Hud.Missing") : "", cells };
    });
    const groups = GROUPS.map(g => ({ id: g.id, label: i18n(`midi-qol.PlayerSettings.Group.${g.id}`), rows: g.keys.flatMap(key => rowOf(key, g.hub ? hubFor : undefined)) }));
    // Your turn: the HUDs first, then the turn checklist (for whoever's HUD doesn't show the turn), then the GM's Skip Defeated
    const turn = groups.find(g => g.id === "turn");
    if (turn) {
      turn.rows.unshift(...roleRows);
      turn.rows.push(...NOT_HUB.flatMap(key => rowOf(key, id => !hubFor(id))));
      if (skipDead) turn.rows.push({ label: skipDead.field.label, hint: skipDead.field.hint, note: "",
        cells: shown.map((_id, index): Cell => index > 0 ? blank : { field: skipDead.field, name: SKIP_DEAD, value: skipDead.value }) });
    }
    // A user setting placed nowhere: listed last, so none goes missing
    const placed = new Set([...GROUPS.flatMap(g => g.keys), ...NOT_HUB, ...ELSEWHERE]);
    const other = [...(game.settings?.settings.values() ?? [])].map(setting => setting as unknown as SettingConfig)
      .filter(setting => setting.namespace === "midi-qol" && setting.scope === "user" && !placed.has(setting.key)).flatMap(setting => rowOf(setting.key));
    if (other.length) groups.push({ id: "other", label: i18n("midi-qol.PlayerSettings.Group.other"), rows: other });
    const users = shown.map(id => ({ id, name: id === userId ? i18n("midi-qol.Hud.You").replace("{name}", game.users?.get(id)?.name ?? "") : game.users?.get(id)?.name ?? "" }));
    return { ...context, usersField, others: this.#others, users, columns: users.length, groups: groups.filter(g => g.rows.length), hudTabs: tabs.map(t => ({ ...t, active: t.id === active })), credits, ownSettings };
  }

  /** A control's name is its setting (or role) and, after "|", the user it is for */
  static async #onChange(this: TurnHudConfig, event: Event, _form: HTMLFormElement, formData: { object: Record<string, unknown> }) {
    const name = (event.target as HTMLInputElement | null)?.name ?? (event.target as HTMLElement | null)?.closest<HTMLElement>("[name]")?.getAttribute("name") ?? "";
    if (!name || !(name in formData.object)) return;
    const value = formData.object[name];
    if (name === USERS_FIELD) {
      this.#others = [value ?? []].flat().map(String).filter(Boolean);
      // A column each: the window widens with them
      this.setPosition({ width: BASE_WIDTH + COLUMN_WIDTH * this.#others.length });
      return void this.render();
    }
    if (name === SKIP_DEAD) {
      if (!game.user?.isGM) return;
      const config = game.settings?.get("core", SKIP_DEAD_CONFIG as never) as Record<string, unknown>;
      await game.settings?.set("core", SKIP_DEAD_CONFIG as never, { ...config, [SKIP_DEAD]: !!value } as never);
      return;
    }
    const [base, forUser] = name.split("|");
    const userId = forUser && (forUser === game.userId || game.user?.isGM) ? forUser : game.userId ?? "";
    const role = HUD_ROLES.find(r => choiceName(r) === base);
    if (role) {
      await setHudChoice(String(value), role, userId);
      return void this.render();
    }
    const setting = settingConfig(base);
    if (!editable(setting, userId)) return;
    if (setting.scope === "user") await setUserSetting(base, value, userId);
    else await game.settings?.set(setting.namespace as never, setting.key as never, value as never);
  }

  static #onTool(this: TurnHudConfig, _event: PointerEvent, target: HTMLElement) {
    this.#tools[Number(target.dataset.index)]?.open();
  }

  static #onOwnSettings(this: TurnHudConfig, _event: PointerEvent, target: HTMLElement) {
    this.#own[Number(target.dataset.index)]?.();
  }

  static #onEditObject(this: TurnHudConfig, _event: PointerEvent, target: HTMLElement) {
    OBJECT_EDITORS[target.dataset.key ?? ""]?.(target.dataset.user ?? game.userId ?? "");
  }

  static async #onResetObject(this: TurnHudConfig, _event: PointerEvent, target: HTMLElement) {
    const setting = settingConfig(`midi-qol.${target.dataset.key}`);
    const userId = target.dataset.user ?? game.userId ?? "";
    if (!setting || !editable(setting, userId)) return;
    await setUserSetting(`midi-qol.${setting.key}`, foundry.utils.deepClone(setting.default ?? {}), userId);
    void this.render();
  }

}

export function openTurnHudConfig() {
  const open = foundry.applications.instances.get("midi-qol-turn-hud");
  if (open) return void open.render({ force: true });
  void new TurnHudConfig().render({ force: true });
}

/* The switcher: a small menu at a button (the hotbar's, a HUD's) for the player's combat HUD */

let switcher: HTMLElement | undefined;
function closeSwitcher() {
  switcher?.remove();
  switcher = undefined;
  document.removeEventListener("pointerdown", onOutside, true);
}
function onOutside(event: Event) {
  if (switcher && !switcher.contains(event.target as Node)) closeSwitcher();
}

export function showHudSwitcher(anchor: HTMLElement) {
  if (switcher) return closeSwitcher();
  const menu = document.createElement("menu");
  menu.className = "midi-qol-hud-switcher";
  const current = playerChoice("combat");
  for (const [id, label] of Object.entries(hudChoices("combat", { withDefault: true }))) {
    const item = document.createElement("li");
    item.innerHTML = `<button type="button" class="${id === current ? "active" : ""}"><i class="fa-solid ${id === current ? "fa-check" : "fa-fw"}"></i> ${foundry.utils.escapeHTML(label)}</button>`;
    item.querySelector("button")!.addEventListener("click", () => { closeSwitcher(); void setHudChoice(id, "combat"); });
    menu.append(item);
  }
  const settings = document.createElement("li");
  settings.className = "midi-qol-hud-switcher-settings";
  settings.innerHTML = `<button type="button"><i class="fa-solid fa-gear"></i> ${i18n("midi-qol.Hud.Settings")}</button>`;
  settings.querySelector("button")!.addEventListener("click", () => { closeSwitcher(); openTurnHudConfig(); });
  menu.append(settings);
  document.body.append(menu);
  const at = anchor.getBoundingClientRect();
  const box = menu.getBoundingClientRect();
  menu.style.left = `${Math.max(4, Math.min(at.left, window.innerWidth - box.width - 4))}px`;
  menu.style.top = `${Math.max(4, at.top - box.height - 4)}px`;
  switcher = menu;
  document.addEventListener("pointerdown", onOutside, true);
}

/** The switcher's button on core's hotbar (left controls) */
function addHotbarButton(_app: unknown, element: HTMLElement) {
  const controls = element.querySelector("#hotbar-controls-left");
  if (!controls || controls.querySelector(".midi-qol-hud-switch")) return;
  const button = document.createElement("button");
  button.type = "button";
  button.className = "ui-control fa-solid fa-table-cells icon midi-qol-hud-switch";
  button.dataset.tooltip = i18n("midi-qol.Hud.Switch");
  button.setAttribute("aria-label", i18n("midi-qol.Hud.Switch"));
  button.addEventListener("click", event => { event.stopPropagation(); showHudSwitcher(button); });
  controls.prepend(button);
}

/** init: the keybinding (next combat HUD), the switcher on the hotbar (the window's button is Player settings: settings.ts) */
export function registerTurnHudConfig() {
  game.keybindings?.register("midi-qol", "cycleTurnHud", {
    name: "midi-qol.Hud.Cycle.Name",
    hint: "midi-qol.Hud.Cycle.Hint",
    editable: [{ key: "KeyH", modifiers: ["Alt", "Shift"] }],
    onDown: () => { void cycleHud(); return true; }
  } as never);
  Hooks.on("renderHotbar", addHotbarButton as never);
  hudApi.switcher = showHudSwitcher;
  hudApi.openSettings = openTurnHudConfig;
}
