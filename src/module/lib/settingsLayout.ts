/*
 * The settings panel's layout: its tabs, each tab's sections (a box with a heading) and each section's rows, in order.
 * A row is a setting of lib/settingsTable.ts (how it is drawn is declared there), a template of its own (`part`), or
 * one of midi's game settings (`setting`: drawn from how it is registered).
 * `shownWhen`: first settings (comma separated) the row or section is shown with (any of them on: a ticked box, a
 * choice other than none / off, a number above 0, some text). `when` / `unless`: a flag of the panel's context, decided
 * when it is drawn. test/settingsLayout.test.ts: every setting with a row is in one section, and only one.
 */
export interface SettingRowLayout {
  key?: string;
  part?: string;
  /** One of midi's own game settings (not a key of the stored config): drawn from its registration, saved as that setting */
  setting?: string;
  shownWhen?: string;
  when?: string;
  unless?: string;
}
export interface SettingSectionLayout {
  tab: string;
  id: string;
  /** Its heading (a lang key) */
  label?: string;
  note?: string;
  rows: readonly (string | SettingRowLayout)[];
  /** A table of the same setting for the GM and for players: [GM's key, players' key] */
  pairs?: readonly (readonly [string, string])[];
  shownWhen?: string;
  when?: string;
  unless?: string;
}

/** Sections drawn in a window of their own (Configure Settings: midi-qol, Authoring), not a tab of the panel */
export const SETTINGS_WINDOWS = ["authoring"] as const;

/** The tabs, in order; overview (lib/settingsFeatures.ts) and modules have templates of their own */
export const SETTINGS_TABS = ["overview", "rolls", "workflow", "measurement", "rules", "concentration", "reactions", "combat", "interactions", "chat", "modules"] as const;

export const SETTINGS_SECTIONS: readonly SettingSectionLayout[] = [
  { tab: "rolls", id: "rolling", label: "midi-qol.Config.Section.rolling", rows: [{ setting: "ShowAllBonusOffers" }], pairs: [["gmAutoFastForward", "autoFastForward"], ["gmAutoAttack", "autoRollAttack"], ["gmAutoDamage", "autoRollDamage"], ["gmConsumeResource", "consumeResource"], ["gmConfirmAmmunition", "confirmAmmunition"], ["gmRequireAmmunition", "playerRequireAmmunition"], ["gmRemoveButtons", "removeButtons"]] },
  { tab: "rolls", id: "gmRolls", label: "midi-qol.GMRollHiding", rows: ["averageDamage", "gmAttackDisplay", "gmDamageDisplay", "chatCardSummaries", "gmAttackDamageCards", "addFakeDice"] },
  { tab: "rolls", id: "waits", label: "midi-qol.PlayerWaits.Heading", rows: ["playerWaitGM", "playerWaitShowPlayers", "playerWaitGambit", "preferredGM"] },
  { tab: "workflow", id: "targets", label: "midi-qol.Targeting", rows: ["autoTarget", "rangeTarget", "requiresTargets", "enforceSingleWeaponTarget", "defaultOtherActivity"] },
  { tab: "workflow", id: "special", label: "midi-qol.Special", rows: ["autoRemoveTemplate", "autoRemoveInstantaneousTemplate", "autoRemoveSummonedCreature", "autoItemEffects", "autoUndoTransformations", { key: "autoCEEffects", when: "hasConvenientEffects" }] },
  { tab: "workflow", id: "hits", label: "midi-qol.Hits", rows: [{ part: "dnd5eAttackRollVisibility" }, "highlightSuccess", "highLightCriticalAttackOnly", "showAttackRollDetails", "autoCheckHit", "attackPerTarget"] },
  { tab: "workflow", id: "saves", label: "midi-qol.Saves", rows: [{ part: "dnd5eChallengeVisibility" }, "autoCheckSaves", "saveSummaryStyle", "defaultSaveMult", "playerRollSaves", "rollNPCSaves", "rollNPCLinkedSaves", "playerSaveTimeout", "savesBeforeDamage"] },
  { tab: "workflow", id: "damage", label: "midi-qol.Damage", rows: ["criticalDamage", "criticalDamageGM", "autoApplyDamage", "playerDamageCard", "playerCardDamageDifferent", "damageImmunities", "damageImmunityMultiplier", "damageResistanceMultiplier", "damageVulnerabilityMultiplier", "singleDamageCalculation", "saveDROrder", "requireMagical", "waitForDamageApplication"] },
  { tab: "workflow", id: "completion", label: "midi-qol.Config.Section.completion", rows: ["confirmAttackDamage", "autoCompleteWorkflow", "optionalRules.actionSpecialDurationImmediate", "activationAutomation"] },
  { tab: "measurement", id: "distance", label: "midi-qol.Config.Section.distance", rows: ["optionalRules.distanceMeasurement", "griddedGridless", "gridlessFudge", "optionalRules.distanceIncludesHeight", "optionalRules.mountedUseMountSpace", "optionalRules.checkRange"] },
  { tab: "measurement", id: "cover", label: "midi-qol.Config.Section.cover", rows: ["optionalRules.wallsBlockRange", "optionalRules.coverCalculation"] },
  { tab: "measurement", id: "heights", label: "midi-qol.Config.Section.heights", rows: ["optionalRules.visionTestHeight", "optionalRules.templateOriginHeight", "optionalRules.templatePlacedOrigin"] },
  { tab: "measurement", id: "templates", label: "midi-qol.Config.Section.templates", rows: ["constrainTemplatePlacement", "templateSnapping"] },
  { tab: "rules", id: "wounded", label: "midi-qol.Config.Section.wounded", rows: ["addWounded", { part: "deadConditions" }] },
  { tab: "rules", id: "always", rows: ["optionalRules.incapacitated", "optionalRules.targetMustBeSeen", "optionalRules.invisVision", "checkTwoHanded", "enforceDeathSaves", { setting: "DispelEndsWholeSpell" }] },
  { tab: "rules", id: "conditions", label: "midi-qol.Config.Section.conditions", rows: ["optionalRules.conditionRules"] },
  { tab: "rules", id: "unseen", label: "midi-qol.Config.Section.unseen", rows: ["optionalRules.invisAdvantage", "optionalRules.hiddenAdvantage"] },
  { tab: "rules", id: "nearby", label: "midi-qol.Config.Section.nearby", rows: ["optionalRules.nearbyFoe", "optionalRules.nearbyAllyRanged"] },
  { tab: "rules", id: "flanking", label: "midi-qol.Flanking", rows: ["optionalRules.checkFlanking", { key: "optionalRules.flankingBonus", shownWhen: "optionalRules.checkFlanking" }, { key: "optionalRules.flankingRequiresVisibility", shownWhen: "optionalRules.checkFlanking" }, { key: "optionalRules.showFlankingHighlight", shownWhen: "optionalRules.checkFlanking" }] },
  { tab: "rules", id: "criticals", label: "midi-qol.Config.Section.criticals", rows: ["optionalRules.criticalSaves", "optionalRules.optionalCritRule", "optionalRules.criticalNat20", "optionalRules.maxDRValue"] },
  { tab: "rules", id: "activeDefence", label: "midi-qol.Config.Section.activeDefence", rows: ["optionalRules.activeDefence", { key: "optionalRules.activeDefenceModifier", shownWhen: "optionalRules.activeDefence" }, { key: "optionalRules.activeDefenceDC", shownWhen: "optionalRules.activeDefence" }, { key: "optionalRules.activeDefenceShow", shownWhen: "optionalRules.activeDefence" }] },
  { tab: "rules", id: "challengeMode", label: "midi-qol.Config.Section.challengeMode", rows: ["optionalRules.challengeModeArmor"] },
  { tab: "rules", id: "vitality", label: "midi-qol.Config.Section.vitality", rows: ["optionalRules.vitalityItem", { key: "optionalRules.vitalityDeadCondition", shownWhen: "optionalRules.vitalityItem" }, { key: "optionalRules.vitalityDeathRequires", shownWhen: "optionalRules.vitalityItem" }] },
  { tab: "concentration", id: "off", note: "midi-qol.dnd5eConcentrationTrackingDisabled", when: "concentrationDisabled", rows: [] },
  { tab: "concentration", id: "concentration", unless: "concentrationDisabled", rows: ["doConcentrationCheck", "removeConcentration", "concentrationIncapacitatedConditionCheck", "singleConcentrationRoll", "tempHPDamageConcentrationCheck", "removeConcentrationEffects"] },
  { tab: "reactions", id: "reactions", label: "midi-qol.Reactions", note: "midi-qol.DoReactions.Hint", rows: ["doReactions", "gmDoReactions", { key: "reactionTimeout", shownWhen: "doReactions,gmDoReactions" }, { key: "showReactionChatMessage", shownWhen: "doReactions,gmDoReactions" }, { key: "showReactionAttackRoll", shownWhen: "doReactions,gmDoReactions" }, { key: "ignoreSpellReactionRestriction", shownWhen: "doReactions,gmDoReactions" }] },
  { tab: "combat", id: "economy", label: "midi-qol.Config.Section.economy", rows: ["enforceActions", "enforceBonusActions", "enforceReactions"] },
  { tab: "combat", id: "multiattack", label: "midi-qol.Config.Box.multiattack", rows: ["multiattack", { key: "multiattackRunSheet", shownWhen: "multiattack" }] },
  { tab: "combat", id: "legendary", label: "midi-qol.Config.Box.legendary", rows: ["legendaryActions", "lairActions", "legendaryResistance"] },
  { tab: "combat", id: "turns", label: "midi-qol.Config.Section.turns", rows: ["optionalRules.autoRerollInitiative"] },
  { tab: "combat", id: "undo", label: "midi-qol.Config.Section.undo", rows: ["undoWorkflow", { key: "playerUndo", shownWhen: "undoWorkflow" }, { key: "undoChatColor", shownWhen: "undoWorkflow" }] },
  { tab: "combat", id: "hud", label: "midi-qol.Config.Box.hud", note: "midi-qol.Hud.TableHint", rows: [{ part: "hudRoles" }] },
  { tab: "interactions", id: "movement", label: "midi-qol.Config.Box.movement", rows: ["enforceMovement", "proneStanding", "forcedMovementProvider"] },
  { tab: "interactions", id: "opportunityAttacks", label: "midi-qol.Config.Box.opportunityAttacks", rows: ["opportunityAttacks", "recordAOO"] },
  { tab: "interactions", id: "interactions", label: "midi-qol.Config.Box.interactions", rows: ["interactions", { key: "grappleProvider", shownWhen: "interactions" }] },
  { tab: "interactions", id: "clickToAttack", label: "midi-qol.ClickToAttack.Name", rows: ["clickToAttack"] },
  { tab: "interactions", id: "objects", label: "midi-qol.Config.Box.objects", rows: ["objectInteractions"] },
  { tab: "interactions", id: "overlap", label: "midi-qol.Config.Section.overlap", rows: [{ setting: "stackPicker" }, { setting: "insideGhost" }] },
  { tab: "chat", id: "cards", label: "midi-qol.Config.Section.cards", rows: ["showItemDetails", "displayProperties", "mergeCardCondensed", "mergeCardMulti", "collapsibleTargets", "coloredBorders", "showFastForward", "rollAlternate", "optionalRules.displayBonusRolls", "addSheetButtons"] },
  { tab: "chat", id: "names", label: "midi-qol.Config.Section.names", rows: ["useTokenNames", "hideNPCNames", "usePlayerPortrait"] },
  { tab: "chat", id: "blind", label: "midi-qol.Config.Section.blind", rows: ["rollChecksBlind", "rollSavesBlind", "rollSkillsBlind", "blindRollDisplay", { setting: "ForceHideRoll" }] },
  { tab: "chat", id: "extras", label: "midi-qol.Config.Section.extras", rows: ["useCustomSounds", { setting: "TokenVisualsOff" }, { setting: "PresentationWait" }] },
  { tab: "authoring", id: "authoring", rows: [{ setting: "OverlayItems" }, { setting: "EntryEditorPlayers" }, "conditionEditorEnabled", "rulesTextFill", "rulesTextCompendium", "midiPropertiesTabRole", "allowActorUseMacro", "allowUseMacro"] },
];
