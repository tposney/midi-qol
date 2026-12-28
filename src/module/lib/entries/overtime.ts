import { tokenFor, tokenOf } from "../tokenResolver.js";
import { areaUseAction, isAreaEvent } from "./areaEvents.js";
import { GameSystemConfig, MODULE_ID, i18n } from "../../../midi-qol.js";
import { applyReplacementEffect } from "../../Hooks.js";
import { TroubleShooter } from "../../apps/TroubleShooter.js";
import { buildOvertimeItemData, completeItemUse, createConditionData, doActivityOverTimeEffect, evalCondition, expireEffects, getEffectStackCount, handleActionSaveDialog, handleActionSaveRollRequest, handleActionSaveRollResponse, overTimeRemoveConditionMet, parseOvertimeDetails, replaceAtFields, parseCountAction, splitOvertimeSpec, type ActionSaveContext, type CountAction, type OvertimeDetails, answererFor } from "../../utils.js";
import { overtimeAsEntries, type ConvertedEntry } from "./overtimeConvert.js";
import type { Workflow } from "../../Workflow.js";
import { dealNow, isUseEvent, useDamageAction } from "./useEvents.js";
import { useActivityAction } from "./triggerEntries.js";
import { actionRollAction, activityRollAction, byRollAction, isActivityRef, toRollAction } from "./activityActions.js";
import { addOriginFacts } from "./conditionData.js";
import { entryItem } from "./config.js";
import { holderOf, registerAction, registerEffectEntryReader, registerEvent, ruleFormula, type ActionRun } from "./engine.js";
import type { Entry, EntryAction } from "./types.js";
import { onceAtUsePass } from "../../steps/usePoints.js";
import { applyingActivity, effectSourceActor } from "../effectSource.js";

/*
 * `flags.midi-qol.OverTime` read as entries (the OverTime editor still writes the key). Each change becomes an entry
 * on its turn event whose `save` action is the tick (conditions applied and removed, a permanent effect, stacks, the
 * tick's item built from the spec, its card), and whose `then`/`else` are the save and fail counts, kept in
 * `flags.midi-qol.overtime` so an effect part-way through its count keeps counting. An action save (`actionSave=`) is
 * also a feature on the bearer (actionFeatures.ts), beside its card or dialog at the turn's start.
 */

/** A converted change's tick: the parsed spec, less what the entry carries (the turn, the counts) */
type Tick = Omit<OvertimeDetails, "turn" | "saveCount" | "failCount" | "actionSave"> & { multiplyByStacks: boolean };

/** A converted OverTime spec's data, as the flag always had it: the bearer's roll data at the top level, the bearer its target */
function rollDataFor(actor: Actor.Implementation, effect: ActiveEffect.Implementation): Record<string, any> {
  const rollData: Record<string, any> = createConditionData({ actor, workflow: undefined, target: actor, effect });
  if (!rollData.flags) rollData.flags = actor.flags;
  rollData.flags.midiqol = rollData.flags[MODULE_ID];
  addOriginFacts(rollData, effect, applyingActivity(effect), effectSourceActor(effect));
  return rollData;
}

/** A count reached: the effect spec applied, then the effect ended or made permanent (the spec's `-`, `+`, `c`) */
function countActions(kind: "saves" | "fails", count: CountAction | undefined, other: CountAction | undefined): EntryAction[] {
  if (!count) return kind === "saves" ? [{ type: "count", counts: "saves" }] : [];
  return [{ type: "count", counts: kind, max: count.count, mode: count.mode, replacement: count.effectSpec,
    ...(other?.consecutive ? { reset: other.count } : {}) }];
}

/** An effect's OverTime changes as entries */
export function overtimeEntries(effect: ActiveEffect.Implementation, actor: Actor.Implementation): Entry[] {
  const auraFlags = (effect.flags as { ActiveAuras?: { isAura?: boolean, ignoreSelf?: boolean } }).ActiveAuras ?? {};
  if (auraFlags.isAura && auraFlags.ignoreSelf) return [];
  // @ts-expect-error fvtt-types v14 ActiveEffect
  const changes = (effect.system.changes as { key: string, value: unknown }[]).filter(change => change.key.startsWith(`flags.${MODULE_ID}.OverTime`));
  if (!changes.length) return [];
  const rollData = rollDataFor(actor, effect);
  const entries: Entry[] = [];
  changes.forEach((change, index) => {
    const value = typeof change.value === "string" ? change.value : String(change.value ?? "");
    const details = parseOvertimeDetails(value, rollData, effect.name);
    if (!details) return;
    const multiplyByStacks = !(splitOvertimeSpec(value).damageRoll ?? "").includes("@stackCount");
    if (details.actionSave) {
      // Asked at the bearer's turn start, its cards cleared at turn end, a roll from its card answered (actionRoll)
      entries.push({ id: `overtime-${index}`, on: ["turnStart", "turnEnd", ACTION_ROLL], do: [{ type: "actionSave", details: { ...details, multiplyByStacks } }] });
      return;
    }
    const { turn, saveCount, failCount, actionSave: _actionSave, ...rest } = details;
    const tick: Tick = { ...rest, multiplyByStacks };
    const counted = (saveCount || failCount) && details.saveDC > -1;
    entries.push({
      id: `overtime-${index}`,
      on: turn === "end" ? "turnEnd" : "turnStart",
      do: [{ type: "save", tick, ...(counted ? {
        ifSaved: countActions("saves", saveCount, failCount),
        ifFailed: failCount ? countActions("fails", failCount, saveCount) : saveCount?.consecutive ? [{ type: "count", counts: "saves", reset: saveCount.count, only: "reset" }] : []
      } : {}) }]
    });
  });
  return entries;
}

type Change = { key: string, value: unknown };
const isOvertime = (change: Change) => change.key === `flags.${MODULE_ID}.OverTime` || change.key.startsWith(`flags.${MODULE_ID}.OverTime.`);
// @ts-expect-error fvtt-types v14 ActiveEffect
const changesOf = (effect: ActiveEffect.Implementation): Change[] => (effect._source.system?.changes ?? effect.system.changes ?? []) as Change[];

/** How many OverTime changes an effect has (each may be converted to rules) */
export const overtimeChangeCount = (effect: ActiveEffect.Implementation) => changesOf(effect).filter(isOvertime).length;

/** An effect's OverTime changes as the rules that say the same, and what they can't say (overtimeConvert.ts) */
export function overtimeConversion(effect: ActiveEffect.Implementation): { entries: ConvertedEntry[], problems: string[] } {
  const stored: unknown = effect.flags?.[MODULE_ID]?.entries;
  const taken = new Set((Array.isArray(stored) ? stored : []).map((entry: { id?: unknown }) => String(entry?.id ?? "")));
  const entries: ConvertedEntry[] = [];
  const problems: string[] = [];
  changesOf(effect).filter(isOvertime).forEach(change => {
    const spec = typeof change.value === "string" ? change.value : String(change.value ?? "");
    if (/^\s*@[\w.-]+\s*$/.test(spec)) { problems.push(`${spec}: a spec read from data when it runs can't be converted`); return; }
    const fields = splitOvertimeSpec(spec);
    let id = "overtime";
    for (let n = 2; taken.has(id) || taken.has(`${id}-action`); n++) id = `overtime-${n}`;
    // An item's effect a use applies: DAE fills its `@name` from the caster as it is applied. Any other (a transfer
    // effect, one already on a creature) reads what is left at each tick, from its bearer
    const result = overtimeAsEntries(fields, {
      save: fields.saveCount !== undefined ? parseCountAction(fields.saveCount, "remove") : undefined,
      fail: fields.failCount !== undefined ? parseCountAction(fields.failCount, "permanent") : undefined
    }, id, { caster: effect.parent instanceof Item && !effect.transfer ? "origin" : "self" });
    for (const entry of result.entries) { taken.add(entry.id); entries.push(entry); }
    problems.push(...result.problems);
  });
  return { entries, problems };
}

/**
 * An effect's OverTime changes replaced by rules: the rules added to its own, the changes removed. Its counts under way
 * (`flags.midi-qol.overtime`) are the rules' counts too. Returns what the rules couldn't say; nothing is changed when
 * no change converts.
 */
export async function convertOvertime(effect: ActiveEffect.Implementation): Promise<{ converted: number, problems: string[] }> {
  const { entries, problems } = overtimeConversion(effect);
  if (!entries.length) return { converted: 0, problems };
  const stored: unknown = effect.flags?.[MODULE_ID]?.entries;
  const update: Record<string, unknown> = {
    [`flags.${MODULE_ID}.entries`]: [...(Array.isArray(stored) ? stored : []), ...entries],
    "system.changes": changesOf(effect).filter(change => !isOvertime(change) || /^\s*@[\w.-]+\s*$/.test(String(change.value ?? "")))
  };
  await effect.update(update);
  return { converted: entries.length, problems };
}

/** An effect's counts under way: saves and fails still to go, made permanent */
export function overtimeProgress(effect: ActiveEffect.Implementation): { savesRemaining?: number, failsRemaining?: number, permanent?: boolean } | undefined {
  const progress = effect.flags?.[MODULE_ID]?.overtime as { savesRemaining?: number, failsRemaining?: number, permanent?: boolean } | undefined;
  return progress && (progress.savesRemaining !== undefined || progress.failsRemaining !== undefined || progress.permanent) ? progress : undefined;
}

/** An effect's ActivityOverTime changes as entries: each a use of the named activity at the turn it chooses */
export function activityOvertimeEntries(effect: ActiveEffect.Implementation): Entry[] {
  // @ts-expect-error fvtt-types v14 ActiveEffect
  const changes = (effect.system.changes as { key: string, value: unknown, priority?: number }[])
    .filter(change => change.key.startsWith(`flags.${MODULE_ID}.ActivityOverTime`))
    .sort((a, b) => (a.priority ?? 10) - (b.priority ?? 10));
  return changes.map((change, index) => ({ id: `activity-overtime-${index}`, on: ["turnStart", "turnEnd"], do: [{ type: "use", overtime: String(change.value ?? "") }] }));
}

/** A player's roll from an action save's card (chatMessageHandling), answered by the effect's actionSave entry */
export const ACTION_ROLL = "overtime.actionRoll";

type TickKind = "save" | "check" | "damage";

/** A value or formula (`@origin.dc`, `8 + @origin.prof`) against the rule's data */
function numberFrom(value: unknown, rollData: Record<string, any>): number | undefined {
  if (typeof value === "number") return value;
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    const result = Roll.safeEval(replaceAtFields(value, rollData, { blankValue: 0, maxIterations: 3 }));
    return typeof result === "number" && Number.isFinite(result) ? result : undefined;
  } catch {
    return undefined;
  }
}

/**
 * Where a tick comes from, as the data it needs: who rolls, whose use it is, the item its card is named for, and the
 * effect when it is one's (its recorded DC, stacks, ending)
 */
interface TickFrom { roller: Actor.Implementation, owner: Actor.Implementation, item?: Item.Implementation, name: string, img?: string | null, description?: string, effect?: ActiveEffect.Implementation }

/** An effect's tick: its bearer rolls, on the applying item's card, as a use of the effect's source */
function tickFromEffect(effect: ActiveEffect.Implementation, bearer: Actor.Implementation): TickFrom {
  return { roller: bearer, owner: effectSourceActor(effect) ?? bearer, item: (applyingActivity(effect) as { item?: Item.Implementation } | undefined)?.item,
    name: effect.name, img: effect.img, description: effect.description, effect };
}

/** A rule's tick at an event about a creature (an area's): that creature rolls, on the rule's item's card, as a use of the rule's holder */
function tickFromEvent(run: Pick<ActionRun, "found" | "context">): TickFrom | undefined {
  const roller = run.context.target?.actor, item = entryItem(run.found), owner = holderOf(run);
  return roller && item && owner ? { roller, owner, item, name: item.name, img: item.img } : undefined;
}

/**
 * The tick an action asks for. Converted OverTime carries its parsed spec (`tick`). A native action, its `dc` and its
 * damage formula read from the rule's data (`rollData`):
 * - `{ type: "save", applying: true }`: the applying activity's save, with the DC recorded when the effect was applied
 *   (castData.saveDC; the activity's current DC only when none was recorded);
 * - `{ type: "save", ability, dc }`; `{ type: "check", ability, skill?: [...], dc }`;
 * - a save's `damage` (a formula), `damageType`, `onSave` ("half" | "none" | "full"); a damage action's `formula`;
 * - `label`, `flavor`, `rollMode`, `killAnim`, `macro` for its card;
 * - `magic` (a magical effect's save; not given: the applying item is a spell), `damageFirst` (damage before the save),
 *   `incapacitated` (rolled though the bearer is incapacitated), `perStack` (the damage once per stack of the effect).
 */
function tickFor(kind: TickKind, action: Record<string, unknown>, from: TickFrom, rollData: Record<string, any>): Tick | undefined {
  if (kind === "save" && action.tick && typeof action.tick === "object") return action.tick as Tick;
  const { effect } = from;
  const applying = effect ? applyingActivity(effect) as { save?: { ability?: Set<string>, dc?: { value?: number } } } | undefined : undefined;
  let rollType: Tick["rollType"] = "damage";
  let abilities: string[] = [];
  let dc = -1;
  if (kind === "save" && action.applying) {
    rollType = "save";
    abilities = [...(applying?.save?.ability ?? [])];
    dc = effect?.flags?.[MODULE_ID]?.castData?.saveDC ?? applying?.save?.dc?.value ?? -1;
  } else if (kind === "save" || kind === "check") {
    const given = action as { ability?: string | string[], skill?: string | string[], dc?: unknown };
    const skills = [given.skill ?? []].flat();
    rollType = kind === "check" && skills.length ? "skill" : kind;
    abilities = skills.length && kind === "check" ? skills : [given.ability ?? []].flat();
    dc = numberFrom(given.dc, rollData) ?? -1;
  }
  if (kind !== "damage" && (!abilities.length || dc < 0)) {
    console.warn(`midi-qol | entry on ${from.name}: its ${kind} has no ability or DC`, action);
    return undefined;
  }
  const spell = (from.item?.type as string | undefined) === "spell";
  const onSave = action.onSave === "half" ? "halfdamage" : action.onSave === "full" ? "fulldamage" : "nodamage";
  const text = (key: string) => typeof action[key] === "string" ? action[key] as string : undefined;
  const formula = text(kind === "damage" ? "formula" : "damage");
  return {
    label: text("label") ?? from.name, rollType, rollTypeString: rollType, saveAbility: abilities, saveAbilityString: abilities.join("|"),
    saveDC: dc, saveMagic: typeof action.magic === "boolean" ? action.magic : spell,
    // Its references filled now: the tick's item has none of the rule's data
    damageRoll: formula === undefined ? undefined : ruleFormula(formula, rollData), damageType: text("damageType") ?? "", damageBeforeSave: !!action.damageFirst, saveDamage: onSave,
    allowIncapacitated: !!action.incapacitated, killAnim: !!action.killAnim, macro: text("macro"), chatFlavor: text("flavor") ?? "", rollMode: text("rollMode"),
    fastForwardDamage: true, fastForwardAttack: true, autoRollAttack: true, autoRollDamage: true, multiplyByStacks: !!action.perStack
  };
}

/** The last tick's use, still finishing: the next one starts after it */
let previousTick: Promise<void> = Promise.resolve();

/**
 * A tick's use on the bearer: its item built from the tick (on the applying item's card when that item still exists),
 * run as a use of its origin's (or the bearer's), the outcome taken at RollComplete; null if the use failed.
 */
async function runTickUse(from: TickFrom, tick: Tick, permanent: boolean): Promise<Workflow | undefined | null> {
  const { roller: actor, effect } = from;
  const details = { ...tick, turn: "start", saveCount: undefined, failCount: undefined, actionSave: undefined } as OvertimeDetails;
  const { itemData, activityData } = await buildOvertimeItemData({ actor, img: from.img, description: from.description, details, label: tick.label, isPermanent: permanent });
  const target = tokenOf(tokenFor(actor, { create: true }))!;
  if (tick.damageRoll && activityData.damage?.parts?.[0]) {
    let formula = tick.damageRoll;
    if (tick.multiplyByStacks) for (let i = 1; i < getEffectStackCount(effect, target); i++) formula = `${formula} + ${tick.damageRoll}`;
    activityData.damage.parts[0].custom.formula = formula;
  }
  foundry.utils.setProperty(itemData.flags ??= {}, "midi-qol.forceCEOff", true);
  if (tick.killAnim) foundry.utils.setProperty(itemData.flags, "autoanimations.killAnim", true);
  if (tick.macro) foundry.utils.setProperty(itemData, `flags.${MODULE_ID}.onUseMacroName`, tick.macro);
  // The applying item's card: its name and image, the entry's label on the activity
  const applyingItem = from.item;
  if (applyingItem) {
    itemData.name = applyingItem.name;
    itemData.img = applyingItem.img;
    activityData.name = tick.label;
  }
  itemData.system.activities = { overtime: activityData };
  foundry.utils.setProperty(itemData, `flags.${MODULE_ID}.syntheticItem`, true);
  const item = new CONFIG.Item.documentClass(itemData, { parent: from.owner });
  item.prepareData();
  // @ts-expect-error no dnd5e-types
  item.prepareFinalAttributes();
  // The outcome is acted on at the point use.rollComplete, while the use finishes; the next tick waits for this use
  await previousTick;
  let stop: (() => void) | undefined;
  const rollComplete = new Promise<Workflow | undefined>(resolve => {
    // Once, narrowed to this tick's item: the use clones it (activity.use), with the same uuid, a random one per tick
    stop = onceAtUsePass("rollComplete", { item: item.uuid ?? "" }, done => resolve(done));
  });
  let workflow: Workflow | undefined;
  try {
    // Includes midi options MidiOptions doesn't declare
    const midiOptions = {
      createWorkflow: true, configureDialog: false, saveDC: tick.saveDC,
      fastForwardAttack: tick.fastForwardAttack, fastForwardDamage: tick.fastForwardDamage,
      autoRollAttack: tick.autoRollAttack, autoRollDamage: tick.autoRollDamage ? "onHit" : "none",
      checkGMStatus: true, targetsToUse: new Set([target]), ignoreUserTargets: true,
      workflowOptions: { targetConfirmation: "none", isOverTime: true, allowIncapacitated: tick.allowIncapacitated, overTimeEffectUuid: effect?.uuid ?? undefined }
    };
    const used = completeItemUse(item, { midiOptions }, { configure: false }, { rollMode: tick.rollMode as keyof CONFIG.Dice.RollModes | undefined, systemCard: false }) as Promise<Workflow | undefined>;
    previousTick = used.then(() => undefined, () => undefined);
    workflow = await Promise.race([rollComplete, used]);
  } catch (err) {
    TroubleShooter.recordError(err, "midi-qol | overtime tick | completeItemUse");
    console.warn("midi-qol | overtime tick | completeItemUse error", err);
    return null;
  } finally {
    stop?.();
  }
  return workflow;
}

/**
 * The tick: a use on the bearer, on the applying item's card (its name and image, the entry's label) when that item
 * still exists, else on a card built from the spec; a save or a fail picks then/else.
 */
const tickAction = (kind: TickKind) => async ({ action, found, context, conditionData }: ActionRun): Promise<{ success?: boolean } | void> => {
  const effect = found.document instanceof ActiveEffect ? found.document : undefined;
  const actor = holderOf({ found, context });
  const from = effect ? tickFromEffect(effect, actor) : tickFromEvent({ found, context });
  if (!from) return;
  // A rule's tick reads the rule's data; a converted OverTime spec its own (its apply and remove conditions too)
  const converted = kind === "save" && !!action.tick && typeof action.tick === "object";
  const rollData = converted && effect ? rollDataFor(actor, effect) : conditionData;
  const tick = tickFor(kind, action, from, rollData);
  if (!tick) return;
  if (tick.applyCondition) {
    const value = replaceAtFields(tick.applyCondition, rollData, { blankValue: 0, maxIterations: 3 });
    let applies = true;
    try {
      applies = !!await evalCondition(value, rollData, { async: true });
    } catch (err) {
      const message = `midi-qol | overtime tick | error evaluating the apply condition ${value} - assuming true`;
      TroubleShooter.recordError(err, message);
      console.warn(message, err);
    }
    if (!applies) return;
  }
  const permanent = !!effect?.flags?.[MODULE_ID]?.overtime?.permanent;
  if (effect && permanent && !tick.damageRoll && !tick.macro) {
    if (tick.removeCondition && await overTimeRemoveConditionMet(tick.removeCondition, rollData))
      await expireEffects(actor, [effect], { "expiry-reason": "midi-qol:overTime" });
    return;
  }
  // Evaluated before the tick, applied after it
  const removeAfter = !!tick.removeCondition && await overTimeRemoveConditionMet(tick.removeCondition, rollData);
  const workflow = await runTickUse(from, tick, permanent);
  if (workflow === null) return;
  if (effect && removeAfter) {
    await expireEffects(actor, [effect], { "expiry-reason": "midi-qol:overTime" });
    return;
  }
  if (permanent || tick.saveDC <= -1 || !workflow) return;
  if (workflow.saves.count === 1) return { success: true };
  if (workflow.failedSaves.count === 1) return { success: false };
};

/**
 * A count: `{ type: "count", counts: "saves" | "fails", max, mode, replacement, reset }`. Converted OverTime counts down
 * `flags.midi-qol.overtime.savesRemaining` / `failsRemaining`; reaching it applies `replacement` (a status,
 * effect uuid or macro), then ends the effect (`mode: "remove"`) or makes it permanent. `reset`: a consecutive count of
 * the other kind starts again. `only: "reset"` resets without counting. No `max` on a save: the effect ends unless
 * permanent (a converted spec with only a fail count).
 */
async function count({ action, found, context }: ActionRun): Promise<void> {
  const effect = found.document;
  if (!(effect instanceof ActiveEffect)) return;
  const actor = (effect.parent instanceof Actor ? effect.parent : context.actor) as Actor.Implementation;
  const kind = action.counts === "fails" ? "fails" : "saves";
  const field = `flags.${MODULE_ID}.overtime.${kind === "saves" ? "savesRemaining" : "failsRemaining"}`;
  const otherField = `flags.${MODULE_ID}.overtime.${kind === "saves" ? "failsRemaining" : "savesRemaining"}`;
  if (action.only === "reset") {
    const resetUpdate: Record<string, unknown> = { [field]: action.reset };
    await effect.update(resetUpdate);
    return;
  }
  const max = typeof action.max === "number" ? action.max : undefined;
  if (max === undefined) {
    if (!effect.flags?.[MODULE_ID]?.overtime?.permanent) await expireEffects(actor, [effect], { "expiry-reason": "midi-qol:overTime" });
    return;
  }
  let remaining = foundry.utils.getProperty(effect, field) as number | undefined;
  remaining = (remaining ?? max) - 1;
  if (remaining <= 0) {
    if (typeof action.replacement === "string" && action.replacement) await applyReplacementEffect(actor, action.replacement, effect);
    if (action.mode === "remove") await expireEffects(actor, [effect], { "expiry-reason": `midi-qol:overTime:${kind === "saves" ? "saveCount" : "failCount"}` });
    else {
      const permanentUpdate: Record<string, unknown> = { [`flags.${MODULE_ID}.overtime.permanent`]: true };
      await effect.update(permanentUpdate);
    }
    return;
  }
  const updates: Record<string, unknown> = { [field]: remaining, ...(typeof action.reset === "number" ? { [otherField]: action.reset } : {}) };
  await effect.update(updates);
}

/**
 * An action save (`actionSave=dialog|roll`): the bearer repeats the save by spending its action. Dialog: asked at its
 * turn start; roll: a prompt card at its turn start, the roll from it answered at actionRoll, the cards cleared at its
 * turn end. The effect's tick then runs without a save (the save is the action's), and a success ends the effect.
 */
async function actionSave({ action, found, context, eventId }: ActionRun): Promise<void> {
  const effect = found.document;
  if (!(effect instanceof ActiveEffect)) return;
  const actor = holderOf({ found, context });
  const details = action.details as OvertimeDetails & { multiplyByStacks: boolean };
  const isActionSave = eventId === ACTION_ROLL;
  const startTurn = eventId === "turnStart" || isActionSave;
  const endTurn = eventId === "turnEnd";
  const event = (context.event ?? {}) as { roll?: Roll, rollFlags?: Record<string, unknown> };
  const rollData = rollDataFor(actor, effect);
  if (details.applyCondition) {
    const value = replaceAtFields(details.applyCondition, rollData, { blankValue: 0, maxIterations: 3 });
    let applies = true;
    try {
      applies = !!await evalCondition(value, rollData, { async: true });
    } catch (err) {
      TroubleShooter.recordError(err, `midi-qol | action save | error evaluating the apply condition ${value} - assuming true`);
    }
    if (!applies) return;
  }
  const { turn, label, rollTypeString, saveAbilityString } = details;
  const changeTurnStart = turn === "start";
  const changeTurnEnd = turn === "end";
  const messageFlavor: Record<string, string> = {
    "save": `${GameSystemConfig.abilities[saveAbilityString]?.label ?? saveAbilityString} ${i18n("midi-qol.saving-throw")}`,
    "check": `${GameSystemConfig.abilities[saveAbilityString]?.label ?? saveAbilityString} ${i18n("midi-qol.ability-check")}`,
    "skill": `${GameSystemConfig.skills[saveAbilityString]?.label ?? saveAbilityString} ${i18n("midi-qol.skill-check")}`
  };
  const rollTypeArray = (rollTypeString.includes("|") ? rollTypeString.split("|") : [rollTypeString]).map(s => s.trim().toLowerCase());
  if (endTurn) {
    for (const uuid of effect.getFlag(MODULE_ID, "overtimeChatCardUuids") ?? []) (fromUuidSync(uuid) as ChatMessage.Implementation | undefined)?.delete();
  }
  if (isActionSave && details.actionSave === "dialog") return;
  const owner = answererFor(actor);
  const ctx: ActionSaveContext = { actor, effect, details, owner, messageFlavor };
  if (details.actionSave === "dialog" && startTurn) {
    if (!await handleActionSaveDialog(ctx)) return;
  } else if (details.actionSave === "roll" && isActionSave && event.roll) {
    if (await handleActionSaveRollResponse(ctx, { saveToUse: event.roll, rollFlags: event.rollFlags }, rollTypeArray) !== undefined) return;
  } else if (details.actionSave === "roll" && startTurn) {
    if (await handleActionSaveRollRequest(ctx, changeTurnEnd) !== undefined) return;
  }
  const actionSaveSuccess = effect.flags?.[MODULE_ID]?.actionSaveSuccess;
  if (actionSaveSuccess === true && changeTurnEnd) {
    await expireEffects(actor, [effect], { "expiry-reason": "midi-qol:overTime:actionSave" });
    return;
  }
  if (!((endTurn && changeTurnEnd) || (startTurn && changeTurnStart))) return;
  // The save is the action's: the tick itself has none
  if (!details.damageRoll && !details.macro) {
    if (actionSaveSuccess || (details.removeCondition && await overTimeRemoveConditionMet(details.removeCondition, rollData)))
      await expireEffects(actor, [effect], { "expiry-reason": "midi-qol:overTime" });
    return;
  }
  const { saveCount: _s, failCount: _f, actionSave: _a, turn: _t, ...tick } = details;
  // Evaluated before the tick, applied after it
  const removeAfter = !!details.removeCondition && await overTimeRemoveConditionMet(details.removeCondition, rollData);
  if (await runTickUse(tickFromEffect(effect, actor), tick, true) === null) return;
  if (actionSaveSuccess) await expireEffects(actor, [effect], { "expiry-reason": "midi-qol:overTime:actionSave" });
  else if (removeAfter) await expireEffects(actor, [effect], { "expiry-reason": "midi-qol:overTime" });
}

/** ActivityOverTime: a use of the named activity (the applying item's, or by uuid) */
async function activityUse(run: ActionRun): Promise<{ success?: boolean } | void> {
  const { action, found, context, eventId } = run;
  // At an area's event, the area's use of the activity on the creature in it (lib/entries/areaEvents.ts)
  if (isAreaEvent(eventId) && isActivityRef(action) && await areaUseAction(run)) return;
  // At a use's event, an activity ref is a trigger (Trigger Activity, lib/entries/triggerEntries.ts)
  if (context.workflow && isActivityRef(action) && (isUseEvent(eventId) || eventId === "use.completed")) return useActivityAction(run);
  // Elsewhere an activity ref is that activity used against the subjects (the effect's bearer)
  if (isActivityRef(action) && !isUseEvent(eventId) && eventId !== "use.completed") return activityRollAction(run);
  const effect = found.document;
  if (!(effect instanceof ActiveEffect) || (eventId !== "turnStart" && eventId !== "turnEnd")) return;
  await doActivityOverTimeEffect(holderOf(run), effect, eventId === "turnStart", { onlyChange: String(action.overtime ?? "") });
}

export function registerOvertimeEntries() {
  registerEvent(ACTION_ROLL, { label: "The bearer rolls an action save from its card" });
  registerEffectEntryReader("midi-qol.activityOvertime", activityOvertimeEntries);
  registerAction("actionSave", actionSave);
  registerAction("use", activityUse);
  registerEffectEntryReader("midi-qol.overtime", overtimeEntries);
  // At an action (or on an object: the creature using it) the taker rolls; otherwise an effect's tick
  const rollAction = (kind: "save" | "check") => (run: ActionRun) => run.action.by ? byRollAction(run, kind)
    : isUseEvent(run.eventId) && typeof run.action.to === "string" && !run.action.applying && !run.action.tick ? toRollAction(run, kind)
    : run.eventId === "action" || run.found.home === "object" ? actionRollAction(run, kind) : tickAction(kind)(run);
  /** `{ type: "save", ability?, dc?, applying?, to?, by?, damage?, onSave? }`: a save against `dc` (or the applying use's; an activity's own save is the `use` action): by the bearer on its effect's turn, by `to` at a use's events, by `by` when someone else rolls (Sanctuary's attacker); `then` on a success, `else` on a failure. On an effect's turn `damage` and `onSave` are the tick's */
  registerAction("save", rollAction("save"), { priority: 10 });
  /** `{ type: "check", ability?, skill?, dc?, to?, by? }`: an ability or skill check against `dc`; `ifPassed` on a success, `ifFailed` on a failure */
  registerAction("check", rollAction("check"), { priority: 10 });
  /** `{ type: "damage", formula, damageType?, to?, critical?, as? }`: at a use's events, damage added to the use's for `to` (`formula: "activity"`: the entry's activity's), or dealt at once to `self` or the attacker; on an effect elsewhere (its turn) the tick's damage to its bearer; anywhere else (a feature's turn start, a death, an effect's `to` naming someone else, a hit outside a use) dealt at once to `to`, default the bearer. `as`: the total kept as @rolls.<as> */
  const elsewhere = (to: unknown) => typeof to === "string" && !!to && to !== "self";
  registerAction("damage", run => isUseEvent(run.eventId) && run.context.workflow ? useDamageAction(run, false)
    : run.found.document instanceof ActiveEffect && !isUseEvent(run.eventId) && !elsewhere(run.action.to) ? tickAction("damage")(run) : dealNow(run, false));
  registerAction("count", count);
}
