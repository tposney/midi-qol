import { usesOf } from "./lib/usableNow.js";
import { askOwner, DOCUMENT_BUTTONS_FORM } from "./lib/askOwner.js";
import { deprecation, RELEASES } from "./lib/compatLine.js";
import { currentReactionCondition, DEPRECATED_REACTION_LABELS, reactionLabelOf, reactionTrigger, reactionTypeTable } from "./steps/reactionTriggers.js";
import { tokenFor } from "./lib/tokenResolver.js";
import { trace } from "./api/trace.js";
import { sharesInside } from "./services/genericActions/carried.js";
import { useTargetsObjects } from "./services/genericActions/objectSurface.js";
import { useBarrierBetween } from "./lib/barrierUses.js";
import { defenceMessageMode } from "../rules/activeDefence/display.js";
import { carriedNotMade, takeCarried } from "./lib/carried.js";
import { vitalityItemName } from "../rules/vitalityItem.js";
import { challengeArmorDamage } from "../rules/challengeModeArmor.js";
import { saveSucceeded } from "./services/outcomeRules/service.js";
import { targetACContributions, type TargetACContribution } from "./services/targetAC/service.js";
import { lifeIsDown } from "./services/lifeState/service.js";
import { isProvider } from "./api/services.js";
import { MIDI_ROLL_ADAPTERS, requestConcentrationCheck, rollTargetFor, type PlayerAsk } from "./services/rollRequests/adapters.js";
import { rollRequest } from "./services/rollRequests/service.js";
import type { RollRequest } from "./services/rollRequests/types.js";
import { reveals } from "./services/revealPolicy/service.js";
import type { ReactionTicket } from "./lib/reactionBatch.js";
import { actionPool, activityCostBadges, offerCostBadges, poolsAttr, wirePools, type PromptPools } from "./lib/promptCosts.js";
import { budget, reset as resetBudget, spend as spendBudget } from "./services/economy/ledger.js";
import { enforceLevel } from "./services/economy/enforce.js";
import { onTurnEvent } from "./lib/turnEvents.js";
import { shownTokenName } from "./services/tokenNames/service.js";
import { dataTagsView, tagsView, useStatuses, useView } from "./lib/tags.js";
import { checkRange, type RangeCheckResult } from "./services/range/service.js";
import { queryUser } from "./lib/midiQueries.js";
import { computeDistance } from "./services/distance/provider.js";
import { getDistance } from "./services/distance/service.js";
import { collectBonusCandidates, type BonusPhase, type OfferedBonus, type RollBonusQuery } from "./services/rollBonuses/service.js";
import { offerRollBonuses } from "./services/rollBonuses/offer.js";
import { DialogCountdown } from "./lib/dialogCountdown.js";
import { coverAnswer, coverBetween, coverFor, coverLevelFor } from "./services/cover/service.js";
import type { EntryCover } from "./lib/entries/serviceEvents.js";
import type { Entry, EntryAction } from "./lib/entries/types.js";
import { targetShare } from "./lib/choices.js";
import { heldIn } from "./services/hands.js";
import { sensesModes } from "./services/perception/service.js";
import { type DamageRules, applyDamageRules, collectDamageRules, copyDamageOptions } from "./lib/damageRules.js";
import type { AttackModifier } from "./Workflow.js";
import { jsonSafe } from "./lib/cardStateStore.js";
import { TokenDocumentSet, hookTarget, memberCount, tokenOf } from "./lib/tokenDocumentSet.js";
import { rollBonusLabel } from "./lib/rollParts.js";
import { debug, i18n, error, warn, busyWait, allAttackTypes, debugEnabled, getStaticID, GameSystemConfig, systemConcentrationId, MQItemMacroLabel, MODULE_ID, midiReactionEffect, midiBonusActionEffect, MQActivityMacroLabel, ceInterface, i18nFormat } from "../midi-qol.js";
import { saveDisplayLevel } from "./lib/saveVisibility.js";
import { configSettings, autoRemoveTargets, criticalDamage, criticalDamageGM, checkMechanic, safeGetGameSetting, autoRollDamageOptions, showReactionAttackRollOptions, shouldDisplaySaveDC, DOWNGRADE_IMMUNITY_KEY, ALL_DAMAGE_KEY } from "./settings.js";
import { log } from "../midi-qol.js";
import { AttributionEntry, AttributionMap, AttributionType, AugmentedEvent, DummyWorkflow, Workflow, WorkflowOptions, WorkflowRollOptions } from "./Workflow.js";
import { ACTIVITY_OVERTIME_REQUEST, rollActionSave as rollActionSaveHere, preferredActiveGM, prepareDamageListToJSON, requestReverseDamageCard, rollAbility, unTimedExecuteAsGM } from "./GMAction.js";
import { askUser, type IncomingRequest } from "./lib/requests.js";
import { collectResponses, type ResponseOffer, type ResponseQuery } from "./services/responses/service.js";
import { setStandingChoice, standingKey, reactionStanding, standingChoiceOptions, wireStandingSelects, ASK_ONLY_CHOICES, REACTION_CHOICES, type StandingChoice } from "./services/rollBonuses/standing.js";
import { ENTRIES_KEY } from "./lib/entries/givenEntries.js";
import { hasEventEntries, eventOfTrigger, targetEvent } from "./lib/entries/responseEvents.js";
import { raiseDamaging } from "./lib/entries/useEvents.js";
import { dice3dEnabled, installedModules } from "./setupModules.js";
import { concentrationCheckItemDisplayName } from "./Hooks.js";

import { runEvent } from "./lib/entries/engine.js";
import { TroubleShooter } from "./apps/TroubleShooter.js";
import { MidiActivityChoiceDialog } from "./apps/MidiActivityChoiceDialog.js";
import { Activity, ActivityUseConfiguration, CalcDamageOptions, MidiChangeData, DamageDescription, DamageDetailsByCategory, DamageListEntry, PreComputedAdvantageData, PreSetupDamageListEntry, RollDialogConfig, RollMessageConfig, TokenOrDocument, DND5ETargetDescriptor, SaveDetails, Dnd5eSystem } from "../globals.js";

import Token = foundry.canvas.placeables.Token;
import { AnyMutableObject, AnyObject } from "fvtt-types/utils";
import { contestedRoll } from "./lib/contestedRoll.js";
import { addCardNote } from "./lib/cardNotes.js";
import { tokenNameMarkup } from "./lib/tokenNames.js";
import { intercept } from "./api/contracts.js";
import type { UsePoint } from "./steps/usePoints.js";
import { evaluateCondition } from "./services/conditions/service.js";
import { effectSourceActor, effectSourceItem, itemIdentifier } from "./lib/effectSource.js";
import { ruleReportOf } from "./lib/entries/bareNames.js";

/** completeActivityUse waits in progress: each has its own handler ids */
let useWaits = 0;

const { ApplicationV2, DialogV2, HandlebarsApplicationMixin } = foundry.applications.api;

const defaultTimeout = 30;
export type ReactionItemReference = { itemName: string, itemId: string, actionName: string, img: string, id: string, uuid: string } | String;
export type ReactionItem = { itemName: string, itemId: string, actionName: string, img: string, id: string, uuid: string, baseItem: Item } | Activity;

// Helper to create full flag path from a short flag name
export function midiFlag(flag: string): string {
  return `flags.${MODULE_ID}.${flag}`;
}

/**
 * Whether one of midi's true/false flags is on for an actor. Each effect's value is evaluated on its own, so several
 * effects setting the flag work whatever they combine to on the actor (core adds or joins them); a value set on the
 * actor directly is evaluated as it stands.
 */
export function midiFlagOn(actor: Actor.Implementation | null | undefined, flag: string, conditionData?: AnyObject): boolean {
  if (!actor || foundry.utils.getProperty(actor, midiFlag(flag)) === undefined) return false;
  return !!evalAllConditions(actor, midiFlag(flag), conditionData ?? createConditionData({ actor }));
}

export function getDamageType(flavorString: string = ''): string | undefined {
  if (flavorString === '') return "none";
  if (GameSystemConfig.damageTypes[flavorString] !== undefined) {
    return flavorString;
  }
  if (GameSystemConfig.healingTypes[flavorString] !== undefined) {
    return flavorString;
  }
  const validDamageTypes = Object.entries(GameSystemConfig.damageTypes).map(([key, { label }]) => [label.toLowerCase(), key]);
  const validHealingTypes = Object.entries(GameSystemConfig.healingTypes).map(([key, { label }]) => [label.toLowerCase(), key]);
  const allTypes = Object.fromEntries(validDamageTypes.concat(validHealingTypes));
  return allTypes[flavorString.toLowerCase()];
}

/**
*  Modifies the provided damageItem! For use during the isDamaged macro passes.
* @param options `damageItem`: the target's damage entry; `value`: the amount added to it (0 adds nothing); `multiplier`: recorded as the added damage's active multiplier; `type`: its damage type; `reason`: text added to the entry's details
*/
export function modifyDamageBy({
  damageItem,
  value,
  multiplier = 1,
  type = "none",
  reason
}: {
  damageItem: DamageListEntry;
  value: number;
  multiplier: number;
  type: string;
  reason?: string;
}): {} {
  if (!damageItem || foundry.utils.isEmpty(damageItem)) return {};
  if (!value) return {};
  // dnd5e 6.1's damage cards read every entry's `potential`
  const damageModification = { value, active: { multiplier }, potential: {}, type, properties: new Set<string>() };
  damageItem.calculatedDamages.push(damageModification);
  if (reason) damageItem.details.push(reason);
  // hpDamage and the rest follow the detail, as midi will apply it (isDamaged/isHealed and later macros read them).
  // @ts-expect-error no dnd5e-types
  const hp = fromActorUuid(damageItem.actorUuid)?.system.attributes.hp;
  if (hp) {
    const { totalDamage, deltaHP, deltaTemp, newTempHP } = hpChangeFromDetail(damageItem.calculatedDamages, hp);
    Object.assign(damageItem, { totalDamage, hpDamage: deltaHP, tempDamage: deltaTemp, newHP: hp.value - deltaHP, newTempHP });
  }
  return damageModification;
}

/**
 * Damage details from damage rolls, as dnd5e aggregates them by type and properties. A roll without a type takes the
 * activity's first damage type, else `defaultType`; damage values below 0 count as 0 (healing keeps its sign).
 * @param options `roll`: the damage roll or rolls; `activity`: supplies the default type; `defaultType`: the type when the activity has none
 */
export function createDamageDetail({
  roll,
  activity,
  defaultType = MidiQOL.MQdefaultDamageType
}: {
  roll: Roll | Roll[];
  activity: Activity | null;
  defaultType: string;
}): DamageDescription[] {
  let rolls = roll;
  if (rolls instanceof Roll) {
    rolls = [rolls];
  }
  if (activity?.damage?.parts[0]) {
    defaultType = activity.damage.parts[0].types.first() ?? defaultType;
  }
  rolls = rolls.map(r => {
    r = foundry.utils.deepClone(r);
    if (!r.options.type) r.options.type = defaultType;
    return r;
  })

  const aggregatedRolls = (game.system as Dnd5eSystem).dice.aggregateDamageRolls(rolls, { respectProperties: true });
  let detail = aggregatedRolls.map(roll => {
    const total = roll.total ?? 0;
    const value = roll.options.type !== "healing" ? Math.max(0, total) : total;
    return { value, damage: value, type: roll.options.type as string, formula: roll.formula as string, properties: new Set(roll.options.properties as string[] ?? []) }
  });
  return detail;
}

/**
 * Legacy (workflow.token, MidiQOL.getTokenForActor): the actor's canvas Token, or midi's stand-in when none is drawn.
 * @param actor the actor whose token is wanted
 */
export function getOrCreateTokenForActor(actor?: Actor.Implementation | null): Token.Implementation | undefined {
  return tokenOf(tokenFor(actor, { create: true }));
}

/**
 * The actor's canvas Token (or midi's stand-in when none is drawn) as a one-member set; an empty set when there is neither.
 * @param actor the actor whose token is wanted
 */
export function getOrCreateTokenForActorAsSet(actor: Actor.Implementation): Set<Token.Implementation> {
  const selfTarget = tokenOf(tokenFor(actor, { create: true }));
  if (selfTarget) return new Set([selfTarget]);
  return new Set();
}

/**
 * The actor's damage multiplier for a damage type; 1 (healing -1) when damage immunities are not checked.
 * @param actor the creature taking the damage, whose immunities, resistances and vulnerabilities are read
 * @param dmgTypeString a damage or healing type, by key or label
 * @param item the item doing the damage: its type and properties decide magical, silvered, adamantine and bypasses
 * @param damageProperties the damage's own properties: `mgc`, `sil` and `ada` count as the item's do
 */
export let getTraitMult = (actor: Actor.Implementation, dmgTypeString: string, item: Item.Implementation, damageProperties: string[] = []): number => {
  dmgTypeString = getDamageType(dmgTypeString) ?? "";
  let totalMult = 1;
  if (["healing", "temphp"].includes(dmgTypeString)) totalMult = -1;
  if (dmgTypeString === "midi-none") return 0;
  if (configSettings.damageImmunities === "none") return totalMult;
  const physicalDamageTypes = Object.keys(GameSystemConfig.damageTypes).filter(dt => GameSystemConfig.damageTypes[dt].isPhysical);

  if (dmgTypeString !== "") {
    // if not checking all damage counts as magical
    let magicalDamage = itemMagicAvailable(item);
    // @ts-expect-error no dnd5e-types
    magicalDamage ||= (configSettings.requireMagical === "off" && (item?.system.magicalBonus > 0 || item?.system.attackBonus > 0));
    // @ts-expect-error no dnd5e-types
    magicalDamage ||= (configSettings.requireMagical === "off" && item?.type !== "weapon");
    // @ts-expect-error no dnd5e-types
    magicalDamage ||= (configSettings.requireMagical === "nonspell" && item?.type === "spell");
    magicalDamage ||= damageProperties.includes("mgc");
    // @ts-expect-error no dnd5e-types
    const silverDamage = item?.system.properties.has("sil") || magicalDamage || damageProperties.includes("sil");
    // @ts-expect-error no dnd5e-types
    const adamantineDamage = item?.system.properties?.has("ada") || damageProperties.includes("ada");
    const physicalDamage = physicalDamageTypes.includes(dmgTypeString);

    let traitList = [
      { type: "di", mult: configSettings.damageImmunityMultiplier },
      { type: "dr", mult: configSettings.damageResistanceMultiplier },
      { type: "dv", mult: configSettings.damageVulnerabilityMultiplier }];

    for (let { type, mult } of traitList) {
      // @ts-expect-error no dnd5e-types
      if (!actor.system.traits) continue;
      // @ts-expect-error no dnd5e-types
      const trait = new Set<string>(actor.system.traits[type].value);
      let customs: string[] = [];
      // @ts-expect-error no dnd5e-types
      if (actor.system.traits[type].custom?.length > 0) {
        // @ts-expect-error no dnd5e-types
        customs = actor.system.traits[type].custom.split(";").map(s => s.trim())
      }

      // @ts-expect-error no dnd5e-types
      const bypasses = actor.system.traits[type].bypasses ?? new Set();
      // @ts-expect-error no dnd5e-types
      const itemProperties = item?.system.properties ?? new Set()
      let bypassTrait = itemProperties.intersection(bypasses).size > 0;
      if (physicalDamage && bypassTrait) continue;
      if (!["healing", "temphp"].includes(dmgTypeString)) {
        if (customs.includes(dmgTypeString) || trait.has(dmgTypeString)) {
          totalMult = totalMult * mult;
          continue;
        }
        if (!magicalDamage && (trait.has("nonmagic") || customs.includes(GameSystemConfig.customDamageResistanceTypes?.nonMagical))) {
          totalMult = totalMult * mult;
          continue;
        } else if (!magicalDamage && physicalDamage && (trait.has("physical") || customs.includes(GameSystemConfig.customDamageResistanceTypes?.physical))) {
          totalMult = totalMult * mult;
          continue;
        } else if (magicalDamage && trait.has("magic")) {
          totalMult = totalMult * mult;
          continue;
        }

        // @ts-expect-error no dnd5e-types
        else if (item?.type === "spell" && trait.has("spell")) {
          totalMult = totalMult * mult;
          continue;
        }
        if (customs.length > 0) {
          if (!magicalDamage && (customs.includes("nonmagic") || customs.includes(GameSystemConfig.customDamageResistanceTypes?.nonMagical))) {
            totalMult = totalMult * mult;
            continue;
          } else if (!magicalDamage && physicalDamage && (customs.includes("physical") || customs.includes(GameSystemConfig.customDamageResistanceTypes?.physical))) {
            totalMult = totalMult * mult;
            continue;
          } else if (magicalDamage && (customs.includes("magic") || customs.includes(GameSystemConfig.customDamageResistanceTypes?.magical))) {
            totalMult = totalMult * mult;
            continue;
            // @ts-expect-error no dnd5e-types
          } else if (item?.type === "spell" && (customs.includes("spell") || customs.includes(GameSystemConfig.customDamageResistanceTypes.spell))) {
            totalMult = totalMult * mult;
            continue;
          }
        }

        // Support old style leftover settings
        if (configSettings.damageImmunities === "immunityPhysical") {
          if (!magicalDamage && trait.has("physical"))
            physicalDamageTypes.forEach(dt => trait.add(dt))
          if (!(magicalDamage || silverDamage) && trait.has("silver"))
            physicalDamageTypes.forEach(dt => trait.add(dt))
          if (!(magicalDamage || adamantineDamage) && trait.has("adamant"))
            physicalDamageTypes.forEach(dt => trait.add(dt))
        }

      }
      if (trait.has(dmgTypeString))
        totalMult = totalMult * mult;
    }
  }
  return totalMult;
}
/**
 * Calculate the same damage against each target (dnd5e's calculation with midi's save, immunity and damage rules) and
 * create one damage card for them all, applied as the Auto Apply Damage setting says.
 * @param damageDetail the damage, one entry per type (see `createDamageDetail`)
 * @param totalDamage the damage's total, recorded on each target's entry
 * @param theTargets the tokens taking the damage
 * @param item the item doing the damage: its properties and save multiplier apply, and a use of it in progress supplies the workflow
 * @param saves targets that saved
 * @param options `superSavers`, `semiSuperSavers`: targets with those save rules; `workflow`: the use the damage belongs to; `updateOptions`: passed to the damage application; `forceApply`: apply whatever the setting
 * @returns the ids of the damage cards created
 */
export async function applyTokenDamage(
  damageDetail: DamageDescription[],
  totalDamage: number,
  theTargets: Set<TokenOrDocument>,
  item: Item.Implementation | null | undefined,
  saves: Set<TokenOrDocument>,
  options: any = {
    label: "defaultDamage",
    existingDamage: [],
    superSavers: new Set(),
    semiSuperSavers: new Set(),
    workflow: undefined,
    updateOptions: { awaitDamageApplication: configSettings.waitForDamageApplication },
    forceApply: false,
    noConcentrationCheck: false,
  }
): Promise<any[]> {
  damageDetail = damageDetail.map(de => ({ ...de, value: (de.value ?? de.damage) }))
  // Every member, matched by document: a caller's sets may hold Tokens or TokenDocuments
  const savers = new TokenDocumentSet(saves);
  const superSavers = new TokenDocumentSet(options.superSavers);
  const semiSuperSavers = new TokenDocumentSet(options.semiSuperSavers);
  const targetDamages: TargetDamageEntry[] = new TokenDocumentSet(theTargets).documents.map(token => ({
    token,
    damageDetail,
    totalDamage,
    saved: savers.has(token),
    superSaver: superSavers.has(token),
    semiSuperSaver: semiSuperSavers.has(token),
  }));
  // What a successful save does to the damage; applySaves adds Super Saver and Semi Super Saver.
  return applyTargetDamages(targetDamages, item, options, {
    saveMultiplier: workflow => workflow?.activity ? getSaveMultiplierForActivity(workflow.activity) : itemSaveMultiplier(item),
    uncannyDodge: true,
  });
}

/**
 * Apply different damage/healing amounts to multiple targets, producing a single damage card.
 * Each entry specifies a token and its own damageDetail/totalDamage.
 * @param targetDamages Array of per-target damage specifications
 * @param item The item responsible for the damage (used for card display)
 * @param options Same options as applyTokenDamage (workflow, forceApply, updateOptions, etc.)
 */
export async function applyTokenDamageMany(
  targetDamages: { token: TokenOrDocument, damageDetail: DamageDescription[], totalDamage: number }[],
  item: Item.Implementation | null | undefined,
  options: any = {
    workflow: undefined,
    updateOptions: { awaitDamageApplication: configSettings.waitForDamageApplication },
    forceApply: false,
  }
): Promise<any[]> {
  const entries: TargetDamageEntry[] = targetDamages.map(entry => ({
    token: entry.token,
    totalDamage: entry.totalDamage,
    // Read when its target is reached
    get damageDetail() { return entry.damageDetail.map(de => ({ ...de, value: (de.value ?? de.damage) })) },
  }));
  return applyTargetDamages(entries, item, options, { saveMultiplier: () => 1, uncannyDodge: false });
}

/** A damage list's amounts by type (event.damage of damaging / healing) */
const damageByType = (list: DamageDescription[] | undefined) => (list ?? []).reduce((acc: Record<string, number>, d) => { acc[d.type] = (acc[d.type] ?? 0) + (d.value ?? 0); return acc; }, {});

interface TargetDamageEntry {
  token: TokenOrDocument;
  damageDetail: DamageDescription[];
  totalDamage: number;
  saved?: boolean;
  superSaver?: boolean;
  semiSuperSaver?: boolean;
}

/** applyTokenDamage and applyTokenDamageMany: each target's damage calculated, then one damage card for them all */
async function applyTargetDamages(
  targetDamages: TargetDamageEntry[],
  item: Item.Implementation | null | undefined,
  options: { workflow?: Workflow, updateOptions?: { awaitDamageApplication?: boolean, [key: string]: unknown }, forceApply?: boolean, note?: DamageNote,
    noConcentrationCheck?: boolean,
    /** Who deals it, when not the use's or the item's actor (a rule's bearer): `event.actor` of the target's damaging / healing rules */
    sourceActor?: Actor.Implementation | null,
    /** From a rule dealing damage: the creatures whose damaging / healing rules are running (raiseDamaging) */
    damageChain?: readonly string[] },
  rules: { saveMultiplier: (workflow: Workflow | undefined) => number, uncannyDodge: boolean }
): Promise<any[]> {
  let allDamages: Record<string, DamageListEntry> = {};
  let workflow: Workflow | undefined = options.workflow;
  // A macro running inside the item's use: that use's card (an earlier, finished one would be a guess)
  if (item && !options.workflow) workflow = Workflow.runningFor(item);
  const saveMultiplier = rules.saveMultiplier(workflow);
  // No dnd5e damage roll to carry the attacker's rules (ignore immunity, downgrade...): collect them as one would
  const damageRules = collectDamageRules(workflow?.actor ?? item?.actor, item ?? workflow?.item);

  for (const entry of targetDamages) {
    const actor = entry.token.actor;
    if (!actor?.uuid) continue;
    const damageDetail = entry.damageDetail;
    const saved = entry.saved ?? false;
    const superSaver = entry.superSaver ?? false;
    const semiSuperSaver = entry.semiSuperSaver ?? false;
    const buildCalcDamageOptions = () => targetCalcDamageOptions(actor, {
      targetUuid: tokenFor(entry.token)?.uuid ?? "",
      itemType: item?.type,
      sourceActorUuid: (workflow?.actor ?? item?.actor)?.uuid ?? undefined,
      saved, superSaver, semiSuperSaver, saveMultiplier,
      isHit: true,
      // @ts-expect-error no dnd5e-types
      uncannyDodge: rules.uncannyDodge && item?.hasAttack && midiFlagOn(actor, "uncanny-dodge"),
      damageRules
    });
    const calcDamageOptions = buildCalcDamageOptions();
    // The target's damaging / healing rules, as for a use's damage (no reaction prompt, no per-target hooks): what they
    // change is kept with this damage
    const document = tokenFor(entry.token);
    if (document && damageDetail.some(d => d.value)) {
      const healing = damageDetail.every(d => d.type === "healing" || d.type === "temphp");
      const source = options.sourceActor ?? workflow?.actor ?? item?.actor;
      const changes = await raiseDamaging(document, healing ? "healing" : "damaging", { total: entry.totalDamage },
        () => ({ rolled: damageByType(damageDetail), applied: damageByType(actor.calculateDamage(damageDetail, buildCalcDamageOptions()) || []) }), options.damageChain,
        source ? tokenFor(source) ?? source : undefined);
      if (changes.length) calcDamageOptions.midi.damageChanges = changes;
    }
    const combinedDamage: DamageDescription[] = foundry.utils.deepClone(actor.calculateDamage(damageDetail, calcDamageOptions) || []);
    const fullDamage = setupDamageDetails({
      actorId: actor.id!,
      actorUuid: actor.uuid,
      options: calcDamageOptions,
      critical: false,
      calculatedDamages: combinedDamage,
      damages: damageDetail,
      isHit: true,
      saved,
      sceneId: canvas.scene?.id ?? "",
      semiSuperSaver,
      superSaver,
      totalDamage: entry.totalDamage,
      targetUuid: tokenFor(entry.token)?.uuid ?? "",
    }, actor);
    if (fullDamage) allDamages[actor.uuid] = fullDamage;
  }

  if (!options.updateOptions?.awaitDamageApplication) {
    options.updateOptions ??= {};
    options.updateOptions.awaitDamageApplication = true;
  }
  if (options.noConcentrationCheck) options.updateOptions!.noConcentrationCheck = true;
  const cardIds: string[] = await requestReverseDamageCard({
    autoApplyDamage: configSettings.autoApplyDamage,
    actorId: (workflow?.actor ?? item?.actor)?.id,
    actorUuid: (workflow?.actor ?? item?.actor)?.uuid,
    charName: workflow?.token?.name ?? workflow?.actor?.name ?? (item?.actor ? tokenOf(tokenFor(item.actor))?.name ?? item.actor.name : undefined) ?? game.user?.name,
    damageList: prepareDamageListToJSON(Object.values(allDamages)),
    chatCardUuid: workflow?.itemCardUuid,
    updateOptions: options.updateOptions,
    forceApply: options.forceApply,
  }, workflow ?? undefined);
  // Asked for: what it did to each creature, as a note on the use's card (its own damage card is made as always)
  if (options.note?.label && workflow?.itemCardUuid) await addDamageNote(workflow, options.note, Object.values(allDamages));
  return cardIds;
}

/** `note` of applyTokenDamage / applyTokenDamageMany with a `workflow`: a note on that use's card saying what was applied */
export interface DamageNote {
  /** What it is (a rule's label: "Life Drain") */
  label: string;
}

/** What an application did to each creature, as a note on the use's card under `label` */
async function addDamageNote(workflow: Workflow, note: DamageNote, entries: DamageListEntry[]): Promise<void> {
  const lines: string[] = [];
  for (const entry of entries) {
    // As each viewer may see the name (the card renames marked names per viewer)
    const name = entry.targetUuid ? tokenNameMarkup(entry.targetUuid) : "";
    const { tempMax } = calculateDamageAmounts(entry.calculatedDamages ?? []);
    const parts: string[] = [];
    const hp = entry.hpDamage ?? 0;
    // The damage card's own words: "7 dealt", "3 healed"
    if (hp > 0) parts.push(`${hp} ${i18n("midi-qol.DamageDealt")}`);
    if (hp < 0) parts.push(`${-hp} ${i18n("midi-qol.Healed")}`);
    if (tempMax > 0) parts.push(i18nFormat("midi-qol.DamageNote.maximum", { amount: String(Math.trunc(tempMax)) }));
    const temp = (entry.newTempHP ?? 0) - (entry.oldTempHP ?? 0);
    if (temp > 0) parts.push(i18nFormat("midi-qol.DamageNote.temp", { amount: String(temp) }));
    if (temp < 0) parts.push(i18nFormat("midi-qol.DamageNote.tempLost", { amount: String(-temp) }));
    if (parts.length) lines.push(`${name}: ${parts.join(", ")}`);
  }
  if (!lines.length) return;
  // The note's label is its heading
  await addCardNote(workflow, `<p>${lines.join("; ")}</p>`, { anchor: "damage", position: "after", label: note.label });
}

/** Whether a damage detail heals: healing, or damage the target absorbs (Damage Absorption). Shared by the damage card's
 * figures and the damage's application so the two agree. */
export function detailHeals(d: DamageDescription): boolean {
  return d.type === "healing" || !!d.active?.absorption || !!(d.active?.type as Record<string, boolean> | undefined)?.absorption;
}

export function calculateDamageAmounts(damageDetail: DamageDescription[]): { amount: number; temp: number; healing: number; vitality: number; tempMax: number } {
  return damageDetail.reduce((acc, d) => {
    if (d.type === "temphp") acc.temp += d.value;
    else if (d.type === "vitality") acc.vitality += d.value; // Vitality damage (positive) or healing (negative)
    else if (d.type === "maximum") acc.tempMax += d.value; // Max HP reduction (positive = reduce max)
    else if (detailHeals(d)) acc.healing += d.value;
    else if (d.type !== "midi-none") acc.amount += d.value;
    return acc;
  }, { amount: 0, temp: 0, healing: 0, vitality: 0, tempMax: 0 });
}

/**
 * Hit points as a whole number, rounded toward zero. DR spread over several entries leaves float error
 * (13 - 5 as 7.999...), which is rounded off first so it doesn't cost a point.
 */
export function wholeHP(value: number): number {
  const v = Math.round(value * 1e6) / 1e6;
  return v > 0 ? Math.floor(v) : Math.ceil(v);
}

/** What a damage detail does to these hit points, as midi applies it: the damage list's figures and the hit point update both come from here. */
export function hpChangeFromDetail(damageDetail: DamageDescription[], hp: { value: number; temp?: number | null; damage: number }) {
  let { amount, temp, healing, vitality, tempMax } = calculateDamageAmounts(damageDetail);
  const totalDamage = Math.max(0, amount);
  tempMax = Math.trunc(tempMax);
  const change = wholeHP(totalDamage + healing);
  const oldTemp = hp.temp ?? 0;
  const deltaTemp = change > 0 ? Math.min(oldTemp, change) : 0;
  // A positive tempMax lowers the maximum, which can force the current value down: healing goes no higher than the
  // new maximum (value - (damage - tempMax)), damage no lower than 0 (a maximum lowered past the value leaves 0)
  const deltaHP = Math.min(hp.value, Math.max(change - deltaTemp, tempMax - hp.damage));
  const newTempHP = Math.max(oldTemp - deltaTemp, temp);
  return { totalDamage, change, temp, healing, vitality, tempMax, deltaTemp, deltaHP, newTempHP };
}

export function setupDamageDetails(actorDamage: PreSetupDamageListEntry, actor: Actor.Implementation): DamageListEntry | undefined {
  // @ts-expect-error no dnd5e-types
  const hp = actor?.system?.attributes?.hp;
  if (!hp) return;
  const { totalDamage, deltaHP, newTempHP } = hpChangeFromDetail(actorDamage.calculatedDamages, hp);
  const oldTempHP = hp.temp ?? 0;
  return withDeprecatedDamageFields({
    ...actorDamage,
    updateOptions: {},
    oldHP: hp.value,
    newHP: hp.value - deltaHP,
    oldTempHP,
    hpDamage: deltaHP,
    newTempHP,
    tempDamage: oldTempHP - newTempHP,
    totalDamage,
    details: [],
    wasHit: actorDamage.isHit,
  });
}

const DAMAGE_CATEGORIES = ["defaultDamage", "otherDamage", "bonusDamage"] as const;

/** Deprecated damage entry field names, and the dnd5e fields they map to */
const RENAMED_DAMAGE_FIELDS = { damageDetail: "calculatedDamages", rawDamageDetail: "damages", calcDamageOptions: "options" } as const;

/**
 * Shims, warning once, for damage entry fields renamed or dropped in 14.7.0, worked out from the entry's record.
 * Not enumerable, so copies and the card never carry them.
 */
export function withDeprecatedDamageFields<T extends DamageListEntry>(entry: T): T {
  const warn = (field: string, use: string, until = "14.9.0") => foundry.utils.logCompatibilityWarning(
    `midi-qol | damage entry ${field} is deprecated: use ${use}`, { since: "14.7.0", until, once: true });
  const shim = (field: string, descriptor: PropertyDescriptor) => {
    if (!Object.getOwnPropertyDescriptor(entry, field)) Object.defineProperty(entry, field, { configurable: true, enumerable: false, ...descriptor });
  };
  for (const [field, renamed] of Object.entries(RENAMED_DAMAGE_FIELDS) as [keyof typeof RENAMED_DAMAGE_FIELDS, typeof RENAMED_DAMAGE_FIELDS[keyof typeof RENAMED_DAMAGE_FIELDS]][]) shim(field, {
    get(this: DamageListEntry) { warn(field, renamed); return this[renamed]; },
    set(this: DamageListEntry, value: never) { warn(field, renamed); this[renamed] = value; }
  });
  shim("damageDetails", {
    get(this: DamageListEntry): DamageDetailsByCategory {
      warn("damageDetails", "MidiQOL.damageTotals.byCategory(entry), or calculatedDamages / damages (each entry's midiCategory)", "14.8.0");
      return damageDetailsByCategory(this);
    }
  });
  shim("healingAdjustedTotalDamage", {
    get(this: DamageListEntry): number {
      warn("healingAdjustedTotalDamage", "MidiQOL.damageTotals.healingAdjusted(entry) (hpDamage + tempDamage is what the creature lost, limited to the hit points it had)", "14.8.0");
      return healingAdjustedTotalDamage(this);
    },
    set(_value: number) { warn("healingAdjustedTotalDamage", "hpDamage / calculatedDamages (setting it changes nothing)", "14.8.0"); }
  });
  return entry;
}

/*
 * MidiQOL.damageTotals: figures worked out from a damage entry's lists or from a use's rolls. They read plain data
 * only, so they give the same answer for a copy of an entry or one sent over a socket, where the deprecated fields
 * (which these compute) are absent.
 */

/**
 * A damage entry's lists by midi's category, as `damageDetails` held them before 14.7.0
 * @param entry a damage entry, or a plain copy with its `calculatedDamages`, `damages` and `options`
 */
export function damageDetailsByCategory(entry: Pick<DamageListEntry, "calculatedDamages" | "damages" | "options">): DamageDetailsByCategory {
  const details: DamageDetailsByCategory = {
    calcDamageOptions: { combinedDamage: entry.options },
    combinedDamage: entry.calculatedDamages,
    rawcombinedDamage: entry.damages,
    injectedDamage: entry.calculatedDamages.filter(d => !d.midiCategory)
  };
  for (const category of DAMAGE_CATEGORIES) {
    details[category] = entry.calculatedDamages.filter(d => d.midiCategory === category);
    details[`raw${category}` as const] = entry.damages.filter(d => d.midiCategory === category);
    details.calcDamageOptions[category] = entry.options;
  }
  return details;
}

/**
 * Damage plus healing (healing counts as negative) from an entry or its `calculatedDamages`, rounded towards zero and
 * not limited to the hit points the creature had: `healingAdjustedTotalDamage` before 14.7.0.
 * @param entry a damage entry, or a list of calculated damages
 */
export function healingAdjustedTotalDamage(entry: Pick<DamageListEntry, "calculatedDamages"> | DamageDescription[]): number {
  const { amount, healing } = calculateDamageAmounts(Array.isArray(entry) ? entry : entry.calculatedDamages);
  const change = Math.max(0, amount) + healing;
  return change > 0 ? Math.floor(change) : Math.ceil(change);
}

/**
 * A use's rolls summed with healing as negative and temporary hit points left out: `workflow.healingAdjustedDamageTotal` and its bonus / other forms
 * @param rolls the use's damage, bonus damage or other damage rolls
 */
export function healingAdjustedRollTotal(rolls: Roll[] | undefined): number {
  return sumRolls(rolls, "negativeIgnoreTemp");
}

export const damageTotals = {
  /** A calculated list's amounts: { amount, healing, temp, vitality, tempMax } */
  amounts: calculateDamageAmounts,
  healingAdjusted: healingAdjustedTotalDamage,
  healingAdjustedRolls: healingAdjustedRollTotal,
  byCategory: damageDetailsByCategory,
  sumRolls
};

/**
 * The image of whatever granted uncanny dodge, for the damage tray. Resolved during damage calculation: the flag is a
 * reaction's, gone before anything re-renders.
 */
function uncannyDodgeSourceIcon(actor: Actor.Implementation): string | undefined {
  // dnd5e yields only effects that apply to the actor, so unapplied enchantments are already excluded.
  for (const effect of actor.allApplicableEffects?.() ?? []) {
    if (!effect.changes?.some(c => c.key === `flags.${MODULE_ID}.uncanny-dodge`)) continue;
    return effectSourceItem(effect as ActiveEffect.Implementation)?.img ?? effect.img ?? undefined;
  }
  return undefined;
}

type TargetDamageRecord = Omit<PreSetupDamageListEntry, "options"> & { options?: CalcDamageOptions };

/** The use's total damage (healing negative) from its rolls; undefined when it has none */
function useDamageTotal(workflow: Workflow): number | undefined {
  const none = (detail: DamageDescription[] | undefined) => detail?.length === 0 || (detail?.length === 1 && detail[0]?.type === "midi-none");
  if (none(workflow.rawDamageDetail) && none(workflow.rawBonusDamageDetail) && none(workflow.rawOtherDamageDetail)) return undefined;
  let total = workflow.rawDamageDetail?.reduce((acc, di) => acc + (di.type === "temphp" ? 0 : di.type === "healing" ? -di.value : di.value), 0) ?? 0;
  if (workflow.rawOtherDamageDetail) total += workflow.rawOtherDamageDetail.reduce((acc, di) => acc + (di.type === "temphp" ? 0 : di.value), 0) ?? 0;
  if (workflow.rawBonusDamageDetail) total += workflow.rawBonusDamageDetail.reduce((acc, di) => acc + (di.type === "temphp" ? 0 : di.value), 0) ?? 0;
  return total;
}

/** Other damage gets a list (and card) of its own unless one concentration check covers all of the damage */
function damageSelectors(workflow: Workflow) {
  const selectors: ("combinedDamage" | "otherDamage")[] = ["combinedDamage"];
  if (!configSettings.singleConcentrationRoll && workflow.otherDamageRolls) selectors.push("otherDamage");
  const inSelector = (selector: "combinedDamage" | "otherDamage") => (d: DamageDescription) =>
    selector === "otherDamage" ? d.midiCategory === "otherDamage" : (selectors.length === 1 || d.midiCategory !== "otherDamage");
  return { selectors, inSelector };
}

/**
 * A rebuilt use's damage lists as processDamageRoll leaves them (damageList: the last list; targetDamage: each target's
 * entries), for the targets (`only`: by uuid) no damage card records: worked out now from its stored rolls and the
 * targets as they are, so HP and resistances are today's. No hooks, macros or reactions; nothing applied.
 */
export function reconstructDamageLists(workflow: Workflow, only?: Set<string>): { damageList: DamageListEntry[], targetDamage: Record<string, DamageListEntry[]> } {
  const result = { damageList: [] as DamageListEntry[], targetDamage: {} as Record<string, DamageListEntry[]> };
  const totalDamage = useDamageTotal(workflow);
  if (totalDamage === undefined) return result;
  const hitTargets = workflow.hitTargets.union(workflow.hitTargetsEC);
  const defaultSaveMultiplier = getSaveMultiplierForActivity(workflow.activity);
  const records = workflow.targets.documents.filter(document => !only || only.has(document.uuid ?? "")).map(document => [document, targetDamageRecord(workflow, document, totalDamage, hitTargets, defaultSaveMultiplier)] as const);
  const { selectors, inSelector } = damageSelectors(workflow);
  for (const selector of selectors) {
    result.damageList = [];
    for (const [document, record] of records) {
      const actor = document.actor;
      if (!actor || !record?.options) continue;
      const entry = setupDamageDetails({ ...record, options: copyDamageOptions(record.options),
        calculatedDamages: record.calculatedDamages.filter(inSelector(selector)), damages: record.damages.filter(inSelector(selector)) }, actor);
      if (!entry) continue;
      result.damageList.push(entry);
      if (document.uuid) (result.targetDamage[document.uuid] ??= []).push(entry);
    }
  }
  return result;
}

/** What is known of one target's damage: a use's (its hit, save and critical) or damage applied on its own */
interface TargetDamageFacts {
  targetUuid?: string;
  itemType?: string;
  sourceActorUuid?: string;
  saved: boolean;
  superSaver: boolean;
  semiSuperSaver: boolean;
  /** What a successful save does to base damage; applySaves adds Super Saver per damage entry */
  saveMultiplier: number;
  isHit: boolean;
  isCritical?: boolean;
  isFumble?: boolean;
  criticalSave?: boolean;
  fumbleSave?: boolean;
  uncannyDodge: boolean;
  /** The challengeModeArmor rule's scale and armour reduction */
  multiplier?: number;
  challengeModeAR?: number;
  /** A use's own damage only: its card's changes (rule damage changes, targeted bonuses, the GM's hold) apply to it */
  itemCardUuid?: string;
  /** The activity's Ignore Traits */
  ignoreTraits?: Set<string>;
  /** The attacker's dnd5e damage rules */
  damageRules?: DamageRules;
}

/** dnd5e's damage calculation options for one target, with midi's: for a use's damage and for applyTokenDamage's */
function targetCalcDamageOptions(actor: Actor.Implementation, facts: TargetDamageFacts): CalcDamageOptions {
  const calcDamageOptions: CalcDamageOptions = {
    invertHealing: true,
    multiplier: facts.multiplier ?? 1,
    // Always initialize ignore to ensure dnd5e calculateDamage processes traits correctly
    ignore: {
      immunity: new Set<string>(),
      resistance: new Set<string>(),
      vulnerability: new Set<string>(),
      modification: new Set<string>(),
      absorption: new Set<string>(),
    },
    midi: {
      challengeModeAR: facts.challengeModeAR,
      criticalSave: !!facts.criticalSave,
      fumbleSave: !!facts.fumbleSave,
      isCritical: !!facts.isCritical,
      isFumble: !!facts.isFumble,
      isHit: facts.isHit,
      itemType: facts.itemType,
      // save: for ripper's module
      save: facts.saved,
      saved: facts.saved,
      saveMultiplier: facts.saveMultiplier,
      semiSuperSaver: facts.semiSuperSaver,
      sourceActorUuid: facts.sourceActorUuid,
      itemCardUuid: facts.itemCardUuid,
      superSaver: facts.superSaver,
      targetUuid: facts.targetUuid,
      uncannyDodge: !!facts.uncannyDodge,
      uncannyDodgeIcon: uncannyDodgeSourceIcon(actor)
    }
  };
  const categories: Record<string, string> = { "idi": "immunity", "idr": "resistance", "idv": "vulnerability", "ida": "absorption", "idm": "modification" };
  const ignoreTraits = facts.ignoreTraits;
  if (ignoreTraits) {
    // "All Damage" traits are stored under "ALL", which is not in damageTypes, so it is added too.
    const ignoreWholeCategory = (category: string) => {
      if (!calcDamageOptions.ignore?.[category]) foundry.utils.setProperty(calcDamageOptions, `ignore.${category}`, new Set())
      for (let dt of Object.keys(GameSystemConfig.damageTypes)) {
        calcDamageOptions.ignore![category].add(dt);
      }
      calcDamageOptions.ignore![category].add(ALL_DAMAGE_KEY);
    };
    for (let key of Object.keys(categories)) {
      // Check for base key (e.g., "idi") - applies to all damage types
      if (ignoreTraits.has(key)) ignoreWholeCategory(categories[key]);
    }
    // Check for damage-type specific keys (e.g., "idi.fire")
    for (const trait of ignoreTraits) {
      if (trait.includes('.')) {
        const [categoryKey, damageType] = trait.split('.');
        const category = categories[categoryKey];
        if (!category) continue;
        // Not offered in the UI, but hand-edited data or a macro may use it.
        if (damageType === ALL_DAMAGE_KEY) {
          ignoreWholeCategory(category);
          continue;
        }
        if (GameSystemConfig.damageTypes[damageType]) {
          if (!calcDamageOptions.ignore?.[category]) foundry.utils.setProperty(calcDamageOptions, `ignore.${category}`, new Set())
          calcDamageOptions.ignore![category].add(damageType);
        }
      }
    }
    // Downgrade immunity to resistance, only for types the target is immune to: dnd5e ignores the resistance of a
    // downgraded type with no immunity.
    // @ts-expect-error no dnd5e-types
    const immunities: Set<string> = actor.system.traits?.di?.value ?? new Set();
    const downgradeTypes = (ignoreTraits.has(DOWNGRADE_IMMUNITY_KEY) || ignoreTraits.has(`${DOWNGRADE_IMMUNITY_KEY}.${ALL_DAMAGE_KEY}`))
      ? new Set(immunities)
      : new Set(Array.from(ignoreTraits)
        .filter(trait => trait.startsWith(`${DOWNGRADE_IMMUNITY_KEY}.`))
        .map(trait => trait.split('.')[1])
        .filter(damageType => immunities.has(damageType) || immunities.has(ALL_DAMAGE_KEY)));
    if (downgradeTypes.size) calcDamageOptions.downgrade = downgradeTypes;
  }
  // dnd5e 6.1's attacker rules: downgrade is dnd5e's two steps, unlike Downgrade Immunity above
  return applyDamageRules(calcDamageOptions, facts.damageRules);
}

/** The damage a use's rolls do to one target (dnd5e's calculation, midi's options); no reactions, nothing applied */
export function targetDamageRecord(workflow: Workflow, tokenDocument: TokenDocument.Implementation, totalDamage: number,
  hitTargets: TokenDocumentSet, defaultSaveMultiplier: number): TargetDamageRecord | undefined {
  const actor = tokenDocument.actor;
  if (!actor?.uuid) return undefined;
  // The challengeModeArmor rule: a glancing hit's damage scaled, the armour's reduction (the challengeModeArmor damage step)
  const { scale: challengeModeScale, ar: challengeModeAR } = challengeArmorDamage(workflow, tokenDocument, actor);

  const semiSuperSaver = workflow.semiSuperSavers.has(tokenDocument);
  const superSaver = workflow.superSavers.has(tokenDocument);
  const hasSaved = workflow.saves.has(tokenDocument);
  // What a successful save does to base damage; applySaves adds Super Saver per damage entry.
  const saveMultiplier = defaultSaveMultiplier;
  const record: TargetDamageRecord = {
    actorId: actor.id!,
    actorUuid: actor.uuid,
    challengeModeScale,
    challengeModeAR,
    critical: workflow.isCritical,
    calculatedDamages: [],
    damages: [],
    isHit: hitTargets.has(tokenDocument),
    saved: hasSaved,
    sceneId: tokenDocument.parent?.id ?? "",
    semiSuperSaver,
    superSaver,
    totalDamage,
    targetUuid: tokenDocument?.uuid ?? "",
  };
  const damageBuckets: [DamageDescription[], "defaultDamage" | "otherDamage" | "bonusDamage"][] = [
    [workflow.damageDetailFor(tokenDocument), "defaultDamage"],
    [workflow.otherDamageFor(tokenDocument), "otherDamage"],
    [workflow.bonusDamageDetail ?? [], "bonusDamage"]
  ];

  const buildCalcDamageOptions = (): CalcDamageOptions => targetCalcDamageOptions(actor, {
    targetUuid: tokenDocument.uuid ?? undefined,
    itemType: workflow.item.type,
    sourceActorUuid: workflow.actor.uuid ?? undefined,
    saved: hasSaved, superSaver, semiSuperSaver, saveMultiplier,
    isHit: hitTargets.has(tokenDocument),
    isCritical: workflow.isCritical,
    isFumble: workflow.isFumble,
    criticalSave: workflow.criticalSaves.has(tokenDocument),
    fumbleSave: workflow.fumbleSaves.has(tokenDocument),
    // @ts-expect-error no dnd5e-types
    uncannyDodge: workflow.item?.hasAttack && midiFlagOn(actor, "uncanny-dodge", createConditionData({ workflow, target: tokenDocument, actor })),
    multiplier: challengeModeScale,
    challengeModeAR,
    itemCardUuid: workflow.itemCardUuid,
    ignoreTraits: workflow?.activity?.midiProperties?.ignoreTraits,
    damageRules: workflow.damageRules
  });

  // One record per target: the raw damage, each entry tagged with its category, and dnd5e's calculation of it
  const calcDamageOptions = buildCalcDamageOptions();
  // Per category: the record keeps the first category's options
  let categoryOptions: CalcDamageOptions | undefined = calcDamageOptions;
  const rawDamage: DamageDescription[] = [];
  let calculated: DamageDescription[] = [];
  for (const [damages, type] of damageBuckets) {
    if (!damages) {
      const message = `processDamageRoll | ${type} damages is not defined`;
      TroubleShooter.recordError(new Error("no valid damage"), message);
      error(message);
      continue;
    }
    for (const d of damages) d.midiCategory = type;
    rawDamage.push(...damages.filter(d => d.type !== "midi-none"));
    // dnd5e's damage modification and midi's DR are budgets consumed per call: one call for all of the damage,
    // unless each category is to be calculated on its own
    if (!configSettings.singleDamageCalculation) {
      // False when a hook vetoes the calculation
      const categoryDamage: DamageDescription[] = actor.calculateDamage(damages, categoryOptions ?? buildCalcDamageOptions()) || [];
      categoryOptions = undefined;
      // What midi's DR pass added belongs to this category's damage
      for (const d of categoryDamage) d.midiCategory ??= type;
      calculated = calculated.concat(categoryDamage);
    }
  }
  if (configSettings.singleDamageCalculation) {
    // Tagged entries, never by index: midi's DR pass adds an aggregate entry and splices out midi-none entries
    calculated = actor.calculateDamage(damageBuckets.flatMap(([damages]) => damages ?? []), calcDamageOptions) || [];
  }
  return Object.assign(record, { options: calcDamageOptions, calculatedDamages: calculated, damages: rawDamage });
}

/** Whether a target's worked-out damage takes any hit points (not healing, above 0) */
function takesDamage(record: TargetDamageRecord | undefined): boolean {
  const healing = CONFIG.DND5E.healingTypes as Record<string, unknown>;
  return (record?.calculatedDamages ?? []).some(d => !(d.type in healing) && Number(d.value) > 0);
}

export async function processDamageRoll(workflow: Workflow, defaultDamageType: string) {
  if (debugEnabled > 0) warn("processDamageRoll |", workflow)
  // Every target, with a canvas token or not: damage goes by the token's document and actor
  const hitTargets = workflow.hitTargets.union(workflow.hitTargetsEC);
  const theTargets = workflow.targets.documents;
  let effectsToExpire: string[] = [];
  if (hitTargets.count > 0 && workflow.activity.attack) effectsToExpire.push("1Hit");
  if (hitTargets.count > 0 && workflow.activity.damage) effectsToExpire.push("DamageDealt");
  if (effectsToExpire.length > 0) {
    await expireMyEffects.bind(workflow)(effectsToExpire);
  }

  if (debugEnabled > 0) warn("processDamageRoll | damage details pre merge are ", workflow.rawDamageDetail, workflow.rawBonusDamageDetail ?? []);
  let totalDamage = 0;

  const useTotal = useDamageTotal(workflow);
  if (useTotal === undefined) return;

  const damagePerActor: Record<string, TargetDamageRecord> = {};
  workflow.damageList = [];
  totalDamage = useTotal;
  const defaultSaveMultiplier = getSaveMultiplierForActivity(workflow.activity);
  for (const tokenDocument of theTargets) {
    // Reactions need a Token: drawn, or midi's for an actor with none on the scene
    const token = workflow.targets.placeableOf(tokenDocument);
    const actor = tokenDocument.actor;
    if (!actor?.uuid) continue;
    // Damaged: hit by an attack, or a target of a save use without one (an attack's save is only the hit targets', so a miss is never damaged)
    let record: TargetDamageRecord | undefined;
    if (totalDamage !== 0 && (workflow.hitTargets.has(tokenDocument) || workflow.hitTargetsEC.has(tokenDocument) || (workflow.hasSave && !workflow.activity?.attack))) {
      const isHealing = ("heal" === workflow.activity.actionType) || totalDamage < 0;
      const eventId = isHealing ? "healing" : "damaging";
      // The damage it would take, worked out (not applied): none (saved against a save-for-none spell, Evasion, immune) is no damaging event and no damage reactions
      const hasEntries = hasEventEntries(workflow, tokenDocument, eventId);
      const preview = isHealing && !hasEntries ? undefined : targetDamageRecord(workflow, tokenDocument, totalDamage, hitTargets, defaultSaveMultiplier);
      if (isHealing || takesDamage(preview)) {
        const provokes = !!token && !foundry.utils.getProperty(workflow.activity.item, `flags.${MODULE_ID}.noProvokeReaction`) && !workflow?.workflowOptions?.noProvokeReaction;
        // damaging / healing share the reaction prompt; event.damage is this target's damage worked out (not applied),
        // only when it has entries for the event
        const event: Record<string, unknown> = { total: totalDamage };
        if (hasEntries) {
          event.damage = { rolled: damageByType(preview?.damages), applied: damageByType(preview?.calculatedDamages) };
        }
        const answer = await targetEvent(workflow, tokenDocument, eventId, event, provokes ? () => workflow.askReactionsStep(token!, workflow.tokenUuid, workflow.damageRoll ?? workflow.bonusDamageRoll ?? workflow.otherDamageRoll ?? new Roll("0"), !isHealing ? "reactiondamage" : "reactionheal", { activity: workflow.activity, item: workflow.item, workflow, workflowOptions: { damageDetail: workflow.rawDamageDetail, damageTotal: totalDamage, sourceActorUuid: workflow.actor.uuid, sourceItemUuid: workflow.item.uuid, sourceAmmoUuid: workflow.ammunition?.uuid } }) : undefined);
        // No entry ran and no reaction was taken: the preview stands, so dnd5e's calculation hooks fire once per target
        if (!hasEntries && (answer?.name ?? "None") === "None") record = preview;
      } else record = preview;
    }
    record ??= targetDamageRecord(workflow, tokenDocument, totalDamage, hitTargets, defaultSaveMultiplier);
    if (!record) continue;
    damagePerActor[actor.uuid] = record;
    // Kept per target: the card cannot recompute it, as uncanny dodge's flag is a reaction's, gone before any re-render.
    if (tokenDocument.uuid) {
      workflow.midiTargetDetail ??= {};
      const { uncannyDodge, uncannyDodgeIcon } = record.options?.midi ?? {};
      workflow.midiTargetDetail[tokenDocument.uuid] = { uncannyDodge, uncannyDodgeIcon };
    }
  }

  const { selectors, inSelector } = damageSelectors(workflow);
  // Each target's damage entries, one per list: the effects' damage components are all of them, as macros leave them
  workflow.targetDamage = {};
  // Damage cards are linked to the usage card (system.origin), so undo finds them.
  for (const selector of selectors) {
    workflow.damageList = [];
    for (const tokenDocument of theTargets) {
      const actor = tokenDocument.actor;
      // Dropped by an earlier list's damage passes
      if (!actor?.uuid || !workflow.targets.has(tokenDocument)) continue;
      const target = damagePerActor[actor.uuid];
      if (!target?.options) continue;
      const damageEntry = setupDamageDetails({
        ...target,
        options: copyDamageOptions(target.options),
        calculatedDamages: target.calculatedDamages.filter(inSelector(selector)),
        damages: target.damages.filter(inSelector(selector))
      }, actor);
      if (damageEntry) {
        workflow.damageList.push(damageEntry);
        if (tokenDocument.uuid) (workflow.targetDamage[tokenDocument.uuid] ??= []).push(damageEntry);
        // A target pass cancelled: no damage for it
        if (!await workflow.callDamageHooksAndMacros(damageEntry, tokenDocument)) {
          workflow.damageList = workflow.damageList.filter(entry => entry !== damageEntry);
          if (tokenDocument.uuid) delete workflow.targetDamage[tokenDocument.uuid];
        }
      }
    }
    await requestReverseDamageCard({
      autoApplyDamage: configSettings.autoApplyDamage,
      actorId: workflow.actor.id,
      actorUuid: workflow.actor.uuid,
      charName: workflow.token?.name ?? workflow.actor.name ?? game.user?.name,
      damageList: prepareDamageListToJSON(workflow.damageList),
      chatCardUuid: workflow.itemCardUuid,
      updateOptions: { noConcentrationCheck: workflow?.workflowOptions?.noConcentrationCheck ?? false, awaitDamageApplication: configSettings.waitForDamageApplication },
      forceApply: false
    }, workflow);
  }
  if (debugEnabled > 1) debug(`process damage roll complete for ${workflow.item.name} `, workflow.damageList)
}

export function getSaveMultiplierForActivity(activity: Activity) {
  if (!activity) {
    error("getSaveMultiplierForActivity called with no activity");
    return 1;
  }
  if (activity?.damage?.onSave === undefined) return 1;

  let damageOnSave = activity.damage?.onSave;
  // @ts-expect-error no dnd5e-types
  if (activity.item.type === "spell" && activity.item.system.level === 0 && damageOnSave === "none") {
    if (midiFlagOn(activity.actor, "potentCantrip")) return configSettings.defaultSaveMult;
  }
  switch (activity.damage.onSave) {
    case "half":
      return configSettings.defaultSaveMult;
    case "none":
      return 0;
    case "full":
      return 1;
    default:
      return configSettings.defaultSaveMult;
  }
}

/**
 * Whether an item's own damage is magical: a physical item's `magicAvailable` (false while attunement is missing or
 * under antimagic), anything else its Magical property. dnd5e gives every item `magicAvailable`, true for spells and
 * features, which would make all feature damage magical.
 */
export function itemMagicAvailable(item: Item.Implementation | null | undefined): boolean {
  const system = dnd5eItem(item)?.system;
  if (system?.isPhysical && system.magicAvailable !== undefined) return system.magicAvailable;
  return !!system?.properties?.has?.("mgc");
}

/** The dnd5e item fields midi reads for magic: the one place they are read untyped */
function dnd5eItem(item: Item.Implementation | null | undefined): { type?: string, system?: { isPhysical?: boolean, magicAvailable?: boolean, properties?: Set<string> } } | undefined {
  // @ts-expect-error no dnd5e-types
  return item ?? undefined;
}

export function itemIsSpell(item: Item.Implementation | null | undefined): boolean {
  return dnd5eItem(item)?.type === "spell";
}

/** Whether an item is magic for dnd5e's antimagic: a spell, or one with the Magical property */
export function itemIsMagical(item: Item.Implementation | null | undefined): boolean {
  const data = dnd5eItem(item);
  return data?.type === "spell" || !!data?.system?.properties?.has?.("mgc");
}

export const HEALING_BUTTON_KEY = "DND5E.HEAL.HealingButton.Full";

/**
 * A length in another unit (dnd5e's convertLength). No target unit keeps the value: dnd5e would pick the largest unit
 * that fits.
 */
export function convertLengthTo(value: number, from: string | undefined, to: string | undefined | null): number {
  const convert = globalThis.dnd5e?.utils?.convertLength;
  if (!convert || !to || !from) return value;
  return convert(value, from, { to, legacy: false, strict: false })?.value ?? value;
}

/**
 * Whether a calculated damage entry has an active change: on its type, on All Damage (modification), or on a
 * resistance matched by a filter, such as falling (`active.special`).
 */
export function damageActiveHas(damage: DamageDescription, flag: string): boolean {
  return damageChangeHas(damage, "active", flag);
}

/** The same for dnd5e 6.1's `potential` record (what would apply with nothing ignored or downgraded), or `active`. */
export function damageChangeHas(damage: DamageDescription, record: "active" | "potential", flag: string): boolean {
  const changes = damage[record];
  if (changes?.type?.[flag] || changes?.all?.[flag]) return true;
  return Object.values((changes?.special ?? {}) as Record<string, Record<string, unknown>>).some(change => !!change?.[flag]);
}

/**
 * Whether an activity is of a dnd5e activity type: that type, or one dnd5e 6.1 treats as it (`metadata.like`).
 * As `activity.isLike(type)`, but also for an activity's roll data (a roll's `data.activity`), which has no methods.
 */
export function isActivityType(activity: Activity | null | undefined, type: string): boolean {
  if (!activity) return false;
  return typeof activity.isLike === "function" ? activity.isLike(type) : activity.type === type;
}

// With no activity to ask: cantrips none (half with Potent Cantrip), anything else the default
function itemSaveMultiplier(item?: Item.Implementation | null): number {
  if (!item) return 1;
  // @ts-expect-error no dnd5e-types
  if (item.actor && item.type === "spell" && item.system.level === 0) { // cantrip
    if (midiFlagOn(item.actor, "potentCantrip")) return configSettings.defaultSaveMult;
    return 0;
  }
  return configSettings.defaultSaveMult;
}

export interface pcSaveOptions {
  flavor: string,
  requestId: string,
  GMprompt,
  isMagicSave: boolean,
  rollAbilities?: string[],
  rollSkills?: string[],
  rollTools?: string[],
  saveDetails: {
    advantage: boolean | undefined,
    disadvantage: boolean | undefined,
    isFriendly: boolean,
    isMagicSave: boolean,
    isConcentrationCheck: boolean | undefined,
    rollDC: number,
    saveItemUuid: string,
    workflowId: string,
    workflowUuid: string, // deprecated
    workflowOptions: object,
    itemCardUuid: string
  }
};

/**
 * Get the localized label for a tool from the compendium index.
 * dnd5e tools don't have a static `label` property like skills/abilities - their names come from compendium items.
 * @param toolId The tool identifier (e.g., "alchemist", "thief")
 * @returns The tool name, or the toolId as fallback if not found
 */
export function getToolLabel(toolId: string): string {
  const toolUUID = GameSystemConfig.tools[toolId]?.id;
  //@ts-expect-error no dnd5e-types
  const toolIndex = toolUUID ? dnd5e.documents.Trait.getBaseItem(toolUUID, { indexOnly: true }) : null;
  return toolIndex?.name ?? toolId;
}

/**
 * Build an array of choice options for a multi-ability save/check dialog.
 * Each entry includes the ability ID, localized label, and formatted modifier string.
 */
export function buildRollChoices(
  actor: Actor.Implementation,
  rollType: "save" | "check" | "skill" | "tool",
  ids: string[],
  abilityFor?: (id: string) => string | undefined
): { value: string, label: string, modifier: string }[] {
  // A skill or tool rolled with another ability than its own swaps that ability's modifier
  const skillToolTotal = (entry: { total?: number, ability?: string } | undefined, ability: string | undefined): number => {
    const total = entry?.total ?? 0;
    if (!ability || !entry?.ability || ability === entry.ability) return total;
    //@ts-expect-error no dnd5e-types
    const abilities = actor.system.abilities;
    return total - (abilities?.[entry.ability]?.mod ?? 0) + (abilities?.[ability]?.mod ?? 0);
  };
  if (rollType === "skill") {
    return ids.map(skillId => {
      const label = GameSystemConfig.skills[skillId]?.label ?? skillId;
      //@ts-expect-error no dnd5e-types
      const total = skillToolTotal(actor.system.skills?.[skillId], abilityFor?.(skillId));
      const modifier = total >= 0 ? `+${total}` : `${total}`;
      return { value: skillId, label, modifier };
    });
  }
  if (rollType === "tool") {
    return ids.map(toolId => {
      const label = getToolLabel(toolId);
      //@ts-expect-error no dnd5e-types
      const total = skillToolTotal(actor.system.tools?.[toolId], abilityFor?.(toolId));
      const modifier = total >= 0 ? `+${total}` : `${total}`;
      return { value: toolId, label, modifier };
    });
  }
  return ids.map(abilityId => {
    const label = GameSystemConfig.abilities[abilityId]?.label ?? abilityId;
    let total: number;
    //@ts-expect-error no dnd5e-types
    const abilityData = actor.system.abilities?.[abilityId];
    if (rollType === "save") {
      total = abilityData?.save?.value ?? abilityData?.mod ?? 0;
    } else {
      total = abilityData?.check?.value ?? abilityData?.mod ?? 0;
    }
    const modifier = total >= 0 ? `+${total}` : `${total}`;
    return { value: abilityId, label, modifier };
  });
}

export function selectBestRollChoice(
  rollChoices: { value: string; label: string; modifier: string }[],
  advantageMap?: Record<string, { hasAdvantage: boolean; hasDisadvantage: boolean }>
): { value: string; label: string; modifier: string } | undefined {
  if (rollChoices.length === 0) return undefined;
  if (rollChoices.length === 1) return rollChoices[0];

  // Calculate effective value: modifier + advantage adjustment (+3.325 for adv, -3.325 for disadv)
  const getEffectiveValue = (choice: typeof rollChoices[0]) => {
    const mod = parseInt(choice.modifier) || 0;
    const advData = advantageMap?.[choice.value];
    if (advData?.hasAdvantage && !advData?.hasDisadvantage) return mod + 3.325;
    if (advData?.hasDisadvantage && !advData?.hasAdvantage) return mod - 3.325;
    return mod; // normal or both cancel out
  };

  return rollChoices.reduce((a, b) => getEffectiveValue(b) > getEffectiveValue(a) ? b : a);
}

export function requestPCSave(ability: string, rollType: string | undefined, player: string, actor: Actor.Implementation | null, options: pcSaveOptions): Promise<ChatMessage.Implementation | undefined> | undefined {
  try {
    const actorName = actor?.name ?? "Unknown";
    // Build display string - show all choices if multiple abilities or skills available
    let abilityString: string;
    const rollAbilities = options.rollAbilities;
    const rollSkills = options.rollSkills;
    const rollTools = options.rollTools;
    if (rollTools && rollTools.length > 0) {
      const labels = rollTools.map(t => getToolLabel(t));
      abilityString = labels.join(` ${i18n("midi-qol.or")} `);
    } else if (rollSkills && rollSkills.length > 0) {
      const labels = rollSkills.map(s => GameSystemConfig.skills[s]?.label ?? s);
      abilityString = labels.join(` ${i18n("midi-qol.or")} `);
    } else if (rollAbilities && rollAbilities.length > 0) {
      const labels = rollAbilities.map(a => GameSystemConfig.abilities[a]?.label ?? a);
      abilityString = labels.join(` ${i18n("midi-qol.or")} `);
    } else {
      // Fallback when no arrays provided (e.g., external callers)
      abilityString = ability || i18n("midi-qol.plain-d20-roll");
      let abilityDetails = GameSystemConfig.abilities[ability];
      if (!abilityDetails) abilityDetails = { ...GameSystemConfig.skills[ability], label: "" };
      if (!abilityDetails) abilityDetails = { ...GameSystemConfig.tools[ability], label: "" };
      if (abilityDetails?.label) abilityString = abilityDetails.label;
    }
    const rollLabel = rollType === "tool" ? i18n("midi-qol.tool-check") : rollType === "skill" ? i18n("midi-qol.skill-check") : rollType === "check" ? i18n("midi-qol.ability-check") : i18n("midi-qol.saving-throw");
    let content = ` ${actorName} ${shouldDisplaySaveDC() ? "DC " + options.saveDetails.rollDC : ""} ${abilityString} ${rollLabel}`;
    if (options.saveDetails.advantage && !options.saveDetails.disadvantage) content = content + ` (${i18n("DND5E.Advantage")}) - ${options.flavor})`;
    else if (!options.saveDetails.advantage && options.saveDetails.disadvantage) content = content + ` (${i18n("DND5E.Disadvantage")}) - ${options.flavor})`;
    else content = content + ` - ${options.flavor})`;
    const chatData = {
      content,
      whisper: [player]
    }
    return ChatMessage.create(chatData);
  } catch (err) {
    const message = `midi-qol | request PC save`;
    TroubleShooter.recordError(err, message);
    error(message, err);
    return undefined;
  }
}

/**
 * A player's Active Defence roll, asked through the request core: their D20Roll dialog shows the requester's
 * deadline; on time-out or disconnect, or the GM's "roll for them" from the player list, `rollForThem` makes it.
 */
export function requestPCActiveDefence(player: User.Implementation, actor: Actor.Implementation, saveItemName: string, tokenUuid: string | undefined,
  options: { formula: string, bonus: number, coverBonus: number, rollOptions: any, rollForThem: () => Promise<Roll>, owner?: object }): Promise<Roll | {}> {
  const rollMode = defenceMessageMode();
  const flavor = `${saveItemName} ${configSettings.optionalRules.activeDefence ? "DC " + options.rollOptions.target : ""} ${i18n("midi-qol.ActiveDefenceString")}`;
  const data = { targetUuid: actor.uuid, formula: options.formula, bonus: options.bonus, coverBonus: options.coverBonus, rollOptions: options.rollOptions,
    rollMode, midiType: "defenceRoll", flavor, messageData: { speaker: getSpeaker(actor) } };
  return askUser<unknown>(player, {
    type: DEFENCE_REQUEST, data, kind: "defence", owner: options.owner, actorUuid: actor.uuid ?? undefined, tokenUuid,
    label: i18nFormat("midi-qol.PlayerWaits.DefenceLabel", { item: saveItemName }),
    timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000,
    fallback: options.rollForThem,
    gmChoices: { roll: options.rollForThem }
  }).settled.then(({ value }) => {
    if (debugEnabled > 1) debug("D20Roll result ", value);
    if (value instanceof Roll) return value;
    // The player's roll comes back serialised
    try {
      //@ts-expect-error D20Roll
      return CONFIG.Dice.D20Roll.fromJSON(JSON.stringify(value));
    } catch { return {}; }
  }, err => { error("requestPCActiveDefence | the defence roll could not be made", err); return {}; });
}

// Flag keys' value types, for midiCustomEffect
export var midiFlagTypes: Record<string, string> = {};

export function setupMidiFlagTypes() {
  let attackTypes = allAttackTypes.concat(["heal", "other", "save", "util"])

  attackTypes.forEach(at => {
    midiFlagTypes[`flags.midi-qol.DR.${at}`] = "number"
  });
  midiFlagTypes["flags.midi-qol.onUseMacroName"] = "string";
  // An activity's uuid (an ActivityOverTime effect): kept as written, never evaluated as a condition
  midiFlagTypes["flags.midi-qol.ActivityOverTime"] = "string";

  if (game.system?.id === "dnd5e") {
    midiFlagTypes[`flags.midi-qol.DR.all`] = "string";
    midiFlagTypes[`flags.midi-qol.DR.non-magical`] = "string";
    midiFlagTypes[`flags.midi-qol.DR.non-silver`] = "string";
    midiFlagTypes[`flags.midi-qol.DR.non-adamant`] = "string";
    midiFlagTypes[`flags.midi-qol.DR.non-physical`] = "string";
    midiFlagTypes[`flags.midi-qol.DR.final`] = "number";

    Object.keys(GameSystemConfig.damageTypes).forEach(dt => {
      midiFlagTypes[`flags.midi-qol.DR.${dt}`] = "string";
    })
  }
}

/**
 * An effect's onUseMacroName change ("macro, pass") as the table line it stands for ("[pass]macro"): a blank or own
 * macro name made the effect's activity's or item's. Read when the table is (lib/onUseTable.ts), not as the holder is prepared.
 */
export function onUseChangeLine(holder: Actor.Implementation | Item.Implementation, change: { value: unknown, effect?: ActiveEffect.Implementation }): string | undefined {
  // For passive effects originUuid should point to the parent item, rather than the original item.
  const originUuid = change.effect?.transfer ? change.effect.parent?.uuid : change.effect?.origin;
  // v14 AnyField preserves non-string change values; this flag is only meaningful as a string.
  if (typeof change.value !== "string") return undefined;
  const args = change.value.split(",")?.map(arg => arg.trim());
  if (!args[0]) {
    // A blank macro name is the effect's own macro: its activity's, else its item's, if it has one
    if (!args[1]) {
      const message = `onUseMacroName change "${change.value}" on ${change.effect?.name ?? "an effect"} (${holder.name}) has no macro pass and is ignored`;
      TroubleShooter.recordError(new Error(message), message);
      return undefined;
    }
    const activityUuid = change.effect?.flags?.dae?.activity;
    const activity = activityUuid ? fromUuidSync(activityUuid) as Activity | undefined : undefined;
    const origin = originUuid ? fromUuidSync(originUuid, { strict: false }) : undefined;
    const item = origin instanceof Item ? origin : (origin instanceof ActiveEffect && origin.parent instanceof Item ? origin.parent : undefined);
    if (activity?.macro?.command) args[0] = `ActivityMacro.${activityUuid}`;
    else if (item && globalThis.DAE?.getItemMacroCommand(item)) args[0] = "ItemMacro";
    else {
      if (debugEnabled > 0) warn(`onUseMacroName change on ${change.effect?.name} (${holder.name}) has a blank macro name and its item has no macro`);
      return undefined;
    }
  }
  if (args[0] === "ActivityMacro" || args[0] === MQActivityMacroLabel) {
    if (change.effect?.flags.dae?.activity) args[0] = `ActivityMacro.${change.effect.flags.dae.activity}`;
    // @ts-expect-error no dnd5e-types
    else if (change.effect.transfer) args[0] = `ActivityMacro.${change.effect.parent!.system.activities.contents[0].uuid}`;
    else {
      const origin = fromUuidSync(change.effect?.origin, { strict: false }) as Item.Implementation | ActiveEffect.Implementation | Activity | undefined;
      if (origin instanceof Item) {
        // @ts-expect-error no dnd5e-types
        const activities = origin.system.activities?.contents;
        if (activities[0]?.uuid) args[0] = `ActivityMacro.${activities[0].uuid}`;
      } else if (origin instanceof ActiveEffect) {
        // @ts-expect-error no dnd5e-types
        const activities = origin.parent?.system?.activities?.contents;
        if (activities[0]?.uuid) args[0] = `ActivityMacro.${activities[0].uuid}`;
      } else if (origin?.item) {
        args[0] = `ActivityMacro.${change.effect?.origin}`;
      }
    }
  } else if (args[0].startsWith("ActivityMacro") || args[0].startsWith(MQActivityMacroLabel)) {
    const potentialUuid = args[0].split(".").slice(1).join(".");
    if (potentialUuid.includes("Activity.")) { // ActivityMacro.activityUuid
      // since it's already an activity uuid do nothing
    } else {
      const item = fromUuidSync(potentialUuid);
      if (item instanceof Item) {
        // @ts-expect-error no dnd5e-types
        const activities = item.system.activities?.contents;
        if (activities[0]?.uuid) args[0] = `ActivityMacro.${activities[0].uuid}`;
      } else { // Activity.Name or Activity.identifier
        const origin = fromUuidSync(change.effect?.origin, { strict: false });
        if (change.effect?.flags.dae?.activity) {
          // @ts-expect-error no dnd5e-types
          const activities: Collection<Activity> = (fromUuidSync(change.effect.flags.dae.activity) as Activity).item.system.activities;
          const activity = activities.find(a => a.name === potentialUuid || a.identifier === potentialUuid);
          if (activity?.uuid) args[0] = `ActivityMacro.${activity.uuid}`;
        } else if (origin instanceof Item) {
          // @ts-expect-error no dnd5e-types
          const activities: Activity[] = origin.system.activities?.contents;
          const activity = activities.find(a => a.name === potentialUuid || a.identifier === potentialUuid);
          if (activity?.uuid) args[0] = `ActivityMacro.${activity.uuid}`;
        }
      }
    }
  } else if (args[0] === "ItemMacro" || args[0] === MQItemMacroLabel) { // rewrite the ItemMacro if possible
    if (change.effect?.transfer) args[0] = `ItemMacro.${change.effect.parent?.uuid}`;
    else {
      if (originUuid?.includes("Item.")) {
        // An origin on an item's effect (an aura's copy points at the aura) is that item's.
        const effectAt = originUuid.indexOf(".ActiveEffect.");
        args[0] = `ItemMacro.${effectAt >= 0 ? originUuid.slice(0, effectAt) : originUuid}`;
      } else {
        const origin = fromUuidSync(change.effect?.origin, { strict: false }) as Item.Implementation | ActiveEffect.Implementation | undefined;
        if (origin instanceof Item) args[0] = `ItemMacro.${origin.uuid}`;
        else if (origin instanceof ActiveEffect) args[0] = `ItemMacro.${origin.origin}`;
      }
    }
  }
  if (originUuid?.includes("Item.")) {
    args[0] = `${args[0]}|${originUuid}`;
  }
  return `[${args[1]}]${args[0]}`;
}

export function midiCustomEffect(target: foundry.abstract.DataModel.Any, change: MidiChangeData & { effect?: ActiveEffect.Implementation }, current: unknown, delta: unknown, changes: unknown) {
  // Foundry 14 applies effects to any data model; midi's keys belong on actors and items (enchantments)
  if (!(target instanceof Actor) && !(target instanceof Item)) return true;
  const actor = target;
  if (!change.key) return true;
  if (typeof change?.key !== "string") return true;
  // For passive effects originUuid should point to the parent item, rather than the original item.
  const originUuid = change.effect?.transfer ? change.effect.parent?.uuid : change.effect?.origin;
  if (!change.key?.startsWith(`flags.${MODULE_ID}`) && !change.key?.startsWith("system.traits.da.")) return true;
  const deferredEvaluation = [
    `flags.${MODULE_ID}.OverTime`,
    `flags.${MODULE_ID}.optional`,
    `flags.${MODULE_ID}.advantage`,
    `flags.${MODULE_ID}.disadvantage`,
    `flags.${MODULE_ID}.superSaver`,
    `flags.${MODULE_ID}.semiSuperSaver`,
    `flags.${MODULE_ID}.grants`,
    `flags.${MODULE_ID}.fail`,
    `flags.${MODULE_ID}.max.damage`,
    `flags.${MODULE_ID}.min.damage`,
    `flags.${MODULE_ID}.critical`,
    `flags.${MODULE_ID}.noCritical`,
    `flags.${MODULE_ID}.ignoreCover`,
    `flags.${MODULE_ID}.ignoreWalls`,
    `flags.${MODULE_ID}.rangeOverride`
  ];
  // These have trailing data in the change values and should always just be a string
  if (change.key === "flags.dnd5e.DamageBonusMacro") {
    // DAEdnd5e - daeCustom processes these
  } else if (change.key === ENTRIES_KEY) {
    // Rules the effect gives: read from the effect after preparation (lib/entries/givenEntries.ts)
    return true;
  } else if (change.key === `flags.${MODULE_ID}.onUseMacroName`) {
    // Read from the effect when the table is (lib/onUseTable.ts)
    return true;
  } else if (change.key.startsWith(`flags.${MODULE_ID}.optional.`) && typeof change.value === "string"
    && (change.value.trim() === "ItemMacro" || change.value.trim() === MQItemMacroLabel)) {
    let macroString = change.value;
    const sourceItemUuid = change.effect ? globalThis.DAE?.getEffectSource(change.effect).itemUuid : undefined;
    if (sourceItemUuid) macroString = `ItemMacro.${sourceItemUuid}`;
    else if (originUuid?.includes("Item.")) {
      const itemUuid = originUuid?.includes("ActiveEffect.") ? originUuid.split(".").slice(0, -2).join(".") : originUuid;
      macroString = `ItemMacro.${itemUuid}`;
    } else {
      const origin = fromUuidSync(change.effect?.origin, { strict: false }) as Item.Implementation | ActiveEffect.Implementation | undefined;
      if (origin instanceof Item) macroString = `ItemMacro.${origin.uuid}`;
      else if (origin instanceof ActiveEffect) macroString = `ItemMacro.${origin.origin}`;
    }
    foundry.utils.setProperty(actor, change.key, macroString);
    return true;
  } else if (deferredEvaluation.some(k => change.key?.startsWith(k))) {
    // Values are stored as-is, or JSON-parsed ("0" → 0) by the v13 compatibility migration
    const changeValue = change.value as string | number | boolean;
    if (typeof changeValue === "boolean") foundry.utils.setProperty(actor, change.key, changeValue);
    else if (changeValue === 0) foundry.utils.setProperty(actor, change.key, false);
    else if (changeValue === 1) foundry.utils.setProperty(actor, change.key, true);
    else if (typeof changeValue !== "string") foundry.utils.setProperty(actor, change.key, changeValue);
    else if (["true", "1"].includes(changeValue.trim())) foundry.utils.setProperty(actor, change.key, true);
    else if (["false", "0"].includes(changeValue.trim())) foundry.utils.setProperty(actor, change.key, false);
    else foundry.utils.setProperty(actor, change.key, changeValue);
  } else if (change.key.match(/system.traits.*custom/)) {
  } else if (typeof change.value === "string" && change.key.startsWith("flags.midi-qol")) {
    let val: any;
    try {
      switch (midiFlagTypes[change.key]) {
        case "string":
          val = change.value; break;
        case "number":
          val = Number.isNumeric(change.value) ? JSON.parse(change.value) : 0; break;
        default: // boolean by default
          val = evalCondition(change.value, actor.getRollData(), { async: false })
      }
      if (debugEnabled > 0) warn("midiCustomEffect | setting ", change.key, " to ", val, " from ", change.value, " on ", actor.name);
      foundry.utils.setProperty(actor, change.key, val);
      foundry.utils.setProperty(actor, change.key.replace(`flags.${MODULE_ID}`, `flags.${MODULE_ID}.evaluated`), { value: val, effects: [change.effect?.name] });
    } catch (err) {
      const message = `midi-qol | midiCustomEffect | custom flag eval error ${change.key} ${change.value}`;
      TroubleShooter.recordError(err, message);
      console.warn(message, err);
    }
  }
  return true;
}

/** Untargets the user's targets at 0 hit points; with `only`, just those of them (a finished workflow's targets). */
export function untargetDeadTokens(only?: Set<TokenOrDocument>) {
  if (autoRemoveTargets !== "none") {
    game.user?.targets.forEach((t) => {
      if (only && !only.has(t)) return;
      if (t.actor && lifeIsDown(t.actor)) {
        t.setTarget(false, { releaseOthers: false });
      }
    });
  }
}

export function replaceAtFields<T>(value: T, context: Record<string, string>, options: { blankValue: string | number, maxIterations: number } = { blankValue: "", maxIterations: 4 }) {
  if (typeof value !== "string") return value;
  let count = 0;
  if (!value.includes("@")) return value;
  let re = /@[\w\._\-]+/g
  let result = foundry.utils.duplicate(value) as string;
  result = result.replace("@item.level", "@itemLevel") // fix for outdated item.level
  result = result.replace(`@flags.${MODULE_ID}`, "@flags.midiqol"); // allow expressions to ignore the "-" in midi-qol
  // Repeat so values that contain @ references are resolved too
  do {
    count += 1;
    for (let match of result.match(re) || []) {
      result = result.replace(match, (foundry.utils.getProperty(context, match.slice(1)) as string) ?? options.blankValue)
    }
  } while (count < options.maxIterations && result.includes("@"));
  return result;
}

/**
 * Run an effect's over-time entries now (MidiQOL.doOverTimeEffect): its turn start's (`startTurn`) or turn end's, or,
 * with `isActionSave`, the answer to a roll from an action save's card (`saveToUse`, `rollFlags`). Runs on the GM.
 * @param actor the actor with the effect
 * @param effect the only effect whose over-time entries run
 * @param startTurn true runs the turn start's entries, false the turn end's
 * @param options `isActionSave`: answer an action save; `saveToUse`: the roll made; `rollFlags`: that roll's flags
 */
export async function doOverTimeEffect(actor: Actor.Implementation, effect: ActiveEffect.Implementation, startTurn: boolean = true, options: any = { saveToUse: undefined, rollFlags: undefined, isActionSave: false }) {
  if (game.user?.isGM)
    return gmOverTimeEffect(actor, effect, startTurn, options);
  else
    return unTimedExecuteAsGM("gmOverTimeEffect", { actorUuid: actor.uuid, effectUuid: effect.uuid, startTurn, options })
}
export async function doActivityOverTimeEffect(actor: Actor.Implementation, effect: ActiveEffect.Implementation, startTurn: boolean = true, options: any = { saveToUse: undefined, rollFlags: undefined, isActionSave: false }) {
  if (effect.disabled || effect.isSuppressed) return;
  const auraFlags = effect.flags?.ActiveAuras ?? {};
  if (auraFlags.isAura && auraFlags.ignoreSelf) return;
  const owner = playerForActor(actor);
  // @ts-expect-error fvtt-types v14 ActiveEffect
  const changes = effect.system.changes.filter(change => change.key.startsWith(`flags.${MODULE_ID}.ActivityOverTime`)
    && (options.onlyChange === undefined || String(change.value ?? "") === options.onlyChange));
  let requiresUserExecution = false;
  for (let change of changes) {
    const activity = await getOvertimeActivity(actor, effect, change, startTurn);
    if (!activity) continue;
    if (["gm", "self"].includes(toMessageMode(activity.midiProperties?.rollMode ?? ""))) {
      requiresUserExecution = owner !== undefined;
      break;
    }
  }
  if (!requiresUserExecution || !owner || owner === game.user || !owner.active)
    return localActivityOverTimeEffect(actor, effect, startTurn, options);
  else {
    // Run on its owner's client (a private roll mode), through the request core; with the owner gone, here
    return askUser<unknown>(owner, {
      type: ACTIVITY_OVERTIME_REQUEST, data: { actorUuid: actor.uuid, effectUuid: effect.uuid, startTurn, options }, kind: "overtime",
      actorUuid: actor.uuid ?? undefined, label: `${actor.name}: ${effect.name}`, timeoutMs: 0,
      fallback: () => localActivityOverTimeEffect(actor, effect, startTurn, options)
    }).settled.then(settled => settled.value, err => { TroubleShooter.recordError(err, `activity over time | ${effect.name}`); return undefined; });
  }
}

async function getOvertimeActivity(actor: Actor.Implementation, effect: ActiveEffect.Implementation, change: ActiveEffect.ChangeData, startTurn: boolean) {
  const changeValue = String(change.value ?? "");
  let activity /* MidiActivityMixin */ = await fromUuid(changeValue) as Activity | null;
  if (!activity) {
    // The effect's source item: its own item (worn), else the item that applied it
    const sourceItem = effectSourceItem(effect);
    if (sourceItem) {
      // @ts-expect-error no dnd5e-types
      activity = sourceItem.system.activities?.find(a => a.identifier === changeValue);
    } else if (effect.origin?.startsWith("Compendium.")) {
      // No copy of the origin item on the actor: the compendium's
      const origin = await fromUuid(effect.origin) as Item.Implementation | ActiveEffect.Implementation | Activity | null;
      const item = origin instanceof Item ? origin : origin?.item ?? origin?.parent;
      // @ts-expect-error no dnd5e-types
      if (item instanceof Item) activity = item.system.activities.find(a => a.identifier === changeValue);
    }
  }
  if (!activity) {
    console.error(`getOvertimeActivity | activity not found for changeValue: "${changeValue}"`);
    return undefined;
  }
  const turnChoice = activity.overTimeProperties?.turnChoice ?? "start";
  if (turnChoice === "start" && !startTurn) return undefined;
  if (turnChoice === "end" && startTurn) return undefined;
  return activity;

}
export async function localActivityOverTimeEffect(actor: Actor.Implementation, effect: ActiveEffect.Implementation, startTurn: boolean = true, options: any = { saveToUse: undefined, rollFlags: undefined, rollMode: undefined }) {
  // @ts-expect-error fvtt-types v14 ActiveEffect
  let changes = effect.system.changes.filter(change => change.key.startsWith(`flags.${MODULE_ID}.ActivityOverTime`)
    && (options.onlyChange === undefined || String(change.value ?? "") === options.onlyChange));
  changes = changes.sort((c1, c2) => (c1.priority ?? 10) - (c2.priority ?? 10));
  const castLevel = effect.flags?.[MODULE_ID]?.castData?.castLevel ?? 0;
  const spellLevel = effect.flags?.[MODULE_ID]?.castData?.baseLevel ?? 0;
  for (let change of changes) {
    const activity = await getOvertimeActivity(actor, effect, change, startTurn);
    if (!activity) {
      console.warn(`midi-qol | localActivityOverTime | for actor ${actor} activity ${change.value} not found or not overTime`);
      continue;
    }
    const rollAsChoice = activity.overTimeProperties?.rollAs ?? "target";
    let rollActor = actor; // default: target actor (the actor bearing the effect)
    if (rollAsChoice === "source") {
      rollActor = effectSourceActor(effect) ?? actor;
    }

    // Create an item owned by the rolling actor which has all of the details
    const itemData: any = activity.item.toObject();
    if (castLevel > spellLevel) foundry.utils.setProperty(itemData, "flags.dnd5e.scaling", castLevel - spellLevel);
    foundry.utils.setProperty(itemData, "system.properties", itemData.system.properties.filter(p => p !== "concentration"));
    foundry.utils.setProperty(itemData, "flags.midi-qol.syntheticItem", true);
    const newItem = new CONFIG.Item.documentClass(itemData, { parent: rollActor });
    newItem.prepareData();
    // @ts-expect-error no dnd5e-types
    newItem.prepareFinalAttributes(); // since the actor prepareData is not being called need to call this by hand
    //@ts-expect-error no dnd5e-types
    let overTimeActivity = newItem.system.activities.find(a => a.id === activity.id) as Activity;

    if ((overTimeActivity.overTimeProperties?.preRemoveConditionText ?? "") !== "" && overTimeActivity.overTimeProperties!.removeConditionBeforeActivity) {
      const conditionData = createConditionData({ actor, workflow: undefined, target: actor, effect });
      if (await evalCondition(activity.overTimeProperties?.preRemoveConditionText ?? "false", conditionData, { async: true })) {
        await effect.delete();
        return;
      }
    }
    if ((overTimeActivity?.useCondition ?? "") !== "") {
      const conditionData = createConditionData({ actor, workflow: undefined, target: actor, effect });
      if (!await evalCondition(activity.useCondition ?? "true", conditionData, { async: true, errorReturn: true })) {
        return; // use condition failed: no warning
      }
    }
    let targetsToUse: Set<Token> | undefined = undefined;
    const checkGMstatus = rollAsChoice === "source" && rollActor !== actor && !rollActor.isOwner;
    // Overtime effects always target the actor bearing the effect
    const token = tokenOf(tokenFor(actor));
    if (token) targetsToUse = new Set([token]);

    const overTimeWorkflow: Workflow = await completeActivityUse(overTimeActivity,
      { midiOptions: { targetsToUse, checkGMstatus, workflowOptions: { noProvokeReaction: true, autoConsumeResource: "both", overTimeEffectUuid: effect.uuid ?? undefined } } },
      { configure: overTimeActivity.consumption?.spellSlot === true },
      { create: true }) as Workflow;

    if (activity.overTimeProperties?.saveRemoves && overTimeWorkflow?.saves.has(tokenOf(tokenFor(actor, { create: true }))!)) {
      await effect.delete();
      return;
    }
    if ((activity.overTimeProperties?.postRemoveConditionText ?? "") !== "" && !activity.overTimeProperties!.removeConditionBeforeActivity) {
      const conditionData = createConditionData({ actor, workflow: overTimeWorkflow, target: actor, effect });
      if (await evalCondition(activity.overTimeProperties!.postRemoveConditionText ?? "false", conditionData, { async: true })) {
        await effect.delete();
        return;
      }
    }
  }
}

/** Structured representation of count action (saveCount/failCount) */
export interface CountAction {
  count: number;
  mode: "remove" | "permanent";
  consecutive: boolean;  // If true, counter resets on opposite result
  effectSpec?: string;  // If specified, this effect/status is added to the actor when count is reached
}

/**
 * Whether a macro may run on this client. A Macro document runs under Foundry's own approval; one built from text
 * stored on an item, activity or effect under DAE's script approval (refused: the user is told and a GM asked).
 * @param document what the text is stored on, for DAE's compendium check
 */
export async function storedMacroMayRun(macro: Macro.Implementation, document?: unknown): Promise<boolean> {
  if (macro.id || !macro.command) return true;
  const approval = globalThis.DAE?.scriptApproval;
  if (!approval) return true;
  const doc = document instanceof foundry.abstract.Document ? document : undefined;
  if ((await approval.check(macro.command, { document: doc })).allowed) return true;
  const name = doc && "name" in doc && typeof doc.name === "string" ? doc.name : macro.name;
  approval.request({ text: macro.command, name, kind: "macro", source: doc?.uuid ?? undefined });
  approval.notifyRefused(name);
  return false;
}

/** A `function.` macro name: a plain function path (DAE's rule); anything else would be code spliced into the macro */
export function isFunctionMacroPath(path: string): boolean {
  const check = globalThis.DAE?.scriptApproval?.isFunctionPath;
  return check ? check(path) : /^[A-Za-z_$][\w$]*(\.[A-Za-z_$][\w$]*)*$/.test(path.trim());
}

/** Result of resolving an ItemMacro specification */
export interface ResolvedItemMacro {
  item: Item.Implementation;
  macroData: Macro.CreateData;
}

/** Result of resolving an ActivityMacro specification */
export interface ResolvedActivityMacro {
  item: Item.Implementation;
  activity: Activity;
  macro: Macro.Implementation;
}

/**
 * Resolve an ItemMacro specification to an item and its macro data.
 * Supports: "ItemMacro", "ItemMacro.itemName", "ItemMacro.itemUuid"
 *
 * @param macroSpec - The macro specification string (e.g., "ItemMacro.Fireball")
 * @param context - Context for resolution
 * @param context.actor - Actor to search for items by name
 * @param context.originItem - Default item to use when spec is just "ItemMacro"
 * @returns The resolved item and macro data, or undefined if not found
 */
export async function resolveItemMacro(
  macroSpec: string,
  context: { actor?: Actor.Implementation; originItem?: Item.Implementation }
): Promise<ResolvedItemMacro | undefined> {
  const { actor, originItem } = context;
  let item: Item.Implementation | undefined;

  if (macroSpec === "ItemMacro" || macroSpec === MQItemMacroLabel) {
    item = originItem;
  } else {
    // ItemMacro.itemNameOrUuid
    const itemSpec = macroSpec.replace(/^(ItemMacro|midi-qol\.ItemMacroText)\./, "").trim();

    // Try as UUID first
    const resolved = await fromUuid(itemSpec);
    if (resolved instanceof Item) {
      item = resolved;
    } else if (resolved instanceof ActiveEffect && resolved.parent instanceof Item) {
      item = resolved.parent;
    } else if ((resolved as any)?.item) {
      // Activity UUID - get parent item
      item = (resolved as any).item;
    }

    // Fall back to finding by name on actor
    if (!item && actor) {
      item = actor.items.find(i => i.name === itemSpec && !!DAE.getItemMacroCommand(i));
    }
  }

  if (!item) return undefined;

  const command = DAE.getItemMacroCommand(item);
  if (!command) return undefined;

  return { item, macroData: { name: item.name, type: "script" as const, command } };
}

/**
 * Resolve an ActivityMacro specification to an activity and its macro.
 * Supports: "ActivityMacro", "ActivityMacro.uuid", "ActivityMacro.identifier", "ActivityMacro.name", "ActivityMacro-id"
 *
 * @param macroSpec - The macro specification string (e.g., "ActivityMacro.cast")
 * @param context - Context for resolution
 * @param context.originItem - Item to search for activities
 * @param context.originActivity - Default activity to use when spec is just "ActivityMacro"
 * @returns The resolved item, activity and macro, or undefined if not found
 */
export async function resolveActivityMacro(
  macroSpec: string,
  context: { originItem?: Item.Implementation; originActivity?: Activity }
): Promise<ResolvedActivityMacro | undefined> {
  const { originItem, originActivity } = context;
  let item: Item.Implementation | undefined = originItem;
  let activity: Activity | undefined;

  if (macroSpec === "ActivityMacro" || macroSpec === MQActivityMacroLabel) {
    activity = originActivity;
    item = originItem;
  } else if (macroSpec.startsWith("ActivityMacro-")) {
    // ActivityMacro-id format (from the app)
    const activityId = macroSpec.split("-").slice(1).join("-");
    if (originActivity?.id === activityId) {
      activity = originActivity;
    } else if (originItem) {
      // @ts-expect-error no dnd5e-types
      activity = originItem.system.activities?.find((a: Activity) => a.id === activityId);
    }
    item = originItem;
  } else {
    // ActivityMacro.uuid or ActivityMacro.identifier or ActivityMacro.name
    const activitySpec = macroSpec.replace(/^(ActivityMacro|midi-qol\.ActivityMacroText)\./, "").trim();

    // Try as UUID first
    const resolved: any = await fromUuid(activitySpec);
    if (resolved instanceof Item) {
      item = resolved;
      // @ts-expect-error no dnd5e-types
      activity = item.system.activities?.contents[0];
    } else if (resolved?.item) {
      activity = resolved;
      item = resolved.item;
    }

    // Fall back to finding by identifier/id/name on origin item
    if (!activity && originItem) {
      // @ts-expect-error no dnd5e-types
      activity = originItem.system.activities?.find(a =>
        a.identifier === activitySpec || a.id === activitySpec || a.name === activitySpec
      );
      item = originItem;
    }
  }

  if (!activity || !item) return undefined;

  const macro = activity.macro;
  if (!macro?.command) return undefined;

  return { item, activity, macro };
}

export interface OvertimeDetails {
  turn: "start" | "end";
  label: string;
  // Roll configuration
  rollType: "save" | "check" | "skill" | "damage";
  rollTypeString: string;  // Raw rollType string for multi-type matching
  saveAbility: string[];
  saveAbilityString: string;  // Raw ability string for message flavor
  saveDC: number;
  saveMagic: boolean;
  // Damage configuration
  damageRoll?: string;
  damageType: string;
  damageBeforeSave: boolean;
  saveDamage: "nodamage" | "halfdamage" | "fulldamage";
  // Count thresholds
  saveCount?: CountAction;
  failCount?: CountAction;
  // Action save
  actionSave?: "dialog" | "roll";
  // Conditions
  applyCondition?: string;
  removeCondition?: string;
  // Other options
  allowIncapacitated: boolean;
  killAnim: boolean;
  macro?: string;
  itemName?: string;
  chatFlavor: string;
  rollMode?: string;
  fastForwardDamage: boolean;
  fastForwardAttack: boolean;
  autoRollAttack: boolean;
  autoRollDamage: boolean;
}

/** Parse a boolean from overtime spec string */
export function parseBool(value: string | undefined, defaultValue: boolean): boolean {
  if (value === undefined) return defaultValue;
  return value === "true" || value === "1";
}

/**
 * Parse "N" or "N[-+]options" syntax into structured CountAction
 * @param value - The raw string value (e.g., "2", "2-", "2+", "2-petrified", "2+prone")
 * @param defaultMode - Default mode if no action specified ("remove" for saves, "permanent" for fails)
 */
export function parseCountAction(value: string, defaultMode: "remove" | "permanent"): CountAction {
  // Format: n[c][-+]effectSpec where - or + is required, c = consecutive
  // - means remove, + means permanent
  // c means counter resets on opposite result
  // effectSpec (if present) is always added to the actor when count is reached
  // Examples: 2-, 2+, 2c-, 3c+prone, 2-petrified

  // Strip consecutive flag if present (letter 'c' immediately after digits)
  let consecutive = false;
  let working = value;
  const digitEnd = working.search(/\D/);
  if (digitEnd > 0 && working[digitEnd] === "c") {
    consecutive = true;
    working = working.substring(0, digitEnd) + working.substring(digitEnd + 1);
  }

  const minusIndex = working.indexOf("-");
  const plusIndex = working.indexOf("+");

  // Determine which action indicator comes first (after digits)
  let actionIndex = -1;
  let mode: "remove" | "permanent" = defaultMode;
  if (minusIndex > 0 && (plusIndex === -1 || minusIndex < plusIndex)) {
    actionIndex = minusIndex;
    mode = "remove";
  } else if (plusIndex > 0) {
    actionIndex = plusIndex;
    mode = "permanent";
  }

  if (actionIndex === -1) {
    return { count: Number(working), mode: defaultMode, consecutive };
  }

  const count = Number(working.substring(0, actionIndex));
  const effectSpec = working.substring(actionIndex + 1) || undefined; // Everything after - or +

  return { count, mode, effectSpec, consecutive };
}

/** Parameters for actionSave handler functions */
export interface ActionSaveContext {
  actor: Actor.Implementation;
  effect: ActiveEffect.Implementation;
  details: OvertimeDetails;
  owner: User.Implementation | null | undefined;
  messageFlavor: Record<string, string>;
}

/**
 * Handle actionSave="dialog" - prompts player with dialog to roll save
 * @returns true if effect should be processed further, false to skip
 */
export async function handleActionSaveDialog(ctx: ActionSaveContext): Promise<boolean> {
  const { actor, effect, details, owner } = ctx;
  const { saveDC, saveAbility, saveMagic, rollMode, rollTypeString } = details;

  if (!owner?.active) {
    error(`No active owner to request overtime save for ${actor.name} ${effect.name}`);
    return false;
  }

  // Build SaveDetails with ALL abilities — doRollAbility/setupChoiceDialog handles the choice UI
  const saveDetails: SaveDetails = {
    actorUuid: actor.uuid ?? "",
    advantage: undefined,
    disadvantage: undefined,
    modifierTracker: undefined,
    isFriendly: false,
    isMagicSave: saveMagic,
    isConcentrationCheck: false,
    rollDC: saveDC,
    saveItemUuid: "",
    workflowId: "",
    itemCardUuid: "",
    workflowOptions: {},
    rollType: rollTypeString,
    rollAbilities: rollTypeString !== "skill" ? saveAbility : [],
    rollSkills: rollTypeString === "skill" ? saveAbility : [],
    rollTools: [],
    itemId: "",
  };

  // A roll request the player answers by confirming the action, then rolling on their client (its deadline, the GM
  // answering from the player list); nothing on a time-out, a decline or a disconnect (the action wasn't taken). The
  // GM's own creature: its confirm dialog here
  const displayOptions = { fastForward: false, chatMessage: true, showTargetDC: true, rollMode };
  const ask: PlayerAsk = { effectName: effect.name ?? "", displayOptions: { rollMode } };
  const request: RollRequest = {
    id: foundry.utils.randomID(), kind: rollTypeString,
    choices: rollTypeString === "skill" ? { skills: saveAbility } : rollTypeString === "tool" ? { tools: saveAbility } : { abilities: saveAbility },
    dc: saveDC, showDC: true, messageMode: toMessageMode(rollMode) as RollRequest["messageMode"],
    timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000,
    cause: { label: `${actor.name}: ${effect.name}`, effectUuid: effect.uuid ?? undefined },
    tags: { magic: saveMagic, action: true },
    targets: [rollTargetFor(actor, owner.isSelf ? {} : { player: owner, adapter: MIDI_ROLL_ADAPTERS.player }, "normal", { ask })]
  };
  const [result] = await rollRequest(request, {
    autoRoll: async () => (await rollActionSaveHere({ actorUuid: actor.uuid ?? "", effectName: effect.name ?? "", saveDetails, displayOptions }) ?? null) as Roll[] | Roll | null
  });
  foundry.utils.setProperty(effect, `flags.${MODULE_ID}.actionSaveSuccess`, result?.success === true);
  return true;
}

/**
 * Handle actionSave="roll" response - process player's save roll
 * @returns effect.id if processing should stop, null to continue to next effect
 */
export async function handleActionSaveRollResponse(
  ctx: ActionSaveContext,
  options: { saveToUse?: any; rollFlags?: any },
  rollType: string[]
): Promise<string | null | undefined> {
  const { actor, effect, details } = ctx;
  const { saveAbility, saveDC } = details;

  if (!options.rollFlags) return effect.id;
  if (options.rollFlags.type === "ability") options.rollFlags.type = "check";
  const rolled = options.rollFlags.type === "skill" ? options.rollFlags.skillId
    : options.rollFlags.type === "tool" ? options.rollFlags.toolId : options.rollFlags.ability;
  if (!rollType.includes(options.rollFlags.type) || !saveAbility.includes(rolled)) {
    return null; // continue to next effect
  }

  const saveTotal = options.saveToUse?.total;
  const success = !!options.saveToUse?.options?.success || (typeof saveTotal === "number"
    && saveSucceeded({ total: saveTotal, dc: saveDC, critical: !!options.saveToUse?.isCritical, fumble: !!options.saveToUse?.isFumble, actor }));
  if (success !== undefined) {
    const chatCardUuids = effect.getFlag(MODULE_ID, "overtimeChatCardUuids");
    for (let chatcardUuid of chatCardUuids ?? []) {
      const chatCard = fromUuidSync(chatcardUuid) as ChatMessage.Implementation | undefined;
      await chatCard?.delete();
    }
  }

  if (success) {
    await expireEffects(actor, [effect], { "expiry-reason": "midi-qol:overTime:actionSave" });
    return effect.id;
  } else {
    await effect.setFlag(MODULE_ID, "actionSaveSuccess", false);
  }
  return effect.id;
}

/**
 * Handle actionSave="roll" request - create roll request chat cards
 * @returns effect.id if processing should stop, undefined to continue
 */
export async function handleActionSaveRollRequest(ctx: ActionSaveContext, changeTurnEnd: boolean): Promise<string | null | undefined> {
  const { actor, effect, details, owner, messageFlavor } = ctx;
  const { saveAbility, saveDC, rollMode, label, rollTypeString } = details;
  // A save just rolled from the last card may have ended the effect (handleActionSaveRollResponse): nothing to ask for
  const ended = () => !effect.id || !effect.parent?.effects.has(effect.id) || (!!effect.uuid && endingEffects.has(effect.uuid));
  if (ended()) return effect.id;

  const MessageClass = getDocumentClass("ChatMessage");
  const chatCardUuids: string[] = [];
  let whisper = ChatMessage.getWhisperRecipients(owner?.name ?? "");
  if (owner?.isGM) whisper = ChatMessage.getWhisperRecipients("GM");
  // A dnd5e 6 prompt message: not broadcast, so its buttons roll for the message's actor. The flags tell midi's
  // roll wrappers which over-time effect the roll answers.
  // A skill or tool button needs its ability as well, as dnd5e's own request buttons have.
  const buttons = saveAbility.map(id => ({
    type: rollTypeString, format: "long", visibility: "all", dc: Number(saveDC),
    ...(rollTypeString === "skill" ? { skill: id, ability: GameSystemConfig.skills[id]?.ability }
      : rollTypeString === "tool" ? { tool: id, ability: GameSystemConfig.tools[id]?.ability } : { ability: id })
  }));
  const chatCard = await MessageClass.create<ChatMessage.CreateData>({
    whisper: whisper.map(u => u.id ?? ""),
    flavor: `Action: ${label ?? effect.name} ${i18n(messageFlavor[details.rollType])}`,
    speaker: speakerFor({ actor }),
    // @ts-expect-error no dnd5e-types
    type: "prompt", system: { broadcast: false, buttons },
    flags: { [MODULE_ID]: { overtimeActorUuid: actor.uuid ?? undefined, overtimeRollMode: rollMode } }
  });
  if (chatCard) chatCardUuids.push(chatCard.uuid);
  if (ended()) {
    await chatCard?.delete();
    return effect.id;
  }

  foundry.utils.setProperty(effect, `flags.${MODULE_ID}.actionSaveSuccess`, undefined);
  await effect.setFlag(MODULE_ID, "overtimeChatCardUuids", chatCardUuids);
  await effect.setFlag(MODULE_ID, "actionSaveSuccess", undefined);

  if (changeTurnEnd) return effect.id;
  return undefined;
}

/** Parameters for building overtime item data */
interface OvertimeItemBuildContext {
  actor: Actor.Implementation;
  /** The card's image and chat description (an effect's tick: the effect's) */
  img?: string | null;
  description?: string;
  details: OvertimeDetails;
  label: string;
  isPermanent: boolean;
}

/**
 * Build item and activity data for overtime effect execution
 * @returns Object containing itemData and activityData ready for item creation
 */
export async function buildOvertimeItemData(ctx: OvertimeItemBuildContext): Promise<{ itemData: any; activityData: any }> {
  const { actor, details, label, isPermanent } = ctx;
  const { damageRoll, damageType, damageBeforeSave, saveMagic, itemName, chatFlavor, saveDamage } = details;

  // Initialize item data, optionally from existing item
  let itemData: any = {};
  itemData.img = "icons/svg/aura.svg";
  if (typeof itemName === "string") {
    let theItem = await fromUuid(itemName) as Item.Implementation | undefined;
    if (!theItem && itemName.startsWith("Actor.")) {
      const localName = itemName.replace("Actor.", "");
      theItem = actor.items.getName(localName);
    }
    if (!theItem) {
      theItem = game.items?.getName(itemName);
    }
    if (theItem) itemData = theItem.toObject();
  }

  // No name or image of its own: the card shows the activity type's, not the item's twice.
  let activityData: any = {
    id: "overtime",
    type: "damage"
  };
  if (damageRoll) {
    activityData.damage = {
      parts: [{
        custom: {
          enabled: true,
          formula: damageRoll,
        },
        types: [damageType]
      }]
    };
  }

  if (ctx.img) itemData.img = ctx.img;
  foundry.utils.setProperty(itemData, "target.affects.type", "self");
  itemData.type = "feat";
  foundry.utils.setProperty(itemData, "system.type.value", "feat");
  foundry.utils.setProperty(itemData, `flags.${MODULE_ID}.noProvokeReaction`, true);
  if (saveMagic) {
    itemData.type = "spell";
    foundry.utils.setProperty(itemData, "system.preparation", { mode: "atwill" });
  }

  if (!isPermanent) {
    const rollActivityData = buildRollActivityData(details);
    Object.assign(activityData, rollActivityData);
  }

  if (activityData.damage) {
    if (damageBeforeSave || saveDamage === "fulldamage") {
      activityData.damage.onSave = "full";
    } else if (saveDamage === "halfdamage") {
      activityData.damage.onSave = "half";
    } else {
      activityData.damage.onSave = "none";
    }
  }

  itemData.name = label;
  activityData.description = { chat: chatFlavor };
  foundry.utils.setProperty(itemData, "system.description.chat", ctx.description ?? "");
  itemData._id = foundry.utils.randomID();

  return { itemData, activityData };
}

/** Effect stack count - flags.dae.stacks, or EffectCounter's per-token counter when present. */
export function getEffectStackCount(effect: ActiveEffect.Implementation | undefined, token?: TokenOrDocument): number {
  if (!effect) return 1;
  let stacks = (effect.flags?.dae as any)?.stacks ?? 1;
  if (globalThis.EffectCounter && token) {
    const counter = globalThis.EffectCounter.findCounter(tokenFor(token), effect.img ?? (effect as any).icon);
    if (counter) stacks = counter.getValue();
  }
  return Number(stacks) || 1;
}

const OVERTIME_KEYS = new Set(["actionSave", "allowIncapacitated", "applyCondition", "autoRollAttack", "autoRollDamage",
  "chatFlavor", "condition", "damageBeforeSave", "damageRoll", "damageType", "failCount", "fastForwardAttack",
  "fastForwardDamage", "itemName", "killAnim", "label", "macro", "name", "removeCondition", "rollMode", "rollType",
  "saveAbility", "saveCount", "saveDamage", "saveDC", "saveMagic", "turn"]);
const warnedOvertimeSpecs = new Set<string>();

/**
 * Split an OverTime spec into its raw fields. A field is `key=` at the start or straight after a "," or "#"; its value
 * runs to the next such field, so commas and "#" inside formulas, conditions and text stay in the value. A value that
 * starts with a quote runs to the matching quote.
 * @param spec an OverTime change's value, e.g. `turn=end, saveAbility=con, saveDC=15`
 */
export function splitOvertimeSpec(spec: string): Record<string, string> {
  const fields: Record<string, string> = {};
  const keyAt = /\s*([A-Za-z][A-Za-z0-9_]*)\s*=(?![=>])\s*/y;
  const keyFollows = (i: number) => { keyAt.lastIndex = i; return keyAt.test(spec); };
  let pos = 0;
  while (pos < spec.length && /[\s,#]/.test(spec[pos])) pos++;
  while (pos < spec.length) {
    keyAt.lastIndex = pos;
    const match = keyAt.exec(spec);
    if (!match) break;
    const start = keyAt.lastIndex;
    let scanFrom = start;
    const quote = spec[start];
    if (quote && `"'\``.includes(quote)) {
      const close = spec.indexOf(quote, start + 1);
      if (close > start) scanFrom = close + 1;
    }
    let next = spec.length;
    for (let i = scanFrom; i < spec.length; i++) {
      if ((spec[i] === "," || spec[i] === "#") && keyFollows(i + 1)) { next = i; break; }
    }
    fields[match[1]] = spec.slice(start, next).replace(/[\s,#]+$/, "").trim();
    pos = next + 1;
  }
  return fields;
}

const unquote = (value: string | undefined) => value && /^(["'`]).*\1$/s.test(value) ? value.slice(1, -1) : value;

/** An OverTime spec string parsed into OvertimeDetails */
export function parseOvertimeDetails(specString: string, rollData: Record<string, any>, effectName: string): OvertimeDetails | null {
  // A spec that is one @reference may hold several fields, so it is substituted before splitting.
  const single = /^\s*@[\w.-]+\s*$/.test(specString);
  const fields = splitOvertimeSpec(single ? replaceAtFields(specString, rollData, { blankValue: 0, maxIterations: 3 }) : specString);
  const raw: Record<string, any> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (!OVERTIME_KEYS.has(key) && !warnedOvertimeSpecs.has(specString)) {
      warnedOvertimeSpecs.add(specString);
      console.warn(`midi-qol | OverTime effect "${effectName}": unknown key "${key}" in ${specString}`);
    }
    raw[key] = replaceAtFields(value, rollData, { blankValue: 0, maxIterations: 3 });
  }

  const turn = (raw.turn === "end" ? "end" : "start") as "start" | "end";

  const saveAbilityString = raw.saveAbility ?? "";
  const saveAbility = (saveAbilityString.includes("|") ? saveAbilityString.split("|") : [saveAbilityString])
    .map((s: string) => s.trim().toLowerCase());

  const rollTypeString = raw.rollType ?? (saveAbility[0] ? "save" : "damage");
  const rollType = (rollTypeString.includes("|") ? rollTypeString.split("|") : [rollTypeString])
    .map((s: string) => s.trim().toLowerCase())[0] as "save" | "check" | "skill" | "damage";

  let saveDC = -1;
  if (raw.saveDC) {
    try {
      const dcValue = replaceAtFields(raw.saveDC, rollData, { blankValue: 0, maxIterations: 3 });
      saveDC = dcValue ? Roll.safeEval(dcValue) : -1;
    } catch (err) {
      TroubleShooter.recordError(err, `overTime effect | error evaluating saveDC ${raw.saveDC}`);
    }
  }

  let actionSave: "dialog" | "roll" | undefined = undefined;
  if (raw.actionSave) {
    if (["dialog", "roll"].includes(raw.actionSave)) {
      actionSave = raw.actionSave as "dialog" | "roll";
    } else {
      console.warn(`midi-qol | parseOvertimeDetails | invalid actionSave: ${raw.actionSave}`);
      if (!["0", "false"].includes(raw.actionSave)) {
        actionSave = "roll";
      }
    }
  }

  let saveCount: CountAction | undefined;
  let failCount: CountAction | undefined;

  if (raw.saveCount !== undefined) {
    saveCount = parseCountAction(raw.saveCount, "remove");
  }
  if (raw.failCount !== undefined) {
    failCount = parseCountAction(raw.failCount, "permanent");
  }

  // With neither count and a valid saveDC, one successful save removes the effect
  if (saveCount === undefined && failCount === undefined && saveDC > -1) {
    saveCount = { count: 1, mode: "remove", consecutive: false };
  }

  return {
    turn,
    label: (raw.name ?? raw.label ?? effectName).replace(/"/g, ""),
    rollType,
    rollTypeString,
    saveAbility,
    saveAbilityString,
    saveDC,
    saveMagic: parseBool(raw.saveMagic, false),
    damageRoll: raw.damageRoll,
    damageType: raw.damageType ?? "",
    damageBeforeSave: parseBool(raw.damageBeforeSave, false),
    saveDamage: (raw.saveDamage ?? "nodamage") as "nodamage" | "halfdamage" | "fulldamage",
    saveCount,
    failCount,
    actionSave,
    applyCondition: raw.applyCondition ?? raw.condition,
    removeCondition: raw.removeCondition,
    allowIncapacitated: parseBool(raw.allowIncapacitated, false),
    killAnim: parseBool(raw.killAnim, false),
    macro: raw.macro,
    itemName: unquote(raw.itemName),
    chatFlavor: unquote(raw.chatFlavor) ?? "",
    // Normalize a legacy stored over-time rollMode to its v14 equivalent (keeps "default"/undefined).
    rollMode: raw.rollMode ? rollModeToMessageMode(raw.rollMode) : raw.rollMode,
    fastForwardDamage: parseBool(raw.fastForwardDamage, true),
    fastForwardAttack: parseBool(raw.fastForwardAttack, true),
    autoRollAttack: parseBool(raw.autoRollAttack, true),
    autoRollDamage: parseBool(raw.autoRollDamage, true),
  };
}

/**
 * Serialize overtime form data back to a comma-separated OverTime spec string.
 * Only emits fields that differ from defaults, keeping the string concise.
 */
export function serializeOvertimeDetails(data: Record<string, any>): string {
  const parts: string[] = [];

  if (data.turn && data.turn !== "start") parts.push(`turn=${data.turn}`);
  else parts.push(`turn=start`);

  if (data.label) parts.push(`label=${data.label}`);

  if (data.rollType && data.rollType !== "save") parts.push(`rollType=${data.rollType}`);
  if (data.saveAbility) parts.push(`saveAbility=${data.saveAbility}`);
  if (data.saveDC !== undefined && data.saveDC !== "" && data.saveDC !== "-1") parts.push(`saveDC=${data.saveDC}`);
  if (data.saveMagic) parts.push(`saveMagic=true`);

  if (data.damageRoll) parts.push(`damageRoll=${data.damageRoll}`);
  if (data.damageType) parts.push(`damageType=${data.damageType}`);
  if (data.damageBeforeSave) parts.push(`damageBeforeSave=true`);
  if (data.saveDamage && data.saveDamage !== "nodamage") parts.push(`saveDamage=${data.saveDamage}`);

  if (data.saveCountEnabled && data.saveCountNum) {
    const countStr = `${data.saveCountNum}${data.saveCountConsecutive ? "c" : ""}${data.saveCountMode === "remove" ? "-" : "+"}${data.saveCountEffectSpec || ""}`;
    parts.push(`saveCount=${countStr}`);
  }
  if (data.failCountEnabled && data.failCountNum) {
    const countStr = `${data.failCountNum}${data.failCountConsecutive ? "c" : ""}${data.failCountMode === "remove" ? "-" : "+"}${data.failCountEffectSpec || ""}`;
    parts.push(`failCount=${countStr}`);
  }

  if (data.actionSave && data.actionSave !== "none") parts.push(`actionSave=${data.actionSave}`);

  if (data.applyCondition) parts.push(`applyCondition=${data.applyCondition}`);
  if (data.removeCondition) parts.push(`removeCondition=${data.removeCondition}`);

  if (data.macro) parts.push(`macro=${data.macro}`);
  if (data.itemName) parts.push(`itemName=${data.itemName}`);
  if (data.chatFlavor) parts.push(`chatFlavor=${data.chatFlavor}`);
  if (data.rollMode && data.rollMode !== "default") parts.push(`rollMode=${data.rollMode}`);
  if (!data.fastForwardDamage) parts.push(`fastForwardDamage=false`);
  if (!data.fastForwardAttack) parts.push(`fastForwardAttack=false`);
  if (!data.autoRollAttack) parts.push(`autoRollAttack=false`);
  if (!data.autoRollDamage) parts.push(`autoRollDamage=false`);
  if (data.allowIncapacitated) parts.push(`allowIncapacitated=true`);
  if (data.killAnim) parts.push(`killAnim=true`);

  return parts.join(", ");
}

/**
 * Build activity data for save/check/skill rolls
 */
export function buildRollActivityData(details: OvertimeDetails): Record<string, any> {
  const { rollType, saveAbility, saveDC } = details;
  const activityData: Record<string, any> = {};

  if (rollType === "save" && saveAbility[0] && saveDC > -1) {
    activityData.type = "save";
    activityData.save = {
      ability: saveAbility,
      dc: { calculation: "", formula: String(saveDC) }
    };
    // Note: saveMagic is handled separately (affects magic resistance, not DC calculation)
  } else if (rollType === "check" && saveAbility[0] && saveDC > -1) {
    activityData.type = "check";
    activityData.check = {
      ability: saveAbility[0],
      dc: { calculation: "", formula: String(saveDC) }
    };
  } else if (rollType === "skill" && saveAbility[0] && saveDC > -1) {
    activityData.type = "check";
    activityData.check = {
      associated: saveAbility,
      dc: { calculation: "", formula: String(saveDC) }
    };
  }

  return activityData;
}

export async function overTimeRemoveConditionMet(removeCondition: string, rollData: any): Promise<boolean> {
  const value = replaceAtFields(removeCondition, rollData, { blankValue: 0, maxIterations: 3 });
  try {
    return !!await evalCondition(value, rollData, { errorReturn: true, async: true });
  } catch (err) {
    const message = `midi-qol | gmOverTimeEffect | error when evaluating overtime remove condition ${value} - assuming true`;
    TroubleShooter.recordError(err, message);
    console.warn(message, err);
    return true;
  }
}

/** One effect's over-time entries at its turn start or end, or answering an action save's roll (doOverTimeEffect) */
export async function gmOverTimeEffect(actor: Actor.Implementation, effect: ActiveEffect.Implementation, startTurn: boolean = true, options: any = {}) {
  const eventId = options?.isActionSave ? "overtime.actionRoll" : startTurn ? "turnStart" : "turnEnd";
  // Its turn (or its action save): the bearer is the target
  const target = tokenFor(actor) ?? undefined;
  await runEvent(eventId, { actor, ...(target ? { target } : {}), only: effect.uuid ?? undefined, ...(options?.isActionSave ? { event: { roll: options.saveToUse, rollFlags: options.rollFlags } } : {}) });
  return effect.id;
}

/**
 * A combatant's OverTime and ActivityOverTime effects at the start or end of its turn, driven by core's turn events,
 * which name the combatant rather than a position in the (possibly re-sorted) turn order.
 */
export async function processTurnOverTime(combat: Combat.Implementation, combatant: Combatant.Implementation, startTurn: boolean, turnOf?: { round: number, turn: number }) {
  // Core also fires turn events when a re-sort changes who holds the current turn; no turn has passed.
  if (combat.previous?.round === combat.current.round && combat.previous?.turn === combat.current.turn) return;
  const actor = combatant?.actor;
  if (!actor) return;
  if (startTurn) removeActionUsed(actor);
  // The bearer's OverTime and ActivityOverTime entries
  // Whose turn it is: the target
  const target = combatant.token ?? tokenFor(actor) ?? undefined;
  await runEvent(startTurn ? "turnStart" : "turnEnd", { actor, combat, ...(turnOf ? { turnOf } : {}), ...(target ? { target: target as TokenDocument.Implementation } : {}) });
}
/**
 * Use an activity and wait for midi's workflow to finish (abort, clean-up, or a 90 s timeout). Runs on the client of
 * `midiOptions.asUser` when that is another user, else here; the targets are `midiOptions.targetsToUse` and `targetUuids`,
 * else the user's (or the actor's token for a self-targeted activity).
 * @param activityRef the activity, or its uuid
 * @param usage dnd5e's use configuration, with midi's `midiOptions`
 * @param dialog dnd5e's dialog configuration
 * @param message dnd5e's message configuration
 * @returns the finished workflow; undefined when the use was not made, failed, timed out or ran no midi workflow
 */
export async function completeActivityUse(activityRef: Activity | string | undefined,
  usage: ActivityUseConfiguration = {},
  dialog: RollDialogConfig = {},
  message: RollMessageConfig = {}
): Promise<Workflow | undefined> {
  activityRef = foundry.utils.deepClone(activityRef);
  // The caller's objects are left as they were: the use's targets, sequence and dnd5e's defaults go in copies, so options
  // reused for another call don't carry this use's (deepClone copies plain objects; documents, Sets and events are kept)
  usage = foundry.utils.deepClone(usage);
  dialog = foundry.utils.deepClone(dialog);
  message = foundry.utils.deepClone(message);
  usage.midiOptions ??= {};
  // The union of targetsToUse and targetUuids, by document: a token on another level or scene has no canvas token but is a target
  let targetsToUse = new TokenDocumentSet();
  const addTarget = (ref: unknown) => {
    const entity = typeof ref === "string" ? fromUuidSync(ref, { strict: false }) : ref;
    if (entity instanceof TokenDocument || entity instanceof foundry.canvas.placeables.Token) targetsToUse.add(entity as TokenOrDocument);
    else {
      const token = tokenOf(tokenFor(entity as Actor.Implementation | null));
      if (token) targetsToUse.add(token);
    }
  };
  if (usage.midiOptions.targetsToUse && !(usage.midiOptions.targetsToUse instanceof Set)) {
    error("completeActivityUse | targetsToUse is not a Set");
  } else if (usage.midiOptions.targetsToUse) {
    const given = usage.midiOptions.targetsToUse;
    for (const target of given instanceof TokenDocumentSet ? given.documents : given) addTarget(target);
  }
  for (const targetUuid of usage.midiOptions.targetUuids ?? []) addTarget(targetUuid);
  const activity = (typeof activityRef === "string") ? fromUuidSync(activityRef) as Activity | undefined : activityRef;
  if (!activity) return;
  const asUser = useAsUser(usage.midiOptions);
  foundry.utils.setProperty(usage, "midiOptions.workflowOptions.forceCompletion", true);
  let localRoll = asUser?.id === game.user?.id;
  if (localRoll) {
    return await new Promise((resolve) => {
      const maxWait = 90; // seconds
      // The use's targets travel with the use; the player's targets are left alone
      if (game.user && memberCount(targetsToUse) === 0 && activityTargetsSelf(activity)) {
        const selfTarget = tokenOf(tokenFor(activity.item.actor));
        if (selfTarget) targetsToUse = new TokenDocumentSet([selfTarget]);
      } else if (memberCount(targetsToUse) === 0 && !usage.midiOptions!.ignoreUserTargets) {
        targetsToUse = new TokenDocumentSet(game.user?.targets);
      }

      usage.sequenceId = foundry.utils.randomID();
      // The use started here, known by its sequence id: over when it is aborted or has cleaned up (its points), or at the timeout
      let timeoutId: ReturnType<typeof setTimeout> | undefined;
      const waiting: (() => void)[] = [];
      const cleanupAndResolve = (result: any, source?: string) => {
        if (timeoutId !== undefined) { clearTimeout(timeoutId); timeoutId = undefined; }
        for (const stop of waiting.splice(0)) stop();
        if (source && debugEnabled > 0) warn(`completeActivityUse ${source}: ${activity?.item?.name}`);
        resolve(result);
      };
      const wait = ++useWaits;
      for (const [point, source] of [["use.preAbort", "preAbort"], ["use.postCleanup", "postCleanup"]] as const)
        waiting.push(intercept<UsePoint>(point, `midi-qol.completeUse.${wait}.${source}`, ({ workflow }) => {
          if (workflow.sequenceId !== usage.sequenceId) return;
          // Cleaned up: resolved once the run has ended and its card is written, so the caller reads the finished card
          if (source === "postCleanup") void workflow.whenRunEnds().then(() => cleanupAndResolve(workflow, source));
          else cleanupAndResolve(workflow, source);
        }));
      timeoutId = setTimeout(() => {
        cleanupAndResolve(undefined, "timeout");
      }, maxWait * 1000);
      // Documents in a plain Set, so targets with no canvas token survive the use's config being copied
      usage.midiOptions!.targetsToUse = new Set(targetsToUse.documents);
      const isMidiActivity = !!(activity as { isMidiActivity?: boolean }).isMidiActivity;
      // Another module's activity reads the user's targets, not midi's options.
      if (!isMidiActivity) updateUserTargets(targetsToUse.documents.map(t => t.id!));
      // @ts-expect-error no dnd5e-types
      activity.use(usage, dialog, message).then(result => {
        // An activity midi doesn't wrap (e.g. dnd5e's order) runs no workflow, so no hook will resolve it.
        if (!result || !isMidiActivity) {
          cleanupAndResolve(undefined);
        }
      }).catch(err => {
        TroubleShooter.recordError(err, "completeActivityUse | activity.use failed");
        cleanupAndResolve(undefined, "error");
      });
    });
  } else {
    const newUsage = foundry.utils.deepClone(usage) as unknown as { sequenceId?: string; workflow?: Workflow; midiOptions: SerializedMidiOptions };
    newUsage.midiOptions ??= {};
    newUsage.midiOptions.targetsToUse = targetsToUse.uuids;
    if (usage.midiOptions.rollAs) newUsage.midiOptions.rollAs = usage.midiOptions.rollAs.uuid ?? undefined;
    // By id: a User given as a document doesn't survive being sent
    if (asUser) newUsage.midiOptions.asUser = asUser.id;
    const data = {
      activityUuid: activity.uuid,
      actorUuid: activity.item.parent?.uuid,
      usage: newUsage,
      dialog,
      message
    }
    if (asUser)
      return restoreWorkflowTokenSets(await queryUser(asUser, "completeActivityUse", data));
    else
      return restoreWorkflowTokenSets(await unTimedExecuteAsGM("completeActivityUse", data));
  }
}

const WORKFLOW_TOKEN_SETS = {
  targets: "targetUuids", hitTargets: "hitTargetUuids", hitTargetsEC: "hitTargetUuidsEC", saves: "saveUuids",
  failedSaves: "failedSaveUuids", criticalSaves: "criticalSaveUuids", fumbleSaves: "fumbleSaveUuids",
  superSavers: "superSaverUuids", semiSuperSavers: "semiSuperSaverUuids"
} as const;

/**
 * Workflow macro data that crossed a socket carries its token sets as uuid arrays; give it back the workflow's
 * token sets (targets, hitTargets, failedSaves, ...). Other values pass through.
 * @param data what the socket returned; a plain object is changed in place
 */
export function restoreWorkflowTokenSets<T>(data: T): T {
  if (foundry.utils.getType(data) !== "Object") return data;
  const record = data as Record<string, unknown>;
  for (const [field, uuidField] of Object.entries(WORKFLOW_TOKEN_SETS)) {
    const uuids = record[uuidField];
    if (!Array.isArray(uuids)) continue;
    record[field] = new TokenDocumentSet(uuids);
  }
  return data;
}

export type MidiOptions = {
  activityId?: string;
  /** Why this use asks for target confirmation, shown in the dialog (TargetConfirmationOptions.targetConfirmationReason) */
  targetConfirmationReason?: string;
  /** Rolled for a player by someone who can't act for them (a player, with no GM connected): no optional-bonus prompts */
  unattended?: boolean;
  /** A save asked through the request core: its roll is the one that claims the request */
  requestClaim?: string;
  /** The mode picked in the hub's inbox for a requested roll: applied as dnd5e's dialog applies its button */
  inboxMode?: "normal" | "advantage" | "disadvantage";
  cardNote?: SaveDetails["cardNote"];
  activityIdentifier?: string;
  advantage?: boolean;
  asUser?: User.Implementation | string;
  chatMessage?: boolean;
  checkGMstatus?: boolean;
  configureDialog?: boolean;
  critical?: number;
  disadvantage?: boolean;
  event?: AugmentedEvent;
  fastForward?: boolean;
  fastForwardAttack?: boolean;
  fastForwardDamage?: boolean;
  fastForwardSet?: boolean;
  fumble?: boolean | number;
  recomputeAdvantage?: boolean;
  ignoreUserTargets?: boolean;
  /** An area activity's template placed here, no placement asked (the use runs as a trap's): its targets are those inside */
  templateLocation?: { x: number, y: number, direction?: number, removeDelay?: number, centred?: boolean };
  isConcentrationCheck?: boolean;
  isCritical?: boolean;
  isDummy?: boolean;
  isFumble?: boolean;
  isMagicSave?: boolean;
  /** Taken from a reaction prompt: the creature's reaction */
  isReaction?: boolean;
  isTriggered?: boolean;
  /** The triggering use's facts (Workflow#triggerFacts), read by the triggered use's formulas as @trigger */
  trigger?: TriggerFacts;
  item?: Item.Implementation;
  itemCardUuid?: string;
  itemUuid?: string;
  noUseWarning?: boolean;
  parts?: string[];
  powerLevel?: number;
  proceedChecks?: {
    // Whether to classify the use as an attack of opportunity; defaults to checkReaction.
    checkAoO?: boolean;
    checkBonusAction?: boolean;
    checkReaction?: boolean;
    none?: boolean;
  };
  rollAs?: Actor.Implementation | null;
  rollOptions?: WorkflowRollOptions;
  saveItem?: Item.Implementation;
  saveItemUuid?: string;
  saveActivityUuid?: string;
  /** A save or check a rule makes: the uuid of the effect whose rule asked for it (roll.preRoll's event.against) */
  against?: string;
  /** A failed save's bonuses are asked later, with its saveFailed reactions (not in the roll) */
  failBonusesWithReactions?: boolean;
  simulate?: boolean;
  // grantsActor/grantsToken: The opposing entity that grants advantage/disadvantage.
  // For attacks: the defender (target). For saves/checks: the caster (workflow.actor).
  // Falls back to the actor themselves when there is no opposing entity.
  grantsActor?: Actor.Implementation;
  grantsToken?: TokenOrDocument;
  spellLevel?: number;
  target?: number;
  targets?: Set<TokenOrDocument>;
  targetsToUse?: Set<TokenOrDocument>;
  targetUuids?: string[];
  triggeredActivity?: boolean;
  addOptionalBonuses?: boolean;
  updateWorkflow?: boolean;
  workflow?: Workflow;
  workflowId?: string;
  workflowOptions?: WorkflowOptions;
  /** Multiple abilities available for a save/check (e.g., ["str", "dex"]) */
  rollAbilities?: string[];
  /** Multiple skills available for a skill check (e.g., ["ath", "acr"]) */
  rollSkills?: string[];
  /** Multiple tools available for a tool check (e.g., ["thief", "smith"]) */
  rollTools?: string[];
  /** Pre-computed advantage per choice; a roll is one type, so one map serves abilities, skills or tools */
  advantageByChoice?: Record<string, PreComputedAdvantageData>;
};
type SerializedMidiOptions = Omit<MidiOptions, "targetsToUse" | "rollAs" | "asUser"> & {
  targetsToUse?: string[];
  rollAs?: string;
  asUser?: string | null;
}

/**
 * Whose client a use runs on (midiOptions.asUser): the user asked for; when they aren't connected and checkGMstatus
 * is set (and this user isn't a GM), an active GM; else this user.
 */
function useAsUser(midiOptions: MidiOptions): User.Implementation | null | undefined {
  let asUser: User.Implementation | undefined | null = (typeof midiOptions.asUser === "string") ? game.users?.get(midiOptions.asUser) : midiOptions.asUser;
  if (!asUser?.active && (midiOptions.checkGMstatus && !game.user?.isGM)) asUser = preferredActiveGM();
  return asUser ?? game.user;
}

/**
 * Use an item as `completeActivityUse` does, choosing its activity: `midiOptions.activityId` or `activityIdentifier`,
 * else the only usable one, else the user picks. An item with no usable activity just shows its card.
 * @param itemRef the item, or its uuid
 * @param config dnd5e's use configuration with `midiOptions`; `chooseActivity`: passed to the activity choice dialog
 * @param dialog dnd5e's dialog configuration
 * @param message dnd5e's message configuration
 * @returns the finished workflow, the item card when it has no usable activity, or undefined
 */
export async function completeItemUse(itemRef: Item.Implementation | string, config: ActivityUseConfiguration & { legacy?: boolean, chooseActivity?: boolean } = {}, dialog: RollDialogConfig = {}, message: RollMessageConfig = {}) {
  const item = (typeof itemRef === "string") ? (await fromUuid(itemRef) as Item.Implementation | undefined) : itemRef;
  const { legacy, chooseActivity, ...activityConfig } = config;
  if (legacy) {
    error("completeItemUse | legacy rolls are no longer supported");
    return;
  }
  if (!(item instanceof CONFIG.Item.documentClass)) {
    error("completeItemUse only works for items", item);
    return;
  }
  const { activityId, activityIdentifier } = config.midiOptions ?? {};
  if (activityId || activityIdentifier) {
    // @ts-expect-error no dnd5e-types
    const selected: Activity = item.system.activities.find(a => a.id === activityId || a.identifier === activityIdentifier)
    if (selected) return completeActivityUse(selected, activityConfig, dialog, message);
  }
  // A use for another user (asUser) is theirs from the start: the whole item use goes to their client, where its
  // activity is chosen. An item only this client has (not the actor's or the world's own) can't be found there: its
  // activity is chosen here and that activity's use is sent.
  const midiOptions = config.midiOptions ?? {};
  const asUser = useAsUser(midiOptions);
  const stored = item.isEmbedded ? item.parent?.items.get(item.id ?? "") : game.items?.get(item.id ?? "");
  if (asUser && asUser.id !== game.user?.id && stored === item) {
    const targets = new TokenDocumentSet();
    const given = midiOptions.targetsToUse;
    if (given) for (const target of given instanceof TokenDocumentSet ? given.documents : given) targets.add(target);
    const remote = foundry.utils.deepClone({ ...config, midiOptions }) as unknown as { midiOptions: SerializedMidiOptions };
    if (given) remote.midiOptions.targetsToUse = targets.uuids;
    if (midiOptions.rollAs) remote.midiOptions.rollAs = midiOptions.rollAs.uuid ?? undefined;
    remote.midiOptions.asUser = asUser.id;
    return restoreWorkflowTokenSets(await queryUser(asUser, "completeItemUseAs", { itemUuid: item.uuid, config: remote, dialog, message }));
  }
  // Usable activities: no riders, automationOnly, or failed canUse
  // @ts-expect-error no dnd5e-types
  const activities = item.system.activities?.filter(a =>
    a.canUse !== false &&
    !a.isRider &&
    !a.midiProperties?.automationOnly
  );
  if (activities.length === 0) {
    //@ts-expect-error no dnd5e-types
    return item.displayCard(message);
  }
  // Apply the module prune hook (midi-qol.itemUseActivitySelect) before deciding: create() skips the
  // dialog for a single survivor and returns null (skip the roll) if modules removed them all.
  const activity = await MidiActivityChoiceDialog.create(item, { chooseActivity });
  if (activity) return completeActivityUse(activity, activityConfig, dialog, message);
  return undefined;
}

export function untargetAllTokens(combat: Combat.Implementation) {
  let prevTurn = (combat.current.turn ?? 0) - 1;
  if (prevTurn === -1)
    prevTurn = combat.turns.length - 1;

  const previous = combat.turns[prevTurn];
  if ((game.user?.isGM && ["allGM", "all"].includes(autoRemoveTargets)) || (autoRemoveTargets === "all" && canvas.tokens?.controlled.find(t => t.id === previous.token?.id))) {
    game.user?.targets.forEach((t: Token) => {
      t.setTarget(false, { releaseOthers: false });
    });
  }
}

/**
 * The actor's vitality item (a feature whose uses are the vitality pool), if any
 * @param actor the actor whose items are searched; none gives undefined
 */
/** A vitality item's uses: its maximum, what is spent, what is left (none: zeros) */
export function vitalityUses(item: Item.Implementation | null | undefined): { max: number, spent: number, value: number } {
  const uses = (item?.system as { uses?: { max?: number | string | null, spent?: number, value?: number } } | undefined)?.uses;
  return { max: Number(uses?.max) || 0, spent: Number(uses?.spent ?? 0), value: Number(uses?.value ?? 0) };
}

export function getVitalityItem(actor: Actor.Implementation | null | undefined): Item.Implementation | undefined {
  if (!actor) return undefined;
  const itemName = vitalityItemName();
  if (!itemName) return undefined;
  return actor.items.getName(itemName) ?? undefined;
}

/**
 * The actor's current vitality; undefined without a vitality item
 * @param actor the actor whose vitality is read; none gives undefined
 */
export function getVitalityValue(actor: Actor.Implementation | null | undefined): number | undefined {
  if (!actor) return undefined;

  const vitalityItem = getVitalityItem(actor);
  if (vitalityItem) return vitalityUses(vitalityItem).value;

  return undefined;
}

/**
 * The actor's maximum vitality; undefined without a vitality item
 * @param actor the actor whose vitality is read; none gives undefined
 */
export function getVitalityMax(actor: Actor.Implementation | null | undefined): number | undefined {
  if (!actor) return undefined;

  const vitalityItem = getVitalityItem(actor);
  if (vitalityItem) return vitalityUses(vitalityItem).max;

  return undefined;
}

/**
 * Whether the actor has a vitality item
 * @param actor the actor to check; none gives false
 */
export function hasVitalitySystem(actor: Actor.Implementation | null | undefined): boolean {
  if (!actor) return false;
  return !!getVitalityItem(actor);
}

export function checkDefeated(actorRef: Actor.Implementation | TokenOrDocument | string): 0 | 1 {
  const actor = getActor(actorRef);
  if (!actor) return 0;

  return hasCondition(actor, CONFIG.specialStatusEffects.DEFEATED)
    || hasCondition(actor, configSettings.midiDeadCondition);
}

/**
 * Why the actor can't act: "dead" at 0 hit points (or vitality), else its unconscious, dead or incapacitating condition;
 * false when none applies or the actor is immune to incapacitated.
 * @param actorRef the actor, its token, or a uuid
 * @param logResult log the reason found to the console
 * @param warning show the reason found as a notification
 */
export function checkIncapacitated(actorRef?: Actor.Implementation | TokenOrDocument | string | null, logResult: boolean = true, warning: boolean = false): string | false {
  const actor: Actor | null | undefined = getActor(actorRef);
  if (!actor) return false;
  let status: string | false = false;
  // @ts-expect-error no dnd5e-types
  if (actor.system.traits?.ci?.value?.has("incapacitated")) return false;

  // Out of hit points (or vitality): the lifeState service
  if (lifeIsDown(actor as Actor.Implementation)) status = "dead";

  if (configSettings.midiUnconsciousCondition && hasCondition(actor, configSettings.midiUnconsciousCondition)) {
    status = configSettings.midiUnconsciousCondition;
  }
  if (configSettings.midiDeadCondition && hasCondition(actor, configSettings.midiDeadCondition)) {
    status = configSettings.midiDeadCondition;
  }
  const incapCondition = (globalThis.MidiQOL.incapacitatedConditions ?? ["incapacitated"]).find(cond => hasCondition(actor, cond));
  if (incapCondition) {
    status = incapCondition;
  }
  if (status) logIncapacitatedCheckResult(actor.name ?? "unknown", status, logResult, warning);
  return status;
}

export function logIncapacitatedCheckResult(actorName: string, status: string, logResult: boolean = true, warning: boolean = false) {
  const displayString = status === "incapacitated" ? `${actorName} is ${getStatusName(status)}` : `${actorName} is ${getStatusName(status)} and therefore ${getStatusName("incapacitated")}`;
  if (logResult) log(displayString);
  if (warning) ui.notifications?.warn(displayString);
}

/**
 * Whether two tokens are within a distance of each other, as `getDistance` measures it; false when walls block or they can't be measured.
 * @param t1 the token measured from
 * @param t2 the token measured to
 * @param distance the greatest distance that passes, in scene units
 * @param options `wallsBlock`: fail when walls block; `includeCover`: include cover calculations
 */
export function checkDistance(t1: any, t2: any, distance: number, options: { wallsBlock?: boolean, includeCover?: boolean } = { wallsBlock: false, includeCover: true }): boolean {
  const { wallsBlock = false, includeCover = true } = options;
  const dist = getDistance(t1, t2, { wallsBlock, includeCover });
  return 0 <= dist && dist <= distance;
}

// Perimeter distances: between token shapes (rectangle, hex, circle, ellipse), not grid square centres.

/** A token's shape (token.getShape()) as a PIXI.Polygon in world coordinates */
export function getTokenPerimeterPolygon(token: Token): PIXI.Polygon {
  const shape = token.getShape();
  const { x, y } = token.document;

  let polygon: PIXI.Polygon;
  if (shape instanceof PIXI.Polygon) {
    polygon = shape;
  } else if (shape instanceof PIXI.Circle) {
    polygon = shape.toPolygon();
  } else if (shape instanceof PIXI.Ellipse) {
    polygon = ellipseToPolygon(shape);
  } else {
    // PIXI.Rectangle — Foundry extends with toPolygon()
    polygon = (shape as any).toPolygon();
  }

  // Translate from local (origin 0,0) to world coordinates
  const pts = polygon.points;
  const worldPts: number[] = new Array(pts.length);
  for (let i = 0; i < pts.length; i += 2) {
    worldPts[i] = pts[i] + x;
    worldPts[i + 1] = pts[i + 1] + y;
  }
  return new PIXI.Polygon(worldPts);
}

/**
 * Approximate a PIXI.Ellipse as a PIXI.Polygon.
 * Foundry provides toPolygon() for Circle and Rectangle but not Ellipse.
 */
function ellipseToPolygon(ellipse: PIXI.Ellipse, segments: number = 24): PIXI.Polygon {
  const pts: number[] = [];
  // PIXI.Ellipse stores half-widths in .width and .height properties
  for (let i = 0; i < segments; i++) {
    const angle = (2 * Math.PI * i) / segments;
    pts.push(ellipse.x + ellipse.width * Math.cos(angle));
    pts.push(ellipse.y + ellipse.height * Math.sin(angle));
  }
  return new PIXI.Polygon(pts);
}

/** The closest point on a polygon's perimeter (world coordinates, closed or open) to (px, py) */
export function closestPointOnPerimeter(polygon: PIXI.Polygon, px: number, py: number): { x: number, y: number } {
  const pts = polygon.points;
  const numPts = pts.length;
  if (numPts < 4) return { x: px, y: py };

  const c = { x: px, y: py };
  let bestDistSq = Infinity;
  let best = { x: px, y: py };

  for (let i = 0; i < numPts; i += 2) {
    const ni = (i + 2) % numPts;
    const a = { x: pts[i], y: pts[i + 1] };
    const b = { x: pts[ni], y: pts[ni + 1] };
    // Skip degenerate zero-length edges
    if (a.x === b.x && a.y === b.y) continue;
    const closest = foundry.utils.closestPointToSegment(c, a, b);
    const dx = closest.x - px;
    const dy = closest.y - py;
    const distSq = dx * dx + dy * dy;
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      best = closest;
    }
  }
  return best;
}

/** The closest points on two polygons' perimeters (world coordinates) */
export function closestPerimeterPoints(poly1: PIXI.Polygon, poly2: PIXI.Polygon): { p1: { x: number, y: number }, p2: { x: number, y: number } } {
  // Quick overlap check using bounding boxes
  const b1 = poly1.getBounds();
  const b2 = poly2.getBounds();
  const overlapX = b1.left < b2.right && b1.right > b2.left;
  const overlapY = b1.top < b2.bottom && b1.bottom > b2.top;

  if (overlapX && overlapY) {
    // Bounding boxes overlap — check if polygons actually overlap
    // Use centroid containment as a fast check for convex shapes
    const c1 = polygonCentroid(poly1);
    const c2 = polygonCentroid(poly2);
    if (poly1.contains(c2.x, c2.y) || poly2.contains(c1.x, c1.y)) {
      const midX = (c1.x + c2.x) / 2;
      const midY = (c1.y + c2.y) / 2;
      return { p1: { x: midX, y: midY }, p2: { x: midX, y: midY } };
    }
  }

  // Iterative closest-point refinement (converges for convex shapes)
  const c2 = polygonCentroid(poly2);
  let p1 = closestPointOnPerimeter(poly1, c2.x, c2.y);
  let p2 = closestPointOnPerimeter(poly2, p1.x, p1.y);
  p1 = closestPointOnPerimeter(poly1, p2.x, p2.y);
  p2 = closestPointOnPerimeter(poly2, p1.x, p1.y);

  return { p1, p2 };
}

function polygonCentroid(poly: PIXI.Polygon): { x: number, y: number } {
  const pts = poly.points;
  let cx = 0, cy = 0;
  const count = pts.length / 2;
  for (let i = 0; i < pts.length; i += 2) {
    cx += pts[i];
    cy += pts[i + 1];
  }
  return { x: cx / count, y: cy / count };
}



/** Options for wall collision checks */
export interface WallCollisionOptions {
  /** Source document for the collision check (typically token document) */
  source?: any;
  /** The wallsBlockRange setting value */
  wallsBlockRange: string;
  /** Pre-computed cover visibility (from external modules like levelsautocover) */
  coverVisible?: boolean;
  /** Origin point elevation */
  originElevation?: number;
  /** Destination point elevation */
  destElevation?: number;
  /** Origin top elevation */
  originTopElevation?: number;
  /** Destination top elevation */
  destTopElevation?: number;
}

/** The fraction (0-1) of a token's height used for vision/targeting elevation: its flag, else the setting */
function getTokenHeightFraction(token: Token.Implementation, flagName: "visionSourceHeight" | "visionTargetHeight"): number {
  const flagValue = foundry.utils.getProperty(token.document, `flags.midi-qol.${flagName}`) as number | undefined;
  if (flagValue != null) return Math.clamp(flagValue, 0, 100) / 100;
  return configSettings.optionalRules.visionTestHeight === "top" ? 1.0 : 0.5;
}

/** A token's vision/targeting elevation, from its vision height flag or the setting */
export function getTokenVisionElevation(token: Token.Implementation, flagName: "visionSourceHeight" | "visionTargetHeight"): number {
  const baseElev = tokenSourceElevation(token);
  const gridDistance = canvas.dimensions?.distance ?? 5;
  const depth = token.document.depth ?? 1;
  return baseElev + (depth * gridDistance * getTokenHeightFraction(token, flagName));
}

/** Whether a region surface blocks the path between two elevated points (never at equal elevations) */
function checkSurfaceCollision(
  origin: { x: number, y: number },
  dest: { x: number, y: number },
  options: WallCollisionOptions
): boolean {
  const originElev = options.originElevation;
  const destElev = options.destElevation;
  if (originElev === undefined || destElev === undefined || originElev === destElev) return false;
  // Rays at the bottom, middle and top of each token: a surface's openings (a balcony edge) may pass only some, and
  // any clear ray is a path.
  const originTop = options.originTopElevation ?? originElev;
  const destTop = options.destTopElevation ?? destElev;
  const originMid = (originElev + originTop) / 2;
  const destMid = (destElev + destTop) / 2;
  const elevPairs = [
    [originElev, destElev],
    [originMid, destMid],
    [originTop, destTop],
  ];
  for (const [oElev, dElev] of elevPairs) {
    if (oElev === dElev) return false;
    const blocked = !!canvas.scene?.testSurfaceCollision?.(
      { x: origin.x, y: origin.y, elevation: oElev },
      { x: dest.x, y: dest.y, elevation: dElev },
      // @ts-expect-error fvtt-types: level is optional at runtime (every level is tested)
      { type: "move", mode: "any" }
    );
    if (!blocked) return false;
  }
  return true;
}

/** A token's level, for collision tests: core tests the viewed level unless given one. */
export function collisionLevel(token: Token.Implementation | TokenDocument.Implementation | null | undefined) {
  const document = token instanceof TokenDocument ? token : token?.document;
  const id = document?._source.level;
  return (id ? canvas?.scene?.levels.get(id) : undefined) ?? canvas?.level ?? undefined;
}

/** Only walls that block movement give total cover: darkness and sight-only walls (curtains) leave a target attackable */
function wallBlocksPath(origin: { x: number, y: number }, dest: { x: number, y: number }, source: WallCollisionOptions["source"], level: ReturnType<typeof collisionLevel>): boolean {
  return !!CONFIG.Canvas.polygonBackends.move.testCollision(origin, dest, { source, mode: "any", type: "move", level });
}

/** Whether walls (per the wallsBlockRange setting) or a region surface block the path from origin to dest */
export function checkWallCollision(
  origin: { x: number, y: number },
  dest: { x: number, y: number },
  options: WallCollisionOptions
): boolean {
  const { wallsBlockRange, coverVisible, source } = options;
  const level = collisionLevel(source);
  let blocked: boolean;

  if (wallsBlockRange === "none") return false;
  // A cover module (AutoCover) has answered for the whole target
  if (coverVisible !== undefined) return !coverVisible;
  blocked = !!wallBlocksPath(origin, dest, source, level);
  // Region surfaces, for cross-elevation rays
  if (!blocked) blocked = checkSurfaceCollision(origin, dest, options);
  return blocked;
}

/** Whether two token shapes overlap: bounding boxes, then centroid containment (convex shapes) */
export function shapesOverlap(poly1: PIXI.Polygon, poly2: PIXI.Polygon): boolean {
  const b1 = poly1.getBounds();
  const b2 = poly2.getBounds();
  if (b1.right < b2.left || b1.left > b2.right || b1.bottom < b2.top || b1.top > b2.bottom) return false;
  const c1 = polygonCentroid(poly1);
  const c2 = polygonCentroid(poly2);
  return poly1.contains(c2.x, c2.y) || poly2.contains(c1.x, c1.y);
}

/**
 * Whether the selected wall check's cover module says the target is walled off. Only AutoCover is asked, when walls
 * block and cover counts: its total cover follows movement walls. Simple Cover's and Alternative Token Cover's total
 * cover follows sight (a curtain would block an attack, a window wouldn't), so with them, as without a module, midi's
 * movement wall rays decide (`coverVisible` undefined).
 */
export function computeWallBlockPreCheck(
  t1: Token.Implementation,
  t2: Token.Implementation,
  wallsBlock: boolean,
  includeCover: boolean
): { blocked: boolean, coverVisible?: boolean | undefined } {
  if (!wallsBlock || !includeCover || configSettings.optionalRules.wallsBlockRange !== "levelsautocover") return { blocked: false, coverVisible: undefined };
  const tier = autoCoverTier(t1, t2);
  // AutoCover not in use or failed: midi's own wall check
  if (!tier) return { blocked: false, coverVisible: undefined };
  return tier === "total" ? { blocked: true } : { blocked: false, coverVisible: true };
}

/** A point standing in for an attacker (a template's origin for Simple Cover) */
export type CoverPoint = { center: { x: number, y: number }, elevation?: number };

/** The target's test points for wall rays: its centre and two rings around it (as _canSenseModes) */
export function wallTestPoints(target: Token.Implementation): PIXI.Point[] {
  const centre = tokenSourceCenter(target);
  const t = Math.min(target.w, target.h) / 4;
  const edge = Math.min(target.w, target.h) / 2 - 2;
  const offsets = t > 0 ? [
    [0, 0], [-t, -t], [-t, t], [t, t], [t, -t], [-t, 0], [t, 0], [0, -t], [0, t],
    [-edge, -edge], [-edge, edge], [edge, edge], [edge, -edge], [-edge, 0], [edge, 0], [0, -edge], [0, edge]
  ] : [[0, 0]];
  return offsets.map(o => new PIXI.Point(centre.x + o[0], centre.y + o[1]));
}

/**
 * Total cover from walls: every line from the attacker (or the point it stands for, a template's origin) to the
 * target's test points crosses a wall that blocks movement, or a surface. Whatever the wall check setting.
 */
export function wallsGiveTotalCover(attacker: Token.Implementation | CoverPoint, target: Token.Implementation): boolean {
  if (attacker === target || !canvas?.scene) return false;
  const gridDistance = canvas.dimensions?.distance ?? 5;
  let centre: { x: number, y: number }, originElevation: number, originTopElevation: number, source: TokenDocument.Implementation | undefined;
  if (attacker instanceof foundry.canvas.placeables.Token) {
    if (attacker.actor && foundry.utils.getProperty(attacker.actor, `flags.${MODULE_ID}.ignoreWalls`)) return false;
    centre = tokenSourceCenter(attacker);
    originElevation = getTokenVisionElevation(attacker, "visionSourceHeight");
    originTopElevation = tokenSourceElevation(attacker) + Math.max(attacker.document.height ?? 1, attacker.document.width ?? 1) * gridDistance;
    source = attacker.document;
  } else {
    centre = attacker.center;
    originElevation = originTopElevation = attacker.elevation ?? 0;
  }
  const origin = new PIXI.Point(centre.x, centre.y);
  const destElevation = getTokenVisionElevation(target, "visionTargetHeight");
  const destTopElevation = tokenSourceElevation(target) + Math.min(target.document.height ?? 1, target.document.width ?? 1) * gridDistance;
  return wallTestPoints(target).every(point => checkWallCollision(origin, point, {
    source, wallsBlockRange: "center", originElevation, destElevation, originTopElevation, destTopElevation }));
}



/** Point-to-point distance on the scene's grid; a square grid proxy on gridless scenes with griddedGridless */
export function measurePointDistance(p1: { x: number, y: number }, p2: { x: number, y: number }): number {
  if (!canvas?.grid) return 0;
  const isGridless = canvas.grid.isGridless;
  if (isGridless && configSettings.griddedGridless) {
    const proxy = createSquareGridProxy();
    return measureGridPath(proxy, [p1, p2])?.distance ?? 0;
  }
  return measureGridPath(canvas.grid, [p1, p2])?.distance ?? 0;
}

const SCENE_UNIT_TO_DND5E: Record<string, string> = {
  ft: "ft", feet: "ft", foot: "ft",
  m: "m", meter: "m", meters: "m", metre: "m", metres: "m",
};

export function rangeToSceneUnits(value: number | undefined | null, units: string | undefined | null): number {
  if (!value || !units) return value ?? 0;
  const sceneUnit = canvas?.scene?.grid?.units?.toLowerCase() ?? "";
  const sceneUnitDnd = SCENE_UNIT_TO_DND5E[sceneUnit] ?? sceneUnit;
  return convertLengthTo(value, units, sceneUnitDnd);
}


/**
 * The committed position of a token, ignoring movement animation. `token.center` and `token.document.x` interpolate
 * while a move animates (`move()` resolves before arrival and `movement.state` reads "completed" throughout), so range
 * measured then would use a square passed through. `_source` holds the destination once the write lands, as core's
 * Token#checkCollision reads it; before that, and during a drag preview, it is the old position. Elevation, width and
 * height animate too, and in a background tab `token.x`/`token.y` read 0.
 */
export function tokenSourcePosition(tokenRef: any): { x: number, y: number, elevation: number, width: number, height: number } {
  const doc = tokenFor(tokenRef) ?? tokenRef;
  const source = doc?._source;
  const committed = (key: string, fallback: number): number =>
    Number.isFinite(source?.[key]) ? source[key] : (Number.isFinite(doc?.[key]) ? doc[key] : fallback);
  return { x: committed("x", 0), y: committed("y", 0), elevation: committed("elevation", 0), width: committed("width", 1), height: committed("height", 1) };
}

/** Centre of a token at its committed position. */
export function tokenSourceCenter(tokenRef: any): { x: number, y: number } {
  const doc = tokenFor(tokenRef) ?? tokenRef;
  const pos = tokenSourcePosition(doc);
  if (typeof doc?.getCenterPoint === "function") {
    try { return doc.getCenterPoint({ ...pos }); } catch { /* fall through */ }
  }
  const size = canvas?.dimensions?.size ?? 100;
  return { x: pos.x + (pos.width * size) / 2, y: pos.y + (pos.height * size) / 2 };
}

/** Elevation of a token at its committed position. */
export const tokenSourceElevation = (tokenRef: any): number => tokenSourcePosition(tokenRef).elevation;

/** The token whose space a token occupies: its mount's (followed to the outermost mount) under *Mounted creatures use their mount's space*. */
export function spaceToken(token: any): any {
  if (!configSettings.optionalRules.mountedUseMountSpace || !token?.document) return token;
  const seen = new Set<any>([token]);
  let current = token;
  for (let mount = mountOf(current); mount && !seen.has(mount) && seen.size < 5; mount = mountOf(current)) {
    seen.add(mount);
    current = mount;
  }
  return current;
}

function mountOf(token: any): any {
  const doc = token.document;
  const scene = doc.parent;
  const mountId = foundry.utils.getProperty(doc, `flags.${MODULE_ID}.mount`);
  if (mountId) return scene?.tokens.get(mountId)?.object ?? null;
  if (!game.modules?.get("Rideable")?.active) return null;
  const riding = foundry.utils.getProperty(doc, "flags.Rideable") as { RidingFlag?: boolean, GrappledFlag?: boolean, FamiliarRidingFlag?: boolean } | undefined;
  if (!riding?.RidingFlag || riding.GrappledFlag) return null;
  const mount = scene?.tokens.find((t: TokenDocument.Implementation) => (foundry.utils.getProperty(t, "flags.Rideable.RidersFlag") as string[] | undefined)?.includes(doc.id));
  // Rideable lets riders, but not familiars, move freely within a mount with inside movement
  if (!mount || (foundry.utils.getProperty(mount, "flags.Rideable.InsideMovementFlag") && !riding.FamiliarRidingFlag)) return null;
  return mount.object ?? null;
}

/**
 * Whether range rules apply to an attack: a ranged attack, or a thrown melee weapon. Shared so the decision to check
 * and the meaning of a failure agree.
 * @param activity the activity used: its action type and its item's thrown property are read
 */
/** Sharpshooter's long range benefit: any ranged weapon attack under the legacy rules, only a Ranged weapon under the modern ones. */
export function sharpShooterLongRange(activity: Activity | undefined, attackType: string): boolean {
  if (activity?.actionType === "rwak") return true;
  return attackType === "rwak" && safeGetGameSetting("dnd5e", "rulesVersion") === "legacy";
}
export function isRangeCheckable(activity: Activity): boolean {
  const actionType = activity?.actionType ?? "";
  if (["rwak", "rsak"].includes(actionType)) return true;
  return hasRangedMode(activity);
}

/** A melee weapon that can also attack at range (dnd5e's attack modes): thrown, or a natural weapon with a range */
export function hasRangedMode(activity: Activity | undefined): boolean {
  if (activity?.actionType !== "mwak") return false;
  // @ts-expect-error no dnd5e-types
  return !!activity.item?.system?.attackModes?.some((mode: { value?: string }) => mode.value === "ranged" || mode.value?.startsWith("thrown"));
}

/**
 * The action type the rules for ranged attacks go by: "rwak" for a melee weapon attacking at range, by the attack mode
 * chosen, else (before the roll) by a target beyond its reach.
 */
export function rangeActionType(activity: Activity | undefined, { attackMode, attacker, target }: { attackMode?: string, attacker?: TokenOrDocument | null, target?: TokenOrDocument | null } = {}): string {
  const actionType = activity?.actionType ?? "";
  if (!activity || !hasRangedMode(activity)) return actionType;
  if (attackMode) return attackMode === "ranged" || attackMode.startsWith("thrown") ? "rwak" : actionType;
  if (!attacker || !target) return actionType;
  const reach = activity.range?.reach || (canvas?.dimensions?.distance ?? 5);
  return checkDistance(attacker, target, reach, { wallsBlock: false }) ? actionType : "rwak";
}

/**
 * The normal and long range of an activity, in its own units. An activity without its own range reports `range.value`
 * as the furthest usable distance (a weapon's long range), which would leave long-range disadvantage unreachable, so
 * the pair comes from the item. A spell has no long range, so its derived value agrees.
 * @param activity the activity whose range is wanted; with an overridden range, its own is used
 */
export function activityRanges(activity: Activity): { normal: number, long: number } {
  const own: any = activity?.range ?? {};
  // An overridden range is the activity's own
  if (own.override) return { normal: (own.value || own.reach) || 0, long: Number(own.long) || 0 };
  // @ts-expect-error no dnd5e-types
  const item: any = activity?.item?.system?.range;
  const normal = Number(item?.value) || (own.value || own.reach) || 0;
  const long = Number(item?.long ?? own.long) || 0;
  return { normal, long };
}

/**
 * Whether an activity's targets are in range: asks the range service's provider (midi's: midiActivityRange)
 * @param activityIn the activity being used
 * @param tokenRef the token using it, or its uuid
 * @param targetsRef the targets to check, as tokens or uuids
 * @param showWarning passed to the provider; midi's notifies the user of a failure unless false
 */
export function checkActivityRange(activityIn: Activity, tokenRef: TokenOrDocument | string | undefined, targetsRef: Set<TokenOrDocument | string> | undefined, showWarning: boolean = true): RangeCheckResult {
  return checkRange(activityIn, tokenRef, targetsRef, showWarning);
}


export const TOTAL_COVER = Infinity;
// Initialized from CONFIG.DND5E.statusEffects in initCoverConstants(), fallback to dnd5e 2024 defaults
export let THREE_QUARTERS_COVER: number = 5;
export let HALF_COVER: number = 2;

/** Initialize cover constants from CONFIG.DND5E.statusEffects. Call after dnd5e init. */
export function initCoverConstants() {
  //@ts-expect-error CONFIG.DND5E not typed
  THREE_QUARTERS_COVER = CONFIG.DND5E?.statusEffects?.coverThreeQuarters?.coverBonus ?? 5;
  //@ts-expect-error CONFIG.DND5E not typed
  HALF_COVER = CONFIG.DND5E?.statusEffects?.coverHalf?.coverBonus ?? 2;
}

/** A position to evaluate cover from, in scene pixels, as `TokenDocument#x`/`y` are. */
export type CoverPosition = { x: number, y: number, elevation?: number };

/**
 * The targets an activity that needs targets it can see is used against that its token can't see
 * @param activity the activity used; without its `targetMustBeSeen` property no target is reported
 * @param token the token using it; none reports no targets
 * @param targets the use's targets; the using token is never reported
 */
export function unseenTargets(activity: Activity, token: TokenOrDocument | undefined, targets: Iterable<TokenOrDocument>): TokenOrDocument[] {
  if (!activity.midiProperties?.targetMustBeSeen || !token) return [];
  const tokenDocument = tokenFor(token);
  return [...targets].filter(target => tokenFor(target) !== tokenDocument && !canSee(token, target));
}

/** Warn about targets the activity needs to see and can't; false when *Targets you can see* is enforced and one isn't seen */
export function checkTargetsSeen(activity: Activity, token: TokenOrDocument | undefined, targets: Iterable<TokenOrDocument>): boolean {
  const mode = checkMechanic("targetMustBeSeen");
  if (!mode || mode === "nothing") return true;
  const unseen = unseenTargets(activity, token, targets);
  if (!unseen.length) return true;
  ui.notifications?.warn(i18nFormat("midi-qol.TargetNotSeen", {
    name: activity.item?.name ?? "", targets: unseen.map(target => getTokenPlayerName(target)).join(", ")
  }));
  return mode !== "enforce";
}

/**
 * The targets with total cover, which can't be targeted: with *Cover calculation* set, the Total Cover status, or a cover
 * module's total cover. None with *Ignore total cover*.
 * @param activity the activity used: its `ignoreFullCover` property and its kind of use barrier are read
 * @param token the token using it; none reports no targets
 * @param targets the use's targets; the using token is never reported
 */
export function totalCoverTargets(activity: Activity, token: TokenOrDocument | undefined, targets: Iterable<TokenOrDocument>): TokenOrDocument[] {
  if (!token) return [];
  const tokenDocument = tokenFor(token);
  const others = [...targets].filter(target => tokenFor(target) !== tokenDocument);
  // A barrier to uses is not cover: no setting or property ignores it
  const barred = others.filter(target => !!useBarrierBetween(tokenDocument, tokenFor(target), activity));
  const coverCalculation = configSettings.optionalRules.coverCalculation;
  if (!coverCalculation || coverCalculation === "none" || activity.midiProperties?.ignoreFullCover) return barred;
  return others.filter(target => barred.includes(target)
    || hasCoverTotal(tokenFor(target)?.actor, token)
    || (coverCalculation !== "dnd5eStatus" && computeCoverBonus(token, target, activity) === TOTAL_COVER));
}

/** Warn about targets with total cover; false if there are any */
export function checkTotalCover(activity: Activity, token: TokenOrDocument | undefined, targets: Iterable<TokenOrDocument>): boolean {
  const covered = totalCoverTargets(activity, token, targets);
  if (!covered.length) return true;
  ui.notifications?.warn(i18nFormat("midi-qol.TargetsTotalCover", {
    name: activity.item?.name ?? "", targets: covered.map(target => getTokenPlayerName(target)).join(", ")
  }));
  return false;
}

/**
 * Check if an actor has the coverTotal status (impossible to hit). From `from`: not when one is inside the other, or
 * both inside the same creature (a swallowed creature's total cover is against those outside); and always when a
 * barrier to uses (of `activity`'s kind) stands between them
 */
export function hasCoverTotal(actor: Actor | null | undefined, from?: TokenOrDocument, activity?: Activity | null): boolean {
  if (!actor) return false;
  const target = tokenFor(actor as Actor.Implementation);
  const attacker = from ? tokenFor(from) : undefined;
  // Across a barrier to uses (a Protective Field): as total cover, whatever the statuses
  if (target && attacker && useBarrierBetween(attacker, target, activity)) return true;
  if (!actor.statuses?.has("coverTotal")) return false;
  if (!from) return true;
  return !(target && attacker && sharesInside(target, attacker));
}

/**
 * A target's effective cover bonus: the higher of dnd5e's status cover and the cover module's
 * @param attacker the attacking token
 * @param target the token whose cover is wanted
 * @param activity the attacking activity, passed to the cover service; an Item is ignored
 */
export function getCoverBonus(attacker: TokenOrDocument, target: TokenOrDocument, activity?: Activity): number {
  try {
    return coverFor(attacker, target, { activity: activity instanceof Item ? undefined : activity }).bonus;
  } catch (err) {
    const message = "Error in getCoverBonus";
    error(message, err);
    TroubleShooter.recordError(err, message);
    return 0;
  }
}

/**
 * A view of a token as though it stood at `position`, to ask a cover backend about another square without moving it
 * (an update, visible, and wrong if anything throws). Geometry is overridden; everything else forwards to the real
 * token, as a backend may read any of it.
 * @param token the real canvas token, left unchanged
 * @param position the view's top-left corner in scene pixels; without an elevation the token's is kept
 */
export function tokenAtPosition(token: Token.Implementation, position: CoverPosition): Token.Implementation {
  const gridX = canvas?.grid?.sizeX ?? 100;
  const gridY = canvas?.grid?.sizeY ?? 100;
  const width = (token.document?.width ?? 1) * gridX;
  const height = (token.document?.height ?? 1) * gridY;
  const elevation = position.elevation ?? tokenSourceElevation(token);
  const center = { x: position.x + width / 2, y: position.y + height / 2 };

  let view: Token.Implementation;
  const documentView = new Proxy(token.document, {
    get(doc, key) {
      if (key === "x") return position.x;
      if (key === "y") return position.y;
      if (key === "elevation") return elevation;
      if (key === "object") return view;
      const value = Reflect.get(doc, key, doc);
      return typeof value === "function" ? value.bind(doc) : value;
    }
  });

  view = new Proxy(token, {
    get(tok, key) {
      switch (key) {
        case "x": return position.x;
        case "y": return position.y;
        case "w": return width;
        case "h": return height;
        case "center": return center;
        case "elevation": return elevation;
        case "document": return documentView;
        case "bounds": return new PIXI.Rectangle(position.x, position.y, width, height);
        case "getCenterPoint": return () => center;
      }
      const value = Reflect.get(tok, key, tok);
      return typeof value === "function" ? value.bind(tok) : value;
    }
  });
  return view;
}

type AutoCoverTier = "none" | "half" | "threeQuarters" | "total";
let autoCoverFailed = false;

/**
 * AutoCover's (levelsautocover 5.0.1+) cover tier from the attacker, or from `origin` (a template's), to the target:
 * undefined when AutoCover isn't in use or fails, so the caller carries on without it. A failure warns once.
 */
export function autoCoverTier(attacker: TokenOrDocument | undefined, target: TokenOrDocument, origin?: CoverPosition): AutoCoverTier | undefined {
  if (!installedModules.get("levelsautocover")) return undefined;
  const api = game.modules.get("levelsautocover")?.api;
  const targetDocument = tokenFor(target);
  const attackerDocument = tokenFor(attacker);
  if (!api?.computeCover || !targetDocument?.parent) return undefined;
  try {
    // A point source sits above its floor as AutoCover's own area cover places it
    const scene = targetDocument.parent;
    const source = origin
      ? api.area.pointSource(scene, { x: origin.x, y: origin.y,
        elevation: (origin.elevation ?? attackerDocument?.elevation ?? 0) + scene.grid.distance * (api.area.POINT_HEIGHT ?? 0.5) }, attackerDocument ?? null)
      : attackerDocument;
    if (!source) return undefined;
    const tier = api.computeCover(source, targetDocument)?.tier?.id;
    return tier === "none" || tier === "half" || tier === "threeQuarters" || tier === "total" ? tier : undefined;
  } catch (err) {
    if (!autoCoverFailed) {
      autoCoverFailed = true;
      console.warn("midi-qol | AutoCover's cover check failed: midi carries on without AutoCover's cover", err);
      TroubleShooter.recordError(err instanceof Error ? err : new Error(String(err)), "AutoCover cover check");
    }
    return undefined;
  }
}

/**
 * The raw cover bonus from the configured cover provider: no cover statuses, attack-specific reductions (Sharpshooter...)
 * or status reconciliation. `options.position` asks from a square the attacker is not on (scene pixels, top-left as
 * `TokenDocument#x`/`y`), answered by the same backend the attack will use.
 * @param attackerIn the attacking token; may be absent when only `options.origin` is known
 * @param targetIn the token whose cover is wanted; 0 when it can't be resolved
 * @param activity the activity used, passed to the cover provider; an Item is deprecated and ignored
 * @param options `position`: where the attacker is taken to stand; `origin`: a point to measure from instead of the attacker (a template's origin)
 */
export function computeCoverBonus(attackerIn: TokenOrDocument | undefined, targetIn: TokenOrDocument, activity?: Activity,
  options: { position?: CoverPosition, origin?: CoverPosition } = {}): number {
  let attacker = tokenFor(attackerIn);
  const target = tokenFor(targetIn);
  // As if the attacker stood at `position`: a document at that place, whose canvas token is there too
  if (attacker?.object && options.position) attacker = tokenAtPosition(attacker.object, options.position).document;
  if (activity instanceof Item) {
    activity = undefined;
    foundry.utils.logCompatibilityWarning("computeCoverBonus(attacker, target, item) is deprecated in favor of computeCoverBonus(attacker, target, activity)");
  }
  if (!target) return 0;
  try {
    // The cover service's active provider, chosen by the Cover Calculation setting
    return coverBetween({ attacker: attacker ?? undefined, target, activity, origin: options.origin }).bonus;
  } catch (err) {
    const message = "Error in computeCoverBonus";
    error(message, err);
    TroubleShooter.recordError(err, message)
    return 0;
  }
}

/** A target's effective AC against an attack */
export interface TargetACResult {
  effectiveAC: number;          // Final AC to compare against attack roll
  baseAC: number;               // ac.value minus status cover
  statusCoverBonus: number;     // From dnd5e cover status (already baked into ac.value)
  moduleCoverBonus: number;     // Raw value from cover module
  appliedCoverDelta: number;    // Extra cover added beyond status (module - status, if positive)
  effectiveCoverBonus: number;  // Total effective cover after reductions (0 if ignored)
  coverIgnored: boolean;        // Whether cover was stripped by a feat/flag
  targetACMod: number;          // From targetDescriptors
  contributions: TargetACContribution[]; // The targetAC service's contributors', included in effectiveAC
  contributed: number;          // Their total
}

/** dnd5e's or midi's flag. The effects' expressions are read: dnd5e coerces its Boolean character flags to true */
export function sharpShooterHolds(actor: Actor.Implementation | null | undefined, data: Parameters<typeof createConditionData>[0]): boolean {
  if (!actor || !(actor.flags?.dnd5e?.sharpShooter || actor.flags?.[MODULE_ID]?.sharpShooter)) return false;
  const conditionData = createConditionData(data);
  return !!(evalAllConditions(actor, "flags.dnd5e.sharpShooter", conditionData) || evalAllConditions(actor, `flags.${MODULE_ID}.sharpShooter`, conditionData));
}

/**
 * Compute the effective AC for a target, reconciling status-based cover with module-computed
 * cover (status acts as minimum), applying attack-specific reductions (ignoreFullCover,
 * sharpShooter, spellSniper, ignoreCover), and incorporating targetACMod and the targetAC service's contributions.
 */
export function computeTargetAC(
  attacker: Token,
  target: Token,
  activity: Activity | undefined,
  options: {
    ignoreCover?: boolean;
    targetACMod?: number;
    /** What the use's entries say about this target's cover */
    entryCover?: EntryCover;
    /** The use, at its hit check */
    workflow?: unknown;
    /** The attack mode rolled, when known */
    attackMode?: string;
  } = {}
): TargetACResult {
  const targetActor = target.actor;
  const item = activity?.item;
  const { targetACMod = 0, entryCover } = options;
  let { ignoreCover = false } = options;

  //@ts-expect-error no dnd5e-types
  const acValue: number = targetActor?.system?.attributes?.ac?.value ?? 10;
  //@ts-expect-error no dnd5e-types
  const acCover: number = targetActor?.system?.attributes?.ac?.cover ?? 0;
  let statusCoverBonus = acCover;
  const baseAC = acValue - acCover;

  // TOTAL_COVER not set by dnd5e for tokens with total cover
  if (hasCoverTotal(targetActor, attacker)) statusCoverBonus = TOTAL_COVER;

  // Get raw module cover; an entry's cover for the target counts as at least that much
  let moduleCoverBonus = computeCoverBonus(attacker, target, activity);
  if (entryCover?.level) moduleCoverBonus = Math.max(moduleCoverBonus, coverAnswer(entryCover.level).bonus);
  // Cover the use's entries ignore, status cover too (Sacred Flame)
  if (entryCover?.ignore?.length && entryCover.ignore.includes(coverLevelFor(Math.max(statusCoverBonus, moduleCoverBonus)))) ignoreCover = true;

  // Effective cover is the higher of status vs module
  let effectiveCoverBonus = Math.max(statusCoverBonus, moduleCoverBonus);

  if (activity?.midiProperties?.ignoreFullCover) {
    //@ts-expect-error item.type includes dnd5e subtypes
    if (item?.type === "spell") {
      // Spells with ignoreFullCover: ignore all cover
      effectiveCoverBonus = 0;
    } else if (effectiveCoverBonus === TOTAL_COVER) {
      // Non-spells: downgrade total cover to three-quarters
      effectiveCoverBonus = THREE_QUARTERS_COVER;
    }
  }

  // Sharpshooter (ranged weapon attacks, not total cover)
  if (rangeActionType(activity, { attackMode: options.attackMode, attacker, target }) === "rwak"
    && attacker.actor
    && effectiveCoverBonus !== TOTAL_COVER && effectiveCoverBonus !== 0
    && sharpShooterHolds(attacker.actor, { item, actor: attacker.actor, activity, target })) effectiveCoverBonus = 0;

  // Spell Sniper (rsak only, not total cover)
  //@ts-expect-error no dnd5e-types
  if (["rsak"].includes(activity?.actionType ?? item?.system?.actionType)
    && attacker.actor
    && attacker.actor.flags?.dnd5e?.spellSniper
    && effectiveCoverBonus !== TOTAL_COVER && effectiveCoverBonus !== 0) {
    const conditionData = createConditionData({ item, actor: attacker.actor, activity, target });
    const enabled: boolean | undefined = evalAllConditions(attacker.actor, "flags.dnd5e.spellSniper", conditionData);
    if (enabled) {
      effectiveCoverBonus = 0;
    }
  }

  // ignoreCover flag (from midi flag evaluation in checkHits)
  let coverIgnored = false;
  if (ignoreCover && effectiveCoverBonus < TOTAL_COVER) {
    coverIgnored = true;
    effectiveCoverBonus = 0;
  }
  // The cover that counts, against the status cover dnd5e already put in ac.value: negative when that is ignored
  const appliedCoverDelta = effectiveCoverBonus - acCover;

  const contributions = targetACContributions({ attacker: attacker.document, target: target.document, activity, workflow: options.workflow });
  const contributed = contributions.reduce((sum, c) => sum + c.delta, 0);
  // Total cover (Infinity) is an automatic miss
  const effectiveAC = acValue + targetACMod + contributed + appliedCoverDelta;

  const result = {
    effectiveAC,
    baseAC,
    statusCoverBonus,
    moduleCoverBonus,
    appliedCoverDelta,
    effectiveCoverBonus,
    coverIgnored,
    targetACMod,
    contributions,
    contributed
  };
  return result;
}
export type FastForwardRollType = "attack" | "damage" | "check" | "save" | "skill" | "tool";

export function isAutoFastForward(rollType: FastForwardRollType, { workflow, user }: { workflow?: Workflow, user?: User } = {}): boolean {
  if (rollType === "attack") {
    if (workflow?.rollOptions?.fastForwardAttack !== undefined) return workflow.rollOptions.fastForwardAttack;
    if (workflow?.workflowOptions?.autoFastAttack !== undefined) return workflow.workflowOptions.autoFastAttack;
  } else if (rollType === "damage") {
    if (workflow?.rollOptions?.fastForwardDamage !== undefined) return workflow.rollOptions.fastForwardDamage;
    if (workflow?.workflowOptions?.fastForwardDamage !== undefined) return workflow.workflowOptions.fastForwardDamage;
  }
  return (user ?? game.user)?.isGM ? configSettings.gmAutoFastForward.includes(rollType) : configSettings.autoFastForward.includes(rollType);
}

export function autoConsumeResource(workflow?: Workflow): string {
  if (workflow?.workflowOptions?.autoConsumeResource !== undefined) return workflow.workflowOptions.autoConsumeResource;
  return game.user?.isGM ? configSettings.gmConsumeResource : configSettings.consumeResource;
}

/** Consumption deltas from a ChatMessage (`system.deltas`) or a messageConfig (`data.system.deltas`). */
export function getConsumptionData(source: any): any {
  if (!source) return undefined;
  return source.system?.deltas ?? source.data?.system?.deltas;
}

export function getAutoRollDamage(workflow?: Workflow): string {
  if (workflow?.actor?.type === configSettings.averageDamage || configSettings.averageDamage === "all") return "onHit";
  if (workflow?.workflowOptions?.autoRollDamage) {
    const damageOptions = Object.keys(autoRollDamageOptions);
    if (damageOptions.includes(workflow.workflowOptions.autoRollDamage))
      return workflow.workflowOptions.autoRollDamage;
    console.warn(`midi-qol | getAutoRollDamage | could not find ${workflow.workflowOptions.autoRollDamage} workflowOptions.autoRollDamage must be ond of ${damageOptions} defaulting to "onHit"`)
    return "onHit";
  }
  return game.user?.isGM ? configSettings.gmAutoDamage : configSettings.autoRollDamage;
}

export function getAutoRollAttack(workflow?: Workflow): boolean {
  if (workflow?.systemCard) return false;
  if (workflow?.workflowOptions?.autoRollAttack !== undefined) {
    return workflow.workflowOptions.autoRollAttack;
  }

  return game.user?.isGM ? configSettings.gmAutoAttack : configSettings.autoRollAttack;
}

/**
 * The roll type of a chat message, derived from dnd5e 6's message sub-type and system data, in the
 * vocabulary midi's callers compare against ("save", "death", "skill", "tool", "ability", ...).
 * Accepts a document or raw create data.
 */
export function dnd5eRollType(source: any): string | undefined {
  switch (source?.type) {
    // dnd5e 6 marks death saves by system.type; midi's callers tell them apart
    case "save": return foundry.utils.getProperty(source, "system.type") === "death" ? "death" : "save";
    // 6.0 posts initiative as a check message
    case "check": if (foundry.utils.getProperty(source, "system.type") === "initiative") return "initiative";
      return foundry.utils.getProperty(source, "system.tool") ? "tool"
      : foundry.utils.getProperty(source, "system.skill") ? "skill" : "ability";
    case "healing": return "healing";
    case "attack":
    case "damage": return source.type;
    default: return undefined;
  }
}

/** What a chat-card save request asks for: the roll that answers it */
export type SaveRequestKind = { rollType: string, abilities: string[], skills: string[], tools: string[] };

/**
 * Whether a dnd5e roll message answers a save request: the right kind of roll, and one of the requested abilities, skills
 * or tools (a choice allows any of them). A skill or tool is matched by itself: dnd5e lets it be rolled with another ability.
 */
export function rollAnswersRequest(message: ChatMessage.Implementation, kind: SaveRequestKind): boolean {
  const rolled = dnd5eRollType(message);
  const oneOf = (list: string[], field: string) => {
    const id = foundry.utils.getProperty(message, `system.${field}`);
    return !list.length || (typeof id === "string" && list.includes(id));
  };
  switch (kind.rollType) {
    case "save": return rolled === "save" && oneOf(kind.abilities, "ability");
    case "check": return rolled === "ability" && oneOf(kind.abilities, "ability");
    case "skill": return rolled === "skill" && oneOf(kind.skills, "skill");
    case "tool": return rolled === "tool" && oneOf(kind.tools, "tool");
    default: return rolled !== undefined && rolled !== "initiative";
  }
}

/** Whether a message is one of dnd5e's roll cards rather than an item/usage card */
export function isDnd5eRollMessage(source: any): boolean {
  return dnd5eRollType(source) !== undefined;
}

export function getRemoveAllButtons(activity?: Activity): boolean {
  if (activity) {
    const activitySetting = activity.midiProperties?.removeChatButtons;
    if (activitySetting && activitySetting !== "default") {
      return activitySetting === "everything";
    }
  }
  return game.user?.isGM ?
    configSettings.gmRemoveButtons === "everything" :
    configSettings.removeButtons === "everything";
}

export function getRemoveAttackButtons(activity?: Activity): boolean {
  if (activity) {
    const activitySetting = activity.midiProperties?.removeChatButtons;
    if (activitySetting) {
      if (["all", "attack", "everything"].includes(activitySetting)) return true;
      if (activitySetting !== "default") return false;
    }
  }
  return game.user?.isGM ?
    ["all", "attack", "everything"].includes(configSettings.gmRemoveButtons) :
    ["all", "attack", "everything"].includes(configSettings.removeButtons);
}
export function getRemoveDamageButtons(activity?: Activity): boolean {
  if (activity) {
    const activitySetting = activity.midiProperties?.removeChatButtons;
    if (activitySetting) {
      if (["all", "damage", "everything"].includes(activitySetting)) return true;
      if (activitySetting !== "default") return false;
    }
  }
  return game.user?.isGM ?
    ["all", "damage", "everything"].includes(configSettings.gmRemoveButtons) :
    ["all", "damage", "everything"].includes(configSettings.removeButtons);
}

export function getReactionSetting(player?: User.Implementation | null): string {
  if (!player) return "none";
  return player.isGM ? configSettings.gmDoReactions : configSettings.doReactions;
}

/**
 * The name the current user is shown for a token, as `getTokenPlayerNameForUser` gives it.
 * @param token the token named
 * @param checkGM a GM gets the token's own name
 */
export function getTokenPlayerName(token: TokenOrDocument, checkGM: boolean = false) {
  if (game.user) return getTokenPlayerNameForUser(game.user, token, checkGM);
  return getTokenName(token);
}
/**
 * The name a user is shown for a token: hidden as the token names service hides it, else the token's name. With no
 * token, the current user's name.
 * @param user the user who sees the name
 * @param token the token named
 * @param checkGM a GM gets the token's own name
 */
export function getTokenPlayerNameForUser(user: User.Implementation, token: TokenOrDocument, checkGM: boolean = false) {
  if (!token) return game.user?.name;
  if (checkGM && user?.isGM) return getTokenName(token);
  return hiddenTokenName(token, user) ?? getTokenName(token);
}

/**
 * The name the current user (or `viewer`) is shown for a token (or an actor's token) on a card: as stored for the GM and the
 * token's owners, otherwise as the name-hiding module (Anonymous, Hide NPC Names) or "Hide NPC names" has it.
 */
export function displayTokenName(uuid: string | undefined, name: string, viewer: User.Implementation | null | undefined = game.user): string {
  if (viewer?.isGM || !uuid) return name;
  const document = fromUuidSync(uuid);
  const token = document instanceof TokenDocument ? document
    : document instanceof Actor ? (tokenFor(document as Actor.Implementation) ?? null) : null;
  if (!token || (viewer && token.actor?.testUserPermission(viewer, "OWNER"))) return name;
  return hiddenTokenName(token, viewer) ?? name;
}

/** The name the current user is shown for a token, or undefined if it is not hidden (the tokenNames service). */
function hiddenTokenName(token: TokenOrDocument, user: User.Implementation | null | undefined = game.user): string | undefined {
  return shownTokenName(token, user);
}

export function getSpeaker(actor: Actor.Implementation) {
  const speaker = speakerFor({ actor });
  if (!configSettings.useTokenNames) return speaker;
  const token = tokenFor(actor);
  if (token) speaker.alias = token.name;
  return speaker;
}

function mapTokenString(disposition: string | number): number | null {
  if (typeof disposition === "number") return disposition
  if (disposition.toLocaleLowerCase().trim() === i18n("TOKEN.DISPOSITION.FRIENDLY")?.toLocaleLowerCase()) return 1;
  else if (disposition.toLocaleLowerCase().trim() === i18n("TOKEN.DISPOSITION.HOSTILE")?.toLocaleLowerCase()) return -1;
  else if (disposition.toLocaleLowerCase().trim() === i18n("TOKEN.DISPOSITION.NEUTRAL")?.toLocaleLowerCase()) return 0;
  else if (disposition.toLocaleLowerCase().trim() === i18n("TOKEN.DISPOSITION.SECRET")?.toLocaleLowerCase()) return -2;
  else if (disposition.toLocaleLowerCase().trim() === i18n("all")?.toLocaleLowerCase()) return null;
  const validStrings = ["TOKEN.DISPOSITION.FRIENDLY", "TOKEN.DISPOSITION.HOSTILE", "TOKEN.DISPOSITION.NEUTRAL", "TOKEN.DISPOSITION.SECRET", "all"].map(s => i18n(s))
  throw new Error(`Midi-qol | findNearby ${disposition} is invalid. Disposition must be one of "${validStrings}"`)
}

type FindNearbyOptions = {
  maxSize?: number,
  includeIncapacitated?: boolean,
  canSee?: boolean,
  isSeen?: boolean,
  includeToken?: boolean,
  relative?: boolean,
  /** false: walls don't stop the search, only the distance counts (default true: a token beyond a wall blocking range isn't found) */
  wallsBlock?: boolean
}
/**
 * How many tokens `findNearby` finds.
 * @param disposition as for `findNearby`: a disposition, its localized name, an array of either, or null for any
 * @param token the token searched around, or its uuid
 * @param distance in scene units
 * @param options as for `findNearby`
 */
export function findNearbyCount(
  disposition: number | string | null | Array<string | number>,
  token: Token.Implementation | string,
  distance: number,
  options: FindNearbyOptions = {
    includeIncapacitated: false,
    canSee: false,
    isSeen: false,
    includeToken: false,
    relative: true
  }): number {
  return findNearby(disposition, token, distance, options)?.length ?? 0;
}

/**
 * Tokens within `distance` of a token.
 * @param disposition A CONST.TOKEN_DISPOSITIONS value, a localized name (Friendly, Neutral, Hostile, Secret, all), an
 *   array of either, or null for any
 * @param tokenRef The token or its UUID
 * @param distance In scene units
 * @param options maxSize (width * height); includeIncapacitated; canSee: the found token must sense this one; isSeen:
 *   this token must sense it; includeToken; relative (default true): the disposition is relative to the token's, so
 *   HOSTILE from a hostile token finds friendly ones; wallsBlock (default true): a token beyond a wall blocking range isn't found
 */
export function findNearby(
  disposition: number | string | null | Array<string | number>,
  tokenRef: Token.Implementation | string,
  distance: number,
  options: FindNearbyOptions = {
    includeIncapacitated: false,
    canSee: false,
    isSeen: false,
    includeToken: false,
    relative: true
  }
) {
  const token = tokenOf(tokenFor(tokenRef));
  if (!token) return [];
  if (!canvas || !canvas.scene) return [];
  try {
    if (!(token instanceof foundry.canvas.placeables.Token)) { throw new Error("find nearby token is not of type token or the token uuid is invalid") };
    let relative = options.relative ?? true;
    let targetDisposition: number[] | undefined;
    if (typeof disposition === "string") disposition = mapTokenString(disposition);
    if (disposition instanceof Array) {
      if (disposition.some(s => s === "all")) disposition = [-1, 0, 1];
      else disposition = disposition.map(s => mapTokenString(s) ?? 0);
      targetDisposition = disposition.map(i => typeof i === "number" && [-1, 0, 1].includes(i) && relative ? token.document.disposition * i : (Number.isNumeric(i) ? Number(i) : 0));
    } else if (typeof disposition === "number" && [-1, 0, 1].includes(disposition)) {
      targetDisposition = relative ? [token.document.disposition * disposition] : [disposition];
    } else targetDisposition = [CONST.TOKEN_DISPOSITIONS.HOSTILE, CONST.TOKEN_DISPOSITIONS.NEUTRAL, CONST.TOKEN_DISPOSITIONS.FRIENDLY];

    const canvasPlaceables = canvas.tokens?.placeables ?? [];
    let nearby = canvasPlaceables.filter(t => {
      const tActor = t.actor;
      const tDocument = t.document;
      if (!isValidTarget(t)) return false;
      if (options.maxSize && (tDocument.height ?? 1) * (tDocument.width ?? 1) > options.maxSize) return false;
      if (!options.includeIncapacitated && checkIncapacitated(tActor, debugEnabled > 0, false)) return false;
      let inRange = false;
      if (t.actor &&
        (t.id !== token.id || options?.includeToken) && // not the token
        (disposition === null || targetDisposition.includes(t.document.disposition))) {
        const tokenDistance = getDistance(t, token, { wallsBlock: options.wallsBlock ?? true });
        inRange = 0 <= tokenDistance && tokenDistance <= distance
      } else return false; // wrong disposition
      if (inRange && options.canSee && !canSense(t, token)) return false; // Only do the canSee check if the token is inRange
      if (inRange && options.isSeen && !canSense(token, t)) return false;
      return inRange;
    });

    return nearby ?? [];
  } catch (err) {
    TroubleShooter.recordError(err, "findnearby error");
    error(err);
    return [];
  }
}

/**
 * Whether `findNearby` finds any token. Dispositions are absolute, not relative, around a neutral token.
 * @param disposition as for `findNearby`: a disposition, its localized name, or null for any
 * @param tokenRef the token searched around, or its uuid; none gives false
 * @param distance in scene units
 * @param options as for `findNearby`
 */
export function checkNearby(
  disposition: number | null | string,
  tokenRef: TokenOrDocument | string | undefined,
  distance: number,
  options: FindNearbyOptions = {
    includeIncapacitated: false,
    canSee: false,
    isSeen: false,
    includeToken: false,
    relative: true
  }
): boolean {
  const token = tokenOf(tokenFor(tokenRef));
  if (!token) return false;
  // The caller's options are left as given
  return findNearby(disposition, token, distance, token.document.disposition === 0 ? { ...options, relative: false } : options).length !== 0;
}

/**
 * 1 when the actor has a status, 0 when not or when it is immune to that condition. Some names also match their
 * core special status ("dead" matches defeated, "flying" fly, "hiding" hidden).
 * @param actorRef the actor, its token, or a uuid
 * @param condition a status id
 */
export function hasCondition(
  actorRef: Actor.Implementation | TokenOrDocument | string | undefined | null,
  condition: string
): 0 | 1 {
  let actor = getActor(actorRef);
  if (!actor) return 0;
  // @ts-expect-error no dnd5e-types
  if (!actor.system.traits || !actor.statuses) return 0;
  // @ts-expect-error no dnd5e-types
  if (actor.system.traits.ci?.value?.has(condition)) return 0;
  if (actor.statuses.has(condition)) return 1;
  const specials = CONFIG.specialStatusEffects;
  switch (condition?.toLocaleLowerCase()) {
    case "blind":
      if (actor.statuses.has(specials.BLIND)) return 1;
      break;
    case "burrow":
    case "burrowing":
      if (actor.statuses.has(specials.BURROW)) return 1;
      break;
    case "dead":
      if (actor.statuses.has(specials.DEFEATED)) return 1;
      break
    case "deaf":
      if (actor.statuses.has("deafened")) return 1;
      break;
    case "disease":
    case "diseased":
      if (actor.statuses.has("diseased")) return 1;
      break;
    case "fly":
    case "flying":
      if (actor.statuses.has(specials.FLY)) return 1;
      break;
    case "hidden":
    case "hiding":
      if (actor.statuses.has("hidden") || actor.statuses.has("hiding")) return 1;
      break;
    case "inaudible":
    case "silent":
      // Vision 5e's status; dnd5e's silenced is not being unheard
      // @ts-expect-error no dnd5e-types
      if (actor.statuses.has(specials.INAUDIBLE ?? "inaudible")) return 1;
      break;
    case "invisible":
      if (actor.statuses.has(specials.INVISIBLE)) return 1;
      break;
    case "poison":
    case "poisoned":
      if (actor.statuses.has("poisoned")) return 1;
      break;
  }
  if (actor.statuses.has(condition.toLocaleLowerCase()) || actor.statuses.has(condition)) return 1;
  return 0;
}

/**
 * Remove invisibility from a token's actor: midi's Invisible effect and the invisible status.
 * @param tokenRef the token, or its uuid
 */
export async function removeInvisibleCondition(tokenRef?: TokenOrDocument | string) {
  const token = tokenOf(tokenFor(tokenRef));
  if (!token) return;

  await removeTokenConditionEffect(token, i18n(`midi-qol.invisible`) ?? "");

  const invisId = CONFIG.specialStatusEffects.INVISIBLE ?? "invisible";
  if (CONFIG.statusEffects.find(se => se.id === invisId)) {
    await toggleStatus(token.actor, invisId, { active: false })
  }
  if (debugEnabled > 0) log(`Invisibility removed for ${token.name}`)
}

/**
 * Remove hiding from a token's actor: the hidden and hiding statuses, midi's Hidden effect, and Perceptive's stealth.
 * @param tokenRef the token, or its uuid
 */
export async function removeHiddenCondition(tokenRef?: TokenOrDocument | string) {
  const token = tokenOf(tokenFor(tokenRef));
  if (!token) return;
  if (!token.actor) return
  if (CONFIG.statusEffects.find(se => se.id === "hidden")) {
    await toggleStatus(token.actor, "hidden", { active: false });
  }
  if (CONFIG.statusEffects.find(se => se.id === "hiding")) {
    await toggleStatus(token.actor, "hiding", { active: false });
  }
  // Try and remove hidden if set by another active effect
  await removeTokenConditionEffect(token, i18n(`midi-qol.hidden`) ?? "");
  if (installedModules.get("perceptive")) {
    //@ts-expect-error
    const api: any = game.modules.get("perceptive")?.api;
    api?.PerceptiveFlags.setPerceptiveStealthing(token.document, false);
  }
  if (debugEnabled > 0) log(`Hidden removed for ${token.name}`)
}

export async function removeTokenConditionEffect(token: Token.Implementation, condition: string) {
  if (!token) return;
  const named = Array.from(token.actor?.allApplicableEffects() ?? []).filter(ef => ef.name === condition);
  const hasEffect = named.find(ef => ef.active) ?? named[0];
  if (hasEffect) await deleteAppliedEffects(token.actor!, [hasEffect], { "expiry-reason": `midi-qol:removeTokenCondition:${condition}` });
}

export async function expireMyEffects(this: Workflow, effectsToExpire: string[]) {
  // Concentration checks are automated system responses, not player actions — don't expire effects.
  if (this.item?.flags?.[MODULE_ID]?.isConcentrationCheck) return;
  trace("expire.own", effectsToExpire.join("+"));
  const expireHit = effectsToExpire.includes("1Hit") && !this.effectsAlreadyExpired.includes("1Hit");
  const expireCritical = effectsToExpire.includes("1Critical") && !this.effectsAlreadyExpired.includes("1Critical");
  const expireFumble = effectsToExpire.includes("1Fumble") && !this.effectsAlreadyExpired.includes("1Fumble");
  let expireAnyAction = effectsToExpire.includes("1Action") && !this.effectsAlreadyExpired.includes("1Action");
  const expireBonusAction = (effectsToExpire.includes("1Action") || effectsToExpire.includes("Bonus Action")) && !this.effectsAlreadyExpired.includes("Bonus Action");
  const expireReaction = (effectsToExpire.includes("1Action") || effectsToExpire.includes("Reaction")) && !this.effectsAlreadyExpired.includes("Reaction");
  const expireTurnAction = (effectsToExpire.includes("1Action") || effectsToExpire.includes("Turn Action")) && !this.effectsAlreadyExpired.includes("Turn Action");
  const expireSpell = effectsToExpire.includes("1Spell") && !this.effectsAlreadyExpired.includes("1Spell");
  const expireAttack = effectsToExpire.includes("1Attack") && !this.effectsAlreadyExpired.includes("1Attack");
  // Judged with 1Attack: every path that expires it has settled the hits. A miss is an attack that hits no target.
  const expireMiss = expireAttack && !this.effectsAlreadyExpired.includes("1Miss");
  const missed = !!this.activity?.hasAttack && this.targets.count > 0 && !this.hitTargets.count && !this.hitTargetsEC?.count;
  const expireDamage = effectsToExpire.includes("DamageDealt") && !this.effectsAlreadyExpired.includes("DamageDealt");
  const expireInitiative = effectsToExpire.includes("Initiative") && !this.effectsAlreadyExpired.includes("Initiative");
  expireAnyAction ||= expireBonusAction || expireReaction || expireTurnAction;
  if (expireAnyAction) effectsToExpire.push("1Action");
  // Recorded as done with 1Action, or a later call in the same workflow expires them again
  if (expireBonusAction) effectsToExpire.push("Bonus Action");
  if (expireReaction) effectsToExpire.push("Reaction");
  if (expireTurnAction) effectsToExpire.push("Turn Action");
  if (expireMiss) effectsToExpire.push("1Miss");
  let allEffects = getAppliedEffects(this.actor, { includeEnchantments: true });
  const myExpiredEffects = allEffects?.filter(ef => {
    const specialDuration = foundry.utils.getProperty(ef.flags, "dae.specialDuration") as string[];
    if (!specialDuration || !specialDuration?.length) return false;
    return (expireAnyAction && specialDuration.includes("1Action")) ||
      (expireBonusAction && specialDuration.includes("Bonus Action") && this.activity.activation.type === "bonus") ||
      (expireReaction && specialDuration.includes("Reaction") && this.activity.activation.type === "reaction") ||
      (expireTurnAction && specialDuration.includes("Turn Action") && this.activity.activation.type === "action") ||
      (expireAttack && this.activity?.hasAttack && specialDuration.includes("1Attack")) ||
      // @ts-expect-error no dnd5e-types
      (expireSpell && this.item?.type === "spell" && specialDuration.includes("1Spell")) ||
      (expireAttack && this.activity?.hasAttack && specialDuration.includes(`1Attack:${this.activity?.actionType}`)) ||
      (expireHit && this.activity?.hasAttack && specialDuration.includes("1Hit") && this.hitTargets.count > 0) ||
      (expireHit && this.activity?.hasAttack && specialDuration.includes(`1Hit:${this.activity?.actionType}`) && this.hitTargets.count > 0) ||
      (expireMiss && missed && specialDuration.includes("1Miss")) ||
      (expireMiss && missed && specialDuration.includes(`1Miss:${this.activity?.actionType}`)) ||
      (expireCritical && this.activity?.hasAttack && specialDuration.includes("1Critical") && this.isCritical) ||
      (expireFumble && this.activity?.hasAttack && specialDuration.includes("1Fumble") && this.isFumble) ||
      (expireDamage && this.activity?.hasDamage && specialDuration.includes("DamageDealt")) ||
      (expireInitiative && specialDuration.includes("Initiative"))
  });
  if (debugEnabled > 1) debug("expire my effects", myExpiredEffects, expireAnyAction, expireAttack, expireHit);
  this.effectsAlreadyExpired = this.effectsAlreadyExpired.concat(effectsToExpire);
  if (myExpiredEffects?.length > 0) await expireEffects(this.actor, myExpiredEffects, { "expiry-reason": `midi-qol:${effectsToExpire}` });
}

export async function expireRollEffect(this: Actor.Implementation, rolltype: string, abilityId: string, success?: boolean) {
  const rollType = rolltype.charAt(0).toUpperCase() + rolltype.slice(1)
  trace("expire.roll", rollType);
  const expiredEffects = this.appliedEffects?.filter(ef => {
    const specialDuration = ef.flags?.dae?.specialDuration;
    if (!specialDuration) return false;
    if (specialDuration.includes(`is${rollType}`)) return true;
    if (specialDuration.includes(`is${rollType}.${abilityId}`)) return true;
    if (success === true && specialDuration.includes(`is${rollType}Success`)) return true;
    if (success === true && specialDuration.includes(`is${rollType}Success.${abilityId}`)) return true;
    if (success === false && specialDuration.includes(`is${rollType}Failure`)) return true;
    // Older DAE stored "is…Fail" (no -ure); effects with it still exist
    if (success === false && specialDuration.includes(`is${rollType}Fail`)) return true;
    if (success === false && specialDuration.includes(`is${rollType}Failure.${abilityId}`)) return true;
    return false;
  }).map(ef => ef.uuid);
  if (expiredEffects?.length > 0) {
    await unTimedExecuteAsGM("removeEffectUuids", {
      actorUuid: this.uuid,
      effects: expiredEffects,
      options: { "expiry-reason": `midi:special-duration:${rollType}:${abilityId}` }
    });
  }
}

/** The members that can be targets (with an actor, not a group…): every member of a token set, with a canvas token or not */
export function validTargetTokens(tokens?: Iterable<TokenOrDocument>): TokenDocumentSet {
  const members = tokens instanceof TokenDocumentSet ? tokens.documents : [...(tokens ?? [])];
  return new TokenDocumentSet(members.filter(token => !!token?.actor && isValidTarget(token, { standIns: true })));
}

/**
 * The user's targets, keeping those of `current` with no canvas token (on another level, reached through an opening in
 * a floor): they can't be the user's targets, so re-reading the user's must not drop them.
 */
export function userTargetsKeepingUndrawn(current?: Iterable<TokenOrDocument>): Set<TokenOrDocument> {
  // By document: a token on another scene can share a canvas token's id (a copied scene)
  // A token deleted since is not kept: only midi's own (no id) and those still in their scene
  const exists = (document: TokenDocument.Implementation) => !document.id || document.parent?.tokens.get(document.id) === document;
  const notDrawn = validTargetTokens(current).documents.filter(document => exists(document) && canvas?.tokens?.get(document.id!)?.document !== document);
  return new Set<TokenOrDocument>([...(game.user?.targets ?? []), ...notDrawn]);
}

/**
 * The actor an actor or token uuid names (a token's actor for a token); null for anything else.
 * @param uuid an actor or token uuid
 */
export function fromActorUuid(uuid?: string): Actor.Implementation | null {
  let doc = fromUuidSync(uuid);
  if (doc instanceof Actor) return doc;
  if (doc instanceof TokenDocument) return doc.actor;
  return null;
}

/**
 * The actor a uuid belongs to: the actor itself, a token's actor, an owned item's owner, or the actor holding an
 * effect (on it or on its item); null otherwise.
 * @param uuid an actor, token, item or effect uuid
 */
export function actorFromUuid(uuid?: string): any {
  let doc = fromUuidSync(uuid);
  if (doc instanceof Actor) return doc;
  if (doc instanceof TokenDocument) return doc.actor;
  if (doc instanceof Item) return doc.parent;
  if (doc instanceof ActiveEffect) {
    if (doc.parent instanceof Actor) return doc.parent;
    if (doc.parent?.parent instanceof Actor) return doc.parent.parent;
  }
  return null;
}

// Legacy roll-mode names (still passed by dnd5e/core) to Foundry 14 message modes, as literals (CONST.DICE_ROLL_MODES
// is deprecated). "roll" and undefined give undefined, so applyMode uses the core default.
/** An activity's roll mode whispering its card to the GMs and the owners of its actor and targets */
export const GM_OWNERS_MODE = "gmOwners";

export function rollModeToMessageMode(rollMode?: string): string | undefined {
  switch (rollMode) {
    case "publicroll": return "public";
    case "gmroll": return "gm";
    // An activity's "GM and owners": a GM message whispered to the owners as well (activities/usageCard.ts)
    case GM_OWNERS_MODE: return "gm";
    case "blindroll": return "blind";
    case "selfroll": return "self";
    case "roll": return undefined;
    default: return rollMode;
  }
}

/** ChatMessage.getSpeaker for any actor or token: Foundry handles unsaved ones, fvtt-types only declares stored documents. */
export function speakerFor(options: { actor?: Actor.Implementation | null, token?: TokenDocument.Implementation | Token.Implementation | null, scene?: Scene.Implementation | null, alias?: string }): ChatMessage.SpeakerData {
  // @ts-expect-error fvtt-types: getSpeaker accepts unsaved documents
  return ChatMessage.implementation.getSpeaker(options);
}

/** Whether a message mode is one of Foundry 14's (CONFIG.ChatMessage.modes); a legacy roll-mode name is not. */
export function isMessageMode(mode: string | undefined): mode is ChatMessage.Mode {
  return !!mode && mode in CONFIG.ChatMessage.modes;
}

/** A stored or legacy roll mode as a message mode; "roll", "default" and undefined give the core default */
export function toMessageMode(mode?: string): string {
  if (mode === "roll" || mode === undefined || mode === "default") return (safeGetGameSetting("core", "messageMode") as string) ?? "public";
  return rollModeToMessageMode(mode) ?? "public";
}

// A message mode as a legacy roll mode, for modules that still use them (monks-tokenbar: public is "roll").
// Legacy input passes through.
export function toLegacyRollMode(mode?: string): string {
  switch (mode) {
    case "public": case "ic": case "publicroll": case "roll": return "roll";
    case "gm": case "gmroll": return "gmroll";
    case "blind": case "blindroll": return "blindroll";
    case "self": case "selfroll": return "selfroll";
    default: return "roll";
  }
}
// fvtt-types has not yet added v14's ChatMessage.applyMode static.
type ChatMessageWithApplyMode = typeof ChatMessage & {
  applyMode(chatData: ChatMessage.CreateData, mode?: string): ChatMessage.CreateData;
};

export async function displayBeforeAfterRolls(data: {
  originalRoll: Roll,
  newRoll: Roll,
  rollMode: string,
  title: string,
  player: User.Implementation | undefined,
  options: any,
  actor: Actor.Implementation
}) {
  let { originalRoll, newRoll, rollMode, title, player, options, actor } = data;
  options ??= {};
  // The roll's own message data, less what would make this message that roll's (a save's type and its card link)
  const { type: _type, system: _system, ...messageData } = options.messageData ?? {};
  const newRollHTML = await midiRenderRoll(newRoll);
  const originalRollHTML = await midiRenderRoll(originalRoll);
  const chatData: any = foundry.utils.mergeObject(messageData, {
    flavor: `${title}`,
    speaker: speakerFor({ actor: actor }),
    content: `${originalRollHTML}<br>${newRollHTML}`,
    whisper: [player?.id ?? ""],
    rolls: [originalRoll, newRoll],
    sound: CONFIG.sounds.dice,
  }, { inplace: false });
  // @ts-expect-error originalRoll.options.rollMode is not typed
  const rawRollMode: string | undefined = originalRoll.options.rollMode || rollMode;
  (ChatMessage as ChatMessageWithApplyMode).applyMode(chatData, rollModeToMessageMode(rawRollMode));
  foundry.utils.setProperty(newRoll, `flags.${MODULE_ID}.chatMessageShown`, true);
  // A roll made for a use card is shown on the card, beside the roll it changed, to those its roll mode allows
  const card = options.card instanceof ChatMessage ? options.card : options.card ? fromUuidSync(options.card, { strict: false }) : undefined;
  if (card instanceof ChatMessage) {
    const users = game.users?.contents ?? [];
    const allowed = chatData.blind ? users.filter(u => u.isGM) : chatData.whisper?.length ? users.filter(u => chatData.whisper.includes(u.id)) : users;
    const anchor = options.anchor ?? "saves";
    const whisper = allowed.length === users.length ? [] : allowed.map(u => u.id!);
    // The card shows the roll itself: the note says what changed it, each total expanding to its roll's dice. A save's
    // names its target, so the card shows each viewer as much of it as of that target's save (applySaveVisibility).
    const bonuses = foundry.utils.escapeHTML((options.bonusLabels ?? []).join(", ") || title);
    let html = `<strong>${bonuses}</strong>: ${originalRoll.toAnchor().outerHTML} → ${newRoll.toAnchor().outerHTML}`;
    const targetUuid = anchor === "saves" ? tokenFor(actor)?.uuid : undefined;
    if (targetUuid) html = `<span data-midi-save-target="${targetUuid}">${html}</span>`;
    const note = await addCardNote(card, html, { anchor, whisper });
    if (note) return note;
  }
  return await ChatMessage.create<ChatMessage.CreateData>(chatData);
}

export function getOptionalCountRemainingShortFlag(actor: Actor.Implementation, flag: string, owner?: any) {
  const flagPrefix = `flags.${MODULE_ID}.optional.${flag}`;
  const countRemaining = getOptionalCountRemaining(actor, `${flagPrefix}.count`, owner) && getOptionalCountRemaining(actor, `${flagPrefix}.countAlt`, owner);
  return countRemaining;
}

function getOptionalItemUsesItemMatch(actor: Actor.Implementation, countValue: string, returnItem = false) {
  let itemNames = countValue.split(".");
  let itemName: string;
  let item: Item.Implementation;
  if (itemNames[1] === "identifier") {
    itemName = itemNames[2];
    // @ts-expect-error no dnd5e-types
    item = actor.items.find(i => i.identifier === itemName);
  } else if (itemNames[1] === "partialNameMatch") {
    itemName = itemNames[2];
    // @ts-expect-error no dnd5e-types
    item = actor.items.find(i => i.name.includes(itemName));
  } else if (itemNames[1] === "exactNameMatch") {
    itemName = itemNames[2];
    // @ts-expect-error no dnd5e-types
    item = actor.items.getName(itemName);
  } else {
    itemName = itemNames[1];
    // @ts-expect-error no dnd5e-types
    item = actor.items.getName(itemName);
  }
  if (returnItem) {
    if (!item) {
      const message = `midi-qol | removeEffectGranting | could not decrement uses for ${itemName} on actor ${actor.name}`;
      error(message);
      TroubleShooter.recordError(new Error(message), message);
      return undefined;
    } else {
      return item;
    }
  } else {
    // @ts-expect-error no dnd5e-types
    return item?.system.uses.value;
  }
}

function getOptionalActivityUsesActivityMatch(actor: Actor.Implementation, countValue: string, returnActivity = false) {
  let activityNames = countValue.split(".");
  let itemName: string;
  let activityName: string;
  let item: Item.Implementation | undefined;
  let activity: Activity | undefined;
  if (activityNames[1] === "identifier") {
    // Example: ActivityUses.identifier.special-mace.super-attack
    itemName = activityNames[2];
    activityName = activityNames[3];
    // @ts-expect-error no dnd5e-types
    item = actor.items.find(i => i.identifier === itemName);
    // @ts-expect-error no dnd5e-types
    activity = item?.system.activities?.contents?.find(a => a.identifier === activityName);
  } else if (activityNames[1] === "partialNameMatch") {
    // Example: ActivityUses.partialNameMatch.mace.super
    itemName = activityNames[2];
    activityName = activityNames[3];
    item = actor.items.find(i => i.name.includes(itemName));
    // @ts-expect-error no dnd5e-types
    activity = item?.system.activities?.contents?.find(a => a.name.includes(activityName));
  } else if (activityNames[1] === "id") {
    // Example: ActivityUses.id.iLKpfoGF7rGpvNWD.NegUUOdFH35S3xNi
    itemName = activityNames[2];
    activityName = activityNames[3];
    // @ts-expect-error no dnd5e-types
    activity = actor.items.get(itemName)?.system.activities?.get(activityName);
  } else if (activityNames[1] === "exactNameMatch") {
    // Example: ActivityUses.exactNameMatch.Special Mace.Super Attack
    itemName = activityNames[2];
    activityName = activityNames[3];
    item = actor.items.getName(itemName);
    // @ts-expect-error no dnd5e-types
    activity = item?.system.activities?.getName(activityName);
  } else {
    // Example: ActivityUses.Special Mace.Super Attack
    itemName = activityNames[1];
    activityName = activityNames[2];
    item = actor.items.getName(itemName);
    // @ts-expect-error no dnd5e-types
    activity = item?.system.activities?.getName(activityName);
  }
  if (returnActivity) {
    if (!activity) {
      const message = `midi-qol | removeEffectGranting | could not decrement uses for ${itemName}'s activity ${activityName} on actor ${actor.name}`;
      error(message);
      TroubleShooter.recordError(new Error(message), message);
      return undefined;
    } else {
      return activity;
    }
  } else {
    return activity?.uses.value;
  }
}
// `owner` is the document that holds the flag value (defaults to actor). Game-state checks
// (combat turns, reactions, item/activity uses) always use the actor.
export function getOptionalCountRemaining(actor: Actor.Implementation, flag: string, owner?: any) {
  const countValue = foundry.utils.getProperty(owner ?? actor, flag) as string;
  if (!countValue) return 1;
  if (Number.isNumeric(countValue)) return countValue;
  if (["each-round", "each-turn"].includes(countValue) && game.combat) {
    let usedFlag = flag.replace(".count", ".used");
    if (foundry.utils.getProperty(actor, usedFlag) === game.combat.uuid) return 0;
  } else if (["turn"].includes(countValue) && game.combat) {
    let usedFlag = flag.replace(".count", ".used");
    if (foundry.utils.getProperty(actor, usedFlag) === game.combat.uuid || game.combat?.turns[game.combat?.turn ?? ""]?.actor?.uuid !== actor?.uuid) return 0;
  } else if (countValue === "reaction") {
    return actor.flags?.[MODULE_ID]?.actions?.reactionCombatRound && needsReactionCheck(actor) ? 0 : 1;
  } else if (countValue === "bonusAction") {
    return actor.flags?.[MODULE_ID]?.actions?.bonusActionCombatRound && needsBonusActionCheck(actor) ? 0 : 1;
  } else if (countValue === "every") return 1;
  else if (countValue.startsWith("ActivityUses.")) return getOptionalActivityUsesActivityMatch(actor, countValue, false);
  else if (countValue.startsWith("ItemUses.")) return getOptionalItemUsesItemMatch(actor, countValue, false);
  if (countValue.startsWith("@")) {
    let result = foundry.utils.getProperty(actor?.system ?? {}, countValue.slice(1))
    return result;
  }
  return 1;
}

export async function removeEffectGranting(actor: Actor.Implementation, changeKey: string) {
  // @ts-expect-error fvtt-types v14 ActiveEffect
  const effect = actor.appliedEffects.find(ef => ef.system.changes.some(c => c.key.includes(changeKey)))
  if (effect === undefined) return;
  const effectData = effect.toObject();

  const count = effectData.system.changes.find(c => c.key.includes(changeKey) && c.key.endsWith(".count"));
  const countAlt = effectData.system.changes.find(c => c.key.includes(changeKey) && c.key.endsWith(".countAlt"));
  if (!count) {
    return expireEffects(actor, [effect], { "expiry-reason": "midi-qol:optionalConsumed" })
  }
  // The other count's reaction or bonus action is used even when this use ends the effect
  const useActions = async () => {
    if (count.value === "reaction" || countAlt?.value === "reaction") await setReactionUsed(actor);
    if (count.value === "bonusAction" || countAlt?.value === "bonusAction") await setBonusActionUsed(actor);
  };
  if (Number.isNumeric(count.value) || Number.isNumeric(countAlt?.value)) {
    if (Number(count.value) <= 1 || Number(countAlt?.value) <= 1) {
      await expireEffects(actor, [effect], { "expiry-reason": "midi-qol:optionalConsumed" });
      return useActions();
    } else if (Number.isNumeric(count.value)) {
      count.value = `${Number(count.value) - 1}`; // must be a string
    } else if (Number.isNumeric(countAlt?.value)) {
      countAlt!.value = `${Number(countAlt!.value) - 1}`; // must be a string
    }
    // @ts-expect-error fvtt-types v14 ActiveEffect
    await effect.update({ "system.changes": effectData.system.changes });
  }
  for (const value of [count.value, countAlt?.value]) {
    if (typeof value !== "string") continue;
    if (value.startsWith("ItemUses.")) {
      const item = getOptionalItemUsesItemMatch(actor, value, true);
      if (!item) return;
      await usesOf(item, { itemOnly: true })?.spend();
    } else if (value.startsWith("ActivityUses.")) {
      const activity = getOptionalActivityUsesActivityMatch(actor, value, true);
      if (!activity || typeof activity === "number") return;
      await usesOf(activity)?.spend();
    }
  }
  const actorUpdates: any = {};
  // Consume one charge of an @field. A value dnd5e derives from a stored `spent` (legendary resistances and actions)
  // is consumed through the `spent`: writing the derived value is dropped.
  const consumeField = (field: string) => {
    let key = field.slice(1);
    if (key.startsWith("system.")) key = key.replace("system.", "");
    const charges = foundry.utils.getProperty(actor?.system ?? {}, key) as number;
    if (!charges) return;
    const spentKey = key.replace(/\.value$/, ".spent");
    const spent = spentKey !== key ? foundry.utils.getProperty(actor?._source.system ?? {}, spentKey) : undefined;
    if (typeof spent === "number") actorUpdates[`system.${spentKey}`] = spent + 1;
    else actorUpdates[`system.${key}`] = charges - 1;
  };
  if (typeof count.value === "string" && count.value.startsWith("@")) consumeField(count.value);
  if (typeof countAlt?.value === "string" && countAlt.value.startsWith("@")) consumeField(countAlt.value);

  if (["turn", "each-round", "each-turn"].includes(count.value)) {
    actorUpdates[`${changeKey}.used`] = game.combat?.uuid;
  }
  if (["turn", "each-round", "each-turn"].includes(countAlt?.value ?? "")) {
    actorUpdates[`${changeKey}.used`] = game.combat?.uuid;
  }
  if (!foundry.utils.isEmpty(actorUpdates)) await actor.update(actorUpdates);

  await useActions();
}

export function hasEffectGranting(actor: Actor.Implementation, key: string, selector: string, owner?: any) {
  if (getOptionalCountRemainingShortFlag(actor, key, owner) <= 0) return false;
  const source = owner ?? actor;
  let changeKey = `${key}.${selector}`;
  let hasKey = foundry.utils.getProperty(source ?? {}, changeKey);
  if (hasKey !== undefined) return true;
  let allKey = selector.split(".");
  allKey[allKey.length - 1] = "all";
  changeKey = `${key}.${allKey.join(".")}`;
  hasKey = foundry.utils.getProperty(source ?? {}, changeKey);
  if (hasKey !== undefined) return hasKey;
  return false;
}

/**
 * A dnd5e config entry's label, localized (MidiQOL.configLabel): a damage type (else a healing type), a skill, an
 * ability, a condition; the id when there is none
 */
export function configLabel(kind: "damage" | "skill" | "ability" | "condition", id: string): string {
  type Entries = Record<string, { label?: string, name?: string } | undefined>;
  const config = CONFIG.DND5E as unknown as Record<string, Entries | undefined>;
  const entry = kind === "damage" ? config.damageTypes?.[id] ?? config.healingTypes?.[id]
    : config[{ skill: "skills", ability: "abilities", condition: "conditionTypes" }[kind]]?.[id];
  const label = entry?.label ?? entry?.name;
  return label ? game.i18n?.localize(label) ?? label : id;
}

export interface SpellSlot { key: string, level: number, value: number, max: number, pact: boolean }

/** The actor's spell slots with a maximum, levels 1–9 then the pact slots (MidiQOL.economy.spellSlots) */
export function spellSlots(actor: Actor.Implementation | null | undefined): SpellSlot[] {
  const spells = (actor?.system as { spells?: Record<string, { value?: number, max?: number, level?: number } | undefined> } | undefined)?.spells ?? {};
  const slots: SpellSlot[] = [];
  for (let level = 1; level <= 9; level++) {
    const slot = spells[`spell${level}`];
    if (Number(slot?.max)) slots.push({ key: `spell${level}`, level, value: Number(slot?.value ?? 0), max: Number(slot?.max), pact: false });
  }
  const pact = spells.pact;
  if (Number(pact?.max)) slots.push({ key: "pact", level: Number(pact?.level ?? 0), value: Number(pact?.value ?? 0), max: Number(pact?.max), pact: true });
  return slots;
}

/** The highest level the actor has a slot left for (pact slots too); 0 for none */
export function maxCastLevel(actor: Actor.Implementation): number {
  return Math.max(0, ...spellSlots(actor).filter(slot => slot.value > 0).map(slot => slot.level));
}

/** The reaction trigger types with their prompt and label (steps/reactionTriggers.ts) */
export const reactionTypes: Record<string, { prompt: string, triggerLabel: string }> = reactionTypeTable();

export function reactionPromptFor(triggerType: string): string {
  return reactionTrigger(triggerType)?.prompt ?? "midi-qol.reactionFlavorAttack";
}
export function reactionTriggerLabelFor(triggerType: string): string {
  return reactionLabelOf(triggerType);
}

/** The optional AC bonus key a reaction phase offers */
const optionalACKey = (triggerType: string): "acOnAttack" | "acOnHit" | undefined =>
  triggerType === "reactionattacked" ? "acOnAttack" : triggerType === "reaction" ? "acOnHit" : undefined;

/** rollBonuses contributors' AC bonuses for a defender: acOnAttack before the attack's result, acOnHit after a hit. */
async function acBonusCandidates(actor: Actor.Implementation, tokenUuid: string | undefined, triggerTokenUuid: string | null | undefined,
  triggerType: string, acRoll: Roll, options: any = {}): Promise<{ query: RollBonusQuery, phase: BonusPhase, candidates: OfferedBonus[] } | undefined> {
  const acKey = optionalACKey(triggerType);
  if (!acKey) return undefined;
  const phase: BonusPhase = acKey === "acOnAttack" ? "preResult" : "postResult";
  const query: RollBonusQuery = {
    kind: "ac", actor, token: tokenUuid ? tokenFor(tokenUuid) : undefined,
    target: triggerTokenUuid ? tokenFor(triggerTokenUuid) : undefined,
    workflow: options.workflow instanceof Workflow ? options.workflow : undefined, activity: options.activity, item: options.item
  };
  return { query, phase, candidates: await collectBonusCandidates(query, phase, acRoll) };
}

export async function doReactions(targetRef: TokenOrDocument | string, triggerTokenRef: string | null | undefined, triggeringRoll: Roll | null | undefined, triggerType: string, options: any = {}): Promise<{ name?: string, uuid?: string, ac?: number, itemName?: string }> {
  trace("reaction.ask", triggerType);
  const triggerTokenUuid = triggerTokenRef ?? undefined;
  const target = tokenOf(tokenFor(targetRef));
  try {
    const noResult = { name: undefined, uuid: undefined, ac: undefined };
    if (!target) return noResult;
    if (!target.actor || !target.actor.flags) return noResult;

    if (checkIncapacitated(target.actor, debugEnabled > 0, false)) return noResult;
    if (hasNoReactionsMarker(target.actor)) return noResult;
    // Another creature's trigger: its reactions about others only, no AC bonuses of its own
    const aboutToken = options.about instanceof TokenDocument ? options.about : undefined;
    const aboutOther = aboutToken && aboutToken !== target.document ? aboutToken : undefined;
    const sourceToken = triggerTokenUuid ? tokenFor(triggerTokenUuid) ?? undefined : undefined;
    let player = playerFor(tokenFor(target));
    const usedReaction = hasUsedReaction(target.actor);
    if (getReactionSetting(player) === "none") return noResult;
    if (!player?.active) player = answererFor(target);
    if (!player) return noResult;
    let reactions: ReactionItem[] = [];
    let reactionCount = 0;
    let reactionActivityList: ReactionItemReference[] = [];
    const reactionOffers = new Map<string, ResponseOffer>();
    let reactionQuery: ResponseQuery | undefined;
    try {
      // The reactions service's contributors, each candidate once, only those that could change the result
      reactionQuery = { workflow: options.workflow, target: target.document, actor: target.actor, triggerType, trigger: reactionTriggerLabelFor(triggerType), eventId: eventOfTrigger(triggerType), triggeringRoll, usedReaction, options,
        ...(aboutOther ? { about: aboutOther } : {}), ...(sourceToken ? { source: sourceToken } : {}) };
      const found = await collectResponses(reactionQuery);
      for (const { contributor, candidate } of found) {
        // An offer (not a whole activity) is shown in the same prompt and taken here
        if (candidate.offer) {
          reactionOffers.set(`${contributor}:${candidate.offer.key}`, candidate.offer);
          continue;
        }
        const activity = fromUuidSync(candidate.activityUuid, { strict: false }) as unknown as Activity | null;
        if (activity) reactions.push(activity);
      }
      if (debugEnabled > 0)
        warn(`doReactions ${triggerType} for ${target.actor.name} ${target.name}`, reactions);
      reactionActivityList = reactions.map(activity => {
        return activity.uuid;
      });
    } catch (err) {
      const message = `midi-qol | fetching reactions`;
      error(message);
      TroubleShooter.recordError(err, message);
    } finally {
      enableNotifications(true);
    }

    if (await asyncHooksCall("midi-qol.ReactionFilter", reactions, options, triggerType, reactionActivityList) === false) {
      console.warn("midi-qol | Reaction processing cancelled by Hook");
      return { name: "Filter", ac: 0, uuid: undefined };
    }
    reactionCount = (reactionActivityList?.length ?? 0) + reactionOffers.size;
    if (!usedReaction && !aboutOther) {
      const midiFlags = target.actor.flags[MODULE_ID];
      reactionCount = reactionCount + Object.keys(midiFlags?.optional ?? [])
        .filter(flag => {
          const acKey = optionalACKey(triggerType);
          if (!(acKey && midiFlags?.optional?.[flag][acKey])) return false;
          if (!midiFlags?.optional[flag].count) return true;
          return getOptionalCountRemainingShortFlag(target.actor!, flag) > 0;
        }).length;
      // @ts-expect-error no dnd5e-types
      const acNow = await new Roll(`${target.actor.system.attributes.ac.value}`).roll();
      reactionCount += (await acBonusCandidates(target.actor, tokenFor(target)?.uuid ?? undefined, triggerTokenRef, triggerType, acNow, options))?.candidates.length ?? 0;
    }

    // A failed save's bonuses are asked with its reactions, so the request goes with no reaction on offer
    if (options.failedSaveBonus) reactionCount += 1;
    if (reactionCount <= 0) return noResult;
    const workflow: Workflow | undefined = options.workflow ?? Workflow.workflowFor(options?.activity);
    // The reacting player sees the card as it is now
    await workflow?.flushCardWrites();

    let chatMessage: ChatMessage.Implementation | undefined;
    // What acts on the creature, if its user may know (an unseen attacker isn't named, nor its total)
    const attacker = triggerTokenUuid ? tokenOf(tokenFor(triggerTokenUuid)) : undefined;
    const seen = attacker && attacker !== target ? canSee(target, attacker, { forceVision: true }) : true;
    const named = reveals({ subject: "attacker", user: player, caster: workflow?.actor ?? undefined, target: target.actor, seen });
    const itemName = named ? (options.item?.name ?? "unknown") : i18n("midi-qol.UnseenSource");
    // About another creature: it is named with what happens to it, and the reactor can react
    // (a cast's prompt already names the reactor)
    const aboutKey = `midi-qol.reactionAbout.${reactionTriggerLabelFor(triggerType)}`;
    const reactionFlavor = aboutOther && game.i18n?.has(aboutKey)
      ? game.i18n.format("midi-qol.reactionFlavorOther", { subjectName: aboutOther.name, about: game.i18n.format(aboutKey, { itemName }), actorName: target.name })
      : game.i18n?.format(reactionPromptFor(triggerType), { itemName, actorName: target.name });
    const chatData: ChatMessage.CreateData = {
      content: reactionFlavor,
      whisper: [player.id]
    };

    if (configSettings.showReactionChatMessage) {
      chatMessage = await ChatMessage.create(chatData) as ChatMessage.Implementation;
    }
    const rollOptions = showReactionAttackRollOptions;

    let content: string | undefined = reactionFlavor;
    if (named && ["isHit", "isMissed", "isCrit", "isFumble", "isAttacked"].includes(reactionTriggerLabelFor(triggerType))) {
      switch (configSettings.showReactionAttackRoll) {
        case "all":
          content = `${reactionFlavor} - ${i18n(rollOptions.all)} ${triggeringRoll?.total ?? ""}`;
          break;
        case "allCrit":
          //@ts-expect-error
          const criticalString = triggeringRoll?.isCritical ? `<span style="color: green">(${i18n("DND5E.Critical")})</span>` : "";
          content = `${reactionFlavor} - ${i18n(rollOptions.all)} ${triggeringRoll?.total ?? ""} ${criticalString}`;
          break;
        case "d20":
          //@ts-expect-error
          const theRoll = triggeringRoll?.terms[0]?.results ? triggeringRoll.terms[0].results[0].result : triggeringRoll?.terms[0]?.total ? triggeringRoll.terms[0].total : "";
          content = `${reactionFlavor} ${i18n(rollOptions.d20)} ${theRoll}`;
          break;
        default:
          content = reactionFlavor;
      }
    }

    // Asked through the request core: its deadline is the reaction timeout, a claim (a reaction chosen)
    // stops it, a GM answers from the player list, a time-out or disconnect is "no reaction"
    const reactingUser = player;
    const offerChoices = [...reactionOffers].map(([key, offer]) => {
      const cost = offerCostBadges(offer.cost);
      return { key, label: offer.label, img: offer.img, description: offer.description, badges: cost.badges, reaction: cost.reaction, ...(offer.standingKey ? { standingKey: offer.standingKey } : {}), ...(offer.canMatter === false ? { canMatter: false } : {}) };
    });
    const data = { ...reactionRequestData(target, triggerTokenUuid, content ?? "", triggerType, reactionActivityList, options), reactionOffers: offerChoices };
    const single = () => askReactionUser(reactingUser, data, { owner: options.workflow, actorUuid: target.actor?.uuid ?? undefined, tokenUuid: target.document.uuid ?? undefined, label: content ?? "", what: `${triggerType} for ${target.name}` });
    // A save's reactions are batched per event (one request per user, a section per creature)
    const ticket: ReactionTicket | undefined = options.reactionTicket;
    let result: any = ticket ? await ticket.ask({ user: reactingUser, data, single, own: !!options.failedSaveBonus }) : await single();
    if (chatMessage) void chatMessage.delete();
    // Offers chosen: taken here, on the asking client (the use's), in the order shown; a reaction used with them keeps its name
    // A save its bonuses turned into a success: the saveFailed offers chosen with them are dropped (nothing spent)
    const offerKeys: string[] = result?.saveSucceeded ? [] : result?.offerKeys ?? (result?.offerKey ? [result.offerKey] : []);
    const savePart = result?.saveRoll ? { saveRoll: result.saveRoll, saveSucceeded: result.saveSucceeded } : {};
    if (offerKeys.length && reactionQuery) {
      const { offerKey: _key, offerKeys: _keys, ...answered } = result ?? {};
      let combined: any = answered?.name && answered.name !== "None" ? answered : {};
      // Each offer's new AC is the creature's AC with its own change: several add up
      // @ts-expect-error no dnd5e-types
      const baseAC = Number(target.actor.system.attributes.ac?.value ?? 10);
      for (const key of offerKeys) {
        const offer = reactionOffers.get(key);
        if (!offer) continue;
        try {
          const taken: any = (await offer.take(reactionQuery)) ?? {};
          const ac = taken.ac === undefined ? combined.ac : (combined.ac ?? baseAC) + (taken.ac - baseAC);
          combined = { ...combined, ...taken, name: combined.name ?? taken.name ?? offer.label, ...(ac === undefined ? {} : { ac }) };
        } catch (err) {
          TroubleShooter.recordError(err, `doReactions | ${offer.label}`);
        }
      }
      result = combined.name ? { ...combined, ...savePart } : { ...noResult, ...savePart };
    }
    if (result?.name) {
      let count = 100;
      do {
        await busyWait(50); // allow pending transactions to complete
        count -= 1;
      } while (globalThis.DAE.actionQueue.remaining && count);
      target.actor.reset();
      workflow?.actor.reset();
    }
    return result;
  } catch (err) {
    const message = `doReactions error ${triggerType} for ${target?.name} ${triggerTokenUuid}`;
    TroubleShooter.recordError(err, message);
    throw err;
  }
}

/** One creature's reactions asked of `user`: the request core's deadline, the GM's none/choose, "no reaction" on failure */
function askReactionUser(user: User.Implementation, data: object, about: { owner?: object, actorUuid?: string, tokenUuid?: string, label: string, what: string }): Promise<ReactionResult> {
  const noResult: ReactionResult = { name: undefined, uuid: undefined, ac: undefined };
  const request = askUser<ReactionResult>(user, {
    type: REACTIONS_REQUEST, data, kind: "reaction", owner: about.owner, actorUuid: about.actorUuid, tokenUuid: about.tokenUuid,
    label: about.label, timeoutMs: (configSettings.reactionTimeout ?? defaultTimeout) * 1000, fallback: () => noResult,
    gmChoices: {
      none: () => noResult,
      // The GM picks the reaction on their own screen, as for a creature with no player
      choose: async () => {
        const gm = preferredActiveGM();
        if (!gm) return noResult;
        return (await askUser<ReactionResult>(gm, { type: REACTIONS_REQUEST, data, kind: "reaction", label: about.label, timeoutMs: 0, fallback: () => noResult }).settled).value;
      }
    }
  });
  // A request that couldn't be settled (its fallback failed too) is no reaction
  return request.settled.then(settled => settled.value ?? noResult, err => {
    TroubleShooter.recordError(err, `doReactions | ${about.what}`);
    return noResult;
  });
}

/** Several creatures' reactions asked of one user in one request (a section each), answered in order */
export function askReactionGroup(user: User.Implementation, sections: object[], about: { owner?: object, label: string }): Promise<ReactionResult[]> {
  const none = () => sections.map((): ReactionResult => ({ name: undefined }));
  const request = askUser<ReactionResult[]>(user, {
    type: REACTIONS_GROUP_REQUEST, data: { sections }, kind: "reaction", owner: about.owner, label: about.label,
    timeoutMs: (configSettings.reactionTimeout ?? defaultTimeout) * 1000, fallback: none,
    gmChoices: {
      none,
      choose: async () => {
        const gm = preferredActiveGM();
        if (!gm) return none();
        return (await askUser<ReactionResult[]>(gm, { type: REACTIONS_GROUP_REQUEST, data: { sections }, kind: "reaction", label: about.label, timeoutMs: 0, fallback: none }).settled).value;
      }
    }
  });
  return request.settled.then(settled => Array.isArray(settled.value) ? settled.value : none(), err => {
    TroubleShooter.recordError(err, `doReactions | group for ${user.name}`);
    return none();
  });
}

export type ReactionResult = { name?: string, uuid?: string, ac?: number, itemName?: string, itemUuid?: string, offerKey?: string, offerKeys?: string[], saveRoll?: string, saveSucceeded?: boolean,
  /** The target's acOnAttack flag gives the attack Disadvantage: the attacker's use applies it */
  imposeDisadvantage?: boolean };

/** A response offer as the reacting client sees it: chosen, its key goes back to the asking client */
export type ResponseOfferChoice = { key: string, label: string, img?: string, description?: string, badges?: string[], reaction?: boolean, standingKey?: string, canMatter?: boolean };

/** The offers a player is shown: those that can't change the outcome only with their Show every bonus offer on */
export function offersThatMatter(offers: ResponseOfferChoice[]): ResponseOfferChoice[] {
  if (safeGetGameSetting(MODULE_ID, "ShowAllBonusOffers")) return offers;
  return offers.filter(offer => offer.canMatter !== false);
}

/** The request type a reacting client answers (GMAction registers its handler) */
export const REACTIONS_REQUEST = "midi-qol.reactions";
/** Several creatures' reactions in one request (one prompt, a section each) */
export const REACTIONS_GROUP_REQUEST = "midi-qol.reactionGroup";
/** A player's Active Defence roll, asked through the request core (GMAction._D20Roll answers it) */
export const DEFENCE_REQUEST = "midi-qol.defence";
/** Optional bonuses after a failed save, asked of the actor's player through the request core (GMAction._bonusCheck) */
export const BONUS_REQUEST = "midi-qol.bonus";
/** A concentration roll asked of the concentrating creature's player through the request core (GMAction.rollConcentration) */
export const CONCENTRATION_REQUEST = "midi-qol.concentration";

/**
 * What the reacting client needs: the workflow, item and activity as ids and uuids, and only plain data (jsonSafe). The
 * options reach the reaction's own use, so a class instance in them (CAT's bonus session in workflowOptions.cat) would
 * arrive as a plain copy that the reaction's use then treats as its own.
 */
function reactionRequestData(target: Token.Implementation, triggerTokenUuid: string | undefined, reactionFlavor: string, triggerType: string, reactionActivityList: ReactionItemReference[], options: any) {
  const { workflow, item, activity, reactionTicket: _ticket, ...rest } = options ?? {};
  const sent: any = jsonSafe(rest) ?? {};
  if (item instanceof CONFIG.Item.documentClass) sent.itemUuid = item.uuid;
  if (activity?.uuid) sent.activityUuid = activity.uuid;
  if (workflow) {
    sent.workflowId = workflow.id;
    sent.itemCardUuid ??= workflow.itemCardUuid;
    // Where that use runs: the reaction's use asks there (Counterspell's fails)
    sent.triggeringUserId = game.user?.id;
  }
  return { tokenUuid: target.document.uuid, reactionFlavor, triggerTokenUuid, triggerType, reactionActivityList, options: sent };
}

export interface ReactionStandingRow { standingKey: string, label: string, choice: StandingChoice, askOnly: boolean }

/** The reaction prompt's rows by match key (an activity's uuid, an offer's key), with the creature's standing choices */
export function reactionStandingRows(actor: Actor.Implementation, activities: Activity[], offers: ResponseOfferChoice[]): { rows: Map<string, ReactionStandingRow> } {
  const rows = new Map<string, ReactionStandingRow>();
  for (const activity of activities) {
    const item = activity.item;
    const system = item?.system as { identifier?: string, level?: number } | undefined;
    const itemKey = system?.identifier || item?.name?.slugify() || "";
    // A spell slot, an area or a destination: choices of its own, so never taken unasked
    const askOnly = (String(item?.type) === "spell" && (system?.level ?? 0) > 0) || !!activity.target?.template?.type || isActivityType(activity, "teleport");
    const standingKey = `reaction:${itemKey}:${activity.id}`;
    rows.set(activity.uuid, { standingKey, label: `${item?.name ?? ""}: ${activity.name ?? ""}`, choice: reactionStanding(actor, standingKey, askOnly), askOnly });
  }
  for (const offer of offers) {
    // An AC bonus is the same choice as in the bonus prompt (a flag's by its name)
    const standingKey = offer.standingKey ?? (offer.key.startsWith("ac:") ? offer.key.slice(3) : `offer:${offer.key}`);
    rows.set(offer.key, { standingKey, label: offer.label, choice: reactionStanding(actor, standingKey, false), askOnly: false });
  }
  return { rows };
}

export async function promptReactions(
  tokenUuid: string,
  reactionActivityList: ReactionItemReference[],
  triggerTokenUuid: string | undefined,
  reactionFlavor: string,
  triggerType: string,
  options: any = {}
) {
  try {
    const startTime = Date.now();
    const target = fromUuidSync(tokenUuid) as TokenDocument.Implementation | undefined;
    const actor = target?.actor;
    if (!actor) return;
    const usedReaction = hasUsedReaction(actor);
    let result;
    let reactionActivities: Activity[] = [];
    enableNotifications(false);
    try {
      enableNotifications(false);
      for (let ref of reactionActivityList) {
        if (typeof ref === "string") reactionActivities.push((await fromUuid(ref)) as unknown as Activity);
        else {
          // An object reference (the older form, still used by macros) is its activity when the uuid resolves: the
          // dialog reads the activity's item.
          const activity = "uuid" in ref && ref.uuid ? await fromUuid(ref.uuid) : undefined;
          reactionActivities.push((activity ?? ref) as unknown as Activity);
        }
      };
    } finally {
      enableNotifications(true);
    }
    const reactionOffers: ResponseOfferChoice[] = offersThatMatter(Array.isArray(options.reactionOffers) ? options.reactionOffers : []);
    // The AC bonuses (optional flags with acOnAttack/acOnHit, rollBonuses' ac candidates) are choices in the same prompt
    const acKey = optionalACKey(triggerType);
    // @ts-expect-error no dnd5e-types
    const acNow = await new Roll(`${actor.system.attributes.ac.value}`).roll();
    const acBonuses = !usedReaction && acKey ? await acBonusCandidates(actor, tokenUuid, triggerTokenUuid, triggerType, acNow, options) : undefined;
    const acChoices: ResponseOfferChoice[] = (acBonuses?.candidates ?? []).filter(c => c.optional).map(c => ({ key: `ac:${c.id}`, label: `${i18n("DND5E.AC")}: ${c.label}`,
      description: c.description, img: c.img, reaction: true, standingKey: standingKey(c) }));
    const chosenAC: string[] = [];
    let activityResult: any;
    // Offers chosen with an activity or AC bonus: their keys go back to the asking client
    let otherOffers: string[] = [];
    // The creature's standing choices on its rows: never hidden, always/next ticked, no prompt when all decided
    const standing = reactionStandingRows(actor, reactionActivities, [...reactionOffers, ...acChoices]);
    reactionActivities = reactionActivities.filter(activity => standing.rows.get(activity.uuid)?.choice !== "never");
    const shownOffers = [...reactionOffers, ...acChoices].filter(offer => standing.rows.get(offer.key)?.choice !== "never");
    if (reactionActivities.length > 0 || shownOffers.length > 0) {
      if (await asyncHooksCall("midi-qol.ReactionFilter", reactionActivities, options, triggerType, reactionActivityList) === false) {
        console.warn("midi-qol | Reaction processing cancelled by Hook");
        return { name: "Filter" };
      }
      const skipDialog = [...reactionActivities.map(a => a.uuid), ...shownOffers.map(o => o.key)].every(key => ["always", "next"].includes(standing.rows.get(key)?.choice ?? "ask"));
      result = await reactionDialog(actor, triggerTokenUuid, reactionActivities, reactionFlavor, triggerType, { ...options, tokenUuid, reactionOffers: shownOffers, standing: { rows: standing.rows, skipDialog } });
      // "next" is used once: back to ask
      const takenKeys = new Set<string>([...(result.offerKeys ?? (result.offerKey ? [result.offerKey] : [])), ...(result.uuid ? [result.uuid] : [])]);
      for (const [key, row] of standing.rows) if (row.choice === "next" && takenKeys.has(key)) await setStandingChoice(actor, row.standingKey, "ask", row.label);
      const endTime = Date.now();
      if (debugEnabled > 0) warn("promptReactions | reaction processing returned after ", endTime - startTime, result)
      const keys: string[] = result.offerKeys ?? (result.offerKey ? [result.offerKey] : []);
      for (const key of keys) if (key.startsWith("ac:")) chosenAC.push(key.slice(3));
      otherOffers = keys.filter(key => !key.startsWith("ac:"));
      const withOffers = (answer: any) => otherOffers.length ? { ...answer, offerKey: otherOffers[0], offerKeys: otherOffers } : (({ offerKey: _k, offerKeys: _ks, ...rest }) => rest)(answer);
      if (!chosenAC.length && (result.uuid || otherOffers.length)) return withOffers(result);
      if (result.uuid) activityResult = withOffers(result);
    }
    const offersPart = otherOffers.length ? { offerKey: otherOffers[0], offerKeys: otherOffers } : {};
    const nothingElse = () => activityResult ?? { name: "None", ...offersPart };
    if (usedReaction) return nothingElse();
    // The chosen AC bonus, and the forced (automatic) ones, applied by the bonus engine with no prompt of its own
    if (acBonuses?.candidates.length) {
      const newAC = await offerRollBonuses(acNow, { query: acBonuses.query, phase: acBonuses.phase, candidates: acBonuses.candidates,
        // @ts-expect-error no dnd5e-types
        title: `${actor.name} - ${i18n("DND5E.AC")} ${actor.system.attributes.ac.value}`, rollType: "roll", card: options.itemCardUuid, anchor: "hits", preChosen: chosenAC });
      if (debugEnabled > 0) warn("promptReactions | returned via bonus prompt ", Date.now() - startTime);
      // Only return the AC result if the user actually used an optional bonus (AC changed)
      if (foundry.utils.getProperty(newAC, `options.${MODULE_ID}.imposeDisadvantage`)) return { name: actor.name, uuid: actor.uuid, ...(activityResult ?? {}), imposeDisadvantage: true, ...offersPart };
      if (newAC.total !== acNow.total) return { name: actor.name, uuid: actor.uuid, ...(activityResult ?? {}), ac: newAC.total, ...offersPart };
      return nothingElse();
    }
    const endTime = Date.now();
    if (debugEnabled > 0) warn("promptReactions | returned no result ", endTime - startTime)
    return nothingElse();
  } catch (err) {
    const message = `promptReactions ${tokenUuid} ${triggerType} ${reactionActivityList}`;
    TroubleShooter.recordError(err, message);
    throw err;
  }
}

/**
 * The user who acts for a token's actor, as `playerForActor` chooses.
 * @param target the token
 */
/**
 * One of the effects, asked of the actor's player (else the GM) as image buttons with the player save countdown
 * (MidiQOL.pickEffect); undefined when closed or not answered
 * @param actor the creature whose choice it is
 * @param effects those offered
 * @param options `content`: a line above the buttons; `timeout`: seconds (default the player save time-out)
 */
export async function pickEffect<E extends ActiveEffect.Implementation>(actor: Actor.Implementation | undefined, effects: E[], options: { content?: string, timeout?: number } = {}): Promise<E | undefined> {
  if (!effects.length) return undefined;
  const uuid = await askOwner<string>(actor, { form: DOCUMENT_BUTTONS_FORM, kind: "choice", title: `${i18n("CONTROLS.CommonSelect")} ${i18n("DOCUMENT.ActiveEffect")}`,
    classes: ["midi-qol-choose-effect"], position: { width: 220 },
    content: options.content ?? "", buttons: effects.map(effect => ({ action: effect.uuid ?? "", label: effect.name })),
    timeoutMs: (options.timeout ?? configSettings.playerSaveTimeout ?? 0) * 1000, fallback: () => null });
  return effects.find(effect => effect.uuid === uuid);
}

export function playerFor(target?: TokenOrDocument | null): User | null | undefined {
  return playerForActor(target?.actor);
}

/**
 * Who answers for an actor now (MidiQOL.answererFor): its player (playerForActor) when connected, else the preferred
 * active GM (the *Preferred GM* setting, else the active GM)
 * @param target the actor, or a token of it
 */
export function answererFor(target?: Actor | TokenOrDocument | null): User.Implementation | undefined {
  const actor = target instanceof Actor ? target : target?.actor;
  const player = playerForActor(actor) as User.Implementation | undefined;
  return player?.active ? player : preferredActiveGM() ?? undefined;
}

/**
 * The user who acts for an actor: a player whose character it is or who owns it, active ones first; else the active GM.
 * @param actor the actor; none gives undefined
 */
export function playerForActor(actor?: Actor | null): User | undefined {
  if (!actor) return undefined;
  let user: User.Implementation | undefined;
  const OWNERSHIP_LEVELS = CONST.DOCUMENT_OWNERSHIP_LEVELS
  const ownwership = actor.ownership;
  // An active user with the actor as character, an active owner, an inactive user with it as character, any owner,
  // an active player with default ownership; else the active GM
  if (actor.hasPlayerOwner) user = game.users?.find(u => u.character?.id === actor?.id && u.active);
  if (!user)
    user = game.users?.players.find(p => p.active && ownwership[p.id ?? ""] === OWNERSHIP_LEVELS.OWNER)
  if (!user)
    user = game.users?.players.find(p => p.character?.id === actor?.id);
  if (!user)
    user = game.users?.players.find(p => ownwership[p.id ?? ""] === OWNERSHIP_LEVELS.OWNER)
  if (!user && ownwership.default === OWNERSHIP_LEVELS.OWNER) {
    user = game.users?.players.find(p => p.active && ownwership[p.id as string] === OWNERSHIP_LEVELS.INHERIT)
  }
  if (!user) user = preferredActiveGM() ?? undefined;
  return user;
}

/** The scene of the actor's token: its own for a token actor; for a linked actor, the viewed scene when it has a token
 *  there, else the active scene if it is placed there, else any scene it is placed on. Undefined when it isn't placed. */
function actorTokenScene(actor: Actor.Implementation): Scene.Implementation | undefined {
  if (actor.isToken) return actor.token?.parent ?? undefined;
  if (actor.getActiveTokens(false, true).length) return canvas?.scene ?? undefined;
  const placed = (scene: Scene.Implementation | null | undefined) => !!scene?.tokens.some(t => t.actorLink && t.actorId === actor.id);
  if (placed(game.scenes?.active)) return game.scenes!.active!;
  return game.scenes?.find(scene => placed(scene));
}

/**
 * Whether a use needs its creature's scene to be the one viewed: it can affect something other than its user, places
 * an area or creatures, or is a spell (other modules' reactions to a casting look at the viewed scene)
 */
export function useNeedsScene(activity: Activity | undefined | null): boolean {
  if (!activity) return true;
  if (itemIsSpell(activity.item) || ["summon", "cast"].includes(activity.type)) return true;
  return activityHasAreaTarget(activity) || activity.target?.affects?.type !== "self";
}

/**
 * A GM using an item for a creature whose token is on a scene they aren't viewing: other modules' reaction checks
 * (Gambit's Premades), animations and placement only look at the scene being viewed. View that scene first ("viewed"),
 * use it anyway ("use"), or don't ("cancel"); "here" when there is nothing to ask.
 */
export async function confirmUseOffScene(actor: Actor.Implementation | null | undefined): Promise<"here" | "viewed" | "use" | "cancel"> {
  if (!game.user?.isGM || !actor || !canvas?.scene) return "here";
  const scene = actorTokenScene(actor);
  if (!scene || scene.id === canvas.scene.id) return "here";
  const choice = await foundry.applications.api.DialogV2.wait({
    window: { title: i18n("midi-qol.UseOffScene.Title") },
    position: { width: 420 },
    content: `<p>${i18nFormat("midi-qol.UseOffScene.Content", { actor: actor.name ?? "", scene: scene.name ?? "" })}</p>`,
    buttons: [
      { action: "view", label: i18n("midi-qol.UseOffScene.View"), default: true },
      { action: "use", label: i18n("midi-qol.UseOffScene.Use") },
      { action: "cancel", label: i18n("Cancel") }
    ],
    rejectClose: false
  });
  if (choice === "view") {
    await scene.view();
    return "viewed";
  }
  return choice === "use" ? "use" : "cancel";
}

/**
 * A GM using a reaction for a token on a scene they aren't viewing: view that scene first (targeting, placement and
 * animations need it), use the reaction anyway, or don't use it. The requesting client's timeout is held meanwhile.
 */
async function confirmReactionScene(tokenUuid: string | undefined): Promise<boolean> {
  if (!game.user?.isGM || !tokenUuid) return true;
  const token = fromUuidSync(tokenUuid) as TokenDocument.Implementation | null;
  const scene = token?.parent;
  if (!scene || scene.id === canvas?.scene?.id) return true;
  {
    const choice = await foundry.applications.api.DialogV2.wait({
      window: { title: i18n("midi-qol.ReactionScene.Title") },
      position: { width: 420 },
      content: `<p>${i18nFormat("midi-qol.ReactionScene.Content", { token: token.name ?? "", scene: scene.name ?? "" })}</p>`,
      buttons: [
        { action: "view", label: i18n("midi-qol.ReactionScene.View"), default: true },
        { action: "run", label: i18n("midi-qol.ReactionScene.Run") },
        { action: "skip", label: i18n("midi-qol.ReactionScene.Skip") }
      ],
      rejectClose: false
    });
    if (choice === "view") {
      await scene.view();
      return true;
    }
    return choice === "run";
  }
}

/** The request's own state, not the reaction use's options: who was asked, the offers, why, the triggering use */
const REQUEST_STATE = ["incoming", "tokenUuid", "reactionOffers", "standing", "cause", "opportunity", "workflow", "workflowId", "activity", "activityUuid", "sourceItemUuid"];
function useOptionsOf<T extends object>(options: T): T {
  const out = { ...options };
  for (const key of REQUEST_STATE) Reflect.deleteProperty(out, key);
  return out;
}

/**
 * Ask on this client which of an actor's reactions (and response offers) to take, and use a chosen activity here,
 * targeting the trigger's token (or the actor's own for a self reaction).
 * @param actor the reacting actor
 * @param triggerTokenUuid the token whose action triggered the reaction
 * @param reactionActivities the activities offered
 * @param rollFlavor text shown in the dialog
 * @param triggerType the reaction trigger, recorded on the reaction's use
 * @param options `timeout`: seconds to answer (default the reaction timeout setting); `tokenUuid`: the reacting token; `reactionOffers`: response offers listed too; `workflow`: the triggering use; the rest go into the reaction's `midiOptions`
 * @returns `{ name: "None" }` when nothing is taken; else the used activity's `name`, `uuid`, `itemName` and `itemUuid`, with `offerKey`/`offerKeys` for chosen offers
 */
export async function reactionDialog(
  actor: Actor.Implementation,
  triggerTokenUuid: string | undefined,
  reactionActivities: Activity[],
  rollFlavor: string,
  triggerType: string,
  options: any = {}
) {
  const noResult = { name: "None" };
  try {
    let timeout = (options.timeout ?? configSettings.reactionTimeout ?? defaultTimeout);
    return new Promise((resolve, reject) => {
      // The ticked rows: offers go back to the asking client, an activity is used here
      const callback = async function (dialog, chosen) {
        const buttons: any[] = (Array.isArray(chosen) ? chosen : [chosen]).filter(Boolean);
        const offerButtons = buttons.filter(b => b.offerKey);
        const offerKeys: string[] = offerButtons.map(b => b.offerKey);
        const offerPart = offerKeys.length ? { offerKey: offerKeys[0], offerKeys } : {};
        const activity = buttons.map(b => reactionActivities.find(i => i.uuid === b.key)).find(Boolean);
        // Claimed: the requester's deadline stops. Refused: a GM or the time-out answered already, so it isn't used too
        const incoming: IncomingRequest | undefined = options.incoming;
        if (!activity && !offerKeys.length) {
          resolve(noResult);
          return;
        }
        if (incoming && !(await incoming.claim())) {
          resolve(noResult);
          return;
        }
        // Only offers: the asking client takes them
        if (!activity) {
          dialog.close();
          resolve({ name: offerButtons[0].name, ...offerPart });
          return;
        }
        if (activity) {
          dialog.close();
          // For Cast activities that don't override targeting, resolve the effective target type from the spell
          let effectiveTargetType = activity.target?.affects?.type;
          // @ts-expect-error no dnd5e-types for _source.target.override
          if (isActivityType(activity, "cast") && !activity._source?.target?.override) {
            // @ts-expect-error no dnd5e-types for CastActivity.cachedSpell / spell
            const spell: Item.Implementation | undefined = activity.cachedSpell ?? fromUuidSync(activity.spell?.uuid);
            if (spell) {
              // @ts-expect-error no dnd5e-types for item.system.activities
              const activities = spell.system?.activities;
              const activityList = (activities instanceof Collection) ? activities.contents : Object.values(activities ?? {});
              const spellActivity = activityList.find((a: any) => a.canUse) ?? activityList[0];
              if (spellActivity?.target?.affects?.type) effectiveTargetType = spellActivity.target.affects.type;
            }
          }
          // Targeting another creature, placing an area or teleporting needs the reacting token's scene; a self-only
          // reaction (Shield) is used from any scene
          const needsScene = effectiveTargetType !== "self" || !!activity.target?.template?.type || isActivityType(activity, "teleport");
          if (needsScene && !(await confirmReactionScene(options.tokenUuid))) {
            resolve(offerKeys.length ? { name: offerButtons[0].name, ...offerPart } : noResult);
            return;
          }
          const itemRollOptions = foundry.utils.mergeObject({
            createWorkflow: true,
            configureDialog: !buttons.some(b => b.auto),
            checkGMStatus: false,
            targetUuids: effectiveTargetType !== "self" ? [triggerTokenUuid] : [tokenOf(tokenFor(actor, { create: true }))?.document?.uuid],
            isReaction: true,
            workflowOptions: { targetConfirmation: "none" },
            ignoreUserTargets: true
          }, useOptionsOf(options));
          // Every reaction's use knows what it answers: the trigger (tags.use.reaction: Sentinel's Halt, "isOpportunity")
          // and the use that triggered it, where it runs (Counterspell's fails)
          const triggeringWorkflowId = options.workflow?.id ?? options.workflowId;
          foundry.utils.mergeObject(itemRollOptions, { workflowOptions: { reactionTrigger: reactionTriggerLabelFor(triggerType),
            ...(triggeringWorkflowId ? { triggeringWorkflowId, triggeringUserId: options.triggeringUserId ?? game.user?.id } : {}) } });
          let result: any = noResult;
          if (activity.item instanceof CONFIG.Item.documentClass) {
            const config = { midiOptions: itemRollOptions };
            result = await completeActivityUse(activity, config, {}, { systemCard: false });
            const workflow = result;  // a reaction is always used locally, so this is the workflow
            const offersOnly = offerKeys.length ? { name: offerButtons[0].name, ...offerPart } : noResult;
            // completeActivityUse resolves a finished use (its run ended, its card written), an aborted one, or none at its timeout
            if (workflow?.aborted) resolve(offersOnly);
            else if (workflow) resolve({ name: workflow.activity.name, uuid: workflow.activity.uuid, itemName: workflow.activity.item.name, itemUuid: activity.item.uuid, ...offerPart })
            else resolve(offersOnly);
          }
        }
        resolve(noResult)
      };
      // Declined (button, close), or closed because the request was answered for the player: no reaction from here
      const noReaction = async function () {
        resolve(noResult);
      }
      // Every row decided (always / next): taken without a prompt, one reaction at most
      // chosenByPlayer: rows the player ticked in another prompt (a failed save's), used as chosen (their usage dialogs too)
      const standing: { rows: Map<string, ReactionStandingRow>, skipDialog?: boolean, chosenByPlayer?: boolean } | undefined = options.standing;
      if (standing?.skipDialog) {
        let reactionTaken = false;
        const chosen: any[] = [];
        for (const activity of reactionActivities) {
          const spends = activity.activation?.type === "reaction";
          if (spends && reactionTaken) continue;
          reactionTaken ||= spends;
          chosen.push({ key: activity.uuid, name: activity.name, auto: !standing.chosenByPlayer });
        }
        for (const offer of (options.reactionOffers ?? []) as ResponseOfferChoice[]) {
          if (offer.reaction && reactionTaken) continue;
          reactionTaken ||= !!offer.reaction;
          chosen.push({ offerKey: offer.key, name: offer.label, auto: !standing.chosenByPlayer });
        }
        void callback({ close() { } }, chosen);
        return;
      }
      // The inbox (the hub, while it runs): one reaction or offer picked there, else this dialog
      const incoming = options.incoming as IncomingRequest | undefined;
      const offers = (options.reactionOffers ?? []) as ResponseOfferChoice[];
      const inline = incoming?.present({
        title: `${actor.name}: ${i18n("midi-qol.ReactionDialog.Title")}`,
        hint: rollFlavor ? new DOMParser().parseFromString(rollFlavor, "text/html").body.textContent?.trim() || undefined : undefined,
        choices: [
          ...reactionActivities.map(a => ({ value: `a:${a.uuid}`, label: a.item && a.item.name !== a.name && a.name ? `${a.item.name}: ${a.name}` : (a.item?.name ?? a.name ?? ""), img: a.item?.img ?? undefined })),
          ...offers.map(o => ({ value: `o:${o.key}`, label: o.label }))
        ]
      });
      if (inline) {
        void inline.then(picked => {
          if (picked === undefined) return showDialog();
          const value = picked[0];
          if (!value) return noReaction();
          const activity = value.startsWith("a:") ? reactionActivities.find(a => a.uuid === value.slice(2)) : undefined;
          const offer = value.startsWith("o:") ? offers.find(o => o.key === value.slice(2)) : undefined;
          void callback({ close() { } }, [activity ? { key: activity.uuid, name: activity.name } : { offerKey: offer?.key, name: offer?.label }]);
        });
        return;
      }
      showDialog();
      function showDialog() {
      const dialog = new ReactionDialog({
        actor,
        tokenUuid: options.tokenUuid,
        targetObject: this,
        title: i18n("midi-qol.ReactionDialog.Title"),
        activities: reactionActivities,
        offers: options.reactionOffers ?? [],
        standing: options.standing,
        content: rollFlavor,
        callback,
        close: noReaction,
        timeout,
        // Asked by another client (or this one) through the request core: its deadline, shown; it decides time-outs
        countdown: options.incoming ? options.incoming.countdown() ?? null : undefined
      });
      (options.incoming as IncomingRequest | undefined)?.onSettled(() => {
        dialog.closedForGM = true;
        void dialog.close();
      });
      dialog.render({ force: true });
      }
    });
  } catch (err) {
    const message = `reactionDialog error ${actor?.name} ${actor?.uuid} ${triggerTokenUuid}`;
    TroubleShooter.recordError(err, message);
    throw err;
  }
}

export class ReactionDialog extends HandlebarsApplicationMixin(ApplicationV2) {
  /** Closed because the GM answered for the player (not the player's own decline). */
  closedForGM?: boolean;
  startTime: number;
  endTime: number;
  countdown: DialogCountdown | undefined;
  timeRemaining: number;

  data: {
    actor: Actor.Implementation,
    /** The reacting token: its name titles the dialog */
    tokenUuid?: string,
    activities: Activity[],
    /** Offers (not whole activities): chosen, the asking client takes them */
    offers?: ResponseOfferChoice[],
    /** Each row's standing choice, by match key */
    standing?: { rows: Map<string, ReactionStandingRow> },
    title: string,
    content: HTMLElement,
    callback: () => {},
    close: () => void,
    buttons: any,
    completed: boolean,
    timeout: number,
    timeRemaining: number,
    /** The request's display-only countdown; null: the request has no deadline; undefined: its own (a direct call) */
    countdown?: DialogCountdown | null
  }

  constructor(data) {
    super(data);
    this.data = data;
    this.timeRemaining = this.data.timeout;
    this.startTime = this.endTime = Date.now();
    this.data.completed = false;
    this.countdown = this.data.countdown === undefined
      ? new DialogCountdown({ seconds: this.data.timeout ?? 0, onExpire: () => this.close() })
      : this.data.countdown ?? undefined;
  }

  static PARTS = {
    dialog: {
      id: "dialog-reaction",
      classes: ["dialog", "midi-qol", "reaction"],
      template: "modules/midi-qol/templates/dialog.hbs"
    }
  };

  _configureRenderParts(options) {
    const parts = super._configureRenderParts(options);
    // The bonus prompt's look (rows, ticked and applied)
    if (parts.dialog) {
      parts.dialog.template = "modules/midi-qol/templates/bonus-prompt.hbs";
      parts.dialog.classes = [...(parts.dialog.classes ?? []), "midi-qol-bonus-prompt"];
    }
    return parts;
  }

  static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions = {
    position: {
      width: 400,
      height: "auto" as "auto"
    }
  };

  get title() {
    const token = this.data.tokenUuid ? fromUuidSync(this.data.tokenUuid) as TokenDocument.Implementation | null : null;
    const who = token?.name ?? this.data.actor?.name;
    return who ? `${who}: ${this.data.title ?? "Dialog"}` : this.data.title ?? "Dialog";
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    for (const button of Array.from(this.element.querySelectorAll(".dialog-button"))) {
      button.addEventListener("click", this._onClickButton.bind(this));
    }
    wirePools(this.element);
    wireStandingSelects(this.element, this.data.actor);
    this.element.querySelector("[data-bonus-action='apply']")?.addEventListener("click", () => {
      const ticked = Array.from(this.element.querySelectorAll<HTMLInputElement>("input[name='bonus']:checked")).map(input => this.data.buttons[input.value]).filter(Boolean);
      // Nothing ticked: as declining
      if (!ticked.length) return void this.close();
      void this.submit(ticked);
    });
    this.element.querySelector("[data-bonus-action='skip']")?.addEventListener("click", () => void this.close());
    this.countdown?.attach(this.element);
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    this.data.buttons = this.data.activities.reduce((acc: {}, activity) => {
      let name = `${activity.item.name}: ${activity.name ?? activity.actionName}`;
      // @ts-expect-error no dnd5e-types
      if (activity.item.system.linkedActivity) {
        // @ts-expect-error no dnd5e-types
        const linked = activity.item.system.linkedActivity;
        name = `${linked.item.name}: ${linked.name ?? linked.actionName}`;
      }
      acc[foundry.utils.randomID()] = {
        img: activity.item.img,
        name,
        value: activity.name ?? activity.actionName,
        key: activity.uuid,
        callback: this.data.callback,
        cost: activityCostBadges(activity, { usedAs: "reaction" })
      }
      return acc;
    }, {});
    for (const offer of this.data.offers ?? []) {
      this.data.buttons[foundry.utils.randomID()] = { img: offer.img, name: offer.label, tooltip: offer.description, offerKey: offer.key, callback: this.data.callback,
        cost: { badges: offer.badges ?? [], reaction: offer.reaction ?? false } };
    }
    {
      let reactionTicked = false;
      const entries = Object.entries(this.data.buttons).map(([id, button]: [string, any]) => {
        const row = this.data.standing?.rows.get(button.key ?? button.offerKey);
        // An offer's cost comes as its badges and whether it takes the reaction: its pool is this creature's reactions
        const pools: PromptPools | undefined = button.cost?.pools ?? (button.cost?.reaction ? actionPool(this.data.actor, "reaction") : undefined);
        // Always / next: ticked (one reaction at most)
        let checked = row?.choice === "always" || row?.choice === "next";
        if (checked && button.cost?.reaction) checked = !reactionTicked && (reactionTicked = true);
        return {
          id, img: button.img, label: foundry.utils.escapeHTML(button.name ?? ""), tooltip: button.tooltip, badges: button.cost?.badges ?? [], pools: poolsAttr(pools), checked,
          ...(row ? { standingKey: row.standingKey, standingLabel: row.label, choice: row.choice, choices: standingChoiceOptions(row.askOnly ? ASK_ONLY_CHOICES : REACTION_CHOICES) } : {})
        };
      });
      return { ...context, content: this.data.content, entries, skipLabel: "midi-qol.PlayerWaits.Choice.none", timeRemaining: this.timeRemaining };
    }
  }


  _onClickButton(event: Event) {
    // @ts-expect-error I know more than you, machine
    const id = event.currentTarget!.dataset.button;
    const button = this.data.buttons[id];
    debug("Reaction dialog button clicked", id, button, Date.now() - this.startTime)
    // No reaction: closing unanswered declines it
    if (button?.decline) return this.close();
    this.submit(button);
  }

  async submit(button) {
    try {
      this.countdown?.stop();
      // One button, or the ticked rows, which share the dialog's callback
      const callback = Array.isArray(button) ? button[0]?.callback ?? this.data.callback : button.callback;
      debug("ReactionDialog submit", Date.now() - this.startTime, callback)
      if (callback) {
        this.data.completed = true;
        // The callback closes the dialog once it has the reaction
        await callback(this, button);
        if (this.rendered) this.close();
      }
    } catch (err: any) {
      const message = `Reaction dialog submit`;
      TroubleShooter.recordError(err, message);
      ui.notifications?.error(err);
      error(err);
      this.data.completed = false;
      this.close()
    }
  }

  async close() {
    this.countdown?.stop();
    debug("Reaction Dialog close ", Date.now() - this.startTime, this.data.completed)
    if (!this.data.completed && this.data.close) {
      this.data.close();
    }
    return super.close();
  }
}

/**
 * The actor's concentration effect, for `itemRef` (an item, its uuid or its name) if given; undefined if none
 * @param actor the concentrating actor; none gives undefined
 * @param itemRef limits the answer to concentration on this item; a name is looked up among the items concentrated on
 */
export function getConcentrationEffect(actor?: Actor.Implementation | null, itemRef?: Item.Implementation | string): ActiveEffect.Implementation | undefined {
  let item: Item.Implementation | undefined;
  if (!actor) return;
  if (typeof itemRef === "string") {
    item = fromUuidSync(itemRef) as Item.Implementation | undefined;
    // @ts-expect-error no dnd5e-types
    if (!item) item = actor.concentration.items?.find(i => i.name === itemRef)
  } else item = itemRef;
  // Never a transfer effect. Active ones only, as dnd5e's Actor#concentration counts them: an expired, disabled or
  // suppressed one is not concentration, and a recast of the same spell must not be linked to it.
  if (!item?.id)
    return actor?.effects.find(ef => ef.active && ef.statuses.has(systemConcentrationId));
  else {
    return actor?.effects.find(ef => ef.active && ef.statuses.has(systemConcentrationId)
      && (ef.flags?.dnd5e?.item?.id === item.id)
    );
  }
}

async function confirm(title: string = "Are you sure", { content, defaultYes } = { content: "", defaultYes: true }): Promise<any> {
  // Foundry 14's DialogV2.confirm has no defaultYes: the default button is set on the button
  return DialogV2.confirm({
    window: { title: title ?? "Confirm" },
    content,
    yes: { default: defaultYes !== false },
    no: { default: defaultYes === false }
  });
}
/**
 * The helpers every condition has, besides its data: what the sandbox gives (buildEvalSandbox) and what the condition
 * editor offers and accepts as known, from this one table. `value` is read per evaluation (`sandbox`: that condition's data).
 */
interface ConditionHelper { detail: string, info: string, asyncOnly?: boolean, value: (sandbox: AnyMutableObject) => unknown }
const CONDITION_HELPERS: Record<string, ConditionHelper> = {
  Roll: { detail: "class", info: "Foundry's Roll class", value: () => Roll },
  findNearby: { detail: "(disposition, token, distance, options?) => Token[]", info: "Tokens within `distance` of a token (or its uuid). Disposition is relative to that token by default: -1 finds those hostile to it. options: includeIncapacitated, canSee, isSeen, includeToken, relative, maxSize", value: () => findNearby },
  findNearbyCount: { detail: "(disposition, token, distance, options?) => number", info: "How many tokens findNearby finds", value: () => findNearbyCount },
  checkNearby: { detail: "(disposition, token, distance, options?) => boolean", info: "Whether findNearby finds any", value: () => checkNearby },
  hasCondition: { detail: "(creature, statusId) => 0 | 1", info: "1 when a creature (actor, token or uuid) has the status and isn't immune to it", value: () => hasCondition },
  checkDefeated: { detail: "(creature) => 0 | 1", info: "1 when a creature (actor, token or uuid) is defeated (dead)", value: () => checkDefeated },
  checkIncapacitated: { detail: "(creature) => string | false", info: "The incapacitating condition a creature (actor, token or uuid) has, else false", value: () => checkIncapacitated },
  canSee: { detail: "(a, b) => boolean", info: "Whether a creature sees another (tokens, uuids, actors, or a condition's source, target, self...)", value: () => (a: unknown, b: unknown) => {
    // A condition's creature is a view with its token; an actor is its token on the scene
    const tokenOfCreature = (c: unknown): TokenOrDocument | undefined => {
      if (typeof c === "string") return tokenFor(c) ?? undefined;
      if (c instanceof Actor) return tokenFor(c as Actor.Implementation) ?? undefined;
      if (c instanceof TokenDocument || c instanceof Token) return c as TokenOrDocument;
      return (c as { token?: TokenOrDocument } | undefined)?.token;
    };
    const from = tokenOfCreature(a), to = tokenOfCreature(b);
    if (!from || !to) return false;
    try { return canSee(from, to); } catch { return false; }
  } },
  canSense: { detail: "(a, b) => boolean", info: "Whether a token senses another (tokens or uuids)", value: () => canSense },
  seesPoint: { detail: "(creature, point) => boolean", info: "Whether a creature could see a point (its senses, walls, darkness): Hypnotic Pattern's seesPoint(target, w?.template?.object?.center)",
    value: () => (a: { token?: TokenOrDocument } | TokenOrDocument | undefined, p: { x: number, y: number } | undefined) => !!a && !!p && canSeePoints(((a as { token?: TokenOrDocument }).token ?? a) as TokenOrDocument, [p]) },
  held: { detail: "(creature) => Set<string>", info: "The ids of the items a creature (actor or token) holds: its active weapon set's main and off hand",
    value: () => (c: unknown) => { const actor = c instanceof Actor ? c : (c as { actor?: unknown } | undefined)?.actor;
      if (!(actor instanceof Actor)) return new Set<string>(); const { main, off } = heldIn(actor); return new Set([main?.id, off?.id].filter((id): id is string => !!id)); } },
  getDistance: { detail: "(a, b, options?) => number", info: "The distance between two tokens (tokens or uuids: tokenUuid, targetUuid), as midi measures range", value: () => getDistance },
  computeDistance: { detail: "(a, b, options?) => number", info: "The centre-to-centre distance between two tokens (getDistance is preferred)", value: () => computeDistance },
  checkActivityRange: { detail: "(activity, token, targets) => object", info: "Whether targets are in an activity's range", value: () => checkActivityRange },
  checkDistance: { detail: "(a, b, distance, options?) => boolean", info: "Whether two tokens (tokens or uuids) are within a distance", value: () => checkDistance },
  fromUuidSync: { detail: "(uuid) => Document | null", info: "A document by its uuid", value: () => fromUuidSync },
  nonWorkflowTargetedToken: { detail: "string", info: "The uuid of the user's first targeted token (outside a use)", value: () => game.user?.targets.first()?.document.uuid },
  combat: { detail: "Combat | null", info: "The running combat (game.combat once started), null when none has started: `!combat` for out of combat", value: () => game.combat?.started ? game.combat : null },
  evalRaceOrType: { detail: "(actor) => string", info: "A character's race, else a creature's type", value: () => raceOrType },
  // The condition's own creature (the target: its kinds) unless one is named first: isA("elf", "fiend"), isA(source, "undead")
  isA: { detail: "(creature?, ...types) => boolean", info: "Whether a creature (the condition's target when none is named) is any of these types, subtypes or species", value: sandbox => (...args: unknown[]) => isA(typeof args[0] === "string" || Array.isArray(args[0]) ? (sandbox as { target?: unknown }).target : args.shift(), ...args) },
  evalTypeOrRace: { detail: "(actor) => string", info: "A creature's type, else a character's race", value: () => typeOrRace },
  evalTypeOrRaceEval: { detail: "(actor) => string", info: "As evalTypeOrRace (older name)", value: () => typeOrRace },
  sizeNumeric: { detail: "(size) => number", info: "A size as a number (tiny 0 ... gargantuan 5)", value: () => sizeNumeric },
  error: { detail: "(...args) => void", info: "console.error", value: () => console.error },
  warn: { detail: "(...args) => void", info: "console.warn", value: () => console.warn },
  log: { detail: "(...args) => void", info: "console.log", value: () => console.log },
  // Promise-returning helpers only work where the expression can await them
  contestedRoll: { detail: "(options) => Promise<object>", info: "A contested roll between two creatures (conditions that can await only)", asyncOnly: true, value: () => contestedRoll },
  confirm: { detail: "(title, { content }) => Promise<boolean>", info: "Ask the user to confirm (conditions that can await only)", asyncOnly: true, value: () => confirm }
};

/** The condition helpers and what they are, for the condition editor */
export function conditionHelpers(): Record<string, { detail: string, info: string, asyncOnly?: boolean }> {
  return Object.fromEntries(Object.entries(CONDITION_HELPERS).map(([name, { detail, info, asyncOnly }]) => [name, { detail, info, ...(asyncOnly ? { asyncOnly } : {}) }]));
}

function buildEvalSandbox(sandbox: AnyMutableObject, asyncEval: boolean): AnyMutableObject {
  const extras: AnyMutableObject = {};
  for (const [name, helper] of Object.entries(CONDITION_HELPERS)) if (asyncEval || !helper.asyncOnly) extras[name] = helper.value(sandbox);
  // A new object over the caller's data, never merged into it: a second evaluation of merged data recurses into the
  // Combat left there and throws on its read-only properties. The helpers win over same-named data.
  // Defined, not assigned: assigning over an inherited getter with no setter (a deprecated name) throws
  const evalSandbox = Object.create(sandbox);
  for (const [name, value] of Object.entries(extras)) Object.defineProperty(evalSandbox, name, { value, writable: true, enumerable: true, configurable: true });
  return evalSandbox;
}

/** Condition data whose functions are all midi's helpers, and read-only methods of midi's values a condition may call */
const CONDITION_NAMESPACES = ["dice", "MidiQOL"];
const CONDITION_METHODS = ["triggerFacts"];

function mySafeEvalImpl(expression: string, sandbox: AnyMutableObject, onErrorReturn: any, asyncEval: boolean): any {
  const label = asyncEval ? "asyncMySafeEval" : "mySafeEval";
  const coerceNumeric = (result: any) => Number.isNumeric(result) ? Number(result) : result;
  const handleError = (err: any, refused = false) => {
    // @ts-expect-error sandbox confuses
    const message = `midi-qol | ${label} | activation condition (${expression}) ${refused ? "refused (not approved)" : "error"}, actorUuid: ${sandbox.actorUuid} itemUuid: ${sandbox.item?.uuid} targetUuid: ${(sandbox.target as { uuid?: string } | undefined)?.uuid}`;
    if (!refused) console.warn(message, err);
    // A rule's condition that throws is told loudly, once (lib/entries/engine.ts)
    if (!refused) ruleReportOf(sandbox)?.("throws", expression, err instanceof Error ? err.message : String(err));
    TroubleShooter.recordError(err, message);
  };
  if (asyncEval) {
    expression = expression.replace(/confirm\((.*)\)/g, "await confirm($1)");
  } else if (expression.includes("Roll(")) {
    error("safeEval | Roll expressions are not supported", expression)
    expression = expression.replaceAll(/evaluate\s*\({\s*async:\s* false\s*}\)/g, "evaluateSync({strict: false})")
    error("Expression replaced with ", expression);
  }
  const evalSandbox = buildEvalSandbox(sandbox, asyncEval);
  if (MidiQOL.logEvaluationData) console.log(`MidiQOL ${label}`, { expression, sandbox: evalSandbox });
  // The conditions service (services/conditions): DAE's evaluator by default
  const result = evaluateCondition({ expression, sandbox: evalSandbox, isAsync: asyncEval, onErrorReturn, onError: handleError,
    namespaces: CONDITION_NAMESPACES, methods: CONDITION_METHODS });
  const done = (r: any) => {
    if (MidiQOL.logEvaluationData) console.log(`MidiQOL ${label}`, { result: r });
    return coerceNumeric(r);
  };
  return asyncEval ? Promise.resolve(result).then(done) : done(result);
}

async function asyncMySafeEval(expression: string, sandbox: AnyMutableObject, onErrorReturn?: any): Promise<any> {
  return mySafeEvalImpl(expression, sandbox, onErrorReturn, true);
};

function mySafeEval(expression: string, sandbox: AnyMutableObject, onErrorReturn?: any): any {
  return mySafeEvalImpl(expression, sandbox, onErrorReturn, false);
};

export async function evalReactionActivationCondition(workflow: Workflow, condition: string | undefined | boolean, target: TokenOrDocument, options: any = {}): Promise<boolean> {
  if (options.errorReturn === undefined) options.errorReturn = false
  if (typeof condition === "string") {
    const { condition: current, replaced } = currentReactionCondition(condition);
    for (const old of replaced)
      deprecation(`midi-qol | the reaction trigger "${old}" in a reaction condition is now "${DEPRECATED_REACTION_LABELS[old]}": ${options.item?.name ?? "an item"}'s condition still uses the old name`, { since: RELEASES.first, until: RELEASES.renames, once: true });
    condition = current;
  }
  return evalActivationCondition(workflow, condition, target, options);
}
export async function evalActivationCondition(workflow: Workflow | undefined, condition: string | undefined | boolean, target?: TokenOrDocument, options: any = {}): Promise<boolean> {
  if (condition === undefined || condition === "" || condition === true) return true;
  if (condition === false) return false;
  // options.self: the creature whose condition this is (a reactor), when it isn't the one using the activity
  const conditionData = createConditionData({ workflow, target, actor: workflow?.actor, extraData: options?.extraData, item: options.item, ...(options.self ? { self: options.self } : {}) });
  options.errorReturn ??= true;
  const returnValue = await evalCondition(condition, conditionData, options);
  return returnValue;
}

/**
 * Whether a creature is any of `types`, whatever their case: one of its kinds (its type, a subtype, its species). The
 * creature: a condition's creature (target, source, actor...: its `kinds`), or a token or actor.
 */
export function isA(creature: unknown, ...types: unknown[]): boolean {
  const held: unknown = creature && typeof creature === "object" && "kinds" in creature ? creature.kinds : undefined;
  const kinds = held instanceof Set ? held : creature instanceof Actor || creature instanceof TokenDocument || creature instanceof foundry.canvas.placeables.Token ? creatureKinds(creature) : new Set<string>();
  return types.flat().some(type => typeof type === "string" && kinds.has(type.trim().toLocaleLowerCase()));
}

/**
 * A creature's type in lower case (dnd5e's `details.type.value`), else its race or species name; "" for none.
 * @param entity the actor, its token, or a uuid
 */
export function typeOrRace(entity: TokenOrDocument | Actor | string): string {
  const actor = getActor(entity);
  const systemData = actor?.system;
  if (!systemData) return "";
  // @ts-expect-error no dnd5e-types
  if (systemData.details?.type?.value) return systemData.details?.type?.value?.toLocaleLowerCase() ?? "";
  // cater to dnd5e 2.4+ where race can be a string or an Item
  // @ts-expect-error no dnd5e-types
  else return (systemData.details?.race?.name ?? systemData.details?.race)?.toLocaleLowerCase() ?? "";
}

/** An actor's size as dnd5e's actorSizes `numerical` (undefined: none known) */
export function sizeRankOf(actor: Actor | null | undefined): number | undefined {
  // @ts-expect-error no dnd5e-types
  const size: unknown = actor?.system?.traits?.size;
  return typeof size === "string" ? sizeNumeric(size) : undefined;
}

/**
 * A size's dnd5e `numerical` rank (tiny 0 ... gargantuan 5); undefined when the size is unknown.
 * @param size an actorSizes key ("lg") or its localized label ("Large"), any case
 */
export function sizeNumeric(size: string): number | undefined {
  const s = size?.toLowerCase();
  if (!s) return undefined;
  const actorSizes = GameSystemConfig.actorSizes;
  // Direct key match (e.g. "sm", "lg", "grg")
  if (actorSizes[s]?.numerical !== undefined) return actorSizes[s].numerical;
  // Long form match (e.g. "small", "gargantuan") — compare against labels
  for (const [, config] of Object.entries(actorSizes)) {
    if (game.i18n!.localize(config.label).toLowerCase() === s) return config.numerical;
  }
  return undefined;
}

/**
 * A creature's race or species name in lower case, else its type (dnd5e's `details.type.value`); "" for none.
 * @param entity the actor, its token, or a uuid
 */
export function raceOrType(entity: TokenOrDocument | Actor | string): string {
  const actor = getActor(entity);
  const systemData = actor?.system;
  if (!systemData) return "";
  // @ts-expect-error no dnd5e-types
  if (systemData.details?.race) return (systemData.details?.race?.name ?? systemData.details?.race)?.toLocaleLowerCase() ?? "";
  // @ts-expect-error no dnd5e-types
  return systemData.details?.type?.value?.toLocaleLowerCase() ?? "";
}

/**
 * Everything a creature is, lower case: its type, each subtype ("human, shapechanger"), a custom type, and its
 * species' name and identifier (a condition's `kinds`, what isA tests). dnd5e takes a creature's type from its species
 * (characters, and NPCs given one), so a human fighter is humanoid and human; raceOrType says only one of them.
 */
export function creatureKinds(entity: TokenOrDocument | Actor | string | null | undefined): Set<string> {
  const kinds = new Set<string>();
  const add = (value: unknown) => { for (const word of typeof value === "string" ? value.split(",") : []) if (word.trim()) kinds.add(word.trim().toLocaleLowerCase()); };
  // @ts-expect-error no dnd5e-types
  const details = (entity ? getActor(entity) : undefined)?.system?.details;
  add(details?.type?.value);
  add(details?.type?.subtype);
  add(details?.type?.custom);
  add(details?.race?.name ?? details?.race);
  add(details?.race?.system?.identifier);
  return kinds;
}

/**
 * The damage types of damage rolls, else of an activity: written to `rollData` (damageTypes, defaultDamageType) when
 * given, else returned.
 */
export function collectDamageTypes(
  damageRolls: {
    options?: { type?: string };
    parts?: string[];
  }[] = [],
  activity?: Activity,
  rollData?: {
    damageTypes?: { [key: string]: boolean };
    defaultDamageType?: { [key: string]: boolean };
    [key: string]: any;
  }
): void | { damageTypes: { [key: string]: boolean }, defaultDamageType?: { [key: string]: boolean } } {
  if (damageRolls.length) return collectDamageRollsDamageTypes(damageRolls, rollData);
  else if (activity) return collectActivityDamageTypes(activity, rollData);
  else if (rollData) {
    rollData.defaultDamageType ??= {};
    rollData.damageTypes ??= {};
    return;
  }
  return { damageTypes: {}, defaultDamageType: {} };
}

function collectDamageRollsDamageTypes(
  damageRolls: {
    options?: { type?: string };
    parts?: string[];
  }[] = [],
  rollData?: {
    damageTypes?: { [key: string]: boolean };
    defaultDamageType?: { [key: string]: boolean };
    [key: string]: any;
  }
): void | { damageTypes: { [key: string]: boolean }, defaultDamageType?: { [key: string]: boolean } } {
  const existingTypes = rollData?.damageTypes ?? {};
  const damageTypes: { [key: string]: boolean } = { ...existingTypes };
  let defaultType: string | undefined = undefined;

  for (const roll of damageRolls) {
    const type = roll.options?.type;
    if (type && !defaultType) defaultType = type;
    if (type) damageTypes[type] = true;

    for (const part of roll.parts ?? []) {
      if (!part?.length) continue;
      const match = [...part.matchAll(/\[([^\]]+)\]/g)].map(m => m[1].trim().toLowerCase());
      for (const partType of match) {
        if (!defaultType) defaultType = partType;
        damageTypes[partType] = true;
      }
    }
  }

  const defaultDamageType = defaultType ? { [defaultType]: true } : {};

  if (rollData) {
    rollData.damageTypes = damageTypes;
    rollData.defaultDamageType ??= defaultDamageType;
    return;
  }
  return { damageTypes, defaultDamageType };
}

function collectActivityDamageTypes(
  activity: Activity,
  rollData?: {
    damageTypes?: { [key: string]: boolean };
    defaultDamageType?: { [key: string]: boolean };
    [key: string]: any;
  }
): void | { damageTypes: { [key: string]: boolean }, defaultDamageType?: { [key: string]: boolean } } {
  if (!activity || !["attack", "damage", "heal", "save"].includes(activity.type)) {
    if (rollData) {
      rollData.defaultDamageType ??= {};
      rollData.damageTypes ??= {};
      return;
    }
    return { defaultDamageType: {}, damageTypes: {} };
  }
  const returnDamageTypes = {};
  let returnDefaultDamageType: { type?: boolean } | undefined = undefined;

  const partTypes = (part: any) => {
    if (part.types.size > 1) console.debug("MidiQOL collectActivityDamageTypes: Multiple damage types available for selection; cannot properly evaluate; damageTypes will grab the first of multiple ones");

    const type = part.types.first();
    if (type) {
      if (!returnDefaultDamageType) returnDefaultDamageType = { [type]: true };
      returnDamageTypes[type] = true;
    }
    const formula = part.custom?.formula;
    if (formula && formula !== "") {
      const match = [...formula.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1].trim().toLowerCase());
      for (const m of match) {
        if (!returnDefaultDamageType) returnDefaultDamageType = { [m]: true };
        returnDamageTypes[m] = true;
      }
    }
  }

  if (isActivityType(activity, "heal")) partTypes(activity.healing);
  else for (const part of activity.damage?.parts ?? []) partTypes(part);
  if (rollData) {
    rollData.damageTypes = returnDamageTypes;
    rollData.defaultDamageType ??= returnDefaultDamageType;
    return;
  }
  return { damageTypes: returnDamageTypes, defaultDamageType: returnDefaultDamageType ?? {} };

}

/** An item's roll data for conditions, with the dnd5e getters conditions use (getters are not in getRollData). */
function itemConditionData(item: Item.Implementation) {
  const itemData: { magicAvailable?: boolean, identifier?: string } = item.getRollData().item ?? {};
  // As dnd5e's item.identifier: the stored one, else its name's (a hand-made item stores none)
  itemData.identifier ||= itemIdentifier(item);
  // dnd5e 6.1: attuned if required, magical, and not under antimagic
  itemData.magicAvailable = dnd5eItem(item)?.system?.magicAvailable;
  return itemData;
}

/** Conditions written for items (@item.actionType) get the action type of the activity being used, else of the item's first */
function withActionType(itemData: object, item: Item.Implementation, activity?: Activity): void {
  // @ts-expect-error no dnd5e-types
  Object.defineProperty(itemData, "actionType", { configurable: true, get() { return (activity ?? item.system.activities?.contents[0])?.actionType } });
}

const rollDataKeys = new Map<string, string[]>();
/**
 * The keys of a creature's roll data, which are its type's (read once for each type): what a rule never has at its top
 * level. No creature given: those of every type read so far
 */
export function creatureRollDataKeys(actor?: Actor.Implementation | null): string[] {
  if (!actor) return actor === null ? [] : [...new Set([...rollDataKeys.values()].flat())];
  let keys = rollDataKeys.get(actor.type);
  if (!keys) rollDataKeys.set(actor.type, keys = Object.keys(actor.getRollData()));
  return keys;
}

/** An item as a rule's `entry.item`: the shape of a condition's `item` */
export function itemConditionView(item: Item.Implementation, activity?: Activity): Record<string, unknown> {
  const view = itemConditionData(item);
  withActionType(view, item, activity);
  return view;
}

/**
 * A name conditions read before 14.20, still read with a deprecation warning (other modules' items: CPR, MISC,
 * Gambits). Not enumerable: copying or logging the data doesn't read it, so only a condition naming it warns.
 */
/** The names conditions read before 14.20 that still work with a warning, and what each is now (the condition editor flags them) */
export const DEPRECATED_CONDITION_NAMES: Readonly<Record<string, string>> = Object.freeze({
  raceOrType: "target.raceOrType", typeOrRace: "target.typeOrRace", kinds: "target.kinds (or isA)", targetUuid: "target.uuid", targetId: "target.token.id",
  targetActorUuid: "target.actor.uuid", targetActorId: "target.actor.id", canSee: "tags.relation.canSee (canSee(a, b) is the helper)",
  canSense: "tags.relation.canSense", isConcentrationCheck: "event.kind === 'concentration'", isDeathSave: "event.kind === 'death'",
  combatRound: "combat.round", combatTurn: "combat.turn", combatTime: "combat.round + combat.turn / 100", isCombatTurn: "source.isCombatTurn",
  actor: "source (actor.raceOrType, typeOrRace, kinds, sizeRank, isCombatTurn: source.*)",
  hasAttack: "tags.use.attack", hasDamage: "tags.use.hasDamage", hasSave: "tags.use.hasSave", shouldRollDamage: "tags.use.rollsDamage",
  w: "workflow", riderStatuses: "tags.use.statuses (a Set: tags.use.statuses.has('prone'))"
});

function deprecatedConditionName(object: object, name: string, now: string, value: () => unknown): void {
  Object.defineProperty(object, name, { enumerable: false, configurable: true, get: () => {
    deprecation(`midi-qol | condition data \`${name}\` is deprecated: use ${now}`, { since: RELEASES.first, until: RELEASES.renames, once: true });
    return value();
  },
  // Code that sets it (a module's midi-qol.conditionData hook) sets a plain value in its place
  set: (given: unknown) => { Object.defineProperty(object, name, { value: given, writable: true, enumerable: true, configurable: true }); } });
}

/** The kind of roll a roll's message is, as rules name it (event.kind): attack, save, check, skill, tool, damage, death, concentration */
function rollKindOf(messageData: unknown): string | undefined {
  if (foundry.utils.getProperty(messageData as object, "flags.midi-qol.isConcentrationCheck")) return "concentration";
  const rolled = dnd5eRollType(messageData);
  return rolled === "ability" ? "check" : rolled;
}

/** A value of a condition's data worked out when first read, then kept (most conditions read few of them) */
/**
 * Items' condition data by identifier (dnd5e's `item.identifier`: the stored one, else the name's slug), the first of
 * the creature's items with each, as `actor.identifiedItems.get(id).first()`: another item's values in a rule's
 * formula, `@self.identifiedItems.active-heads.uses.value`
 */
function byIdentifier(items: { identifier?: unknown }[]): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const item of items) if (typeof item.identifier === "string" && item.identifier && !(item.identifier in out)) out[item.identifier] = item;
  return out;
}

/** A creature's items in condition data (`items`, `equippedItems`, `identifiedItems`): costly, and few conditions ask (read when first asked for) */
export function itemsConditionData(rollData: Record<string, unknown>, actor: Actor.Implementation | null | undefined): void {
  lazyValue(rollData, "items", () => actor?.items?.map(i => itemConditionData(i)) ?? []);
  lazyValue(rollData, "equippedItems", () => (rollData.items as { equipped?: boolean }[]).filter(i => i.equipped));
  lazyValue(rollData, "identifiedItems", () => byIdentifier(rollData.items as { identifier?: unknown }[]));
}

/** A creature's active effects in condition data (name, origin, statuses): "immune to this creature's aura" */
function effectsConditionData(creature: Actor.Implementation | null | undefined): { name: string, origin: string | undefined, statuses: string[] }[] {
  return (creature?.appliedEffects ?? []).map(effect => ({ name: effect.name, origin: effect.origin ?? undefined, statuses: [...effect.statuses] }));
}

function lazyValue(object: object, key: string, make: () => unknown): void {
  let made: unknown, done = false;
  Object.defineProperty(object, key, { get: () => { if (!done) { made = make(); done = true; } return made; },
    set: (value: unknown) => { made = value; done = true; }, enumerable: true, configurable: true });
}

/**
 * A creature as a condition names it, with how it stands to `self` (the creature whose condition it is), worked out
 * when read: isSelf, isAlly (the same disposition), isSeen (self sees it), seesYou (it sees self), distance (feet).
 */
function conditionCreature(view: Record<string, unknown>, doc: TokenDocument.Implementation | undefined, creature: Actor.Implementation | undefined,
  self: { doc?: TokenDocument.Implementation, actor?: Actor.Implementation }, rule = false): Record<string, unknown> {
  const define = (key: string, get: () => unknown) => { if (!(key in view)) lazyValue(view, key, get); };
  const isSelf = (!!doc && doc === self.doc) || (!!creature && creature === self.actor);
  define("actor", () => creature);
  define("token", () => doc);
  define("uuid", () => doc?.uuid);
  define("system", () => creature?.system);
  // In a rule every creature's effects are the same list (roll data may hold another: DAE's documents)
  if (rule && !Object.getOwnPropertyDescriptor(view, "effects")?.get) delete view.effects;
  define("effects", () => effectsConditionData(creature));
  if (!("items" in view)) itemsConditionData(view, creature);
  define("raceOrType", () => creature ? raceOrType(creature) : "");
  define("typeOrRace", () => creature ? typeOrRace(creature) : "");
  define("kinds", () => creatureKinds(creature));
  define("sizeRank", () => sizeRankOf(creature));
  define("isCombatTurn", () => !!doc && !!game.combat?.started && game.combat.combatant?.tokenId === doc.id);
  define("isSelf", () => isSelf);
  define("isAlly", () => isSelf || (!!doc && !!self.doc && doc.disposition === self.doc.disposition));
  const sees = (viewer: TokenDocument.Implementation | undefined, seen: TokenDocument.Implementation | undefined) => {
    if (isSelf) return true;
    if (!viewer || !seen) return false;
    try { return canSee(viewer, seen); } catch { return false; }
  };
  define("isSeen", () => sees(self.doc, doc));
  define("seesYou", () => sees(doc, self.doc));
  define("distance", () => isSelf ? 0 : doc?.object && self.doc?.object && doc.parent === self.doc.parent ? getDistance(self.doc.object, doc.object, { wallsBlock: false }) : -1);
  return view;
}

/**
 * The creatures of a condition, by the same names wherever one is evaluated:
 * - `source`: the creature doing what the condition is about (`data.source`; else the use's user, whose roll data is
 *   also at the top level, except in a rule); none without either: never `self` by default;
 * - `target`: the creature it is done to, or happens to (the condition's target, with how it stands to `self`);
 * - `self`: the creature whose condition this is (`data.self`: a reactor, an effect's bearer), else the source;
 * - `origin`: the creature whose use applied the effect the condition is on (`data.effect`);
 * - `near`: a near rule's creature, the one beside its holder (`data.near`).
 */
function addConditionCreatures(rollData: Record<string, unknown>, data: Parameters<typeof createConditionData>[0], actor: Actor.Implementation | undefined): void {
  const docOf = (ref: unknown): TokenDocument.Implementation | undefined => {
    if (!ref) return undefined;
    try { return tokenFor(ref as Parameters<typeof tokenFor>[0]); } catch { return undefined; }
  };
  const userDoc = data.workflow?.token?.document ?? docOf(data.token) ?? docOf(actor);
  // The source: as given, else the use's user (the top-level roll data's creature) when there is a use
  const given = data.source;
  const sourceDoc = given ? docOf(given) : data.workflow ? userDoc : undefined;
  const sourceActor = given ? (given instanceof Actor ? given : sourceDoc?.actor ?? undefined) as Actor.Implementation | undefined : data.workflow ? actor : undefined;
  const selfDoc = data.self ? docOf(data.self) : userDoc;
  const selfActor = (data.self instanceof Actor ? data.self : selfDoc?.actor) ?? (data.self ? undefined : actor);
  const self = { ...(selfDoc ? { doc: selfDoc } : {}), ...(selfActor ? { actor: selfActor as Actor.Implementation } : {}) };
  const creature = (doc: TokenDocument.Implementation | undefined, of: Actor.Implementation | undefined) =>
    conditionCreature({ actor: of, ...(of?.getRollData() ?? {}) }, doc, of, self, data.rule);
  // Made when first read: most conditions read none of them
  const lazy = (key: string, make: () => unknown) => lazyValue(rollData, key, make);
  // An NPC's roll data has a `source` of its own (its book): the creature takes the name (nothing reads the book here)
  if (sourceDoc || sourceActor) lazy("source", () => creature(sourceDoc, sourceActor));
  lazy("self", () => (sourceDoc || sourceActor) && self.doc === sourceDoc && self.actor === sourceActor ? rollData.source : creature(selfDoc, selfActor as Actor.Implementation | undefined));
  const target = rollData.target as Record<string, unknown> | undefined;
  if (target && data.target) {
    const targetDoc = tokenOf(docOf(data.target))?.document ?? docOf(data.target);
    conditionCreature(target, targetDoc, (targetDoc?.actor ?? (data.target instanceof Actor ? data.target : undefined)) as Actor.Implementation | undefined, self, data.rule);
  }
  const known = data.origin;
  if (known) lazy("origin", () => creature(docOf(known), known));
  const sustainer = data.sustainer;
  if (sustainer) lazy("sustainer", () => creature(docOf(sustainer), sustainer));
  const near = data.near;
  if (near) {
    // How far from where the near rule measures (its holder, or its effect's origin): given in the extra data
    const distance = (rollData.near as { distance?: number } | undefined)?.distance;
    lazy("near", () => {
      const view = creature(near, near.actor as Actor.Implementation | undefined);
      if (distance !== undefined) view.distance = distance;
      return view;
    });
  }
  const effect = known ? undefined : data.effect;
  if (effect) lazy("origin", () => {
    const originActor = effectSourceActor(effect as ActiveEffect.Implementation);
    return originActor ? creature(docOf(originActor), originActor) : undefined;
  });
}

/**
 * The data a condition is evaluated against (`evalCondition`): roll data of the activity, item or actor, plus the
 * target, workflow, effect, combat and creature details; other modules add theirs on `midi-qol.conditionData`.
 * A rule's data (`rule`) has the use's own roll data only: no creature's at the top level, each read by its name.
 * Stored as the workflow's `conditionData` when one is given.
 * @param data `workflow`: the use; `actor`, `item`, `activity`, `token`, `tokenUuid`: the user and what it uses (a workflow supplies them); `target`, `targetUuid`: the creature the condition is about; `effect`: the effect the condition is on; `self`: whose condition it is, when not the user's; `origin`: whose use applied `effect`; `extraData`: merged in; `options`: kept as `options`
 */
export function createConditionData(data: {
  workflow?: Workflow,
  target?: TokenOrDocument | Actor | string,
  actor?: Actor.Implementation | null,
  item?: Item | string,
  extraData?: any,
  activity?: Activity,
  tokenUuid?: string,
  targetUuid?: string,
  options?: any | undefined,
  token?: TokenOrDocument,
  effect?: ActiveEffect.Implementation,
  /** The creature whose condition this is, when it isn't the one using the activity: a reactor, an effect's bearer */
  self?: TokenOrDocument | Actor.Implementation,
  /** The creature whose use applied the effect the condition is on, when the caller knows it (else `effect`'s origin) */
  origin?: Actor.Implementation,
  /** Who does what the condition is about, when not the use's user (lib/entries/engine.ts eventSource) */
  source?: TokenOrDocument | Actor.Implementation,
  /** A near rule's creature (the one beside its holder): `near` */
  near?: TokenDocument.Implementation,
  /** Whoever holds what a rule's thing depends on (lib/entries/engine.ts dependedOn): `sustainer` */
  sustainer?: Actor.Implementation,
  /**
   * A rule's data (lib/entries/engine.ts conditionDataFor): no creature's data at the top level (roll data keys,
   * items, the user's identifiers); every creature is read by name (`self`, `source`, `target`, `origin`, `near`)
   */
  rule?: boolean,
}) {
  const actor = data.workflow?.actor ?? data.actor;
  let item: Item.Implementation | undefined;
  if (data.item) {
    if (data.item instanceof Item) item = data.item;
    else if (typeof data.item === "string") item = fromUuidSync(data.item) as Item.Implementation | undefined;
  }
  if (!item) item = data.activity?.item ?? data.workflow?.activity?.item ?? data.workflow?.item;
  let rollData: any = data.activity?.getRollData() ?? item?.getRollData() ?? actor?.getRollData() ?? {};
  // The names conditions read before 14.20: a rule has none of them (it names every creature; a rule that reads one is reported)
  const oldName: typeof deprecatedConditionName = data.rule ? () => undefined : deprecatedConditionName;
  if (data.rule) {
    // The use's own (item, activity, mod, scaling...): its roll data less its creature's, which a rule reads by name.
    // No use: nothing (a creature's own roll data has properties that can't be removed: DAE's token)
    if (!data.activity && !item) rollData = {};
    else for (const key of creatureRollDataKeys((data.activity?.item ?? item)?.actor)) delete rollData[key];
  }
  // Use options.damageRolls as fallback when workflow.damageRolls is empty (not yet populated during bonus processing)
  const damageRolls = data.workflow?.damageRolls?.length ? data.workflow.damageRolls : data.options?.damageRolls;
  collectDamageTypes(damageRolls, data.workflow?.activity, rollData);
  // A workflow's conditions are about the item it used
  const conditionItem = data.workflow?.item ?? item;
  if (conditionItem) rollData.item = itemConditionData(conditionItem);
  rollData = foundry.utils.mergeObject(rollData, data.extraData ?? {});
  rollData.isAttuned = rollData.item?.attuned || rollData.item?.attunement === "";
  rollData.options = data?.options;
  // The roll's kind as rules read it (event.kind), for a condition on a roll that no rule's event carries
  const rollKind = rollKindOf(foundry.utils.getProperty(rollData, "options.messageData"));
  if (rollKind && !rollData.event) rollData.event = { kind: rollKind };
  oldName(rollData, "isConcentrationCheck", "event.kind === 'concentration'", () => rollKind === "concentration");
  oldName(rollData, "isDeathSave", "event.kind === 'death'", () => rollKind === "death");
  // The user's facts are its creature's (source): `actor` keeps only the deprecated names
  const actorFacts = {};
  oldName(actorFacts, "raceOrType", "source.raceOrType", () => actor ? raceOrType(actor) : "");
  oldName(actorFacts, "typeOrRace", "source.typeOrRace", () => actor ? typeOrRace(actor) : "");
  oldName(actorFacts, "kinds", "source.kinds", () => creatureKinds(actor));
  oldName(actorFacts, "sizeRank", "source.sizeRank", () => sizeRankOf(actor));
  oldName(actorFacts, "isCombatTurn", "source.isCombatTurn", () => !!game.combat?.combatant && game.combat.combatant.tokenId === data.workflow?.token?.id);
  if (!data.rule) {
    rollData.actor = actorFacts;
    itemsConditionData(rollData, actor);
  }
  rollData.worldTime = game.time?.worldTime;
  try {
    if (data.target) {
      // The target's document: a target with no canvas token has no Token
      const theTarget = tokenOf(tokenFor(data.target))?.document ?? tokenFor(data.target);
      if (theTarget) {
        const theTargetActor = theTarget.actor as Actor;

        rollData.target = {
          get system() { return theTargetActor?.system },
          ...theTargetActor?.getRollData()
        };
        const targetUuid = data.targetUuid ?? theTarget.uuid;
        oldName(rollData, "targetUuid", "target.uuid", () => targetUuid);
        oldName(rollData, "targetId", "target.token.id", () => theTarget.id);
        oldName(rollData, "targetActorUuid", "target.actor.uuid", () => theTargetActor?.uuid);
        oldName(rollData, "targetActorId", "target.actor.id", () => theTargetActor?.id);
        rollData.target.raceOrType = theTarget.actor ? raceOrType(theTargetActor) : "";
        rollData.target.typeOrRace = theTarget.actor ? typeOrRace(theTargetActor) : "";
        rollData.target.kinds = creatureKinds(theTargetActor);
        oldName(rollData, "raceOrType", "target.raceOrType", () => rollData.target.raceOrType);
        oldName(rollData, "typeOrRace", "target.typeOrRace", () => rollData.target.typeOrRace);
        oldName(rollData, "kinds", "target.kinds (or isA)", () => rollData.target.kinds);
        rollData.target.sizeRank = sizeRankOf(theTargetActor);
        rollData.target.name = theTarget.name ?? theTargetActor?.name;
        const conditionTarget = rollData.target;
        // Its active effects (name, origin, statuses): "immune to this creature's aura" (read when first asked for)
        lazyValue(conditionTarget, "effects", () => effectsConditionData(theTargetActor));
        itemsConditionData(conditionTarget, theTargetActor);
        rollData.target.saved = data.workflow?.saves.has(theTarget);
        rollData.target.failedSave = data.workflow?.failedSaves.has(theTarget);
        rollData.target.superSaver = data.workflow?.superSavers.has(theTarget);
        rollData.target.semiSuperSaver = data.workflow?.semiSuperSavers.has(theTarget);
        rollData.target.isHit = data.workflow?.hitTargets.has(theTarget);
        rollData.target.isHitEC = data.workflow?.hitTargetsEC.has(theTarget);
        // Sight is between placeables
        const drawnTarget = tokenOf(theTarget);
        rollData.target.canSense = !!drawnTarget && data.workflow?.targetsCanSense?.has(drawnTarget);
        rollData.target.canSee = !!drawnTarget && data.workflow?.targetsCanSee?.has(drawnTarget);
        // The source's senses of the target (a condition's `canSee` is the helper: these were never reached by one)
        const sourceSenses = !!drawnTarget && data.workflow?.tokenCanSense?.has(drawnTarget);
        const sourceSees = !!drawnTarget && data.workflow?.tokenCanSee?.has(drawnTarget);
        oldName(rollData, "canSense", "tags.relation.canSense", () => sourceSenses);
        oldName(rollData, "canSee", "tags.relation.canSee", () => sourceSees);
        if (theTarget) rollData.target.isCombatTurn = game.combat?.combatant?.tokenId === theTarget.id;
      }
    }
    rollData.humanoid = globalThis.MidiQOL.humanoid;
    // Whether a provider answers a single service: a rule that stands for one (`isProvider('weaponMastery', 'midi-qol')`)
    rollData.isProvider = isProvider;
    if (!data.rule) {
      rollData.tokenUuid = data.workflow?.tokenUuid ?? data.tokenUuid;
      rollData.tokenId = (data.token as (TokenOrDocument))?.id ?? data.workflow?.token?.id; // deprecated
    }
    if (data.workflow) {
      const theUse = data.workflow;
      oldName(rollData, "w", "workflow", () => theUse);
      rollData.workflow = data.workflow;
      lazyValue(rollData, "use", () => useView(theUse));
      rollData.activity = data.workflow.activity;
      const usedActivity = data.workflow.activity;
      oldName(rollData, "riderStatuses", "tags.use.statuses", () => Object.fromEntries([...useStatuses(usedActivity)].map(status => [status, true])));
      rollData.otherDamageActivity = data.workflow?.otherActivity;
      const useOf = data.workflow;
      oldName(rollData, "hasSave", "tags.use.hasSave", () => useOf.hasSave);
      oldName(rollData, "shouldRollDamage", "tags.use.rollsDamage", () => useOf.shouldRollDamage);
      oldName(rollData, "hasAttack", "tags.use.attack", () => useOf.activity.attack);
      oldName(rollData, "hasDamage", "tags.use.hasDamage", () => useOf.activity.hasDamage);
      // Tags, worked out when read: about the target when there is one
      const workflow = data.workflow;
      const tagTarget = data.target ? tokenFor(data.target) : undefined;
      // At a target, an allocation reads as that target's share (Mass Heal's hit points, Magic Missile's darts)
      rollData.choices = targetShare(((data.extraData as { choices?: Record<string, unknown> } | undefined)?.choices ?? workflow.choices ?? {}) as Record<string, unknown>, tagTarget?.uuid);
      // The weapon mastery midi applies for the attack: dnd5e's choice for a mastered weapon, while midi provides masteries
      rollData.mastery = isProvider("weaponMastery", "midi-qol") ? (workflow.attackRoll?.options as { mastery?: string } | undefined)?.mastery : undefined;
      // A rule's data is copied ({ ...data }) for its formulas: its tags go with the copy
      Object.defineProperty(rollData, "tags", { get: () => tagsView(workflow, tagTarget, rollData), enumerable: !!data.rule, configurable: true });
    } else Object.defineProperty(rollData, "tags", { get: () => dataTagsView(rollData), enumerable: !!data.rule, configurable: true });
    if (!data.activity && data.workflow) data.activity = data.workflow.activity;
    if (data.activity) {
      rollData.activity = data.activity;
      rollData.a = data.activity;
    }
    if (item) withActionType(rollData.item, item, data.activity);
    if (data.effect) {
      rollData.effect = data.effect;
      // DAE rewrites @stackCount on a deep clone that never reaches effect.system.changes, so supply it here.
      const effect = data.effect;
      // A rule's effect is its bearer's (`self`), whoever's use the event is
      const bearer = data.rule && data.self ? data.self : actor ?? undefined;
      lazyValue(rollData, "stackCount", () => getEffectStackCount(effect, tokenOf(tokenFor(bearer, { create: true }))));
    }
    // The running combat is the `combat` helper's (combat.round, combat.turn)
    const combat = game.combat;
    oldName(rollData, "combatRound", "combat.round", () => combat?.round);
    oldName(rollData, "combatTurn", "combat.turn", () => combat?.turn);
    oldName(rollData, "combatTime", "combat.round + combat.turn / 100", () => combat ? combat.round + (combat.turn ?? 0) / 100 : 0);
    oldName(rollData, "isCombatTurn", "source.isCombatTurn", () => !!combat?.combatant && combat.combatant.tokenId === data.workflow?.token?.id);
    rollData.CONFIG = CONFIG;
    rollData.CONST = {};
    let exclusions: string[] = ["DOCUMENT_TYPES"];
    Object.keys(CONST).forEach(key => !exclusions.includes(key) && (rollData.CONST[key] = CONST[key]));
    addConditionCreatures(rollData, data, actor ?? undefined);
    // Other modules add their own data, e.g. world state an item's conditions refer to.
    Hooks.callAll("midi-qol.conditionData", rollData, data);
  } catch (err) {
    const message = `midi-qol | createConditionData`;
    TroubleShooter.recordError(err, message);
    console.warn(message, err);
  } finally {
    if (data.workflow) data.workflow.conditionData = rollData;
  }
  return rollData;
}

export async function evalAllConditionsAsync(
  actorRef: TokenOrDocument | Actor | string | undefined | null,
  flag: string,
  conditionData: AnyObject,
  errorReturn: any = false
): Promise<any> {
  if (!flag) return errorReturn;
  let actor = getActor(actorRef);
  if (!actor) return errorReturn;
  // @ts-expect-error fvtt-types v14 ActiveEffect
  const effects = actor.appliedEffects.filter(ef => ef.system.changes.some(change => change.key === flag));
  let keyToUse = flag.replace(`flags.${MODULE_ID}.`, "flags.midi.evaluated.");
  keyToUse = keyToUse.replace("flags.dnd5e.", "flags.midi.evaluated.dnd5e.");
  keyToUse = keyToUse.replace(/^system\./, "flags.midi.evaluated.system.");
  let returnValue = errorReturn;
  foundry.utils.setProperty(actor, `${keyToUse}.value`, false);
  foundry.utils.setProperty(actor, `${keyToUse}.effects`, [])
  for (let effect of effects) {
    // @ts-expect-error fvtt-types v14 ActiveEffect
    for (let change of effect.system.changes) {
      if (change.key === flag) {
        const condValue = await evalCondition(change.value, conditionData, { errorReturn, async: true });
        if (debugEnabled > 0) warn("evalAllConditions Async", actor.name, flag, change.value, condValue, conditionData, errorReturn);
        if (condValue) {
          returnValue = condValue;
          foundry.utils.setProperty(actor, `${keyToUse}.value`, condValue);
          (foundry.utils.getProperty(actor, `${keyToUse}.effects`) as string[]).push(effect.name);
        }
      }
    }
  }
  if (effects.length === 0 && foundry.utils.getProperty(actor, flag)) {
    returnValue = await evalCondition(foundry.utils.getProperty(actor, flag) as string, conditionData, { errorReturn, async: true });
    if (returnValue) {
      foundry.utils.setProperty(actor, `${keyToUse}.value`, returnValue);
      (foundry.utils.getProperty(actor, `${keyToUse}.effects`) as string[]).push("flag");
    }
  }
  return returnValue;
}

/**
 * Evaluate a flag's value from each of the actor's applied effects that set it (or the actor's own value when none
 * does), returning the last truthy result. The result and the effects giving it are recorded under `flags.midi.evaluated`.
 * @param actorRef the actor, its token, or a uuid
 * @param flag the full key, e.g. `flags.midi-qol.advantage.attack.all`
 * @param conditionData the data the values are evaluated against (`createConditionData`)
 * @param errorReturn the result when nothing is truthy, there is no actor, or a value fails to evaluate
 */
export function evalAllConditions(
  actorRef: TokenOrDocument | Actor | string,
  flag: string,
  conditionData: any,
  errorReturn: any = false
): any {
  if (!flag) return errorReturn;
  let actor = getActor(actorRef);
  if (!actor) return errorReturn;
  // @ts-expect-error fvtt-types v14 ActiveEffect
  const effects = actor.appliedEffects.filter(ef => ef.system.changes.some(change => change.key === flag));
  let keyToUse = flag.replace(`flags.${MODULE_ID}.`, "flags.midi.evaluated.");
  keyToUse = keyToUse.replace("flags.dnd5e.", "flags.midi.evaluated.dnd5e.");
  keyToUse = keyToUse.replace(/^system\./, "flags.midi.evaluated.system.");
  let returnValue = errorReturn;
  foundry.utils.setProperty(actor, `${keyToUse}.value`, false);
  foundry.utils.setProperty(actor, `${keyToUse}.effects`, [])
  for (let effect of effects) {
    // @ts-expect-error fvtt-types v14 ActiveEffect
    for (let change of effect.system.changes) {
      if (change.key === flag) {
        const condValue = evalCondition(change.value, conditionData, { errorReturn, async: false });
        if (debugEnabled > 0) warn("evalAllConditions ", actor.name, flag, change.value, condValue, conditionData, errorReturn);
        if (condValue) {
          returnValue = condValue;
          foundry.utils.setProperty(actor, `${keyToUse}.value`, condValue);
          (foundry.utils.getProperty(actor, `${keyToUse}.effects`) as string[]).push(effect.name);
        }
      }
    }
  }
  if (effects.length === 0 && foundry.utils.getProperty(actor, flag)) {
    returnValue = evalCondition(foundry.utils.getProperty(actor, flag) as string, conditionData, { errorReturn, async: false })
    if (returnValue) {
      foundry.utils.setProperty(actor, `${keyToUse}.value`, returnValue);
      (foundry.utils.getProperty(actor, `${keyToUse}.effects`) as string[]).push("flag");
    }
  }
  return returnValue;
}

/**
 * An actor's magic resistance (advantage) and vulnerability (disadvantage): custom traits, the Magic Resistance feature
 * and midi's flags (`rollAbility` for the ability's own). `conditionData` is created when not given.
 */
export async function checkMagicResistanceAndVulnerability(
  actor: Actor.Implementation | undefined | null,
  rollAbility?: string | null,
  conditionData?: ReturnType<typeof createConditionData>
): Promise<{
  advantage: boolean | undefined;
  disadvantage: boolean | undefined;
  magicResistance: boolean;
  magicVulnerability: boolean;
}> {
  if (!actor) {
    return { advantage: undefined, disadvantage: undefined, magicResistance: false, magicVulnerability: false };
  }

  const effectiveConditionData = conditionData ?? createConditionData({ actor, workflow: undefined, target: actor });

  let advantage: boolean | undefined = undefined;
  let disadvantage: boolean | undefined = undefined;
  let magicResistance = false;
  let magicVulnerability = false;

  const mrCustom = (i18n("midi-qol.MagicResistant") ?? "Magic Resistant").trim();
  const mvCustom = (i18n("midi-qol.MagicVulnerable") ?? "Magic Vulnerable").trim();

  //@ts-expect-error no dnd5e-types
  if ((actor.system?.traits?.dr?.custom || "").includes(mrCustom)) {
    advantage = true;
  }

  // The Magic Resistance feature, by its SRD name
  // @ts-expect-error no dnd5e-types
  if (actor.items?.find(a => a.type === "feat" && a.name === i18n("midi-qol.MagicResistanceFeat")?.trim())) {
    advantage = true;
  }

  //@ts-expect-error no dnd5e-types
  if ((actor.system?.traits?.dv?.custom || "").includes(mvCustom)) {
    disadvantage = true;
  }

  if (await evalAllConditionsAsync(actor, midiFlag(`magicResistance.all`), effectiveConditionData)
    || (rollAbility && await evalAllConditionsAsync(actor, midiFlag(`magicResistance.${rollAbility}`), effectiveConditionData))) {
    advantage = true;
    magicResistance = true;
  }

  if (await evalAllConditionsAsync(actor, midiFlag(`magicVulnerability.all`), effectiveConditionData)
    || (rollAbility && await evalAllConditionsAsync(actor, midiFlag(`magicVulnerability.${rollAbility}`), effectiveConditionData))) {
    disadvantage = true;
    magicVulnerability = true;
  }

  if (!advantage) advantage = undefined;
  if (!disadvantage) disadvantage = undefined;

  if (debugEnabled > 1) debug(`${actor.name} resistant to magic : ${advantage}`);
  if (debugEnabled > 1) debug(`${actor.name} vulnerable to magic : ${disadvantage}`);

  return { advantage, disadvantage, magicResistance, magicVulnerability };
}

/**
 * Evaluate a condition expression against condition data, after replacing `@` references (missing ones read 0). A number
 * or boolean is returned as it is.
 * @param condition the expression
 * @param conditionData the data it reads (`createConditionData`)
 * @param options `errorReturn`: the result for an empty condition or an error; `async`: evaluate asynchronously and return a promise
 */
export function evalCondition(condition: string | number | boolean | undefined, conditionData: any, options: any = { errorReturn: false, async: false }): any | Promise<any> {
  if (typeof condition === "number" || typeof condition === "boolean") return condition;
  if (condition === undefined || condition === "" || typeof condition !== "string") return options?.errorReturn;
  let returnValue;
  try {
    if (condition.includes("@")) {
      condition = Roll.replaceFormulaData(condition, conditionData, { missing: "0" });
    }

    if (options?.async) returnValue = asyncMySafeEval(condition, conditionData, options?.errorReturn);
    else returnValue = mySafeEval(condition, conditionData, options?.errorReturn ?? false);
    if (debugEnabled > 0) warn("evalCondition ", returnValue, condition, conditionData);

  } catch (err) {
    returnValue = options?.errorReturn ?? false;
    const message = `midi-qol | evalCondition | activation condition (${condition}) error, actorUuid: ${conditionData.actorUuid} itemUuid: ${conditionData.item?.uuid} targetUuid: ${conditionData.target?.uuid}`;
    TroubleShooter.recordError(err, message);
    console.warn(message, err, conditionData);
    ruleReportOf(conditionData)?.("throws", condition, err instanceof Error ? err.message : String(err));
  }
  return returnValue;
}

export function computeTemplateShapeDistance(templateDocument: MeasuredTemplateDocument) {
  let { x, y, direction, distance } = templateDocument;
  if (!canvas || !canvas.scene) return { shape: undefined, distance: 0 };
  distance ??= 0;
  distance *= canvas.dimensions?.distancePixels ?? 1;
  direction = Math.toRadians(direction);
  if (!templateDocument.object) {
    return { shape: undefined, distance: 0 };
  }
  //@ts-expect-error doesn't like `object.ray`
  templateDocument.object.ray = foundry.canvas.geometry.Ray.fromAngle(x, y, direction, distance);

  // @ts-expect-error protected
  templateDocument.object.shape = templateDocument.object._computeShape();
  return { shape: templateDocument.object.shape, distance: templateDocument.distance };
}

let _enableNotifications = true;

export function notificationNotify(wrapped, ...args) {
  if (_enableNotifications) return wrapped(...args);
}
export function enableNotifications(enable: boolean) {
  _enableNotifications = enable;
}

export function getStatusName(statusId: string | undefined): string {
  if (!statusId) return "undefined";
  const se = CONFIG.statusEffects.find(efData => efData.id === statusId);
  return i18n(se?.name ?? statusId) ?? `${statusId}`;
}

export function getWoundedStatus() {
  let condition = CONFIG.statusEffects.find(efData => efData.id === configSettings.midiWoundedCondition);
  if (condition || !ceInterface) return condition;
  return ceInterface.findEffect({ effectId: configSettings.midiWoundedCondition?.replace("zce-", "ce-") });
}

export function getUnconsciousStatus() {
  let condition = CONFIG.statusEffects.find(efData => efData.id === configSettings.midiUnconsciousCondition);
  if (condition || !ceInterface) return condition;
  return ceInterface.findEffect({ effectId: configSettings.midiUnconsciousCondition?.replace("zce-", "ce-") });
}

export function getDeadStatus() {
  let condition = CONFIG.statusEffects.find(efData => efData.id === configSettings.midiDeadCondition);
  if (condition || !ceInterface) return condition;
  return ceInterface.findEffect({ effectId: configSettings.midiDeadCondition?.replace("zce-", "ce-") });
}

export function getVitalityDeadStatus() {
  const conditionId = configSettings.optionalRules.vitalityDeadCondition || "dead";
  let condition = CONFIG.statusEffects.find(efData => efData.id === conditionId);
  if (condition || !ceInterface) return condition;
  return ceInterface.findEffect({ effectId: conditionId?.replace("zce-", "ce-") });
}

export function isInCombat(actor: Actor.Implementation) {
  const actorUuid = actor.uuid;
  let combats: Combat[] | undefined;
  if (actorUuid?.startsWith("Scene")) { // actor is a token synthetic actor
    const tokenId = actorUuid.split(".")[3]
    combats = game.combats?.combats.filter(combat =>
      combat.combatants.filter(combatant => combatant?.tokenId === tokenId).length !== 0
    );
  } else { // actor is not a synthetic actor so can use actor Uuid 
    const actorId = actor.id;
    combats = game.combats?.combats.filter(combat =>
      combat.combatants.filter(combatant => combatant?.actorId === actorId).length !== 0
    );
  }
  return (combats?.length ?? 0) > 0;
}

/**
 * Spend the action (a facade over the economy ledger's turn window)
 * @param actor the actor whose action is spent
 */
export async function setActionUsed(actor: Actor.Implementation) {
  await spendBudget(actor, "action");
}

/**
 * Spend a reaction (a facade over the economy ledger); `active` false closes the window
 * @param actor the actor whose reaction is spent
 * @param active false gives the reaction back instead of spending one
 */
export async function setReactionUsed(actor: Actor.Implementation, active: boolean = true) {
  if (!active) return resetBudget(actor, "reaction");
  await spendBudget(actor, "reaction");
}

/**
 * Spend a bonus action (a facade over the economy ledger)
 * @param actor the actor whose bonus action is spent
 */
export async function setBonusActionUsed(actor: Actor.Implementation) {
  if (debugEnabled > 0) warn("setBonusActionUsed | starting");
  await spendBudget(actor, "bonus");
}

/**
 * The action back: `force` closes the turn window now (a rest, a macro); otherwise its own expiry ends it (turn start,
 * combat end), as the reaction and bonus action markers' do: deleting it here as well races core's expiry, which fails
 * the whole expiry batch. An older world's stored action flag is cleared either way.
 * @param actor the actor whose action is given back
 * @param force true resets the action budget now
 */
export async function removeActionUsed(actor: Actor.Implementation, force = false) {
  if (force) await resetBudget(actor, "action");
  if (!actor._source.flags?.[MODULE_ID]?.actions?.action) return;
  if (game.user?.isGM || actor.isOwner) return await actor?.setFlag(MODULE_ID, "actions", { action: false });
  else return await unTimedExecuteAsGM("_gmSetFlag", { base: MODULE_ID, key: "actions.action", value: false, actorUuid: actor.uuid })
}

/**
 * The reaction back: `force` resets it now; otherwise the reaction marker's own expiry ends it and only an older
 * world's stored reaction flag is cleared.
 * @param actor the actor whose reaction is given back
 * @param force true resets the reaction budget now
 */
export async function removeReactionUsed(actor: Actor.Implementation, force = false) {
  if (debugEnabled > 0) warn("removeReactionUsed | starting", actor);
  if (force) await resetBudget(actor, "reaction"); // otherwise its window ends by its own expiry
  // safety net unset of flags - just in case.
  if (actor.flags?.[MODULE_ID]?.actions?.reaction) await actor.update({ flags: { [MODULE_ID]: { actions: { reactionsUsed: 0, reactionCombatRound: new foundry.data.operators.ForcedDeletion() } } } });
}

/**
 * Whether the actor has no action left (the economy ledger's action budget is spent).
 * @param actor the actor checked
 */
export function hasUsedAction(actor: Actor.Implementation) {
  return budget(actor, "action").exhausted;
}

/**
 * Whether the actor has no reaction left (the economy ledger's reaction budget is spent).
 * @param actor the actor checked
 */
export function hasUsedReaction(actor: Actor.Implementation) {
  return budget(actor, "reaction").exhausted;
}

const NO_REACTIONS_EFFECT = "Compendium.dnd5e.effects.ActiveEffect.tZuPpkTWg8lVjxhL";
const NO_REACTIONS_ICON = "systems/dnd5e/icons/svg/statuses/no-reactions.svg";

/** dnd5e 6.1's No Reactions marker (an empty effect from its effects compendium), by its source or icon */
export function hasNoReactionsMarker(actor: Actor.Implementation | null | undefined): boolean {
  return !!actor?.appliedEffects.some(effect => effect._stats?.compendiumSource === NO_REACTIONS_EFFECT || effect.img === NO_REACTIONS_ICON);
}

export function hasUsedAnyReaction(actor: Actor.Implementation) {
  return (actor.getFlag(MODULE_ID, "actions")?.reactionsUsed ?? 0) > 0;
}

/**
 * Optional bonuses' per-turn counts (`flags.midi-qol.optional.NAME.count` each-turn / each-round / turn), reset on the
 * turn events (on core's active GM): each-turn at every turn start, each-round at a round start, turn at the start of
 * the bearer's own turn.
 */
async function resetOptionalBonusCounts(combat: Combat.Implementation, eventId: "turnStart" | "roundStart", whose: Actor.Implementation | null | undefined) {
  const optionalFlagRe = /flags.midi-qol.optional.[^.]+.(count|countAlt)$/;
  for (const combatant of combat.turns ?? []) {
    const actor = combatant.actor;
    if (!actor) continue;
    for (const effect of actor.allApplicableEffects()) {
      // @ts-expect-error fvtt-types v14 ActiveEffect
      for (const change of effect.system.changes) {
        if (!change.key.match(optionalFlagRe)) continue;
        const resets = (change.value === "each-turn" && eventId === "turnStart")
          || (change.value === "each-round" && eventId === "roundStart")
          || (change.value === "turn" && eventId === "turnStart" && whose === actor);
        if (!resets) continue;
        const usedKey = change.key.replace(/.(count|countAlt)$/, ".used");
        if (foundry.utils.getProperty(actor, usedKey)) await actor.unsetFlag(MODULE_ID, usedKey.replace(`flags.${MODULE_ID}.`, ""));
      }
    }
  }
}

export function setupOptionalBonusResets() {
  onTurnEvent("turnStart", "midi-qol.optionalBonusCounts", ({ combat, actor }) => resetOptionalBonusCounts(combat, "turnStart", actor));
  onTurnEvent("roundStart", "midi-qol.optionalBonusCounts", ({ combat }) => resetOptionalBonusCounts(combat, "roundStart", undefined));
}

/**
 * Whether the actor has no bonus action left (the economy ledger's bonus action budget is spent).
 * @param actor the actor checked
 */
export function hasUsedBonusAction(actor: Actor.Implementation) {
  return budget(actor, "bonus").exhausted;
}
/**
 * The bonus action back: `force` resets it now and clears the stored bonus action flags; otherwise the bonus action
 * marker's own expiry ends it and nothing is done.
 * @param actor the actor whose bonus action is given back
 * @param force true resets the bonus action budget now
 */
export async function removeBonusActionUsed(actor: Actor.Implementation, force = false) {
  if (force) await resetBudget(actor, "bonus"); // otherwise its window ends by its own expiry
  // Safety net flag reset just in case
  if (force) await actor.update({ flags: { [MODULE_ID]: { actions: { bonusActionsUsed: 0, bonus: false, bonusActionCombatRound: new foundry.data.operators.ForcedDeletion() } } } });
}


/** The economy's windows DAE should end at combat end and turn start: the reaction and bonus action markers, the turn window */
const LEDGER_WINDOWS = () => [getStaticID("reaction"), getStaticID("bonusaction"), getStaticID("turn")];

/** Removes action markers DAE/dnd5e should have ended (turn start, combat end) but left. */
async function removeLingeringMarkers(actor: Actor.Implementation, shouldHaveEnded: (marker: ActiveEffect.Implementation) => boolean) {
  for (const id of LEDGER_WINDOWS()) {
    const marker = actor.effects.get(id);
    if (marker && shouldHaveEnded(marker)) await queueActorEffects(actor, () => deleteEffectIfPresent(actor, id));
  }
}

/** On the turn events (core's active GM): after DAE and core have had their go at expiring the markers */
export function setupMarkerChecks() {
  trackPendingDeletes();
  // A combatant leaving is raised after the system's own exit (dnd5e 6 deletes the combat's markers there), so midi
  // never deletes one alongside it. Only markers made before it left: a window opened since is not this combat's.
  // When each combatant left: core starts the exits just before these hooks
  const leftAt = new Map<string, number>();
  Hooks.on("deleteCombat", (combat: Combat.Implementation) => { for (const c of combat.combatants) leftAt.set(c.id ?? "", Date.now()); });
  Hooks.on("deleteCombatant", (combatant: Combatant.Implementation) => { leftAt.set(combatant.id ?? "", Date.now()); });
  onTurnEvent("exitCombat", "midi-qol.lingeringMarkers", ({ actor, combatant }) => {
    if (!actor) return;
    const left = leftAt.get(combatant?.id ?? "") ?? Date.now();
    leftAt.delete(combatant?.id ?? "");
    return removeLingeringMarkers(actor, marker => (marker._stats?.createdTime ?? 0) <= left
      && !!marker.flags?.dae?.specialDuration?.includes("combatEnd"));
  });
  onTurnEvent("turnStart", "midi-qol.lingeringMarkers", ({ actor, skipped }) => {
    if (actor && !skipped) setTimeout(() => removeLingeringMarkers(actor, isEffectExpired), 500);
  });
}

export function needsReactionCheck(actor: Actor.Implementation) {
  return ["warn", "enforce"].includes(enforceLevel(configSettings.enforceReactions, actor));
}

export function needsAOOCheck(actor: Actor.Implementation) {
  return (configSettings.recordAOO === "all" || configSettings.recordAOO === actor.type)
}

export function needsBonusActionCheck(actor: Actor.Implementation) {
  return ["warn", "enforce"].includes(enforceLevel(configSettings.enforceBonusActions, actor));
}

export async function asyncHooksCallAll(hook: string, ...args): Promise<boolean | undefined> {
  if (CONFIG.debug.hooks) {
    console.log(`DEBUG | midi-qol async Calling ${hook} hook with args:`);
    console.log(args);
  }
  const hookEvents = Hooks.events[hook];
  if (debugEnabled > 1) debug("asyncHooksCall", hook, "hookEvents:", hookEvents, args)
  if (!hookEvents) return undefined;
  if (debugEnabled > 0) {
    warn(`asyncHooksCall calling ${hook}`, hookEvents, args)
  }
  for (let entry of Array.from(hookEvents)) {
    try {
      if (debugEnabled > 1) {
        log(`asyncHooksCall for Hook ${hook} calling`, entry, args)
      }
      await hookCall(entry, args);
    } catch (err) {
      const message = `hooked function for hook ${hook}`;
      error(message, err);
      TroubleShooter.recordError(err, message);
    }
  }
  return true;
}

/**
 * Call a cancellable midi hook with all standard variants:
 * base, .item.uuid, .activity.uuid, and premades equivalents.
 * Returns false if any hook returns false (short-circuits).
 */
export async function callActivityHooks(activity: { uuid: string | null; item: { uuid: string | null } }, hookName: string, ...args): Promise<boolean> {
  // A temporary item or activity has no uuid, so no uuid-scoped hook
  const scopes = [activity.item.uuid, activity.uuid].filter((uuid): uuid is string => !!uuid);
  for (const hook of [hookName, hookName.replace("midi-qol.", "midi-qol.premades.")]) {
    if (await asyncHooksCall(hook, ...args) === false) return false;
    for (const scope of scopes) if (await asyncHooksCall(`${hook}.${scope}`, ...args) === false) return false;
  }
  return true;
}

export async function asyncHooksCall(hook: string, ...args): Promise<boolean | undefined> {
  if (CONFIG.debug.hooks) {
    console.log(`DEBUG | midi-qol async Calling ${hook} hook with args:`);
    console.log(args);
  }

  const hookEvents = Hooks.events[hook];
  if (debugEnabled > 1) log("asyncHooksCall", hook, "hookEvents:", hookEvents, args)
  if (!hookEvents) return undefined;
  if (debugEnabled > 0) {
    warn(`asyncHooksCall calling ${hook}`, args, hookEvents)
  }
  for (let entry of Array.from(hookEvents)) {
    let callAdditional: boolean | undefined;
    try {
      if (debugEnabled > 1) {
        log(`asyncHooksCall for Hook ${hook} calling`, entry, args)
      }
      callAdditional = await hookCall(entry, args) as boolean;
    } catch (err) {
      const message = `midi-qol | hooked function for hook ${hook} error`;
      error(message, err, entry);
      TroubleShooter.recordError(err, message);
      callAdditional = true;
    }
    if (callAdditional === false) return false;
  }
  return true;
}
function hookCall(entry: Hooks.HookedFunction, args: any[]) {
  const { hook, id, fn, once } = entry;

  // @ts-expect-error can't know this is valid
  if (once) Hooks.off(hook, id);
  try {
    // @ts-expect-error
    return entry.fn(...args);
  } catch (err: any) {
    const message = `Error thrown in hooked function '${fn?.name}' for hook '${hook}'`;
    TroubleShooter.recordError(err, message);
    error(`midi | ${message}`);
    if (hook !== "error") Hooks.onError("Hooks.#call", err, { message, hook, fn, log: "error" });
  }
}

const attributionTypeLocalization: Record<string, string> = {
  "ADV": "midi-qol.AttribADV",
  "DIS": "midi-qol.AttribDIS",
  "NOADV": "midi-qol.AttribNOADV",
  "NODIS": "midi-qol.AttribNODIS",
  "CRIT": "midi-qol.AttribCRIT",
  "NOCRIT": "midi-qol.AttribNOCRIT",
  "FUMBLE": "midi-qol.AttribFUMBLE",
  "NOFUMBLE": "midi-qol.AttribNOFUMBLE",
  "SUCCESS": "midi-qol.AttribSUCCESS",
  "FAIL": "midi-qol.AttribFAIL",
  "MIN": "midi-qol.AttribMIN",
  "MAX": "midi-qol.AttribMAX"
};

/** An AttributionMap (type -> source -> displayName) as AttributionEntry[] */
export function attributionMapToArray(map: AttributionMap): AttributionEntry[] {
  const entries: AttributionEntry[] = [];
  for (const [type, sources] of Object.entries(map)) {
    if (sources) {
      for (const [source, displayName] of Object.entries(sources)) {
        entries.push({ type: type as AttributionType, source, displayName });
      }
    }
  }
  return entries;
}

/** Stores a roll's attributions (type -> source -> displayName) on `roll.options.attributions`, for its tooltip */
export function addAttribution(roll: Roll, attributions: AttributionMap) {
  if (attributions && Object.keys(attributions).length > 0) {
    const entries = attributionMapToArray(attributions);
    foundry.utils.setProperty(roll, "options.attributions", entries);
  }
}

/** The localized title for a d20 advantage mode (-1 disadvantage, 0 normal, 1 advantage) */
export function getAdvantageModeTitle(mode: number | null | undefined): string {
  // @ts-expect-error CONFIG.Dice.D20Roll not typed
  const ADV_MODE: { DISADVANTAGE: number, NORMAL: number, ADVANTAGE: number } = CONFIG.Dice.D20Roll.ADV_MODE;
  if (mode === ADV_MODE.ADVANTAGE) return i18n("DND5E.Advantage");
  if (mode === ADV_MODE.DISADVANTAGE) return i18n("DND5E.Disadvantage");
  return i18n("DND5E.Normal");
}

/**
 * A save roll as the saves section shows it: the roll, prefixed with the ability, skill or tool chosen when the target
 * had a choice. Shared so the card rebuilds it from `message.rolls` rather than storing it.
 */
export async function renderSaveRollHTML(roll: Roll | undefined): Promise<string> {
  if (!roll) return "";
  let html = await midiRenderRoll(roll);
  const midiChosenId = foundry.utils.getProperty(roll, "options.midiChosenId");
  if (typeof midiChosenId !== "string" || !midiChosenId) return html;
  let choiceTitle = "";
  if (GameSystemConfig.abilities[midiChosenId]) {
    choiceTitle = i18nFormat("DND5E.SavePromptTitle", { ability: GameSystemConfig.abilities[midiChosenId].label ?? "" });
  } else if (GameSystemConfig.skills[midiChosenId]) {
    choiceTitle = i18nFormat("DND5E.SkillPromptTitle", { skill: GameSystemConfig.skills[midiChosenId].label ?? "", ability: "" });
  } else {
    const toolLabel = getToolLabel(midiChosenId);
    if (toolLabel && toolLabel !== midiChosenId) choiceTitle = i18nFormat("DND5E.ToolPromptTitle", { tool: toolLabel });
  }
  if (choiceTitle) html = `<div style="font-weight:bold; text-align:center;">${choiceTitle}</div>${html}`;
  return html;
}

/**
 * The attribution info icon for a roll, from the entries `addAttribution` stored on it, so it is made at render time
 * rather than stored on the card.
 */
export async function renderRollAttributionIcon(roll: Roll | undefined): Promise<string> {
  const stored = roll ? foundry.utils.getProperty(roll, "options.attributions") : undefined;
  const entries: AttributionEntry[] = Array.isArray(stored) ? stored : [];
  if (!entries.length) return "";
  const localizedEntries = entries.map(attr => ({
    ...attr,
    localizedType: i18n(attributionTypeLocalization[attr.type] ?? attr.type)
  }));
  const mode = roll ? foundry.utils.getProperty(roll, "options.advantageMode") : undefined;
  const title = getAdvantageModeTitle(typeof mode === "number" ? mode : 0);
  const tooltip = compactHTML(await foundry.applications.handlebars.renderTemplate(
    "modules/midi-qol/templates/attribution-tooltip.html",
    { attributions: localizedEntries, title }
  ));
  if (!tooltip) return "";
  return ` <span class="midi-attribution-info" data-tooltip-html="${foundry.utils.escapeHTML(tooltip)}" data-tooltip-direction="DOWN"><i class="fas fa-info-circle"></i></span>`;
}

/** The attribution tooltip's HTML for an AttributionMap, with an optional title ("Advantage") */
export async function renderAttributionTooltip(attributions: AttributionMap, title?: string): Promise<string> {
  const entries = attributionMapToArray(attributions);

  const localizedEntries = entries.map(attr => ({
    ...attr,
    localizedType: i18n(attributionTypeLocalization[attr.type] ?? attr.type)
  }));

  // Always render the tooltip, even if empty (will show title or "Normal" state)
  // Compacted: this is HTML-escaped into a data-tooltip-html attribute.
  return compactHTML(await foundry.applications.handlebars.renderTemplate(
    "modules/midi-qol/templates/attribution-tooltip.html",
    { attributions: localizedEntries, title }
  ));
}

/**
 * A roll's breakdown is dnd5e's (dice and labelled modifiers), with the formula at its top when Move roll formula to
 * tooltip is on (tooltip-extras.html). The sources of advantage/disadvantage are the label's info icon's.
 */
async function getTooltip(roll: Roll, options: any = {}) {
  const extras = (await foundry.applications.handlebars.renderTemplate("modules/midi-qol/templates/tooltip-extras.html", {
    tooltipFormula: options?.tooltipFormula ?? false,
    formula: roll.formula
  })).trim();
  const tooltip = await roll.getTooltip();
  if (!extras) return tooltip;
  const open = '<div class="dice-tooltip">';
  if (tooltip.includes(open)) return tooltip.replace(open, `${open}${extras}`);
  return `<div class="dice-tooltip-collapser">${open}${extras}</div></div>`;
}

/**
 * A roll's HTML as core renders it.
 * @param roll the roll
 */
export async function midiRenderRoll(roll: Roll) {
  return roll.render();
}
/**
 * An attack roll's HTML as midi's chat card shows it: total, breakdown tooltip and the reasons for its bonuses and advantage.
 * @param roll the attack roll
 * @param options `flavor`: replaces the roll's flavour; the roll formula is shown in the tooltip when the setting says so
 */
export async function midiRenderAttackRoll(roll: Roll, options?: any) {
  options = foundry.utils.mergeObject(options ?? {}, { tooltipFormula: configSettings.rollAlternate === "formula" });
  return midiRenderTemplateRoll(roll, "modules/midi-qol/templates/attack-roll.html", options)
}

/**
 * A damage roll's HTML as midi's chat card shows it.
 * @param roll the damage roll
 * @param options `flavor`: replaces the roll's flavour
 */
export async function midiRenderDamageRoll(roll: Roll, options?: any) {
  options = foundry.utils.mergeObject(options ?? {}, { tooltipFormula: configSettings.rollAlternate === "formula" });
  let html = midiRenderTemplateRoll(roll, "modules/midi-qol/templates/damage-roll.html", options)
  return html;
}

/**
 * An other damage roll's HTML as midi's chat card shows it; resolves to the HTML.
 * @param roll the other damage roll
 * @param options `flavor`: replaces the roll's flavour
 */
export function midiRenderOtherDamageRoll(roll: Roll, options?: any) {
  options = foundry.utils.mergeObject(options ?? {}, { tooltipFormula: configSettings.rollAlternate === "formula" });
  let html = midiRenderTemplateRoll(roll, "modules/midi-qol/templates/other-damage-roll.html", options);
  return html;
}
/**
 * A bonus damage roll's HTML as midi's chat card shows it; resolves to the HTML.
 * @param roll the bonus damage roll
 * @param options `flavor`: replaces the roll's flavour
 */
export function midiRenderBonusDamageRoll(roll: Roll, options?: any) {
  options = foundry.utils.mergeObject(options ?? {}, { tooltipFormula: configSettings.rollAlternate === "formula" });
  let html = midiRenderTemplateRoll(roll, "modules/midi-qol/templates/bonus-damage-roll.html", options);
  return html;
}

export function midiRenderFormulaRoll(roll: Roll, options?: any) {
  options = foundry.utils.mergeObject(options ?? {}, { tooltipFormula: configSettings.rollAlternate === "formula" });
  return midiRenderTemplateRoll(roll, "modules/midi-qol/templates/roll.html", options);
}

/**
 * A damage section's rolls rendered as one block. Follows dnd5e's `CONFIG.DND5E.aggregateDamageDisplay`:
 * `aggregateDamageRolls` merges the rolls by damage type and each merged roll's `aggregateTerms()` gives its breakdown,
 * so one formula, one total and one icon per damage type.
 */
export async function midiRenderAggregatedDamageRolls(rolls: Roll[], template: string, options: any = {}) {
  if (!rolls?.length) return "";
  const aggregate = GameSystemConfig.aggregateDamageDisplay ?? true;
  const damageRolls = aggregate ? (game.system as Dnd5eSystem).dice.aggregateDamageRolls(rolls) : rolls;

  const breakdowns = damageRolls.map((roll: any) => {
    const part = roll.aggregateTerms();
    const config = GameSystemConfig.damageTypes[part.type] ?? GameSystemConfig.healingTypes?.[part.type];
    return { ...part, config, label: config?.labelShort ?? config?.label ?? "" };
  });

  // aggregateTerms clamps each part at zero, so the displayed total matches the damage tray.
  const total = breakdowns.reduce((sum: number, p: any) => sum + (p.total ?? 0), 0);
  // As DamageMessageData joins them: aggregated rolls carry their own leading operator, others do not.
  const formula = damageRolls.map(r => aggregate ? r.formula : ` + ${r.formula}`).join("").replace(/^ \+ /, "");

  const tooltipFormula = options.tooltipFormula
    ?? configSettings.rollAlternate === "formula";
  const tooltip = await foundry.applications.handlebars.renderTemplate(
    "modules/midi-qol/templates/tooltip.html", {
      tooltipFormula,
      formula,
      // One section per damage type, in the shape tooltip.html already renders.
      parts: breakdowns.map((b: any) => ({ rolls: b.dice, flavor: b.label, total: b.total,
        constant: b.constant ? { sign: b.constant < 0 ? "-" : "+", value: Math.abs(b.constant) } : null }))
    });

  return foundry.applications.handlebars.renderTemplate(template, {
    formula,
    total,
    tooltip,
    tooltipFormula,
    user: game.user?.id,
    flavor: options.flavor,
    attackReasons: bonusSourceIcons(rolls),
    damageTypes: breakdowns
      .filter((b: any) => b.config?.icon)
      .map((b: any) => ({ icon: b.config.icon, label: b.config.label ?? b.label }))
  });
}

export function midiRenderDamageRolls(rolls: Roll[], options?: any) {
  return midiRenderAggregatedDamageRolls(rolls, "modules/midi-qol/templates/damage-roll.html", options ?? {});
}

export function midiRenderOtherDamageRolls(rolls: Roll[], options?: any) {
  return midiRenderAggregatedDamageRolls(rolls, "modules/midi-qol/templates/other-damage-roll.html", options ?? {});
}

export function midiRenderBonusDamageRolls(rolls: Roll[], options?: any) {
  return midiRenderAggregatedDamageRolls(rolls, "modules/midi-qol/templates/bonus-damage-roll.html", options ?? {});
}

/**
 * The attack roll's tooltip: a chip for every term after the d20 (its value and the label it was rolled with:
 * Strength, Proficiency, Flanking, …, the Roll Bonus with the effects behind it), after whether the d20 had advantage
 * or disadvantage, which alone is coloured (its sources are in the attribution tooltip).
 */
export function rollTermChips(roll: Roll, modifiers: AttackModifier[] = [], reasonIcon: (m: AttackModifier, cls: string) => string = () => "",
  describeReason: (m: AttackModifier) => string = m => m.label): string {
  const esc = foundry.utils.escapeHTML;
  const sources = (foundry.utils.getProperty(roll, `options.${MODULE_ID}.rollBonusSources`) ?? []) as Array<{ label: string, value?: string }>;
  const chips: string[] = [];
  const advantageMode = roll.options?.advantageMode;
  if (advantageMode === 1) chips.push(`<span class="midi-attack-reason-chip plus">${esc(i18n("DND5E.Advantage"))}</span>`);
  else if (advantageMode === -1) chips.push(`<span class="midi-attack-reason-chip minus">${esc(i18n("DND5E.Disadvantage"))}</span>`);
  let sign = 1;
  roll.terms.forEach((term, index) => {
    if (index === 0) return; // the d20
    if (term instanceof foundry.dice.terms.OperatorTerm) {
      sign = term.operator === "-" ? -1 : 1;
      return;
    }
    const value = sign * Number(term.total ?? 0);
    const label = term.flavor || i18n("midi-qol.AttackTerm.Bonus");
    const valueText = `${value >= 0 ? "+" : ""}${value}`;
    const dice = term instanceof foundry.dice.terms.DiceTerm || term instanceof foundry.dice.terms.ParentheticalTerm ? ` (${esc(term.formula.replace(/\[[^\]]*\]/g, ""))})` : "";
    const modifier = modifiers.find(m => !m.advantage && m.label === label);
    let detail = "";
    if (label === rollBonusLabel() && sources.length) {
      const parts = sources.map(src => src.value ? `${src.value} ${src.label}` : src.label);
      // Plain numbers can be checked against the term; what they don't account for came from elsewhere (the sheet)
      if (sources.every(src => src.value !== undefined && Number.isNumeric(src.value))) {
        const other = value - sources.reduce((sum, src) => sum + Number(src.value), 0);
        if (other) parts.push(`${other > 0 ? "+" : ""}${other} ${i18n("midi-qol.AttackTerm.Other")}`);
      }
      detail = `: ${esc(parts.join(", "))}`;
    }
    chips.push(`<span class="midi-attack-reason-chip">${modifier ? reasonIcon(modifier, "midi-attack-reason-icon") : ""} ${esc(valueText)}${dice} ${esc(label)}${detail}</span>`);
  });
  return chips.length ? `<div class="midi-attack-reason-chips">${chips.join("")}</div>` : "";
}

/** An icon for each effect or rule behind a roll's combined bonus, outlined green or red, its value and name as its tooltip */
function bonusSourceIcons(rolls: Roll[]): string[] {
  const esc = foundry.utils.escapeHTML;
  return rolls.flatMap(roll => (foundry.utils.getProperty(roll, `options.${MODULE_ID}.rollBonusSources`) ?? []) as Array<{ label: string, value?: string, img?: string }>)
    .map(src => {
      const text = esc(src.value ? `${src.value} ${src.label}` : src.label);
      const sign = `${src.value ?? ""}`.startsWith("-") ? "minus" : "plus";
      return src.img
        ? `<img src="${esc(src.img)}" class="midi-attack-reason midi-attack-reason-effect ${sign}" alt="${esc(src.label)}" data-tooltip="${text}">`
        : `<i class="fas fa-wand-magic-sparkles midi-attack-reason ${sign}" data-tooltip="${text}"></i>`;
    });
}

export async function midiRenderTemplateRoll(roll: Roll | undefined, template: string, options?: any) {
  if (!roll) return "";
  const advantageMode = roll.options?.advantageMode;
  let advantageModeStr: string | undefined;
  if (advantageMode === 1) advantageModeStr = "advantage";
  else if (advantageMode === -1) advantageModeStr = "disadvantage";

  let attributionTooltip = "";
  // @ts-expect-error options.attributions
  const rawAttributions: AttributionEntry[] = roll.options?.attributions ?? [];
  if (rawAttributions.length > 0) {
    const attributions = rawAttributions.map(attr => ({
      ...attr,
      localizedType: i18n(attributionTypeLocalization[attr.type] ?? attr.type)
    }));
    const title = advantageModeStr === "advantage" ? i18n("DND5E.Advantage") :
                  advantageModeStr === "disadvantage" ? i18n("DND5E.Disadvantage") : "";
    attributionTooltip = compactHTML(await foundry.applications.handlebars.renderTemplate(
      "modules/midi-qol/templates/attribution-tooltip.html",
      { attributions, title }
    ));
  }

  const damageType: string | undefined = roll.options?.type;
  const damageConfig = damageType
    ? (GameSystemConfig.damageTypes[damageType] ?? GameSystemConfig.healingTypes?.[damageType])
    : undefined;

  // Attack roll reasons (flanking, granted bonuses) recorded when the roll was built: an icon each beside the total,
  // all of them as chips in the total's tooltip, and their labels left out of the shown formula
  const attackModifiers = (foundry.utils.getProperty(roll, `options.${MODULE_ID}.attackModifiers`) ?? []) as AttackModifier[];
  const describeReason = (m: AttackModifier) => m.advantage ? `${i18n("DND5E.Advantage")}: ${m.label}` : m.disadvantage ? `${i18n("DND5E.Disadvantage")}: ${m.label}` : `${m.value} ${m.label}`;
  // Green for what helps the attack (a bonus, advantage), red for a penalty
  const reasonSign = (m: AttackModifier) => !m.disadvantage && (m.advantage || !`${m.value ?? ""}`.startsWith("-")) ? "plus" : "minus";
  const reasonIcon = (m: AttackModifier, cls: string, attrs = "") => m.kind === "granted"
    ? `<i class="fas fa-bolt ${cls}"${attrs}></i>`
    // The SVG as a mask, coloured by the text colour (core's icons carry their own fill); an absolute route, as a
    // url() in a custom property resolves against the stylesheet that uses it
    : `<span class="${cls} midi-attack-reason-mask" style="--midi-reason-icon: url('${foundry.utils.getRoute(m.img ? m.img : m.kind === "flanked" ? "modules/midi-qol/icons/encirclement.svg" : m.kind === "bonus" ? "icons/svg/upgrade.svg" : "icons/svg/sword.svg")}')" role="img" aria-label="${foundry.utils.escapeHTML(m.label)}"${attrs}></span>`;
  const attackReasons = attackModifiers.map(m => reasonIcon(m, `midi-attack-reason ${reasonSign(m)}`, ` data-tooltip="${foundry.utils.escapeHTML(describeReason(m))}"`));
  // Effects behind the roll bonus (Bless and the like) by their own image, outlined green or red; the weapon's own
  // make-up (ability, proficiency, magic, ammunition) is the usual and gets none
  attackReasons.push(...bonusSourceIcons([roll]));
  // Exhaustion's penalty (dnd5e's condition roll reduction, labelled when the roll was built), by its status image
  const exhaustionLabel = i18n("DND5E.Exhaustion");
  const exhaustionImg = CONFIG.statusEffects.find(effect => effect.id === "exhaustion")?.img;
  let termSign = 1;
  for (const term of template.endsWith("attack-roll.html") ? roll.terms : []) {
    if (term instanceof foundry.dice.terms.OperatorTerm) { termSign = term.operator === "-" ? -1 : 1; continue; }
    if (term.flavor !== exhaustionLabel) continue;
    const value = termSign * Number(term.total ?? 0);
    if (!value) continue;
    const text = foundry.utils.escapeHTML(`${value > 0 ? "+" : ""}${value} ${exhaustionLabel}`);
    attackReasons.push(exhaustionImg
      ? `<img src="${foundry.utils.escapeHTML(exhaustionImg)}" class="midi-attack-reason midi-attack-reason-effect ${value < 0 ? "minus" : "plus"}" alt="${foundry.utils.escapeHTML(exhaustionLabel)}" data-tooltip="${text}">`
      : `<i class="fas fa-face-tired midi-attack-reason ${value < 0 ? "minus" : "plus"}" data-tooltip="${text}"></i>`);
  }
  const attackReasonsTooltip = template.endsWith("attack-roll.html") ? rollTermChips(roll, attackModifiers, reasonIcon, describeReason) : "";

  const chatData = {
    formula: template.endsWith("attack-roll.html") ? roll.formula.replace(/\[[^\]]*\]/g, "") : roll.formula,
    attackReasons,
    attackReasonsTooltip,
    user: game.user?.id,
    tooltip: await getTooltip(roll, options),
    tooltipFormula: options?.tooltipFormula ?? false,
    // @ts-expect-error no dnd5e-types
    flavor: options?.flavor ?? roll.options?.flavor,
    total: (roll.total !== undefined) ? Math.round((roll.total) * 100) / 100 : "???",
    advantageMode: advantageModeStr,
    attributionTooltip,
    damageTypeIcon: damageConfig?.icon,
    damageTypeLabel: damageConfig?.label,
    // Same shape the aggregated renderer emits, so one template serves both paths.
    damageTypes: damageConfig?.icon ? [{ icon: damageConfig.icon, label: damageConfig.label }] : []
  };
  return foundry.applications.handlebars.renderTemplate(template, chatData);
}
export function getFlankingEffect() {
  return ceInterface?.findEffect({ effectName: "Flanking" });
}

export function getFlankedEffect() {
  return ceInterface?.findEffect({ effectName: "Flanked" });
}

export function getReactionEffect() {
  if (!midiReactionEffect) return undefined;
  return midiReactionEffect;
}
export function getBonusActionEffect() {
  if (!midiBonusActionEffect) return undefined;
  return midiBonusActionEffect;
}


/**
 * Copies of the changes in a document's own effects whose key contains `key`, each with its `effect`, sorted by key.
 * An actor's list leaves out its items' transfer effects.
 * @param actorOrItem the actor or item whose effects are read
 * @param key text the change key must contain
 */
export function getChanges(actorOrItem: Actor.Implementation | Item.Implementation, key: string) {
  return actorOrItem.effects.contents
    .flat()
    .map(e => {
      // @ts-expect-error v14 system.changes not typed in fvtt-types
      let c: Array<any> = foundry.utils.duplicate(e.system.changes);
      c = c.map(change => { change.effect = e; return change; })
      return c
    })
    .flat()
    .filter(c => c.key.includes(key))
    .sort((a, b) => a.key < b.key ? -1 : 1)
}

/** `forceVision` checks a token without sight as if it had sight, whatever *Force vision when checking* is set to. */
export interface SenseOptions { forceVision?: boolean }
/**
 * Whether a token senses another by any of the given detection modes (`canSenseModes` finds at least one).
 * @param tokenEntity the observer, or its uuid
 * @param targetEntity the token observed, or its uuid
 * @param validModes detection mode ids to count, or "all"
 * @param options `forceVision`: check an observer without sight as if it had sight
 */
export function canSense(tokenEntity: TokenOrDocument | string, targetEntity: TokenOrDocument | string, validModes: Array<string> = ["all"], options: SenseOptions = {}): boolean {
  return canSenseModes(tokenEntity, targetEntity, validModes, options).length > 0;
}
/**
 * The detection modes by which a token senses another, as the perception service finds them; empty when it senses
 * nothing or either token is missing.
 * @param tokenEntity the observer, or its uuid
 * @param targetEntity the token observed, or its uuid
 * @param validModes detection mode ids to count, or "all"
 * @param options `forceVision`: check an observer without sight as if it had sight
 */
export function canSenseModes(tokenEntity: TokenOrDocument | string, targetEntity: TokenOrDocument | string, validModes: Array<string> = ["all"], options: SenseOptions = {}): Array<string> {
  const token = tokenOf(tokenFor(tokenEntity));
  const target = tokenOf(tokenFor(targetEntity));
  if (!token || !target) return [];
  return sensesModes(token.document, target.document, { modes: validModes, forceVision: options.forceVision });
}
const newCheckVisionSource = (tk: Token.Implementation) => new CONFIG.Canvas.visionSourceClass({ sourceId: `${tk.sourceId}.midiCheck`, object: tk });
type CheckVisionSource = ReturnType<typeof newCheckVisionSource> | NonNullable<Token.Implementation["vision"]>;
const checkVisionSources = new WeakMap<Token.Implementation, { key: string, source: CheckVisionSource }>();
let checkVisionGeneration = 0;

export function setupCheckVision() {
  const invalidate = () => { checkVisionGeneration++; };
  Hooks.on("createWall", invalidate);
  Hooks.on("updateWall", invalidate);
  Hooks.on("deleteWall", invalidate);
  Hooks.on("createAmbientLight", invalidate);
  Hooks.on("updateAmbientLight", invalidate);
  Hooks.on("deleteAmbientLight", invalidate);
  Hooks.on("updateScene", invalidate);
  Hooks.on("canvasReady", invalidate);
}

/** A token without sight is checked with the detection modes Foundry gives one with sight. */
function checkDetectionModes(tk: Token.Implementation) {
  const modes = Object.fromEntries(Object.entries(tk.detectionModes));
  if (!tk.hasSight) {
    modes.lightPerception ??= { enabled: true, range: Infinity };
    modes.basicSight ??= { enabled: true, range: tk.document.sight.range };
  }
  return modes;
}

/**
 * The token's own vision source while Foundry keeps one, else one detached from the canvas, so the token is left
 * as it was (https://gitlab.com/tposney/midi-qol/-/issues/1571). Cached until the token's vision data, the walls, lights or scene change.
 */
function checkVisionSource(tk: Token.Implementation, detectionModes: ReturnType<typeof checkDetectionModes>): CheckVisionSource {
  if (tk.hasSight && tk.vision?.los) return tk.vision;
  const lightPerception = detectionModes.lightPerception;
  const data = {
    // @ts-expect-error protected _getVisionSourceData
    ...tk._getVisionSourceData(),
    lightRadius: lightPerception?.enabled ? tk.getLightRadius(lightPerception.range ?? Infinity) : 0,
    preview: false,
    disabled: false
  };
  // @ts-expect-error protected _getVisionBlindedStates
  const blinded: Record<string, boolean> = tk._getVisionBlindedStates();
  const key = JSON.stringify([data, blinded, checkVisionGeneration]);
  const cached = checkVisionSources.get(tk);
  if (cached?.key === key) return cached.source;
  const source = newCheckVisionSource(tk);
  Object.assign(source.blinded, blinded);
  source.initialize(data);
  if (!source.los) {
    // @ts-expect-error protected
    source.shape = source._createRestrictedPolygon();
    source.los = source.shape;
  }
  checkVisionSources.set(tk, { key, source });
  return source;
}
export function _canSenseModes(token: Token.Implementation, target: Token.Implementation, validModesParam: Array<string> = ["all"], options: SenseOptions = {}): Array<string> {
  if (!token || !target) return ["noToken"];
  if (token.document.hidden) return [];
  // An object's stand-in is hidden: it is seen where its object's place is seen (nothing there to hide)
  if (target.document.hidden && foundry.utils.getProperty(target.document, `flags.${MODULE_ID}.standInFor`)) {
    if (!token.hasSight && !options.forceVision && !configSettings.optionalRules.invisVision) return ["senseAll"];
    const elevation = target.document.elevation ?? 0;
    return senseModesAt(token, [{ ...target.center, elevation }], token.document.level, undefined, validModesParam);
  }
  if (target.document.hidden) return [];
  if (!token.hasSight && !options.forceVision && !configSettings.optionalRules.invisVision) return ["senseAll"];
  // Foundry's constrained test points (none behind walls or surfaces from the target's movement origin), as its
  // rendering uses
  const visTestPoints: Array<{x: number, y: number, elevation?: number}> = target.document.getVisibilityTestPoints?.() ?? [target.center];
  const elevation = target.document.getMovementOrigin?.()?.elevation ?? target.document.elevation ?? 0;
  const levelId: string | undefined = target.document.level;
  return senseModesAt(token, visTestPoints.map(p => ({ x: p.x, y: p.y, elevation: p.elevation ?? elevation })), levelId, target, validModesParam);
}

/**
 * Whether the observer could see any of these points: its sight detection modes (darkvision, light, see invisibility,
 * blindsight...) and vision-providing lights, as for a token there, but with nothing there, so a hiding or invisible
 * creature at the point doesn't matter. Darkness it can't see through blocks it; so do walls. A token without sight
 * sees everything (midi's rule) unless Force vision when checking (optionalRules.invisVision) is on.
 */
export function canSeePoints(observerRef: TokenOrDocument, points: Array<{ x: number, y: number, elevation?: number }>, options: { level?: string, modes?: string[] } = {}): boolean {
  const token = tokenOf(tokenFor(observerRef));
  if (!token || !points.length) return false;
  if (!token.hasSight && !configSettings.optionalRules.invisVision) return true;
  const levelId: string | undefined = options.level ?? token.document.level;
  const elevation = token.document.elevation ?? 0;
  return senseModesAt(token, points.map(p => ({ x: p.x, y: p.y, elevation: p.elevation ?? elevation })), levelId, undefined, options.modes ?? sightModeIds()).length > 0;
}

/** The detection modes that are sight (and blindsight, which midi counts as sight) */
export function sightModeIds(): string[] {
  const detectionModes = CONFIG.Canvas.detectionModes;
  return Object.keys(detectionModes).filter(d => detectionModes[d].type === foundry.canvas.perception.DetectionMode.DETECTION_TYPES.SIGHT || d === "blindsight");
}

/** The modes the token detects at the points with (in a level), the target there when there is one */
function senseModesAt(token: Token.Implementation, points: Array<{ x: number, y: number, elevation: number }>, levelId: string | undefined, target: Token.Implementation | undefined, validModesParam: Array<string>): Array<string> {
  const detectionModes = CONFIG.Canvas.detectionModes;
  const DetectionModeCONST = foundry.canvas.perception.DetectionMode;
  const tokenDetectionModes = checkDetectionModes(token);
  const vision = checkVisionSource(token, tokenDetectionModes);
  const matchedModes: Set<string> = new Set();
  // @ts-expect-error no dnd5e-types for scene.levels
  const targetLevel = (levelId ? canvas.scene.levels?.get(levelId) : undefined) ?? canvas.level;
  const tests = points.map(point => ({
    point,
    level: targetLevel,
    los: new Map() as Map<foundry.canvas.sources.PointVisionSource, boolean>
  }));
  // @ts-expect-error CanvasVisibilityTestConfiguration not in fvtt-types
  const config: CanvasVisibilityTestConfiguration = { tests, object: target, level: targetLevel };
  const modes = CONFIG.Canvas.detectionModes;
  let validModes = new Set(validModesParam);

  // Pre-populate the LOS cache by ray casting in the token's level: core tests 360° vision against the
  // vision polygon (misses narrow gaps between walls), and in the level the GM is viewing.
  const sameLevel = token.document.level === levelId;
  if (vision) {
    const origin = { x: vision.x, y: vision.y };
    for (const test of tests) {
      const wallCollision = CONFIG.Canvas.polygonBackends.sight.testCollision(
        origin,
        test.point,
        { type: "sight", mode: "any", source: vision, useThreshold: true, priority: vision.priority, level: collisionLevel(token) }
      );
      let hasLOS = !wallCollision;
      // For cross-level tokens, also check surface collision (floors/ceilings between levels).
      // vision.elevation already reflects the visionTestHeight setting via getVisionOrigin override.
      if (hasLOS && !sameLevel) {
        const originElev = vision.elevation;
        const destElev = test.point.elevation;
        if (originElev !== destElev) {
          const surfaceBlocked = !!canvas.scene?.testSurfaceCollision?.(
            { x: origin.x, y: origin.y, elevation: originElev },
            { x: test.point.x, y: test.point.y, elevation: destElev },
            // @ts-expect-error fvtt-types: level is optional at runtime (every level is tested)
      { type: "sight", mode: "any" }
          );
          if (surfaceBlocked) hasLOS = false;
        }
      }
      // @ts-expect-error fvtt-types vision doesn't match PointVisionSource Map key
      test.los.set(vision, hasLOS);
    }
  }

  const lightSources = canvas.effects?.lightSources;
  for (const lightSource of (lightSources ?? [])) {
    if (!lightSource.active || lightSource.data.disabled) continue;
    if (!validModes.has(detectionModes.lightPerception?.id ?? DetectionModeCONST.BASIC_MODE_ID) && !validModes.has("all")) continue;
    const result = lightSource.testVisibility && lightSource.testVisibility(config);
    if (result === true) matchedModes.add(detectionModes.lightPerception?.id ?? DetectionModeCONST.BASIC_MODE_ID);
  }

  const lightPerception = (tokenDetectionModes as Record<string, any>).lightPerception;
  if (lightPerception && ["lightPerception", "all"].some(mode => validModes.has(mode))) {
    const result = (lightPerception && vision) ? modes.lightPerception.testVisibility(vision, lightPerception, config) : false;
    if (result === true)
      matchedModes.add(detectionModes.lightPerception?.id ?? DetectionModeCONST.BASIC_MODE_ID);
  }

  const basic = tokenDetectionModes[DetectionModeCONST.BASIC_MODE_ID];
  if (basic && ["basicSight", "all"].some(mode => validModes.has(mode))) {
    const result = vision ? modes.basicSight.testVisibility(vision, basic, config) : false;
    if (result === true)
      matchedModes.add(detectionModes.basicSight?.id ?? DetectionModeCONST.BASIC_MODE_ID);
  }
  for (const [modeId, detectionMode] of Object.entries(tokenDetectionModes)) {
    if (modeId === DetectionModeCONST.BASIC_MODE_ID) continue;
    if (!detectionMode.enabled) continue;
    const dm = modes[modeId];
    if (validModes.has("all") || validModes.has(modeId)) {
      const result = vision ? dm?.testVisibility(vision, detectionMode, config) : false;
      if (result === true) {
        matchedModes.add(modeId);
      }
    }
  }
  return Array.from(matchedModes);
}


/**
 * Legacy (MidiQOL.tokenForActor): the actor's drawn canvas Token. midi's code uses tokenOf(tokenFor(actor))
 * @param actor an actor, or an actor's uuid
 */
export function tokenForActor(actor: Actor.Implementation | string | undefined | null): Token.Implementation | undefined {
  return tokenOf(tokenFor(typeof actor === "string" ? fromActorUuid(actor) as Actor.Implementation | null : actor));
}

/**
 * Make the actor roll a concentration saving throw, as a use of a temporary item; when the save fails (or the actor is
 * at 0 hit points) and Remove Concentration is set, its concentration ends.
 * @param actor the concentrating actor
 * @param saveDC the save's DC
 * @returns the check's workflow, or undefined when the use failed
 */
export async function doConcentrationCheck(actor: Actor.Implementation, saveDC: number) {
  //@ts-expect-error no dnd5e-types
  const concentratingOnItemNames = Array.from(actor.concentration.items).map((item) => item.name);
  if (!concentratingOnItemNames.length) concentratingOnItemNames.push("No item");

  const itemDisplayName = `${concentrationCheckItemDisplayName}: ${concentratingOnItemNames.join(", ")}`;
  const itemData: Item.CreateData = {
    name: itemDisplayName,
    // @ts-expect-error no dnd5e-types
    type: "feat",
    img: "./modules/midi-qol/icons/concentrate.png",
    system: {
      activities: {
        concentrationCheck: {
          type: "save",
          activation: {
            type: "special",
          },
          target: {
            affects: {
              choice: false,
              count: "",
              type: "self"
            },
            override: true,
            prompt: false
          },
          damage: {
            parts: [],
            onSave: "half"
          },
          save: {
            // @ts-expect-error no dnd5e-types
            ability: actor.system.attributes.concentration.ability || "con",
            dc: {
              calculation: "",
              formula: `${saveDC}`,
            }
          },
          useConditionText: "",
          forceDialog: false,
          effectConditionText: "",
        }
      },
      identifier: "concentration-check-midi-qol",
    },
    flags: {
      "midi-qol": {
        isConcentrationCheck: true,
        noProvokeReaction: true,
        entries: concentrationCheckEntries()
      }
    }
  }

  return await _doConcentrationCheck(actor, itemData)
}

/** A failed concentration save, or 0 hit points, ends concentration (when midi checks saves and Remove concentration is on) */
function concentrationCheckEntries(): Entry[] {
  if (configSettings.autoCheckSaves === "none" || !configSettings.removeConcentration) return [];
  const end: EntryAction[] = [{ type: "effect", mode: "remove", what: "concentrating", to: "target" }];
  return [
    { id: "concentration-check.failed", on: "use.target.saveFailed", label: "Concentration lost", do: end },
    { id: "concentration-check.down", on: "use.target.each", label: "Concentration lost", if: "(target.attributes?.hp?.value ?? 1) <= 0", do: end }
  ];
}

async function _doConcentrationCheck(actor: Actor.Implementation, itemData: Item.CreateData) {
  let result: any;
  foundry.utils.setProperty(itemData, `flags.${MODULE_ID}.syntheticItem`, true);
  let ownedItem = new CONFIG.Item.documentClass(itemData, { parent: actor });
  ownedItem.prepareData();
  // @ts-expect-error no dnd5e-types
  ownedItem.prepareFinalAttributes();
  try {
    const midiOptions = { checkGMStatus: true, isConcentrationCheck: true, createWorkflow: true, workflowOptions: { versatile: false, targetConfirmation: "none" } }
    result = await completeItemUse(ownedItem, { midiOptions }, { configure: false }, { systemCard: false }); // worried about multiple effects in flight so do one at a time
  } catch (err) {
    const message = "midi-qol | doConcentrationCheck";
    TroubleShooter.recordError(err, message);
    console.warn(message, err);
  } finally {
    return result;
  }
}


/**
 * Show rolls with Dice So Nice, if enabled, then mark their dice as shown so the chat message doesn't throw them again.
 * Dice already shown are skipped; who sees them follows the message mode and, for a GM, midi's dice display settings.
 * @param rolls the roll or rolls
 * @param rollType "attackRoll", "attackRollD20" (only the d20 shown), "damageRoll", "save" or "check": picks the GM setting that applies
 * @param defaultRollMode the message mode; default the core setting
 * @param saveDisplay for a save or check, an Auto Check Saves value used instead of the setting
 * @param actor whose dice appearance is used and whose NPC rolls Dice So Nice may hide; default the rolls' card's speaker
 */
export async function displayDSNForRoll(rolls?: Roll | Roll[], rollType?: string, defaultRollMode?: string, saveDisplay?: string, actor?: Actor.Implementation | null) {
  if (!rolls) return;
  if (!(rolls instanceof Array)) rolls = [rolls];
  // Dice So Nice hides NPC rolls only for the chat messages it animates itself. Without an actor (e.g. another module
  // showing a workflow's damage), as DSN: the speaker of the card the rolls belong to.
  // @ts-expect-error originatingMessage is a custom roll option
  const card = game.messages?.get(rolls.find(r => r.options?.originatingMessage)?.options.originatingMessage);
  actor ??= card ? ChatMessage.getSpeakerActor(card.speaker) as Actor.Implementation | null : null;
  // @ts-expect-error no dsn types
  if (dice3dEnabled() && actor && !actor.hasPlayerOwner && game.settings.get("dice-so-nice", "hideNpcRolls")) {
    DSNMarkDiceDisplayed(rolls);
    return;
  }
  const promises: Promise<any>[] = [];
  // The actor's dice appearance comes from the speaker; no message id, as DSN would then recompute visibility from it
  const speaker = actor ? speakerFor({ actor, token: actor.token ?? undefined }) : null;
  const diceUser = dsnDiceUser(actor);

  for (let roll of rolls) {
    // Every die already thrown (marked hidden): nothing to show
    if (roll.dice.length && roll.dice.every(diceDisplayed)) continue;
    if (dice3dEnabled()) {
      //@ts-expect-error game.dice3d
      const dice3d = game.dice3d;
      let ghostRoll = false;
      let whisperUsers: User.Implementation[] | null = null;
      // A message mode (public/gm/blind/self/ic): dnd5e and midi pass message modes here
      const rollMode = defaultRollMode || (safeGetGameSetting("core", "messageMode") as string);
      let hideRoll = false;
      if (game.user?.isGM) {
        let dsnSetting: string = "show";
        switch (rollType) {
          case "attackRollD20":
          case "attackRoll":
            dsnSetting = configSettings.gmAttackDsn ?? "show";
            break;
          case "damageRoll":
            dsnSetting = configSettings.gmDamageDsn ?? "show";
            break;
          case "save":
          case "check": {
            // Save/ability-check DSN visibility from Save results, independent of the roll's message mode:
            //   dice (or saves not checked) → full public dice
            //   total / outcome             → ghost (GM sees the real dice; players see ghost dice, not the values)
            //   gm                          → GM only (players see nothing)
            const sd = saveDisplay ?? saveDisplayLevel();
            if (["total", "outcome"].includes(sd)) ghostRoll = true;
            else if (sd === "gm") whisperUsers = ChatMessage.getWhisperRecipients("GM") as unknown as User[];
            dsnSetting = "show";
            break;
          }
          default:
            dsnSetting = "show";
            break;
        }
        if (dsnSetting === "none") {
          hideRoll = true;
        } else if (dsnSetting === "ghost") {
          ghostRoll = true;
        } else if (rollType === "attackRollD20") {
          // For d20-only display, hide non-d20 dice from the animation
          for (let i = 1; i < roll.dice.length; i++) {
            roll.dice[i].results.forEach(r => foundry.utils.setProperty(r, "hidden", true));
          }
        }
      }
      if (!ghostRoll) {
        ghostRoll = rollMode === "blind";
      }

      if (rollMode === "self" || rollMode === "gm" || rollMode === "blind") {
        whisperUsers = ChatMessage.getWhisperRecipients("GM") as unknown as User[];
        if (rollMode !== "blind" && game.user) whisperUsers.push(game.user as unknown as User);
      }
      if (!hideRoll) {
        let displayRoll = Roll.fromData(JSON.parse(JSON.stringify(roll)));
        if (game.user?.isGM && configSettings.addFakeDice) {
          for (let term of displayRoll.terms) {
            if (term instanceof foundry.dice.terms.Die) {
              if (diceDisplayed(term)) continue;
              // for attack rolls only add a d20 if only one was rolled - else it becomes clear what is happening
              if (["attackRoll", "attackRollD20"].includes(rollType ?? "") && term.faces === 20 && term.number !== 1) continue;
              let numExtra = Math.ceil((term.number ?? 1) * Math.random());
              let extraDice = await (new foundry.dice.terms.Die({ faces: term.faces, number: numExtra }).evaluate());
              term.number = (term.number ?? 1) + numExtra;
              term.results = term.results.concat(extraDice.results);
            }
          }
        }
        displayRoll.terms.forEach(term => {
          if (term.options?.flavor) term.options.flavor = (term.options.flavor as string).toLocaleLowerCase();
          else term.options.flavor = displayRoll.options.type;
        });
        if (ghostRoll) {
          promises.push(dice3d?.showForRoll(displayRoll, diceUser, true, ChatMessage.getWhisperRecipients("GM"), !game.user?.isGM, null, speaker));
          //@ts-expect-error
          if (game.settings.get("dice-so-nice", "showGhostDice")) {
            // @ts-expect-error
            displayRoll.ghost = true;
            promises.push(dice3d?.showForRoll(displayRoll, diceUser, true, game.users?.players.map(u => (u as User).id), game.user?.isGM, null, speaker));
          }
        } else
          promises.push(dice3d?.showForRoll(displayRoll, diceUser, true, whisperUsers, rollMode === "blind" && !game.user?.isGM, null, speaker));
      }
    }

  }
  if (promises.length) await Promise.all(promises);
  //mark all dice as shown - so that toMessage does not trigger additional display on other clients
  DSNMarkDiceDisplayed(rolls);
}

/**
 * The user Dice So Nice shows a roll for: the roller, or with DSN's "Force character owner appearance" set to All, the
 * player owning the actor (DSN's rule: whose character it is, else its only non-GM user), as DSN does for its own rolls.
 */
function dsnDiceUser(actor?: Actor.Implementation | null): User.Implementation | null {
  if (!actor?.hasPlayerOwner || safeGetGameSetting("dice-so-nice", "forceCharacterOwnerAppearance") !== "2") return game.user;
  let owner = game.users?.find(u => !u.isGM && u.character?.id === actor.id);
  if (!owner && actor.ownership.default !== CONST.DOCUMENT_OWNERSHIP_LEVELS.OWNER) {
    const users = Object.keys(actor.ownership).filter(id => id !== "default" && game.users?.get(id) && !game.users.get(id)?.isGM);
    if (users.length === 1) owner = game.users?.get(users[0]);
  }
  return owner ?? game.user;
}

/** Every result of the die term has been thrown (or is not to be shown). */
function diceDisplayed(term: foundry.dice.terms.DiceTerm): boolean {
  return term.results.every(r => foundry.utils.getProperty(r, "hidden") === true);
}

export function DSNMarkDiceDisplayed(rolls: Roll | Roll[]) {
  if (rolls instanceof Roll) rolls = [rolls];
  for (let roll of rolls)
    roll.dice.forEach(d => d.results.forEach(r => foundry.utils.setProperty(r, "hidden", true)));
}

export function isReactionItem(item?: Item.Implementation): boolean {
  if (!item) return false;
  // @ts-expect-error no dnd5e-types
  return item.system.activities.some(activity => activity.activation?.type?.includes("reaction"));
}

export function getCriticalDamage() {
  return game.user?.isGM ? criticalDamageGM : criticalDamage;
}

/**
 * Whether a token can be a target. An object's stand-in (hidden, standing in for a door or tile)
 * counts for an explicit target list (`standIns`: the user's targets, a use's targets) and for a use that can target
 * objects (`activity`: its target affects objects, or an attack under the attack-objects rule); not for a scan with
 * neither (nearby creatures, flanking, another module's aura), so it isn't picked up as a creature.
 *   MidiQOL.isTargetable(token, { activity })
 * @param target the token or token document to check
 * @param options `standIns`: accept an object's stand-in; `activity`: the use, which accepts one when it can target objects
 */
export function isValidTarget(target: TokenOrDocument, { standIns = false, activity }: { standIns?: boolean, activity?: Activity } = {}): boolean {
  if (!target.actor) return false; // Tokens without actors are not valid targets
  // Group and (dnd5e 6.1) faction actors are not creatures
  if (["group", "faction"].includes(target.actor.type)) return false;
  if (midiFlagOn(target.actor, "neverTarget")) return false;
  const standIn = !!foundry.utils.getProperty(target instanceof TokenDocument ? target : target.document, `flags.${MODULE_ID}.standInFor`);
  if (standIn && !standIns && !(activity && useTargetsObjects(activity as never))) return false;
  if (target instanceof TokenDocument) {
    if (target.isSecret) return false;
    if (target.hidden && !standIn) return false; // hidden tokens are not valid targets
  } else {
    if (target.document.isSecret) return false;
    if (target.document.hidden && !standIn) return false; // hidden tokens are not valid targets
  }
  return true;
}

/**
 * The ability or skill key a name refers to, by key or localized label in any case; undefined when none matches.
 * @param rollType "test", "abil" or "save" for an ability, "skill" for a skill
 * @param ability the key or label
 */
export function validRollAbility(rollType: string, ability: string): string | undefined {
  if (typeof ability !== "string") return undefined;
  ability = ability.toLocaleLowerCase().trim();
  switch (rollType) {
    case "test":
    case "abil":
    case "save":
      if (GameSystemConfig.abilities[ability]) return ability;
      return Object.keys(GameSystemConfig.abilities).find(abl => GameSystemConfig.abilities[abl].label.toLocaleLowerCase() === ability.trim().toLocaleLowerCase())
    case "skill":
      if (GameSystemConfig.skills[ability]) return ability;
      return Object.keys(GameSystemConfig.skills).find(skl => GameSystemConfig.skills[skl].label.toLocaleLowerCase() === ability.trim().toLocaleLowerCase())
    default: return undefined;
  }
}

export function hasWallBlockingCondition(target: TokenOrDocument): boolean {
  return globalThis.MidiQOL.WallsBlockConditions.some(cond => hasCondition(target.actor, cond));
}

export function getActor(actorRef?: Actor.Implementation | TokenOrDocument | string | null): Actor.Implementation | undefined | null {
  if (!actorRef) return null;
  const entity = (typeof actorRef === "string") ? fromUuidSync(actorRef) : actorRef;
  if (entity instanceof Actor) return entity;
  if (entity instanceof foundry.canvas.placeables.Token) return entity.actor;
  if (entity instanceof TokenDocument) return entity.actor;
  if (entity instanceof Item && entity.parent instanceof Actor) return entity.parent;
  if (entity instanceof ActiveEffect && entity.parent instanceof Actor) return entity.parent;
  if (entity instanceof ActiveEffect && entity.parent instanceof Item && entity.parent.parent instanceof Actor) return entity.parent.parent;
  return null;
}

/**
 * Legacy (MidiQOL.getTokenDocument): midi's code uses tokenFor
 * @param tokenRef an actor, a token, a token document or a uuid, as tokenFor takes
 */
export function getTokenDocument(tokenRef?: Actor.Implementation | TokenOrDocument | string | null): TokenDocument.Implementation | undefined {
  return tokenFor(tokenRef);
}

/** Legacy (MidiQOL.getToken): a canvas Token as given, else tokenOf(tokenFor(ref)), which midi's code uses */
export function getToken(tokenRef?: Actor.Implementation | TokenOrDocument | string | null): Token.Implementation | undefined {
  if (tokenRef instanceof foundry.canvas.placeables.Token) return tokenRef as Token.Implementation;
  return tokenOf(tokenFor(tokenRef));
}

export function getPlaceable(tokenRef?: Actor.Implementation | TokenOrDocument | string | foundry.canvas.placeables.PlaceableObject | undefined): foundry.canvas.placeables.PlaceableObject | undefined | null {
  if (!tokenRef) return undefined;
  const entity = (typeof tokenRef === "string") ? fromUuidSync(tokenRef) : tokenRef;
  if (entity instanceof foundry.canvas.placeables.PlaceableObject) return entity;
  return tokenOf(tokenFor(entity as never));
}

type TokenCoverCalculator = { targetCover(target: TokenOrDocument): number };
type TokenCoverCalculatorClass = {
  createCoverCalculatorForTokenLocation?(token: Token.Implementation, position: { x: number, y: number }, elevation?: number): TokenCoverCalculator | undefined
};

/** Alternative Token Cover's calculator for the attacker, or one for the attacker standing at `origin` (a template's) */
function tokenCoverCalculator(attacker: Token.Implementation, origin?: CoverPosition): TokenCoverCalculator | undefined {
  const calculator = "coverCalculator" in attacker ? attacker.coverCalculator as TokenCoverCalculator | undefined : undefined;
  if (!origin || !calculator) return calculator;
  const calculatorClass = calculator.constructor as TokenCoverCalculatorClass;
  return calculatorClass.createCoverCalculatorForTokenLocation?.(attacker, { x: origin.x, y: origin.y }, origin.elevation) ?? calculator;
}

export function calcTokenCover(attacker: TokenOrDocument, target: TokenOrDocument, origin?: CoverPosition): number {
  const attackerToken = tokenOf(tokenFor(attacker));
  const targetToken = tokenOf(tokenFor(target));
  const coverCalc = attackerToken ? tokenCoverCalculator(attackerToken, origin) : undefined;
  if (!attackerToken || !targetToken || !coverCalc) {
    let message = "midi-qol | calcTokenCover | failed";
    if (!coverCalc)
      message += " tokencover not installed or cover calculator not found";
    if (!attackerToken)
      message += " atacker token not valid";
    if (!targetToken)
      message += " target token not valid";
    const err = new Error("calcTokenCover failed");
    TroubleShooter.recordError(err, message);
    console.warn(message, err);
    return 0;
  }
  return coverCalc.targetCover(target);
}


/** A token's image on midi's target lists: its actor's portrait for a character with Use Player Portrait; a video as a still */
export async function tokenPortrait(document: TokenDocument.Implementation): Promise<string> {
  let img = document.texture.src || document.actor?.img || "";
  // @ts-expect-error no dnd5e-types
  if (configSettings.usePlayerPortrait && document.actor?.type === "character") img = document.actor.img || document.texture.src || "";
  return foundry.helpers.media.VideoHelper.hasVideoExtension(img) ? videoThumbnail(img) : img;
}

/** A still of a video, from Foundry's cache of the thumbnails it made */
export async function videoThumbnail(src: string): Promise<string> {
  return game.video?.thumbs?.get(src) ?? await game.video?.createThumbnail(src, { width: 100, height: 100 }) ?? "";
}

export function getTokenName(entity?: TokenOrDocument | null): string {
  // No canvas token (another scene or level): named from its document
  const token = tokenOf(tokenFor(entity)) ?? tokenFor(entity);
  if (!token) return "<unknown>";
  return getTokenNameExact(token) ?? "<unknown>";
}

export function getTokenNameExact(entity?: TokenOrDocument): string | undefined {
  if (!(entity instanceof foundry.canvas.placeables.Token) && !(entity instanceof TokenDocument)) return undefined;
  let name: string;
  if (configSettings.useTokenNames) name = entity.name ?? entity.actor?.name ?? "<unknown>";
  else name = entity.actor?.name ?? entity.name ?? "<unknown>";
  const suffix = safeGetGameSetting("hide-npc-names", "tokenHiddenSuffix");
  if (suffix) name = name.replace(` ${suffix}`, "");
  return name;
}

/** fvtt-types' BaseGrid#measurePath accepts nothing: measure with the core grid class the grid is */
export function measureGridPath(grid: foundry.grid.BaseGrid, waypoints: Canvas.Point[]): foundry.grid.BaseGrid.MeasurePathResult | undefined {
  if (grid instanceof foundry.grid.SquareGrid) return grid.measurePath(waypoints, {});
  if (grid instanceof foundry.grid.HexagonalGrid) return grid.measurePath(waypoints, {});
  if (grid instanceof foundry.grid.GridlessGrid) return grid.measurePath(waypoints, {});
  return undefined;
}

/** canvas.grid behaving as a SquareGrid, for griddedGridless measurement on gridless scenes */
export function createSquareGridProxy(): foundry.grid.BaseGrid {
  if (!canvas.grid) throw new Error("createSquareGridProxy called without canvas.grid");
  const diagonals = safeGetGameSetting("core", "gridDiagonals");
  const canvasGridProxy: foundry.grid.BaseGrid = new Proxy(canvas.grid, {
    get: function (target, prop, _receiver) {
      if (foundry.grid.SquareGrid.prototype[prop] instanceof Function) {
        return foundry.grid.SquareGrid.prototype[prop].bind(canvasGridProxy);
      } else if (prop === "diagonals") {
        return diagonals;
      } else if (prop === "isSquare") return true;
      else if (prop === "isGridless") return false;
      else if (prop === "isHex") return false;
      return Reflect.get(target, prop);
    }
  });
  return canvasGridProxy;
}


export function getActivityAutoTargetAction(activity?: Activity): string {
  const item = activity?.item;
  if (!item) return configSettings.autoTarget;
  const autoTarget = activity.midiProperties?.autoTargetAction;
  if (!autoTarget || autoTarget === "default") return configSettings.autoTarget;
  return autoTarget;
}

export function getAoETargetType(activity: Activity): string {
  let AoETargetType: string = "any";
  const activityTarget = activity.target;
  if (activityTarget) {
    if (activityTarget.affects.type === "ally") AoETargetType = "ally";
    if (activityTarget.affects.type === "enemy") AoETargetType = "enemy";
    if (activityTarget.affects.type === "creature") AoETargetType = "any";
  }
  if (activity.midiProperties?.autoTargetType !== "any") {
    AoETargetType = activity.midiProperties?.autoTargetType ?? "";
  }
  return AoETargetType;
}

export function activityHasAutoPlaceTemplate(activity: Activity) {
  return activity && ["self", undefined].includes(activity.range?.units) && ["radius", "squareRadius"].includes(activity.target?.template.type);
}

/**
 * Whether a use of the activity targets its user: its target is Self, or it has no target and no area, a range of
 * Self, and is a utility or healing activity. dnd5e's SRD gives such spells (Mirror Image, Blur, False Life) no
 * target at all. An attack, save or damage activity with a range of Self is left alone: it is for the creature just
 * hit (Divine Smite, Searing Smite, Ensnaring Strike).
 */
export function activityTargetsSelf(activity: Activity | undefined | null): boolean {
  const target = activity?.target;
  if (target?.affects?.type === "self") return true;
  if (target?.affects?.type || target?.template?.type) return false;
  if (!activity || !["utility", "heal"].includes(activity.type)) return false;
  // dnd5e gives every activity a range of Self by default: it counts only as the spell's own range (an activity reading
  // the spell's) or the activity's own override, not for an item with no range (a feat's utility targets nobody)
  const source = (activity as unknown as { _source?: { range?: { override?: boolean, units?: string } } })._source?.range;
  const item = activity.item as { type?: string, system?: { range?: { units?: string } } } | undefined;
  const units = source?.override ? source.units : item?.type === "spell" ? item.system?.range?.units : undefined;
  return units === "self";
}

/**
 * Whether the activity's area is midi's emanation without a template (`target.template.type` "emanationNoTemplate").
 * @param activity the activity checked
 */
export function activityHasEmanationNoTemplate(activity: Activity) {
  return activity && activity.target?.template.type === "emanationNoTemplate";
}

//@ts-expect-error protected
const isEvaluated = (roll: Roll): boolean => !!roll._evaluated;

/** An evaluated roll as is, a dice-free roll evaluated here; Foundry 14 can only roll dice asynchronously. */
function evaluatedForAdding(roll: Roll): Roll {
  if (isEvaluated(roll)) return roll;
  if (!roll.isDeterministic) {
    throw new Error(`midi-qol | addRollTo: "${roll.formula}" has dice that have not been rolled; use MidiQOL.addRollToAsync, which rolls them`);
  }
  return roll.clone().evaluateSync();
}

/**
 * Add bonusRoll to roll. Dice-free rolls are evaluated here; rolls with dice must already be rolled (see addRollToAsync).
 * @param roll the roll added to: the result has its class and options; without one, bonusRoll is returned
 * @param bonusRoll its terms are appended, after a "+" unless they start with an operator; without one, roll is returned
 */
export function addRollTo(roll: Roll, bonusRoll: Roll | Roll.Evaluated<Roll.Any>): Roll {
  const OperatorTerm = foundry.dice.terms.OperatorTerm;
  if (!bonusRoll) return roll;
  if (!roll) return bonusRoll;
  if (!isEvaluated(roll)) roll = evaluatedForAdding(roll);
  else {
    for (let term of roll.terms) {
      //@ts-expect-error protected
      if (!term._evaluated && term instanceof OperatorTerm) {
        term.evaluate();
      }
    }
  }
  bonusRoll = evaluatedForAdding(bonusRoll);
  let terms;
  for (let term of bonusRoll.terms) {
    //@ts-expect-error protected
    if (!term._evaluated && term instanceof OperatorTerm) {
      term.evaluate();
    }
  }
  if (bonusRoll.terms[0] instanceof OperatorTerm) {
    terms = roll.terms.concat(bonusRoll.terms);
  } else {
    const operatorTerm = new OperatorTerm({ operator: "+" });
    terms = roll.terms.concat([operatorTerm]);
    terms = terms.concat(bonusRoll.terms);
  }
  //@ts-expect-error
  let newRoll = roll.constructor.fromTerms(terms);
  newRoll.resetFormula();
  newRoll.options = roll.options;
  return newRoll;
}

/**
 * Add bonusRoll to roll, rolling either one first if it has not been evaluated.
 * @param roll the roll added to; an unevaluated one is rolled as a clone
 * @param bonusRoll the roll whose terms are appended; an unevaluated one is rolled as a clone
 */
export async function addRollToAsync(roll: Roll, bonusRoll: Roll | Roll.Evaluated<Roll.Any>): Promise<Roll> {
  if (roll && !isEvaluated(roll)) roll = await roll.clone().evaluate();
  if (bonusRoll && !isEvaluated(bonusRoll)) bonusRoll = await bonusRoll.clone().evaluate();
  return addRollTo(roll, bonusRoll);
}

/**
 * Ask which of an item's non-transfer effects marked `flags.dae.dontApply` (all of them with `chooseAll`) to apply,
 * and apply the chosen one to the workflow's effect targets through DAE.
 * @param options `actor`, `token`: the effect's source; `item`: the item whose effects are offered; `workflow`: supplies the targets, spell level and concentration; `options.chooseAll`: offer every non-transfer effect; `options.timeout`: seconds before the dialog closes
 * @returns the effect applied; false when there was none to offer or none was chosen; undefined with no targets
 */
export async function chooseEffect({ actor, token, item, workflow, options }: {
  actor: Actor.Implementation;
  token: Token.Implementation;
  item: Item.Implementation;
  workflow: Workflow;
  options?: {
    chooseAll?: boolean;
    timeout?: number;
  }
}) {
  if (!item) return false;
  const effects = item.effects.filter(
    (e) => !e.transfer && !!(options?.chooseAll || e.flags?.dae?.dontApply)
  );
  if (effects.length === 0) {
    if (debugEnabled > 0)
      warn(`chooseEffect | no effects found for ${item.name}`);
    return false;
  }
  let targets = workflow.effectTargets;
  const concentrationUuid = workflow?.concentrationId ? workflow.actor.effects.get(workflow.concentrationId)?.uuid : undefined;
  if (!targets || targets.count === 0) return;

  const targetContent = `<p style="text-align:center"><b>${i18n('EFFECT.StatusTarget')}: [</b>${targets.documents.map((t) => t.name)}<b>]</b></p>`;
  const chosenEffect = await pickEffect(workflow.actor, effects, { content: targetContent, timeout: options?.timeout });
  if (!chosenEffect || !(chosenEffect instanceof ActiveEffect)) return false;

  const effectData = chosenEffect.toObject();
  effectData.origin = item.uuid;
  foundry.utils.setProperty(effectData, "flags.dae.dontApply", false);
  const applyItem = item.clone({ effects: [effectData] }, { keepId: true })
  await globalThis.DAE.doEffects(
    applyItem, true, targets, {
    damageTotal: 0,
    concentrationUuid,
    critical: false,
    fumble: false,
    itemCardUuid: "",
    metaData: {},
    selfEffects: "none",
    // @ts-expect-error no dnd5e-types
    spellLevel: (workflow?.spellLevel ?? applyItem.level ?? 0),
    toggleEffect: workflow?.activity.midiProperties?.toggleEffect,
    tokenUuid: token.document.uuid,
    actorUuid: actor.uuid,
    whisper: false,
    workflowOptions: workflow?.workflowOptions,
    context: {
    }
  });
  if (chosenEffect.toObject()) {
    if (debugEnabled)
      warn(
        `chooseEffect | applying effect ${chosenEffect.name} to ${targets.count} targets`,
        targets
      );
  }
  return chosenEffect;
}

/**
 * Whether a token sees another by a sight detection mode, as the perception service finds; false when either is missing.
 * @param tokenEntity the observer
 * @param targetEntity the token observed
 * @param options `forceVision`: check an observer without sight as if it had sight
 */
export function canSee(tokenEntity: TokenOrDocument, targetEntity: TokenOrDocument, options: SenseOptions = {}): boolean {
  const token = tokenOf(tokenFor(tokenEntity));
  const target = tokenOf(tokenFor(targetEntity));
  if (!token || !target) return false;
  return sensesModes(token.document, target.document, { modes: "sight", forceVision: options.forceVision }).length > 0;
}

/**
 * The total of damage rolls; rolls of type "midi-none" are left out.
 * @param rolls the rolls
 * @param countHealing healing and temporary hit points: "positive" (default) added, "negative" subtracted, "ignore" left out; the "IgnoreTemp" forms leave out temporary hit points
 */
export function sumRolls(rolls: Array<Roll> | undefined = [], countHealing?: "ignore" | "negative" | "positive" | "negativeIgnoreTemp" | "positiveIgnoreTemp"): number {
  if (!rolls) return 0;
  if (countHealing === undefined) countHealing = "positive";
  return rolls.reduce((total, roll) => {
    const type = roll.options.type ?? "";
    if (type === "midi-none") return total;
    if (["temphp"].includes(type) && countHealing === "negativeIgnoreTemp") return total;
    if (["temphp"].includes(type) && countHealing === "positiveIgnoreTemp") return total;
    if (["temphp", "healing"].includes(type) && countHealing === "ignore") return total;
    if (["temphp", "healing"].includes(type) && countHealing?.startsWith("negative")) return total - (roll?.total ?? 0);
    return total + (roll?.total ?? 0);
  }, 0);
}


/** Whether two roll arrays are the same rolls, by serialised form. */
function rollsMatch(current: readonly unknown[] | undefined, incoming: readonly unknown[]): boolean {
  if ((current?.length ?? 0) !== incoming.length) return false;
  const norm = (r: any) => typeof r === "string" ? r : JSON.stringify(r?.toJSON?.() ?? r);
  return (current ?? []).every((r, i) => norm(r) === norm(incoming[i]));
}

/*
 * A card's changes are written behind: merged as they are made, and sent together once they stop coming for WRITE_MS
 * (at most WRITE_MAX_MS after the first), or at once where a person or another client must see the card
 * (writeCardNow). One write per card at a time: what changes while one is in flight goes in the next. Core's diff (the
 * dry run Document#update makes) decides whether anything is left to send.
 */
const WRITE_MS = 20;
const WRITE_MAX_MS = 100;

class CardWriter {
  /** Changed since the last write took its changes */
  pending: Record<string, any> = {};
  /** The write in flight: reads still see it until it lands */
  sending: Record<string, any> = {};
  /** Moves on every change and write: the card's view (getCachedDocument) is rebuilt only then */
  version = 0;
  /** Run as a write takes its changes (a workflow's changes made in place, which no setter sees) */
  prepare?: () => void;
  #one = new foundry.utils.Semaphore(1);
  #soon = foundry.utils.debounce(() => void this.now(), WRITE_MS);
  #first: number | undefined;

  constructor(readonly uuid: string) { }

  change(changes: Record<string, any>): void {
    // A copy: a caller's object changed later must not change what is waiting
    changes = foundry.utils.deepClone(foundry.utils.expandObject(changes));
    if (typeof changes.content === "string") changes.content = compactCardContent(changes.content);
    foundry.utils.mergeObject(this.pending, changes, { inplace: true });
    this.version++;
    this.#first ??= Date.now();
    if (Date.now() - this.#first >= WRITE_MAX_MS) void this.now();
    else this.#soon();
  }

  /** Everything changed so far, written: resolves when it is on the card */
  now(): Promise<void> {
    this.#soon.cancel();
    return this.#one.add(() => this.#send());
  }

  /** Nothing pending is written (the card is going) */
  drop(): void {
    this.#soon.cancel();
    this.pending = {};
    this.#first = undefined;
    this.version++;
  }

  /** The write in flight has landed */
  settled(): Promise<void> { return this.#one.add(() => undefined); }

  async #send(): Promise<void> {
    this.prepare?.();
    this.#soon.cancel();
    this.#first = undefined;
    const card = fromUuidSync(this.uuid) as ChatMessage.Stored | null;
    if (!card || isDeleting(this.uuid) || foundry.utils.isEmpty(this.pending)) return;
    const changes = this.sending = this.pending;
    this.pending = {};
    try {
      // The card stores rolls as strings: a roll rebuilt from data serialises differently, so they are compared here
      if (Array.isArray(changes.rolls) && rollsMatch(card.rolls, changes.rolls)) delete changes.rolls;
      if (foundry.utils.isEmpty(card.updateSource(foundry.utils.deepClone(changes), { dryRun: true, fallback: false }))) return;
      // What waits for this card's write (a use's cues, its world facts) goes in its options (lib/carried.ts)
      const carried = takeCarried(this.uuid);
      try {
        const written = await card.update(changes, carried?.options ?? {});
        if (carried && !written) carriedNotMade(this.uuid, carried.taken);
      } catch (err) {
        if (carried) carriedNotMade(this.uuid, carried.taken);
        // The card was deleted while the write was on its way (deleted by hand, a chat clear): nothing to report
        if (!fromUuidSync(this.uuid)) return;
        TroubleShooter.recordError(err, `card write | the card ${this.uuid} rejected an update; its changes were dropped`);
        error(`card write | ${this.uuid} rejected`, changes, err);
      }
    } finally {
      this.sending = {};
      this.version++;
      if (foundry.utils.isEmpty(this.pending) && this.#one.remaining === 0 && writers.get(this.uuid) === this) writers.delete(this.uuid);
    }
  }
}
const writers = new Map<string, CardWriter>();

/**
 * Changes for a card's next write, made a moment after changes stop coming; nothing waits for it
 * @param uuid the card's uuid (none: nothing)
 * @param changes the card's changes (dotted or nested)
 * @param prepare run as the write takes its changes
 */
export function changeCard(uuid: string | null | undefined, changes: Record<string, any>, prepare?: () => void): void {
  if (!uuid) return;
  let writer = writers.get(uuid);
  if (!writer) writers.set(uuid, writer = new CardWriter(uuid));
  if (prepare) writer.prepare = prepare;
  writer.change(changes);
}

/** A card's changes so far written now (a person or another client is about to look at it); resolves when they are on it */
export async function writeCardNow(uuid: string | null | undefined): Promise<void> {
  if (uuid) await writers.get(uuid)?.now();
}

/** Changes made to a card and written at once */
export async function throttledUpdate(document: ChatMessage.Implementation, updates: ChatMessage.UpdateData) {
  if (!document?.uuid) return document;
  changeCard(document.uuid, updates as Record<string, any>);
  await writeCardNow(document.uuid);
}

/** A card's changes not yet written are dropped (its use was aborted, the card deleted) */
export function dropCardChanges(uuid: string | null | undefined): void {
  if (uuid) writers.get(uuid)?.drop();
}

/** Each card's changes not yet written, by uuid (MidiQOL.updatesCache) */
export function pendingCardChanges(): Record<string, object> {
  return Object.fromEntries([...writers].map(([uuid, writer]) => [uuid, writer.pending]));
}

const CARD_DESCRIPTION_RE = /<section class="card-header[\s\S]*?<\/section>\s*<\/section>/;

/** Drop template indentation. One space, not none, so inline elements aren't run together. */
export const compactHTML = (html: string) => html.replace(/[ \t]*\n[ \t]*/g, " ");

/** Compact midi's card markup. Idempotent. The item description is authored prose, so left alone. */
export function compactCardContent(content: string): string {
  if (!content) return content;
  const description = content.match(CARD_DESCRIPTION_RE)?.[0];
  if (!description) return compactHTML(content);
  const at = content.indexOf(description);
  return compactHTML(content.slice(0, at)) + description + compactHTML(content.slice(at + description.length));
}

// Cards being deleted, and since when: a write sent now would reach the server after the delete and be rejected. Kept a
// while only, in case the server refuses the delete
const deletingCards = new Map<string, number>();
const isDeleting = (uuid: string) => Date.now() - (deletingCards.get(uuid) ?? -Infinity) < 30000;

/**
 * A card about to be deleted, by any client-side delete (ChatMessageMidi._preDeleteOperation): its write in flight lands
 * first, its pending changes are dropped and no new ones sent
 */
export async function settleCardWrites(uuid: string): Promise<void> {
  deletingCards.set(uuid, Date.now());
  const writer = writers.get(uuid);
  writer?.drop();
  await writer?.settled();
}

/** The card is gone: stop holding writes for it */
export function forgetDeletingCard(uuid: string): void {
  deletingCards.delete(uuid);
  writers.get(uuid)?.drop();
  writers.delete(uuid);
  cardViews.delete(uuid);
}

/** A card with its changes not yet written, kept until either moves */
const cardViews = new Map<string, { document: ChatMessage.Implementation, version: number, view: ChatMessage.Implementation }>();

/**
 * A card as it will be once its changes are written: the stored card when nothing waiting changes it (most changes
 * re-state what it has: every display passes all the rolls), else a copy with them
 * @param uuid the chat message's uuid; none gives undefined
 */
export function getCachedDocument(uuid: string | undefined | null) {
  if (!uuid) return undefined;
  const document = fromUuidSync(uuid, { strict: false }) as ChatMessage.Implementation;
  const writer = document ? writers.get(uuid) : undefined;
  if (!writer || (foundry.utils.isEmpty(writer.pending) && foundry.utils.isEmpty(writer.sending))) {
    cardViews.delete(uuid);
    return document;
  }
  const kept = cardViews.get(uuid);
  if (kept && kept.document === document && kept.version === writer.version) return kept.view;
  const changes = foundry.utils.mergeObject(foundry.utils.deepClone(writer.sending), writer.pending, { inplace: false });
  if (Array.isArray(changes.rolls) && rollsMatch(document.rolls, changes.rolls)) delete changes.rolls;
  const diff = foundry.utils.isEmpty(changes) ? {} : document.updateSource(changes, { dryRun: true, fallback: false });
  //@ts-expect-error no dnd5e-types - changes not in fvtt types
  const view = foundry.utils.isEmpty(diff) ? document : document.clone(diff, { changes: diff, keepId: true }) as ChatMessage.Implementation;
  cardViews.set(uuid, { document, version: writer.version, view });
  return view;
}

export function isEffectExpired(effect: ActiveEffect.Implementation): boolean {
  if (typeof globalThis.DAE?.isEffectExpired === "function") return globalThis.DAE.isEffectExpired(effect);
  return effect.duration.remaining <= 0;
}

/**
 * End effects by a special duration (or another midi expiry): each goes to DAE's expireEffect, which deletes it or
 * suppresses it (disabled, kept) as its Expiry Mode and DAE's Special Duration Expiry Action say.
 */
export async function expireEffects(actor: Actor.Implementation, effects: ActiveEffect.Implementation[], options: any): Promise<any> {
  if (!effects) return {};
  const expired: string[] = [];
  for (const effect of effects) {
    // another expiry (e.g. a concurrent one for a different key) may have removed it
    if (!effect.id || !effect.parent?.effects.has(effect.id) || isBeingDeleted(effect)) continue;
    if (effect.uuid) endingEffects.add(effect.uuid);
    try {
      await globalThis.DAE.expireEffect(effect, options);
      expired.push(effect.id);
    } catch (err) {
      console.warn(`midi-qol | expireEffects: ${effect.name} (${effect.uuid})`, err);
    } finally {
      if (effect.uuid) endingEffects.delete(effect.uuid);
    }
  }
  return { expired };
}
// Effects being expired: still in their collection until the server's reply, so a change made to them meanwhile fails
const endingEffects = new Set<string>();

const MIDI_REMOVAL = { midiRemoval: true };

/** Still there to end: not deleted, and no delete of it from this client waiting for the server */
const stillPresent = (effect: ActiveEffect.Implementation) => !!effect.id && !!effect.uuid && !!fromUuidSync(effect.uuid, { strict: false }) && !isBeingDeleted(effect);
const alreadyGone = (err: unknown) => /does not exist/.test(String((err as Error)?.message ?? err));

/**
 * Remove effects: applied effects and enchantments are deleted, an item's own (transfer) effects disabled. Through the
 * actor's effect queue; an effect another delete got to first is left to it (a second delete fails on the server).
 */
export async function deleteAppliedEffects(actor: Actor.Implementation, effects: ActiveEffect.Implementation[], options: Record<string, unknown> = {}): Promise<{ deleted: string[], disabled: ActiveEffect[], itemEffects: ActiveEffect[] }> {
  if (!effects) return { deleted: [], disabled: [], itemEffects: [] };
  // Marked as midi's removal: dropped at its preDelete hook if another delete of the effect is ahead of it (trackPendingDeletes)
  options = { ...options, ...MIDI_REMOVAL };
  return queueActorEffects(actor, async () => {
    const actorEffectsToDelete: string[] = [];
    const effectsToDelete: ActiveEffect[] = [];
    const effectsToDisable: ActiveEffect[] = [];
    for (let effect of effects) {
      if (!stillPresent(effect)) continue;
      // @ts-expect-error no dnd5e-types
      if (effect.parent instanceof Item && effect.type === "enchantment") {
        // an applied enchantment; never an enchantment's own definition
        // @ts-expect-error no dnd5e-types
        if (effect.isAppliedEnchantment) effectsToDelete.push(effect);
      } else if (effect.transfer)
        effectsToDisable.push(effect);
      else if (effect.parent instanceof Actor)
        actorEffectsToDelete.push(effect.id!);
    }
    // One missing id fails the whole batch: what is left of it is deleted
    const deleteActorEffects = async (ids: string[], retry: boolean): Promise<void> => {
      if (!ids.length) return;
      try {
        await actor.deleteEmbeddedDocuments("ActiveEffect", ids, options);
      } catch (err) {
        if (!alreadyGone(err)) throw err;
        if (retry) await deleteActorEffects(ids.filter(id => actor.effects.has(id)), false);
      }
    };
    await deleteActorEffects(actorEffectsToDelete, true);
    for (let effect of effectsToDisable) if (stillPresent(effect)) await effect.update({ "disabled": true }, options);
    for (let effect of effectsToDelete) {
      if (!stillPresent(effect)) continue;
      try { await effect.delete(options); } catch (err) { if (!alreadyGone(err)) throw err; }
    }
    return { deleted: actorEffectsToDelete, disabled: effectsToDisable, itemEffects: effectsToDelete };
  });
}

/** Concentration requests already claimed by this client: a new message renders twice (log and notification). */
const concentrationRequestsHandled = new Set<string>();

export async function processConcentrationRequestMessage(message: ChatMessage.Implementation, _html: HTMLElement, _data: unknown) {
  if (configSettings.doConcentrationCheck !== "chat") return;
  // dnd5e's concentration prompt (challengeConcentration in midi's chat mode): one concentration button
  const system = message.system as { buttons?: { type?: string, dc?: number }[] };
  const button = (message.type as string) === "prompt" && system.buttons?.length === 1 && system.buttons[0].type === "concentration" ? system.buttons[0] : undefined;
  const hasRolled = foundry.utils.getProperty(message, `flags.${MODULE_ID}.concentrationRolled`);
  if (!button || hasRolled || !preferredActiveGM()?.isSelf || concentrationRequestsHandled.has(message.id!)) return;
  const dc = Number(button.dc ?? 10);
  const { actor: actorId, scene, token: tokenId } = message.speaker;
  const token: TokenDocument.Implementation | undefined = scene && tokenId ? game.scenes?.get(scene)?.tokens.get(tokenId) : undefined;
  const actor = token?.actor ?? (actorId ? game.actors?.get(actorId) : undefined);
  if (!actor) return;
  // Claimed before the await, so a second render of the same message cannot roll again.
  concentrationRequestsHandled.add(message.id!);
  await message.setFlag(MODULE_ID, "concentrationRolled", true);
  // Asked as midi's save settings say for the creature (the player's dialog, the card, a roll module)
  void requestConcentrationCheck(actor, token, dc, message).catch(err => error("concentration | the roll could not be made", err));
}

export function setRollOperatorEvaluated(roll: Roll) {
  // @ts-expect-error protected
  if (!roll._evaluated) return roll;
  roll.terms.forEach(t => {
    // @ts-expect-error protected
    if (!t._evaluated) t.evaluate();
  })
}
export function doSyncRoll(roll: Roll, source: string | undefined) {

  if (!roll.isDeterministic) {
    error(`%c doSyncRoll | dice expressions not supported in v12 [${roll.formula}] and will be ignored ${source}`, "color:red;");
    return new Roll("0").evaluateSync();
  } else
    return roll.evaluateSync()
}

/** A roll's total worked out again after its dice results were changed in place */
export function refreshRollTotal<T extends Roll>(roll: T): T {
  //@ts-expect-error Roll#_total and _evaluateTotal are protected
  roll._total = roll._evaluateTotal();
  return roll;
}

/**
 * Make one document depend on another (dnd5e's `flags.dnd5e.dependentOn`), so it is removed when that one is; through
 * the GM when this user doesn't own the dependent.
 * @param document the document depended on
 * @param dependent the document removed with it
 */
export async function addDependent(document: foundry.abstract.Document.Any, dependent: foundry.abstract.Document.Any) {
  if (!document?.uuid) {
    error(`midi-addDependent | document ${document?.name} does not have an uuid`);
    return;
  }
  if (!dependent?.uuid) {
    error(`midi-addDependent | dependent ${dependent?.name} does not have an uuid`);
    return;
  }

  // Always use dnd5e's dependent system - dnd5e's DependentDocumentMixin handles tracking
  // When the parent (Actor/Item/Effect/Template) is deleted, midi-qol's hooks handle cleanup
  //@ts-expect-error
  if (game.user?.isGM || dependent.isOwner) {
    //@ts-expect-error
    return dependent.setFlag("dnd5e", "dependentOn", document.uuid);
  } else {
    return unTimedExecuteAsGM("addDependent", { documentUuid: document.uuid, dependentUuid: dependent.uuid });
  }
}

/**
 * Make a document depend on the actor's concentration effect, so it is removed when concentration ends; does nothing
 * (with a console warning) when the actor isn't concentrating.
 * @param actorRef the concentrating actor, its token, or a uuid
 * @param dependent the document removed with the concentration (a Token counts as its document)
 * @param item the item concentrated on; without it, any concentration effect
 */
export async function addConcentrationDependent(actorRef: TokenOrDocument | Actor.Implementation | string, dependent: foundry.abstract.Document.Any, item?: Item.Implementation) {
  if (dependent instanceof foundry.canvas.placeables.Token) dependent = dependent.document;
  if (!dependent.uuid) {
    console.warn(`midi-qol | addConcentrationDependent | dependent ${dependent?.name} must have a uuid`);
    return undefined;
  }
  const actor = getActor(actorRef);
  if (!actor) {
    console.warn(`midi-qol | addConcentrationDependent | actor not found for ${actorRef}`);
    return undefined;
  }

  if (!item) {
    log("addConcentrationDependent | item not supplied - using any concentration effect");
  }
  const concentrationEffect = getConcentrationEffect(actor, item);
  if (!concentrationEffect) {
    console.warn(`midi-qol | addConcentrationDependent | dnd5e concentration effect not found for ${actor.name} ${item?.name ?? "no item"}`);
    return undefined;
  }
  if (game.user?.isGM || actor.isOwner) {
    //@ts-expect-error dnd5e.dependentOn
    return dependent.setFlag("dnd5e", "dependentOn", concentrationEffect.uuid)
  } else
    return unTimedExecuteAsGM("addDependent", { documentUuid: concentrationEffect.uuid, dependentUuid: dependent.uuid });
}

export function getAppliedEffects(actor: Actor.Implementation | null | undefined, { includeEnchantments }: { includeEnchantments: boolean }) {
  if (!actor) return [];
  let effects = actor.appliedEffects;
  if (includeEnchantments) {
    // @ts-expect-error no dnd5e-types
    const enchantments = actor.items.contents.flatMap(i => i.effects.contents).filter(ae => ae.isAppliedEnchantment);
    effects = effects.concat(enchantments);
  }
  return effects;
}

export function getCEEffectByName(name: string) {
  return ceInterface?.findEffect({ effectName: name });
}
export async function CEAddEffectWith(options: { uuid: string | null | undefined, effectName?: string, effectId?: string, origin?: any, effectData?: any, overlay: boolean }) {
  return ceInterface?.addEffect({ ...options, uuid: options.uuid ?? undefined });
}

export async function CERemoveEffect(options: { effectName: string, uuid: string | null | undefined, effectId?: string, origin?: string | null }) {
  return ceInterface?.removeEffect({ ...options, uuid: options.uuid ?? undefined });
}

export async function CEToggleEffect(options: { effectName?: string, uuid: string, effectId?: string, origin?: string | null, overlay?: boolean }) {
  const { effectName, uuid, effectId, origin, overlay } = options;
  return ceInterface?.toggleEffect({ uuids: [uuid], effectName, effectId, origin, overlay });
}

export function CEHasEffectApplied(options: { effectName: string, uuid: string | null | undefined, effectId?: string, origin?: string }): boolean {
  return !!ceInterface?.hasEffectApplied({ ...options, uuid: options.uuid ?? undefined });
}

/**
 * What a use started by another use (a triggered activity, a rule's `use`) reads of that use, as @trigger in its roll
 * data: its formulas (a save's DC, a damage part) are prepared with it, e.g. `8 + @prof + @trigger.mod`.
 */
export interface TriggerFacts {
  /** The ability the triggering use attacked (or saved) with, and its modifier */
  ability?: string;
  mod: number;
  /** Its first damage type */
  damageType?: string;
  /** The weapon mastery dnd5e chose for its attack (only for a weapon its user has mastered) */
  mastery?: string;
  attack?: { total?: number, critical: boolean, fumble: boolean };
  item?: { name?: string | null, uuid?: string | null, type?: string };
  activity?: { name?: string | null, uuid?: string | null, type?: string };
  actorUuid?: string | null;
  /** The area of the event a rule used it at: its counts */
  area?: { counts: Record<string, number> };
}

export function getActivityDefaultDamageType(workflow: Workflow): string {
  let defaultDamageType = workflow.activity.damage?.parts[0]?.types.first();
  if (defaultDamageType) return defaultDamageType;
  if (workflow.defaultDamageType) defaultDamageType = workflow.defaultDamageType;
  if (!defaultDamageType) defaultDamageType = MidiQOL.MQdefaultDamageType;
  return defaultDamageType;
}

export function activityHasAreaTarget(activity?: Activity): boolean {
  return (activity?.target?.template.type ?? "") in GameSystemConfig.areaTargetTypes
}

/**
 * The areas placed, of what expectedTemplateCount counts: dnd5e places a spell's several areas (a wall's panels) as one
 * region with a shape each.
 */
export function placedTemplateCount(uuids: readonly string[] = []): number {
  return uuids.reduce((n, uuid) => {
    const doc = fromUuidSync(uuid);
    return n + (doc instanceof RegionDocument ? Math.max(doc.shapes.length, 1) : 1);
  }, 0);
}

/** The templates a use of the activity places by hand: none when it has no area or places its own */
export function expectedTemplateCount(activity?: Activity): number {
  return activity && activityHasAreaTarget(activity) && !activityHasAutoPlaceTemplate(activity) ? Number(activity.target?.template?.count) || 1 : 0;
}

export interface ConvertedDuration {
  type: "turns" | "seconds" | "none";
  seconds: number | undefined;
  rounds: number | undefined;
  turns: number | undefined;
}

/**
 * An activity/item duration as an effect duration: seconds for world time, rounds or turns for combat
 * @param durationData dnd5e's duration (`units`, `value`); without units it is 1 second, as instantaneous is
 * @param inCombat true gives a duration in rounds the type "turns", false "seconds"
 */
export function convertDuration(
  durationData: { units: string; value: number } | undefined,
  inCombat: boolean
): ConvertedDuration {
  const roundTime = CONFIG.time.roundTime ?? 6;

  if (!durationData?.units) {
    return { type: "seconds", seconds: 1, rounds: 0, turns: 0 };
  }

  const { units, value } = durationData;

  if (["spec", "perm", "disp", "dstr"].includes(units)) {
    return { type: "none", seconds: undefined, rounds: undefined, turns: undefined };
  }

  if (units === "inst") {
    return { type: "seconds", seconds: 1, rounds: 0, turns: 0 };
  }

  // Turns stay turns - core tracks them once a combat exists, and a turn has no seconds equivalent.
  if (["turn", "turns"].includes(units)) {
    return { type: "turns", seconds: undefined, rounds: 0, turns: value };
  }

  if (["round", "rounds"].includes(units)) {
    return {
      type: inCombat ? "turns" : "seconds",
      seconds: value * roundTime,
      rounds: value,
      turns: 0
    };
  }

  // Convert time-based durations to seconds using the calendar
  const calendar = game.time?.calendar;
  const secondsPerMinute = calendar?.days?.secondsPerMinute ?? 60;
  const minutesPerHour = calendar?.days?.minutesPerHour ?? 60;
  const hoursPerDay = calendar?.days?.hoursPerDay ?? 24;
  const daysPerWeek = calendar?.days?.values?.length ?? 7;

  const secondsPerHour = secondsPerMinute * minutesPerHour;
  const secondsPerDay = secondsPerHour * hoursPerDay;

  let seconds: number;

  switch (units) {
    case "second":
    case "seconds":
      seconds = value;
      break;
    case "minute":
    case "minutes":
      seconds = value * secondsPerMinute;
      break;
    case "hour":
    case "hours":
      seconds = value * secondsPerHour;
      break;
    case "day":
    case "days":
      seconds = value * secondsPerDay;
      break;
    case "week":
    case "weeks":
      seconds = value * secondsPerDay * daysPerWeek;
      break;
    case "month":
    case "months":
      // Approximate - use 30 days per month
      seconds = value * secondsPerDay * 30;
      break;
    case "year":
    case "years":
      // Approximate - use 365 days per year
      seconds = value * secondsPerDay * 365;
      break;
    default:
      warn(`midi-qol | convertDuration | Unknown duration unit: ${units}`);
      return { type: "none", seconds: undefined, rounds: undefined, turns: undefined };
  }

  // Time-based units stay seconds - core tracks them in and out of combat.
  return { type: "seconds", seconds, rounds: Math.floor(seconds / roundTime), turns: 0 };
}

/**
 * The message mode a save is rolled with: blind when the `rollSavesBlind` setting lists the ability (or all), else gm,
 * or public when players see saves' dice (Save results)
 * @param abilityId the save's ability
 */
export function getSaveRollModeFor(abilityId: string) {
  if (configSettings.rollSavesBlind.includes("all") || configSettings.rollSavesBlind.includes(abilityId))
    return "blind";
  return saveDisplayLevel() !== "dice" ? "gm" : "public";
}

/**
 * The message mode a check is rolled with: blind when the `rollChecksBlind` setting lists the ability (or all), else
 * gm, or public when players see saves' dice (Save results)
 * @param abilityId the check's ability
 */
export function getCheckRollModeFor(abilityId: string) {
  if (configSettings.rollChecksBlind.includes("all") || configSettings.rollChecksBlind.includes(abilityId))
    return "blind";
  return saveDisplayLevel() !== "dice" ? "gm" : "public";
}

/**
 * Whether `action`'s keybinding (midi-qol's by default, or another namespace's such as dnd5e's) is held for `event`.
 * With no event, false, unless `held` asks for the keys held now (a use started where no click is passed: a hotbar
 * macro, another module's HUD). Not for rolls an automation makes, where a key held by chance would change them.
 */
export function areMidiKeysPressed(event: AugmentedEvent | undefined, action: string, namespace = "midi-qol", { held = false }: { held?: boolean } = {}) {
  if (!event && !held) return false;
  const activeModifiers = {};
  const KeyBoardManager = game.keyboard;
  //@ts-expect-error
  const MODIFIER_KEYS = KeyBoardManager.constructor.MODIFIER_KEYS;
  //@ts-expect-error
  const MODIFIER_CODES = KeyBoardManager.constructor.MODIFIER_CODES;
  const ClientKeyBindings = game.keybindings;
  const addModifiers = (key, pressed) => {
    activeModifiers[key] = pressed;
    MODIFIER_CODES[key].forEach(n => activeModifiers[n] = pressed);
  };
  const down = (key: string) => (MODIFIER_CODES[key] as string[]).some(code => KeyBoardManager?.downKeys.has(code));
  addModifiers(MODIFIER_KEYS.CONTROL, event ? event.ctrlKey || event.metaKey : down(MODIFIER_KEYS.CONTROL));
  addModifiers(MODIFIER_KEYS.SHIFT, event ? event.shiftKey : down(MODIFIER_KEYS.SHIFT));
  addModifiers(MODIFIER_KEYS.ALT, event ? event.altKey : down(MODIFIER_KEYS.ALT));
  return ClientKeyBindings?.get(namespace, action).some(b => {
    if (KeyBoardManager?.downKeys.has(b.key) && b.modifiers.every(m => activeModifiers[m])) return true;
    if (b.modifiers?.length) return false;
    return activeModifiers[b.key];
  });
}

/** `filter`: which of the creatures in range it may take (the activity's target condition) */
export function setRangedTargets(tokenToUse: Token.Implementation, targetDetails: Activity["target"], filter?: (token: TokenOrDocument) => boolean) {
  if (!canvas || !canvas.scene) return true;
  if (!tokenToUse) {
    ui.notifications?.warn(`${i18n("midi-qol.noSelection")}`)
    return true;
  }
  let dispositions = targetDetails.affects.type === "creature" ? [-1, 0, 1] : targetDetails.affects.type === "ally" ? [tokenToUse.document.disposition] : [-tokenToUse.document.disposition];
  game.user?.targets.forEach(t => {
    t.setTarget(false, { releaseOthers: false });
  });
  game.user?.targets.clear();
  // min dist is the number of grid squares away.
  let minDist = targetDetails.template.size;
  const targetIds: string[] = [];
  const maxTargets = targetDetails.affects?.count;
  let ignoreToken = (targetDetails.affects.special ?? "").split(";").some(spec => ["-self"].includes(spec)) ? tokenToUse : null;
  if (canvas.tokens?.placeables && canvas.grid) {
    const canvasTokens = canvas.tokens?.placeables;
    if (canvasTokens) for (let target of canvasTokens) {
      const targetDocument: TokenDocument = target.document;

      if (maxTargets !== "" && (targetIds.length ?? 0) >= Number(maxTargets)) break;
      // A use whose target includes objects reaches an object's stand-in in range
      if (!isValidTarget(target, { standIns: ["object", "creatureOrObject", "any"].includes(targetDetails.affects?.type ?? "") })) continue;
      const wallsBlock = ["wallsBlock", "wallsBlockIgnoreDefeated", "wallsBlockIgnoreIncapacitated"].includes(configSettings.rangeTarget)
      let inRange = target.actor && dispositions.includes(targetDocument.disposition);
      if (target.actor && ["wallsBlockIgnoreIncapacitated", "alwaysIgnoreIncapacitated"].includes(configSettings.rangeTarget))
        inRange = inRange && !checkIncapacitated((target.actor as Actor), debugEnabled > 0, false);
      if (["wallsBlockIgnoreDefeated", "alwaysIgnoreDefeated"].includes(configSettings.rangeTarget))
        inRange = inRange && !checkDefeated(target);
      inRange = inRange && (configSettings.rangeTarget === "none" || !hasWallBlockingCondition(target))
      if (inRange) {
        if (ignoreToken?.document.uuid === target.document.uuid) {
          inRange = false;
        }
        const distance = getDistance(target, tokenToUse, { wallsBlock });
        inRange = inRange && distance >= 0 && distance <= Number(minDist);
      }
      if (inRange && filter && !filter(target)) inRange = false;
      if (inRange) {
        target.setTarget(true, { releaseOthers: false });
        if (target.document.id) targetIds.push(target.document.id);
      }
    }

    game.user?.broadcastActivity({ targets: targetIds });
  }
  return true;
}

export function updateUserTargets(targetIds: (string | null | undefined)[]) {
  canvas.tokens?.setTargets(targetIds.filter((id): id is string => !!id));
}

// Targets saved for self-target workflows, discarded when the user retargets by hand: patching.ts's wrappers of
// Token._onClickLeft, Token._onClickRight2 and TokenLayer.selectObjects set _userInitiatedTarget for the targetToken hook.
let _savedTargetIds: (string | null)[] | null = null;
let _targetSaveDepth = 0;

/** Set by libWrapper patches in patching.ts around user-initiated targeting actions. */
export let _userInitiatedTarget = false;
export function setUserInitiatedTarget(value: boolean) { _userInitiatedTarget = value; }

export function clearTargetSave() {

  _savedTargetIds = null;
  _targetSaveDepth = 0;
}

/** From the targetToken hook: a hand retarget (click, right-click, box select) discards the saved targets */
export function onUserManualTarget(user: User) {
  if (user === game.user && _userInitiatedTarget) {
    clearTargetSave();
  }
}

export { getItemFromEffectOrigin } from "./lib/effectSource.js";

export interface EqualOp { type: "equal"; text: string }
export interface InsertOp { type: "insert"; text: string }
export interface DeleteOp { type: "delete"; text: string }
export interface ReplaceOp { type: "replace"; text: string; from: string }

export type DiffOp = EqualOp | InsertOp | DeleteOp | ReplaceOp;

export interface DiffOptions {
  ignoreWhitespace?: boolean; // Ignore spaces and tabs
  ignoreNewlines?: boolean;    // Ignore \n and \r
}

const toCodepoints = (s: string): string[] => Array.from(s);

/**
 * Apply normalization rules based on options and return:
 * - normalized string array
 * - map from normalized index to original index
 */
function normalizeWithMap(str: string, options?: DiffOptions): { norm: string[], map: number[] } {
  const norm: string[] = [];
  const map: number[] = [];
  const chars = toCodepoints(str);

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i];
    if (options?.ignoreWhitespace && /\s/.test(ch) && ch !== "\n" && ch !== "\r") continue;
    if (options?.ignoreNewlines && (ch === "\n" || ch === "\r")) continue;
    norm.push(ch);
    map.push(i);
  }
  return { norm, map };
}

export function diffStringsFull(a: string, b: string, options?: DiffOptions): DiffOp[] {
  if (a === b) return [{ type: "equal", text: a }];

  const { norm: A, map: mapA } = normalizeWithMap(a, options);
  const { norm: B, map: mapB } = normalizeWithMap(b, options);
  const n = A.length;
  const m = B.length;

  if (n === 0) return [{ type: "insert", text: b }];
  if (m === 0) return [{ type: "delete", text: a }];

  const max = n + m;
  const trace: Array<Map<number, number>> = [];
  let V = new Map<number, number>();
  V.set(1, 0);

  for (let d = 0; d <= max; d++) {
    const Vnext = new Map<number, number>();
    for (let k = -d; k <= d; k += 2) {
      let x: number;
      if (k === -d || (k !== d && (V.get(k - 1) ?? -Infinity) < (V.get(k + 1) ?? -Infinity))) {
        x = V.get(k + 1) ?? 0; // down
      } else {
        x = (V.get(k - 1) ?? 0) + 1; // right
      }
      let y = x - k;

      while (x < n && y < m && A[x] === B[y]) { x++; y++; }

      Vnext.set(k, x);

      if (x >= n && y >= m) {
        trace.push(Vnext);

        const opsRev: DiffOp[] = [];
        let kk = k, xx = x, yy = y;

        for (let D = d; D > 0; D--) {
          const Vprev = trace[D - 1];
          let kPrev: number;
          if (kk === -D || (kk !== D && (Vprev.get(kk - 1) ?? -Infinity) < (Vprev.get(kk + 1) ?? -Infinity))) {
            kPrev = kk + 1; // down/insert
          } else {
            kPrev = kk - 1; // right/delete
          }
          const xPrev = Vprev.get(kPrev)!;
          const yPrev = xPrev - kPrev;

          // Snake through equals
          while (xx > xPrev && yy > yPrev) {
            xx--; yy--;
            opsRev.push({ type: "equal", text: substringFromMap(a, mapA, xx, xx + 1) });
          }

          if (xPrev < xx) {
            opsRev.push({ type: "delete", text: substringFromMap(a, mapA, xPrev, xPrev + 1) });
          } else {
            opsRev.push({ type: "insert", text: substringFromMap(b, mapB, yPrev, yPrev + 1) });
          }

          kk = kPrev;
          xx = xPrev;
          yy = yPrev;
        }

        // Leading equals
        while (xx > 0 && yy > 0) {
          xx--; yy--;
          opsRev.push({ type: "equal", text: substringFromMap(a, mapA, xx, xx + 1) });
        }

        opsRev.reverse();
        return coalesceOps(opsRev);
      }
    }
    trace.push(Vnext);
    V = Vnext;
  }
  return [{ type: "replace", text: b, from: a }];
}

function substringFromMap(original: string, map: number[], start: number, end: number): string {
  const chars = toCodepoints(original);
  return chars.slice(map[start], map[end - 1] + 1).join("");
}

export function coalesceOps(ops: DiffOp[]): DiffOp[] {
  if (ops.length === 0) return ops;

  const merged: DiffOp[] = [];
  for (const op of ops) {
    const last = merged[merged.length - 1];
    if (last && last.type === op.type && op.type !== "replace") {
      (last as any).text += (op as EqualOp | InsertOp | DeleteOp).text;
    } else {
      merged.push({ ...op });
    }
  }

  const result: DiffOp[] = [];
  for (let i = 0; i < merged.length; i++) {
    const cur = merged[i];
    const next = merged[i + 1];
    if (cur && next && cur.type === "delete" && next.type === "insert") {
      result.push({ type: "replace", from: cur.text, text: next.text });
      i++;
    } else {
      result.push(cur);
    }
  }

  const final: DiffOp[] = [];
  for (const op of result) {
    const last = final[final.length - 1];
    if (last && last.type === "equal" && op.type === "equal") {
      last.text += op.text;
    } else {
      final.push(op);
    }
  }
  return final;
}

export function getTargetDescriptor<T extends DND5ETargetDescriptor>(uuid: string, targetDescriptors: Array<T> | undefined): T | undefined {
  if (!uuid || !targetDescriptors) return undefined;
  return targetDescriptors?.find(td => td.actor === uuid);
}

export const throttledScrollBottom = foundry.utils.throttle(() => {
  ui.chat?.scrollBottom({ waitImages: true });
}, 150);

/** Per actor, midi's latest fixed-id effect change. */
const actorEffectQueues = new Map<string | null, Promise<unknown>>();

/**
 * Runs `fn` after midi's earlier fixed-id effect changes for the actor (concurrent ones fail). `fn` must not queue for the same actor.
 * @param actor the actor whose queue is used
 * @param fn the effect change to run; its result, or its error, is the caller's
 */
export async function queueActorEffects<T>(actor: Actor.Implementation, fn: () => Promise<T>): Promise<T> {
  const key = actor.uuid;
  const run = (actorEffectQueues.get(key) ?? Promise.resolve()).catch(() => {}).then(fn);
  actorEffectQueues.set(key, run);
  try {
    return await run;
  } finally {
    if (actorEffectQueues.get(key) === run) actorEffectQueues.delete(key);
  }
}

/** Effects this client is deleting (asked, not yet confirmed): another delete of one fails on the server and toasts
 * "does not exist" (DAE expiring a marker and midi's lingering-marker check, both on the active GM) */
const deleting = new Set<string>();
export function trackPendingDeletes() {
  Hooks.on("preDeleteActiveEffect", (effect: ActiveEffect.Implementation, options: object, userId: string) => {
    const uuid = effect.uuid;
    if (userId !== game.user?.id || !uuid) return;
    // Both deletes reach this hook in the order they were asked: midi's removal behind another delete is not sent
    if ("midiRemoval" in options && deleting.has(uuid)) return false;
    deleting.add(uuid);
    // A delete that fails never reaches deleteActiveEffect
    setTimeout(() => deleting.delete(uuid), 5000);
  });
  Hooks.on("deleteActiveEffect", (effect: ActiveEffect.Implementation) => { if (effect.uuid) deleting.delete(effect.uuid); });
}

/** This client has asked to delete the effect and the server hasn't confirmed it yet */
export function isBeingDeleted(effect: ActiveEffect.Implementation): boolean {
  return !!effect.uuid && deleting.has(effect.uuid);
}

/** Deletes the actor's effect `id` if present; another caller deleting it first counts as done. */
export async function deleteEffectIfPresent(actor: Actor.Implementation, id: string | null) {
  const effect = id ? actor.effects.get(id) : undefined;
  if (!effect || (effect.uuid && deleting.has(effect.uuid))) return;
  try {
    await effect.delete();
  } catch (err) {
    if (!/does not exist/.test(String((err as Error)?.message ?? err))) throw err;
  }
}

/** Creates an effect keeping its fixed id; another caller creating it first counts as done. */
export async function createEffectWithId(actor: Actor.Implementation, data: ActiveEffect.CreateData, options: { midiLedger?: boolean } = {}) {
  try {
    await ActiveEffect.implementation.create(data, { parent: actor, keepId: true, ...options });
  } catch (err) {
    if (!/already exists/.test(String((err as Error)?.message ?? err))) throw err;
  }
}

/**
 * actor.toggleStatusEffect, queued; losing a race with another module counts as done.
 * @param actor the actor whose status changes; none gives undefined
 * @param statusId the status's id, as `actor.toggleStatusEffect` takes
 * @param options `actor.toggleStatusEffect`'s options; a lost race counts as done only with `active` true or false
 */
export async function toggleStatus(actor: Actor.Implementation | null | undefined, statusId: string,
  options: Actor.ToggleStatusEffectOptions = {}): Promise<ActiveEffect.Implementation | boolean | undefined> {
  if (!actor) return undefined;
  return queueActorEffects(actor, () => applyStatus(actor, statusId, options));
}

/**
 * Apply a status to an actor as the condition itself (the document the token HUD creates), not an effect carrying it.
 * `specialDuration` adds to the status's own; `prepare` sets the rest (origin, dependency). A creature that already
 * has the status keeps it.
 * @param actor the actor given the status; none does nothing
 * @param statusId a `CONFIG.statusEffects` id; any other does nothing
 * @param options `specialDuration`: DAE special durations added to the status's own; `prepare`: called with the effect data before it is created
 */
export async function applyStatusCondition(actor: Actor.Implementation | null | undefined, statusId: string,
  { specialDuration = [], prepare }: { specialDuration?: string[], prepare?: (effectData: ActiveEffect.CreateData) => void } = {}): Promise<void> {
  if (!actor || !CONFIG.statusEffects.find(se => se.id === statusId)) return;
  const effectData = (await ActiveEffect.implementation.fromStatusEffect(statusId)).toObject();
  prepare?.(effectData);
  const durations = new Set([...((effectData.flags?.dae?.specialDuration as string[] | undefined) ?? []), ...specialDuration]);
  if (durations.size) foundry.utils.setProperty(effectData, "flags.dae.specialDuration", [...durations]);
  const has = () => effectData._id ? actor.effects.has(effectData._id)
    : actor.effects.some(ef => ef.statuses.size === 1 && ef.statuses.has(statusId));
  if (has()) return;
  if (!actor.isOwner) {
    await unTimedExecuteAsGM("createEffects", { actorUuid: actor.uuid, effects: [effectData], options: { keepId: true } });
    return;
  }
  await queueActorEffects(actor, async () => { if (!has()) await createEffectWithId(actor, effectData); });
}

async function applyStatus(actor: Actor.Implementation, statusId: string,
  options: Actor.ToggleStatusEffectOptions): Promise<ActiveEffect.Implementation | boolean | undefined> {
  // Its fixed-id effect is already being deleted by this client: a second delete fails on the server
  const fixedId = options.active === false ? CONFIG.statusEffects.find(se => se.id === statusId)?._id : undefined;
  const ending = typeof fixedId === "string" ? actor.effects.get(fixedId) : undefined;
  if (ending && isBeingDeleted(ending)) return false;
  // Its token was removed while this waited (a summoned creature dismissed at 0 hit points)
  if (actor.token && !actor.token.parent?.tokens.has(actor.token.id ?? "")) return false;
  try {
    return await actor.toggleStatusEffect(statusId, options);
  } catch (err) {
    const message = String((err as Error)?.message ?? err);
    if (options.active === true && /already exists/.test(message)) return true;
    if (options.active === false && /does not exist/.test(message)) return false;
    throw err;
  }
}

/**
 * The use's targets as the message's targets (dnd5e's TargetsField descriptors), so dnd5e's use and rolls describe the
 * use's targets rather than reading the player's (automated uses don't write game.user.targets). Targets the
 * caller put in the message stay.
 */
export function setMessageTargets<M extends object>(message: M, workflow: { targets?: TokenDocumentSet } | undefined): M {
  if (!workflow?.targets) return message;
  if (foundry.utils.getProperty(message, "data.system.targets") !== undefined) return message;
  const TargetsField = globalThis.dnd5e?.dataModels?.chatMessage?.fields?.TargetsField;
  if (!TargetsField) return message;
  foundry.utils.setProperty(message, "data.system.targets", TargetsField.getDescriptors(workflow.targets.documents));
  return message;
}
