import { forgetOverlaysOn, overlaySettingChanged } from "./lib/entries/overlays.js";
import { MIDI_ROLL_ADAPTERS } from "./services/rollRequests/ids.js";
import { providers as serviceProviders } from "./api/services.js";
import { TurnHudConfig } from "./apps/TurnHudConfig.js";
import { registerHiddenGroundCueSetting } from "./lib/hiddenGroundCue.js";
import { registerInsideLookSetting } from "./lib/insideLook.js";
import { registerStackPicker } from "./lib/stackPicker.js";
import { applyChatCardSummaries, registerChatCardSummariesSetting } from "./lib/chatCardSummaries.js";
import { registerRulesTextSettings } from "./lib/rulesText.js";
import { debug, setDebugLevel, i18n, debugEnabled, updateFlankingStatusEffects } from "../midi-qol.js";
import { ConfigPanel } from "./apps/ConfigPanel.js"
import { ModuleReviewDialog } from "./apps/ModuleReviewDialog.js";
import { TroubleShooter } from "./apps/TroubleShooter.js";
import { Workflow } from "./Workflow.js";
import type { SelectOptions } from "../globals.js";
import { deprecation } from "./lib/compatLine.js";
import { migratePlayersSee, type PlayersSeeMigration } from "./lib/playersSeeMigration.js";

const { ApplicationV2 } = foundry.applications.api;

// A settings menu that acts instead of drawing a window: launch the setup wizard (a hook)
class LaunchWizardSubmenu extends ApplicationV2 {
  override async render(): Promise<this> {
    Hooks.call("midi-qol-setup-wizard.launch");
    return this;
  }
}

/** Every midi setting back to its default, once confirmed (the Table settings' Overview) */
export async function confirmResetSettings(): Promise<void> {
  const confirmed = await foundry.applications.api.DialogV2.confirm({
    window: { title: i18n("midi-qol.ResetDefaults.Title") },
    content: `<p>${i18n("midi-qol.ResetDefaults.Content")}</p>`,
    yes: { label: i18n("midi-qol.ResetDefaults.Confirm") },
    no: { label: i18n("Cancel") }
  });
  if (confirmed) await resetConfigSettingsToDefaults();
}

let fastForwardMigrationDone = false;
/** @deprecated Removed in favor of granular configSettings.autoFastForward[] and configSettings.gmAutoFastForward[] arrays */
export let autoRemoveTargets: string;
export let coloredBorders: string;
export let criticalDamage: string;
export let criticalDamageGM: string;
export let dragDropTargeting: boolean;
/** Retired: roll automation is always supported (how much is automated is the Table settings'). Kept, and true, for modules that still read it */
export const enableWorkflow = true;
export let forceHideRoll: boolean;
export let midiSoundSettings: any = {};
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
  addDead: string = "none";
  addFakeDice: boolean = false;
  addWounded: number = 0;
  addWoundedStyle: string = "none";
  conditionEditorEnabled: boolean = true;
  rulesTextFill: boolean = true;
  rulesTextCompendium: string = "";
  activationAutomation: string = "chat";
  midiWoundedCondition: string = "none";
  midiDeadCondition: string = "none";
  midiUnconsciousCondition: string = "none";
  /** Retired in 14.20.0: onUse macros and the points they run at are always on. Kept, true, for modules that read it */
  allowUseMacro: boolean = true;
  /** Retired: the actor on-use macro window is gone (on-use lines are rules) */
  allowActorUseMacro: boolean = true;
  attackPerTarget: boolean = false;
  autoApplyDamage: string = "none";
  playerDamageCard: string = "none";
  /** The player damage card has the apply buttons */
  playerDamageButtons: boolean = false;
  playerCardDamageDifferent: boolean = false;
  autoCEEffects: string = "none";
  autoCheckHit: string = "none";
  /** What players see of hit results (lib/playersSeeRules.ts: the stricter of this and dnd5e's attack roll visibility) */
  hitResults: string = "all";
  autoCheckSaves: string = "none";
  /** How much of a visible save players see (lib/playersSeeRules.ts) */
  saveResults: string = "total";
  /** A friendly NPC's results are shown to players as a player character's */
  friendlyAsPlayers: boolean = false;
  saveSummaryStyle: string = "midi";
  chatCardSummaries: string = "client";
  autoFastForward: string[] = [];
  autoItemEffects: string = "off";
  autoRemoveSummonedCreature: boolean = false;
  autoUndoTransformations: boolean = false;
  autoRemoveTemplate: boolean = true;
  autoRemoveInstantaneousTemplate: boolean = false;
  constrainTemplatePlacement: boolean = false;
  /**
   * By service (api/services.ts): the table's choice of provider for a single service with no setting of its own, and the
   * values of settings its providers or contributors declared without storage of their own (by provider id; "": the service's)
   */
  services: Record<string, { provider?: string, settings?: Record<string, Record<string, unknown>> }> = {};
  templateSnapping: string = "full";
  autoRollAttack: boolean = false;
  autoRollDamage: string = "none";
  autoCompleteWorkflow = true;
  saveDROrder = "DRSaveDr";
  autoTarget: string = "none";
  defaultOtherActivity: string = "none";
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
  /** The movement budget: not checked, shown, a warning past it, or a move past it refused (the GM's moves never) */
  enforceMovement = "displayOnly";
  /** A creature leaving a hostile's reach offers the hostile an opportunity attack (the move split there) */
  opportunityAttacks = "none";
  /** Which provider pushes and pulls: auto (CAT's when CAT is active, else midi's), midi-qol, cat */
  forcedMovementProvider = "auto";
  /** Standing up from prone costs half the creature's speed in combat (combat) or nothing (none) */
  proneStanding = "combat";
  /** Generic actions (Hide, Search, Stabilize, Help, Grapple / Shove) on the Token HUD and to macros */
  genericActions = true;
  /** Where a creature can hide (lib/hidingSpot.ts): enforce (refused in the open), tell (the GM is told), off */
  hideRequirement = "enforce";
  /** The skills a Search can be made with (the Search generic action offers them; a search rule with another finds nothing) */
  searchSkills: string[] = ["prc", "inv"];
  /** The GM confirms what a Search finds before it is revealed */
  searchConfirm = true;
  /** Doors and the free object interaction (a fourth economy kind) */
  objectInteractions = false;
  // Creatures' Multiattack run (midi's provider), and its run sheet
  multiattack = true;
  multiattackRunSheet = true;
  // Legendary and lair actions offered to the GM; Legendary Resistance as a roll bonus (ask, auto, off)
  legendaryActions = true;
  lairActions = true;
  legendaryResistance = "ask";
  /** Who makes grapples: auto (CAT's when CAT is active), midi-qol, cat */
  grappleProvider = "auto";
  /** Click to attack (a HUD's primed attack, Alt+click, the Attack generic action) */
  clickToAttack = false;
  /** The table's HUD per role (a player's "Table default"): a registered HUD's id, foundry (combat: the hotbar), none */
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
  /** How many of the latest chat messages each client reads once at load for midi's card indexes (lib/cardScan.ts) */
  chatScanLimit: number = 1000;
  rangeTarget: string = "none";
  reactionTimeout: number = 10;
  recordAOO = "none";
  removeButtons: string = "all";
  removeConcentration: boolean = true;
  /** Seconds a use waits for a target's client to run its target point handlers (no UI) */
  targetOwnerTimeout: number = 5;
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
    areaConeSpan: true,
    criticalNat20: false,
    criticalSaves: false,
    displayBonusRolls: true,
    distanceIncludesHeight: false,
    distanceMeasurement: "center", // "center" = grid square centers, "perimeter" = token perimeters
    mountedUseMountSpace: true,
    hiddenAdvantage: "invisible",
    incapacitated: "nothing",
    raging: "warn",
    invisAdvantage: "none",
    invisVision: false,
    maxDRValue: false,
    nearbyAllyRanged: 0,
    nearbyFoe: 0,
    optionalCritRuleOn: false,
    /** The margin while optionalCritRuleOn: an attack this much above the AC is a critical */
    optionalCritRule: 10,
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

/**
 * A rule's value (each rule is on by its own setting: there is no switch over them all)
 * @param rule the rule's key in `configSettings.optionalRules`
 */
export function checkRule(rule: keyof (typeof configSettings.optionalRules)) {
  return configSettings.optionalRules[rule];
}

/**
 * The value that means "off" for each rule the retired Optional rules switch gated: what a world that had the switch off
 * is given once, and what a new world starts with (as when the switch defaulted to off).
 */
export const GATED_RULES_OFF = {
  activeDefence: false, challengeModeArmor: "none", checkFlanking: "off", conditionRules: false, criticalNat20: false, criticalSaves: false,
  hiddenAdvantage: "none", invisAdvantage: "none", maxDRValue: false, nearbyAllyRanged: 0, nearbyFoe: 0, optionalCritRuleOn: false, vitalityItem: ""
} as const;

/** Resets ConfigSettings and midi's world settings to their defaults (not PreferredGM, tracking data or sounds). */
export async function resetConfigSettingsToDefaults(): Promise<void> {
  const defaultSettings = new ConfigSettings();
  await game.settings.set("midi-qol", "ConfigSettings", defaultSettings);
  configSettings = defaultSettings;

  await game.settings.set("midi-qol", "showGM", false);
  await game.settings.set("midi-qol", "ForceHideRoll", true);
  await game.settings.set("midi-qol", "DragDropTarget", false);
  await game.settings.set("midi-qol", "AutoRemoveTargets", "dead");
  await game.settings.set("midi-qol", "TargetConfirmation", defaultTargetConfirmationSettings);
  await game.settings.set("midi-qol", "playerControlsInvisibleTokens", false);
  await game.settings.set("midi-qol", "Debug", "None");
  await game.settings.set("midi-qol", "UseWeakReferences", false);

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

/**
 * midi's current settings as one object, as the settings export writes them: `configSettings`, the sound settings,
 * the other world settings, and `flags.exportSource` (system, Foundry, dnd5e and midi versions).
 */
export function collectSettingData() {
  const cleanConfigSettings = { ...configSettings };
  //@ts-expect-error deprecated property
  delete cleanConfigSettings.displaySaveDC;

  let data = {
    configSettings: cleanConfigSettings,
    midiSoundSettings,
    autoRemoveTargets,
    coloredBorders,
    criticalDamage,
    criticalDamageGM,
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

/** Save midi's settings (`collectSettingData`) and the modules' versions to `fvtt-midi-qol-settings.json`. */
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

/** What players see split from what midi does (lib/playersSeeMigration.ts): `values` migrated in place */
function migratePlayersSeeSettings(values: Record<string, unknown>): PlayersSeeMigration {
  const migration = migratePlayersSee(values);
  Object.assign(values, migration.values);
  return migration;
}

/** The GM's notice of a What players see migration: each setting changed */
function postPlayersSeeNotice(migrations: { label: string, migration: PlayersSeeMigration }[]) {
  const rows = migrations.flatMap(({ label, migration }) => migration.changes.map(([key, from, to]) =>
    `<li>${label ? `${foundry.utils.escapeHTML(label)}: ` : ""}<code>${foundry.utils.escapeHTML(key)}</code> ${foundry.utils.escapeHTML(from || "—")} → <strong>${foundry.utils.escapeHTML(to)}</strong></li>`));
  if (!rows.length) return;
  void ChatMessage.create({
    content: `<h3>${i18n("midi-qol.PlayersSee.Migration.Title")}</h3><p>${i18n("midi-qol.PlayersSee.Migration.Done")}</p><ul>${rows.join("")}</ul><p><em>${i18n("midi-qol.PlayersSee.Migration.Where")}</em></p>`,
    whisper: ChatMessage.getWhisperRecipients("GM"),
    speaker: { alias: "Midi-QOL" }
  });
}

/** Saved Overview profiles: their values migrated, and their hit and save levels */
async function migrateSavedProfiles(): Promise<{ label: string, migration: PlayersSeeMigration }[]> {
  const saved = foundry.utils.deepClone((game.settings.get("midi-qol", "SettingsProfiles" as never) ?? {}) as Record<string, { label?: string, levels?: Record<string, string>, values?: Record<string, unknown> }>);
  const done: { label: string, migration: PlayersSeeMigration }[] = [];
  let changed = false;
  for (const [id, profile] of Object.entries(saved)) {
    for (const row of ["hits", "saves"]) if (profile.levels && ["gm", "all"].includes(profile.levels[row])) { profile.levels[row] = "on"; changed = true; }
    if (!profile.values) continue;
    // Move roll formula to tooltip's retired Advantage Attribution options
    const rollAlternate = ({ adv: "off", formulaadv: "formula" } as Record<string, string>)[String(profile.values.rollAlternate)];
    if (rollAlternate) { profile.values.rollAlternate = rollAlternate; changed = true; }
    const migration = migratePlayersSeeSettings(profile.values);
    if (migration.changes.length) { done.push({ label: profile.label ?? id, migration }); changed = true; }
  }
  if (changed) await game.settings.set("midi-qol", "SettingsProfiles" as never, saved as never);
  return done;
}

let playersSeeWrite: PlayersSeeMigration | undefined;
let profilesQueued = false;
/**
 * Startup (every client, in memory), and again whenever the settings change (another module writing an old value): the
 * settings migrated. The active GM writes them once the world is ready (while the settings are first read the GM is not
 * yet active) and is told what changed. Saved profiles are migrated once a load, at ready: they don't change with the
 * settings, and a second read-and-write could overwrite a profile saved meanwhile.
 */
function migratePlayersSeeAtStartup() {
  if (!profilesQueued) {
    profilesQueued = true;
    const profiles = async () => {
      if (game.user !== game.users?.activeGM) return;
      postPlayersSeeNotice(await migrateSavedProfiles());
    };
    if (game.ready) void profiles(); else Hooks.once("ready", () => void profiles());
  }
  const migration = migratePlayersSeeSettings(configSettings as unknown as Record<string, unknown>);
  if (!migration.changes.length) return;
  const queued = !!playersSeeWrite;
  playersSeeWrite = migration;
  if (queued) return;
  const write = async () => {
    const pending = playersSeeWrite!;
    playersSeeWrite = undefined;
    if (game.user !== game.users?.activeGM) return;
    await game.settings.set("midi-qol", "ConfigSettings", configSettings);
    postPlayersSeeNotice([{ label: "", migration: pending }]);
  };
  if (game.ready) void write(); else Hooks.once("ready", () => void write());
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

/** Moves the stored displaySaveDC to dnd5e's challengeVisibility (the more restrictive of the two), in place. */
async function migrateDisplaySaveDC(configSettingsToMigrate: any, source: "startup" | "import" = "startup") {
  const oldMidiDisplaySaveDC = configSettingsToMigrate.displaySaveDC;
  const currentDnd5eVisibility = safeGetGameSetting("dnd5e", "challengeVisibility") as string;

  let newVisibility = currentDnd5eVisibility;
  if (oldMidiDisplaySaveDC === false || currentDnd5eVisibility === "none") {
    newVisibility = "none";
  }

  const needsChange = newVisibility !== currentDnd5eVisibility;

  if (needsChange) {
    await game.settings.set("dnd5e", "challengeVisibility", newVisibility);
  }

  delete configSettingsToMigrate.displaySaveDC;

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

/**
 * Set midi's world settings from a settings export (or a TroubleShooter export), migrating older formats. Lists saved
 * modules that are inactive or older here, and asks for a reload when a setting needs one.
 * @param json the export, as an object or its JSON text
 */
export async function importSettingsFromJSON(json) {
  let requiresReload = false;
  if (typeof json === "string")
    json = JSON.parse(json);

  let savedModules = json.modules;
  if (json.midiSettings) {
    // A TroubleShooter export: its top-level modules carry settings and incompatibilities
    savedModules = savedModules ?? json.midiSettings.modules;
    json = json.midiSettings;
  }
  savedModules = savedModules ?? json.modules;

  const importedConfigSettings = removeOldValues(json.configSettings);
  if (importedConfigSettings.displaySaveDC !== undefined) {
    await migrateDisplaySaveDC(importedConfigSettings, "import");
  }
  // Migrate old hideRollDetails → granular GM display settings on import
  migrateGmRollHiding(importedConfigSettings);
  const playersSeeMigration = migratePlayersSeeSettings(importedConfigSettings);
  postPlayersSeeNotice([{ label: "", migration: playersSeeMigration }]);

  await game.settings.set("midi-qol", "ConfigSettings", importedConfigSettings);
  await game.settings.set("midi-qol", "MidiSoundSettings", removeOldValues(json.midiSoundSettings) ?? {});
  await game.settings.set("midi-qol", "TargetConfirmation", removeOldValues(json.targetConfirmation));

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
    midiSoundSettings = { "any": midiSoundSettings };
    midiSoundSettings.version = "0.9.48";
  }
}

// Settings load from several places; the deprecation is reported once per session
/** Re-read midi's settings from the game settings into `configSettings` and the other setting values, filling defaults and migrating old values. */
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
  if (typeof configSettings.targetOwnerTimeout !== "number") configSettings.targetOwnerTimeout = 5;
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
  migratePlayersSeeAtStartup();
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
  if (configSettings.genericActions === undefined) configSettings.genericActions = true;
  if (configSettings.hideRequirement === undefined) configSettings.hideRequirement = "enforce";
  if (configSettings.searchConfirm === undefined) configSettings.searchConfirm = true;
  if (!Array.isArray(configSettings.searchSkills)) configSettings.searchSkills = ["prc", "inv"];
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
  // Roll statistics are the Midi Roll Statistics module's, which takes its mode from what is stored here: an
  // older world's two switches become that mode, left on the stored settings for it to read
  const legacyStats = configSettings as unknown as { rollStatistics?: string, keepRollStats?: boolean, playerStatsOnly?: boolean };
  if (!legacyStats.rollStatistics && legacyStats.keepRollStats !== undefined) legacyStats.rollStatistics = !legacyStats.keepRollStats ? "off" : legacyStats.playerStatsOnly ? "players" : "all";
  if (configSettings.playerCardDamageDifferent === undefined) configSettings.playerCardDamageDifferent = true;
  if (configSettings.rollAlternate === undefined) configSettings.rollAlternate = "off";
  //@ts-expect-error legacy boolean value
  if (configSettings.rollAlternate === false) configSettings.rollAlternate = "off";
  //@ts-expect-error legacy boolean value
  if (configSettings.rollAlternate === true) configSettings.rollAlternate = "formula";
  // The Advantage Attribution options (retired: the label's info icon shows the sources of advantage)
  if (configSettings.rollAlternate === "adv") configSettings.rollAlternate = "off";
  if (configSettings.rollAlternate === "formulaadv") configSettings.rollAlternate = "formula";
  configSettings.allowUseMacro = true;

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
  // The critical margin had no switch of its own: a margin of -1 was off. Its switch is now a setting; a stored -1 is
  // off with the default margin
  const storedRules = configSettings.optionalRules as Record<string, unknown> | undefined;
  if (storedRules && typeof storedRules.optionalCritRule === "number") {
    if (storedRules.optionalCritRuleOn === undefined) storedRules.optionalCritRuleOn = storedRules.optionalCritRule > -1;
    if (storedRules.optionalCritRule < 0) delete storedRules.optionalCritRule;
  }
  configSettings.optionalRules = foundry.utils.mergeObject(new ConfigSettings().optionalRules, configSettings.optionalRules ?? {}, { overwrite: true, insertKeys: true, insertValues: true });
  // Stored under a capitalised key by older versions; carried over once.
  if ("ActiveDefenceDC" in configSettings.optionalRules) {
    configSettings.optionalRules.activeDefenceDC = !!Reflect.get(configSettings.optionalRules, "ActiveDefenceDC");
    Reflect.deleteProperty(configSettings.optionalRules, "ActiveDefenceDC");
  }
  // Legacy boolean: true checked actions without stopping them
  if (String(configSettings.optionalRules.incapacitated) === "true") configSettings.optionalRules.incapacitated = "warn";
  if (!configSettings.optionalRules.incapacitated) configSettings.optionalRules.incapacitated = "nothing";
  if (!configSettings.optionalRules.raging) configSettings.optionalRules.raging = "warn";
  if (!configSettings.optionalRules.wallsBlockRange) configSettings.optionalRules.wallsBlockRange = "center";
  // A stored choice from before Foundry 14: now the centre check
  if (configSettings.optionalRules.wallsBlockRange === "centerLevels") configSettings.optionalRules.wallsBlockRange = "center";
  // Simbul's Cover Calculator has no Foundry 14 release
  if (String(configSettings.optionalRules.wallsBlockRange) === "simbuls-cover-calculator") configSettings.optionalRules.wallsBlockRange = "center";
  if (String(configSettings.optionalRules.coverCalculation) === "simbuls-cover-calculator") configSettings.optionalRules.coverCalculation = "none";
  // Alternative Token Visibility has no cover (Alternative Token Cover has)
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
  if (configSettings.optionalRules.invisAdvantage === "RAW") configSettings.optionalRules.invisAdvantage = "RAW2014";
  // "effect" (Check 'Hidden' Status: hidden from everyone) became the per observer choice (lib/hiding.ts)
  if (!configSettings.optionalRules.hiddenAdvantage || configSettings.optionalRules.hiddenAdvantage === "effect") configSettings.optionalRules.hiddenAdvantage = "perObserver";
  //@ts-expect-error legacy nonexistent value
  if (configSettings.optionalRules.activeDefenceShowGM === true) {
    configSettings.optionalRules.activeDefenceShow = "gm";
    //@ts-expect-error legacy nonexistent value
    delete configSettings.optionalRules.activeDefenceShowGM;
  }
  // A stored roll mode becomes its Foundry 14 message mode.
  const legacyMode = { publicroll: "public", gmroll: "gm", blindroll: "blind", selfroll: "self" }[configSettings.optionalRules.activeDefenceShow];
  if (legacyMode) configSettings.optionalRules.activeDefenceShow = legacyMode;
  if (typeof configSettings.confirmAttackDamage !== "string") configSettings.confirmAttackDamage = "none";
  if (typeof configSettings.requireMagical !== "string" && configSettings.requireMagical !== true) configSettings.requireMagical = "off";
  if (typeof configSettings.requireMagical !== "string" && configSettings.requireMagical === true) configSettings.requireMagical = "nonspell";

  // A world stored with the retired Optional rules switch off has each rule it gated off
  const stored = configSettings as unknown as { optionalRulesEnabled?: boolean };
  if (typeof configSettings.optionalRules.nearbyFoe !== "number") configSettings.optionalRules.nearbyFoe = stored.optionalRulesEnabled ? 5 : 0;
  if (stored.optionalRulesEnabled === false) Object.assign(configSettings.optionalRules, GATED_RULES_OFF);
  // Kept, always on, for modules that still check the retired switch (CAT's troubleshooter requires it with conditionRules)
  stored.optionalRulesEnabled = true;
  // Retired in 14.6.5: midi adds no damage buttons of its own (a card's damage tray is dnd5e's, by allowPlayerDamageTray).
  // Kept as "none", which is what midi does, for CAT's troubleshooter that requires it.
  (configSettings as unknown as { addChatDamageButtons?: string }).addChatDamageButtons = "none";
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
  // The roll modules are rollRequests adapters, chosen by id
  for (const key of ["playerRollSaves", "rollNPCSaves", "rollNPCLinkedSaves"] as const)
    configSettings[key] = LEGACY_ROLL_ADAPTERS[configSettings[key]] ?? configSettings[key];
  // Retired: one damage card serves the GM and the players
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
  if (configSettings.optionalRules.challengeModeArmor === true) {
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
  // Stored values with a misspelling
  if (configSettings.autoTarget === "wallsBlockIgnoreIncapcitated") configSettings.autoTarget = "wallsBlockIgnoreIncapacitated";
  if (configSettings.autoTarget === "wallsBlockIgnoreIncapacitated") configSettings.autoTarget = "wallsBlockIgnoreIncapacitated";
  if (configSettings.autoTarget === "alwaysIgnoreIncapcitated") configSettings.autoTarget = "alwaysIgnoreIncapacitated";
  // Retired (midi always applies the damage detail); readable for macros, never saved.
  Object.defineProperty(configSettings, "useDamageDetail", {
    configurable: true, enumerable: false,
    get() {
      deprecation("midi-qol | MidiQOL.configSettings().useDamageDetail is deprecated: midi always applies the damage detail.", { since: "14.6.5", until: "14.8.0" });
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

  // Migrate old fast-forward settings to new granular arrays
  if (!fastForwardMigrationDone) {
    let needsFastForwardMigration = false;
    const oldFastForwardPlayer = typeof configSettings.autoFastForward === "string" ? configSettings.autoFastForward : undefined;
    //@ts-expect-error checking for old boolean format
    const oldGmFfAttack: boolean | undefined = typeof configSettings.gmAutoFastForwardAttack === "boolean" ? configSettings.gmAutoFastForwardAttack : undefined;
    //@ts-expect-error checking for old boolean format
    const oldGmFfDamage: boolean | undefined = typeof configSettings.gmAutoFastForwardDamage === "boolean" ? configSettings.gmAutoFastForwardDamage : undefined;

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
    if (needsFastForwardMigration) {
      console.warn("midi-qol | Migrated fast-forward settings to granular arrays:",
        `\n  Player autoFastForward: "${oldFastForwardPlayer ?? "(already migrated)"}" → [${configSettings.autoFastForward.join(", ")}]`,
        `\n  GM gmAutoFastForwardAttack: ${oldGmFfAttack ?? "(already migrated)"}, gmAutoFastForwardDamage: ${oldGmFfDamage ?? "(already migrated)"} → gmAutoFastForward: [${configSettings.gmAutoFastForward.join(", ")}]`
      );
      // Defer settings writes until game is ready (fetchParams may be called from init/setup hooks)
      const persistMigration = () => {
        game.settings.set("midi-qol", "ConfigSettings", configSettings);
      };
      if (game.ready) persistMigration();
      else Hooks.once("ready", persistMigration);
    }
    fastForwardMigrationDone = true;
  }
  if (!Array.isArray(configSettings.autoFastForward)) configSettings.autoFastForward = [];
  if (!Array.isArray(configSettings.gmAutoFastForward)) configSettings.gmAutoFastForward = [];
  if (configSettings.preferredGM === undefined) configSettings.preferredGM = "";


  autoRemoveTargets = game.settings.get("midi-qol", "AutoRemoveTargets");
  if (autoRemoveTargets === "allGM") {
    autoRemoveTargets = game.user?.isGM ? "all" : "dead";
  }
  let debugText: string = game.settings.get("midi-qol", "Debug");
  forceHideRoll = game.settings.get("midi-qol", "ForceHideRoll");
  dragDropTargeting = game.settings.get("midi-qol", "DragDropTarget");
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

export const autoCheckHitOptions = keysToExtendedOptionsObj("autoCheckHitOptions", ["none", "all"]);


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

export const autoCheckSavesOptions = keysToExtendedOptionsObj("autoCheckSavesOptions", ["none", "all"]);
export const saveResultsOptions = keysToExtendedOptionsObj("saveResultsOptions", ["dice", "total", "outcome", "gm"]);
/** dnd5e's attack roll visibility labels, and midi's level beyond them */
export const hitResultsOptions: SelectOptions = {
  all: "SETTINGS.DND5E.VISIBILITY.Attack.All", hideAC: "SETTINGS.DND5E.VISIBILITY.Attack.HideAC",
  none: "SETTINGS.DND5E.VISIBILITY.Attack.None", hideTargets: "midi-qol.hitResultsOptions.hideTargets"
};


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
  "npcplayerresults"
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

/** The save settings' values for the roll modules before they were rollRequests adapters */
const LEGACY_ROLL_ADAPTERS: Record<string, string> = { mtb: MIDI_ROLL_ADAPTERS.monks, ftb: MIDI_ROLL_ADAPTERS.flash, rer: MIDI_ROLL_ADAPTERS.epic };

export const rollNPCSavesOptions = keysToExtendedOptionsObj("rollNPCSavesOptions", [
  "none",
  "auto",
  "autoDialog"
]);

export const playerRollSavesOptions = keysToExtendedOptionsObj("playerRollSavesOptions", [
  "none",
  "nonePublic",
  "noneDialogPublic",
  "noneDialogPrivate",
  "noneDialogSelf",
  "noneDialogBlind",
  "chat"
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
  "preAttack",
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

export const ignoreTraitsOptions = ignoreTraitsOptionsBase;

export const ignoreTraitsCategoryLabels = {
  idi: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idi.short",
  idr: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idr.short",
  idv: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idv.short",
  ida: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.ida.short",
  idm: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.idm.short",
  ddi: "midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.ddi.short"
};

/** Ignore traits options: a category for all damage ("idi") and one per damage type ("idi.fire"). */
export function getIgnoreTraitsOptions(): { value: string, label: string, group?: string }[] {
  const options: { value: string, label: string, group?: string }[] = [];
  const damageTypes = CONFIG.DND5E?.damageTypes ?? {};

  for (const [key, entry] of Object.entries(ignoreTraitsOptionsBase)) {
    options.push({
      value: key,
      label: i18n(entry.label),
      group: i18n("midi-qol.SHARED.FIELDS.midiProperties.ignoreTraits.allTypes")
    });
  }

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
  "Friendly",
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
  "invisible",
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
export const HideRequirementOptions = keysToExtendedOptionsObj("HideRequirementOptions", ["enforce", "tell", "off"]);

export const EnforceReactionsOptions = keysToExtendedOptionsObj("EnforceReactionsOptions", [
  "none",
  "displayOnly",
  "character",
  "all",
  "refuseCharacter",
  "refuseAll"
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

export const rollAlternateOptions = keysToExtendedOptionsObj("RollAlternateOptions", ["off", "formula"]);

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

export const challengeModeArmorOptions = keysToOptionsObj("ChallengeModeArmorOptions", [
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

  // Workflow token sets read as canvas tokens unless on (MidiQOL.setTokenDocumentSets); read once at init
  game.settings.register("midi-qol", "tokenDocumentSets", {
    scope: "world",
    type: Boolean,
    config: false,
    default: false,
    requiresReload: true
  });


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
    onChange: () => { forgetOverlaysOn(); void overlaySettingChanged(); }
  });
  // CAT's Mass Apply leaves overlaid items alone (CAT's Ignore item, ticked by midi)
  game.settings.register("midi-qol", "OverlayCatGuard", {
    name: "midi-qol.OverlayCatGuard.Name",
    hint: "midi-qol.OverlayCatGuard.Hint",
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


  // Player preferences are "user" settings: they follow the player to any device. Former "client" ones are copied from
  // this device once (migrateClientToUserSettings)
  // Bonus offers are shown even when they can't change the result
  // The Table settings window: every description open, or one line each until clicked (each user's own)
  game.settings.register("midi-qol", "SettingsHintsOpen", { scope: "user", config: false, type: Boolean, default: false });
  game.settings.register("midi-qol", "ShowAllBonusOffers", {
    name: "midi-qol.ShowAllBonusOffers.Name",
    hint: "midi-qol.ShowAllBonusOffers.Hint",
    // The table's, in midi's settings panel (Rolls)
    scope: "world",
    default: false,
    config: false,
    type: Boolean
  });

  // Per player (lib/cues.ts): each channel's presenters in the order to try them (unlisted ones after, by priority)
  game.settings.register("midi-qol", "PresenterOrder", {
    name: "midi-qol.PresenterOrder.Name",
    hint: "midi-qol.PresenterOrder.Hint",
    scope: "user",
    default: {},
    config: false,
    type: Object
  });

  // A use waits (at most this many seconds) for its animations before damage and effects; 0: never
  game.settings.register("midi-qol", "PresentationWait", {
    name: "midi-qol.PresentationWait.Name",
    hint: "midi-qol.PresentationWait.Hint",
    scope: "world",
    default: 0,
    config: false,
    type: Number,
    range: { min: 0, max: 10, step: 0.5 }
  });

  // Each player's presentation preferences (presenters read them as cue.viewer)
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

  // Retired: registered, hidden and always true, because CAT's troubleshooter reads it. Delete once CAT stops asking.
  game.settings.register("midi-qol", "EnableWorkflow", {
    name: "midi-qol.EnableWorkflow.Name",
    scope: "client",
    default: true,
    config: false,
    type: Boolean,
    onChange: value => { if (value !== true) void game.settings.set("midi-qol", "EnableWorkflow", true); }
  });

  // Unused; still registered because CAT's troubleshooter requires it to be true
  game.settings.register("midi-qol", "ReplaceDefaultActivities", {
    name: "midi-qol.ReplaceDefaultActivities.Name",
    scope: "world",
    default: true,
    config: false,
    type: Boolean
  });


  game.settings.register("midi-qol", "showGM", {
    name: "midi-qol.showGM.Name",
    hint: "midi-qol.showGM.Hint",
    scope: "world",
    default: false,
    type: Boolean,
    config: false,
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

  // Asked before an attack whose only target is the attacker's own token (a player's own token targeted by mistake)
  game.settings.register("midi-qol", "ConfirmSelfAttack", {
    name: "midi-qol.ConfirmSelfAttack.Name",
    hint: "midi-qol.ConfirmSelfAttack.Hint",
    scope: "user",
    default: true,
    type: Boolean,
    config: false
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
  // Target confirmation and the hidden-ground cue are per player, edited from the Player settings window; sounds,
  // authoring and the reset are reached from the Table settings, the diagnostics from the TroubleShooter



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




  game.settings.register("midi-qol", "playerControlsInvisibleTokens", {
    name: "midi-qol.playerControlsInvisibleTokens.Name",
    hint: "midi-qol.playerControlsInvisibleTokens.Hint",
    scope: "world",
    default: false,
    config: false,
    type: Boolean,
    requiresReload: true
  });



  game.settings.register("midi-qol", "Debug", {
    name: "midi-qol.Debug.Name",
    hint: "midi-qol.Debug.Hint",
    scope: "world",
    default: "None",
    type: String,
    config: false,
    choices: debugOptions,
    onChange: fetchParams
  });

  game.settings.register("midi-qol", "UseWeakReferences", {
    name: "midi-qol.UseWeakReferences.Name",
    hint: "midi-qol.UseWeakReferences.Hint",
    scope: "world",
    default: false,
    type: Boolean,
    config: false,
    onChange: fetchParams
  });

  game.settings.registerMenu("midi-qol", "troubleShooter", {
    name: "midi-qol.TroubleShooter.Name",
    label: "midi-qol.TroubleShooter.Label",
    icon: "fas fa-wrench",
    hint: "midi-qol.TroubleShooter.Hint",
    type: TroubleShooter,
    restricted: false
  });
}

/** Settings that were per device ("client") and are now the player's ("user") */
const MOVED_TO_USER = ["TargetConfirmation", "AutoRemoveTargets"];

/**
 * A player's value of a setting that moved from this device to the player: copied once, when the player has no value
 * of their own yet. The device's copy stays (other worlds on older midi read it).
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

/**
 * A setting's value, or undefined when it isn't registered (a module that isn't active) instead of core's error.
 * @param moduleName the setting's namespace
 * @param settingName the setting's key
 */
export function safeGetGameSetting(moduleName: string, settingName: string): any | undefined {
  // @ts-expect-error
  if (game.settings.settings.get(`${moduleName}.${settingName}`))
    //@ts-expect-error
    return game.settings.get(moduleName, settingName);
  else return undefined;
}

/** Sets a setting only if registered; loose key names, as fvtt-types lags v14 ("messageMode"). */
export function safeSetGameSetting(moduleName: string, settingName: string, value: unknown): Promise<unknown> | undefined {
  // @ts-expect-error
  if (game.settings.settings.get(`${moduleName}.${settingName}`))
    //@ts-expect-error
    return game.settings.set(moduleName, settingName, value);
  else return undefined;
}

/**
 * Whether save DCs are shown, by dnd5e's challengeVisibility ("player": only for a player-owned actor, or none given).
 * @param actor the actor whose DC it is
 */
export function shouldDisplaySaveDC(actor?: Actor): boolean {
  const visibility = safeGetGameSetting("dnd5e", "challengeVisibility");
  if (visibility === "none") return false;
  if (visibility === "all") return true;
  return !actor || (actor as any).hasPlayerOwner;
}

/**
 * Turn workflow token sets' document mode on or off (a world setting: every client, after a reload)
 * @param enabled the mode wanted
 * @param options `reload`: ask to reload the world afterwards (default true)
 */
export async function setTokenDocumentSets(enabled: boolean, { reload = true }: { reload?: boolean } = {}) {
  await game.settings.set("midi-qol", "tokenDocumentSets", !!enabled);
  if (reload) await foundry.applications.settings.SettingsConfig.reloadConfirm({ world: true });
}
