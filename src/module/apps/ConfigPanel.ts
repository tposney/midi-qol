import { HUD_ROLES, ROLE_DEFAULT_KEY, hudChoices, tableChoice } from "../services/turnModel/hud.js";
import { declaredRuleRows, serviceBlocks, storedServiceChoices } from "../lib/serviceSettings.js";
import { optionalRulesApi, ruleSchemaControl } from "../../rules/registry.js";
import { applyAutomationPreference } from "../automationPreference.js";
import { overlaySources, setOverlaySources } from "../lib/entries/overlays.js";
import { providerChoices, reachRows, storedReach, type ReachRange } from "../services/genericActions/registry.js";
import { SETTINGS_FEATURES, SETTINGS_PROFILES, featureHint, levelOf, profileOf, sameValue, type SettingsFeature, type SettingsProfile } from "../lib/settingsFeatures.js";
import { MIDI_SETTINGS } from "../lib/settingsTable.js";
import { SETTINGS_SECTIONS, SETTINGS_TABS, type SettingRowLayout } from "../lib/settingsLayout.js";
import { openTurnHudConfig } from "./TurnHudConfig.js";
import { HiddenGroundCueConfig } from "./HiddenGroundCueConfig.js";
import { SoundConfigPanel } from "./SoundConfigPanel.js";
import { chooseJsonFile } from "../lib/fileDialogs.js";
import { registeredSettings, settingValue } from "../lib/settingsRegistry.js";
import { providers as servicesProviders } from "../api/services.js";
import { rulesTextCompendiumChoices } from "../lib/rulesText.js";
import { PlayerView } from "./PlayerView.js";
import { criticalDamage, criticalDamageChoices, coloredBorders, coloredBordersOptions, importSettingsFromJSON, exportSettingsToJSON, wallsBlockRangeOptionsNew, visionTestHeightOptions, templateOriginHeightOptions, templatePlacedOriginOptions, coverCalculationOptions, hiddenAdvantageOptions, addDeadOptions, rollNPCSavesOptions, playerRollSavesOptions, autoCheckHitOptions, autoTargetOptions, rangeTargetOptions, requiresTargetsOptions, autoCheckSavesOptions, saveSummaryStyleOptions, chatCardSummariesOptions, autoRollDamageOptions, removeButtonsOptions, autoApplyDamageOptions, playerDamageCardOptions, saveResultsOptions, hitResultsOptions, damageImmunitiesOptions, showItemDetailsOptions, doReactionsOptions, gmDoReactionsOptions, autoCEEffectsOptions, showReactionAttackRollOptions, recordAOOOptions, EnforceReactionsOptions, EnforceMovementOptions, OpportunityAttacksOptions, ForcedMovementProviderOptions, ProneStandingOptions, HideRequirementOptions, autoEffectsOptions, requireMagicalOptions, gmAttackDisplayOptions, gmDamageDisplayOptions, gmDsnDisplayOptions, blindRollDisplayOptions, checkFlankingOptions, flankingBonusOptions, rollAlternateOptions, consumeResourceOptions, averageDamageOptions, removeConcentrationEffectsOptions, incapacitatedOptions, checkRangeOptions, targetMustBeSeenOptions, invisAdvantageOptions, confirmAttackDamageOptions, legendaryResistanceOptions, challengeModeArmorOptions, saveDROrderOptions, defaultOtherActivityOptions, doConcentrationCheckOptions, activationAutomationOptions, safeGetGameSetting, distanceMeasurementOptions } from "../settings.js"
import { configSettings, confirmResetSettings } from "../settings.js"
import { warn, i18n, error, debugEnabled, GameSystemConfig, ceInterface, MODULE_ID } from "../../midi-qol.js";
import { installedModules } from "../setupModules.js";
import { withRollAdapters } from "../services/rollRequests/adapters.js";
import type { SelectOptions } from "../../globals.js";
import { withOptionLabel } from "../lib/HandlebarsHelpers.js";
const { ApplicationV2, DialogV2, HandlebarsApplicationMixin } = foundry.applications.api;

/** One of midi's own optional rule settings (a rule another module declared keeps its own) */
const isOwnRuleSetting = (setting: string): boolean => setting in configSettings.optionalRules;
const TAB_TEMPLATE = "modules/midi-qol/templates/apps/ConfigPanel/tab.hbs";
const ROW_TEMPLATES = "modules/midi-qol/templates/apps/ConfigPanel/rows";
/** The tabs drawn from the layout: all but the two with templates of their own */
const LAYOUT_TABS = SETTINGS_TABS.filter(id => id !== "overview" && id !== "modules");

/** Windows holding settings of their own, each opened by a button row of the layout (`open`) */
/** dnd5e's settings drawn in the panel (rows/<control>.hbs), by control name: saved to dnd5e, never to midi's config */
const DND5E_ROWS: Record<string, string> = {
  dnd5eAttackRollVisibility: "attackRollVisibility", dnd5eChallengeVisibility: "challengeVisibility",
  dnd5eBloodied: "bloodied", dnd5eConcealItemDescriptions: "concealItemDescriptions", dnd5eAutoApplyDowned: "autoApplyDowned",
  dnd5eDisableConcentration: "disableConcentration"
};

const SETTINGS_OPENERS: Record<string, { label: string, hint: string, button: string, icon: string, open: (panel?: foundry.applications.api.ApplicationV2) => void }> = {
  hiddenGround: {
    label: "midi-qol.HiddenGroundCue.Menu.Name", hint: "midi-qol.HiddenGroundCue.Menu.Hint", button: "midi-qol.HiddenGroundCue.Menu.Label", icon: "fa-solid fa-layer-group",
    open: () => void new HiddenGroundCueConfig().render({ force: true })
  },
  sounds: {
    label: "midi-qol.SoundSettings.Name", hint: "midi-qol.SoundSettings.Hint", button: "midi-qol.HiddenGroundCue.Menu.Label", icon: "fa-solid fa-volume-high",
    open: () => void new SoundConfigPanel().render({ force: true })
  },
  playerView: {
    label: "midi-qol.PlayerView.Menu.Name", hint: "midi-qol.PlayerView.Menu.Hint", button: "midi-qol.PlayerView.Menu.Name", icon: "fa-solid fa-user-secret",
    // The panel's unsaved values are what it draws
    open: panel => void new PlayerView({ panel }).render({ force: true })
  },
  authoring: {
    label: "midi-qol.Authoring.Menu.Name", hint: "midi-qol.Authoring.Menu.Hint", button: "midi-qol.HiddenGroundCue.Menu.Label", icon: "fa-solid fa-pen-ruler",
    open: () => void new AuthoringConfig().render({ force: true })
  }
};

/** A layout row as its template draws it: a setting's control with its label, hint and value, or a template of its own */
function rowContext(row: SettingRowLayout, context: Record<string, unknown>): Record<string, unknown> | undefined {
  if ((row.when && !context[row.when]) || (row.unless && context[row.unless])) return undefined;
  if (row.open) {
    const opener = SETTINGS_OPENERS[row.open];
    return opener && { open: row.open, label: i18n(opener.label), hint: i18n(opener.hint), button: i18n(opener.button), icon: opener.icon, shownWhen: row.shownWhen, search: row.open };
  }
  if (row.setting) return gameSettingRow(row);
  const entry = row.key ? MIDI_SETTINGS[row.key] : undefined;
  const part = row.part ?? entry?.part;
  // What the search also finds a row by: its key, and the name of the tab it used to be on
  const search = [row.key ?? "", entry?.was ? i18n(`midi-qol.Config.Tabs.${entry.was}`) : ""].join(" ").trim();
  if (part) return { part: `${ROW_TEMPLATES}/${part.replace(/[^A-Za-z0-9]/g, "_")}.hbs`, shownWhen: row.shownWhen, search };
  if (!row.key || !entry?.control) return undefined;
  // An optional rule's setting: what it is (label, hint, control, limits) is its rule's schema field's; the table only
  // says where its row is and how its choices are presented
  const schema = entry.control === "schema" ? ruleSchemaControl(row.key) : undefined;
  if (entry.control === "schema" && !schema) return undefined;
  const label = schema?.label ?? entry.label, hint = schema?.hint ?? entry.hint;
  const value = foundry.utils.getProperty(configSettings, row.key);
  const options = (entry.choices ? foundry.utils.getProperty(context, entry.choices) : schema?.choices) as Record<string, string | { label?: string }> | undefined;
  const limit = (own: string | undefined, fromField: number | undefined) => own ?? (fromField === undefined ? undefined : String(fromField));
  return {
    name: row.key, label: label ? i18n(label) : row.key, hint: hint ? i18n(hint) : "", control: schema?.control ?? entry.control,
    value, options, choiceHints: entry.choiceHints && options && detailShown(hint, entry.choiceHints) ? choiceHints(entry.choiceHints, options, value, !entry.plain) : undefined,
    hintItems: entry.hintItems && detailShown(hint, entry.hintItems.key) ? entry.hintItems.items.map(item => i18n(`${entry.hintItems!.key}.${item}`)) : undefined,
    midiSelect: !!entry.midiSelect, localize: !entry.plain, step: limit(entry.step, schema?.step), min: limit(entry.min, schema?.min), max: limit(entry.max, schema?.max), placeholder: entry.placeholder,
    shownWhen: row.shownWhen, search
  };
}

/** The user's language has this key itself (a string or a group), not only through the English fallback */
const ownTranslation = (key: string) => foundry.utils.getProperty(game.i18n?.translations ?? {}, key) !== undefined;

/**
 * A row's details (described choices, a list) under its hint: not when the user's language has its own hint but not
 * the details, as a hint translated before the details existed covers them itself. Details given as existing keys
 * (a record) are always shown.
 */
function detailShown(hint: string | undefined, details: string | Record<string, string>): boolean {
  return typeof details !== "string" || ownTranslation(details) || !hint || !ownTranslation(hint);
}

/** A select's choices described, each its label and text (the key's child for it, or its own key), the selected one shown */
function choiceHints(keys: string | Record<string, string>, options: Record<string, string | { label?: string }>, value: unknown, localize: boolean) {
  const keyOf = (choice: string) => typeof keys === "string" ? `${keys}.${choice}` : keys[choice];
  return Object.entries(options).filter(([choice]) => keyOf(choice) && game.i18n?.has(keyOf(choice)!)).map(([choice, option]) => {
    const label = typeof option === "string" ? option : option.label ?? choice;
    return { choice, label: localize ? i18n(label) : label, text: i18n(keyOf(choice)!), selected: choice === String(value) };
  });
}


/** Whichever row's select changes: the description of its new choice shown */
function wireChoiceHints(form: HTMLElement) {
  form.addEventListener("change", event => {
    const select = event.target as HTMLSelectElement | null;
    const hints = select instanceof HTMLSelectElement ? select.closest(".form-group")?.querySelectorAll<HTMLElement>("[data-choice-hint]") : undefined;
    for (const hint of Array.from(hints ?? [])) hint.hidden = hint.dataset.choiceHint !== select!.value;
  });
}

const GAME_SETTING = "midiSetting";
/** One of midi's own game settings as a row: its control from how it is registered, saved as that setting (not the config) */
function gameSettingRow(row: SettingRowLayout): Record<string, unknown> | undefined {
  type Registered = { name?: string, hint?: string, type?: unknown, choices?: Record<string, string>, range?: { min?: number, max?: number, step?: number } };
  const registered = game.settings?.settings.get(`${MODULE_ID}.${row.setting}` as never) as Registered | undefined;
  if (!registered) return undefined;
  const fields = foundry.data.fields;
  const value = game.settings?.get(MODULE_ID, row.setting as never) as unknown;
  const choicesOf = (source: unknown) => typeof source === "function" ? (source as () => Record<string, string>)() : source as Record<string, string> | undefined;
  const set = registered.type instanceof fields.SetField ? registered.type : undefined;
  const options = set ? choicesOf((set.element as { choices?: unknown }).choices) : choicesOf(registered.choices);
  const control = set ? "multiselect" : registered.type === Boolean ? "checkbox" : options ? "select" : registered.type === Number ? "number" : "text";
  return {
    name: `${GAME_SETTING}.${row.setting}`, label: i18n(registered.name ?? row.setting ?? ""), hint: registered.hint ? i18n(registered.hint) : "", control,
    value: value instanceof Set ? [...value] : value, options, localize: true, shownWhen: row.shownWhen, search: row.setting,
    min: registered.range?.min === undefined ? undefined : String(registered.range.min), max: registered.range?.max === undefined ? undefined : String(registered.range.max),
    step: registered.range?.step === undefined ? undefined : String(registered.range.step)
  };
}

/** A tab's sections, each with its rows as drawn */
function sectionsFor(tab: string, context: Record<string, unknown>) {
  const asRow = (row: string | SettingRowLayout) => rowContext(typeof row === "string" ? { key: row } : row, context);
  return SETTINGS_SECTIONS
    .filter(s => s.tab === tab && (!s.when || context[s.when]) && !(s.unless && context[s.unless]))
    .map(s => ({
      id: s.id, label: s.label ? i18n(s.label) : "", note: s.note ? i18n(s.note) : "", shownWhen: s.shownWhen,
      rows: s.rows.map(asRow).filter(Boolean),
      pairs: s.pairs?.map(([gm, player]) => ({ label: asRow(player)?.label, gm: asRow(gm), player: asRow(player) }))
    }));
}

const PROFILES_SETTING = "SettingsProfiles";
/** A profile saved from the Overview holds every setting the panel shows, by its control's name (`values`); midi's own: a level per core row */
type AnyProfile = SettingsProfile & { custom?: boolean, values?: Record<string, unknown> };
/** midi's profiles, then the world's own (saved from the Overview) */
function allProfiles(): AnyProfile[] {
  const saved = (game.settings?.get(MODULE_ID, PROFILES_SETTING as never) ?? {}) as Record<string, { label: string, levels?: Record<string, string>, values?: Record<string, unknown> }>;
  return [...SETTINGS_PROFILES, ...Object.entries(saved).map(([id, p]) => ({ id: `world.${id}`, label: p.label, levels: p.levels ?? {}, values: p.values, custom: true }))];
}

/**
 * The Overview: a view over the panel's own controls. A row's level is read from the controls its values name, and a
 * level picked sets them (so the tabs show it, and nothing is stored before Save). A profile is a level for several rows.
 */
/** A section ("<tab>:<section id>") brought into view on its tab, marked for a moment */
function showSection(app: ConfigPanel, place: string, { back = false }: { back?: boolean } = {}) {
  const [tabId, sectionId] = place.split(":");
  const root = app.element as HTMLElement;
  const from = app.activeTab;
  app.changeTab(tabId, "sheet");
  const section = root.querySelector<HTMLElement>(`#midi-config-${tabId} [data-section="${sectionId}"]`);
  // Come from another tab's link: a way back to it on the section, until it is used or another section is shown
  root.querySelector(".midi-qol-section-back")?.remove();
  if (back && section && from !== tabId) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "midi-qol-section-back";
    button.innerHTML = `<i class="fa-solid fa-arrow-left"></i> ${foundry.utils.escapeHTML(i18n(`midi-qol.Config.Tabs.${from}`))}`;
    button.addEventListener("click", () => { button.remove(); app.changeTab(from, "sheet"); });
    section.prepend(button);
  }
  section?.scrollIntoView({ block: "start" });
  section?.classList.add("midi-qol-section-shown");
  window.setTimeout(() => section?.classList.remove("midi-qol-section-shown"), 2000);
}

/**
 * The Table settings opened (a GM's), at a section ("<tab>:<section id>") when one is named
 * @param section the section shown, as "<tab>:<section id>"
 */
export async function openSettingsPanel(section?: string): Promise<void> {
  const panel = new ConfigPanel();
  await panel.render({ force: true });
  if (section) showSection(panel, section);
}

function wireOverview(app: ConfigPanel) {
  const form = app.element as HTMLElement;
  const tab = form.querySelector<HTMLElement>("#midi-config-overview");
  if (!tab) return;
  type Control = HTMLInputElement | HTMLSelectElement | (HTMLElement & { value: unknown });
  const control = (key: string) => form.querySelector<Control>(`[name="${key}"]`);
  const read = (key: string): unknown => {
    const c = control(key);
    if (!c) return foundry.utils.getProperty(configSettings, key);
    if (c instanceof HTMLInputElement && c.type === "checkbox") return c.checked;
    return c.value;
  };
  const write = (key: string, value: unknown) => {
    const c = control(key);
    if (!c) return;
    if (c instanceof HTMLInputElement && c.type === "checkbox") c.checked = !!value;
    else (c as { value: unknown }).value = Array.isArray(value) ? [...value] : String(value ?? "");
    c.dispatchEvent(new Event("change", { bubbles: true }));
  };
  const feature = (id: string) => SETTINGS_FEATURES.find(f => f.id === id);
  const levelNow = (id: string) => { const f = feature(id); return f ? levelOf(f, read) : undefined; };
  const levelLabel = (f: SettingsFeature, id: string | undefined) => i18n(f.levels.find(l => l.id === id)?.label ?? "midi-qol.Overview.Level.custom");
  const picker = tab.querySelector<HTMLSelectElement>("[data-overview-profile]");
  const now = tab.querySelector<HTMLElement>("[data-overview-now]");
  const undo = tab.querySelector<HTMLButtonElement>('[data-overview-action="undo"]');
  const remove = tab.querySelector<HTMLButtonElement>('[data-overview-action="delete"]');
  let before: Map<string, unknown> | undefined;
  let refreshing = false;
  // Every setting the panel shows, by its control's name, as the form holds it now
  const formOf = () => (form instanceof HTMLFormElement ? form : form.querySelector("form")) as HTMLFormElement;
  const allValues = (): Record<string, unknown> => {
    const data = new foundry.applications.ux.FormDataExtended(formOf()).object as Record<string, unknown>;
    return Object.fromEntries(Object.entries(data).filter(([name]) => !!control(name)));
  };
  /** What a profile would change: a saved one setting by setting, midi's own row by row */
  const settingLabel = (name: string) => control(name)?.closest(".form-group")?.querySelector("label")?.textContent?.trim() || name;
  const shownValue = (name: string, value: unknown) => {
    const c = control(name);
    const one = (v: unknown) => (c instanceof HTMLSelectElement ? Array.from(c.options).find(o => o.value === String(v))?.text : undefined)
      ?? c?.querySelector?.(`option[value="${String(v)}"]`)?.textContent ?? (typeof v === "boolean" ? i18n(v ? "Yes" : "No") : String(v ?? ""));
    return Array.isArray(value) ? value.map(one).join(", ") || "—" : one(value);
  };
  const differences = (profile: AnyProfile) => profile.values
    ? Object.entries(profile.values).filter(([name, value]) => !!control(name) && !sameValue(read(name), value))
      .map(([name, value]) => ({ label: settingLabel(name), from: shownValue(name, read(name)), to: shownValue(name, value), apply: () => write(name, value), keys: [name] }))
    : Object.entries(profile.levels).flatMap(([id, level]) => {
      const f = feature(id);
      return f && levelNow(id) !== level ? [{ label: i18n(f.label), from: levelLabel(f, levelNow(id)), to: levelLabel(f, level), apply: () => setLevel(f, level), keys: f.levels.flatMap(l => Object.keys(l.values)) }] : [];
    });

  const refresh = () => {
    if (refreshing) return;
    for (const row of Array.from(tab.querySelectorAll<HTMLElement>("[data-feature]"))) {
      const at = levelNow(row.dataset.feature ?? "");
      for (const button of Array.from(row.querySelectorAll<HTMLElement>("[data-level]"))) button.classList.toggle("active", button.dataset.level === at);
      const custom = row.querySelector<HTMLElement>(".midi-qol-overview-custom");
      if (custom) custom.hidden = !!at;
    }
    const profiles = allProfiles();
    // A saved profile that matches setting for setting, else midi's own by its rows
    const matched = profiles.find(p => p.values && !differences(p).length)?.id ?? profileOf(profiles.filter(p => !p.values && Object.keys(p.levels).length), levelNow);
    if (picker && !picker.dataset.chosen) picker.value = matched ?? "";
    const shown = profiles.find(p => p.id === picker?.value);
    if (remove) remove.disabled = !shown?.custom;
    if (now) {
      const differing = shown ? differences(shown).length : 0;
      now.textContent = !shown ? i18n("midi-qol.Overview.Profile.None")
        : differing ? i18n("midi-qol.Overview.Profile.Differs").replace("{n}", String(differing)) : i18n("midi-qol.Overview.Profile.Matches");
    }
  };
  const setLevel = (f: SettingsFeature, levelId: string) => {
    const level = f.levels.find(l => l.id === levelId);
    for (const [key, value] of Object.entries(level?.values ?? {})) write(key, value);
  };

  tab.addEventListener("click", async event => {
    const target = event.target as HTMLElement;
    const levelButton = target.closest<HTMLElement>("[data-level]");
    if (levelButton) {
      const f = feature(levelButton.closest<HTMLElement>("[data-feature]")?.dataset.feature ?? "");
      if (f) setLevel(f, levelButton.dataset.level ?? "");
      return refresh();
    }
    const goto = target.closest<HTMLElement>("[data-goto]");
    if (goto) {
      return showSection(app, goto.dataset.goto ?? "", { back: true });
    }
    const action = target.closest<HTMLElement>("[data-overview-action]")?.dataset.overviewAction;
    const profile = allProfiles().find(p => p.id === picker?.value);
    if (action === "apply" && profile) {
      // What it would change, in the panel's own words; unticked ones are left as they are
      const changes = differences(profile);
      if (!changes.length) return void ui.notifications?.info(i18n("midi-qol.Overview.Profile.Matches"));
      const content = `<div class="midi-qol-overview-compare">${changes.map((c, index) => `<label class="checkbox"><input type="checkbox" name="row-${index}" checked> <strong>${foundry.utils.escapeHTML(c.label)}</strong>: ${foundry.utils.escapeHTML(c.from)} → ${foundry.utils.escapeHTML(c.to)}</label>`).join("")}</div>`;
      const answer = await foundry.applications.api.DialogV2.input({
        window: { title: profile.custom ? profile.label : i18n(profile.label) }, content, rejectClose: false,
        ok: { label: i18n("midi-qol.Overview.Profile.Apply") }
      }) as Record<string, boolean> | null;
      if (!answer) return;
      const taken = changes.filter((_, index) => answer[`row-${index}`]);
      before = new Map(taken.flatMap(c => c.keys).map(key => [key, read(key)]));
      refreshing = true;
      try { for (const change of taken) change.apply(); } finally { refreshing = false; }
      if (undo) undo.disabled = !taken.length;
    } else if (action === "undo" && before) {
      for (const [key, value] of before) write(key, value);
      before = undefined;
      if (undo) undo.disabled = true;
    } else if (action === "save") {
      // Every setting the panel shows, as it stands now (saved or not), under a name
      const values = allValues();
      const named = await foundry.applications.api.DialogV2.input({
        window: { title: i18n("midi-qol.Overview.Profile.SaveAs") }, rejectClose: false,
        content: `<div class="form-group"><label>${foundry.utils.escapeHTML(i18n("midi-qol.Overview.Profile.Name"))}</label><input type="text" name="name" autofocus></div>`
      }) as { name?: string } | null;
      const label = named?.name?.trim();
      if (!label || !game.user?.isGM) return;
      const saved = { ...((game.settings?.get(MODULE_ID, PROFILES_SETTING as never) ?? {}) as Record<string, unknown>) };
      const id = label.slugify({ strict: true }) || foundry.utils.randomID(8);
      saved[id] = { label, values };
      await game.settings?.set(MODULE_ID, PROFILES_SETTING as never, saved as never);
      if (picker && !picker.querySelector(`option[value="world.${id}"]`)) picker.add(new Option(label, `world.${id}`));
      if (picker) { picker.value = `world.${id}`; picker.dataset.chosen = "1"; }
    } else if (action === "delete" && profile?.custom && game.user?.isGM) {
      const sure = await foundry.applications.api.DialogV2.confirm({
        window: { title: i18n("midi-qol.Overview.Profile.Delete") }, content: `<p>${foundry.utils.escapeHTML(profile.label)}</p>`, rejectClose: false
      });
      if (!sure) return;
      const saved = { ...((game.settings?.get(MODULE_ID, PROFILES_SETTING as never) ?? {}) as Record<string, unknown>) };
      delete saved[profile.id.replace(/^world\./, "")];
      await game.settings?.set(MODULE_ID, PROFILES_SETTING as never, saved as never);
      picker?.querySelector(`option[value="${profile.id}"]`)?.remove();
      if (picker) delete picker.dataset.chosen;
    }
    refresh();
  });
  // A profile picked to look at stays picked; any other control changed: the rows follow it
  picker?.addEventListener("change", event => { event.stopPropagation(); if (picker.value) picker.dataset.chosen = "1"; else delete picker.dataset.chosen; refresh(); });
  form.addEventListener("change", event => { if (event.target !== picker) refresh(); });
  refresh();
}

/** The Generic Actions tab's reach rows in sections: on itself, on a creature, on an object */
function reachSections() {
  const rows = reachRows().map(({ id, label, targets, rule }, index) => ({ id, label, index, mode: typeof rule.range === "number" ? "feet" : rule.range,
    feet: typeof rule.range === "number" ? rule.range : "", sight: rule.sight,
    section: targets.includes("self") ? "self" : targets.includes("creature") ? "creature" : "object" }));
  return ["self", "creature", "object"].map(section => ({ label: `midi-qol.GenericActions.ReachRows.section.${section}`, rows: rows.filter(row => row.section === section) }))
    .filter(section => section.rows.length);
}

export class ConfigPanel extends HandlebarsApplicationMixin(ApplicationV2) {
  configHookId: number | undefined;
  activeTab: string;
  /** Its own Apply is saving */
  applying = false;

  /** The form's values as last drawn or saved (compared with what it holds now: unsaved changes) */
  #saved = "";
  /** A person is closing the window (its close button, Escape): unsaved changes are asked about. Code closing it isn't asked */
  #closedByHand = false;

  #state(): string {
    const form = this.element instanceof HTMLFormElement ? this.element : null;
    return form ? JSON.stringify(new foundry.applications.ux.FormDataExtended(form).object) : this.#saved;
  }

  /** Unsaved changes: save them, discard them, or stay (the dialog closed) */
  override async close(options?: Parameters<foundry.applications.api.ApplicationV2["close"]>[0]) {
    const byHand = this.#closedByHand;
    this.#closedByHand = false;
    if (byHand && this.rendered && this.#state() !== this.#saved) {
      const answer = await DialogV2.wait({
        window: { title: i18n("midi-qol.Config.Unsaved") }, content: `<p>${i18n("midi-qol.Config.UnsavedAsk")}</p>`, rejectClose: false,
        buttons: [
          { action: "save", label: i18n("midi-qol.Config.SaveClose"), icon: "fa-solid fa-floppy-disk", default: true },
          { action: "discard", label: i18n("midi-qol.OverTimeEditor.CloseWithoutSaving"), icon: "fa-solid fa-xmark" }
        ]
      });
      if (!answer) return this;
      if (answer === "save") await this.submit();
    }
    return super.close(options);
  }

  constructor(options?) {
    super(options);
    // Changed elsewhere: closed, so it never shows stale values; changed by its own Apply: drawn again with them
    this.configHookId = Hooks.on("midi-qol.ConfigSettingsChanged", () => {
      if (this.applying) void this.render();
      else void this.close();
    });
    this.activeTab = "overview";
    return this;
  }

  static override DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions = {
    id: "midi-qol-settings",
    tag: "form",
    window: {
      title: "midi-qol.ConfigTitle",
      contentClasses: ["standard-form"],
      resizable: true
    },
    position: {
      width: 860,
      height: 900
    },
    form: {
      closeOnSubmit: true,
      handler: this.#onSubmit as any
    },
    actions: { automationPreference: ConfigPanel.#onAutomationPreference, apply: ConfigPanel.#onApply }
  };

  /** Apply: saved, the panel kept open (a change that needs a reload asks for it, as Save does) */
  static async #onApply(this: ConfigPanel) {
    this.applying = true;
    try { await this.submit({ apply: true }); } finally { this.applying = false; }
  }

  /** Prefer midi's or CAT's automation where both do the same job: the settings changed at once, then drawn again */
  static async #onAutomationPreference(this: ConfigPanel, _event: Event, target: HTMLElement) {
    if (await applyAutomationPreference(target.dataset.prefer === "cat" ? "cat" : "midi")) await this.render();
  }

  static override PARTS = {
    tabs: { template: "templates/generic/tab-navigation.hbs" },
    overview: { template: "modules/midi-qol/templates/apps/ConfigPanel/overview.hbs" },
    // Every other tab is drawn from the layout (lib/settingsLayout.ts) by one template
    ...Object.fromEntries(LAYOUT_TABS.map(id => [id, { template: TAB_TEMPLATE }])),
    modules: { template: "modules/midi-qol/templates/apps/ConfigPanel/modules.hbs" },
    footer: { template: "modules/midi-qol/templates/apps/ConfigPanel/footer.hbs" }
  }

  static TABS = {
    sheet: {
      tabs: SETTINGS_TABS.map(id => ({ id })),
      initial: "overview",
      labelPrefix: "midi-qol.Config.Tabs"
    }
  // fvtt-types marks fields mandatory that aren't
  } as unknown as Record<string, foundry.applications.api.ApplicationV2.TabsConfiguration>

  get title() {
    return i18n("midi-qol.ConfigTitle") ?? "Midi-QOL Configuration";
  }

  async _prepareContext(options) {
    let wallsBlockRangeOptions: SelectOptions = foundry.utils.duplicate(wallsBlockRangeOptionsNew);
    let CoverCalculationOptions: SelectOptions = foundry.utils.duplicate(coverCalculationOptions);
    [{ id: "levelsautocover", name: "'AutoCover'" }, { id: "simplecover5e", name: "'Simple Cover 5e'" }, { id: "tokencover", name: "'Alternative Token Cover'" }].forEach(module => {
      if (!installedModules.get(module.id)) {
        const notInstalled = game.i18n?.format("MODMANAGE.DepNotInstalled", { missing: "" }) ?? "";
        wallsBlockRangeOptions[module.id] = withOptionLabel(wallsBlockRangeOptions[module.id], `${i18n(wallsBlockRangeOptions[module.id])} - ${notInstalled}`);
        CoverCalculationOptions[module.id] = withOptionLabel(CoverCalculationOptions[module.id], `${i18n(CoverCalculationOptions[module.id])} - ${notInstalled}`);
      }
    });
    // Cover providers other modules registered (MidiQOL.services) are choices too; one that can't answer is listed but can't be chosen
    const notInstalled = game.i18n?.format("MODMANAGE.DepNotInstalled", { missing: "" }) ?? "";
    for (const provider of servicesProviders("cover")) if (!(provider.id in CoverCalculationOptions))
      CoverCalculationOptions[provider.id] = { label: provider.available ? provider.label ?? provider.id : `${provider.label ?? provider.id} - ${notInstalled}`, hint: "", disabled: !provider.available };
    // Mark walledtemplates option as "not installed" when the module is not active
    const autoTargetOptionsLocalized: SelectOptions = foundry.utils.duplicate(autoTargetOptions);
    if (!installedModules.get("walledtemplates")) {
      const notInstalled = game.i18n?.format("MODMANAGE.DepNotInstalled", { missing: "" }) ?? "";
      autoTargetOptionsLocalized["walledtemplates"] = withOptionLabel(autoTargetOptions["walledtemplates"], `${i18n(autoTargetOptions["walledtemplates"])} - ${notInstalled}`);
    }

    let HiddenAdvantageOptions: SelectOptions = foundry.utils.duplicate(hiddenAdvantageOptions);
    [{ id: "perceptive", name: "Perceptive" }].forEach(module => {
      if (!installedModules.get(module.id)) {
        HiddenAdvantageOptions[module.id] = withOptionLabel(HiddenAdvantageOptions[module.id], `${i18n(HiddenAdvantageOptions[module.id])} - ${game.i18n?.format("MODMANAGE.DepNotInstalled", { missing: "" })}`);
      }
    });
    // The roll modules (and any module's adapter) are rollRequests adapters, listed by the registry
    const rollNPCSavesOptionsLocalized = withRollAdapters(rollNPCSavesOptions, notInstalled);
    const playerRollSavesOptionsLocalized = withRollAdapters(playerRollSavesOptions, notInstalled);

    // Mark CE-dependent options as "not active" when Convenient Effects is not active
    const checkFlankingOptionsLocalized: SelectOptions = foundry.utils.duplicate(checkFlankingOptions);
    const autoCEEffectsOptionsLocalized: SelectOptions = foundry.utils.duplicate(autoCEEffectsOptions);
    if (!installedModules.get("dfreds-convenient-effects")) {
      const notActive = game.i18n?.localize("midi-qol.Inactive") ?? "Inactive";
      const ceFlankingKeys = ["ceonly", "ceflanked", "ceflankedNoconga"];
      for (const key of ceFlankingKeys) {
        if (key in checkFlankingOptionsLocalized) {
          checkFlankingOptionsLocalized[key] = withOptionLabel(checkFlankingOptions[key], `${i18n(checkFlankingOptions[key])} - ${notActive}`);
        }
      }
      const ceEffectKeys = ["itempri", "cepri", "both"];
      for (const key of ceEffectKeys) {
        if (key in autoCEEffectsOptionsLocalized) {
          autoCEEffectsOptionsLocalized[key] = withOptionLabel(autoCEEffectsOptions[key], `${i18n(autoCEEffectsOptions[key])} - ${notActive}`);
        }
      }
    }

    let statusEffectList = CONFIG.statusEffects.map((se) => {
      let name = i18n(se.name);
      if (se.id.startsWith("Convenient Effect")) name = `${name} (CE)`;
      return { id: se.id, name: name }
    });

    if (ceInterface) {
      statusEffectList = statusEffectList.concat(ceInterface.findEffects().map(ae => ({ id: `z${ae.flags["dfreds-convenient-effects"].ceEffectId}`, name: `${ae.name} (CE)` })));
    }
    let StatusEffectOptions = statusEffectList.reduce((acc, { id, name }) => { acc[id] = name; return acc }, { "none": "None" });
    const vitalityDeathRequiresOptions = {
      "vitalityOnly": "midi-qol.VitalityDeathRequires.VitalityOnly",
      "vitalityAndHP": "midi-qol.VitalityDeathRequires.VitalityAndHP"
    };
    let context: any = {
      configSettings,
      features: SETTINGS_FEATURES.map(f => ({ id: f.id, label: i18n(f.label), hint: i18n(featureHint(f.id)), section: f.section, core: !!f.core, levels: f.levels.map(l => ({ id: l.id, label: i18n(l.label) })) })),
      profiles: allProfiles().map(p => ({ id: p.id, label: p.custom ? p.label : i18n(p.label) })),
      autoCheckHitOptions,
      autoTargetOptions: autoTargetOptionsLocalized,
      defaultOtherActivityOptions,
      rangeTargetOptions,
      requiresTargetsOptions,
      autoCheckSavesOptions,
      saveResultsOptions,
      hitResultsOptions,
      saveSummaryStyleOptions,
      chatCardSummariesOptions,
      autoRollDamageOptions,
      removeButtonsOptions,
      criticalDamage,
      criticalDamageChoices,
      autoApplyDamageOptions,
     
      playerDamageCardOptions,
      damageImmunitiesOptions,
      showItemDetailsOptions,
      doReactionsOptions,
      wallsBlockRangeOptions,
      visionTestHeightOptions,
      templateOriginHeightOptions,
      templatePlacedOriginOptions,
      gmDoReactionsOptions,
      AutoCEEffectsOptions: autoCEEffectsOptionsLocalized,
      showReactionAttackRollOptions,
      CoverCalculationOptions,
      distanceMeasurementOptions,
      RecordAOOOptions: recordAOOOptions,
      EnforceReactionsOptions: EnforceReactionsOptions,
      EnforceMovementOptions: EnforceMovementOptions,
      // The table's HUD per role; one whose module is off stays chosen, so saving doesn't change it
      HudRoles: HUD_ROLES.map(role => {
        const stored = String((configSettings as unknown as Record<string, unknown>)[ROLE_DEFAULT_KEY[role]] ?? "") || tableChoice(role);
        const choices = hudChoices(role);
        return { role, name: ROLE_DEFAULT_KEY[role], label: i18n(`midi-qol.Hud.Role.${role}`), hint: i18n(`midi-qol.Hud.RoleHint.${role}`),
          choices: stored in choices ? choices : { ...choices, [stored]: stored }, selected: stored };
      }),
      // Each generic action's range and sight (the genericActionReach setting), with what it defaults to
      GenericActionReach: reachSections(),
      // How each generic action with more than one way is carried out: a choice field each, drawn from the field
      ActionProviders: providerChoices(),
      // Who overlays and rules come from: each source's switch and priority (the RuleSources setting)
      OverlaySources: overlaySources(),
      catActive: !!game.modules.get("cat")?.active,
      GenericActionReachModes: { feet: "midi-qol.GenericActions.ReachRows.feet", reach: "midi-qol.GenericActions.ReachRows.reach", any: "midi-qol.GenericActions.ReachRows.any" },
      OpportunityAttacksOptions: OpportunityAttacksOptions,
      ForcedMovementProviderOptions: ForcedMovementProviderOptions,
      ProneStandingOptions: ProneStandingOptions,
      HideRequirementOptions: HideRequirementOptions,
      AutoEffectsOptions: autoEffectsOptions,
      RequireMagicalOptions: requireMagicalOptions,
      hasConvenientEffects: installedModules.get("dfreds-convenient-effects"),
      gmAttackDisplayOptions,
      gmDamageDisplayOptions,
      gmDsnDisplayOptions,
      blindRollDisplayOptions,
      checkFlankingOptions: checkFlankingOptionsLocalized,
      flankingBonusOptions,
      coloredBorders,
      coloredBordersOptions,
      playerRollSavesOptions: playerRollSavesOptionsLocalized,
      rollNPCSavesOptions: rollNPCSavesOptionsLocalized,
      rollAlternateOptions,
      ConsumeResourceOptions: consumeResourceOptions,
      AddDeadOptions: addDeadOptions,
      AverageDamageOptions: averageDamageOptions,
      RemoveConcentrationEffectsOptions: removeConcentrationEffectsOptions,
      IncapacitatedOptions: incapacitatedOptions,
      CheckRangeOptions: checkRangeOptions,
      TargetMustBeSeenOptions: targetMustBeSeenOptions,
      InvisAdvantageOptions: invisAdvantageOptions,
      HiddenAdvantageOptions,
      ConfirmAttackDamageOptions: confirmAttackDamageOptions,
      LegendaryResistanceOptions: legendaryResistanceOptions,
      ChallengeModeArmorOptions: challengeModeArmorOptions,
      RollSkillsBlindOptions: foundry.utils.mergeObject({ "all": "All" }, Object.keys(GameSystemConfig.skills).reduce((acc, s) => { acc[s] = GameSystemConfig.skills[s].label; return acc }, {})),
      RollSavesBlindOptions: foundry.utils.mergeObject({ "all": "All", "death": i18n("DND5E.DeathSave") }, Object.keys(GameSystemConfig.abilities).reduce((acc, s) => { acc[s] = GameSystemConfig.abilities[s].label; return acc }, {})),
      RollChecksBlindOptions: foundry.utils.mergeObject({ "all": "All" }, Object.keys(GameSystemConfig.abilities).reduce((acc, s) => { acc[s] = GameSystemConfig.abilities[s].label; return acc }, {})),
      midiPropertiesTabOptions: CONST.USER_ROLE_NAMES,
      rulesTextCompendiumOptions: rulesTextCompendiumChoices(),
      templateSnappingOptions: {
        "full": i18n("midi-qol.TemplateSnapping.Full"),
        "half": i18n("midi-qol.TemplateSnapping.Half"),
      },
      StatusEffectOptions,
      vitalityDeathRequiresOptions,
      SaveDROrderOptions: saveDROrderOptions,
      ColorOptions: colorList.reduce((acc, c) => { acc[c] = c; return acc }, { "Delete": "Delete" }),
      DoConcentrationCheckOptions: doConcentrationCheckOptions,
      ActivationAutomationOptions: activationAutomationOptions,
      messageModes: Object.fromEntries(Object.entries(CONFIG.ChatMessage.modes).filter(([mode]) => mode !== "ic").map(([mode, { label }]) => [mode, label])),
      searchSkillOptions: Object.fromEntries(Object.entries((CONFIG.DND5E as { skills?: Record<string, { label?: string }> }).skills ?? {}).map(([id, skill]) => [id, i18n(skill.label ?? id)])),
      fastForwardOptions: {
        attack: i18n("midi-qol.fastForwardOptions.attack"),
        damage: i18n("midi-qol.fastForwardOptions.damage"),
        check: i18n("midi-qol.fastForwardOptions.check"),
        save: i18n("midi-qol.fastForwardOptions.save"),
        skill: i18n("midi-qol.fastForwardOptions.skill"),
        tool: i18n("midi-qol.fastForwardOptions.tool"),
      },
      preferredGMOptions: game.users?.filter(user => user.isGM).reduce((acc, user) => {
        acc[user.id] = user.name ?? "";
        return acc;
      }, { "": i18n("None") } as Record<string, string>),
    };
    // Settings other modules registered: by module and group, each field named by its place in the list
    const groups = new Map<string, { title: string, settings: object[] }>();
    registeredSettings().forEach((declaration, index) => {
      const title = `${game.modules.get(declaration.module)?.title ?? declaration.module}: ${declaration.group}`;
      if (!groups.has(title)) groups.set(title, { title, settings: [] });
      groups.get(title)!.settings.push({ ...declaration, index, label: declaration.label ?? declaration.key,
        value: settingValue(declaration.module, declaration.key) });
    });
    context.registeredGroups = [...groups.values()];
    // The Services tab: what the table can choose, from the registry as it stands
    const listedRules = optionalRulesApi.list();
    context.serviceBlocks = serviceBlocks(listedRules, isOwnRuleSetting, configSettings.services);
    // A service with nothing to choose or set (one provider, always in use) is listed only when every service is asked for
    const plainStep = new Map<string, boolean>();
    // A rule's settings are drawn once, all together, where they first come up (flanking: at the Flanking service, not
    // again at each service the rule adds to, where it is a line with its tick)
    const together = new Map<string, string[]>();
    for (const block of context.serviceBlocks) for (const member of block.members) for (const name of member.copies) if ((together.get(name)?.length ?? 0) < member.copies.length) together.set(name, member.copies);
    // Not available because a setting has it off (a rule that is off; midi's own flanking while Flanking is None), not
    // because its module isn't active
    for (const block of context.serviceBlocks) for (const member of block.members)
      member.switchedOff = !member.available && (member.copies.length > 0 || member.id === "midi-qol" && (block.copies?.length ?? 0) > 0);
    const drawn = new Set<string>();
    const once = (names: string[]) => [...new Set(names.flatMap(name => together.get(name) ?? [name]))].filter(name => !drawn.has(name) && !!drawn.add(name));
    for (const block of context.serviceBlocks) {
      block.copies = once(block.copies ?? []);
      for (const member of block.members) member.copies = once(member.copies);
    }
    for (const block of context.serviceBlocks) {
      block.plain = !block.choice && !block.settings?.length && !block.copies?.length && block.members.every(member => !member.settings?.length && !member.copies?.length);
      plainStep.set(block.step, (plainStep.get(block.step) ?? true) && block.plain);

    }
    for (const block of context.serviceBlocks) block.stepPlain = plainStep.get(block.step);
    // Rules other modules declared (MidiQOL.optionalRules.declare): drawn from what they declared
    context.declaredRules = declaredRuleRows(listedRules, isOwnRuleSetting);
    context.hasDeclaredRules = context.declaredRules.length > 0;
    context.hasActionProviders = context.ActionProviders.length > 0;
    // Targeting rules people know from the Measurement tab: shown at their step, set where they are
    context.ruleCopies = [["coverCalculation", "cover"], ["wallsBlockRange", "cover"], ["checkRange", "distance"]].map(([key, section]) =>
      ({ mirrors: `optionalRules.${key}`, tab: "midi-qol.Config.Tabs.measurement", goto: `measurement:${section}` }));
    context = foundry.utils.mergeObject(await super._prepareContext(options), context, { inplace: false });
    context.concentrationDisabled =safeGetGameSetting("dnd5e", "disableConcentration");
    for (const key of Object.values(DND5E_ROWS)) {
      const value = safeGetGameSetting("dnd5e", key);
      if (value === undefined) continue;
      context[`${key}Options`] = game.settings.settings.get(`dnd5e.${key}` as never)?.choices;
      context[`${key}Value`] = value;
    }
    if (debugEnabled > 0) warn("Config Panel: getData ", context)
    return context;
  }

  changeTab(tab, group, options?) {
    super.changeTab(tab, group, options);
    this.activeTab = tab;
  }

  async _preparePartContext(partId, context) {
    // @ts-expect-error shhh
    const partContext = await super._preparePartContext(partId, context);
    // @ts-expect-error it's okay
    if (partId in (partContext.tabs ?? {})) partContext.tab = partContext.tabs[partId];
    if (SETTINGS_SECTIONS.some(section => section.tab === partId)) {
      // @ts-expect-error the part's own context
      partContext.sections = sectionsFor(partId, partContext);
      // @ts-expect-error the part's own context
      partContext.tabLabel = i18n(`midi-qol.Config.Tabs.${partId}`);
      // @ts-expect-error the part's own context
      partContext.gmLabel = i18n("midi-qol.Config.Tabs.gm"); partContext.playerLabel = i18n("midi-qol.Config.Tabs.player");
    }
    return partContext;
  }

  /** Rows of every tab whose words, key or former tab match; every tab is shown while there is a term */
  _onSearch(term: string) {
    const wanted = term.toLowerCase().trim();
    const root = this.element as HTMLElement;
    root.classList.toggle("midi-qol-searching", !!wanted);
    const matches = (el: HTMLElement) => !wanted || `${el.innerText} ${el.dataset.search ?? ""}`.toLowerCase().includes(wanted);
    for (const box of Array.from(root.querySelectorAll<HTMLElement>("section.tab .midi-qol-box"))) {
      const rows = Array.from(box.querySelectorAll<HTMLElement>(":scope > .form-group, :scope > .midi-qol-setting-part, :scope > .midi-qol-overview-row"));
      // A box whose heading matches shows whole; else the rows that match
      const whole = !rows.length || matches(box.querySelector<HTMLElement>(":scope > .heading") ?? document.createElement("span")) && !!wanted && !!box.querySelector(":scope > .heading");
      let any = false;
      for (const row of rows) { const show = whole || matches(row); row.style.display = show ? "" : "none"; any ||= show; }
      box.style.display = !wanted || any || (!rows.length && matches(box)) ? "" : "none";
    }
    for (const tab of Array.from(root.querySelectorAll<HTMLElement>("section.tab")))
      tab.classList.toggle("midi-qol-search-empty", !!wanted && !Array.from(tab.querySelectorAll<HTMLElement>(".midi-qol-box")).some(box => box.style.display !== "none"));
  }

  async _onRender(context, options) {
    super._onRender(context, options);
    this.element.querySelector("[data-midi-open-turnhud]")?.addEventListener("click", () => openTurnHudConfig());
    for (const button of Array.from(this.element.querySelectorAll<HTMLElement>("[data-midi-open]")))
      button.addEventListener("click", () => SETTINGS_OPENERS[button.dataset.midiOpen ?? ""]?.open(this));
    this.element.querySelector("#midi-qol-reset-config")?.addEventListener("click", () => void confirmResetSettings());
    // A feature's other settings shown only while its first setting is on (data-midi-reveal="<its name>", or several
    // names: any of them on; "!<name>": while that one is off). On: a ticked box, a choice other than none / off, a
    // number above 0, some text.
    const form = this.element as HTMLElement;
    const control = (name: string) => form.querySelector<HTMLInputElement | HTMLSelectElement>(`[name="${name}"]`);
    const isOn = (name: string) => {
      const c = control(name);
      if (!c) return true;
      if (c instanceof HTMLInputElement && c.type === "checkbox") return c.checked;
      return !["", "none", "off", "0"].includes(String(c.value).trim());
    };
    const names = (el: HTMLElement) => (el.dataset.midiReveal ?? "").split(",").map(n => n.trim()).filter(Boolean);
    const shownBy = (name: string) => name.startsWith("!") ? !isOn(name.slice(1)) : isOn(name);
    const revealed = Array.from(form.querySelectorAll<HTMLElement>("[data-midi-reveal]"));
    const reveal = () => { for (const el of revealed) el.hidden = !names(el).some(shownBy); };
    for (const name of new Set(revealed.flatMap(names))) control(name.replace(/^!/, ""))?.addEventListener("change", reveal);
    reveal();
    // A copy of a control drawn on another tab (data-midi-copy="<its name>"): the control itself again, without a name,
    // so the form holds one value; changing either changes the other. data-midi-readonly: it only follows.
    for (const slot of Array.from(form.querySelectorAll<HTMLElement>("[data-midi-copy]"))) {
      const real = control(slot.dataset.midiCopy ?? "");
      const row = slot.closest<HTMLElement>("[data-midi-copy-row]");
      // No such control in this panel (another module's setting, a list of choices): no row
      if (!real || !(real instanceof HTMLInputElement || real instanceof HTMLSelectElement)) { row?.remove(); continue; }
      const copy = real.cloneNode(true) as HTMLInputElement | HTMLSelectElement;
      copy.removeAttribute("name");
      copy.removeAttribute("id");
      copy.dataset.midiCopyOf = real.name;
      if (slot.dataset.midiReadonly !== undefined) copy.disabled = true;
      const box = (el: HTMLInputElement | HTMLSelectElement): el is HTMLInputElement => el instanceof HTMLInputElement && el.type === "checkbox";
      const follow = (from: HTMLInputElement | HTMLSelectElement, to: HTMLInputElement | HTMLSelectElement) => {
        if (box(from) && box(to)) to.checked = from.checked; else to.value = from.value;
      };
      follow(real, copy);
      copy.addEventListener("change", () => { follow(copy, real); real.dispatchEvent(new Event("change", { bubbles: true })); });
      real.addEventListener("change", () => follow(real, copy));
      real.addEventListener("input", () => follow(real, copy));
      slot.replaceWith(copy);
      // Its own row's label, so both read the same
      const label = row?.querySelector("label");
      if (label && !label.textContent?.trim()) label.textContent = real.closest(".form-group")?.querySelector("label")?.textContent?.trim() ?? real.name;
    }
    this.element.querySelector(".itemTypeListEdit")?.addEventListener("click", event => {
      const options = Object.entries(CONFIG.Item.typeLabels).filter(kv => !["backpack", "base"].includes(kv[0])).map(([k, v]) => ({ value: k, label: i18n(v ?? k), selected: configSettings.itemTypeList?.includes(k) }));
      options.sort((a, b) => a.label.compare(b.label));
      DialogV2.prompt<foundry.applications.api.DialogV2.PromptConfig>({
        id: "midi-qol-item-selector",
        content: foundry.applications.fields.createMultiSelectInput({
          type: "checkboxes",
          name: "items",
          options
        }).outerHTML,
        window: { title: "Show Item Details" },
        position: {
          height: "auto"
        },
        ok: {
          label: "DND5E.TraitSave",
          icon: "fa-solid fa-floppy-disk",
          callback: (evt, button) => {
            const data = new foundry.applications.ux.FormDataExtended(button.form as HTMLFormElement);
            // @ts-expect-error
            if (data) configSettings.itemTypeList = data.object?.items ?? configSettings.itemTypeList;
          }
        },
        rejectClose: false
      });
    });
    this.element.querySelector("#midi-qol-export-config")?.addEventListener("click", exportSettingsToJSON);
    this.element.querySelector("#midi-qol-import-config")?.addEventListener("click", async () => {
      if (await importFromJSONDialog()) this.close();
    });
    for (const elem of Array.from(this.element.querySelectorAll(".midi-qol-blind-select"))) {
      elem.addEventListener("mouseenter", this.selectHover.bind(this));
      elem.addEventListener("mouseleave", this.selectHoverOut.bind(this));
    }
    wireOverview(this);
    wireChoiceHints(this.element as HTMLElement);
    // A tab's short name where it has one; its tooltip: its full name and the sections on it
    for (const tab of Array.from(form.querySelectorAll<HTMLElement>("nav [data-tab]"))) {
      const short = `midi-qol.Config.TabsShort.${tab.dataset.tab}`;
      if (game.i18n?.has(short)) (tab.querySelector("span") ?? tab).textContent = i18n(short);
      const headings = Array.from(form.querySelectorAll<HTMLElement>(`section.tab[data-tab="${tab.dataset.tab}"] .midi-qol-box:not([hidden]):not(.midi-qol-service-plain) > .heading`))
        .map(heading => heading.textContent?.trim() ?? "").filter(Boolean);
      const listed = headings.length > 10 ? [...headings.slice(0, 10), "…"] : headings;
      tab.dataset.tooltipHtml = [`<strong>${foundry.utils.escapeHTML(i18n(`midi-qol.Config.Tabs.${tab.dataset.tab}`))}</strong>`, ...listed.map(text => foundry.utils.escapeHTML(text))].join("<br>");
    }
    // The Modules tab only when a module has registered settings
    const modulesTab = form.querySelector<HTMLElement>('nav [data-tab="modules"]');
    if (modulesTab) modulesTab.hidden = !context.registeredGroups?.length;
    // A setting that lives on another tab: its name and a link to it there
    for (const label of Array.from(form.querySelectorAll<HTMLElement>("[data-midi-label-of]")))
      label.textContent = control(label.dataset.midiLabelOf ?? "")?.closest(".form-group")?.querySelector("label")?.textContent?.trim() ?? "";
    for (const link of Array.from(form.querySelectorAll<HTMLElement>("section.tab:not(#midi-config-overview) [data-goto]")))
      link.addEventListener("click", () => showSection(this, link.dataset.goto ?? "", { back: true }));
    // Descriptions are one line until their row is clicked, or all are asked for (remembered for the user)
    const hints = form.querySelector<HTMLInputElement>("[data-midi-hints]");
    const showHints = (open: boolean) => form.classList.toggle("midi-qol-hints-open", open);
    if (hints) {
      hints.checked = !!game.settings.get("midi-qol", "SettingsHintsOpen");
      showHints(hints.checked);
      hints.addEventListener("change", () => { showHints(hints.checked); void game.settings.set("midi-qol", "SettingsHintsOpen", hints.checked); });
    }
    for (const note of Array.from(form.querySelectorAll<HTMLElement>("section.tab .form-group > .notes")))
      note.addEventListener("click", () => note.classList.toggle("midi-qol-hint-open"));
    const everyService = form.querySelector<HTMLInputElement>("[data-midi-services-all]");
    everyService?.addEventListener("change", () => form.classList.toggle("midi-qol-services-all", everyService.checked));
    // What is saved, and a note while the form differs from it
    this.#saved = this.#state();
    this.window.close?.addEventListener("click", () => { this.#closedByHand = true; }, { capture: true });
    form.addEventListener("keydown", event => { if (event.key === "Escape") this.#closedByHand = true; }, { capture: true });
    const unsaved = form.querySelector<HTMLElement>(".midi-qol-unsaved");
    const noteUnsaved = () => { if (unsaved) unsaved.hidden = this.#state() === this.#saved; };
    form.addEventListener("change", noteUnsaved);
    form.addEventListener("input", noteUnsaved);
    noteUnsaved();
    // @ts-expect-error
    this.element.querySelector('input[type="search"]')?.addEventListener("input", (e) => { this._onSearch(e.currentTarget?.value) });
  }

  selectHover(event) {
    const target = event.currentTarget;
    target.focus();
  }
  selectHoverOut(event) {
    const target = event.currentTarget;
    target.blur();
  }

  async _preClose(options) {
    await super._preClose(options);
    if (this.configHookId) Hooks.off("midi-qol.ConfigSettingsChanged", this.configHookId);
  }

  static async #onSubmit(event, form, formData, submitOptions: { apply?: boolean } = {}) {
    const realData = formData.object;
    let needReload = false;
    // The modules' registered settings: their own game settings, not midi's config
    const registeredList = registeredSettings();
    const flat = foundry.utils.flattenObject(realData);
    for (const [path, value] of Object.entries(flat)) {
      const match = /^midiRegistered\.(\d+)$/.exec(path);
      const declaration = match ? registeredList[Number(match[1])] : undefined;
      if (declaration && game.user?.can("SETTINGS_MODIFY")) await Reflect.apply(game.settings.set, game.settings, [declaration.module, declaration.key, value]);
    }
    // midi's own game settings drawn in the panel: each saved as itself, when changed
    for (const [key, value] of Object.entries((foundry.utils.expandObject(realData) as Record<string, Record<string, unknown>>)[GAME_SETTING] ?? {})) {
      const now = game.settings?.get(MODULE_ID, key as never) as unknown;
      if (sameValue(now, value) || !game.user?.can("SETTINGS_MODIFY")) continue;
      await game.settings?.set(MODULE_ID, key as never, value as never);
      if ((game.settings?.settings.get(`${MODULE_ID}.${key}` as never) as { requiresReload?: boolean } | undefined)?.requiresReload) needReload = true;
    }
    delete realData[GAME_SETTING];
    for (const path of Object.keys(realData)) if (path.startsWith(`${GAME_SETTING}.`)) delete realData[path];
    delete realData.midiRegistered;
    for (const path of Object.keys(realData)) if (path.startsWith("midiRegistered.")) delete realData[path];
    // The Services tab's choices: stored whole (a service's id may hold dots, so they are read from the flat form)
    const chosen: Record<string, string | undefined> = {};
    for (const [path, value] of Object.entries(flat))
      if (path.startsWith("midiServices.")) chosen[path.slice("midiServices.".length)] = typeof value === "string" ? value : undefined;
    // Other modules' rules: each setting saved by the rule's own setter, when changed
    const declared = declaredRuleRows(optionalRulesApi.list(), isOwnRuleSetting);
    for (const rule of declared) for (const setting of rule.settings) {
      const value = flat[setting.name];
      if (value === undefined || sameValue(setting.value, value) || !game.user?.can("SETTINGS_MODIFY")) continue;
      await optionalRulesApi.set(rule.id, setting.key, value);
    }
    // Settings a service, provider or contributor declared: each saved through its own storage, when changed
    const blocks = serviceBlocks(optionalRulesApi.list(), isOwnRuleSetting, configSettings.services);
    for (const row of blocks.flatMap(block => [...(block.settings ?? []), ...block.members.flatMap(member => member.settings ?? [])])) {
      const value = flat[row.name];
      if (value === undefined || sameValue(row.value, value) || !game.user?.can("SETTINGS_MODIFY")) continue;
      await row.save(value);
    }
    // After those: what midi keeps for them is in the same stored object
    const services = storedServiceChoices(chosen, configSettings.services);
    delete realData.midiServices;
    delete realData.midiRule;
    delete realData.midiServiceSetting;
    for (const path of Object.keys(realData)) if (path.startsWith("midiServices.") || path.startsWith("midiRule.") || path.startsWith("midiServiceSetting.")) delete realData[path];
    // The generic actions' rows, stored apart (the genericActionReach setting); a row left at its default is not stored
    const reachForm = (foundry.utils.expandObject(realData) as { midiGenericActionReach?: Record<string, { id?: string, mode?: string, feet?: number | string, sight?: boolean }> }).midiGenericActionReach;
    if (reachForm && game.user?.can("SETTINGS_MODIFY")) {
      const stored = { ...storedReach() };
      const defaults = new Map(reachRows().map(row => [row.id, row.fallback]));
      for (const row of Object.values(reachForm)) {
        if (!row.id) continue;
        const range: ReachRange = row.mode === "reach" ? "reach" : row.mode === "any" ? "any" : Math.max(0, Number(row.feet) || 0);
        delete stored[row.id];
        const fallback = defaults.get(row.id);
        if (!fallback) continue;
        if (range !== fallback.range || !!row.sight !== fallback.sight) stored[row.id] = { range, sight: !!row.sight };
      }
      await game.settings?.set("midi-qol", "genericActionReach" as never, stored as never);
    }
    // How each action is carried out (the genericActionProviders setting): the fields in the order they were drawn
    const byForm = (foundry.utils.expandObject(realData) as { midiActionProvider?: Record<string, string> }).midiActionProvider;
    if (byForm && game.user?.can("SETTINGS_MODIFY"))
      await game.settings?.set("midi-qol", "genericActionProviders" as never, Object.fromEntries(providerChoices().flatMap(({ id }, index) => byForm[index] ? [[id, byForm[index]]] : [])) as never);
    const sourceRows = (foundry.utils.expandObject(realData) as { midiOverlaySources?: Record<string, { id?: string, priority?: number | string, on?: boolean }> }).midiOverlaySources;
    if (sourceRows && game.user?.can("SETTINGS_MODIFY")) await setOverlaySources(Object.values(sourceRows));
    delete realData.midiOverlaySources;
    for (const path of Object.keys(realData)) if (path.startsWith("midiOverlaySources.")) delete realData[path];
    delete realData.midiGenericActionReach;
    for (const path of Object.keys(realData)) if (path.startsWith("midiGenericActionReach.")) delete realData[path];
    for (const path of Object.keys(realData)) if (path === "midiActionProvider" || path.startsWith("midiActionProvider.")) delete realData[path];
    realData.itemTypeList = configSettings.itemTypeList;

    // dnd5e's own settings, not midi's config
    for (const [control, key] of Object.entries(DND5E_ROWS)) {
      if (realData[control] === undefined) continue;
      if (realData[control] !== safeGetGameSetting("dnd5e", key)) await game.settings.set("dnd5e", key as never, realData[control] as never);
      delete realData[control];
    }

    let newSettings = foundry.utils.mergeObject(configSettings, realData, { overwrite: true, inplace: false });
    // Replaced, not merged: a choice taken away is gone
    newSettings.services = services;
    if (game.user?.can("SETTINGS_MODIFY")) {
      await game.settings.set("midi-qol", "ConfigSettings", newSettings);
      if (needReload) foundry.applications.settings.SettingsConfig.reloadConfirm({world: true});
      else if (submitOptions.apply) ui.notifications?.info(i18n("midi-qol.Config.Applied"));
    }
  }
}

async function importFromJSONDialog() {
  const file = await chooseJsonFile(i18n("midi-qol.Import.SettingsTitle"));
  if (!file) return false;
  try {
    await importSettingsFromJSON(file.text);
    return true;
  } catch (err) {
    error("importing settings from", file.name, err);
    ui.notifications?.error(i18n("midi-qol.Import.BadFile"));
    return false;
  }
}

/**
 * The authoring settings (how items are written and handled: rules text, the condition editor, macros, overlays, who
 * may edit rules) in a window of their own, drawn and saved as the panel's tabs are.
 */
export class AuthoringConfig extends ConfigPanel {
  static override DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions = {
    id: "midi-qol-authoring",
    window: { title: "midi-qol.Authoring.Menu.Name" },
    position: { width: 720, height: 640 }
  };

  static override PARTS = {
    authoring: { template: TAB_TEMPLATE },
    footer: { template: "modules/midi-qol/templates/apps/ConfigPanel/footer.hbs" }
  } as unknown as typeof ConfigPanel.PARTS;

  static override TABS = {
    sheet: { tabs: [{ id: "authoring" }], initial: "authoring", labelPrefix: "midi-qol.Config.Tabs" }
  } as unknown as Record<string, foundry.applications.api.ApplicationV2.TabsConfiguration>;

  override get title() { return i18n("midi-qol.Authoring.Menu.Name"); }
}

const colorList = [
  `AliceBlue`,
  `AntiqueWhite`,
  `Aqua`,
  `Aquamarine`,
  `Azure`,
  `Beige`,
  `Bisque`,
  `Black`,
  `BlanchedAlmond`,
  `Blue`,
  `BlueViolet`,
  `Brown`,
  `BurlyWood`,
  `CadetBlue`,
  `Chartreuse`,
  `Chocolate`,
  `Coral`,
  `CornflowerBlue`,
  `Cornsilk`,
  `Crimson`,
  `Cyan`,
  `DarkBlue`,
  `DarkCyan`,
  `DarkGoldenRod`,
  `DarkGray`,
  `DarkGrey`,
  `DarkGreen`,
  `DarkKhaki`,
  `DarkMagenta`,
  `DarkOliveGreen`,
  `Darkorange`,
  `DarkOrchid`,
  `DarkRed`,
  `DarkSalmon`,
  `DarkSeaGreen`,
  `DarkSlateBlue`,
  `DarkSlateGray`,
  `DarkSlateGrey`,
  `DarkTurquoise`,
  `DarkViolet`,
  `DeepPink`,
  `DeepSkyBlue`,
  `DimGray`,
  `DimGrey`,
  `DodgerBlue`,
  `FireBrick`,
  `FloralWhite`,
  `ForestGreen`,
  `Fuchsia`,
  `Gainsboro`,
  `GhostWhite`,
  `Gold`,
  `GoldenRod`,
  `Gray`,
  `Grey`,
  `Green`,
  `GreenYellow`,
  `HoneyDew`,
  `HotPink`,
  `IndianRed`,
  `Indigo`,
  `Ivory`,
  `Khaki`,
  `Lavender`,
  `LavenderBlush`,
  `LawnGreen`,
  `LemonChiffon`,
  `LightBlue`,
  `LightCoral`,
  `LightCyan`,
  `LightGoldenRodYellow`,
  `LightGray`,
  `LightGrey`,
  `LightGreen`,
  `LightPink`,
  `LightSalmon`,
  `LightSeaGreen`,
  `LightSkyBlue`,
  `LightSlateGray`,
  `LightSlateGrey`,
  `LightSteelBlue`,
  `LightYellow`,
  `Lime`,
  `LimeGreen`,
  `Linen`,
  `Magenta`,
  `Maroon`,
  `MediumAquaMarine`,
  `MediumBlue`,
  `MediumOrchid`,
  `MediumPurple`,
  `MediumSeaGreen`,
  `MediumSlateBlue`,
  `MediumSpringGreen`,
  `MediumTurquoise`,
  `MediumVioletRed`,
  `MidnightBlue`,
  `MintCream`,
  `MistyRose`,
  `Moccasin`,
  `NavajoWhite`,
  `Navy`,
  `OldLace`,
  `Olive`,
  `OliveDrab`,
  `Orange`,
  `OrangeRed`,
  `Orchid`,
  `PaleGoldenRod`,
  `PaleGreen`,
  `PaleTurquoise`,
  `PaleVioletRed`,
  `PapayaWhip`,
  `PeachPuff`,
  `Peru`,
  `Pink`,
  `Plum`,
  `PowderBlue`,
  `Purple`,
  `Red`,
  `RosyBrown`,
  `RoyalBlue`,
  `SaddleBrown`,
  `Salmon`,
  `SandyBrown`,
  `SeaGreen`,
  `SeaShell`,
  `Sienna`,
  `Silver`,
  `SkyBlue`,
  `SlateBlue`,
  `SlateGray`,
  `SlateGrey`,
  `Snow`,
  `SpringGreen`,
  `SteelBlue`,
  `Tan`,
  `Teal`,
  `Thistle`,
  `Tomato`,
  `Turquoise`,
  `Violet`,
  `Wheat`,
  `White`,
  `WhiteSmoke`,
  `Yellow`,
  `YellowGreen`,
]