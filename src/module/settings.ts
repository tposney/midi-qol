import { overlaySettingChanged } from "./lib/entries/overlays.js";
import { providers as serviceProviders } from "./api/services.js";
import { TurnHudConfig } from "./apps/TurnHudConfig.js";
import { registerHiddenGroundCueMenu, registerHiddenGroundCueSetting } from "./lib/hiddenGroundCue.js";
import { registerInsideLookSetting } from "./lib/insideLook.js";
import { registerStackPicker } from "./lib/stackPicker.js";
import { applyChatCardSummaries, registerChatCardSummariesSetting } from "./lib/chatCardSummaries.js";
import { registerRulesTextSettings } from "./lib/rulesText.js";
import { debug, setDebugLevel, i18n, debugEnabled, updateFlankingStatusEffects } from "../midi-qol.js";
import { AuthoringConfig, ConfigPanel } from "./apps/ConfigPanel.js"
import { DependentsExplorer } from "./apps/DependentsExplorer.js";
import { ModuleReviewDialog } from "./apps/ModuleReviewDialog.js";
import { SoundConfigPanel } from "./apps/SoundConfigPanel.js";
import { TroubleShooter } from "./apps/TroubleShooter.js";
import { Workflow } from "./Workflow.js";
import type { SelectOptions } from "../globals.js";

const { ApplicationV2 } = foundry.applications.api;

// Settings menus that act instead of drawing a window: launch the setup wizard (a hook), confirm a reset
class LaunchWizardSubmenu extends ApplicationV2 {
  override async render(): Promise<this> {
    Hooks.call("midi-qol-setup-wizard.launch");
    return this;
  }
}

class ResetSettingsSubmenu extends ApplicationV2 {
  override async render(): Promise<this> {
    const confirmed = await foundry.applications.api.DialogV2.confirm({
      window: { title: i18n("midi-qol.ResetDefaults.Title") },
      content: `<p>${i18n("midi-qol.ResetDefaults.Content")}</p>`,
      yes: { label: i18n("midi-qol.ResetDefaults.Confirm") },
      no: { label: i18n("Cancel") }
    });
    if (confirmed) await resetConfigSettingsToDefaults();
    return this;
  }
}

let fastForwardMigrationDone = false;
/** @deprecated Removed in favor of granular configSettings.autoFastForward[] and configSettings.gmAutoFastForward[] arrays */
export let autoRemoveTargets: string;
export let coloredBorders: string;
export let criticalDamage: string;
export let criticalDamageGM: string;
export let chatCardUpdates: string;
export let dragDropTargeting: boolean;
/** Retired: roll automation is always supported (how much is automated is the Table settings'). Kept, and true, for modules that still read it */
export const enableWorkflow = true;
export let forceHideRoll: boolean;
export let itemRollButtons: boolean;
export let midiSoundSettings: any = {};
export let midiSoundSettingsBackup: any = undefined;
export let nsaFlag: boolean;
export let playerControlsInvisibleTokens: boolean = false;
export let targetConfirmation: typeof defaultTargetConfirmationSettings;
export let useWeakReferences: boolean = false;

export const defaultTargetConfirmationSettings = {
  enabled: false,
  always: false,
  noneTargeted: false,
  hasAttack: false,
  hasCreatureTarget: false,
  targetSelf: false,
  hasAoE: false,
  hasRangedAoE: false,
  longRange: false,
  inCover: false,
  allies: false,
  mixedDisposition: false,
  gridPosition: { x: 0, y: 0 }
};

export class ConfigSettings {
  // fullAuto: boolean = false;
  addDead: string = "none";
  addFakeDice: boolean = false;
  addWounded: number = 0;
  addWoundedStyle: string = "none";
  activityNamePrefix: boolean = true;
  conditionEditorEnabled: boolean = true;
  rulesTextFill: boolean = true;
  rulesTextCompendium: string = "";
  activationAutomation: string = "chat";
  midiWoundedCondition: string = "none";
  midiDeadCondition: string = "none";
  midiUnconsciousCondition: string = "none";
  allowUseMacro: boolean = true;
  allowActorUseMacro: boolean = true;
  attackPerTarget: boolean = false;
  autoApplyDamage: string = "none";
  playerDamageCard: string = "none";
  playerCardDamageDifferent: boolean = false;
  autoCEEffects: string = "none";
  autoCheckHit: string = "none";
  autoCheckSaves: string = "none";
  saveSummaryStyle: string = "midi";
  chatCardSummaries: string = "client";
  autoFastForward: string[] = [];
  autoItemEffects: string = "off";
  autoRemoveSummonedCreature: boolean = false;
  autoUndoTransformations: boolean = false;
  autoRemoveTemplate: boolean = true;
  autoRemoveInstantaneousTemplate: boolean = false;
  constrainTemplatePlacement: boolean = false;
  templateSnapping: string = "full";
  autoRollAttack: boolean = false;
  autoRollDamage: string = "none";
  autoCompleteWorkflow = true;
  saveDROrder = "DRSaveDr";
  autoTarget: string = "none";
  defaultOtherActivity: string = "auto";
  averageDamage: string = "none";
  checkTwoHanded: boolean = false;
  collapsibleTargets: boolean = false;
  coloredBorders: string = "none";
  concentrationAutomation: boolean = false;
  confirmAmmunition: boolean = false;
  gmConfirmAmmunition: boolean = false;
  consumeResource: string = "none";
  criticalDamage: string = "default";
  criticalDamageGM: string = "default";
  damageImmunities: string = "none";
  damageImmunityMultiplier: number = 0.0;
  damageResistanceMultiplier: number = 0.5;
  damageVulnerabilityMultiplier: number = 2;
  defaultSaveMult: number = 0.5;
  doConcentrationCheck: string = "chat";
  griddedGridless: boolean = false;
  gridlessFudge: number | undefined = 0;
  doReactions: string = "all";
  enforceReactions = "none";
  enforceBonusActions = "none";
  /** The action already used this turn: as Enforce reactions (displayOnly: tracked, nothing asked) */
  enforceActions = "displayOnly";
  /** M6: the movement budget: not checked, shown, a warning past it, or a move past it refused (the GM's moves never) */
  enforceMovement = "displayOnly";
  /** M6c: a creature leaving a hostile's reach offers the hostile an opportunity attack (the move split there) */
  opportunityAttacks = "none";
  /** M6d: which provider pushes and pulls: auto (CAT's when CAT is active, else midi's), midi-qol, cat */
  forcedMovementProvider = "auto";
  /** M6: standing up from prone costs half the creature's speed in combat (combat) or nothing (none) */
  proneStanding = "combat";
  /** M8: interactions (Hide, Search, Stabilize, Help, Grapple / Shove) on the Token HUD and to macros */
  interactions = true;
  /** M8: doors and the free object interaction (a fourth economy kind); off by default */
  objectInteractions = false;
  // M21: Combat tab: creatures' Multiattack run (midi's provider), and its run sheet
  multiattack = true;
  multiattackRunSheet = true;
  // M21 stage 2: legendary and lair actions offered to the GM; Legendary Resistance as a roll bonus (ask, auto, off)
  legendaryActions = true;
  lairActions = true;
  legendaryResistance = "ask";
  /** M8: who makes grapples: auto (CAT's when CAT is active), midi-qol, cat */
  grappleProvider = "auto";
  /** M7b: the table's HUD per role (a player's "Table default"): a registered HUD's id, foundry (combat: the hotbar), none */
  /** M7: click to attack (a HUD's primed attack, Alt+click, the Attack interaction); off by default */
  clickToAttack = false;
  hudDefaultCombat = "foundry";
  hudDefaultParty = "none";
  hudDefaultTurnOrder = "none";
  enforceSingleWeaponTarget: boolean = false;
  gmAttackDisplay: string = "full";
  gmDamageDisplay: string = "full";
  gmAttackDsn: string = "show";
  gmDamageDsn: string = "show";
  gmAttackDamageCards: boolean = false;
  /** The GM sees who midi waits for in the player list and can answer for them; a disconnect leaves it to the GM */
  playerWaitGM: boolean = true;
  /** Players see, read-only, which players midi waits for and on what kind of prompt */
  playerWaitShowPlayers: boolean = true;
  /** Gambit's Premades reaction prompts mirrored to the GM are listed on their player's row, hidden until the GM shows one */
  playerWaitGambit: boolean = false;
  gmAutoAttack: boolean = false;
  gmAutoDamage: string = "none";
  gmAutoFastForward: string[] = [];
  gmConsumeResource: string = "none";
  gmDoReactions: string = "all";
  gmRemoveButtons: string = "all";
  preferredGM: string = "";
  ignoreSpellReactionRestriction: boolean = false;
  itemTypeList: string[] | undefined = undefined;
  mergeCardCondensed: boolean = false;
  addSheetButtons: boolean = true;
  mergeCardMulti: boolean = false;
  displayProperties: boolean = true;
  midiPropertiesTabRole: number = CONST.USER_ROLES.PLAYER;
  confirmAttackDamage: string = "none";
  highlightSuccess: boolean = true;
  showAttackRollDetails: boolean = true;
  highLightCriticalAttackOnly: boolean = false;
  markPlayerDefeated: boolean = false;
  markNonPlayerDefeated: boolean = false;
  paranoidGM: boolean = false;
  playerRollSaves: string = "none";
  playerSaveTimeout: number = 0;
  rangeTarget: string = "none";
  reactionTimeout: number = 10;
  recordAOO = "none";
  removeButtons: string = "all";
  removeConcentration: boolean = true;
  removeConcentrationEffects: string = "effects";
  playerRequireAmmunition: boolean = false;
  gmRequireAmmunition: boolean = false;
  requireMagical: string = "off";
  requiresTargets: string = "none";
  rollNPCLinkedSaves: string = "auto";
  rollNPCSaves: string = "auto";
  rollChecksBlind: string[] = [];
  rollSavesBlind: string[] = [];
  rollSkillsBlind: string[] = [];
  blindRollDisplay: string = "hidden";
  savesBeforeDamage: boolean = false;
  showFastForward: boolean = false;
  showItemDetails: string = "all";
  showReactionAttackRoll: string = "all";
  showReactionChatMessage: boolean = false;
  singleConcentrationRoll: boolean = true;
  singleDamageCalculation: boolean = true;
  tempHPDamageConcentrationCheck: boolean = true;
  concentrationIncapacitatedConditionCheck: boolean = true;
  useCustomSounds: boolean = true;
  usePlayerPortrait: boolean = false;
  useTokenNames: boolean = false;
  hideNPCNames: string = "";
  undoChatColor: string = "Delete";
  undoWorkflow: boolean = false;
  /** Players may undo their own last use from the hub (when it is the most recent) */
  playerUndo: boolean = false;
  waitForDamageApplication: boolean = true;
  enforceDeathSaves: boolean = false;
  rollAlternate: string = "off";
  optionalRules = {
    actionSpecialDurationImmediate: false,
    activeDefence: false,
    activeDefenceModifier: 12,
    activeDefenceShow: "self",
    activeDefenceDC: true,
    autoRerollInitiative: false,
    challengeModeArmor: "none",
    checkFlanking: "off",
    flankingBonus: "advantage" as string,
    flankingRequiresVisibility: false,
    showFlankingHighlight: false,
    checkRange: "longfail",
    targetMustBeSeen: "enforce",
    conditionRules: false,
    coverCalculation: "none",
    criticalNat20: false,
    criticalSaves: false,
    displayBonusRolls: true,
    distanceIncludesHeight: false,
    distanceMeasurement: "center", // "center" = grid square centers, "perimeter" = token perimeters
    mountedUseMountSpace: true,
    hiddenAdvantage: "none",
    incapacitated: "nothing",
    raging: "warn",
    invisAdvantage: "none",
    invisVision: false,
    attackObjects: false,
    maxDRValue: false,
    nearbyAllyRanged: 0,
    nearbyFoe: 0,
    optionalCritRule: -1,
    vitalityItem: "", // Item name for vitality pool feature
    vitalityDeadCondition: "dead", // Condition to apply when vitality reaches 0
    vitalityDeathRequires: "vitalityOnly", // "vitalityOnly" = dead when vitality=0, "vitalityAndHP" = dead when vitality=0 AND HP=0
    visionTestHeight: "center",
    templateOriginHeight: "base",
    templatePlacedOrigin: "floor",
    surfaceOcclusion: true,
    wallsBlockRange: "center",
  };
}

export let configSettings = new ConfigSettings();

export function checkMechanic(mechanic: keyof (typeof configSettings.optionalRules)) {
  return configSettings.optionalRules[mechanic];
}

/** A rule's value (each rule is on by its own setting: there is no switch over them all) */
export function checkRule(rule: keyof (typeof configSettings.optionalRules)) {
  return configSettings.optionalRules[rule];
}

/**
 * The value that means "off" for each rule the retired Optional rules switch gated: what a world that had the switch off
 * is given once, and what a new world starts with (as when the switch defaulted to off).
 */
export const GATED_RULES_OFF = {
  activeDefence: false, challengeModeArmor: "none", checkFlanking: "off", conditionRules: false, criticalNat20: false, criticalSaves: false,
  hiddenAdvantage: "none", invisAdvantage: "none", maxDRValue: false, nearbyAllyRanged: 0, nearbyFoe: 0, optionalCritRule: -1, vitalityItem: ""
} as const;

/**
 * Reset all midi-qol settings to their default values.
 * This resets ConfigSettings and all game.settings (except tracking/stats settings).
 * @returns Promise that resolves when settings have been saved
 */
export async function resetConfigSettingsToDefaults(): Promise<void> {
  // Reset ConfigSettings to defaults
  const defaultSettings = new ConfigSettings();
  await game.settings.set("midi-qol", "ConfigSettings", defaultSettings);
  configSettings = defaultSettings;

  // Reset world-scoped game.settings to defaults
  // PreferredGM is intentionally not reset - user preference
  await game.settings.set("midi-qol", "showGM", false);
  await game.settings.set("midi-qol", "ForceHideRoll", true);
  await game.settings.set("midi-qol", "DragDropTarget", false);
  // CriticalDamage/CriticalDamageGM/ColoredBorders are now in configSettings (reset above via defaultSettings)
  await game.settings.set("midi-qol", "AutoRemoveTargets", "dead");
  await game.settings.set("midi-qol", "TargetConfirmation", defaultTargetConfirmationSettings);
  await game.settings.set("midi-qol", "playerControlsInvisibleTokens", false);
  await game.settings.set("midi-qol", "ChatCardUpdates", "milestones");
  await game.settings.set("midi-qol", "Debug", "None");
  await game.settings.set("midi-qol", "UseWeakReferences", false);
  // last-run-version, instanceId are intentionally not reset - tracking data
  // MidiSoundSettings is intentionally not reset - separate configuration

  Hooks.callAll("midi-qol.ConfigSettingsChanged");
  ui.notifications?.info("midi-qol | Settings reset to defaults");
}

export const checkedModuleList = [
  "about-time",
  "ActiveAuras",
  "auraeffects",
  "autoanimations",
  "anonymous",
  "babonus",
  "cat",
  "chris-premades",
  "condition-lab-triggler",
  "dae",
  "ddb-importer",
  "dice-so-nice",
  "effectmacro",
  "gambits-premades",
  "itemacro",
  /levels/,
  "lib-wrapper",
  "midi-item-showcase-community",
  "multilevel-tokens",
  "sequencer",
  "socketlib",
  "tokenmagic",
  "vision-5e",
  "walledtemplates",
  "warpgate",
  "wjmaia",
]

export const CheckedAuthorsList = [
  "hell",
  "dfreds",
  "theripper93",
  "ironmonk"
]

export function collectSettingData() {
  // Create a copy of configSettings without deprecated properties
  const cleanConfigSettings = { ...configSettings };
  // Remove deprecated properties that have been migrated
  //@ts-expect-error deprecated property
  delete cleanConfigSettings.displaySaveDC;

  let data = {
    configSettings: cleanConfigSettings,
    midiSoundSettings,
    itemRollButtons,
    autoRemoveTargets,
    coloredBorders,
    criticalDamage,
    criticalDamageGM,
    chatCardUpdates,
    dragDropTargeting,
    forceHideRoll,
    nsaFlag,
    playerControlsInvisibleTokens,
    targetConfirmation,
    useWeakReferences,
    flags: {}
  };
  data.flags["exportSource"] = {
    system: game.system?.id,
    coreVersion: game.version ?? game.version,
    systemVersion: game.system.version,
    midiVersion: game.modules.get("midi-qol")?.version,
  };
  return data;
}
export function collectModuleData(): Record<string, any> {
  const modules: Record<string, any> = {};
  for (const moduleData of game.modules ?? []) {
    const mod: any = moduleData;
    if (!mod.active && !checkedModuleList.includes(mod.id)) continue;
    let idToUse = mod.id;
    let titleToUse = mod.title;
    if (idToUse.match(/plutonium/i) || titleToUse.match(/plutonium/i)) {
      idToUse = idToUse.replace(/plutonium/i, "xxxxxxxxx");
      titleToUse = titleToUse.replace(/plutonium/i, "xxxxxxxxx");
    }
    modules[idToUse] = {
      title: titleToUse,
      active: mod.active,
      installed: true,
      version: mod.version,
      compatibility: mod.compatibility?.verified
    };
  }
  return modules;
}

export function exportSettingsToJSON() {
  const data = collectSettingData();
  (data as any).modules = collectModuleData();
  const filename = `fvtt-midi-qol-settings.json`;
  foundry.utils.saveDataToFile(JSON.stringify(data, null, 2), "text/json", filename);
}

/** An imported settings object with its entries as values: older exports stored a changed entry as { newValue } */
function removeOldValues(theObject: any) {
  if (theObject == null || typeof theObject !== "object") return theObject;
  Object.keys(theObject).forEach(key => {
    if (theObject[key]?.newValue !== undefined) {
      theObject[key] = theObject[key].newValue;
    }
  });
  return theObject;
}

/**
 * Migrate hideRollDetails + ghostRolls + gmHide3dDice → granular GM display settings.
 * Modifies the configSettings object in place; with gmAttackDisplay already set, only the old keys are dropped.
 */
function migrateGmRollHiding(cs: any) {
  if (cs.gmAttackDisplay !== undefined) {
    delete cs.hideRollDetails;
    delete cs.ghostRolls;
    delete cs.gmHide3dDice;
    return;
  }
  const old = cs.hideRollDetails ?? "none";
  const ghost = cs.ghostRolls ?? false;
  const migrationMap: Record<string, { attack: string; damage: string; attackDsn: string; damageDsn: string }> = {
    "none":             { attack: "full",       damage: "full",      attackDsn: "show", damageDsn: "show" },
    "detailsDSN":       { attack: "hideFormula", damage: "full",     attackDsn: "show", damageDsn: "show" },
    "details":          { attack: "hideFormula", damage: "full",     attackDsn: "none", damageDsn: "none" },
    "d20Only":          { attack: "d20Only",    damage: "totalOnly", attackDsn: "show", damageDsn: "none" },
    "d20DamageDSN":     { attack: "d20Only",    damage: "totalOnly", attackDsn: "show", damageDsn: "show" },
    "hitDamage":        { attack: "hitMiss",    damage: "totalOnly", attackDsn: "none", damageDsn: "none" },
    "hitCriticalDamage": { attack: "hitMissCrit", damage: "totalOnly", attackDsn: "none", damageDsn: "none" },
    "attackTotalOnly":  { attack: "attackTotal", damage: "totalOnly", attackDsn: "none", damageDsn: "none" },
    "d20AttackOnly":    { attack: "d20Only",    damage: "hidden",    attackDsn: "show", damageDsn: "none" },
    "all":              { attack: "hidden",     damage: "hidden",    attackDsn: "none", damageDsn: "none" },
  };
  const mapped = migrationMap[old] ?? migrationMap["none"];
  cs.gmAttackDisplay = mapped.attack;
  cs.gmDamageDisplay = mapped.damage;
  cs.gmAttackDsn = ghost ? "ghost" : mapped.attackDsn;
  cs.gmDamageDsn = ghost ? "ghost" : mapped.damageDsn;
  delete cs.hideRollDetails;
  delete cs.ghostRolls;
  delete cs.gmHide3dDice;
}

/**
 * Migrates the deprecated displaySaveDC setting to dnd5e challengeVisibility.
 * Modifies the configSettings object in place, removing the deprecated field.
 * @param configSettingsToMigrate - The configSettings object to migrate (will be modified)
 * @param source - The source of the migration: "startup" for world load, "import" for settings import
 */
async function migrateDisplaySaveDC(configSettingsToMigrate: any, source: "startup" | "import" = "startup") {
  const oldMidiDisplaySaveDC = configSettingsToMigrate.displaySaveDC;
  const currentDnd5eVisibility = safeGetGameSetting("dnd5e", "challengeVisibility") as string;

  // Determine most restrictive: if midi was false (hide DC) OR dnd5e is "none", result is "none"
  let newVisibility = currentDnd5eVisibility;
  if (oldMidiDisplaySaveDC === false || currentDnd5eVisibility === "none") {
    newVisibility = "none";
  }

  // Check if we need to change the dnd5e setting
  const needsChange = newVisibility !== currentDnd5eVisibility;

  // Apply the change if needed
  if (needsChange) {
    await game.settings.set("dnd5e", "challengeVisibility", newVisibility);
  }

  // Remove the deprecated field
  delete configSettingsToMigrate.displaySaveDC;

  // Show migration chat message if GM
  if (game.user === game.users?.activeGM) {
    const sourceText = source === "import"
      ? "The imported settings contained"
      : "Your midi-qol settings contained";

    let messageContent = `<h3>Midi-QOL Settings Migration</h3>`;
    messageContent += `<p>${sourceText} the deprecated <strong>Display Saving Throw DC</strong> setting. It has been migrated to use the dnd5e <strong>Challenge Visibility</strong> setting.</p>`;
    messageContent += `<ul>`;
    messageContent += `<li>Old displaySaveDC: <strong>${oldMidiDisplaySaveDC ? "Show DC" : "Hide DC"}</strong></li>`;
    messageContent += `<li>Previous dnd5e challengeVisibility: <strong>${currentDnd5eVisibility}</strong></li>`;
    if (needsChange) {
      messageContent += `<li>Updated dnd5e challengeVisibility to: <strong>${newVisibility}</strong> (most restrictive)</li>`;
    } else {
      messageContent += `<li>dnd5e challengeVisibility unchanged: <strong>${newVisibility}</strong></li>`;
    }
    messageContent += `</ul>`;
    messageContent += `<p><em>You can control this setting from the dnd5e settings or from the midi-qol config panel under Workflow → Saves.</em></p>`;

    ChatMessage.create({
      content: messageContent,
      whisper: ChatMessage.getWhisperRecipients("GM"),
      speaker: { alias: "Midi-QOL" }
    });
  }
}

export async function importSettingsFromJSON(json) {
  let requiresReload = false;
  if (typeof json === "string")
    json = JSON.parse(json);

  // Extract modules data before unwrapping TroubleShooter format
  let savedModules = json.modules;  // Regular export or TroubleShooter top-level
  if (json.midiSettings) {
    // TroubleShooter format — prefer top-level modules (has settings/incompatible augmentation)
    // but fall back to midiSettings.modules for newer regular exports
    savedModules = savedModules ?? json.midiSettings.modules;
    json = json.midiSettings;  // existing unwrap
  }
  // Also check unwrapped json.modules for regular settings exports
  savedModules = savedModules ?? json.modules;

  // Handle migration of deprecated displaySaveDC field
  const importedConfigSettings = removeOldValues(json.configSettings);
  if (importedConfigSettings.displaySaveDC !== undefined) {
    await migrateDisplaySaveDC(importedConfigSettings, "import");
  }
  // Migrate old hideRollDetails → granular GM display settings on import
  migrateGmRollHiding(importedConfigSettings);

  await game.settings.set("midi-qol", "ConfigSettings", importedConfigSettings);
  await game.settings.set("midi-qol", "MidiSoundSettings", removeOldValues(json.midiSoundSettings) ?? {});
  await game.settings.set("midi-qol", "TargetConfirmation", removeOldValues(json.targetConfirmation));

  // await game.settings.set("midi-qol", "ItemRollButtons", removeOldValues(json.itemRollButtons));
  // Migrate imported old fast-forward settings into new array format
  if (json.autoFastForwardAbilityRolls) {
    const cs = importedConfigSettings;
    if (!Array.isArray(cs.autoFastForward)) cs.autoFastForward = [];
    if (!Array.isArray(cs.gmAutoFastForward)) cs.gmAutoFastForward = [];
    for (const rollType of ["check", "save", "skill", "tool"]) {
      if (!cs.autoFastForward.includes(rollType)) cs.autoFastForward.push(rollType);
      if (!cs.gmAutoFastForward.includes(rollType)) cs.gmAutoFastForward.push(rollType);
    }
    await game.settings.set("midi-qol", "ConfigSettings", cs);
  }
  await game.settings.set("midi-qol", "AutoRemoveTargets", json.autoRemoveTargets);
  // Migrate old top-level coloredBorders into configSettings for backward-compatible imports
  if (json.coloredBorders !== undefined && !importedConfigSettings.coloredBorders) {
    let cb = json.coloredBorders;
    if (cb === "None") cb = "none"; // Normalize old default
    importedConfigSettings.coloredBorders = cb;
    await game.settings.set("midi-qol", "ConfigSettings", importedConfigSettings);
  }
  // Migrate old top-level criticalDamage/criticalDamageGM into configSettings for backward-compatible imports
  if (json.criticalDamage !== undefined && !importedConfigSettings.criticalDamage) {
    importedConfigSettings.criticalDamage = json.criticalDamage;
    if (importedConfigSettings.criticalDamage === "none") importedConfigSettings.criticalDamage = "default";
  }
  if (json.criticalDamageGM !== undefined && !importedConfigSettings.criticalDamageGM) {
    importedConfigSettings.criticalDamageGM = json.criticalDamageGM;
    if (importedConfigSettings.criticalDamageGM === "none") importedConfigSettings.criticalDamageGM = importedConfigSettings.criticalDamage ?? "default";
  }
  if (json.criticalDamage !== undefined || json.criticalDamageGM !== undefined) {
    await game.settings.set("midi-qol", "ConfigSettings", importedConfigSettings);
  }
  if (json.chatCardUpdates !== undefined) await game.settings.set("midi-qol", "ChatCardUpdates", json.chatCardUpdates);
  await game.settings.set("midi-qol", "DragDropTarget", json.dragDropTargeting);
  if (json.forceHideRoll !== undefined) {
    if (game.settings.get("midi-qol", "ForceHideRoll") !== json.forceHideRoll) requiresReload = true;
    await game.settings.set("midi-qol", "ForceHideRoll", json.forceHideRoll);
  }
  await game.settings.set("midi-qol", "showGM", json.nsaFlag);
  await game.settings.set("midi-qol", "UseWeakReferences", json.useWeakReferences);
  if (json.playerControlsInvisibleTokens !== undefined) {
    if (game.settings.get("midi-qol", "playerControlsInvisibleTokens") !== json.playerControlsInvisibleTokens) requiresReload = true;
    await game.settings.set("midi-qol", "playerControlsInvisibleTokens", json.playerControlsInvisibleTokens);
  }
  const settingsAppId = game.settings.sheet?.id;
  if (settingsAppId) foundry.applications.instances.get(settingsAppId)?.render(true);
  const exportSource = json.flags?.exportSource;
  ui.notifications?.notify(`Importing settings from foundry version ${exportSource?.coreVersion} dnd ${exportSource?.systemVersion} midi ${exportSource?.midiVersion}`);

  // Show module review dialog if saved modules include modules not active or with lower installed versions
  if (savedModules && Object.keys(savedModules).length > 0) {
    const activeModules = Object.fromEntries(
      Object.entries(savedModules).filter(([_, mod]: [string, any]) => mod.active)
    );
    const hasMismatch = Object.entries(activeModules).some(([id, mod]: [string, any]) => {
      const current = game.modules.get(id);
      if (!current?.active) return true;
      // Check if installed version is lower than saved version
      if (current.version && mod.version && foundry.utils.isNewerVersion(mod.version, current.version)) return true;
      return false;
    });
    if (hasMismatch) {
      new ModuleReviewDialog(activeModules).render(true);
    }
  }

  if (requiresReload) {
    foundry.applications.settings.SettingsConfig.reloadConfirm({ world: true });
  }
}
export let fetchSoundSettings = () => {
  midiSoundSettings = game.settings.get("midi-qol", "MidiSoundSettings") ?? {};
  if (midiSoundSettings.version === undefined) {
    midiSoundSettingsBackup = foundry.utils.duplicate(midiSoundSettings);
    midiSoundSettings = { "any": midiSoundSettings };
    midiSoundSettings.version = "0.9.48";
  }
}

// Settings load from several places; the deprecation is reported once per session
let warnedRollAlternate = false;
export let fetchParams = () => {
  if (debugEnabled > 1) debug("Fetch Params Loading");

  const showedAttackRollDetails = configSettings?.showAttackRollDetails ?? true;
  configSettings = game.settings.get("midi-qol", "ConfigSettings");
  if (configSettings.saveDROrder === undefined) configSettings.saveDROrder = "DRSaveDr";
  if (configSettings.singleDamageCalculation === undefined) configSettings.singleDamageCalculation = true;
  if (!["DRSaveDr", "SaveDRDr", "SaveDrDR"].includes(configSettings.saveDROrder)) {
    ui.notifications?.warn("invalidSaveDROrder reset to 'dm.midi/dnd5e.dm -> Saves/(dr/dv/di) - dnd5e RAW'");
    configSettings.saveDROrder = "DRSaveDr";
  }
  if (!configSettings.doReactions) configSettings.doReactions = "none";
  if (!configSettings.gmDoReactions) configSettings.gmDoReactions = "none";
  if (configSettings.reactionTimeout === undefined) configSettings.reactionTimeout = 0;
  if (typeof configSettings.rangeTarget !== "string") configSettings.rangeTarget = "none";
  if (configSettings.showReactionAttackRoll === undefined) configSettings.showReactionAttackRoll = "all";
  //@ts-expect-error type mismatch - this is for legacy true setting
  if (configSettings.rollChecksBlind === true) configSettings.rollChecksBlind = ["all"];
  if (!configSettings.rollChecksBlind) configSettings.rollChecksBlind = [];
  configSettings.rollChecksBlind = configSettings.rollChecksBlind.filter((item) => item !== "none");
  //@ts-expect-error type mismatch - this is for legacy true setting
  if (configSettings.rollSavesBlind === true) configSettings.rollSavesBlind = ["all"];
  if (!configSettings.rollSavesBlind) configSettings.rollSavesBlind = [];
  configSettings.rollSavesBlind = configSettings.rollSavesBlind.filter((item) => item !== "none");
  //@ts-expect-error type mismatch - this is for legacy true setting
  if (configSettings.rollSkillsBlind === true) configSettings.rollSkillsBlind = ["all"];
  if (!configSettings.rollSkillsBlind) configSettings.rollSkillsBlind = [];
  configSettings.rollSkillsBlind = configSettings.rollSkillsBlind.filter((item) => item !== "none");
  migrateGmRollHiding(configSettings);
  if (configSettings.addFakeDice === undefined) configSettings.addFakeDice = false;
  if (configSettings.rulesTextFill === undefined) configSettings.rulesTextFill = true;
  if (typeof configSettings.gmConsumeResource !== "string") configSettings.gmConsumeResource = "none";
  if (typeof configSettings.consumeResource !== "string") configSettings.consumeResource = "none";
  // ddb-game-log support is gone
  if (configSettings.optionalRules) Reflect.deleteProperty(configSettings.optionalRules, "enableddbGL");
  Reflect.deleteProperty(configSettings, "enableDDBGL");
  if (!configSettings.showReactionChatMessage) configSettings.showReactionChatMessage = false;
  //@ts-expect-error legacy boolean value
  if (configSettings.autoCEEffects === true) configSettings.autoCEEffects = "both";
  if (!configSettings.autoCEEffects) configSettings.autoCEEffects = "none";
  Reflect.deleteProperty(configSettings, "toggleOptionalRules");
  Reflect.deleteProperty(configSettings, "customSoundsPlaylist");
  if (!configSettings.recordAOO) configSettings.recordAOO = "none";
  if (!configSettings.enforceReactions) configSettings.enforceReactions = "none";
  if (!configSettings.enforceBonusActions) configSettings.enforceBonusActions = "none";
  if (!configSettings.enforceActions) configSettings.enforceActions = "displayOnly";
  if (!configSettings.enforceMovement) configSettings.enforceMovement = "displayOnly";
  if (!configSettings.opportunityAttacks) configSettings.opportunityAttacks = "none";
  if (!configSettings.forcedMovementProvider) configSettings.forcedMovementProvider = "auto";
  if (!configSettings.proneStanding) configSettings.proneStanding = "combat";
  if (configSettings.interactions === undefined) configSettings.interactions = true;
  if (configSettings.objectInteractions === undefined) configSettings.objectInteractions = false;
  if (configSettings.multiattack === undefined) configSettings.multiattack = true;
  if (configSettings.multiattackRunSheet === undefined) configSettings.multiattackRunSheet = true;
  if (configSettings.legendaryActions === undefined) configSettings.legendaryActions = true;
  if (configSettings.lairActions === undefined) configSettings.lairActions = true;
  if (typeof configSettings.legendaryResistance !== "string") configSettings.legendaryResistance = "ask";
  if (!configSettings.grappleProvider) configSettings.grappleProvider = "auto";
  if (configSettings.clickToAttack === undefined) configSettings.clickToAttack = false;
  if (!configSettings.hudDefaultCombat) configSettings.hudDefaultCombat = "foundry";
  if (!configSettings.hudDefaultParty) configSettings.hudDefaultParty = "none";
  if (!configSettings.hudDefaultTurnOrder) configSettings.hudDefaultTurnOrder = "none";
  //@ts-expect-error legacy boolean value
  if (configSettings.autoItemEffects === false) configSettings.autoItemEffects = "off";
  if (configSettings.playerDamageCard === undefined) configSettings.playerDamageCard = "none";
  // Roll statistics moved to the Midi Roll Statistics module (15.0), which takes its mode from what is stored here: an
  // older world's two switches become that mode, left on the stored settings for it to read
  const legacyStats = configSettings as unknown as { rollStatistics?: string, keepRollStats?: boolean, playerStatsOnly?: boolean };
  if (!legacyStats.rollStatistics && legacyStats.keepRollStats !== undefined) legacyStats.rollStatistics = !legacyStats.keepRollStats ? "off" : legacyStats.playerStatsOnly ? "players" : "all";
  if (configSettings.playerCardDamageDifferent === undefined) configSettings.playerCardDamageDifferent = true;
  if (configSettings.rollAlternate === undefined) configSettings.rollAlternate = "off";
  //@ts-expect-error legacy boolean value
  if (configSettings.rollAlternate === false) configSettings.rollAlternate = "off";
  //@ts-expect-error legacy boolean value
  if (configSettings.rollAlternate === true) configSettings.rollAlternate = "formula";
  if (["adv", "formulaadv"].includes(configSettings.rollAlternate) && !warnedRollAlternate) {
    warnedRollAlternate = true;
    foundry.utils.logCompatibilityWarning("midi-qol | Move roll formula to tooltip: the Advantage Attribution options are deprecated. The sources of advantage/disadvantage are shown by the info icon on the roll's label.",
      { since: "midi-qol 14.6.5", until: "midi-qol 14.8" });
  }
  if (configSettings.allowActorUseMacro === undefined) configSettings.allowActorUseMacro = configSettings.allowUseMacro;

  // MidiSounds.setupBasicSounds();
  // migrateExistingSounds();

  if (configSettings.addWounded === undefined) configSettings.addWounded = 0;
  if (configSettings.addWounded > 0 && configSettings.addWoundedStyle === undefined)
    configSettings.addWoundedStyle = "normal";
  if (!configSettings.addDead) configSettings.addDead = "none";
  if (typeof configSettings.addDead === "boolean" && configSettings.addDead) configSettings.addDead = "overlay"
  if (configSettings.paranoidGM === undefined) configSettings.paranoidGM = false;
  if (typeof configSettings.requiresTargets !== "string") configSettings.requiresTargets = "none";
  if (configSettings.tempHPDamageConcentrationCheck === undefined) configSettings.tempHPDamageConcentrationCheck = false;
  if (configSettings.showFastForward === undefined) configSettings.showFastForward = true;
  if (configSettings.highlightSuccess === undefined) configSettings.highlightSuccess = true;
  if (configSettings.highLightCriticalAttackOnly === undefined) configSettings.highLightCriticalAttackOnly = false;
  configSettings.optionalRules = foundry.utils.mergeObject(new ConfigSettings().optionalRules, configSettings.optionalRules ?? {}, { overwrite: true, insertKeys: true, insertValues: true });
  // Was read and defaulted under a capitalised key the Rules tab never set (its checkbox saved an unticked false); carry it over once.
  if ("ActiveDefenceDC" in configSettings.optionalRules) {
    configSettings.optionalRules.activeDefenceDC = !!Reflect.get(configSettings.optionalRules, "ActiveDefenceDC");
    Reflect.deleteProperty(configSettings.optionalRules, "ActiveDefenceDC");
  }
  // Legacy boolean: true checked actions without stopping them
  if (String(configSettings.optionalRules.incapacitated) === "true") configSettings.optionalRules.incapacitated = "warn";
  if (!configSettings.optionalRules.incapacitated) configSettings.optionalRules.incapacitated = "nothing";
  if (!configSettings.optionalRules.raging) configSettings.optionalRules.raging = "warn";
  if (!configSettings.optionalRules.wallsBlockRange) configSettings.optionalRules.wallsBlockRange = "center";
  // v14 Levels has no CONFIG.Levels.API/TemplateHandler; its sight wrapper is one "center" already uses.
  if (configSettings.optionalRules.wallsBlockRange === "centerLevels") configSettings.optionalRules.wallsBlockRange = "center";
  // Simbul's Cover Calculator has no Foundry 14 release
  if (String(configSettings.optionalRules.wallsBlockRange) === "simbuls-cover-calculator") configSettings.optionalRules.wallsBlockRange = "center";
  if (String(configSettings.optionalRules.coverCalculation) === "simbuls-cover-calculator") configSettings.optionalRules.coverCalculation = "none";
  // Alternative Token Visibility's cover moved to Alternative Token Cover long ago: a stored choice of it did nothing
  if (String(configSettings.optionalRules.wallsBlockRange) === "tokenvisibility") configSettings.optionalRules.wallsBlockRange = "center";
  if (String(configSettings.optionalRules.coverCalculation) === "tokenvisibility") configSettings.optionalRules.coverCalculation = "none";
  //@ts-expect-error legacy boolean value
  if (configSettings.optionalRules.checkFlanking === true) configSettings.optionalRules.checkFlanking = "ceadv";
  if (!configSettings.optionalRules.coverCalculation) configSettings.optionalRules.coverCalculation = "none";
  if (configSettings.optionalRules.displayBonusRolls === undefined) configSettings.optionalRules.displayBonusRolls = true;
  if (!configSettings.optionalRules.vitalityDeadCondition) configSettings.optionalRules.vitalityDeadCondition = "dead";
  if (!configSettings.optionalRules.vitalityDeathRequires) configSettings.optionalRules.vitalityDeathRequires = "vitalityOnly";

  //@ts-expect-error legacy boolean value
  if (configSettings.optionalRules.checkFlanking === false) configSettings.optionalRules.checkFlanking = "off";
  if ([true, "longFail"].includes(configSettings.optionalRules.checkRange)) configSettings.optionalRules.checkRange = "longfail";
  if (!configSettings.optionalRules.checkRange) configSettings.optionalRules.checkRange = "none";
  configSettings.optionalRules.targetMustBeSeen ??= "enforce";
  // Never set: the default; the old boolean off stays off
  //@ts-expect-error legacy boolean value
  if (configSettings.optionalRules.invisAdvantage === false) configSettings.optionalRules.invisAdvantage = "none";
  if (!configSettings.optionalRules.invisAdvantage) configSettings.optionalRules.invisAdvantage = "RAW2024";
  //@ts-expect-error legacy boolean value
  if (configSettings.optionalRules.invisAdvantage === true) configSettings.optionalRules.invisAdvantage = "RAW2014";
  // Migrate old "RAW" to "RAW2014"
  if (configSettings.optionalRules.invisAdvantage === "RAW") configSettings.optionalRules.invisAdvantage = "RAW2014";
  // "effect" (Check 'Hidden' Status: hidden from everyone) became the per-observer rule (lib/hiding.ts)
  if (!configSettings.optionalRules.hiddenAdvantage || configSettings.optionalRules.hiddenAdvantage === "effect") configSettings.optionalRules.hiddenAdvantage = "perObserver";
  //@ts-expect-error legacy nonexistent value
  if (configSettings.optionalRules.activeDefenceShowGM === true) {
    // old setting replaced with new
    configSettings.optionalRules.activeDefenceShow = "gm";
    //@ts-expect-error legacy nonexistent value
    delete configSettings.optionalRules.activeDefenceShowGM;
  }
  // Foundry 14 message modes replace the roll modes the panel used to offer.
  const legacyMode = { publicroll: "public", gmroll: "gm", blindroll: "blind", selfroll: "self" }[configSettings.optionalRules.activeDefenceShow];
  if (legacyMode) configSettings.optionalRules.activeDefenceShow = legacyMode;
  if (typeof configSettings.confirmAttackDamage !== "string") configSettings.confirmAttackDamage = "none";
  if (typeof configSettings.requireMagical !== "string" && configSettings.requireMagical !== true) configSettings.requireMagical = "off";
  if (typeof configSettings.requireMagical !== "string" && configSettings.requireMagical === true) configSettings.requireMagical = "nonspell";

  // The Optional rules switch is gone (15.0): a world stored with it off has each rule it gated off
  const stored = configSettings as unknown as { optionalRulesEnabled?: boolean };
  if (typeof configSettings.optionalRules.nearbyFoe !== "number") configSettings.optionalRules.nearbyFoe = stored.optionalRulesEnabled ? 5 : 0;
  if (stored.optionalRulesEnabled === false) Object.assign(configSettings.optionalRules, GATED_RULES_OFF);
  Reflect.deleteProperty(configSettings, "optionalRulesEnabled");
  const itemList = Object.keys(CONFIG.Item.typeLabels);
  if (!configSettings.itemTypeList && itemList.length > 0) {
    configSettings.itemTypeList = itemList.filter((type) => !["base", "backpack"].includes(type));
  }
  if (configSettings.itemTypeList === undefined) configSettings.itemTypeList = Object.keys(CONFIG.Item.typeLabels);
  if (configSettings.defaultSaveMult === undefined) configSettings.defaultSaveMult = 0.5;
  if (configSettings.ignoreSpellReactionRestriction === undefined) configSettings.ignoreSpellReactionRestriction = false;
  if (configSettings.damageImmunityMultiplier === undefined) configSettings.damageImmunityMultiplier = 0.0;
  if (configSettings.damageResistanceMultiplier === undefined) configSettings.damageResistanceMultiplier = 0.5;
  if (configSettings.damageVulnerabilityMultiplier === undefined) configSettings.damageVulnerabilityMultiplier = 2;
  if (configSettings.saveSummaryStyle === undefined) configSettings.saveSummaryStyle = "midi";
  if (!configSettings.chatCardSummaries) configSettings.chatCardSummaries = "client";
  void applyChatCardSummaries();
  if (configSettings.attackPerTarget === undefined) configSettings.attackPerTarget = false;
  if (configSettings.showAttackRollDetails === undefined) configSettings.showAttackRollDetails = true;
  // The cards already on screen show or drop the details as they are drawn again
  if (game.ready && configSettings.showAttackRollDetails !== showedAttackRollDetails)
    for (const message of game.messages?.contents.slice(-100) ?? []) void ui.chat?.updateMessage(message);
  if (configSettings.autoRemoveTemplate === undefined) configSettings.autoRemoveTemplate = true;
  if (configSettings.autoRemoveInstantaneousTemplate === undefined) configSettings.autoRemoveInstantaneousTemplate = false;
  if (configSettings.removeConcentrationEffects === undefined) configSettings.removeConcentrationEffects = "effects";
  if (configSettings.doConcentrationCheck === undefined) configSettings.doConcentrationCheck = configSettings.removeConcentration ? "chat" : "none";
  if (configSettings.undoWorkflow === undefined) configSettings.undoWorkflow = false;
  if (configSettings.playerUndo === undefined) configSettings.playerUndo = false;
  if (configSettings.undoChatColor === undefined) configSettings.undoChatColor = "Delete";
  // Undone cards are coloured by CSS from this, so a change recolours them all.
  document.documentElement.style.setProperty("--midi-qol-undone-color", configSettings.undoChatColor === "Delete" ? "transparent" : configSettings.undoChatColor);
  if (configSettings.enforceSingleWeaponTarget == undefined) configSettings.enforceSingleWeaponTarget = false;
  if (configSettings.confirmAmmunition === undefined) configSettings.confirmAmmunition = false;
  if (configSettings.gmConfirmAmmunition === undefined) configSettings.gmConfirmAmmunition = false;
  if (configSettings.playerRollSaves === "noneDialog") configSettings.playerRollSaves = "noneDialogPrivate";
  // Removed: one damage card now serves the GM and the players
  Reflect.deleteProperty(configSettings, "hidePlayerDamageCard");
  //@ts-expect-error have removed the definition
  if (configSettings.averageNPCDamage !== undefined) {
    //@ts-expect-error delete the obsolete setting;
    delete configSettings.averageNPCDamage;
  }
  if (configSettings.averageDamage === undefined) configSettings.averageDamage = "none";
  // The retired EnableWorkflow: a device that had it off reads true again (CAT still checks it)
  if (game.settings.get("midi-qol", "EnableWorkflow") !== true) void game.settings.set("midi-qol", "EnableWorkflow", true);
  //@ts-expect-error legacy boolean value
  if (configSettings.optionalRules.challengeModeArmor === true) { // old settings
    //@ts-expect-error legacy value
    if (configSettings.optionalRules.challengeModeArmorScale)
      configSettings.optionalRules.challengeModeArmor = "scale";
    else
      configSettings.optionalRules.challengeModeArmor = "challenge";
  //@ts-expect-error legacy boolean value
  } else if ([false, undefined].includes(configSettings.optionalRules.challengeModeArmor)) {
    configSettings.optionalRules.challengeModeArmor = "none"
  }

  if (configSettings.midiWoundedCondition === undefined) {
    configSettings.midiWoundedCondition = "none";
    configSettings.addWoundedStyle = "none";
  }
  if (configSettings.midiDeadCondition === undefined) configSettings.midiDeadCondition = "none";
  if (configSettings.midiUnconsciousCondition === undefined) configSettings.midiUnconsciousCondition = "none";
  // Fix for typo in en.json
  // should those be deleted entirely?
  if (configSettings.autoTarget === "wallsBlockIgnoreIncapcitated") configSettings.autoTarget = "wallsBlockIgnoreIncapacitated";
  if (configSettings.autoTarget === "wallsBlockIgnoreIncapacitated") configSettings.autoTarget = "wallsBlockIgnoreIncapacitated";
  if (configSettings.autoTarget === "alwaysIgnoreIncapcitated") configSettings.autoTarget = "alwaysIgnoreIncapacitated";
  // Removed setting (midi always applies the damage detail); kept readable for macros, never saved.
  Object.defineProperty(configSettings, "useDamageDetail", {
    configurable: true, enumerable: false,
    get() {
      foundry.utils.logCompatibilityWarning("MidiQOL.configSettings().useDamageDetail is deprecated: midi always applies the damage detail.", { since: "midi-qol 14.6.5", until: "midi-qol 14.8" });
      return true;
    }
  });
  if (configSettings.collapsibleTargets === undefined) configSettings.collapsibleTargets = true;
  if (configSettings.displayProperties === undefined) configSettings.displayProperties = true;
  criticalDamage = configSettings.criticalDamage ?? "default";
  if (!configSettings.criticalDamageGM || configSettings.criticalDamageGM === "none") configSettings.criticalDamageGM = criticalDamage;
  criticalDamageGM = configSettings.criticalDamageGM;
  nsaFlag = game.settings.get("midi-qol", "showGM");
  const previousColoredBorders = coloredBorders;
  coloredBorders = configSettings.coloredBorders ?? "none";
  // Chat cards are styled as they render, so redraw the messages already in the log for a changed setting.
  const chatLog = ui.chat;
  if (previousColoredBorders !== undefined && previousColoredBorders !== coloredBorders && chatLog?.rendered) {
    chatLog.element.querySelectorAll<HTMLElement>("li.chat-message[data-message-id]").forEach(el => {
      const message = game.messages?.get(el.dataset.messageId ?? "");
      if (message) chatLog.updateMessage(message);
    });
  }
  itemRollButtons = false; // game.settings.get("midi-qol", "ItemRollButtons");

  // Migrate old fast-forward settings to new granular arrays
  if (!fastForwardMigrationDone) {
    let needsFastForwardMigration = false;
    const oldFastForwardPlayer = typeof configSettings.autoFastForward === "string" ? configSettings.autoFastForward : undefined;
    //@ts-expect-error checking for old boolean format
    const oldGmFfAttack: boolean | undefined = typeof configSettings.gmAutoFastForwardAttack === "boolean" ? configSettings.gmAutoFastForwardAttack : undefined;
    //@ts-expect-error checking for old boolean format
    const oldGmFfDamage: boolean | undefined = typeof configSettings.gmAutoFastForwardDamage === "boolean" ? configSettings.gmAutoFastForwardDamage : undefined;
    let oldAbilityRolls: boolean | undefined;

    if (typeof configSettings.autoFastForward === "string") {
      const oldValue = configSettings.autoFastForward as unknown as string;
      const newValue: string[] = [];
      if (oldValue === "attack" || oldValue === "all") newValue.push("attack");
      if (oldValue === "damage" || oldValue === "all") newValue.push("damage");
      configSettings.autoFastForward = newValue;
      needsFastForwardMigration = true;
    }
    if (oldGmFfAttack !== undefined || oldGmFfDamage !== undefined) {
      const newGmValue: string[] = [];
      if (oldGmFfAttack) newGmValue.push("attack");
      if (oldGmFfDamage) newGmValue.push("damage");
      configSettings.gmAutoFastForward = newGmValue;
      //@ts-expect-error cleanup old properties
      delete configSettings.gmAutoFastForwardAttack;
      //@ts-expect-error cleanup old properties
      delete configSettings.gmAutoFastForwardDamage;
      needsFastForwardMigration = true;
    }
    // Migrate standalone AutoFastForwardAbilityRolls setting into the arrays
    try {
      oldAbilityRolls = game.settings.get("midi-qol", "AutoFastForwardAbilityRolls") as boolean;
      if (oldAbilityRolls) {
        for (const rollType of ["check", "save", "skill", "tool"]) {
          if (!configSettings.autoFastForward.includes(rollType)) configSettings.autoFastForward.push(rollType);
          if (!configSettings.gmAutoFastForward.includes(rollType)) configSettings.gmAutoFastForward.push(rollType);
        }
        needsFastForwardMigration = true;
      }
    } catch (e) {
      // Setting may not be registered yet or already removed - that's fine
    }
    if (needsFastForwardMigration) {
      console.warn("midi-qol | Migrated fast-forward settings to granular arrays:",
        `\n  Player autoFastForward: "${oldFastForwardPlayer ?? "(already migrated)"}" → [${configSettings.autoFastForward.join(", ")}]`,
        `\n  GM gmAutoFastForwardAttack: ${oldGmFfAttack ?? "(already migrated)"}, gmAutoFastForwardDamage: ${oldGmFfDamage ?? "(already migrated)"} → gmAutoFastForward: [${configSettings.gmAutoFastForward.join(", ")}]`,
        `\n  AutoFastForwardAbilityRolls: ${oldAbilityRolls ?? false}`
      );
      // Defer settings writes until game is ready (fetchParams may be called from init/setup hooks)
      const persistMigration = () => {
        game.settings.set("midi-qol", "ConfigSettings", configSettings);
        if (oldAbilityRolls) game.settings.set("midi-qol", "AutoFastForwardAbilityRolls", false);
      };
      if (game.ready) persistMigration();
      else Hooks.once("ready", persistMigration);
    }
    fastForwardMigrationDone = true;
  }
  if (!Array.isArray(configSettings.autoFastForward)) configSettings.autoFastForward = [];
  if (!Array.isArray(configSettings.gmAutoFastForward)) configSettings.gmAutoFastForward = [];

  // Migrate standalone PreferredGM setting into configSettings
  if (configSettings.preferredGM === undefined) {
    try {
      const oldPreferredGM = game.settings.get("midi-qol", "PreferredGM") as string;
      if (oldPreferredGM && oldPreferredGM !== "") {
        configSettings.preferredGM = oldPreferredGM;
        console.warn(`midi-qol | Migrated PreferredGM setting "${oldPreferredGM}" into configSettings`);
        game.settings.set("midi-qol", "ConfigSettings", configSettings);
      } else {
        configSettings.preferredGM = "";
      }
    } catch (e) {
      configSettings.preferredGM = "";
    }
  }

  // Migrate standalone CriticalDamage/CriticalDamageGM settings into configSettings
  if (configSettings.criticalDamage === undefined) {
    try {
      const oldCriticalDamage = game.settings.get("midi-qol", "CriticalDamage") as string;
      configSettings.criticalDamage = (!oldCriticalDamage || oldCriticalDamage === "none") ? "default" : oldCriticalDamage;
      const oldCriticalDamageGM = game.settings.get("midi-qol", "CriticalDamageGM") as string;
      configSettings.criticalDamageGM = (!oldCriticalDamageGM || oldCriticalDamageGM === "none") ? configSettings.criticalDamage : oldCriticalDamageGM;
      console.warn(`midi-qol | Migrated CriticalDamage settings into configSettings (player: "${configSettings.criticalDamage}", GM: "${configSettings.criticalDamageGM}")`);
      game.settings.set("midi-qol", "ConfigSettings", configSettings);
    } catch (e) {
      configSettings.criticalDamage = "default";
      configSettings.criticalDamageGM = "default";
    }
  }

  // Migrate standalone ColoredBorders setting into configSettings
  if (configSettings.coloredBorders === undefined) {
    try {
      const oldColoredBorders = game.settings.get("midi-qol", "ColoredBorders") as string;
      // Normalize "None" (old default) to "none" (matches options keys)
      configSettings.coloredBorders = (!oldColoredBorders || oldColoredBorders === "None") ? "none" : oldColoredBorders;
      console.warn(`midi-qol | Migrated ColoredBorders setting "${oldColoredBorders}" into configSettings as "${configSettings.coloredBorders}"`);
      game.settings.set("midi-qol", "ConfigSettings", configSettings);
    } catch (e) {
      configSettings.coloredBorders = "none";
    }
  }

  autoRemoveTargets = game.settings.get("midi-qol", "AutoRemoveTargets");
  if (autoRemoveTargets === "allGM") {
    autoRemoveTargets = game.user?.isGM ? "all" : "dead";
  }
  let debugText: string = game.settings.get("midi-qol", "Debug");
  forceHideRoll = game.settings.get("midi-qol", "ForceHideRoll");
  dragDropTargeting = game.settings.get("midi-qol", "DragDropTarget");
  chatCardUpdates = game.settings.get("midi-qol", "ChatCardUpdates");
  const oldWeakReferences = useWeakReferences;
  useWeakReferences = game.settings.get("midi-qol", "UseWeakReferences") ?? false;
  if (useWeakReferences !== oldWeakReferences) Workflow.clearWorkflows();
  targetConfirmation = game.settings.get("midi-qol", "TargetConfirmation");
  if (configSettings.griddedGridless === undefined) configSettings.griddedGridless = false;
  if (configSettings.gridlessFudge === undefined) configSettings.gridlessFudge = 0;
  if (configSettings.concentrationIncapacitatedConditionCheck === undefined) configSettings.concentrationIncapacitatedConditionCheck = false;
  if (configSettings.activationAutomation === undefined) configSettings.activationAutomation = "chat";
  if (targetConfirmation === undefined || typeof targetConfirmation === "string" || targetConfirmation instanceof String) targetConfirmation = {
    enabled: false,
    always: false,
    noneTargeted: false,
    hasAttack: false,
    hasCreatureTarget: false,
    targetSelf: false,
    hasAoE: false,
    hasRangedAoE: false,
    longRange: false,
    inCover: false,
    allies: false,
    mixedDisposition: false,
    gridPosition: { x: 0, y: 0 }
  };
  // The config form saved this checkbox under a misspelt key.
  if (targetConfirmation && "mixedDispositiion" in targetConfirmation) {
    targetConfirmation.mixedDisposition ||= !!targetConfirmation.mixedDispositiion;
    Reflect.deleteProperty(targetConfirmation, "mixedDispositiion");
  }

  setDebugLevel(debugText);

  if (configSettings.concentrationAutomation && game.user === game.users?.activeGM) {
    Hooks.once("ready", () => {
      if (configSettings.concentrationAutomation) {
        ui.notifications?.warn(`Midi concentration automation is deprecated in favour of ${game.system?.title} concentration checking - settings updated to use ${game.system?.id} concentration`, { permanent: true })
      };
      configSettings.concentrationAutomation = false;
      game.settings.set("dnd5e", "disableConcentration", false);
      game.settings.set("midi-qol", "ConfigSettings", configSettings)
    });
  }

  // Migration: displaySaveDC -> dnd5e challengeVisibility
  //@ts-expect-error legacy property that's been removed from ConfigSettings
  if (configSettings.displaySaveDC !== undefined && game.user === game.users?.activeGM) {
    Hooks.once("ready", async () => {
      await migrateDisplaySaveDC(configSettings, "startup");
      await game.settings.set("midi-qol", "ConfigSettings", configSettings);
    });
  }

  // Settings added since the world last saved them, or left out of an imported file, take their defaults
  const defaults = new ConfigSettings();
  for (const key of Object.keys(defaults) as (keyof ConfigSettings)[]) {
    if (configSettings[key] === undefined) Object.assign(configSettings, { [key]: foundry.utils.deepClone(defaults[key]) });
  }

  updateFlankingStatusEffects();
  Hooks.callAll("midi-qol.ConfigSettingsChanged");
}

export function readySettingsSetup() {
  // Deprecated: PreferredGM has moved to configSettings.preferredGM (shown on GM tab)
  // Kept registered for migration from old setting value
  game.settings.register("midi-qol", "PreferredGM", {
    name: "midi-qol.PreferredGM.Name",
    hint: "midi-qol.PreferredGM.Hint",
    scope: "world",
    default: "",
    config: false,
    type: String,
  });
}

function keysToOptionsObj(prefix: string, keys: string[]): Record<string, string> {
  return Object.fromEntries(keys.map(key => [key, `midi-qol.${prefix}.${key}`]));
}

function keysToExtendedOptionsObj(prefix: string, keys: string[]): SelectOptions {
  return Object.fromEntries(keys.map(key => [key, {
    label: `midi-qol.${prefix}.${key}`,
    hint: `midi-qol.${prefix}.expandedHints.${key}`
  }]));
}

export const criticalDamageChoices = keysToOptionsObj("CriticalDamageChoices", [
  "default",
  "maxDamage",
  "maxCrit",
  "maxCritRoll",
  "maxAll",
  "doubleDice",
  "explode",
  "maxDamageExplode",
  "explodeCharacter",
  "explodeNPC",
  "baseDamage",
  "maxBaseRollCrit",
  "bestOfTwo"
]);

export const coloredBordersOptions = keysToOptionsObj("ColoredBordersOptions", [
  "none",
  "borders",
  "borderNamesText",
  "borderNamesBackground"
]);

export const autoRemoveTargetsOptions = keysToOptionsObj("AutoRemoveTargetsOptions", [
  "none",
  "dead",
  "allGM",
  "all"
]);

export const debugOptions = keysToOptionsObj("DebugOptions", [
  "none",
  "warn",
  "debug",
  "all"
]);

export const autoRollDamageOptions = keysToExtendedOptionsObj("autoRollDamageOptions", [
  "none",
  "always",
  "saveOnly",
  "onHit"
]);

export const autoCheckHitOptions = keysToExtendedOptionsObj("autoCheckHitOptions", [
  "none",
  "all",
  "whisper",
  "gmOnly"
]);


export const autoTargetOptions = keysToExtendedOptionsObj("autoTargetOptions", [
  "none",
  "always",
  "alwaysIgnoreIncapacitated",
  "alwaysIgnoreDefeated",
  "wallsBlock",
  "wallsBlockIgnoreIncapacitated",
  "wallsBlockIgnoreDefeated",
  "walledtemplates"
]);


export const saveSummaryStyleOptions = keysToExtendedOptionsObj("saveSummaryStyleOptions", ["midi", "dnd5e"]);
export const chatCardSummariesOptions = keysToExtendedOptionsObj("chatCardSummariesOptions", ["client", "always", "never"]);

export const autoCheckSavesOptions = keysToExtendedOptionsObj("autoCheckSavesOptions", [
  "none",
  "allNoRoll",
  "all",
  "allShow",
  "whisper",
  "gmOnly",
]);


export const rangeTargetOptions = keysToExtendedOptionsObj("rangeTargetOptions", [
  "none",
  "always",
  "alwaysIgnoreIncapacitated",
  "alwaysIgnoreDefeated",
  "wallsBlock",
  "wallsBlockIgnoreIncapacitated",
  "wallsBlockIgnoreDefeated"
]);


export const autoApplyDamageOptions = keysToExtendedOptionsObj("autoApplyDamageOptions", [
  "none",
  "noCard",
  "noCardMisses",
  "yes",
  "yesCard",
  "yesCardMisses",
  "yesCardNPC"
]);


export const playerDamageCardOptions = keysToExtendedOptionsObj("playerDamageCardOptions", [
  "none",
  "playerresults",
  "playerbuttons",
  "npcplayerresults",
  "npcplayerbuttons"
]);

export const removeButtonsOptions = keysToOptionsObj("removeButtonsOptions", [
  "off",
  "attack",
  "damage",
  "all",
  "everything"
]);

export const damageImmunitiesOptions = keysToExtendedOptionsObj("damageImmunitiesOptions", [
  "none",
  "immunityDefault",
  "immunityPhysical"
]);

export const showItemDetailsOptions = keysToExtendedOptionsObj("showItemDetailsOptions", [
  "none",
  "cardOnly",
  "pc",
  "all"
]);

export const rollNPCSavesOptions = keysToExtendedOptionsObj("rollNPCSavesOptions", [
  "none",
  "auto",
  "autoDialog",
  "mtb",
  "ftb",
  "rer"
]);

export const playerRollSavesOptions = keysToExtendedOptionsObj("playerRollSavesOptions", [
  "none",
  "nonePublic",
  "noneDialogPublic",
  "noneDialogPrivate",
  "noneDialogSelf",
  "noneDialogBlind",
  "chat",
  "mtb",
  "ftb",
  "rer"
]);

export const gmAttackDisplayOptions = keysToExtendedOptionsObj("gmAttackDisplayOptions", [
  "full",
  "hideFormula",
  "d20Only",
  "attackTotal",
  "hitMiss",
  "hitMissCrit",
  "hidden"
]);

export const gmDamageDisplayOptions = keysToExtendedOptionsObj("gmDamageDisplayOptions", [
  "full",
  "totalOnly",
  "hidden"
]);

export const gmDsnDisplayOptions = keysToExtendedOptionsObj("gmDsnDisplayOptions", [
  "show",
  "ghost",
  "none"
]);

export const blindRollDisplayOptions = keysToExtendedOptionsObj("blindRollDisplayOptions", [
  "hidden",
  "obscured"
]);

export const showReactionAttackRollOptions = keysToExtendedOptionsObj("ShowReactionAttackRollOptions", [
  "none",
  "d20",
  "all",
  "allCrit"
]);

export const onUseMacroOptions = keysToExtendedOptionsObj("onUseMacroOptions", [
  "preTargeting",
  "preItemRoll",
  "templatePlaced",
  "preAttackRoll",
  "preAttackRollConfig",
  "preCheckHits",
  "postAttackRoll",
  "preDamageRoll",
  "postDamageRoll",
  "damageBonus",
  "preSave",
  "postSave",
  "preDamageRollConfig",
  "preDamageApplication",
  "preActiveEffects",
  "postActiveEffects",
  "isTargeted",
  "isPreAttacked",
  "isAttacked",
  "isHit",
  "preTargetSave",
  "isSave",
  "isSaveSuccess",
  "isSaveFailure",
  "preTargetDamageApplication",
  "postTargetEffectApplication",
  "preTeleport",
  "postTeleport",
  "isDamaged",
  "all"
]);

export const ammunitionPerTargetOptions = keysToOptionsObj("AmmunitionPerTargetOptions", [
  "default",
  "use",
  "target"
]);

export const confirmTargetOptions = keysToOptionsObj("ConfirmTargetOptions", [
  "default",
  "always",
  "never"
]);

export const triggeredActivityTargetOptions = keysToOptionsObj("TriggeredActivityTargetOptions", [
  "self",
  "targets",
  "hitTargets",
  "missedTargets",
  "failedSaves",
  "saveTargets",
  "near",
  "retarget"
]);

export const triggeredActivityRollAsOptions = keysToOptionsObj("TriggeredActivityRollAsOptions", [
  "self",
  "firstTarget",
  "firstHitTarget",
  "firstMissedTarget",
  "firstSaveTarget",
  "firstFailedSaveTarget"
]);

/** Key for "downgrade immunity to resistance". Lives alongside the ignore keys in the same set. */
export const DOWNGRADE_IMMUNITY_KEY = "ddi";

/** dnd5e's trait value for "All Damage". Not a member of CONFIG.DND5E.damageTypes. */
export const ALL_DAMAGE_KEY = "ALL";

// Base ignore traits options (apply to all damage types)
export const ignoreTraitsOptionsBase = {
  idi: {
    label: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idi.label",
    hint: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idi.hint"
  },
  idr: {
    label: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idr.label",
    hint: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idr.hint"
  },
  idv: {
    label: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idv.label",
    hint: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idv.hint"
  },
  ida: {
    label: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.ida.label",
    hint: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.ida.hint"
  },
  idm: {
    label: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idm.label",
    hint: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idm.hint"
  }
,
  ddi: {
    label: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.ddi.label",
    hint: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.ddi.hint"
  }
};

// For backwards compatibility
export const ignoreTraitsOptions = ignoreTraitsOptionsBase;

// Category labels for damage-type specific options
export const ignoreTraitsCategoryLabels = {
  idi: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idi.short",
  idr: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idr.short",
  idv: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idv.short",
  ida: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.ida.short",
  idm: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idm.short",
  ddi: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.ddi.short"
};

/**
 * Get ignore traits options including damage-type specific options.
 * Returns options in format: { value, label, group? }
 * Values are either "idi" (all) or "idi.fire" (specific damage type)
 */
export function getIgnoreTraitsOptions(): { value: string, label: string, group?: string }[] {
  const options: { value: string, label: string, group?: string }[] = [];
  const damageTypes = CONFIG.DND5E?.damageTypes ?? {};

  // Add base "all" options first
  for (const [key, entry] of Object.entries(ignoreTraitsOptionsBase)) {
    options.push({
      value: key,
      label: i18n(entry.label),
      group: i18n("midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.allTypes")
    });
  }

  // Add damage-type specific options for each category
  for (const [category, categoryEntry] of Object.entries(ignoreTraitsOptionsBase)) {
    const categoryLabel = i18n(ignoreTraitsCategoryLabels[category] ?? categoryEntry.label);
    for (const [dt, dtConfig] of Object.entries(damageTypes)) {
      const dtLabel = (dtConfig as any).label ?? dt;
      options.push({
        value: `${category}.${dt}`,
        label: `${categoryLabel}: ${dtLabel}`,
        group: categoryLabel
      });
    }
  }

  return options;
}

export const aoeTargetTypeOptions = keysToOptionsObj("AoETargetTypeOptions", [
  "any",
  "ally",
  "notAlly",
  "enemy",
  "notEnemy",
  "neutral",
  "notNeutral",
  "hostile",
  "notHostile",
  "Friendly", //grr
  "notFriendly"
]);

export const autoCEEffectsOptions = keysToExtendedOptionsObj("AutoCEEffectsOptions", [
  "none",
  "itempri",
  "cepri",
  "both"
]);


export const visionTestHeightOptions = keysToExtendedOptionsObj("VisionTestHeightOptions", [
  "center",
  "top"
]);

export const templatePlacedOriginOptions = keysToExtendedOptionsObj("TemplatePlacedOriginOptions", [
  "floor",
  "caster"
]);

export const templateOriginHeightOptions = keysToExtendedOptionsObj("TemplateOriginHeightOptions", [
  "base",
  "top",
  "eye"
]);

export const wallsBlockRangeOptionsNew = keysToExtendedOptionsObj("WallsBlockRangeOptionsNew", [
  "none",
  "center",
  "levelsautocover",
  "tokencover",
  "simplecover5e"
]);

export const coverCalculationOptions = keysToExtendedOptionsObj("CoverCalculationOptions", [
  "none",
  "dnd5eStatus",
  "simplecover5e",
  "levelsautocover",
  "tokencover"
]);


export const hiddenAdvantageOptions = keysToExtendedOptionsObj("HiddenAdvantageOptions", [
  "none",
  "perObserver",
  "perObserverPassive",
  "perceptive"
]);

export const addDeadOptions = keysToExtendedOptionsObj("AddDeadOptions", [
  "none",
  "overlay",
  "normal"
]);

export const requiresTargetsOptions = keysToExtendedOptionsObj("requiresTargetsOptions", [
  "none",
  "combat",
  "tokens",
  "always"
]);

export const doReactionsOptions = keysToExtendedOptionsObj("DoReactionsOptions", [
  "all",
  "allMI",
  "none"
]);

export const gmDoReactionsOptions = keysToExtendedOptionsObj("GMDoReactionsOptions", [
  "all",
  "allMI",
  "none"
]);

export const recordAOOOptions = keysToExtendedOptionsObj("RecordAOOOptions", [
  "none",
  "character",
  "all"
]);

export const EnforceMovementOptions = keysToExtendedOptionsObj("EnforceMovementOptions", ["none", "displayOnly", "warn", "enforce"]);
export const OpportunityAttacksOptions = keysToExtendedOptionsObj("OpportunityAttacksOptions", ["none", "prompt"]);
export const ForcedMovementProviderOptions = keysToExtendedOptionsObj("ForcedMovementProviderOptions", ["auto", "midi-qol", "cat"]);
export const ProneStandingOptions = keysToExtendedOptionsObj("ProneStandingOptions", ["none", "combat"]);

export const EnforceReactionsOptions = keysToExtendedOptionsObj("EnforceReactionsOptions", [
  "none",
  "displayOnly",
  "character",
  "all"
]);

export const autoEffectsOptions = keysToExtendedOptionsObj("AutoEffectsOptions", [
  "off",
  "applyNoButton",
  "applyRemove",
  "applyLeave"
]);


export const requireMagicalOptions = keysToExtendedOptionsObj("RequireMagicalOptions", [
  "off",
  "nonspell",
  "allitems"
]);

export const checkFlankingOptions = keysToExtendedOptionsObj("CheckFlankingOptions", [
  "off",
  "advonly",
  "ceonly",
  "midiFlanking",
  "ceflanked",
  "midiFlanked",
  "ceflankedNoconga",
  "midiFlankedNoConga"
]);

export const flankingBonusOptions = {
  "advantage": "midi-qol.FlankingBonusOptions.advantage",
  "1": "midi-qol.FlankingBonusOptions.1",
  "2": "midi-qol.FlankingBonusOptions.2",
  "3": "midi-qol.FlankingBonusOptions.3",
  "4": "midi-qol.FlankingBonusOptions.4",
  "5": "midi-qol.FlankingBonusOptions.5",
};

export const rollAlternateOptions = keysToExtendedOptionsObj("RollAlternateOptions", [
  "off",
  "formula",
  "adv",
  "formulaadv"
]);

export const consumeResourceOptions = keysToExtendedOptionsObj("ConsumeResourceOptions", [
  "none",
  "spell",
  "item",
  "both"
]);


export const averageDamageOptions = keysToExtendedOptionsObj("AverageDamageOptions", [
  "none",
  "npc",
  "character",
  "all"
]);

export const removeConcentrationEffectsOptions = keysToExtendedOptionsObj("RemoveConcentrationEffectsOptions", [
  "none",
  "effects",
  "effectsTemplates"
]);

export const incapacitatedOptions = keysToExtendedOptionsObj("IncapacitatedOptions", [
  "nothing",
  "enforce",
  "warn"
]);

export const targetMustBeSeenOptions = keysToExtendedOptionsObj("TargetMustBeSeenOptions", [
  "nothing",
  "enforce",
  "warn"
]);

export const checkRangeOptions = keysToExtendedOptionsObj("CheckRangeOptions", [
  "none",
  "longfail",
  "longdisadv"
]);

export const distanceMeasurementOptions = keysToExtendedOptionsObj("DistanceMeasurementOptions", [
  "default",
  "center",
  "perimeter"
]);

export const invisAdvantageOptions = keysToExtendedOptionsObj("InvisAdvantageOptions", [
  "none",
  "RAW2014",
  "RAW2024",
  "vision"
]);

export const legendaryResistanceOptions = keysToExtendedOptionsObj("LegendaryResistanceOptions", ["ask", "auto", "off"]);

export const confirmAttackDamageOptions = keysToExtendedOptionsObj("ConfirmAttackDamageOptions", [
  "none",
  "gmOnly",
  "GMPlayer"
]);

export const challengeModeArmorOptions = keysToExtendedOptionsObj("ChallengeModeArmorOptions", [
  "none",
  "challenge",
  "scale",
  "scaleNoAR"
]);

export const defaultOtherActivityOptions = keysToExtendedOptionsObj("DefaultOtherActivityOptions", [
  "auto",
  "none"
]);

export const saveDROrderOptions = keysToExtendedOptionsObj("SaveDROrderOptions", [
  "DRSaveDr",
  "SaveDRDr",
  "SaveDrDR"
]);

export const doConcentrationCheckOptions = keysToExtendedOptionsObj("DoConcentrationCheckOptions", [
  "none",
  "chatOnly",
  "chat",
  "item"
]);

export const activationAutomationOptions = keysToOptionsObj("ActivationAutomationOptions", [
  "none",
  "chat",
  "auto"
]);

export const rollConfigOptions = keysToOptionsObj("ConfigDialogOptions", [
  "default",
  "always",
  "never"
]);
export const damageConfigOptions = keysToOptionsObj("ConfigDialogOptions", [
  "default",
  "always",
  "never"
]);
export const consumeConfigOptions = keysToOptionsObj("ConfigDialogOptions", [
  "default",
  "always",
  "never"
]);

export const registerSettings = function () {
  // Workflow token sets read as canvas tokens until MidiQOL.setTokenDocumentSets(true) (TokenDocumentSet document mode);
  // read once at init, so a change needs a reload. Removed in 14.8.0: sets then always read as TokenDocuments.
  game.settings.register("midi-qol", "EntryEditorView", {
    scope: "client",
    type: String,
    config: false,
    default: "sentence"
  });

  // Token visuals (services/tokenVisuals): every available provider draws the kinds it can; these are not used
  game.settings.register("midi-qol", "TokenVisualsOff" as never, {
    name: "midi-qol.TokenVisuals.Name",
    hint: "midi-qol.TokenVisuals.Hint",
    scope: "world",
    config: false,
    type: new foundry.data.fields.SetField(new foundry.data.fields.StringField({ required: true, blank: false,
      choices: () => Object.fromEntries(serviceProviders("tokenVisuals").map(p => [p.id, p.label ?? p.id])) })),
    default: [],
    onChange: () => Hooks.callAll("midi-qol.servicesChanged", "tokenVisuals")
  } as never);

  game.settings.register("midi-qol", "EntryEditorPlayers", {
    name: "midi-qol.EntryEditorPlayers.Name",
    hint: "midi-qol.EntryEditorPlayers.Hint",
    scope: "world",
    type: Boolean,
    config: false,
    default: false
  });

  game.settings.register("midi-qol", "tokenDocumentSets", {
    scope: "world",
    type: Boolean,
    config: false,
    default: false,
    requiresReload: true
  });

  // ========================================
  // Hidden settings (config: false) - registered first
  // ========================================

  game.settings.register("midi-qol", "ConfigSettings", {
    scope: "world",
    // @ts-expect-error Object type is valid for Foundry settings
    type: Object,
    default: configSettings,
    onChange: fetchParams,
    config: false
  });

  game.settings.register("midi-qol", "MidiSoundSettings", {
    scope: "world",
    type: Object,
    default: midiSoundSettings,
    onChange: fetchSoundSettings,
    config: false
  });

  game.settings.register("midi-qol", "MidiSoundSettings-backup", {
    scope: "world",
    type: Object,
    default: {},
    config: false
  });

  game.settings.register("midi-qol", "acknowledgedOverlaps", {
    scope: "world",
    default: [],
    type: Array,
    config: false
  });

  game.settings.register("midi-qol", "TargetConfirmation", {
    scope: "user",
    type: Object,
    default: defaultTargetConfirmationSettings,
    config: false,
    onChange: fetchParams
  });

  game.settings.register("midi-qol", "last-run-version", {
    type: String,
    config: false,
    default: "0.0.0",
    requiresReload: true
  });

  game.settings.register("midi-qol", "instanceId", {
    type: String,
    config: false,
    default: "",
    requiresReload: true
  });

  // ========================================
  // Visible settings (config: true)
  // ========================================

  registerHiddenGroundCueSetting();
  registerInsideLookSetting();
  registerStackPicker();
  registerChatCardSummariesSetting();
  registerRulesTextSettings();

  // The settings panel's Overview: profiles the GM saved (id: its name and a level for each core row)
  game.settings.register("midi-qol", "SettingsProfiles" as never, { scope: "world", config: false, type: Object, default: {} } as never);
  game.settings.register("midi-qol", "OverlayItems", {
    name: "midi-qol.OverlayItems.Name",
    hint: "midi-qol.OverlayItems.Hint",
    scope: "world",
    default: true,
    config: false,
    type: Boolean,
    onChange: () => { void overlaySettingChanged(); }
  });
  // Ending a spell on one creature (Dispel Magic): the spell ends there only (Sage Advice SA183), or the whole spell
  game.settings.register("midi-qol", "DispelEndsWholeSpell", {
    name: "midi-qol.DispelEndsWholeSpell.Name",
    hint: "midi-qol.DispelEndsWholeSpell.Hint",
    scope: "world",
    default: false,
    config: false,
    type: Boolean
  });


  // Player preferences are "user" settings: they follow the player to any device (user, 2026-11-21). Those that were
  // "client" before are copied from this device once (migrateClientToUserSettings)
  // M15 5b (user, 2026-11-21): per player, offers are shown even when they can't change the result
  game.settings.register("midi-qol", "ShowAllBonusOffers", {
    name: "midi-qol.ShowAllBonusOffers.Name",
    hint: "midi-qol.ShowAllBonusOffers.Hint",
    // The table's, in midi's settings panel (Rolls)
    scope: "world",
    default: false,
    config: false,
    type: Boolean
  });

  // M18 (lib/cues.ts): per player, each channel's presenters in the order to try them (unlisted ones after, by priority)
  game.settings.register("midi-qol", "PresenterOrder", {
    name: "midi-qol.PresenterOrder.Name",
    hint: "midi-qol.PresenterOrder.Hint",
    scope: "user",
    default: {},
    config: false,
    type: Object
  });

  // M18 stage 2: a use waits (at most this many seconds) for its animations before damage and effects; 0: never
  game.settings.register("midi-qol", "PresentationWait", {
    name: "midi-qol.PresentationWait.Name",
    hint: "midi-qol.PresentationWait.Hint",
    scope: "world",
    default: 0,
    config: false,
    type: Number,
    range: { min: 0, max: 10, step: 0.5 }
  });

  // M18 stage 2: each player's presentation preferences (presenters read them as cue.viewer)
  game.settings.register("midi-qol", "PresentationVolume", {
    name: "midi-qol.PresentationVolume.Name",
    hint: "midi-qol.PresentationVolume.Hint",
    scope: "user",
    default: 100,
    config: false,
    type: Number,
    range: { min: 0, max: 100, step: 5 }
  });
  game.settings.register("midi-qol", "PresentationVisuals", {
    name: "midi-qol.PresentationVisuals.Name",
    hint: "midi-qol.PresentationVisuals.Hint",
    scope: "user",
    default: true,
    config: false,
    type: Boolean,
    onChange: () => syncVisualsFlag()
  });
  game.settings.register("midi-qol", "PresentationReducedMotion", {
    name: "midi-qol.PresentationReducedMotion.Name",
    hint: "midi-qol.PresentationReducedMotion.Hint",
    scope: "user",
    default: false,
    config: false,
    type: Boolean,
    onChange: () => syncVisualsFlag()
  });

  // Retired (it switched nothing off): still registered, hidden and always true, because CAT's troubleshooter reads the
  // setting and its name. To be deleted once CAT no longer asks for it.
  game.settings.register("midi-qol", "EnableWorkflow", {
    name: "midi-qol.EnableWorkflow.Name",
    scope: "client",
    default: true,
    config: false,
    type: Boolean,
    onChange: value => { if (value !== true) void game.settings.set("midi-qol", "EnableWorkflow", true); }
  });

  // Deprecated: PreferredGM has moved to configSettings.preferredGM (shown on GM tab)
  game.settings.register("midi-qol", "PreferredGM", {
    name: "midi-qol.PreferredGM.Name",
    hint: "midi-qol.PreferredGM.Hint",
    scope: "world",
    default: "",
    config: false,
    type: String
  });

  // Unused; still registered because CAT's troubleshooter requires it to be true
  game.settings.register("midi-qol", "ReplaceDefaultActivities", {
    name: "midi-qol.ReplaceDefaultActivities.Name",
    scope: "world",
    default: true,
    config: false,
    type: Boolean
  });

  // Deprecated: kept for one version cycle to allow migration of old value into configSettings arrays
  game.settings.register("midi-qol", "AutoFastForwardAbilityRolls", {
    name: "midi-qol.AutoFastForwardAbilityRolls.Name",
    hint: "midi-qol.AutoFastForwardAbilityRolls.Hint",
    scope: "world",
    default: false,
    type: Boolean,
    config: false,
  });


  game.settings.register("midi-qol", "showGM", {
    name: "midi-qol.showGM.Name",
    hint: "midi-qol.showGM.Hint",
    scope: "world",
    default: false,
    type: Boolean,
    config: true,
    onChange: fetchParams
  });
  
  game.settings.register("midi-qol", "ForceHideRoll", {
    name: "midi-qol.ForceHideRoll.Name",
    hint: "midi-qol.ForceHideRoll.Hint",
    // The table's, in midi's settings panel (Chat & Display)
    scope: "world",
    default: true,
    type: Boolean,
    config: false,
    onChange: fetchParams,
    requiresReload: true
  });

  game.settings.register("midi-qol", "DragDropTarget", {
    name: "midi-qol.DragDropTarget.Name",
    hint: "midi-qol.DragDropTarget.Hint",
    // Each player's own, in the Player settings window (Targeting)
    scope: "user",
    default: false,
    type: Boolean,
    onChange: fetchParams,
    config: false
  });

  // Deprecated: CriticalDamage/CriticalDamageGM have moved to configSettings (shown on Workflow > Damage tab)
  // Kept registered for migration from old setting values
  game.settings.register("midi-qol", "CriticalDamageGM", {
    name: "midi-qol.CriticalDamageGM.Name",
    scope: "world",
    default: "none",
    type: String,
    config: false,
    choices: criticalDamageChoices,
    onChange: fetchParams
  });
  game.settings.register("midi-qol", "CriticalDamage", {
    name: "midi-qol.CriticalDamage.Name",
    scope: "world",
    default: "default",
    type: String,
    config: false,
    choices: criticalDamageChoices,
    onChange: fetchParams
  });

  // Deprecated: ColoredBorders has moved to configSettings.coloredBorders (shown on Misc tab)
  // Kept registered for migration from old setting value
  game.settings.register("midi-qol", "ColoredBorders",
    {
      name: "midi-qol.ColoredBorders.Name",
      hint: "midi-qol.ColoredBorders.Hint",
      scope: "world",
      default: "None",
      type: String,
      config: false,
      choices: coloredBordersOptions,
      onChange: fetchParams
    });

  game.settings.register("midi-qol", "AutoRemoveTargets", {
    name: "midi-qol.AutoRemoveTargets.Name",
    hint: "midi-qol.AutoRemoveTargets.Hint",
    scope: "user",
    default: "dead",
    type: String,
    config: false,
    choices: autoRemoveTargetsOptions,
    onChange: fetchParams
  });
  game.settings.registerMenu("midi-qol", "midi-qol", {
    name: "midi-qol.config",
    label: "midi-qol.WorkflowSettings",
    hint: "midi-qol.Hint",
    icon: "fas fa-dice-d20",
    type: ConfigPanel as any,
    restricted: true
  });
  // Each player's own midi settings and HUDs (a GM: any player's)
  game.settings.registerMenu("midi-qol", "playerSettings", {
    name: "midi-qol.PlayerSettings.Name",
    label: "midi-qol.PlayerSettings.Label",
    hint: "midi-qol.PlayerSettings.MenuHint",
    icon: "fas fa-users-gear",
    type: TurnHudConfig as never,
    // A player sees their own; a GM everyone's
    restricted: false
  });
  // Then the hidden ground window and the authoring settings. Target confirmation is each
  // player's own, edited from the Player settings window (its window: apps/TargetConfirmationConfig.ts)
  registerHiddenGroundCueMenu();
  game.settings.registerMenu("midi-qol", "authoringMenu", {
    name: "midi-qol.Authoring.Menu.Name",
    label: "midi-qol.HiddenGroundCue.Menu.Label",
    hint: "midi-qol.Authoring.Menu.Hint",
    icon: "fa-solid fa-pen-ruler",
    type: AuthoringConfig as never,
    restricted: true
  });



  // Register wizard launcher if the wizard module is installed and active
  if (game.modules.get("midi-qol-setup-wizard")?.active) {
    game.settings.registerMenu("midi-qol", "launchSetupWizard", {
      name: "midi-qol.LaunchSetupWizard.Name",
      label: "midi-qol.LaunchSetupWizard.Label",
      hint: "midi-qol.LaunchSetupWizard.Hint",
      icon: "fas fa-magic",
      type: LaunchWizardSubmenu,
      restricted: true
    });
  }


  game.settings.registerMenu("midi-qol", "midi-qol-sounds", {
    name: "midi-qol.SoundSettings.Name",
    label: "midi-qol.SoundSettings.Label",
    hint: "midi-qol.SoundSettings.Hint",
    icon: "fas fa-dice-d20",
    type: SoundConfigPanel,
    restricted: true
  });


  game.settings.register("midi-qol", "playerControlsInvisibleTokens", {
    name: "midi-qol.playerControlsInvisibleTokens.Name",
    hint: "midi-qol.playerControlsInvisibleTokens.Hint",
    scope: "world",
    default: false,
    config: true,
    type: Boolean,
    requiresReload: true
  });

  game.settings.register("midi-qol", "ChatCardUpdates", {
    name: "midi-qol.ChatCardUpdates.Name",
    hint: "midi-qol.ChatCardUpdates.Hint",
    scope: "world",
    default: "milestones",
    type: String,
    choices: { milestones: "midi-qol.ChatCardUpdates.milestones", everyStep: "midi-qol.ChatCardUpdates.everyStep" },
    onChange: fetchParams,
    config: true
  });


  game.settings.register("midi-qol", "Debug", {
    name: "midi-qol.Debug.Name",
    hint: "midi-qol.Debug.Hint",
    scope: "world",
    default: "None",
    type: String,
    config: true,
    choices: debugOptions,
    onChange: fetchParams
  });

  game.settings.register("midi-qol", "UseWeakReferences", {
    name: "midi-qol.UseWeakReferences.Name",
    hint: "midi-qol.UseWeakReferences.Hint",
    scope: "world",
    default: false,
    type: Boolean,
    config: true,
    onChange: fetchParams
  });

  game.settings.registerMenu("midi-qol", "dependentsExplorer", {
    name: "midi-qol.DependentsExplorer.Name",
    label: "midi-qol.DependentsExplorer.Label",
    icon: "fas fa-sitemap",
    hint: "midi-qol.DependentsExplorer.Hint",
    type: DependentsExplorer as any,
    restricted: true
  });

  // Hide the Dependents Explorer button for non-GM clients
  Hooks.on("renderSettingsConfig", (app, html) => {
    if (game.user?.isGM) return;
    const element = html instanceof HTMLElement ? html : html[0];
    if (!element) return;
    const menuButton = element.querySelector('[data-key="midi-qol.dependentsExplorer"]');
    if (menuButton) {
      const formGroup = menuButton.closest(".form-group");
      if (formGroup) {
        (formGroup as HTMLElement).style.display = "none";
      }
    }
  });

  game.settings.registerMenu("midi-qol", "resetSettings", {
    name: "midi-qol.ResetDefaults.Name",
    label: "midi-qol.ResetDefaults.Button",
    hint: "midi-qol.ResetDefaults.Hint",
    icon: "fas fa-triangle-exclamation",
    type: ResetSettingsSubmenu,
    restricted: true
  });

  game.settings.registerMenu("midi-qol", "troubleShooter", {
    name: "midi-qol.TroubleShooter.Name",
    label: "midi-qol.TroubleShooter.Label",
    icon: "fas fa-wrench",
    hint: "midi-qol.TroubleShooter.Hint",
    // icon: "fas fa-dice-d20",
    type: TroubleShooter,
    restricted: false
  });
}

/** Settings that were per device ("client") and are now the player's ("user") */
const MOVED_TO_USER = ["TargetConfirmation", "AutoRemoveTargets", "ForceHideRoll"];

/**
 * A player's value of a setting that moved from this device to the player: copied once, when the player has no value
 * of their own yet. The device's copy stays (other worlds on this server, on midi 14.x, read it).
 */
export async function migrateClientToUserSettings(): Promise<void> {
  const userStore = game.settings?.storage.get("user") as { getSetting?(key: string, user: string | null): unknown } | undefined;
  for (const key of MOVED_TO_USER) {
    const id = `midi-qol.${key}`;
    try {
      if (userStore?.getSetting?.(id, game.userId ?? null)) continue;
      const stored = window.localStorage.getItem(id);
      if (stored === null) continue;
      await game.settings.set("midi-qol", key as never, JSON.parse(stored) as never);
    } catch (err) {
      console.warn(`midi-qol | could not copy this device's ${key} to your settings`, err);
    }
  }
}

/** Show animations off and Reduced motion, mirrored on the user (the client running a use leaves them out of the
 * broadcast animations they shouldn't get) */
export function syncVisualsFlag(): void {
  const user = game.user;
  if (!user) return;
  const off = game.settings?.get("midi-qol", "PresentationVisuals") === false;
  const reduced = game.settings?.get("midi-qol", "PresentationReducedMotion") === true;
  if (!!user.getFlag("midi-qol", "visualsOff") !== off || !!user.getFlag("midi-qol", "reducedMotion") !== reduced)
    void user.update({ flags: { "midi-qol": { visualsOff: off, reducedMotion: reduced } } });
}

export function safeGetGameSetting(moduleName: string, settingName: string): any | undefined {
  // @ts-expect-error
  if (game.settings.settings.get(`${moduleName}.${settingName}`))
    //@ts-expect-error
    return game.settings.get(moduleName, settingName);
  else return undefined;
}

// Setter companion to safeGetGameSetting — sets only registered settings, and accepts loose key names
// (fvtt-types' KeyFor<"core"> lags v14, e.g. "messageMode"). Returns the set promise or undefined.
export function safeSetGameSetting(moduleName: string, settingName: string, value: unknown): Promise<unknown> | undefined {
  // @ts-expect-error
  if (game.settings.settings.get(`${moduleName}.${settingName}`))
    //@ts-expect-error
    return game.settings.set(moduleName, settingName, value);
  else return undefined;
}

/**
 * Helper to check if save DCs should be displayed, based on dnd5e's challengeVisibility setting.
 * Replaces the deprecated midi-qol displaySaveDC setting.
 * @param actor Optional actor to check ownership for "player" visibility setting.
 *              When visibility is "player", DC is only shown if the actor has player ownership.
 * @returns true if DCs should be shown, false if hidden
 */
export function shouldDisplaySaveDC(actor?: Actor): boolean {
  const visibility = safeGetGameSetting("dnd5e", "challengeVisibility");
  if (visibility === "none") return false;
  if (visibility === "all") return true;
  // "player" - only show DC if actor is player-owned (or no actor specified for backwards compat)
  return !actor || (actor as any).hasPlayerOwner;
}

/** Turn workflow token sets' document mode on or off (a world setting: every client, after a reload) */
export async function setTokenDocumentSets(enabled: boolean, { reload = true }: { reload?: boolean } = {}) {
  await game.settings.set("midi-qol", "tokenDocumentSets", !!enabled);
  if (reload) await foundry.applications.settings.SettingsConfig.reloadConfirm({ world: true });
}
