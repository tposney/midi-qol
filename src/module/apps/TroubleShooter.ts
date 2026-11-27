import { entries, serviceProblems, type ServiceProblem } from "../api/services.js";
import { automationReport } from "../lib/entries/overlays.js";
import { removeWorldTerm, vocabularyReport, type VocabularyTermRow } from "../lib/entries/vocabulary.js";
import { setSetting, unmetSettingNeeds } from "../services/settingNeeds/service.js";
import { chooseJsonFile } from "../lib/fileDialogs.js";
import { i18n, i18nFormat, systemConcentrationId } from "../../midi-qol.js";
import { ModuleReviewDialog } from "./ModuleReviewDialog.js";
import { autoApplyDamageOptions, autoCEEffectsOptions, autoCheckHitOptions, autoCheckSavesOptions, autoEffectsOptions, autoTargetOptions, CheckedAuthorsList, checkedModuleList, checkMechanic, collectModuleData, collectSettingData, configSettings, coverCalculationOptions, enableWorkflow, exportSettingsToJSON, fetchParams, importSettingsFromJSON, rangeTargetOptions, safeGetGameSetting } from "../settings.js";
import { USEFUL_MODULE_VERSIONS, getModuleVersion, installedModules } from "../setupModules.js";
import { featureOverlapProblems } from "../featureOverlaps.js";
import { fillAllRulesText, itemsLackingRulesText } from "../lib/rulesText.js";
const { ApplicationV2, DialogV2, HandlebarsApplicationMixin } = foundry.applications.api;

const minimumMidiVersion = "11.0.7";

/** midi's chat message types (dnd5e's usage card carries midi's data model) */
const MIDI_MESSAGE_TYPES = ["usage", "midi-qol.damage", "midi-qol.note"];

/** The world's chat messages of midi's types that fail their data model */
function invalidMidiMessages(): ChatMessage.Implementation[] {
  const messages = game.messages;
  if (!messages) return [];
  return [...messages.invalidDocumentIds]
    .map(id => messages.getInvalid(id, { strict: false }) as ChatMessage.Implementation | undefined)
    .filter((message): message is ChatMessage.Implementation => !!message && MIDI_MESSAGE_TYPES.includes(message._source.type as string));
}

export class TroubleShooter extends HandlebarsApplicationMixin(ApplicationV2) {
  public static errors: { timestamp: number, timeString: string, error: any, message: string | undefined }[] = [];
  public static MAX_ERRORS = 10;
  static _data: TroubleShooterData;
  public static set data(data) { this._data = data };
  public static get data() { return this._data }
  // @ts-expect-error will be replaced in v2 anyway (which I have yet to do)
  _fixerId: number;
  // @ts-expect-error will be replaced in v2 anyway (which I have yet to do)
  _fixerFuncs: Array<(app) => void>
  get nextFixerId() { this._fixerId += 1; return this._fixerId }
  _hookId;

  constructor(...args) {
    super(...args);
    TroubleShooter.data = TroubleShooter.collectTroubleShooterData();
    //@ts-expect-error
    this._hookId = Hooks.on("midi-qol.TroubleShooter.recordError", (errorDetail) => {
      if (TroubleShooter.data.isLocal) {
        TroubleShooter.data = TroubleShooter.collectTroubleShooterData();
        this.render({force: true});
      }
    });
    return this;
  }

  // async render(options?) {
  //   await super.render(options);
  //   if (options.tab) this._tabs[0].activate(options.tab);
  //   return this;
  // }

  static override DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions = {
    id: "midi-trouble-shooter",
    classes: ["midi-trouble-shooter"],
    window: {
      title: "midi-qol.TroubleShooter.Label",
      resizable: true,
      contentClasses: ["standard-form"]
    },
    position: {
      height: "auto" as "auto",
      width: 900
    },
    form: {
      closeOnSubmit: false
    },
    actions: {
      export: TroubleShooter.#onExport,
      import: TroubleShooter.#onImport,
      refresh: TroubleShooter.#onRefresh,
      clear: TroubleShooter.#onClear,
      overwrite: TroubleShooter.#onOverwrite,
      reviewModules: TroubleShooter.#onReviewModules,
      removeTerm: TroubleShooter.#onRemoveTerm
    }
  };

  static override PARTS = {
    tabs: {template: "templates/generic/tab-navigation.hbs"},
    summary: {template: "modules/midi-qol/templates/apps/TroubleShooter/summary.hbs"},
    common: {template: "modules/midi-qol/templates/apps/TroubleShooter/common.hbs"},
    problems: {template: "modules/midi-qol/templates/apps/TroubleShooter/problems.hbs"},
    errors: {template: "modules/midi-qol/templates/apps/TroubleShooter/errors.hbs"},
    automation: {template: "modules/midi-qol/templates/apps/TroubleShooter/automation.hbs"},
    modules: {template: "modules/midi-qol/templates/apps/TroubleShooter/modules.hbs"},
    footer: {template: "templates/generic/form-footer.hbs"}
  }

  // V13 version:
  // static TABS = {
  //   sheet: {
  //     tabs: [
  //       {id: "summary"},
  //       {id: "common"},
  //       {id: "problems"},
  //       {id: "errors"},
  //       {id: "modules"}
  //     ],
  //     initial: "summary",
  //     labelPrefix: "midi-qol.TroubleShooter.Tabs"
  //   }
  // }

  // V12 version:
  tabGroups = {
    sheet: "summary"
  }

  public static recordError(err, message?: string | undefined) {
    if (!this.errors) this.errors = [];
    while (this.errors.length >= this.MAX_ERRORS) this.errors.shift();
    const timestamp = Date.now()
    const timeString = `${new Date(timestamp).toLocaleDateString()} - ${new Date(timestamp).toLocaleTimeString()}`;
    const stack = err.stack?.split("\n").map(s => removeIpAddressAndHostName(s));
    const errorDetail = { timestamp, timeString, error: { message: err.message, stack }, message };
    this.errors.push(errorDetail);
    //@ts-expect-error
    Hooks.callAll("midi-qol.TroubleShooter.recordError", errorDetail);
  }

  public static clearErrors() {
    this.errors = [];
  }
  public static logErrors() {
  }

  public static exportTroubleShooterData() {
    const data = TroubleShooter.collectTroubleShooterData();
    const filename = "fvtt-midi-qol-troubleshooter.json"
    foundry.utils.saveDataToFile(JSON.stringify(data, null, 2), "text/json", filename);
  }
  public static async importTroubleShooterDataFromJSONDialog(): Promise<boolean> {
    const file = await chooseJsonFile(i18n("midi-qol.Import.TroubleShooterTitle"), i18n("midi-qol.Import.TroubleShooterHint"));
    if (!file) return false;
    let jsonData;
    try {
      jsonData = JSON.parse(file.text);
    } catch (err) {
      ui.notifications?.error(i18n("midi-qol.Import.BadFile"));
      return false;
    }
    if (foundry.utils.isNewerVersion(minimumMidiVersion, jsonData.midiVersion ?? "0.0.0")) {
      ui.notifications?.error(i18n("midi-qol.Import.TooOld"));
      return false;
    }
    jsonData.isLocal = false;
    jsonData.fileName = file.name;
    TroubleShooter.data = jsonData;
    for (let error of TroubleShooter.data.errors) {
      error.timeString = `${new Date(error.timestamp).toLocaleDateString()} - ${new Date(error.timestamp).toLocaleTimeString()}`;
    }
    // Midi Settings Summary fields now all need to be a string. Older versions had booleans etc there so force them to string
    const midiSummary = TroubleShooter.data.summary.midiSettings;
    Object.keys(midiSummary).forEach(key => {
      if (typeof midiSummary[key] !== "string") midiSummary[key] = `${midiSummary[key]}`;
    });
    return true;
  }

  public static getDetailedSettings(moduleId: string): any {
    const returnValue = {};
    let settings = Array.from(game.settings.settings ?? []).filter(i => i[0].includes(moduleId) && i[1].namespace === moduleId);
    settings.forEach(i => {
      if (typeof i[1].name !== "string") return;
      if (!i[1].config) return;
      let value: any = safeGetGameSetting(moduleId, i[1].key);
      if (typeof value !== "string") value = JSON.stringify(value);
      returnValue[i18n(i[1].name)] = value;
    });
    return returnValue;
  }
  static async troubleShooter(app) {
    await TroubleShooter.exportTroubleShooterData();
  }

  async _onSubmit(...args): Promise<any> {
    // error("On Submit", event, options.updateData, options.preventClose, options.preventRender);
    return {};
  }

  async _preClose(options) {
    await super._preClose(options);
    //@ts-expect-error
    Hooks.off("midi-qol.TroubleShooter.recordError", this._hookId);
  }

  static #onExport(event) {
    event.preventDefault();
    event.stopPropagation();
    TroubleShooter.exportTroubleShooterData();
  }

  static async #onImport(event) {
    event.preventDefault();
    event.stopPropagation();
    if (await TroubleShooter.importTroubleShooterDataFromJSONDialog()) {
      // @ts-expect-error
      this.render({force: true})
    }
  }

  static #onRefresh(event) {
    event.preventDefault();
    event.stopPropagation();
    TroubleShooter.data = TroubleShooter.collectTroubleShooterData();
    // @ts-expect-error
    this.render({force: true});
  }

  static #onClear(event) {
    event.preventDefault();
    event.stopPropagation();
    TroubleShooter.clearErrors();
    TroubleShooter.data = TroubleShooter.collectTroubleShooterData();
    // @ts-expect-error
    this.render({force: true});
  }

  static #onOverwrite(event) {
    event.preventDefault();
    event.stopPropagation();
    // @ts-expect-error
    this.overWriteMidiSettings();
  }

  static async #onRemoveTerm(this: TroubleShooter, _event: Event, target: HTMLElement) {
    const { kind, id } = target.dataset;
    if (!kind || !id || !game.user?.isGM) return;
    await removeWorldTerm(kind as VocabularyTermRow["kind"], id);
    this.render();
  }

  static #onReviewModules(event) {
    event.preventDefault();
    event.stopPropagation();
    const modules = TroubleShooter.data?.modules;
    if (!modules || Object.keys(modules).length === 0) {
      ui.notifications?.warn(i18n("midi-qol.TroubleShooter.NoModuleData"));
      return;
    }
    const activeModules = Object.fromEntries(
      Object.entries(modules).filter(([_, mod]: [string, any]) => mod.active)
    );
    if (Object.keys(activeModules).length === 0) {
      ui.notifications?.warn(i18n("midi-qol.TroubleShooter.NoModuleData"));
      return;
    }
    new ModuleReviewDialog(activeModules).render(true);
  }

  async _onRender(context, options) {
    super._onRender(context, options);
    for (let i = 0; i < this._fixerFuncs.length; i++) {
      const id = `#fixer-${i + 1}`;
      const fixerFunc = this._fixerFuncs[i];
      const app = this;
      this.element.querySelector(id)?.addEventListener("click", function(event) {
        event.preventDefault();
        event.stopPropagation();
        fixerFunc(app);
      });
    }
  }

  async overWriteMidiSettings(): Promise<boolean> {
    if (!game.user?.isGM) {
      ui.notifications?.error("Only a GM can overwrite midi settings")
      return false;
    }
    if (TroubleShooter.data.isLocal) {
      ui.notifications?.warn(`midi-qol | Cant set midi settings - you have not loaded external trouble shooter data`)
      return false;
    }
    const overwrite = await DialogV2.confirm({
      window: { title: i18n("midi-qol.Import.OverwriteTitle") },
      content: `<p>${i18n("midi-qol.Import.OverwriteWarning")}</p>`,
      rejectClose: false,
      yes: { label: "midi-qol.Import.Overwrite", icon: "fa-solid fa-file-import", default: false },
      no: { label: "Cancel", icon: "fa-solid fa-xmark", default: true }
    });
    if (overwrite !== true) return false;
    await exportSettingsToJSON(); // Just a safety net saving of the settings
    await importSettingsFromJSON(TroubleShooter.data.midiSettings);
    Hooks.callAll("midi-qol.ConfigSettingsChanged");
    return true;
  }

  async _prepareContext(options) {
    let context: any = foundry.utils.deepClone(TroubleShooter.data);
    context = foundry.utils.mergeObject(await super._prepareContext(options), context, {inplace: false});
    context.hasIncompatible = context.summary.incompatible.length > 0;
    context.hasOutOfDate = context.summary.outOfDate.length > 0;
    context.hasPossibleOutOfData = context.summary.possibleOutOfDate.length > 0;
    context.hasProblems = context.problems.length > 0;
    context.hasErrors = context.errors.length > 0;
    context.hasFoundryModuleProblems = !foundry.utils.isEmpty(context.summary.foundryModuleIssues);
    this._fixerId = 0;
    this._fixerFuncs = [];
    const excludeFoundryWarnings = true;
    if (excludeFoundryWarnings) {
      for (let key of Object.keys(context.summary.foundryModuleIssues)) {
        const problem = context.summary.foundryModuleIssues[key];
        if (problem.error.length === 0) {
          delete context.summary.foundryModuleIssues[key];
        } else delete problem.warning;
      }
    }
    for (let problem of context.problems) {
      if (problem.problemDetail) problem.problemDetail = JSON.stringify(problem.problemDetail);
      if (problem.fixerFunc) {
        problem.hasFixerFunc = true;
        problem.fixerId = this.nextFixerId;
        this._fixerFuncs.push(problem.fixerFunc);
      }
    }
    context.buttons = [
      {
        type: "button",
        action: "refresh",
        icon: "fa-solid fa-gears",
        label: "MENU.Reload"
      },
      {
        type: "button",
        action: "clear",
        icon: "fa-solid fa-gears",
        label: "midi-qol.TroubleShooter.ClearErrors"
      },
      {
        type: "button",
        action: "export",
        icon: "fa-solid fa-floppy-disk",
        label: "SIDEBAR.Export"
      },
      {
        type: "button",
        action: "import",
        icon: "fa-solid fa-file-import",
        label: "SIDEBAR.Import"
      },
      {
        type: "button",
        action: "overwrite",
        icon: "fa-solid fa-download",
        label: "midi-qol.TroubleShooter.Overwrite"
      },
      {
        type: "button",
        action: "reviewModules",
        icon: "fa-solid fa-cubes",
        label: "midi-qol.TroubleShooter.ReviewModules"
      }
    ]
    // M11: what automates each actor's items, and the registered overlays (live, not part of the exported data)
    context.automation = await automationReport();
    context.vocabulary = { ...vocabularyReport(), canRemove: !!game.user?.isGM };
    // V12-only:
    context.tabs = this.#getTabs();
    return context;
  }

  // V12-only:
  #getTabs() {
    const tabs: Record<string, { id: string, group: string, label: string, active?: boolean, cssClass?: string }> = {
      summary: {id: "summary", group: "sheet", label: "midi-qol.TroubleShooter.Tabs.summary"},
      common: {id: "common", group: "sheet", label: "midi-qol.TroubleShooter.Tabs.common"},
      problems: {id: "problems", group: "sheet", label: "midi-qol.TroubleShooter.Tabs.problems"},
      errors: {id: "errors", group: "sheet", label: "midi-qol.TroubleShooter.Tabs.errors"},
      automation: {id: "automation", group: "sheet", label: "midi-qol.TroubleShooter.Tabs.automation"},
      modules: {id: "modules", group: "sheet", label: "midi-qol.TroubleShooter.Tabs.modules"}
    };
    // The tab shown is the one Foundry remembers (tabGroups), so a re-render keeps it and the nav marks it
    for (const tab of Object.values(tabs)) {
      tab.active = this.tabGroups[tab.group] === tab.id;
      tab.cssClass = tab.active ? "active" : "";
    }
    return tabs;
  }

  // V12-only (I think):
  async _preparePartContext(partId, context) {
    if (Object.keys(context.tabs).includes(partId)) {
      context.tab = context.tabs[partId];
    }
    return context;
  }

  public static collectTroubleShooterData() {
    let data: TroubleShooterData = {
      midiVersion: game.modules.get("midi-qol")?.version as string,
      isLocal: true,
      fileName: "Local Settings",
      summary: {},
      problems: [],
      modules: {},
      errors: {},
      midiSettings: {}
    };

    const gameVersion = game.version ?? "unknown";
    const gameSystemId = game.system?.id;
    if (!gameSystemId) return data;
    data.summary.gameSystemId = gameSystemId;
    data.summary = {
      "foundry-version": gameVersion,
      "Game System": gameSystemId,
      "Game System Version": game.system?.version,
      "midi-qol-version": game.modules.get("midi-qol")?.version,
      "Dynamic Active Effects Version": game.modules.get("dae")?.version,
      "coreSettings": {
        "Photo Sensitivity": safeGetGameSetting("core", "photosensitiveMode")
      },
      "gameSystemSettings": {
        "Diagonal Distance Setting": safeGetGameSetting(gameSystemId, "diagonalMovement"),
        "Proficiency Variant": safeGetGameSetting(gameSystemId, "proficiencyModifier"),
        "Collapse Item Cards": safeGetGameSetting(gameSystemId, "autoCollapseItemCards"),
        "Critical Damage Maximize Dice": safeGetGameSetting(gameSystemId, "criticalDamageMaxDice"),
        "Critical Damage Modifiers": safeGetGameSetting(gameSystemId, "criticalDamageModifiers"),
        "Concentration Disabled": safeGetGameSetting(gameSystemId, "disableConcentration"),
        "Attack Visibility": safeGetGameSetting(gameSystemId, "attackRollVisibility"),
        "Challenge Visibility": safeGetGameSetting(gameSystemId, "challengeVisibility"),
      },
      "moduleSettings": {}
    }
    if (canvas.scene) {
      const globalIllumination = canvas.scene?.environment?.globalLight?.enabled;
      data.summary["coreSettings"]["Scene Details"] =
        `${canvas.scene.dimensions.height} x ${canvas.scene.dimensions.width} | Size: ${canvas.scene.grid.size} | Type: ${Object.keys(CONST.GRID_TYPES)[canvas.scene.grid.type]} | Distance: ${canvas.scene.grid.distance} | Global Illumination ${globalIllumination}`;

      const sceneObjects = ["tokens", "sounds", "tiles", "walls", "lights", "regions", "notes"];
      const report: string[] = []
      for (let c of sceneObjects) {
        const collection = canvas.scene[c];
        report[c] = `${c} ${collection.size}${collection.invalidDocumentIds.size > 0 ?
          ` (${collection.invalidDocumentIds.size} ${i18n("Invalid")})` : ""}`;
      }
      data.summary["coreSettings"]["Scene Objects"] = Object.values(report).join(" | ");
    }
    const report: string[] = []
    const reportCollections = ["actors", "items", "journal", "tables", "playlists", "messages"];
    for (let c of reportCollections) {
      const collection = game[c];
      report[c] = `${c} ${collection.size}${collection.invalidDocumentIds.size > 0 ?
        ` (${collection.invalidDocumentIds.size} ${i18n("Invalid")})` : ""}`;
    }
    data.summary["coreSettings"]["World Object counts"] = Object.values(report).join(" | ");
    data.summary["coreSettings"]["Module Count"] = `Active: ${game.modules.filter(m => m.active).length} | Installed: ${game.modules.size}`;
    if (game.modules.get("ActiveAuras")?.active) {
      data.summary.moduleSettings["Active Auras In Combat"] = safeGetGameSetting("ActiveAuras", "combatOnly");
    }
    if (game.modules.get("ddb-importer")?.active) {
    } else data.summary.moduleSettings["DDB Importer"] = i18n("midi-qol.Inactive");
    if (game.modules.get("dfreds-convenient-effects")?.active) {
      data.summary.moduleSettings["Convenient Effects Modify Status Effects"] = safeGetGameSetting("dfreds-convenient-effects", "modifyStatusEffects");
    } else data.summary.moduleSettings["Convenient Effects"] = i18n("midi-qol.Inactive");
    if (game.modules.get("monks-little-details")?.active) {
      data.summary.moduleSettings["Monk's Little Details Status Effects"] = safeGetGameSetting("monks-little-details", "add-extra-statuses");
      data.summary.moduleSettings["Monk's Little Clear Targets"] = safeGetGameSetting("monks-little-details", "clear-targets");
      data.summary.moduleSettings["Monk's Little Remember Targets"] = safeGetGameSetting("monks-little-details", "remember-previous");
    } else data.summary.moduleSettings["Monk's Little Details"] = i18n("midi-qol.Inactive");
    if (game.modules.get("monks-tokenbar")?.active) {
      data.summary.moduleSettings["Monk's Token Bar Allow Players to use"] = safeGetGameSetting("monks-tokenbar", "allow-player");
    } else data.summary.moduleSettings["Monks Token Bar"] = i18n("midi-qol.Inactive");
    if (game.modules.get("flash-rolls-5e")?.active) {
      data.summary.moduleSettings["Flash Token Bar Active"] = "true";
    } else data.summary.moduleSettings["Flash Token Bar"] = i18n("midi-qol.Inactive");
    if (game.modules.get("sequencer")?.active) {
      data.summary.moduleSettings["Sequencer Enable Effects"] = safeGetGameSetting("sequencer", "effectsEnabled");
      data.summary.moduleSettings["Sequencer Enable Sounds"] = safeGetGameSetting("sequencer", "soundsEnabled")
    } else data.summary.moduleSettings["Sequencer"] = i18n("midi-qol.Inactive");
    if (game.modules.get("tokenmagic")?.active) {
      data.summary.moduleSettings["Token Magic FX Automatic Template Effects "] = safeGetGameSetting("tokenmagic", "autoTemplateEnabled");
      data.summary.moduleSettings["Token Magic FX Default Template Grid on Hover "] = safeGetGameSetting("tokenmagic", "defaultTemplateOnHover");
      data.summary.moduleSettings["Token Magic FX Auto Hide Template Elements "] = safeGetGameSetting("tokenmagic", "autohideTemplateElements");
    } else data.summary.moduleSettings["Token Magic FX"] = i18n("midi-qol.Inactive");

    // SelectOptionValue can be string or {label, hint} — extract the label string for display
    const optLabel = (v: any): string => typeof v === "string" ? v : v?.label ?? "";

    data.summary.midiSettings = {};
    data.summary.midiSettings["Enable Roll Automation Support (Client Setting)"] = `${enableWorkflow}`;
    data.summary.midiSettings["Auto Target on Template Draw"] = optLabel(autoTargetOptions[configSettings.autoTarget]);
    data.summary.midiSettings["Auto Target for Ranged Targets/Spells"] = optLabel(rangeTargetOptions[configSettings.rangeTarget]);
    data.summary.midiSettings["Auto Apply Item Effects"] = optLabel(autoEffectsOptions[configSettings.autoItemEffects]);
    data.summary.midiSettings["Apply Convenient Effects"] = optLabel(autoCEEffectsOptions[configSettings.autoCEEffects]);
    data.summary.midiSettings["Auto Check Hits"] = optLabel(autoCheckHitOptions[configSettings.autoCheckHit]);
    data.summary.midiSettings["Roll Seperate Attacks per Target"] = `${configSettings.attackPerTarget}`;
    data.summary.midiSettings["Auto Check Saves"] = optLabel(autoCheckSavesOptions[configSettings.autoCheckSaves]);
    data.summary.midiSettings["Auto Apply Damage to Target"] = optLabel(autoApplyDamageOptions[configSettings.autoApplyDamage]);
    // data.summary.midiSettings["Enable Concentration Automation"] = configSettings.concentrationAutomation;
    data.summary.midiSettings["Expire 1Hit/1Attack/1Action on roll"] = `${checkMechanic("actionSpecialDurationImmediate")}`;
    data.summary.midiSettings["Inapacitated Actors can't Take Actions"] = `${checkMechanic("incapacitated")}`;
    data.summary.midiSettings["Calculate Cover"] = optLabel(coverCalculationOptions[configSettings.optionalRules.coverCalculation]);
    data.summary.midiSettings["Add Fake GM Dice"] = `${configSettings.addFakeDice}`;
    data.summary.knownModules = {};
    let tempModules = {};
    // Find modules by id
    checkedModuleList.forEach(matcher => {
      const modules = game.modules.filter(m => !!m.id.match(matcher)) ?? [];
      if (modules.length > 0) {
        modules.forEach(module => {
          foundry.utils.setProperty(tempModules, module.id, { title: module.title, active: module.active, installed: true, moduleVersion: module.version, foundryVersion: module.compatibility?.verified });
        })
      } else {
        foundry.utils.setProperty(tempModules, matcher.toString(), { title: "Not installed", active: false, installed: false, moduleVersion: ``, foundryVersion: `` });
      }
    });
    const baseVersion = game.version?.slice(0, 2) ?? "unknown";
    const maxVersion = baseVersion + ".999";
    CheckedAuthorsList.forEach(matcher => {
      // @ts-expect-error
      const modules = game.modules.filter(m => m.authors.find(au => au.name.toLocaleLowerCase().match(matcher))) ?? [];
      if (modules.length > 0) {
        modules.forEach(module => {
          foundry.utils.setProperty(tempModules, module.id, { title: module.title, active: module.active, installed: true, moduleVersion: module.version, foundryVersion: module.compatibility?.verified });
        })
      }
    });
    Object.keys(tempModules)
      .sort((m1, m2) => m1 < m2 ? -1 : m1 > m2 ? 1 : 0)
      .forEach(key => { data.summary.knownModules[key] = tempModules[key] });
    /*
    checkedModuleList.forEach(moduleId => {
      const moduleData = game.modules.get(moduleId);
      if (moduleData)
        //@ts-expect-error .version
        foundry.utils.setProperty(data.summary.knownModules, moduleId, { title: moduleData.title, active: moduleData?.active, installed: true, moduleVersion: moduleData?.version, foundryVersion: moduleData.compatibility?.verified });
      else
        foundry.utils.setProperty(data.summary.knownModules, moduleId, { title: "Not installed", active: false, installed: false, moduleVersion: ``, foundryVersion: `` });
    });
    */

    data.modules = collectModuleData();

    // Plutonium detection for summary warning
    for (const id of Object.keys(data.modules)) {
      if (id.match(/xxxxxxxxx/i)) {
        data.summary.moduleSettings["xxxxxxxxx detected"] = "incompatible importer found";
      }
    }

    for (const moduleId of Object.keys(data.modules)) {
      switch (moduleId) {
        case "ATL":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "ActiveAuras":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "about-time":
          break;
        case "anonymous":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "autoanimations":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          if (game.modules.get("autoanimations")?.active) this.checkAutoAnimations(data);
          break;
        case "combat-utility-belt":
          break;
        case "condition-lab-triggler":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "dae":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "dfreds-convenient-effects":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));

          break;
        case "dice-so-nice":
          break;
        case "effect-macro":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "foundryvtt=simple-calendar":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "itemacro":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          this.checkItemMacro(data);
          break;
        case "levels":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "levelsautocover":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "levelsvolumetrictemplates":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "lib-wrapper":
          if (!(game.modules.get("lib-wrapper")?.active)) {
            data.problems.push({
              moduleId: "lib-wrapper",
              severity: "Error",
              critical: true,
              problemSummary: "Midi won't function without lib-wrapper",
              fixer: "Install and activate lib-wrapper",
              problemDetail: undefined
            });
          };
          break;
        case "midi-qol":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "monks-little-details":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "monks-tokenbar":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "flash-rolls-5e":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          break;
        case "multilevel-tokens":
          break;
        case "socketlib":
          if (!(game.modules.get("socketlib")?.active)) {
            data.problems.push({
              moduleId: "socketlib",
              severity: "Error",
              critical: true,
              problemSummary: "Midi won't function without socketlib",
              fixer: "Install and activate socketlib",
              problemDetail: undefined
            });
          };
          break;
        case "walledtemplates":
          this.checkWalledTemplates(data);
          break;
        case "warpgate":
          foundry.utils.setProperty(data.modules[moduleId], "settings", TroubleShooter.getDetailedSettings(moduleId));
          // if (game.modules.get("warpgate")?.active) TroubleShooter.checkWarpgateUserPermissions(data);
          break;
        case "wjmaia":
          break;
        case "advancedspelleffects":
        case "attack-roll-check-5e":
        case "betterrolls5e":
        case "dice-rng-protector":
        case "effective-transferral":
        case "fast-rolls":
        case "faster-rolling-by-default-5e":
        case "gm-paranoia-taragnor":
        case "max-crit":
        case "mre-dnd5e":
        case "multiattack-5e":
        case "obsidian":
        case "quick-rolls":
        case "roll-tooltips-5e":
        case "retroactive-advantage-5e":
        case "rollgroups":
        case "wire":
          data.modules[moduleId].incompatible = true;
          break;
      }
    }
    // Check Incompatible modules
    data.summary.incompatible = Object.keys(data.modules)
      .filter(key => data.modules[key].incompatible && game.modules.get(key)?.active)
      .map(key => ({ key, title: data.modules[key].title }));

    data.summary.foundryModuleIssues = foundry.utils.duplicate(game.issues?.packageCompatibilityIssues);
    for (let key in data.summary.foundryModuleIssues) {
      const issue: any = data.summary.foundryModuleIssues[key];
      issue.title = game.modules.get(key)?.title;
      delete issue.manifest;
    }

    data.summary.outOfDate = Object.keys(data.modules)
      .filter(key => foundry.utils.isNewerVersion(baseVersion, data.modules[key].compatibility ?? 0))
      .map(key => {
        return {
          key,
          title: data.modules[key].title,
          active: data.modules[key].active,
          moduleVersion: data.modules[key].version, //versionString,
          foundryVersion: data.modules[key].compatibility
        }
      });
    data.summary.possibleOutOfDate = Object.keys(data.modules).filter(key => {
      let moduleVersion = data.modules[key].compatibility ?? "0.0.0";
      if (moduleVersion === baseVersion) moduleVersion = maxVersion
      // if (!data.modules[key].active) return false;
      if (foundry.utils.isNewerVersion(baseVersion, moduleVersion)) return false;
      return foundry.utils.isNewerVersion(gameVersion, moduleVersion)
    }).map(key =>
    ({
      key,
      title: data.modules[key].title,
      active: data.modules[key].active,
      moduleVersion: data.modules[key].version,
      version: data.modules[key].compatibility
    }));
    for (let key of Object.keys(USEFUL_MODULE_VERSIONS)) {
      if (game.modules.get(key)?.active) {
        const installedVersion = getModuleVersion(key);
        const requiredVersion = USEFUL_MODULE_VERSIONS[key];
        if (foundry.utils.isNewerVersion(requiredVersion, installedVersion)) {
          data.problems.push({
            moduleId: key,
            severity: "Error",
            problemSummary: `${key} needs to be at least version ${requiredVersion} but is version ${installedVersion} and will not be used`,
            fixer: `Update ${key} to latest version`,
            problemDetail: undefined
          });
        }
      }
    }

    data.summary.foundryReportedErrors
    let midiSettings: any = foundry.utils.duplicate(collectSettingData());
    delete midiSettings.flags;
    data.midiSettings = midiSettings;
    TroubleShooter.checkCommonProblems(data);
    data.errors = foundry.utils.duplicate(TroubleShooter.errors).reverse();
    return data;
  }

  public static checkConcentrationStatusEffects(data: TroubleShooterData) {
    if (safeGetGameSetting(game.system?.id ?? "dnd5e", "disableConcentration")) return;
    let severity: "Error" | "Warn" = "Error";
    let statusEffect = CONFIG.statusEffects.find(e => e.id === systemConcentrationId);

    if (!statusEffect) {
      data.problems.push({
        moduleId: "midi-qol",
        severity,
        problemSummary: `Concentration Automation is enabled but the status effect with id "${systemConcentrationId}" was not found.`,
        problemDetail: undefined,
        fixer: "Check which module is removing the concentrating status effect"
      });
    }
  }

  /** CAT prompts for its own optional bonuses unless it offers them through midi's rollBonuses service: two prompts on one roll */
  public static checkRollBonusPrompts(data: TroubleShooterData) {
    if (!game.modules.get("cat")?.active) return;
    const catContributes = entries("rollBonuses").some(({ id }) => id.startsWith("cat."));
    if (catContributes) return;
    data.problems.push({
      moduleId: "cat",
      severity: "Warn",
      problemSummary: "Coven's Automation Toolkit offers its optional bonuses in its own dialog: a roll can show two bonus prompts (CAT's and midi's)",
      problemDetail: "When CAT registers its bonuses with midi's rollBonuses service they appear in midi's one prompt. The adapter is described in midi's docs (docs/cat-rollBonuses-adapter.md).",
      fixer: "Update CAT when it offers its bonuses through midi; until then both prompts appear"
    });
  }

  public static checkMidiCoverSettings(data: TroubleShooterData) {
    switch (configSettings.optionalRules.wallsBlockRange) {
      case "none":
        break;
      case "center":
        break;
      case "levelsautocover":
        if (!(game.modules.get("levelsautocover")?.active)) {
          data.problems.push({
            moduleId: "levelsautocover",
            severity: "Error",
            problemSummary: "You must enable the 'levelsautocover' module to use the 'Levels Auto Cover' option for 'Walls Block Range'",
            problemDetail: undefined,
            fixer: "Enable the 'levelsautocover' module"
          });
        }
        break;
      case "tokencover":
        if (!(game.modules.get("tokencover")?.active)) {
          data.problems.push({
            moduleId: "tokencover",
            severity: "Error",
            problemSummary: "You must enable the 'tokencover' module to use the 'Token Cover' option for 'Walls Block Range'",
            problemDetail: undefined,
            fixer: "Enable the 'tokencover' module"
          });
        }
        break;
    }
    switch (configSettings.optionalRules.coverCalculation) {
      case "none":
        break;
      case "levelsautocover":
        if (!(game.modules.get("levelsautocover")?.active)) {
          data.problems.push({
            moduleId: "levelsautocover",
            severity: "Error",
            problemSummary: "You must enable the 'levelsautocover' module to use the 'Levels Auto Cover' option for 'Calculate Cover'",
            problemDetail: undefined,
            fixer: "Enable the 'levelsautocover' module"
          });
        }
        break;
      case "simplecover5e":
        if (!(game.modules.get("simplecover5e")?.active)) {
          data.problems.push({
            moduleId: "simplecover5e",
            severity: "Error",
            problemSummary: "You must enable the 'simplecover5e' module to use the 'Simple Cover 5e' option for 'Calculate Cover'",
            problemDetail: undefined,
            fixer: "Enable the 'simplecover5e' module"
          });
        }
        break;
      case "tokencover":
        if (!(game.modules.get("tokencover")?.active)) {
          data.problems.push({
            moduleId: "tokencover",
            severity: "Error",
            problemSummary: "You must enable the 'tokencover' module to use the 'Token Cover' option for 'Calculate Cover'",
            problemDetail: undefined,
            fixer: "Enable the 'tokencover' module"
          });
        }
        break;
    }

    switch (configSettings.autoTarget) {
      case "walledtemplates":
        if (!game.modules.get("walledtemplates")?.active) {
          data.problems.push({
            moduleId: "walledtemplates",
            severity: "Error",
            problemSummary: "You must enable the 'walledtemplates' module to use the 'Walled Templates' option for 'Auto Target on Template Draw'",
            problemDetail: undefined,
            fixer: "Enable the 'walledtemplates' module"
          });
        }
        break;
    }
  }

  public static checkMidiSaveSettings(data: TroubleShooterData) {
    if (!installedModules.get("monks-tokenbar")
      && (configSettings.playerRollSaves === "mtb" || configSettings.rollNPCSaves === "mtb" || configSettings.rollNPCLinkedSaves === "mtb")) {
      data.problems.push({
        moduleId: "monks-tokenbar",
        severity: "Error",
        problemSummary: "You must enable the 'monks-tokenbar' module to use the 'Monk's Token Bar' option for 'Roll NPC.Player Saves'",
        problemDetail: undefined,
        fixer: "Enable the 'monks-tokenbar' module"
      });
    }
    if (!installedModules.get("flash-rolls-5e")
      && (configSettings.playerRollSaves === "ftb" || configSettings.rollNPCSaves === "ftb" || configSettings.rollNPCLinkedSaves === "ftb")) {
      data.problems.push({
        moduleId: "flash-rolls-5e",
        severity: "Error",
        problemSummary: "You must enable the 'flash-rolls-5e' module to use the 'Flash Token Bar' option for 'Roll NPC/Player Saves'",
        problemDetail: undefined,
        fixer: "Enable the 'flash-rolls-5e' module"
      });
    }
  }
  public static checkWalledTemplates(data: TroubleShooterData) {
    if (game.modules.get("walledtemplates")?.active) {
      const walledTemplatesTargeting = safeGetGameSetting("walledtemplates", "autotarget-menu") === 'yes' || (safeGetGameSetting("walledtemplates", "autotarget-menu") === 'toggle' && safeGetGameSetting("walledtemplates", "autotarget-enabled"));
      // const walledTemplatesTargeting = safeGetGameSetting("walledtemplates", "autotarget-enabled");
      const midiTargeting = configSettings.autoTarget !== "walledtemplates" && configSettings.autoTarget !== "none";

      if (walledTemplatesTargeting && midiTargeting) {
        data.problems.push({
          moduleId: "walledtemplates",
          severity: "Error",
          problemSummary: "Both walled templates auto targeting and midi's auto targeting are enabled",
          problemDetail: undefined,
          fixer: "Only enable one of the auto targeting options",
          /*          fixerFunc: async function (app: TroubleShooter) {
                      if (!game.user?.isGM) {
                        ui.notifications?.error("midi-qol | You must be a GM to fix walled templates auto target");
                        return;
                      }
                      await game.settings.set("walledtemplates", "autotarget-enabled", true);
                      await game.settings.set("walledtemplates", "autotarget-menu", "yes");
                      configSettings.autoTarget = "walledtemplates";
                      await game.settings.set("midi-qol", "ConfigSettings", configSettings);
                      //@ts-expect-error reload configure
                      foundry.applications.settings.SettingsConfig.reloadConfirm({ world: true });
                      TroubleShooter.data = TroubleShooter.collectTroubleShooterData();
                      app.render(true)
                    },
          */
          fixerId: -1
        });
      } else if (walledTemplatesTargeting && configSettings.autoTarget !== "walledtemplates") {
        data.problems.push({
          moduleId: "walledtemplates",
          severity: "Error",
          problemSummary: "Walled templates is set to auto target and midi is not using it for targeting",
          problemDetail: undefined,
          fixer: "Disable walled templates auto target",
          fixerFunc: async function (app: TroubleShooter) {
            if (!game.user?.isGM) {
              ui.notifications?.error("midi-qol | You must be a GM to fix walled templates settings");
              return;
            }
            // @ts-expect-error
            await game.settings.set("walledtemplates", "autotarget-enabled", false);
            // @ts-expect-error
            await game.settings.set("walledtemplates", "autotarget-menu", "no");
            TroubleShooter.data = TroubleShooter.collectTroubleShooterData();
            app.render(true)
          },
          fixerId: -1
        });
      }
    } else if (configSettings.autoTarget === "walledtemplates") {
      data.problems.push({
        moduleId: "walledtemplates",
        severity: "Error",
        problemSummary: "Midi is set to use walled templates but the module is not enabled",
        problemDetail: undefined,
        fixer: "Enable the walled templates module",
        fixerId: -1
      });
    }
  }

  public static checkItemMacro(data: TroubleShooterData) {
    if (!game.modules.get("itemacro")?.active) return;
    if (safeGetGameSetting('itemacro', 'charsheet')) {
      data.problems.push({
        moduleId: "itemacro",
        severity: "Warn",
        problemSummary: "Item Macro Character sheet hook is enabled.",
        problemDetail: undefined,
        fixer: "Turn off the setting in module settings or use the auto fix button",
        fixerFunc: async function (app: TroubleShooter) {
          if (!game.user?.isGM) {
            ui.notifications?.error("midi-qol | You must be a GM to fix Item Macro char sheet flag");
            return;
          }
          // @ts-expect-error
          await game.settings.set("itemacro", "charsheet", false);
          foundry.applications.settings.SettingsConfig.reloadConfirm({ world: true });
        },
        fixerId: -1
      });
    }
  }

  public static checkVolumetricTemplates(data: TroubleShooterData) {
    if (!game.modules.get("levelsvolumetrictemplates")?.active) return;
    if (configSettings.autoTarget === "none") return;
    // lvt's "Target on Placement" pass runs unfiltered 100ms after region creation, overwriting
    // midi's filtered targets.
    if (safeGetGameSetting("levelsvolumetrictemplates", "targetOnPlacement")) {
      data.problems.push({
        moduleId: "levelsvolumetrictemplates",
        severity: "Error",
        problemSummary: "Volumetric Templates 'Target on Placement' overrides midi's targeting with an unfiltered target list",
        problemDetail: undefined,
        fixer: "Disable 'Target on Placement' in the Volumetric Templates settings - midi applies its own targeting rules",
        fixerId: -1
      });
    }
  }

  public static checkCommonProblems(data: TroubleShooterData) {
    data.problems.push(...featureOverlapProblems());
    data.problems.push(...serviceProblemsAsProblems());
    data.problems.push(...settingNeedsAsProblems());
    this.checkMidiSettings(data);
    this.checkMidiCoverSettings(data)
    this.checkRollBonusPrompts(data);
    this.checkMidiSaveSettings(data);
    this.checkNoActorTokens(data);
    this.checkConcentrationStatusEffects(data);
    this.checkVolumetricTemplates(data);
    this.checkRulesText(data);
    this.checkInvalidMidiMessages(data);
  }

  /**
   * Chat messages of midi's types that fail their data model (a stored shape no longer valid): Foundry only logs them
   * while the world loads and leaves them out of the chat log, and Clear Chat Log can't remove them.
   */
  public static checkInvalidMidiMessages(data: TroubleShooterData) {
    const invalid = invalidMidiMessages();
    if (!invalid.length) return;
    data.problems.push({
      moduleId: "midi-qol",
      severity: "Warn",
      problemSummary: i18nFormat("midi-qol.InvalidMessages.Problem", { count: invalid.length }),
      problemDetail: invalid.slice(0, 10).map(message => `${message.id} (${message._source.type}, ${new Date(message._source.timestamp ?? 0).toLocaleString()})`),
      fixer: i18n("midi-qol.InvalidMessages.Fixer"),
      fixerFunc: async (app: TroubleShooter) => {
        if (!game.user?.isGM) {
          ui.notifications?.error(i18n("midi-qol.InvalidMessages.GMOnly"));
          return;
        }
        const ids = invalidMidiMessages().map(message => message.id).filter((id): id is string => !!id);
        await ChatMessage.implementation.deleteDocuments(ids);
        ui.notifications?.info(i18nFormat("midi-qol.InvalidMessages.Deleted", { count: ids.length }));
        TroubleShooter.data = TroubleShooter.collectTroubleShooterData();
        app.render({ force: true });
      },
      fixerId: -1
    });
  }

  public static checkRulesText(data: TroubleShooterData) {
    const items = itemsLackingRulesText();
    if (!items.length) return;
    data.problems.push({
      moduleId: "midi-qol",
      severity: "Warn",
      problemSummary: i18nFormat("midi-qol.RulesText.Problem", { count: items.length }),
      problemDetail: items.slice(0, 20).map(item => item.parent ? `${item.parent.name}: ${item.name}` : item.name),
      fixer: i18n("midi-qol.RulesText.Fixer"),
      fixerFunc: async (app: TroubleShooter) => {
        if (!game.user?.isGM) {
          ui.notifications?.error(i18n("midi-qol.RulesText.GMOnly"));
          return;
        }
        const { filled, notFound } = await fillAllRulesText();
        ui.notifications?.info(i18nFormat("midi-qol.RulesText.FilledAll", { filled, missing: notFound.length }));
        if (notFound.length) console.warn("midi-qol | rules text not found for", notFound);
        TroubleShooter.data = TroubleShooter.collectTroubleShooterData();
        app.render({ force: true });
      },
      fixerId: -1
    });
  }

  public static checkAutoAnimations(data: TroubleShooterData) {
  }

  // public static checkWarpgateUserPermissions(data: TroubleShooterData) {
  //   if (!game.permissions?.TOKEN_CREATE.includes(1)) {
  //     const problem: ProblemSpec = {
  //       moduleId: "warpgate",
  //       severity: "Warn",
  //       problemSummary: "Players Do not have permission to create tokens",
  //       problemDetail: undefined,
  //       fixer: "Edit player permissions"
  //     }
  //     data.problems.push(problem);
  //   }

  //   if (!game.permissions?.TOKEN_CONFIGURE.includes(1)) {
  //     const problem: ProblemSpec = {
  //       moduleId: "warpgate",
  //       severity: "Warn",
  //       problemSummary: "Players Do not have permission to configure tokens",
  //       problemDetail: undefined,
  //       fixer: "Edit player permissions"
  //     }
  //     data.problems.push(problem);
  //   }

  //   if (!game.permissions?.FILES_BROWSE.includes(1)) {
  //     const problem: ProblemSpec = {
  //       moduleId: "warpgate",
  //       severity: "Warn",
  //       problemSummary: "Players Do not have permission to browse files",
  //       problemDetail: undefined,
  //       fixer: "Edit player permissions"
  //     }
  //     data.problems.push(problem);
  //   }
  // }

  // Check for tokens with no actors
  public static checkNoActorTokens(data: TroubleShooterData) {
    const problemTokens = canvas.tokens?.placeables.filter(token => !token.actor);
    if (problemTokens?.length) {
      let problem: ProblemSpec = {
        moduleId: "midi-qol",
        severity: "Warn",
        problemSummary: "There are tokens with no actor in the scene",
        problemDetail: problemTokens.map(t => {
          const detail = {};
          detail[`${t.scene?.name ?? ""} - ${t.name}`] = t.document.uuid;
          return detail;
        }),
        fixer: "You should edit or remove them"
      }
      data.problems.push(problem);
    }
  }

  public static checkMidiSettings(data: TroubleShooterData) {
    if (!(safeGetGameSetting("midi-qol", "EnableWorkflow"))) {
      data.problems.push({
        moduleId: "midi-qol",
        severity: "Warn",
        problemSummary: "Combat automation is disabled",
        problemDetail: "Also need to check on all player clients",
        fixerFunc: async function (app: TroubleShooter) {
          game.settings.set("midi-qol", "EnableWorkflow", true).then(() => {
            fetchParams();
            TroubleShooter.data = TroubleShooter.collectTroubleShooterData();
            app.render({ force: true })
          });
        },
        fixerId: -1
      });
    }
  }
}

/** M32b: the midi settings modules need (the settingNeeds service) that aren't met, each with its Auto Fix */
function settingNeedsAsProblems(): ProblemSpec[] {
  const show = (value: unknown) => typeof value === "string" ? value : JSON.stringify(value);
  return unmetSettingNeeds().map(({ contributor, need, value }) => {
    const name = need.label ?? (need.setting.startsWith("ConfigSettings.")
      ? game.i18n?.localize(`midi-qol.${need.setting.slice(15).capitalize()}.Name`) ?? need.setting : game.i18n?.localize(`midi-qol.${need.setting}.Name`) ?? need.setting);
    return {
      moduleId: contributor.split(".")[0] || contributor,
      severity: "Warn" as const,
      problemSummary: `${name}: ${show(value)}${need.fix !== undefined ? ` (${contributor} needs ${show(need.fix)})` : ""}`,
      fixer: need.why ?? `${contributor} needs a different value for this midi setting`,
      problemDetail: { setting: need.setting },
      ...(need.fix !== undefined ? {
        fixerFunc: async (app: TroubleShooter) => {
          await setSetting(need.setting, need.fix);
          TroubleShooter.data = TroubleShooter.collectTroubleShooterData();
          app.render({ force: true });
        }
      } : {})
    };
  });
}

/** What to do about a service's or step's reported problem, by kind */
function serviceProblemAdvice(problem: ServiceProblem): string {
  if (problem.serviceId === "steps") return "Two modules change the same step of a use, or a replacement leaves out what the step does: the one named wins. Disable one of them if that isn't what you want, or ask its author.";
  if (problem.serviceId === "use" && problem.providerId === "preUseActivity") return "Another module's dnd5e.preUseActivity listener runs before midi's, so it sees each use twice. Update that module or report it to its author.";
  return `A module's ${problem.serviceId} provider failed or gave an answer midi couldn't use, and was skipped for that call. Update the module or report it to its author; the Errors tab has the details.`;
}

/** The services' and steps' reported problems (api/services.ts), once each */
function serviceProblemsAsProblems(): ProblemSpec[] {
  return serviceProblems().map(problem => ({
    moduleId: problem.providerId.split(".")[0] || problem.providerId,
    severity: "Warn" as const,
    problemSummary: `${problem.serviceId} | ${problem.providerId}: ${problem.message}`,
    fixer: serviceProblemAdvice(problem),
    problemDetail: { times: problem.count, ...(problem.lastError ? { lastError: problem.lastError } : {}) }
  }));
}

interface ProblemSpec {
  moduleId: string | undefined,
  severity: "Error" | "Warn" | "Inform",
  problemSummary: string,
  critical?: boolean,
  problemDetail: any | undefined,
  fixer?: string,
  fixerFunc?: any,
  fixerId?: number;
}
interface TroubleShooterData {
  midiVersion: string;
  isLocal: boolean;
  fileName: string;
  summary: any,
  problems: ProblemSpec[],
  modules: any
  errors: any,
  midiSettings: any
}


function removeIpAddressAndHostName(inputString) {
  // Regular expression to match URLs
  const urlRegex = /(?:https?|ftp):\/\/([a-zA-Z0-9.-]+)(?::\d+)?(\/[^\s]*)?/gi;

  // Replace each matched URL with a sanitised version
  const sanitisedString = inputString.replace(urlRegex, (match, hostname) => {
    return match.replaceAll(hostname, "<address>")
  });

  return sanitisedString;
}