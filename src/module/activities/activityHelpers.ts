import { tokenFor, tokenOf } from "../lib/tokenResolver.js";
import { lineAxis, segmentCrossesRect, type ShapeFacts } from "../lib/barrierGeometry.js";
import { coneSpansRect, type ConeFacts } from "../lib/areaSpan.js";
import { areaTargetIds, MIDI_AREA_TARGETS, type AreaTargetsQuery } from "../services/areaTargets/service.js";
import { register } from "../api/services.js";
import { declareRule, ruleId, ruleOn } from "../../rules/registry.js";
import { useBarrierBetween } from "../lib/barrierUses.js";
import { stoppedAfterDialog } from "./afterUseDialog.js";
import { confirmTargets } from "../services/targetConfirmation/service.js";
import { isMidiActivityType } from "./midiActivity.js";
import { setupCanSeeSense } from "./useChecks.js";
import { TokenDocumentSet, memberCount } from "../lib/tokenDocumentSet.js";
import { Activity, ActivityUseConfiguration, RollMessageConfig, TokenOrDocument } from "../../globals.js";
import { MODULE_ID, debugEnabled, warn, i18n, GameSystemConfig } from "../../midi-qol.js";
import { Workflow } from "../Workflow.js";
import { activityTargetFilter } from "../lib/targetFilter.js";
import { activityPick, TargetConfirmationDialog, TargetConfirmationOptions, type TargetPick } from "../apps/TargetConfirmation.js";
import type { IncomingRequest } from "../lib/requests.js";
import { configSettings, targetConfirmation } from "../settings.js";
import { installedModules } from "../setupModules.js";
import { collisionLevel, getFlankingEffect, CERemoveEffect, sumRolls, computeTemplateShapeDistance, checkActivityRange, checkDefeated, checkIncapacitated, getCoverBonus, hasWallBlockingCondition, isValidTarget, activityHasAreaTarget, activityHasAutoPlaceTemplate, activityHasEmanationNoTemplate, getActivityAutoTargetAction, getAoETargetType, updateUserTargets, rangeToSceneUnits, tokenSourcePosition, tokenSourceCenter, getTokenVisionElevation, userTargetsKeepingUndrawn, convertLengthTo, MidiOptions } from "../utils.js";
import { allAttackTypes } from "../../midi-qol.js";
import Token = foundry.canvas.placeables.Token;

// Target types that represent discrete creatures (not areas)
const creatureTargetTypes = ["creature", "enemy", "ally", "willing"];

export function attachTokenOptions(selected: string) {
  return ["default", "caster", "target"].map(value => ({
    value,
    label: i18n(`midi-qol.REGION_BEHAVIOR.attachToken.${value}`),
    selected: selected === value
  }));
}

export function templateOriginOptions(selected: string) {
  return ["default", "floor", "base", "top", "eye"].map(value => ({
    value,
    label: i18n(`midi-qol.REGION_BEHAVIOR.templateOrigin.${value}`),
    selected: selected === value
  }));
}

/** Whether the enforceSingleWeaponTarget setting applies to the activity: never to an area, emanation or explicit count. */
export function shouldEnforceSingleTarget(activity: Activity): boolean {
  if (!configSettings.enforceSingleWeaponTarget) return false;
  if (!allAttackTypes.includes(activity.actionType)) return false;

  const isEmanationTargeting = activityHasAutoPlaceTemplate(activity) || activityHasEmanationNoTemplate(activity);
  const isAoETargeting = !isEmanationTargeting && activityHasAreaTarget(activity);
  if (isEmanationTargeting || isAoETargeting) return false;

  const hasExplicitCount = activity.target?.affects?.count && activity.target.affects.count !== "";
  if (hasExplicitCount) return false;

  const affectsType = activity.target?.affects?.type;
  return !affectsType || creatureTargetTypes.includes(affectsType);
}

export async function removeFlanking(actor: Actor.Implementation): Promise<void> {
  let CEFlanking = getFlankingEffect();
  if (CEFlanking && CEFlanking.name) await CERemoveEffect({ effectName: CEFlanking.name, uuid: actor.uuid });
}

export function setDamageRollMinTerms(rolls?: Roll[]) {
  if (rolls && sumRolls(rolls)) {
    for (let roll of rolls) {
      for (let term of roll.terms) {
        // A maximised die (min = faces) shows its maximum, for the card and Dice So Nice
        if (term instanceof foundry.dice.terms.Die && term.modifiers.includes(`min${term.faces}`)) {
          for (let result of term.results) {
            result.result = term.faces ?? 1;
          }
        }
      }
    }
  }
}

export async function doActivityReactions(activity: Activity, workflow: Workflow) {
  const promises: Promise<{
    name?: string;
    uuid?: string;
    ac?: number;
  }>[] = [];
  if (!foundry.utils.getProperty(activity, `flags.${MODULE_ID}.noProvokeReaction`) && !workflow?.workflowOptions.noProvokeReaction) {
    for (let targetToken of workflow.targets.tokens) {
      promises.push((async () => {
        const result = await workflow.askReactionsStep(targetToken, workflow.tokenUuid, null, "reactionpreattack", { item: activity.item, workflow, workflowOptions: foundry.utils.mergeObject(workflow.workflowOptions, { sourceActorUuid: activity.actor?.uuid, sourceItemUuid: activity.item?.uuid }, { inplace: false, overwrite: true }) });
        if (result.name) {
          targetToken.actor?.reset();
          workflow.actor.reset();
        }
        return result;
      })());
    }
  }
  return await Promise.all(promises);
}

export function preActivityConsumptionHook(activity: Activity, usageConfig: ActivityUseConfiguration, messageConfig: RollMessageConfig): boolean {
  // The checks after dnd5e's usage dialog refused the use (afterUseDialog.ts)
  if (stoppedAfterDialog(usageConfig)) return false;
  return true;
}

export function activityConsumptionHook(activity: Activity, usageConfig: ActivityUseConfiguration, messageConfig: RollMessageConfig, updates: unknown): boolean {
  return true;
}

/**
 * Whether an activity's target count is a formula (not a plain number or blank), so target confirmation waits until
 * after the consumption dialog. Read from `_source` (the activity's when `target.override`, else the item's):
 * prepareFinalData has already evaluated the formula.
 */
export function activityHasScaledTargetCount(activity: Activity): boolean {
  // @ts-expect-error no dnd5e-types - override is added by dnd5e's _setOverride, _source is raw DataModel source
  const sourceCount = activity.target?.override
    // @ts-expect-error no dnd5e-types
    ? activity._source?.target?.affects?.count
    // @ts-expect-error no dnd5e-types
    : activity.item?.system?._source?.target?.affects?.count;
  if (typeof sourceCount !== "string" || sourceCount === "") return false;
  return /[^0-9.]/.test(sourceCount);
}

function activityRequiresPostTemplateConfirmation(activity: Activity): boolean {
  if (activity.target?.template?.type) {
    return true;
  }
  if (activityHasScaledTargetCount(activity)) return true;
  return false;
}

/**
 * Whether a use of the activity asks the player to confirm its targets: the use's `targetConfirmation`, the activity's
 * own setting, else the Target Confirmation settings checked against the use's targets.
 * @param activity the activity being used
 * @param options the use's midiOptions: its `workflowOptions` and `targetsToUse` (else the user's targets are read)
 */
export function requiresTargetConfirmation(activity: Activity, options: MidiOptions): boolean {
  // midi properties store "none" as well as "never"
  if (["none", "never"].includes(options.workflowOptions?.targetConfirmation ?? "")) return false;
  if (options.workflowOptions?.targetConfirmation === "always") return true;
  // The targets this use will have: those it was given, else the user's (another use can change the user's meanwhile).
  const targets: Set<TokenOrDocument> = memberCount(options.targetsToUse) ? options.targetsToUse! : new Set(game.user?.targets ?? []);
  // Every target as a document (with a canvas token or not): what the checks read is the token's, not the canvas's
  const targetDocuments = targets instanceof TokenDocumentSet ? targets.documents
    : [...targets].map(target => tokenFor(target)).filter((document): document is TokenDocument.Implementation => !!document);
  const targetCount = targetDocuments.length;
  if (["enchant", "summon"].includes(activity.type)) return false;
  // "Choose Targets" (target.affects.choice) is for areas: dnd5e shows the checkbox only while a template type is set,
  // so a cleared template type can leave a stored true that is invisible on the sheet
  if (activity.target?.affects?.choice && activity.target?.template?.type) return true;
  if (["", "self", undefined].includes(activity.target?.affects?.type) && ["", undefined, "self"].includes(activity.range?.units)) return false;
  if (activity.target?.affects.type === "self") return false;
  if (options.workflowOptions?.attackPerTarget === true) return false;
  if ((activity.forcedTargetConfirmation ?? activity.midiProperties?.confirmTargets) === "always") return true;
  if ((activity.forcedTargetConfirmation ?? activity.midiProperties?.confirmTargets) === "never") return false;
  if (targetConfirmation.enabled && targetConfirmation.noneTargeted && ((activity.target?.affects.type ?? "") !== "" || activity.attack) && targetCount === 0)
    return true;
  let numTargets = targetCount;
  // @ts-expect-error no dnd5e-types
  if (numTargets === 0 && activity.item.type === "weapon" && shouldEnforceSingleTarget(activity))
    numTargets = 1;
  const token = tokenOf(tokenFor(activity.actor));
  if (targetConfirmation.enabled) {
    if (targetConfirmation.always && (activity.target?.affects.type ?? "") !== "self") {
      if (debugEnabled > 0) warn("target confirmation triggered from targetConfirmation.always");
      return true;
    }
    if (activity.attack && targetConfirmation.hasAttack) {
      if (debugEnabled > 0) warn("target confirmation triggered by targetConfirmation.hasAttack");
      return true;
    }
    if (activity.target?.affects.type === "creature" && targetConfirmation.hasCreatureTarget) {
      if (debugEnabled > 0) warn("target confirmation triggered from targetConfirmation.hasCreatureTarget");
      return true;
    }
    if (targetConfirmation.noneTargeted && ((activity.target?.affects.type ?? "") !== "" || activity.attack) && numTargets === 0) {
      if (debugEnabled > 0) warn("target confirmation triggered from targetConfirmation.noneTargeted");
      return true;
    }
    if (targetConfirmation.allies && token && numTargets > 0 && activity.target?.affects.type !== "self") {
      if (targetDocuments.some(t => t.disposition == token.document.disposition)) {
        if (debugEnabled > 0) warn("target confirmation triggered from targetConfirmation.allies");
        return true;
      }
    }
    if (targetConfirmation.targetSelf && activity.target?.affects.type !== "self") {
      let tokenToUse = token;
      if (tokenToUse && targets.has(tokenToUse)) {
        if (debugEnabled > 0) warn("target confirmation triggered by has targetConfirmation.targetSelf");
        return true;
      }
    }
    if (targetConfirmation.mixedDisposition && numTargets > 0) {
      const dispositions = new Set();
      for (const target of targetDocuments) dispositions.add(target.disposition);
      if (dispositions.size > 1) {
        if (debugEnabled > 0) warn("target confirmation triggered from targetConfirmation.mixedDisposition");
        return true;
      }
    }
    if (targetConfirmation.longRange && numTargets > 0 &&
      // @ts-expect-error no dnd5e-types
      (["ft", "m"].includes(activity.item.system.range?.units) || activity.item.system.range?.type === "touch")) {
      if (token) {
        for (let target of targets) {
          const { result } = checkActivityRange(activity, token, new Set([target]))
          if (result !== "normal") {
            if (debugEnabled > 0) warn("target confirmation triggered from targetConfirmation.longRange");
            return true;
          }
        }
      }
    }
    if (targetConfirmation.inCover && numTargets > 0 && token) {
      const isRangeTargeting = ["ft", "m"].includes(activity.range?.units ?? "") && ["creature", "ally", "enemy"].includes(activity.target?.affects?.type ?? "");
      if (!activity.target?.template?.type && !isRangeTargeting && token) {
        for (let target of targets) {
          if (getCoverBonus(token, target, activity) > 0) {
            if (debugEnabled > 0) warn("target confirmation triggered from targetConfirmation.inCover");
            return true;
          }
        }
      }
    }
    const isRangeTargeting = ["ft", "m"].includes(activity.range?.units ?? "") && ["creature", "ally", "enemy"].includes(activity.target?.affects.type ?? "");
    if (activity.target?.template?.type && (targetConfirmation.hasAoE)) {
      if (debugEnabled > 0) warn("target confirmation triggered by targetConfirmation.hasAoE")
      return true;
    } else if (isRangeTargeting && (targetConfirmation.hasRangedAoE)) {
      if (debugEnabled > 0) warn("target confirmation triggered by has targetConfirmation.hasRangedAoE");
      return true;
    }
  }
  return false;
}

export async function preTemplateTargets(activity: Activity, options: MidiOptions): Promise<boolean> {
  if (activityRequiresPostTemplateConfirmation(activity)) return true;
  if (requiresTargetConfirmation(activity, options))
    return await confirmTargets(activity, "preTemplate", options);
  return true;
}

export async function postTemplateConfirmTargets(activity: Activity, options: MidiOptions, workflow: Workflow): Promise<boolean> {
  const updateTargets = async () => {
    const needCanSeeSense = game.user?.targets && !workflow.targets.equals(new Set(game.user?.targets));
    workflow.setTargets(userTargetsKeepingUndrawn(workflow.targets));
    if (needCanSeeSense && isMidiActivityType(workflow.activity)) await setupCanSeeSense(workflow.activity, { workflow });
  }
  // Confirmed here only when deferred from before the template (a template or a scaled target count); otherwise
  // preTemplateTargets confirmed them
  if (activityRequiresPostTemplateConfirmation(activity) && requiresTargetConfirmation(activity, options)) {
    await workflow.flushCardWrites(); // a person decides next
    // The area's creatures to start with (the use's, not the user's targets); "Choose Targets": only those
    const inArea = activityHasAreaTarget(activity) ? workflow.targets.documents.map(document => document.uuid).filter((uuid): uuid is string => !!uuid) : undefined;
    const result = await confirmTargets(activity, "postTemplate", { ...options, startTargets: inArea,
      onlyTargets: inArea && activity.target?.affects?.choice ? inArea : undefined });
    if (result && game.user?.targets) {
      await updateTargets();
    }
    return result === true;
  }
  // Re-read from game.user.targets only with a template or scaled count (dnd5e targets the tokens inside the
  // template); otherwise setupTargets set them, and concurrent effects may have changed the user's since.
  // A use given its targets (workflowOptions.ignoreUserTargets) keeps them: the user's targets may be anyone's by now. An
  // area's targets are the template's, whatever it was given
  const keepGiven = !!workflow.workflowOptions?.ignoreUserTargets && !activityHasAreaTarget(activity);
  // Targets worked out from the template are the use's already. A use the player is shown them for reads them back, as
  // macros filter a template's targets by editing the player's (MISC Arms of the Astral Self, Limited Magic Immunity);
  // one they aren't shown keeps its own
  const ownTemplateTargets = workflow.templateTargetsComputed && !workflow.showsTargetsToUser;
  if (activityRequiresPostTemplateConfirmation(activity) && game.user?.targets && !keepGiven && !ownTemplateTargets) {
    await updateTargets();
  }
  return true;
}

/**
 * Shows the Target Confirmation dialog for the activity, with the token targeting tool active and the actor's sheet
 * minimised, and waits for it to close. Returns true when the targets are confirmed.
 * @param activity the activity being used
 * @param options the dialog's options, with the use's `workflowOptions`
 */
export function resolveTargetConfirmation(activity: Activity, options: TargetConfirmationOptions = {}): Promise<boolean> {
  return inTurn(() => showTargetPick(activityPick(activity, options), options));
}

// One Target Confirmation at a time on a client: each edits the user's targets (and the scene tool) and puts them back
// when it closes, so two open at once undo each other's
let picking: Promise<unknown> = Promise.resolve();
let picks = 0;
function inTurn<T>(show: () => Promise<T>): Promise<T> {
  picks++;
  const turn = picking.then(show).finally(() => { picks--; });
  picking = turn.catch(() => {});
  return turn;
}

/**
 * The tokens picked for `pick` in the Target Confirmation dialog (uuids), the user's own targets put back after; null
 * when cancelled. On an asked client `request` is the request it answers.
 */
export async function pickTargets(pick: TargetPick, request?: IncomingRequest): Promise<string[] | null> {
  // Behind another pick: the requester's deadline waits until this one's dialog is shown
  const held = picks > 0 && !!request && await request.hold(true);
  return inTurn(async () => {
    if (request?.settledHow) return null;
    if (held) await request?.hold(false);
    const own = [...game.user?.targets ?? []].map(token => token.id);
    try {
      if (!await showTargetPick(pick, {}, request) || (request && (request.settledHow || !await request.claim()))) return null;
      return [...game.user?.targets ?? []].flatMap(token => token.document.uuid ? [token.document.uuid] : []);
    } finally { updateUserTargets(own); }
  });
}

/** The dialog for a pick; with a request, its countdown is shown and it closes when answered elsewhere */
async function showTargetPick(pick: TargetPick, options: TargetConfirmationOptions, request?: IncomingRequest): Promise<boolean> {
  const sheet = (fromUuidSync(pick.actorUuid ?? "", { strict: false }) as Actor.Implementation | null)?.sheet as foundry.applications.api.ApplicationV2 | undefined;
  if (!canvas.tokens?.active) {
    await canvas.tokens?.activate();
  }
  // fvtt-types' scene controls types don't fit
  const uiControls = ui.controls as any;
  const savedControl = uiControls?.control;
  const savedTool = uiControls?.tool;
  const tokenControl = uiControls?.controls.tokens;
  const tokenTargetTool = tokenControl?.tools?.target;
  await uiControls?.activate({ control: tokenControl.name, tool: tokenTargetTool.name });
  const wasMaximized = !!sheet && !sheet.minimized;
  if (wasMaximized) await sheet.minimize();

  let targets = new Promise((resolve, reject) => {
    // No timeout: the dialog is closed
    options ??= {};
    options.callback = resolve;
    const dialog = new TargetConfirmationDialog(pick, options);
    request?.onSettled(() => { void dialog.close(); });
    // A dialog that fails to render cancels the use rather than leaving it waiting.
    dialog.render({ force: true }).then(() => request?.countdown()?.attach(dialog.element)).catch(err => {
      console.error("midi-qol | Target Confirmation failed to render", err);
      dialog.doCallback(false);
    });
  });
  let shouldContinue = await targets;
  for (let token of canvas.tokens?.placeables ?? []) token.initializeVisionSource();
  if (savedTool) await ui.controls?.activate({ control: savedControl.name, tool: savedTool.name });


  if (wasMaximized) await sheet.maximize();
  return !!shouldContinue;
}

/** Post the item's card, as dnd5e's own "display card" does. */
export async function showItemInfo(this: Item.Implementation): Promise<ChatMessage.Implementation | undefined> {
  // @ts-expect-error no dnd5e-types
  return this.displayCard();
}

function isTokenInside(template: foundry.canvas.placeables.MeasuredTemplate.Implementation, token: Token.Implementation, wallsBlockTargeting: boolean): boolean {
  const grid = canvas.scene?.grid;
  if (!grid) return false;
  const templatePos = { x: template.document.x, y: template.document.y };
  if (configSettings.optionalRules.wallsBlockRange !== "none" && hasWallBlockingCondition(token))
    return false;
  if (!isValidTarget(token)) return false;
  // No backing Region during preview, so derive the band from the template.
  if (!withinBand(templateElevationBand(template.document), token)) return false;

  // The centre of each square the token covers (all 4 for a large token)
  const pos = tokenSourcePosition(token);
  const startX = pos.width >= 1 ? 0.5 : (pos.width / 2);
  const startY = pos.height >= 1 ? 0.5 : (pos.height / 2);
  for (let x = startX; x < pos.width; x++) {
    for (let y = startY; y < pos.height; y++) {
      const currGrid = {
        x: pos.x + x * grid.size! - templatePos.x,
        y: pos.y + y * grid.size! - templatePos.y,
      };
      let contains = template.shape?.contains(currGrid.x, currGrid.y);
      if (contains && wallsBlockTargeting) {
        let tx = templatePos.x;
        let ty = templatePos.y;
        if (template.shape instanceof PIXI.Rectangle) {
          tx = tx + template.shape.width / 2;
          ty = ty + template.shape.height / 2;
        }

        // Volumetric templates does its own wall checks
        if (!installedModules.get("levelsvolumetrictemplates")) {
          contains = !CONFIG.Canvas.polygonBackends.sight.testCollision({ x: tx, y: ty }, { x: currGrid.x + templatePos.x, y: currGrid.y + templatePos.y }, { mode: "any", type: "move", level: collisionLevel(token) })
        }
      }
      if (contains) return true;
    }
  }
  return false;
}
export function isAoETargetable(targetToken: TokenOrDocument, options: { selfToken?: TokenOrDocument | string | null | undefined, ignoreSelf?: boolean, AoETargetType?: string, autoTarget?: string } = { ignoreSelf: false, AoETargetType: "any" }): boolean {
  if (!isValidTarget(targetToken)) return false;
  const targetDocument = tokenFor(targetToken)!;
  const autoTarget = options.autoTarget ?? configSettings.autoTarget;
  const selfToken = tokenOf(tokenFor(options.selfToken));
  if (["wallsBlockIgnoreIncapacitated", "alwaysIgnoreIncapacitated"].includes(autoTarget) && checkIncapacitated(targetToken.actor, false, false)) return false;
  if (["wallsBlockIgnoreDefeated", "alwaysIgnoreDefeated"].includes(autoTarget) && checkDefeated(targetToken)) return false;
  if (targetDocument.uuid === selfToken?.document.uuid && options.ignoreSelf) return false;
  const selfDisposition = selfToken?.document.disposition ?? 1;
  switch (options.AoETargetType) {
    case "any":
      return true;
    case "ally":
      return targetDocument.disposition === selfDisposition;
    case "notAlly":
      return targetDocument.disposition !== selfDisposition
    case "enemy":
      return targetDocument.disposition === -selfDisposition || targetDocument.disposition == CONST.TOKEN_DISPOSITIONS.SECRET;
    case "notEnemy":
      return targetDocument.disposition !== -selfDisposition && targetDocument.disposition !== CONST.TOKEN_DISPOSITIONS.SECRET;
    case "neutral":
      return targetDocument.disposition === CONST.TOKEN_DISPOSITIONS.NEUTRAL;
    case "notNeutral":
      return targetDocument.disposition !== CONST.TOKEN_DISPOSITIONS.NEUTRAL;
    case "friendly":
      return targetDocument.disposition === CONST.TOKEN_DISPOSITIONS.FRIENDLY;
    case "notFriendly":
      return targetDocument.disposition !== CONST.TOKEN_DISPOSITIONS.FRIENDLY;
    case "hostile":
      return targetDocument.disposition === CONST.TOKEN_DISPOSITIONS.HOSTILE || targetDocument.disposition == CONST.TOKEN_DISPOSITIONS.SECRET;
    case "notHostile":
      return targetDocument.disposition !== CONST.TOKEN_DISPOSITIONS.HOSTILE && targetDocument.disposition !== CONST.TOKEN_DISPOSITIONS.SECRET;
    default:
      return true;
  }
}

/**
 * midi's flags for an activity template region: the marker `isTemplateRegion` tests, the caster token and, with
 * `constrainTemplatePlacement`, the range limit `preCreateRegion` enforces. The same for a region placed interactively
 * (`dnd5e.createMeasuredTemplate`) or by `createActivityTemplateRegions`.
 */
export function midiTemplateFlags(activity: any): Record<string, unknown> {
  const flags: Record<string, unknown> = { activityTemplate: true };
  const casterToken = activity?.actor ? tokenOf(tokenFor(activity.actor)) : undefined;
  if (casterToken) flags.sourceTokenUuid = casterToken.document.uuid;
  if (activity?.item) flags.itemUuid = activity.item.uuid;
  if (activity?.actor) flags.actorUuid = activity.actor.uuid;
  // The use it is placed for
  if (activity) for (const [key, value] of Object.entries(Workflow.templateWorkflowFlags(activity))) if (value) flags[key] = value;
  const range = activity?.range;
  const rangeUnits = range?.units;
  if (configSettings.constrainTemplatePlacement && rangeUnits && !["self", "none", "any"].includes(rangeUnits)) {
    const declared = range.long || range.value;
    if (declared && declared > 0) {
      flags.maxRange = rangeUnits === "touch"
        ? (canvas?.dimensions?.distance ?? 5) : rangeToSceneUnits(declared, rangeUnits);
    }
  }
  return flags;
}

type LevelElevation = { elevation: { bottom: number, top: number, base?: number } };
type Band = { bottom: number, top: number | null, topInclusive: boolean };
const tokenLevel = (token: TokenDocument.Implementation) => token.level ?? undefined;
/** The token a region follows. Core's client document replaces the stored id with the token; fvtt-types has the id. */
const attachedToken = (region: RegionDocument.Implementation) => (region.attachment as { token?: TokenDocument.Implementation | string | null }).token as TokenDocument.Implementation | null | undefined;
/**
 * An area's band before it is kept within its level, and the height its lines of effect start from (flags.midi-qol.reach):
 * what a creature on another level, or behind a floor inside the level, is measured against.
 */
type Reach = { bottom: number, top: number | null, from: number };
/** How far a sphere or emanation reaches, for the exact test inside its band (flags.midi-qol.area). */
export type AreaReach = { kind: "sphere", radius: number, centre: number } | { kind: "emanation", radius: number, feet: number, head: number };

/** An area that starts from its caster (range Self, Touch or none) rather than at a point placed within range. */
function startsFromCaster(activity: any): boolean {
  const range = activity?.range;
  return ["self", "touch", "none"].includes(range?.units) || (!range?.value && !range?.long);
}

/** The floor of a level, if it has one. */
function levelFloor(level: LevelElevation | undefined): number | undefined {
  const floor = level?.elevation.base ?? level?.elevation.bottom;
  return Number.isFinite(floor) ? floor : undefined;
}

/** A token's feet and head, from its document (with a canvas token or not). */
function tokenSpan(token: TokenDocument.Implementation): { feet: number, head: number } {
  const feet = token.elevation ?? 0;
  return { feet, head: feet + (token.depth ?? 1) * (token.parent?.grid.distance ?? 5) };
}

/**
 * The height an area is measured from: the floor of its level, or its token's base, top (base plus its height) or eye
 * level (midi's vision height). The activity's override decides; else an area placed at a point follows Height of Areas
 * Placed at a Point (the floor, or the caster as Template Origin Height says), and one that starts from the caster or
 * follows a token follows Template Origin Height.
 */
function templateOriginElevation(activity: any, token: TokenDocument.Implementation, level: LevelElevation | undefined, attached: boolean): number {
  const override: string | undefined = activity?.regionBehavior?.templateOrigin;
  let origin = override && override !== "default" ? override : undefined;
  if (!origin && !attached && !startsFromCaster(activity) && (configSettings.optionalRules.templatePlacedOrigin ?? "floor") === "floor") origin = "floor";
  origin ??= configSettings.optionalRules.templateOriginHeight ?? "base";
  if (origin === "floor" && !attached) {
    const floor = levelFloor(level);
    if (floor !== undefined) return floor;
  }
  const placeable = token.object as Token.Implementation | null;
  if (origin === "eye" && placeable) return getTokenVisionElevation(placeable, "visionSourceHeight");
  const { feet, head } = tokenSpan(token);
  return origin === "top" ? head : feet;
}

/**
 * Keep a band within a level: an area doesn't reach through its floor or ceiling (and an animation drawn at the region's
 * bottom isn't hidden under the floor). The ceiling is the next level's floor, so a top clamped to it is exclusive: a
 * creature standing on the floor above is outside.
 */
function clampToLevel(band: Band, level: LevelElevation | undefined): Band {
  const levelBottom = level?.elevation.bottom, levelTop = level?.elevation.top;
  const bottom = Number.isFinite(levelBottom) ? Math.max(band.bottom, levelBottom as number) : band.bottom;
  if (Number.isFinite(levelTop) && (band.top === null || band.top >= (levelTop as number)))
    return { bottom: Math.min(bottom, levelTop as number), top: levelTop as number, topInclusive: false };
  return { ...band, bottom, top: band.top === null ? null : Math.max(band.top, bottom) };
}

function sceneLevel(levelId?: string | null): LevelElevation | undefined {
  return (levelId ? canvas?.scene?.levels.get(levelId) : undefined) ?? canvas?.level ?? undefined;
}

/**
 * The vertical extent of an activity's area, unclamped, measured from `token` (the caster, or the token the area
 * follows): a sphere is centred on the origin height, a cone on its axis, a cylinder, ring, cube or line stands on it,
 * and an emanation reaches its radius below the token's feet and above its head. Flat circles and squares have none.
 */
function templateBand(activity: any, shape: any, { level, token, attached = false }: { level?: LevelElevation, token?: TokenDocument.Implementation, attached?: boolean } = {})
  : { band: Band, area?: AreaReach, reach: Reach } | undefined {
  const template = activity?.target?.template ?? {};
  const type: string | undefined = template.type;
  if (!type || ["circle", "square"].includes(type)) return undefined;
  const source = token ?? (activity?.actor ? tokenOf(tokenFor(activity.actor))?.document
    ?? canvas?.scene?.tokens.find(t => t.actor === activity.actor) : undefined);
  if (!source) return undefined;
  const sceneUnits = (value: unknown): number | undefined => {
    const size = Number(value);
    if (!Number.isFinite(size) || size <= 0) return undefined;
    return convertLengthTo(size, template.units, canvas?.scene?.grid.units);
  };
  const band = (bottom: number, top: number | undefined): Band => ({ bottom, top: top ?? null, topInclusive: true });
  const { feet, head } = tokenSpan(source);
  if (type === "radius" || shape?.type === "emanation") {
    const radius = sceneUnits(template.size);
    if (radius === undefined) return undefined;
    const emanation = band(feet - radius, head + radius);
    return { band: emanation, area: { kind: "emanation", radius, feet, head }, reach: { bottom: emanation.bottom, top: emanation.top, from: (feet + head) / 2 } };
  }
  const e = templateOriginElevation(activity, source, level, attached);
  // Lines of effect start at the area's origin; from the caster, at the middle of its space (not its feet, on the floor)
  const from = attached || startsFromCaster(activity) ? (feet + head) / 2 : e;
  const withReach = (result: { band: Band, area?: AreaReach } | undefined) => result && { ...result, reach: { bottom: result.band.bottom, top: result.band.top, from } };
  const centred = (height: number | undefined) => height === undefined ? band(e, undefined) : band(e - height / 2, e + height / 2);
  switch (type) {
    case "sphere": {
      const radius = sceneUnits(template.size);
      return radius === undefined ? undefined : withReach({ band: band(e - radius, e + radius), area: { kind: "sphere", radius, centre: e } });
    }
    case "cylinder": case "ring": case "wall": { const height = sceneUnits(template.height); return withReach({ band: band(e, height === undefined ? undefined : e + height) }); }
    case "cube": { const side = sceneUnits(template.size); return withReach({ band: band(e, side === undefined ? undefined : e + side) }); }
    case "line": return withReach({ band: band(e, e + (sceneUnits(template.width) ?? canvas?.scene?.grid.distance ?? 5)) });
    case "cone": return withReach({ band: centred(regionShapeHeight(shape)) });
    default: { const height = regionShapeHeight(shape); return withReach({ band: band(e, height === undefined ? undefined : e + height) }); }
  }
}

/**
 * The elevation band (kept within the level) and reach of an activity's template region, for the region data; undefined
 * for a flat area. `tokenId` is the token the area follows or emanates from, else its caster's.
 */
export function templateElevation(activity: any, shape: any, levelId?: string, tokenId?: string): { elevation: Band, area?: AreaReach, reach: Reach } | undefined {
  const level = sceneLevel(levelId);
  const token = tokenId ? canvas?.scene?.tokens.get(tokenId) : undefined;
  const result = templateBand(activity, shape, { level, token, attached: !!tokenId });
  return result && { elevation: clampToLevel(result.band, level), area: result.area, reach: result.reach };
}

/** An elevation another module gave a template region, kept within its level. */
export function clampTemplateElevation(elevation: Band, levelId?: string): Band {
  return clampToLevel(elevation, sceneLevel(levelId));
}

/** The band of a midi-banded region that follows a token, from the token as it is now, kept within its level. */
export function attachedRegionBand(region: RegionDocument.Implementation): { elevation: Band, area?: AreaReach, reach: Reach } | undefined {
  const token = attachedToken(region);
  if (!token || !foundry.utils.getProperty(region, `flags.${MODULE_ID}.band`)) return undefined;
  const activityUuid = foundry.utils.getProperty(region, "flags.dnd5e.activity") as string | undefined;
  const activity = activityUuid ? fromUuidSync(activityUuid) : undefined;
  if (!activity) return undefined;
  const levelId = tokenLevel(token) ?? region._source.levels?.[0];
  const level = levelId ? region.parent?.levels.get(levelId) : undefined;
  const result = templateBand(activity, region.shapes[0], { level, token, attached: true });
  return result && { elevation: clampToLevel(result.band, level), area: result.area, reach: result.reach };
}

/** An area's reach: from the token it follows as it is now, else as recorded when it was placed. */
function regionReach(region: RegionDocument.Implementation): Reach | undefined {
  return attachedRegionBand(region)?.reach ?? foundry.utils.getProperty(region, `flags.${MODULE_ID}.reach`) as Reach | undefined;
}

/** Whether a scene has floors that stop movement (defineSurface regions); without any, each level's floor is solid. */
function hasMoveSurfaces(scene: Scene.Implementation | null | undefined): boolean {
  return !!scene?.getSurfaces({ type: "move" }).length;
}

/**
 * Line of effect through floors: the straight line from the area's origin to the middle of the token's space must not
 * pass through a surface that stops movement (as walls count as total cover only when they stop movement), in the
 * area's level or the token's. An opening in a floor lets it through. True when the scene has no such surfaces.
 */
export function lineOfEffectClear(region: RegionDocument.Implementation, token: TokenDocument.Implementation): boolean {
  const scene = region.parent;
  if (!scene || !hasMoveSurfaces(scene)) return true;
  const reach = regionReach(region);
  const from = regionShapeOrigin(region);
  if (!reach || !from) return true;
  const { feet, head } = tokenSpan(token);
  const size = scene.grid.size;
  const origin = { x: from.x, y: from.y, elevation: reach.from };
  const target = { x: token.x + token.width * size / 2, y: token.y + token.height * size / 2, elevation: (feet + head) / 2 };
  const levels = new Set([region._source.levels?.[0], tokenLevel(token)].filter((id): id is string => !!id));
  for (const level of levels) if (scene.testSurfaceCollision(origin, target, { type: "move", mode: "any", level })) return false;
  return true;
}

/**
 * Whether an area reaches a token: within the area's band or, on another level, its reach (only where the scene's floors
 * have openings), within a sphere's or emanation's true reach, and with a clear line of effect through any floors.
 * The 2D shape and walls are tested separately.
 */
export function areaReachesToken(region: RegionDocument.Implementation, token: TokenOrDocument): boolean {
  const document = tokenFor(token);
  if (!document) return false;
  let band: { bottom: number, top: number, topInclusive?: boolean };
  if (onRegionLevel(region, token)) band = regionElevationBand(region);
  else {
    const reach = regionReach(region);
    if (!reach || !hasMoveSurfaces(region.parent)) return false;
    band = { bottom: reach.bottom, top: reach.top ?? Infinity, topInclusive: true };
  }
  return withinBand(band, token) && withinAreaReach(region, document) && lineOfEffectClear(region, document);
}

/**
 * Creatures on other levels that an activity's areas reach through openings in the floors. Core doesn't draw tokens on
 * a level other than the one viewed, so they can't be the user's targets: they are added to the workflow's.
 */
export function computeOffLevelTemplateTargets(activity: Activity | undefined, templates: (RegionDocument.Implementation | string)[]): TokenDocument.Implementation[] {
  const autoTarget = getActivityAutoTargetAction(activity);
  const scene = canvas?.scene;
  if (autoTarget === "none" || !scene || !hasMoveSurfaces(scene)) return [];
  const selfToken = tokenOf(tokenFor(activity?.actor));
  const ignoreSelf = (activity?.target?.affects.special ?? "").split(";").includes("-self");
  const AoETargetType = activity ? getAoETargetType(activity) : "any";
  const wallsBlockTargeting = ["wallsBlock", "wallsBlockIgnoreDefeated", "wallsBlockIgnoreIncapacitated"].includes(autoTarget);
  const drawn = new Set(canvas.tokens?.placeables.map(t => t.document) ?? []);
  const reached = new Map<string, TokenDocument.Implementation>();
  for (const ref of templates) {
    const region = (typeof ref === "string" ? fromUuidSync(ref) : ref) as RegionDocument.Implementation | null;
    if (!region || region.documentName !== "Region" || !foundry.utils.getProperty(region, `flags.${MODULE_ID}.reach`)) continue;
    for (const document of scene.tokens) {
      if (drawn.has(document) || !document.actor || onRegionLevel(region, document)) continue;
      if (!isAoETargetable(document, { selfToken, ignoreSelf, AoETargetType, autoTarget })) continue;
      if (isTokenInsideRegion(region, document, wallsBlockTargeting)) reached.set(document.id!, document);
    }
  }
  const filter = activityTargetFilter(activity);
  return filter ? [...reached.values()].filter(filter) : [...reached.values()];
}

const gap = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, Math.max(a0, b0) - Math.min(a1, b1));

/**
 * Whether a token in an area's shape and band is within the area's reach in 3D: a sphere's from its centre, an
 * emanation's from its token's space. Only height is limited: a token level with the centre is inside wherever the 2D
 * shape includes it, so grid-based shapes keep their corner squares.
 */
export function withinAreaReach(region: RegionDocument.Implementation, token: TokenDocument.Implementation): boolean {
  const stored = foundry.utils.getProperty(region, `flags.${MODULE_ID}.area`) as AreaReach | undefined;
  if (!stored?.radius) return true;
  const area = attachedRegionBand(region)?.area ?? stored;
  const scene = region.parent;
  const perPixel = (scene?.grid.distance ?? 5) / (scene?.grid.size ?? 100);
  const size = scene?.grid.size ?? 100;
  const box = { x0: token.x, y0: token.y, x1: token.x + token.width * size, y1: token.y + token.height * size };
  const { feet, head } = tokenSpan(token);
  const shape: any = region.shapes[0];
  let horizontal: number, vertical: number;
  if (area.kind === "emanation") {
    const base = attachedToken(region) ?? shape?.base;
    if (!base) return true;
    const from = { x0: base.x, y0: base.y, x1: base.x + base.width * size, y1: base.y + base.height * size };
    horizontal = Math.hypot(gap(from.x0, from.x1, box.x0, box.x1), gap(from.y0, from.y1, box.y0, box.y1)) * perPixel;
    vertical = gap(area.feet, area.head, feet, head);
  } else {
    const cx = shape?.x, cy = shape?.y;
    if (!Number.isFinite(cx) || !Number.isFinite(cy)) return true;
    horizontal = Math.hypot(gap(cx, cx, box.x0, box.x1), gap(cy, cy, box.y0, box.y1)) * perPixel;
    vertical = gap(area.centre, area.centre, feet, head);
  }
  const reach = Math.sqrt(Math.max(0, area.radius ** 2 - Math.min(horizontal, area.radius) ** 2));
  return vertical <= reach + 1e-6;
}

/**
 * Whether a region is a template: one midi marked when an activity placed it, or one created
 * through Foundry's MeasuredTemplate compatibility layer. `flags.dnd5e.activity` is not a test —
 * dnd5e sets it on any region that belongs to an activity.
 */
export function isTemplateRegion(region: unknown): boolean {
  return !!(foundry.utils.getProperty(region as object, "flags.core.MeasuredTemplate")
    || foundry.utils.getProperty(region as object, `flags.${MODULE_ID}.activityTemplate`));
}

/**
 * Creates template Regions for an activity at known positions, without the placement UI (TrapWorkflow, auto-placed
 * templates): dnd5e's `TemplatePlacement.fromActivity` only places interactively. The region data mirrors what
 * fromActivity builds, so the result is indistinguishable from a hand-placed one. Sizes go through dnd5e's
 * `convertLength`, from the activity's units to the scene's, then to pixels.
 */
export async function createActivityTemplateRegions(
  activity: any,
  placements: { x: number, y: number, direction?: number, token?: TokenDocument.Implementation, centred?: boolean }[],
  extraFlags: Record<string, unknown> = {}
): Promise<RegionDocument.Stored[]> {
  const scene = canvas?.scene;
  if (!scene || !placements.length) return [];
  const target = activity?.target?.template ?? {};
  const shapeType = GameSystemConfig.areaTargetTypes?.[target.type]?.template;
  if (!shapeType) return [];

  const convert = (value: number | undefined) => {
    if (!value) return 0;
    return convertLengthTo(value, target.units, scene.grid.units) * (scene.grid.size / scene.grid.distance);
  };
  const size = convert(target.size);
  const width = convert(target.width) || (scene.grid.size);

  const shapeFor = (x: number, y: number, rotation: number, token?: TokenDocument.Implementation, centred = false) => {
    // A rectangle's origin is its corner: `centred`, the point given is its middle
    const middle = centred && ["rect", "rectangle"].includes(shapeType) ? size / 2 : 0;
    const base = { x: x - middle, y: y - middle, rotation };
    switch (shapeType) {
      case "circle": return { ...base, type: "circle", radius: size };
      case "emanation":
        // As TemplatePlacement.fromActivity builds it: measured from the token's edge, not its centre.
        if (!token) return { ...base, type: "circle", radius: size };
        const { x: tokenX, y: tokenY, width: tokenWidth, height: tokenHeight } = tokenSourcePosition(token);
        return {
          type: "emanation", radius: size,
          base: { type: "token", x: tokenX, y: tokenY, width: tokenWidth, height: tokenHeight, shape: token._source.shape, rotation: 0 }
        };
      case "cone": return { ...base, type: "cone", angle: CONFIG.MeasuredTemplate.defaults.angle, radius: size };
      case "ray":
      case "line": return { ...base, type: "line", length: size, width };
      case "rect":
      case "rectangle": return { ...base, type: "rectangle", width: size, height: size };
      case "ring": return { ...base, type: "ring", radius: size, outerWidth: width, innerWidth: 0 };
      default: return { ...base, type: "circle", radius: size };
    }
  };

  const rollData = activity.getRollData?.() ?? {};
  const levelId = canvas?.level?.id ?? undefined;
  const regionData = placements.map(({ x, y, direction, token, centred }) => {
    const shape = shapeFor(x, y, direction ?? 0, token, centred);
    const placed = templateElevation(activity, shape, levelId, shapeType === "emanation" ? token?.id ?? undefined : undefined);
    return foundry.utils.mergeObject({
    name: `${activity.item?.name ?? "Template"} [${game.user?.name}]`,
    color: game.user?.color,
    shapes: [shape],
    elevation: placed?.elevation ?? { bottom: null, top: null },
    levels: [levelId],
    restriction: { enabled: true, type: "move" },
    visibility: CONST.REGION_VISIBILITY.ALWAYS,
    highlightMode: "coverage",
    displayMeasurements: true,
    flags: {
      core: { MeasuredTemplate: true },
      dnd5e: {
        activity: activity.uuid,
        item: activity.item?.uuid,
        origin: activity.getUsageToken?.()?.uuid,
        spellLevel: rollData?.item?.level
      }
    }
  }, { flags: { [MODULE_ID]: { ...midiTemplateFlags(activity), ...extraFlags, ...(placed ? { band: true, area: placed.area ?? null, reach: placed.reach } : {}) } } });
  });

  return await scene.createEmbeddedDocuments("Region", regionData as unknown as RegionDocument.CreateData[]) as unknown as RegionDocument.Stored[];
}

/**
 * The tokens inside the templates, as `computeTargetsFromTemplates`, made the user's targets.
 * @param templates the templates: placeables, documents, Regions or UUIDs
 * @param selfTokenRef the using creature's token, for dispositions and `ignoreSelf`
 * @param ignoreSelf leave out the self token
 * @param AoETargetType which dispositions count, relative to the self token ("any", "ally", "enemy", "notAlly"...)
 * @param autoTarget the Auto target action; default midi's setting
 */
export function selectTargetsFromTemplates(
  templates: (foundry.canvas.placeables.MeasuredTemplate.Implementation | MeasuredTemplateDocument
    | RegionDocument.Implementation | string)[],
  selfTokenRef: TokenOrDocument | string | null | undefined = "",
  ignoreSelf: boolean = false,
  AoETargetType: string = "any",
  autoTarget?: string
): Token.Implementation[] {
  const tokens = computeTargetsFromTemplates(templates, selfTokenRef, ignoreSelf, AoETargetType, autoTarget);
  const targetIds = tokens.map(t => t.id).filter(Boolean) as string[];
  updateUserTargets(targetIds);
  return tokens;
}

/**
 * The tokens an activity's templates target, by the activity's own settings: auto-target action,
 * AoE target type, "-self" and target count. Undefined when the activity does not auto-target.
 */
export function computeActivityTemplateTargets(
  activity: Activity | undefined,
  templates: Parameters<typeof computeTargetsFromTemplates>[0]
): Token.Implementation[] | undefined {
  const autoTarget = getActivityAutoTargetAction(activity);
  if (autoTarget === "none") return undefined;
  const ignoreSelf = (activity?.target?.affects.special ?? "").split(";").includes("-self");
  const filter = activityTargetFilter(activity);
  const inside = computeTargetsFromTemplates(templates, tokenOf(tokenFor(activity?.actor)), ignoreSelf,
    activity ? getAoETargetType(activity) : "any", autoTarget);
  const tokens = filter ? inside.filter(filter) : inside;
  const maxTargets = Number(activity?.target?.affects.count) || 0;
  return maxTargets > 0 ? tokens.slice(0, maxTargets) : tokens;
}


/**
 * The tokens inside a template (a MeasuredTemplate placeable or document, a RegionDocument, or a UUID), without
 * setting game.user.targets; Region-based (testPoint) when there is no placeable. Handles WalledTemplates and
 * VolumetricTemplates; the latter's computeRegion3d may change game.user.targets, but the returned array is the result.
 */
export function computeTargetsFromTemplate(
  template: foundry.canvas.placeables.MeasuredTemplate.Implementation | MeasuredTemplateDocument
    | RegionDocument.Implementation | string,
  selfTokenRef: TokenOrDocument | string | null | undefined = "",
  ignoreSelf: boolean = false,
  AoETargetType: string = "any",
  autoTarget?: string
): Token.Implementation[] {
  if (!autoTarget) autoTarget = configSettings.autoTarget;
  if (autoTarget === "none") return [];

  let mTemplate: foundry.canvas.placeables.MeasuredTemplate.Implementation | undefined;
  let regionDoc: RegionDocument.Implementation | undefined;

  if (typeof template === "string") {
    const doc = fromUuidSync(template);
    if (doc?.documentName === "Region") {
      regionDoc = doc as RegionDocument.Implementation;
    } else if (doc) {
      const mtDoc = doc as MeasuredTemplateDocument;
      mTemplate = mtDoc.object ?? undefined;
      if (!mTemplate && mtDoc._id) {
        // A proxy MeasuredTemplateDocument with no placeable: its backing Region
        regionDoc = canvas.scene?.regions.get(mtDoc._id) ?? undefined;
      }
    }
  } else if ((template as { documentName?: string })?.documentName === "Region") {
    // Possibly unsaved: `canvas.regions.placeRegions` hands one to `onChange` on every move during placement, and
    // testPoint is pure geometry. This is the live targeting preview.
    regionDoc = template as unknown as RegionDocument.Implementation;
  } else if (template instanceof MeasuredTemplateDocument) {
    mTemplate = template.object ?? undefined;
    if (!mTemplate && template._id) {
      regionDoc = canvas.scene?.regions.get(template._id) ?? undefined;
    }
  } else {
    mTemplate = template as foundry.canvas.placeables.MeasuredTemplate.Implementation;
  }

  if (!mTemplate && regionDoc) {
    return computeTargetsFromRegion(regionDoc, selfTokenRef, ignoreSelf, AoETargetType, autoTarget);
  }
  if (!mTemplate) return [];

  // v14 never draws MeasuredTemplates, so the walled shape is never computed and
  // targetsWithinShape() returns nothing - fall through rather than targeting nobody.
  const useWalledTemplates = autoTarget === "walledtemplates"
    && !!game.modules.get("walledtemplates")?.active && !!mTemplate.shape;
  if (!useWalledTemplates) {
    // A cone's or ray's shape may be stale during preview (the old direction)
    const templateType = mTemplate.document.t;
    if (templateType === "cone" || templateType === "ray" || !mTemplate.shape) {
      const { shape } = computeTemplateShapeDistance(mTemplate.document);
      mTemplate.shape = shape;
    }
  }

  const selfToken = tokenOf(tokenFor(selfTokenRef));
  let targetTokens: Token.Implementation[] = [];

  const lvtCandidates = installedModules.get("levelsvolumetrictemplates") && !useWalledTemplates
    ? (canvas.tokens?.placeables ?? []).filter(tk => isAoETargetable(tk, { selfToken, ignoreSelf, AoETargetType, autoTarget }))
    : undefined;
  const lvtInside = lvtCandidates
    ? lvtContainedIds(getBackingRegion(mTemplate.document), lvtCandidates)
    : undefined;

  if (lvtInside) {
    const wallsBlockTargeting = ["wallsBlock", "wallsBlockIgnoreDefeated", "wallsBlockIgnoreIncapacitated"].includes(autoTarget);
    const regionDoc = getBackingRegion(mTemplate.document);
    // lvt only sees the declared band, whose top is null - apply the derived top.
    const band = regionDoc ? regionElevationBand(regionDoc) : templateElevationBand(mTemplate.document);
    targetTokens = lvtCandidates!.filter(tk => tk.id && lvtInside.includes(tk.id)
      && withinBand(band, tk)
      && !(wallsBlockTargeting && regionDoc && regionWallBlocked(regionDoc, tk)));
  } else if (useWalledTemplates) {
    //@ts-expect-error walledtemplates
    targetTokens = (mTemplate.targetsWithinShape) ? mTemplate.targetsWithinShape() : [];
    targetTokens = targetTokens.filter(token => isAoETargetable(token, { selfToken, ignoreSelf, AoETargetType, autoTarget }));
  } else {
    const wallsBlockTargeting = ["wallsBlock", "wallsBlockIgnoreDefeated", "wallsBlockIgnoreIncapacitated"].includes(autoTarget);
    for (const token of (canvas.tokens?.placeables ?? [])) {
      if (!isAoETargetable(token, { selfToken, ignoreSelf, AoETargetType, autoTarget })) continue;
      if (token.actor && isTokenInside(mTemplate, token, wallsBlockTargeting)) {
        if (token.id) {
          targetTokens.push(token);
        }
      }
    }
  }
  return targetTokens;
}

/** Vertical extent of an AoE in scene units - core leaves the backing Region's elevation.top null. */
function aoeHeight(shapeType: string, dims: { radius?: number, width?: number, angle?: number, curvature?: string }): number | undefined {
  switch (shapeType) {
    case "circle": case "sphere": case "radius":
      return dims.radius === undefined ? undefined : dims.radius * 2;
    case "ellipse":
      return dims.radius === undefined ? undefined : dims.radius * 2;
    case "rectangle": case "rect": case "line": case "ray": case "ring":
      return dims.width;
    case "cone": {
      if (dims.radius === undefined) return undefined;
      const angleRad = (dims.angle ?? 0) * (Math.PI / 180);
      if (dims.curvature === "flat") return dims.radius * Math.tan(angleRad / 2) * 2;
      if (dims.curvature === "semicircle") return dims.radius - (dims.radius / (1 + Math.tan(angleRad / 2))) * 2;
      return dims.radius * Math.sin(angleRad / 2) * 2;
    }
  }
  return undefined;
}

/** Vertical extent of a region shape (document or source data) in scene units. */
function regionShapeHeight(shape: any): number | undefined {
  if (!shape) return undefined;
  const dp = canvas.scene?.dimensions?.distancePixels ?? 1;
  return aoeHeight(shape.type, {
    radius: (shape.radius ?? shape.radiusX ?? shape.outerWidth) / dp,
    width: (shape.width ?? shape.outerWidth) / dp,
    angle: shape.angle,
    curvature: shape.curvature
  });
}

/** Region elevation band, deriving top from the shape when core leaves it null. */
function regionElevationBand(regionDoc: RegionDocument.Implementation): { bottom: number, top: number, topInclusive?: boolean } {
  const declaredBottom = regionDoc.elevation?.bottom;
  const bottom = Number.isFinite(declaredBottom) ? declaredBottom as number : -Infinity;
  const declaredTop = regionDoc.elevation?.top;
  const topInclusive = (regionDoc.elevation as { topInclusive?: boolean } | undefined)?.topInclusive;
  if (Number.isFinite(declaredTop)) return { bottom, top: declaredTop as number, topInclusive };
  const height = regionShapeHeight(regionDoc.shapes?.at?.(0));
  // No declared bottom: unbounded, as there is no base to add a height to (-Infinity + height would exclude every
  // token). dnd5e 6.0's TemplatePlacement sets no elevation at all.
  if (height === undefined || !Number.isFinite(bottom)) return { bottom, top: Infinity };
  return { bottom, top: bottom + height };
}

/** Template elevation band - used during preview, before a Region exists. */
function templateElevationBand(templateDoc: any): { bottom: number, top: number } {
  const bottom = templateDoc.elevation ?? 0;
  const height = aoeHeight(templateDoc.t, {
    radius: templateDoc.distance,
    width: templateDoc.width ?? templateDoc.distance,
    angle: templateDoc.angle,
    curvature: "round"
  });
  return { bottom, top: height === undefined ? Infinity : bottom + height };
}

/** The token's feet are in the band, as core tests a region's elevation: an exclusive top leaves out a token standing on it. */
function withinBand(band: { bottom: number, top: number, topInclusive?: boolean }, token: TokenOrDocument): boolean {
  const elev = tokenSourcePosition(token).elevation;
  if (elev < band.bottom) return false;
  if (elev === band.bottom) return true;
  return band.topInclusive === false ? elev < band.top : elev <= band.top;
}

/** As core: a region contains only tokens on its levels. */
function onRegionLevel(regionDoc: RegionDocument.Implementation, token: TokenOrDocument): boolean {
  const document = tokenFor(token);
  return document ? regionDoc.includedInLevel(tokenLevel(document)) : true;
}

/** The Region backing a template - same id on v14. */
function getBackingRegion(doc: any): RegionDocument.Implementation | undefined {
  if (!doc) return undefined;
  if (doc.documentName === "Region") return doc as RegionDocument.Implementation;
  return (doc._id ? canvas.scene?.regions.get(doc._id) : undefined) ?? undefined;
}

/**
 * Volumetric containment via levelsvolumetrictemplates. Undefined if it can't answer, so callers
 * fall back to midi's own test. Sets game.user.targets as a side effect; midi writes the final set.
 */
function lvtContainedIds(regionDoc: RegionDocument.Implementation | undefined, candidates: Token.Implementation[]): string[] | undefined {
  if (!regionDoc) return undefined;
  const api = (game.modules.get("levelsvolumetrictemplates") as any)?.API;
  if (typeof api?.computeRegion3d !== "function") return undefined;
  return api.computeRegion3d(regionDoc, candidates.map(tk => tk.document), false) ?? [];
}

/**
 * The point a Region's area spreads from, for wall and cover checks. Not every shape has x/y: an emanation keeps
 * its position on its base token (dnd5e 6's self-centred areas), a polygon in its points; reading them as 0 measured
 * from the scene's corner.
 */
export function regionShapeOrigin(regionDoc: RegionDocument.Implementation): { x: number, y: number } | undefined {
  const shape = regionDoc.shapes?.at?.(0) as any;
  if (!shape) return undefined;
  const gridSize = canvas.scene?.grid.size ?? 100;
  switch (shape.type) {
    case "emanation": {
      // core moves an attached emanation's base with its token, so the base is where the token is
      const base = shape.base ?? {};
      if (base.type === "token") return { x: base.x + (base.width ?? 1) * gridSize / 2, y: base.y + (base.height ?? 1) * gridSize / 2 };
      if (base.type === "rectangle") return { x: base.x + (base.width ?? 0) / 2, y: base.y + (base.height ?? 0) / 2 };
      return { x: base.x ?? 0, y: base.y ?? 0 };
    }
    case "rectangle": {
      const dx = (0.5 - (shape.anchorX ?? 0)) * (shape.width ?? 0);
      const dy = (0.5 - (shape.anchorY ?? 0)) * (shape.height ?? 0);
      const angle = Math.toRadians(shape.rotation ?? 0);
      return { x: shape.x + dx * Math.cos(angle) - dy * Math.sin(angle), y: shape.y + dx * Math.sin(angle) + dy * Math.cos(angle) };
    }
    case "polygon": {
      const points: number[] = shape.points ?? [];
      const n = points.length / 2;
      if (!n) return undefined;
      let x = 0, y = 0;
      for (let i = 0; i < points.length; i += 2) { x += points[i]; y += points[i + 1]; }
      return { x: x / n, y: y / n };
    }
    default:
      return { x: shape.x ?? 0, y: shape.y ?? 0 };
  }
}

/**
 * Where an area spreads from, for the cover of a save against it: its shape's origin, at the height its lines of effect
 * start from (a sphere's centre, the middle of the caster's space for an area that starts from its caster, the base of
 * a cylinder or cube). A cube that starts from its caster has the caster on one of its faces: none, the caster is the
 * origin.
 */
export function regionCoverOrigin(region: RegionDocument.Implementation, activity?: Activity): { x: number, y: number, elevation: number } | undefined {
  const shape = region.shapes?.at?.(0) as { type?: string } | undefined;
  if (shape?.type === "rectangle" && activity && startsFromCaster(activity)) return undefined;
  const origin = regionShapeOrigin(region);
  return origin && { ...origin, elevation: regionReach(region)?.from ?? region.elevation?.bottom ?? 0 };
}

/** A movement wall between the region's shape origin and a token (lvt does no wall checking on v14). */
function regionWallBlocked(regionDoc: RegionDocument.Implementation, token: Token.Implementation): boolean {
  const origin = regionShapeOrigin(regionDoc);
  if (!origin) return false;
  return !!CONFIG.Canvas.polygonBackends.sight.testCollision(
    origin,
    tokenSourceCenter(token),
    { mode: "any", type: "move", level: collisionLevel(token) }
  );
}

/**
 * The tokens inside a Region (testPoint), for a template with no MeasuredTemplate placeable. No WalledTemplates
 * support.
 */
function computeTargetsFromRegion(
  regionDoc: RegionDocument.Implementation,
  selfTokenRef: TokenOrDocument | string | null | undefined,
  ignoreSelf: boolean,
  AoETargetType: string,
  autoTarget: string
): Token.Implementation[] {
  const selfToken = tokenOf(tokenFor(selfTokenRef));
  const wallsBlockTargeting = ["wallsBlock", "wallsBlockIgnoreDefeated", "wallsBlockIgnoreIncapacitated"].includes(autoTarget);
  const candidates = (canvas.tokens?.placeables ?? []).filter(token =>
    token.actor && isAoETargetable(token, { selfToken, ignoreSelf, AoETargetType, autoTarget }));

  // Which of them the area contains: the areaTargets service's provider, then the areaTargetRules (midi's below)
  const ids = areaTargetIds({ region: regionDoc, candidates: candidates.map(token => token.document), source: selfToken?.document, wallsBlock: wallsBlockTargeting, autoTarget });
  return candidates.filter(token => token.id && ids.has(token.id));
}

const tokensOf = (query: AreaTargetsQuery): Token.Implementation[] =>
  query.candidates.map(document => tokenOf(document)).filter((token): token is Token.Implementation => !!token);
const idsOf = (tokens: Token.Implementation[]): string[] => tokens.map(token => token.id).filter((id): id is string => !!id);

/** midi's own test: a centre of one of the squares the creature covers is in the area */
function geometryContains(query: AreaTargetsQuery): string[] {
  return idsOf(tokensOf(query).filter(token => isTokenInsideRegion(query.region, token, query.wallsBlock) && !areaBarred(query.region, token)));
}

/** Levels Volumetric Templates' test for the area's own level, midi's for a creature on another; undefined when it can't answer */
function volumetricContains(query: AreaTargetsQuery): string[] | undefined {
  const regionDoc = query.region;
  const candidates = tokensOf(query);
  const inside = lvtContainedIds(regionDoc, candidates);
  if (!inside) return undefined;
  const band = regionElevationBand(regionDoc);
  // LVT tests the region's own level; a creature on another level is reached only through an opening (midi's test)
  return idsOf(candidates.filter(tk => tk.id && (inside.includes(tk.id) && onRegionLevel(regionDoc, tk)
    ? withinBand(band, tk) && withinAreaReach(regionDoc, tk.document) && lineOfEffectClear(regionDoc, tk.document)
    : !onRegionLevel(regionDoc, tk) && isTokenInsideRegion(regionDoc, tk, query.wallsBlock))
    && !(query.wallsBlock && regionWallBlocked(regionDoc, tk))));
}

/**
 * A cone's point is narrower than a creature: one whose space both sides of the cone pass through fills the cone's
 * width there and is in it, though its centre (or a share of its space) is not. Never the creature the cone is from,
 * whose own space the point sits on.
 */
function coneSpanAdds(query: AreaTargetsQuery, inside: ReadonlySet<string>): { add: string[] } | undefined {
  const cones = (query.region.shapes as unknown as ConeFacts[]).filter(shape => shape.type === "cone");
  const size = canvas.scene?.grid?.size;
  if (!cones.length || !size) return undefined;
  const origin = regionShapeOrigin(query.region);
  const add = tokensOf(query).filter(token => {
    if (!token.id || inside.has(token.id) || token.document === query.source) return false;
    const pos = tokenSourcePosition(token);
    const space = { x: pos.x, y: pos.y, width: pos.width * size, height: pos.height * size };
    if (!cones.some(cone => coneSpansRect(cone, space))) return false;
    if (configSettings.optionalRules.wallsBlockRange !== "none" && hasWallBlockingCondition(token)) return false;
    if (!isValidTarget(token) || !areaReachesToken(query.region, token) || areaBarred(query.region, token)) return false;
    return !(query.wallsBlock && origin && CONFIG.Canvas.polygonBackends.sight.testCollision(
      origin,
      { x: space.x + space.width / 2, y: space.y + space.height / 2 },
      { mode: "any", type: "move", level: collisionLevel(token) }
    ));
  });
  return add.length ? { add: idsOf(add) } : undefined;
}

/** midi's part in area targeting: its own test, its adapter for Levels Volumetric Templates, and the cone's point as a rule */
export function registerAreaTargetContributors(): void {
  register("areaTargets", MIDI_AREA_TARGETS, { contains: geometryContains }, { label: "midi-qol.Services.AreaTargets.Midi" });
  register("areaTargets", "levelsvolumetrictemplates", { contains: volumetricContains },
    { priority: 10, available: () => !!installedModules.get("levelsvolumetrictemplates"), label: "Levels Volumetric Templates" });
  // An optional rule (Placing templates): switched by its setting, as midi's other rules are
  const rule = declareRule({ id: ruleId("areaConeSpan"), setting: "areaConeSpan", service: "areaTargetRules", label: "midi-qol.AreaConeSpan.Name",
    settings: () => ({areaConeSpan: new foundry.data.fields.BooleanField({ label: "midi-qol.AreaConeSpan.Name", hint: "midi-qol.AreaConeSpan.Hint", initial: true })}) });
  register("areaTargetRules", rule.id, { adjust: coneSpanAdds }, { label: rule.label, available: () => ruleOn("areaConeSpan") });
}

/** An area placed on one side of a barrier to uses leaves out those on the other (lib/barrierUses.ts) */
function areaBarred(regionDoc: RegionDocument.Implementation, token: Token.Implementation): boolean {
  const origin = regionShapeOrigin(regionDoc);
  if (!origin) return false;
  const bottom = regionDoc.elevation?.bottom;
  const activityUuid = foundry.utils.getProperty(regionDoc, "flags.dnd5e.activity");
  const activity = typeof activityUuid === "string" ? fromUuidSync(activityUuid) as unknown as Activity | null : null;
  return !!useBarrierBetween({ ...origin, elevation: typeof bottom === "number" && Number.isFinite(bottom) ? bottom : token.document.elevation ?? 0 }, token.document, activity);
}

/**
 * isTokenInside() for a Region: each grid square the token covers, optionally blocked by walls.
 */
function isTokenInsideRegion(
  regionDoc: RegionDocument.Implementation,
  token: TokenOrDocument,
  wallsBlockTargeting: boolean
): boolean {
  const grid = canvas.scene?.grid;
  if (!grid) return false;

  if (configSettings.optionalRules.wallsBlockRange !== "none" && hasWallBlockingCondition(token))
    return false;
  if (!isValidTarget(token)) return false;
  if (!areaReachesToken(regionDoc, token)) return false;

  const wallOrigin = regionShapeOrigin(regionDoc) ?? { x: 0, y: 0 };

  const pos = tokenSourcePosition(token);
  const startX = pos.width >= 1 ? 0.5 : (pos.width / 2);
  const startY = pos.height >= 1 ? 0.5 : (pos.height / 2);
  for (let x = startX; x < pos.width; x++) {
    for (let y = startY; y < pos.height; y++) {
      const testX = pos.x + x * grid.size!;
      const testY = pos.y + y * grid.size!;

      // Tolerance 1 counts the boundary as inside, as isTokenInside() does: regionDoc.testPoint is strict (boundary
      // outside), and core's token.testInsideRegion() uses 0.75
      let contains = regionDoc.polygonTree.testPoint({ x: testX, y: testY }, 1);

      if (contains && wallsBlockTargeting) {
        // Even with lvt: it does no wall checking on v14
        contains = !CONFIG.Canvas.polygonBackends.sight.testCollision(
          wallOrigin,
          { x: testX, y: testY },
          { mode: "any", type: "move", level: collisionLevel(token) }
        );
      }

      if (contains) return true;
    }
  }
  // An area thinner than a space (a wall): a creature is in it when it passes through the creature's space
  const space = { x: pos.x, y: pos.y, width: pos.width * grid.size!, height: pos.height * grid.size! };
  const thin = (regionDoc.shapes as unknown as (ShapeFacts & { width?: number })[]).some(shape =>
    shape.type === "line" && (shape.width ?? 0) < grid.size! && segmentCrossesRect(lineAxis(shape), space));
  if (!thin) return false;
  return !wallsBlockTargeting || !CONFIG.Canvas.polygonBackends.sight.testCollision(
    wallOrigin,
    { x: space.x + space.width / 2, y: space.y + space.height / 2 },
    { mode: "any", type: "move", level: collisionLevel(token) }
  );
}

/**
 * The valid target tokens inside any of the templates, without changing the user's targets.
 * @param templates the templates: placeables, documents, Regions or UUIDs
 * @param selfTokenRef the using creature's token, for dispositions and `ignoreSelf`
 * @param ignoreSelf leave out the self token
 * @param AoETargetType which dispositions count, relative to the self token ("any", "ally", "enemy", "notAlly"...)
 * @param autoTarget the Auto target action (walls block, ignore defeated or incapacitated); default midi's setting
 */
export function computeTargetsFromTemplates(
  templates: (foundry.canvas.placeables.MeasuredTemplate.Implementation | MeasuredTemplateDocument
    | RegionDocument.Implementation | string)[],
  selfTokenRef: TokenOrDocument | string | null | undefined = "",
  ignoreSelf: boolean = false,
  AoETargetType: string = "any",
  autoTarget?: string
): Token.Implementation[] {
  const allTargetTokens: Set<Token.Implementation> = new Set();

  for (const template of templates) {
    const tokens = computeTargetsFromTemplate(template, selfTokenRef, ignoreSelf, AoETargetType, autoTarget);
    tokens.forEach(t => allTargetTokens.add(t));
  }
  return Array.from(allTargetTokens);
}

/** The selected tokens in the scene, else the user's character's tokens. */
export function getSceneTargets(): Token.Implementation[] {
  return globalThis.dnd5e.utils.getSceneTargets();
}