import { configSettings } from "../settings.js";
import { askOwner, damageTypeOption, FIELDS_FORM, iconSelect, registerOwnerForm } from "../lib/askOwner.js";
import { tokenFor, tokenOf } from "../lib/tokenResolver.js";
import { areaNeedsRules, areaUsedActivities, enteredEffects } from "../lib/entries/areaEvents.js";
import { MidiActivity } from "./midiActivity.js";
import { tokenSourceCenter } from "../utils.js";
import { Activity, EmanationShapeData } from "../../globals.js";
import { MODULE_ID, error, i18n, busyWait } from "../../midi-qol.js";
import { unTimedExecuteAsGM } from "../GMAction.js";
import { Workflow } from "../Workflow.js";
import { getToken, activityHasAutoPlaceTemplate, getActivityAutoTargetAction, isActivityType } from "../utils.js";
import { createActivityTemplateRegions, selectTargetsFromTemplates } from "./activityHelpers.js";
import { sideBand, type BarrierSide, type ShapeFacts } from "../lib/barrierGeometry.js";
import { activityTargetCondition } from "../lib/targetFilter.js";
import { OBSCURES_FLAG } from "../lib/obscuringAreas.js";
import { settingRef } from "../lib/entries/config.js";

/*
 * An activity's regions: the emanation it places around its user, and the behaviours (rules, light, attachment) it
 * gives a region.
 */

/**
 * Applies an optional region update and creates region behaviours: locally for a GM, else in one socket call. Gated on
 * isGM, not canUserModify: the player who placed the template owns the region, but creating embedded RegionBehaviors
 * needs scene write, which only GMs have.
 */
export async function writeRegion(
  regionDoc: any,
  ops: { update?: Record<string, any>; behaviors?: any[] }
): Promise<any> {
  const hasUpdate = !!(ops.update && Object.keys(ops.update).length > 0);
  const hasBehaviors = !!(ops.behaviors && ops.behaviors.length > 0);
  if (!hasUpdate && !hasBehaviors) return undefined;

  if (game.user?.isGM) {
    if (hasUpdate) await regionDoc.update(ops.update);
    if (hasBehaviors) return regionDoc.createEmbeddedDocuments("RegionBehavior", ops.behaviors);
    return undefined;
  }

  return unTimedExecuteAsGM("setupRegion", {
    regionUuid: regionDoc.uuid,
    update: hasUpdate ? ops.update : undefined,
    behaviors: hasBehaviors ? ops.behaviors : undefined,
  });
}

export async function resolveAttachTokenId(activity: MidiActivity, workflow: Workflow | undefined, mode: "caster" | "target"): Promise<string | undefined> {
  if (mode === "caster") return (workflow?.token ?? tokenOf(tokenFor(activity.actor)))?.document.id ?? undefined;
  const fromWorkflow = workflow?.targets.tokens ?? [];
  const targets = fromWorkflow.length > 0
    ? fromWorkflow
    : Array.from(game.user?.targets ?? []) as Token.Implementation[];
  if (targets.length === 0) {
    ui.notifications?.warn(i18n("midi-qol.REGION_BEHAVIOR.attachToken.noTarget"));
    return undefined;
  }
  if (targets.length === 1) return targets[0].document.id ?? undefined;
  return promptAttachTargetPicker(activity, targets);
}

export async function promptAttachTargetPicker(activity: MidiActivity, targets: Token.Implementation[]): Promise<string | undefined> {
  const optionsHtml = targets
    .map(t => `<option value="${t.document.id}">${foundry.utils.escapeHTML(t.document.name ?? t.name ?? t.id ?? "")}</option>`)
    .join("");
  const content = `
    <p>${i18n("midi-qol.REGION_BEHAVIOR.attachToken.pickerHint")}</p>
    <select name="attachTargetId" autofocus>${optionsHtml}</select>
  `;
  const picked = await askOwner<{ attachTargetId?: string }>(activity.actor, { user: game.user, kind: "choice", form: FIELDS_FORM,
    title: i18n("midi-qol.REGION_BEHAVIOR.attachToken.pickerTitle"), content,
    buttons: [{ action: "ok", label: game.i18n?.localize("Confirm") ?? "OK", default: true }],
    timeoutMs: 0, fallback: () => ({ attachTargetId: targets[0]?.document.id ?? undefined }) });
  return picked?.attachTargetId || undefined;
}

/** Whether the activity's own setting places its template on the caster or the target (not an emanation, placed so by its shape) */
export const placesItself = (activity: Activity | undefined | null): boolean => ["caster", "target"].includes(activity?.midiProperties?.templatePlacement ?? "default");

/**
 * The use's template placed without asking, centred: at the point the use was given (a trap's, a rule's "at the
 * area"), else by the activity's setting on the caster (an emanation's default) or on its first target. The regions
 * made, for the workflow's processPlacedTemplates; none: nowhere to place it (the player is asked).
 */
export async function placeTemplateUnasked(activity: MidiActivity, workflow: Workflow | undefined) {
  const given = (workflow as { templateLocation?: { x?: number, y?: number, direction?: number, centred?: boolean } } | undefined)?.templateLocation;
  const where = activity.midiProperties?.templatePlacement ?? "default";
  const onCaster = !given && (where === "caster" || (where === "default" && activityHasAutoPlaceTemplate(activity)));
  const token = given ? undefined : onCaster ? (workflow?.token ?? tokenOf(tokenFor(activity.item.parent)))?.document
    : where === "target" ? workflow?.targets.documents[0] ?? game.user?.targets.first()?.document : undefined;
  if (!given && !token) return undefined;
  const placement = given ? { x: given.x || 0, y: given.y || 0, direction: given.direction || 0, centred: !!given.centred }
    : { ...tokenSourceCenter(token!), direction: 0, centred: true, ...(onCaster ? { token } : {}) };
  // An emanation is made around its caster's token
  const templateDocuments = await createActivityTemplateRegions(activity, [placement],
    onCaster ? { actorUuid: activity.item.parent?.uuid, tokenId: token!.id, itemUuid: activity.item?.uuid } : {});
  if (!templateDocuments?.length) return undefined;
  // Sent with the behaviours in one socket call by attachRegionActivityBehavior (later in the same use, same activity clone)
  const rbConfig = activity.regionBehavior;
  if (rbConfig?.enabled && rbConfig.regionVisibility !== undefined) activity._pendingRegionUpdate = { visibility: rbConfig.regionVisibility };
  // No use to record it: its creatures are the user's targets
  if (!workflow) selectTargetsFromTemplates([templateDocuments[0].uuid]);
  return templateDocuments;
}

/**
 * The damage type a region's uses roll a part with several types as (dnd5e's Spirit Guardians: necrotic or radiant):
 * the cast's own choice of one, else the caster's answer, asked once as the region is made. None: the uses ask.
 */
async function regionDamageType(activity: MidiActivity, used: readonly object[], workflow: Workflow | undefined): Promise<string | undefined> {
  const types = new Set<string>();
  for (const usedActivity of used as { damage?: { parts?: { types?: Set<string> }[] } }[]) {
    for (const part of usedActivity.damage?.parts ?? []) if ((part.types?.size ?? 0) > 1) for (const type of part.types!) types.add(type);
  }
  if (!types.size) return undefined;
  const given = workflow?.workflowOptions?.damageTypeChoice ?? Object.values(workflow?.choices ?? {}).find(v => typeof v === "string" && types.has(v));
  if (typeof given === "string" && types.has(given)) return given;
  const first = [...types][0];
  const options = [...types].map(damageTypeOption);
  const chosen = await askOwner<{ damageType?: string }>(workflow?.actor ?? activity.actor, { form: FIELDS_FORM, kind: "choice",
    title: game.i18n?.format("midi-qol.REGION_BEHAVIOR.damageType.title", { name: activity.item?.name ?? "" }) ?? "",
    content: `<div class="form-group stacked"><label>${foundry.utils.escapeHTML(i18n("midi-qol.REGION_BEHAVIOR.damageType.content"))}</label>${iconSelect("damageType", options, first)}</div>`,
    buttons: [{ action: "ok", label: i18n("Confirm"), default: true }],
    timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000, fallback: () => null });
  const type = chosen?.damageType && types.has(chosen.damageType) ? chosen.damageType : first;
  // The cast's from now on: a use it makes (a second area's) is handed it and does not ask again
  if (workflow?.workflowOptions) workflow.workflowOptions.damageTypeChoice = type;
  return type;
}

const SIDE_COLORS: Record<string, number> = { left: 0x3b82f6, right: 0xf97316, inside: 0x3b82f6, outside: 0xf97316 };

/**
 * Which side of a barrier affects those near it (Wall of Fire's hot side): the cast's own choice (`choices.barrierSide`),
 * else the caster's answer, with both sides drawn in the buttons' colours while they are asked. A line has a left and a
 * right (as seen along it), a round area an inside and an outside.
 */
async function chooseBarrierSide(activity: MidiActivity, regionDoc: RegionDocument.Implementation, depth: number, workflow: Workflow | undefined): Promise<BarrierSide> {
  const shapes = regionDoc.shapes as unknown as (ShapeFacts & { width?: number })[];
  const sides: BarrierSide[] = shapes.some(shape => shape.type === "line") ? ["left", "right"] : ["inside", "outside"];
  const given = workflow?.workflowOptions?.choices?.barrierSide ?? workflow?.choices?.barrierSide;
  if (typeof given === "string" && (sides as string[]).includes(given)) return given as BarrierSide;

  // Both sides' shading, drawn on the asked client while its dialog is open
  const px = depth * (canvas!.dimensions?.distancePixels ?? 1);
  const shading = sides.flatMap(side => shapes.map(shape => ({ color: SIDE_COLORS[side],
    ...(shape.type === "line" && (side === "left" || side === "right") ? { polygon: sideBand(shape, px, side) }
      : { x: shape.x ?? 0, y: shape.y ?? 0, radius: shape.radius ?? 0, ...(side === "outside" ? { outer: (shape.radius ?? 0) + px } : {}) }) })));
  const chosen = await askOwner<string>(workflow?.actor ?? activity.actor, { form: BARRIER_SIDE_FORM, kind: "choice", classes: ["midi-qol-barrier-side"], position: { top: 80 },
    title: game.i18n?.format("midi-qol.REGION_BEHAVIOR.barrier.side.title", { name: activity.item?.name ?? "" }) ?? "",
    content: `<p>${foundry.utils.escapeHTML(i18n("midi-qol.REGION_BEHAVIOR.barrier.side.content"))}</p><div class="midi-qol-barrier-shading" hidden data-shading="${foundry.utils.escapeHTML(JSON.stringify(shading))}"></div>`,
    buttons: sides.map((side, i) => ({ action: side, default: i === 0, label: i18n(`midi-qol.REGION_BEHAVIOR.barrier.side.${side}`) })),
    timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000, fallback: () => sides[0] });
  return typeof chosen === "string" && (sides as string[]).includes(chosen) ? chosen as BarrierSide : sides[0];
}

const BARRIER_SIDE_FORM = "midi-qol.barrierSide";
type Shading = { color: number, polygon?: number[], x?: number, y?: number, radius?: number, outer?: number };
/** The asked client: the sides shaded on its canvas until the dialog closes */
export const registerRegionForms = () => registerOwnerForm(BARRIER_SIDE_FORM, {
  read: (_form, action) => action,
  render: element => {
    const data = element.querySelector<HTMLElement>(".midi-qol-barrier-shading")?.dataset.shading;
    if (!data || !canvas?.interface) return;
    const drawing = new PIXI.Graphics();
    for (const s of JSON.parse(data) as Shading[]) {
      drawing.beginFill(s.color, 0.35).lineStyle(2, s.color, 0.9);
      if (s.polygon) drawing.drawPolygon(s.polygon);
      else if (s.outer) drawing.drawCircle(s.x!, s.y!, s.outer).beginHole().drawCircle(s.x!, s.y!, s.radius!).endHole();
      else drawing.drawCircle(s.x!, s.y!, s.radius!);
      drawing.endFill();
    }
    canvas.interface.addChild(drawing);
    const gone = setInterval(() => { if (!element.isConnected) { clearInterval(gone); drawing.destroy(); } }, 250);
  }
});

/**
 * Gives a region midi's behaviours: from the activity's `regionBehavior` when enabled, else derived from the overtime
 * activity.
 * @param activity The activity used, whose `regionBehavior` is read
 * @param regionDoc The region given the behaviours
 * @param workflow The use's workflow (its targets and the caster's token)
 * @param overTimeActivity The activity with isOverTimeFlag (not `activity` when that is the Cast activity)
 * @param castLevel The spell level from the usage message (set by dnd5e's _prepareUsageScaling)
 */
export async function attachRegionActivityBehavior(activity: MidiActivity, regionDoc: RegionDocument.Implementation, workflow: Workflow, overTimeActivity: any, castLevel?: number) {
  const rbConfig = activity.regionBehavior;
  // writeRegion() sends the behaviours and region update in one GM round-trip
  const behaviors: any[] = [];
  let regionUpdate: any | undefined;
  // A cast that rolls against the creatures in the area has dealt with those already inside.
  const castAffectsTargets = ["attack", "damage", "save"].some(type => isActivityType(activity, type)) && !!workflow?.targets?.count;
  // Effects applied while a token is inside are dnd5e's apply-effect behaviour; midi's own behaviour runs activities.
  const effectBehavior = (effectUuids: string[], dispositionFilter: number, excludeSource: boolean) => {
    if (!effectUuids.length) return;
    const { FRIENDLY, NEUTRAL, HOSTILE } = CONST.TOKEN_DISPOSITIONS;
    const casterDisposition = workflow?.token?.document?.disposition ?? activity.actor?.prototypeToken?.disposition ?? FRIENDLY;
    // midi's enemies are every disposition other than the caster's; allies are the caster's own.
    const dispositions = dispositionFilter === -1 ? [FRIENDLY, NEUTRAL, HOSTILE].filter(d => d !== casterDisposition)
      : dispositionFilter === 1 ? [casterDisposition] : [];
    behaviors.push({
      type: "dnd5e.applyActiveEffect",
      name: `${activity.item?.name ?? "Activity"} Region Effects`,
      system: { effects: [...new Set(effectUuids)], dispositions },
      flags: { [MODULE_ID]: { excludeSource } }
    });
  };

  // The stored config's ids/identifiers become UUIDs for the behaviour type.
  // The cast's target condition holds for the creatures its rules affect later; target.chosen: those it was given
  const targetCondition = activityTargetCondition(activity);
  const chosenUuids = targetCondition ? (workflow?.preSelectedTargets?.documents ?? []).map(document => document.uuid).filter((uuid): uuid is string => !!uuid) : [];
  const conditionSystem = targetCondition ? { targetCondition, chosenUuids } : {};
  if (rbConfig?.enabled) {
    // What the area does is the activity's rules at the area's events (lib/entries/areaEvents.ts)
    const settings = rbConfig;
    const dispositionFilter = settings?.dispositionFilter ?? -1;
    const excludeSource = settings?.excludeSource ?? true;
    // An effect given on entry under no condition is dnd5e's behaviour's (applied on entry, removed on exit), unless a
    // target condition limits whom or this use destroyed the item (dnd5e finds no effect then): then it is midi's, as the
    // rules for any other event are
    const ownEffects = !!targetCondition || (!!activity.item?.uuid && !fromUuidSync(activity.item.uuid, { strict: false }));
    if (!ownEffects) effectBehavior(enteredEffects(activity).map(effect => effect.uuid).filter((uuid): uuid is string => !!uuid), dispositionFilter, excludeSource);

    if (areaNeedsRules(activity, ownEffects)) {
      // A used activity's damage part with several types: the caster chooses once, now, for every use the region runs
      const used = areaUsedActivities(activity);
      const damageType = used.length ? await regionDamageType(activity, used, workflow) : undefined;
      behaviors.push({
        type: `${MODULE_ID}.regionActivity` as const,
        name: `${activity.item?.name ?? "Activity"} Region Activity`,
        system: {
          sourceItemUuid: activity.item?.uuid ?? "",
          sourceActorUuid: activity.actor?.uuid ?? "",
          rules: [],
          engine: true,
          activityUuid: activity.uuid ?? "",
          dispositionFilter,
          castLevel: castLevel ?? workflow?.spellLevel ?? 0,
          ...(damageType ? { damageType } : {}),
          excludeSource,
          oncePerTurn: settings?.oncePerTurn ?? true,
          activationEntry: !castAffectsTargets,
          ownEffects,
          wallRestriction: settings?.wallRestriction ?? "none",
          moveDistance: settings?.moveDistance ?? 0,
          moveDirection: settings?.moveDirection ?? "away",
          moveTiming: settings?.moveTiming ?? "start",
          ...conditionSystem,
        },
      });
    }

    if (settings?.wallRestriction && settings.wallRestriction !== "none") {
      regionUpdate = { restriction: { enabled: true, type: settings.wallRestriction, priority: 0 } };
    }
    // A hidden area (Glyph of Warding) is hidden however it was placed; other visibilities are the placement's (CAT's
    // Placed Area Visibility), as the default is shown to everyone
    if (settings?.regionVisibility === CONST.REGION_VISIBILITY.GAMEMASTER) regionUpdate = { ...(regionUpdate ?? {}), visibility: CONST.REGION_VISIBILITY.GAMEMASTER };
  } else if (overTimeActivity) {
    // Derived from the overtime activity
    const overTimeProps = overTimeActivity.overTimeProperties;
    const triggerTurnStart = overTimeProps?.turnChoice === "start";
    const triggerTurnEnd = overTimeProps?.turnChoice === "end";

    // The item's dontApply effects are the entry/exit effects
    const effectUuids: string[] = [];
    for (const effect of activity.item?.effects ?? []) {
      if (!effect?.id) continue;
      if (effect.transfer) continue;
      if (!effect.flags?.dae?.dontApply) continue;
      effectUuids.push(effect.uuid);
    }

    const activityUuid = overTimeActivity.uuid ?? "";
    const rules: Array<{trigger: string, action: string, targetUuid: string}> = [];
    if (activityUuid) rules.push({ trigger: "entry", action: "useActivity", targetUuid: activityUuid });
    if (triggerTurnStart && activityUuid) rules.push({ trigger: "turnStart", action: "useActivity", targetUuid: activityUuid });
    if (triggerTurnEnd && activityUuid) rules.push({ trigger: "turnEnd", action: "useActivity", targetUuid: activityUuid });
    effectBehavior(effectUuids, -1, true);

    if (rules.length) behaviors.push({
      type: `${MODULE_ID}.regionActivity` as const,
      name: `${activity.item?.name ?? "Activity"} Region Activity`,
      system: {
        sourceItemUuid: activity.item?.uuid ?? "",
        sourceActorUuid: activity.actor?.uuid ?? "",
        rules,
        dispositionFilter: -1,
        castLevel: castLevel ?? workflow?.spellLevel ?? 0,
        excludeSource: true,
        oncePerTurn: true,
        activationEntry: !castAffectsTargets,
        ...conditionSystem,
      },
    });
  }

  const lightConfig = activity.regionLight;
  if (lightConfig?.enabled && (lightConfig.dim > 0 || lightConfig.bright > 0)) {
    behaviors.push({
      type: `${MODULE_ID}.regionLight` as const,
      name: `${activity.item?.name ?? "Activity"} Region Light`,
      system: {
        dim: lightConfig.dim ?? 0,
        bright: lightConfig.bright ?? 0,
        color: lightConfig.color || null,
        alpha: lightConfig.alpha ?? 0.5,
        luminosity: lightConfig.luminosity ?? 0.5,
        animationType: lightConfig.animationType || null,
        animationSpeed: lightConfig.animationSpeed ?? 5,
        animationIntensity: lightConfig.animationIntensity ?? 5,
        negative: !!lightConfig.negative,
      },
    });
  }

  // The area heavily obscures: marked on the region, read by the detection modes' line-of-sight test (lib/obscuringAreas.ts)
  const obscures = activity.regionObscures;
  if (obscures?.enabled) regionUpdate = { ...(regionUpdate ?? {}), [`flags.${MODULE_ID}.${OBSCURES_FLAG}`]: { seeThrough: [...(obscures.seeThrough ?? [])] } };

  // The area as a barrier: its walls are the behaviour's (made by the active GM as it becomes active)
  const barrier = activity.regionBarrier;
  if (barrier?.enabled && (barrier.move || barrier.sight !== "none" || barrier.sound !== "none" || (barrier.uses ?? "none") !== "none")) {
    // One side affects those near it: the caster says which, and the behaviour keeps an area beside the wall for it
    // @ts-expect-error no dnd5e types for activities
    const sideActivity = barrier.sideActivity ? activity.item?.system.activities?.get(barrier.sideActivity) : undefined;
    const sided = (barrier.sideDepth ?? 0) > 0 && !!sideActivity;
    const side = sided ? await chooseBarrierSide(activity, regionDoc, barrier.sideDepth!, workflow) : "none";
    const sideSystem = sided ? { side, sideDepth: barrier.sideDepth, sideActivityUuid: sideActivity.uuid, sourceItemUuid: activity.item?.uuid ?? "",
      sourceActorUuid: activity.actor?.uuid ?? "", castLevel: castLevel ?? workflow?.spellLevel ?? 0 } : {};
    behaviors.push({
      type: `${MODULE_ID}.regionBarrier` as const,
      name: `${activity.item?.name ?? "Activity"} Barrier`,
      system: { move: barrier.move, sight: barrier.sight ?? "none", sound: barrier.sound ?? "none", direction: barrier.direction ?? "both", trace: barrier.trace ?? "auto",
        uses: barrier.uses ?? "none", usesDirection: barrier.usesDirection ?? "both", ...sideSystem,
        objectAC: Number(settingRef(activity.item, barrier.objectAC)) || 0, objectHP: Number(settingRef(activity.item, barrier.objectHP)) || 0 },
    });
    // Entering the wall itself (a round area: crossing its edge either way), the first time on a turn
    if (sided) {
      const crossings = (regionDoc.shapes as unknown as ShapeFacts[]).some(shape => shape.type === "line") ? ["entry"] : ["entry", "exit"];
      behaviors.push({
        type: `${MODULE_ID}.regionActivity` as const,
        name: `${activity.item?.name ?? "Activity"} Barrier Activity`,
        system: { sourceItemUuid: activity.item?.uuid ?? "", sourceActorUuid: activity.actor?.uuid ?? "",
          rules: crossings.map(trigger => ({ trigger, action: "useActivity", targetUuid: sideActivity.uuid })),
          dispositionFilter: 0, castLevel: castLevel ?? workflow?.spellLevel ?? 0, excludeSource: false, oncePerTurn: true, activationEntry: false },
      });
    }
    // Players are not shown walls: the area is how they see the barrier, whatever hides placed areas (CAT's Placed Area
    // Visibility). The activity's own region visibility, if it sets one, stands.
    const visibility = rbConfig?.enabled && rbConfig.regionVisibility !== undefined ? rbConfig.regionVisibility : CONST.REGION_VISIBILITY.ALWAYS;
    regionUpdate = { ...(regionUpdate ?? {}), visibility };
  }

  // The update deferred by placeTemplateUnasked
  const pendingUpdate = activity._pendingRegionUpdate;
  if (pendingUpdate) {
    regionUpdate = { ...pendingUpdate, ...(regionUpdate ?? {}) };
    delete activity._pendingRegionUpdate;
  }

  // "default": auto-placed emanations follow the caster, other templates are stationary. Attachment is the region's
  // own, so regionBehavior.enabled (which gates only the rules) doesn't apply
  const attachMode = activity.regionBehavior?.attachToken ?? "default";
  const effectiveAttachMode = attachMode === "default"
    ? (activityHasAutoPlaceTemplate(activity) ? "caster" : undefined)
    : attachMode;
  if ((effectiveAttachMode === "caster" || effectiveAttachMode === "target")
      && !activity.target?.template?.stationary
      && !(regionUpdate?.attachment)) {
    const attachId = await resolveAttachTokenId(activity, workflow, effectiveAttachMode);
    if (attachId) {
      regionUpdate = { ...(regionUpdate ?? {}), attachment: { token: attachId } };
      // An emanation is measured from its base, so seat it on the token it now follows, as core's attach does.
      const token = regionDoc.parent?.tokens.get(attachId)?._source;
      const shapes = regionDoc._source.shapes as (typeof regionDoc._source.shapes[number] | EmanationShapeData)[];
      if (token && shapes.some(s => s.type === "emanation")) {
        regionUpdate.shapes = shapes.map(s => (s.type === "emanation" && s.base?.type === "token")
          ? { ...s, base: { ...s.base, x: token.x, y: token.y, width: token.width, height: token.height, shape: token.shape } }
          : s);
      }
    }
  }

  // The use's card: where the area finds an item this use destroyed (a consumable's last use)
  if (workflow?.itemCardUuid && behaviors.length) regionUpdate = { ...(regionUpdate ?? {}), [`flags.${MODULE_ID}.card`]: workflow.itemCardUuid };
  await writeRegion(regionDoc, { update: regionUpdate, behaviors });
}
