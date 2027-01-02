import { MODULE_ID } from "../../../midi-qol.js";
import { tokenFor } from "../tokenResolver.js";
import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import { completeActivityUse, evalCondition, playerForActor, type MidiOptions } from "../../utils.js";
import { configSettings } from "../../settings.js";
import { saveSucceeded } from "../../services/outcomeRules/service.js";
import { rollRequest } from "../../services/rollRequests/service.js";
import { askerFor, rollTargetFor } from "../../services/rollRequests/adapters.js";
import type { RollRequest } from "../../services/rollRequests/types.js";
import { getDistance } from "../../services/distance/service.js";
import { meleeReach } from "../../services/economy/reach.js";
import { isTracked, spend } from "../../services/economy/ledger.js";
import { onTurnEvent } from "../turnEvents.js";
import { holderOf, actorEffectEntries, conditionDataFor, entryHolds, limitAllows, targetDataFor, registerAction, registerEvent, takeEntry, type ActionResult, type ActionRun, type EventContext } from "./engine.js";
import { areaSnapshot, type AreaSnapshot } from "./areaEvents.js";
import { deleteDocuments, unTimedExecuteAsGM, updateDocument } from "../../GMAction.js";
import { withRuleValues } from "./namedValues.js";
import type { FoundEntry } from "./types.js";
import { activityOf, entryItem } from "./config.js";
import { actorsFor, withActivityModifiers, tokensFor } from "./useEvents.js";
import { randomFreeSpot } from "../../services/genericActions/carried.js";
import { nearTargets, type NearDisposition, type UseSpec } from "../chain.js";
import type { UseConsume } from "../useConsume.js";
import { finishRollNote, rollNoteMessageData, rollNoteSaveDetails, startRollNote } from "./rollNotes.js";
import { applyingActivity, effectSourceActor } from "../effectSource.js";

/*
 * Actions that run an activity, and the `action` event.
 * - `{ type: "use", activity: "<id>" }` outside a use's and an area's events: the activity (of the entry's item; an effect's: the item that
 *   applied it) used against the subject: the event's target, else the use's hit targets (else its targets), else
 *   the effect's bearer. Nothing is consumed. `ifSaved` if every subject saved, `ifFailed` if any failed (Petrifying Bite's
 *   second save, Menacing Attack's frightened save).
 * - `save` / `check` with `ability`, `skill?`, `dc` at an `action` event: rolled by the creature taking the action
 *   (directRoll), on its owner's client.
 * - `action`: an action a creature can take (Ensnaring Strike's "free", Web's "break"): the effect's `action` entries
 *   are listed on a card at the bearer's turn start; taking one (the card's button, or MidiQOL.entries.takeAction)
 *   spends the taker's action and runs the entry, the taker the source and the bearer the target. `who` says who may take it:
 *   the bearer, or a near spec (`{ within: "reach", of: "self" }`), or a list of both. `within: "reach"` is the taker's
 *   melee reach.
 */

/** An item given by uuid (a cast choice's: "@choices.<id>"), whose activity an action names or uses the first of */
export const itemByUuid = (item: unknown): Item.Implementation | undefined => {
  const found = typeof item === "string" && item.includes(".Item.") ? fromUuidSync(item) : undefined;
  return found instanceof Item ? found as Item.Implementation : undefined;
};

/**
 * A given item's activity (a cast choice's: Glyph of Warding's spell, True Strike's weapon): the one named (id,
 * identifier or name), else the first of the type named ("attack"); none named ("this" or blank): its first
 */
export function itemActivity(item: Item.Implementation, ref: unknown): Activity | undefined {
  const activities = (item.system as { activities?: { contents: Activity[], getByType(type: string): Activity[] } }).activities;
  if (typeof ref !== "string" || !ref || ref === "this") return activities?.contents[0];
  return activityOf(item, ref) ?? activities?.getByType(ref)[0];
}

/** An action naming an activity (`activity`: its id, identifier or name, or "this"; or an item by uuid) */
export function isActivityRef(action: Record<string, unknown>): boolean {
  return (typeof action.activity === "string" && !!action.activity) || !!itemByUuid(action.item);
}

/**
 * An action's `item`: by uuid, else by identifier, another item of the entry's creature (the Ooze Cube's entry using its
 * Engulf's save); undefined when none is named or none is found
 */
export function actionItem(f: FoundEntry, item: unknown): Item.Implementation | undefined {
  const byUuid = itemByUuid(item);
  if (byUuid || typeof item !== "string" || !item) return byUuid;
  return entryItem(f)?.actor?.items.find(i => (i.system as { identifier?: string }).identifier === item) as Item.Implementation | undefined;
}

/** An activity of the entry's item by id, identifier or name; `itemIdentifier`: of another item (actionItem) */
export function activityByRef(f: FoundEntry, ref: string, itemIdentifier?: unknown): Activity | undefined {
  const id = ref;
  // "this": the rule's own activity, or the one whose use applied its effect
  if (id === "this" && !itemIdentifier) {
    if (f.home === "activity") return f.document as Activity;
    if (f.document instanceof ActiveEffect) return applyingActivity(f.document);
  }
  if (typeof itemIdentifier === "string" && itemIdentifier) {
    const other = actionItem(f, itemIdentifier);
    if (!other) return undefined;
    // Another item's activity: that item's settings, not this entry's scope; by uuid with none named, its first
    return activityOf(other, id) ?? (itemByUuid(itemIdentifier) ? (other.system as { activities?: { contents: Activity[] } }).activities?.contents[0] : undefined);
  }
  return activityOf(entryItem(f), id, f.entry.settings);
}

/**
 * A rule's `use` action as the use it asks for, read once for every event that runs one (a use's:
 * lib/entries/triggerEntries.ts; an area's: lib/entries/areaEvents.ts; any other: activityRollAction). `own`: what "this"
 * is at the event (a use's own activity, the activity that placed an area); else the rule's own activity, or the one whose
 * use applied its effect. A named activity is the rule's item's, else the used item's, else one by uuid; `item` names
 * another item (by uuid, or the creature's by identifier). Undefined: no such activity.
 */
/** A reaction offer's use: the offer pays the reaction, so the use spends no reaction, action or bonus action (its resources and slot as the rule says) */
function offerUseConsume(consume: boolean | UseConsume | undefined): UseConsume {
  const parts: UseConsume = typeof consume === "object" ? consume : consume === false ? { resources: false, spellSlot: false } : {};
  return { ...parts, reaction: false, action: false, bonusAction: false };
}

export function readUse(run: ActionRun, own?: Activity): (UseSpec & { activity: Activity }) | undefined {
  const a = run.action;
  const f = run.found;
  const text = (value: unknown) => typeof value === "string" && value ? value : undefined;
  const flag = (value: unknown) => typeof value === "boolean" ? value : undefined;
  // `consume`: true/false, or by part as dnd5e's (action, resources, spellSlot) and midi's (bonusAction, reaction)
  const consumeOf = (value: unknown): boolean | UseConsume | undefined => {
    if (typeof value === "boolean") return value;
    if (!value || typeof value !== "object") return undefined;
    const parts = value as Record<string, unknown>;
    const out: UseConsume = {};
    for (const key of ["action", "bonusAction", "reaction", "spellSlot"] as const) if (typeof parts[key] === "boolean") out[key] = parts[key] as boolean;
    if (typeof parts.resources === "boolean" || Array.isArray(parts.resources)) out.resources = parts.resources as boolean | number[];
    return out;
  };
  const ref = text(a.activity);
  const used = run.context.workflow?.item as Item.Implementation | undefined;
  const home = entryItem(f);
  const other = a.item ? actionItem(f, a.item) : undefined;
  const activity = a.item ? other && itemActivity(other, ref)
    : !ref || ref === "this" ? own ?? activityByRef(f, "this")
    // The use's own copy of the item (scaled as it was used) before the stored one
    : activityOf(used && home?.id === used.id ? used : home, ref, f.entry.settings) ?? activityOf(used, ref)
      ?? (ref.includes(".") ? fromUuidSync(ref, { strict: false }) as Activity | null ?? undefined : undefined);
  if (!activity) return undefined;
  const near = a.near && typeof a.near === "object" ? a.near as Record<string, unknown> : undefined;
  // "self" is the rule's holder, as everywhere: near is its allies and enemies; the use's own token when its user holds the rule
  const holder = holderOf(run);
  const workflow = run.context.workflow;
  const side = (holder === workflow?.actor ? workflow?.token?.document : undefined) ?? tokenFor(holder, { near: run.context.target ?? null });
  // `place: "random"`: a summon's creatures on a random unoccupied space within `within` feet of the holder
  const spot = a.place === "random" ? randomPlace(holder, a.within) : undefined;
  return {
    activity, to: text(a.to), rollAs: text(a.rollAs), condition: text(a.condition), ability: text(a.ability),
    chain: typeof a.chain === "string" || typeof a.chain === "number" ? String(a.chain) : undefined,
    consume: f.entry.offer === "reaction" ? offerUseConsume(consumeOf(a.consume)) : consumeOf(a.consume), configure: flag(a.configure), side: side?.uuid ?? undefined,
    about: typeof run.found.entry.label === "string" ? game.i18n?.localize(run.found.entry.label) : undefined,
    scaling: (run.conditionData.scaling as { own?: boolean, increase?: number } | undefined)?.own ? (run.conditionData.scaling as { increase: number }).increase : undefined,
    ...(near ? { near: { within: Number(near.within ?? 30), max: near.max === undefined ? undefined : String(near.max),
      disposition: (near.disposition === "enemy" || near.disposition === "ally" ? near.disposition : "any") as NearDisposition,
      of: near.of === "target" ? "target" : undefined, withTarget: !!near.withTarget, withSelf: !!near.withSelf, wallsBlock: near.wallsBlock !== false } } : {}),
    ...(spot ? { placements: [spot] } : {}), ...(a.place === "target" ? { place: "target" as const } : {}),
    // `place: "area"`, or the activity's own setting: its template centred on the event's area (a use event: the area that use placed)
    ...(a.place === "area" || activity.midiProperties?.templatePlacement === "area" ? { templateAt: () => eventArea(run)?.center ?? undefined } : {}),
    // `rollModifier` (`rolls`): on its targets' rolls of that use (a save with disadvantage)
    ...(a.rollModifier ? { around: (activityUuid: string, targetUuids: string[], use: () => Promise<unknown>) => withActivityModifiers(run, activityUuid,
      targetUuids.map(uuid => (fromUuidSync(uuid, { strict: false }) as TokenDocument.Implementation | null)?.actor?.uuid).filter((uuid): uuid is string => !!uuid), use) } : {})
  };
}

/**
 * Makes the use a spec asks for, on the targets found for it (near: those around the anchor, picked now): if its
 * condition holds, with its ability, consumption, placement, template and roll modifier. `usage`: what the caller has
 * already decided of the use.
 */
export async function useBySpec(activity: Activity, spec: UseSpec, given: { usage: { midiOptions: MidiOptions } & Record<string, unknown>, targetUuids: string[],
  anchor?: TokenDocument.Implementation, side?: TokenDocument.Implementation | null, exclude?: string[], data: (target?: TokenDocument.Implementation) => Record<string, unknown>,
  limitData: Record<string, unknown>, abilityItem?: Item.Implementation | null, label: string }): Promise<Workflow | undefined> {
  const { usage, anchor } = given;
  const near = spec.to === "near";
  const templateAt = spec.templateAt?.();
  let targetUuids = templateAt ? [] : given.targetUuids;
  if (near ? !anchor : spec.templateAt ? !templateAt : spec.to !== "retarget" && !targetUuids.length) return;
  if (spec.condition) {
    const target = anchor ?? (targetUuids[0] ? fromUuidSync(targetUuids[0], { strict: false }) as TokenDocument.Implementation | null : null) ?? undefined;
    if (!(await evalCondition(spec.condition, given.data(target), { async: true, errorReturn: false }))) return;
  }
  if (near && anchor) {
    const found = await nearTargets({ anchor, side: given.side, near: spec.near, exclude: given.exclude, activity, data: given.limitData, about: { text: spec.about ?? given.label, item: activity.item } });
    targetUuids = found.flatMap(token => token.uuid ? [token.uuid] : []);
    if (!targetUuids.length) return;
  }
  usage.midiOptions.targetUuids = targetUuids;
  if (templateAt) usage.midiOptions.templateLocation = { ...templateAt, centred: true };
  const ability = spec.ability === "spellcasting" ? (given.abilityItem?.system as { availableAbilities?: Set<string> | null } | undefined)?.availableAbilities?.first() : spec.ability;
  if (ability) foundry.utils.setProperty(usage, "midiOptions.workflowOptions.attackAbility", ability);
  if (spec.scaling !== undefined) usage.scaling = spec.scaling;
  // Made complete as the use starts (lib/useConsume.ts)
  if (spec.consume !== undefined) usage.consume = spec.consume;
  // A Cast activity's cost is paid by the spell it casts, from `cause.resources` (dnd5e defaults it on)
  if (spec.consume === false || (typeof spec.consume === "object" && spec.consume.resources === false)) usage.cause = { resources: false };
  // Placed by the rule: created there (dnd5e otherwise creates summons only when the activity prompts)
  const first = spec.place === "target" && targetUuids[0] ? fromUuidSync(targetUuids[0], { strict: false }) as TokenDocument.Implementation | null : null;
  const placements = first ? [{ x: first.x, y: first.y, elevation: first.elevation }] : spec.placements;
  if (placements?.length) Object.assign(usage, { create: { summons: true }, summons: { placements } });
  // Used at the rule's own scaling: dnd5e's dialog has nothing left to ask
  const use = () => completeActivityUse(activity, usage, { configure: spec.configure ?? spec.scaling === undefined }, {});
  return await (spec.around ? spec.around(activity.uuid ?? "", targetUuids, use) : use()) as Workflow | undefined;
}

function documents(set: { documents?: TokenDocument.Implementation[] } | undefined): TokenDocument.Implementation[] {
  return set?.documents ?? [];
}

/** Who an activity action is used against */
function subjectsOf(run: ActionRun): TokenDocument.Implementation[] {
  const { context, found } = run;
  if (context.target) return [context.target];
  const workflow = context.workflow;
  if (workflow) {
    const hit = [...new Set([...documents(workflow.hitTargets), ...documents(workflow.hitTargetsEC)])];
    if (workflow.activity?.attack) return hit;
    return documents(workflow.targets);
  }
  const bearer = holderOf(run);
  const token = tokenFor(bearer);
  return token ? [token] : [];
}

/** A random unoccupied space within `within` feet (default 30) of the creature's token, for a summon's creatures */
export function randomPlace(actor: Actor.Implementation | undefined | null, within: unknown): { x: number, y: number, elevation: number } | undefined {
  const token = tokenFor(actor ?? undefined);
  const spot = token ? randomFreeSpot(token, Number(within) || 30) : undefined;
  return spot && token ? { ...spot, elevation: token.elevation } : undefined;
}

/**
 * `{ type: "use", activity: "<id>" }` at an event that isn't a use's or an area's: the activity used against the subjects,
 * nothing consumed or asked unless the rule says so (a swallowed creature's damage at its swallower's turn, an effect's own save each turn)
 */
export async function activityRollAction(run: ActionRun): Promise<ActionResult> {
  const spec = readUse(run);
  if (!spec) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: no activity ${String(run.action.activity)}`);
    return;
  }
  spec.consume ??= false;
  spec.configure ??= false;
  // `to`: whom (as `for` elsewhere: self, source, target...), else the event's target, the use's targets or the bearer;
  // "area": the creatures in the event's area, the use's cover measured from its centre and its counts as @trigger.area;
  // "near": those around the bearer, or (`of: "target"`, with it under `withTarget`) around the event's target
  const area = spec.to === "area" ? eventArea(run) : undefined;
  const bearer = tokenFor(holderOf(run));
  const beside = run.context.target ?? bearer ?? null;
  const ofTarget = spec.near?.of === "target";
  if (spec.near && !ofTarget) spec.near.withTarget = false;
  const anchor = spec.to !== "near" ? undefined : ofTarget ? run.context.target ?? run.context.workflow?.targets.documents[0] : bearer;
  const subjects = area ? area.tokens : spec.to === "near" ? []
    : spec.to ? tokensFor(spec.to, run, "target", beside)
    : subjectsOf(run);
  const used = await useBySpec(spec.activity, spec, {
    usage: { midiOptions: {
      ...(area ? { trigger: { mod: 0, area: { counts: area.counts } } } : {}),
      workflowOptions: { targetConfirmation: "none", autoRollAttack: true, autoRollDamage: "always", fastForwardAttack: true, fastForwardDamage: true, isTriggered: true,
        ...(Object.keys(run.context.workflow?.castChoices ?? {}).length ? { castChoices: run.context.workflow!.castChoices } : {}),
        ...(area?.center ? { coverOrigin: { ...area.center, elevation: area.elevation } } : {}) } } },
    targetUuids: subjects.map(t => t.uuid).filter((uuid): uuid is string => !!uuid), anchor, side: bearer,
    data: target => target ? targetDataFor(run, target) : run.conditionData, limitData: run.conditionData, abilityItem: entryItem(run.found), label: spec.activity.name ?? run.found.entry.id });
  return spec.to === "near" || spec.templateAt ? useResult(used) : useResult(used, subjects);
}

/**
 * A use's result for the action that ran it. With a save (or a check): failed when any of `subjects` failed it, a
 * success when all saved. An attack with no save: a success when it hit any of them, failed when it hit none (an
 * attack with a save: `hit` says so too, for an action that has only `ifHit` / `ifMissed`). Neither:
 * no result (a use without a save counts those it reached among its failed saves, which is no result of a roll).
 */
export function useResult(used: Workflow | undefined, subjects: readonly TokenDocument.Implementation[] = used?.targets.documents ?? []): ActionResult {
  if (!used || used.aborted) return { didNothing: true };
  if (!subjects.length) return;
  const hit = used.activity?.hasAttack ? subjects.some(t => used.hitTargets.has(t) || used.hitTargetsEC.has(t)) : undefined;
  if (used.hasSave) {
    const rolled = used.activity?.type === "check" ? "check" : "save";
    if (subjects.some(t => used.failedSaves.has(t))) return { success: false, rolled, hit };
    if (subjects.every(t => used.saves.has(t))) return { success: true, rolled, hit };
    return hit === undefined ? undefined : { hit };
  }
  if (hit !== undefined) return { success: hit, rolled: "attack", hit };
}

/** A DC: a number, or a formula over the condition data (`@origin.dc`) */
export function dcOf(value: unknown, conditionData: Record<string, unknown>): number | undefined {
  if (typeof value === "number") return value > 0 ? value : undefined;
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    const result = Roll.safeEval(Roll.replaceFormulaData(value, conditionData, { missing: "0" }));
    return typeof result === "number" && Number.isFinite(result) && result > 0 ? result : undefined;
  } catch {
    return undefined;
  }
}

interface DirectSpec { ability?: string | string[], skill?: string | string[], dc?: unknown }

/** An action's own save or check: its ability or skill and DC */
function directSpec(action: Record<string, unknown>): DirectSpec | undefined {
  if (action.ability === undefined && action.skill === undefined) return undefined;
  return { ability: action.ability as DirectSpec["ability"], skill: action.skill as DirectSpec["skill"], dc: action.dc };
}

/** A save or check the actor rolls here, against a DC (an action's check, rolled by the creature taking it) */
export async function directRoll(actor: Actor.Implementation, kind: "save" | "check", spec: DirectSpec, conditionData: Record<string, unknown>, note?: ChatMessage.Implementation, against?: string): Promise<boolean | undefined> {
  const dc = dcOf(spec.dc, conditionData);
  if (dc === undefined) return undefined;
  const skills = [spec.skill ?? []].flat();
  const abilities = [spec.ability ?? []].flat();
  const system = actor.system as { skills?: Record<string, { total?: number }>, abilities?: Record<string, { mod?: number, save?: { value?: number } }> };
  const message = { create: true, ...(note ? { data: rollNoteMessageData(note, actor) } : {}) };
  // The effect whose rule asks for the roll (roll.preRoll's event.against)
  const midiOptions = against ? { midiOptions: { against } } : {};
  let rolls: Roll[] | Roll | null | undefined;
  if (kind === "check" && skills.length) {
    // The creature's best of the skills allowed (Athletics or Acrobatics)
    const skill = [...skills].sort((a, b) => (system.skills?.[b]?.total ?? 0) - (system.skills?.[a]?.total ?? 0))[0];
    // @ts-expect-error no dnd5e-types
    rolls = await actor.rollSkill({ skill, target: dc, ...midiOptions }, { configure: false }, message);
  } else {
    const ability = abilities[0];
    if (!ability) return undefined;
    // @ts-expect-error no dnd5e-types
    rolls = kind === "save" ? await actor.rollSavingThrow({ ability, target: dc, ...midiOptions }, { configure: false }, message)
      // @ts-expect-error no dnd5e-types
      : await actor.rollAbilityCheck({ ability, target: dc, ...midiOptions }, { configure: false }, message);
  }
  const roll = (Array.isArray(rolls) ? rolls[0] : rolls) as (Roll & { isCritical?: boolean, isFumble?: boolean }) | null | undefined;
  if (!roll) return undefined;
  return saveSucceeded({ total: roll.total ?? 0, dc, critical: !!roll.isCritical, fumble: !!roll.isFumble, actor });
}

/** Who `by` names (the first, of a word for several): "source" the use's actor, "self" the entry's holder... */
function rollerOf(run: ActionRun): Actor.Implementation | undefined {
  return typeof run.action.by === "string" ? actorsFor(run.action.by, run, "self")[0] : undefined;
}

/**
 * A save or check made by another creature (`by`: Sanctuary's attacker): its owner rolls on their own client through
 * the request core (its deadline; the GM can roll for them); this client rolls when it owns it or nobody else is there.
 */
export async function rollBy(actor: Actor.Implementation, kind: "save" | "check", spec: DirectSpec, conditionData: Record<string, unknown>, label: string, note?: ChatMessage.Implementation, against?: string): Promise<boolean | undefined> {
  const owner = playerForActor(actor) as User.Implementation | undefined;
  const dc = dcOf(spec.dc, conditionData);
  if (dc === undefined) return undefined;
  const skills = [spec.skill ?? []].flat();
  const abilities = [spec.ability ?? []].flat();
  const rollType = kind === "check" && skills.length ? "skill" : kind;
  const base: Omit<RollRequest, "targets"> = {
    id: foundry.utils.randomID(), kind: rollType, choices: rollType === "skill" ? { skills } : { abilities }, dc, showDC: true,
    messageMode: "public", timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000, cause: { label }, tags: { rule: true }
  };
  const who = askerFor(actor, owner && !owner.isSelf && owner.active && !owner.isGM ? owner : undefined, base);
  if (!who.adapter) return directRoll(actor, kind, spec, conditionData, note, against);
  const [result] = await rollRequest({
    ...base,
    targets: [rollTargetFor(actor, who, "normal", note || against
      ? { ask: { saveDetails: { ...(note ? rollNoteSaveDetails(note, actor) : {}), ...(against ? { against } : {}) } } } : undefined)]
  });
  return result?.success;
}

/** The effect whose rule makes the roll (its uuid): what the roll is against */
const againstOf = (run: ActionRun) => run.found.document instanceof ActiveEffect ? run.found.document.uuid ?? undefined : undefined;

/** `save` / `check` with `by`: rolled by that creature (rollBy) */
export async function byRollAction(run: ActionRun, kind: "save" | "check"): Promise<{ success?: boolean } | void> {
  const spec = directSpec(run.action);
  const roller = rollerOf(run);
  if (!spec || !roller) return;
  const entryLabel = typeof run.action.label === "string" ? run.action.label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
  const note = await startRollNote(run, kind, { ...spec, dc: dcOf(spec.dc, run.conditionData) }, [roller], entryLabel);
  const success = await rollBy(roller, kind, spec, run.conditionData, `${roller.name}: ${entryLabel}`, note, againstOf(run));
  await finishRollNote(note, new Map([[roller, success]]), run);
  return success === undefined ? undefined : { success };
}

/**
 * `save` / `check` with `ability`, `skill?`, `dc` and a `to` at a use's event: those creatures roll (the use's target
 * against the user's DC), failing if any of them fails. Without `to` the entry's bearer rolls, as on its turn.
 */
export async function toRollAction(run: ActionRun, kind: "save" | "check"): Promise<{ success?: boolean } | void> {
  const spec = directSpec(run.action);
  if (!spec || typeof run.action.to !== "string") return;
  const label = typeof run.action.label === "string" ? run.action.label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
  const actors = actorsFor(run.action.to, run, "target");
  const note = await startRollNote(run, kind, { ...spec, dc: dcOf(spec.dc, run.conditionData) }, actors, label);
  const results = new Map<Actor.Implementation, boolean | undefined>();
  for (const actor of actors) results.set(actor, await rollBy(actor, kind, spec, run.conditionData, `${actor.name}: ${label}`, note, againstOf(run)));
  await finishRollNote(note, results, run);
  const rolled = [...results.values()].filter(r => r !== undefined);
  return rolled.length ? { success: rolled.every(Boolean) } : undefined;
}

/** `applying` on an effect's rule: the save of the use that applied the effect, against its DC */
function applyingSpec(run: ActionRun): DirectSpec | undefined {
  const effect = run.found.document;
  if (!run.action.applying || !(effect instanceof ActiveEffect)) return undefined;
  const save = (applyingActivity(effect) as { save?: { ability?: Set<string>, dc?: { value?: number } } } | undefined)?.save;
  const ability = [...(save?.ability ?? [])];
  const dc = effect.flags?.[MODULE_ID]?.castData?.saveDC ?? save?.dc?.value;
  return ability.length && dc ? { ability, dc } : undefined;
}

/** `save` / `check` with `ability`, `skill?`, `dc` (a save: or `applying`) at an action: the taker rolls */
export async function actionRollAction(run: ActionRun, kind: "save" | "check"): Promise<{ success?: boolean } | void> {
  const spec = directSpec(run.action) ?? (kind === "save" ? applyingSpec(run) : undefined);
  if (!spec) return;
  const given = (run.context.event as { outcome?: boolean } | undefined)?.outcome;
  const success = given ?? await directRoll(run.context.actor, kind, spec, run.conditionData, undefined, againstOf(run));
  return success === undefined ? undefined : { success };
}

/* The action event */

const whoList = (f: FoundEntry) => [f.entry.who ?? { is: "bearer" as const }].flat();

/** Whether `taker` may take the bearer's action entry: the bearer itself, or someone its near spec reaches */
function mayTake(f: FoundEntry, taker: Actor.Implementation): boolean {
  const bearer = f.actor;
  for (const who of whoList(f)) {
    if (who.is === "bearer" && taker === bearer) return true;
    if (who.is === "near") {
      const spec = who;
      // Measured from the bearer, or from the creature whose use applied the effect (pulling a creature out of a Gelatinous Cube)
      const origin = spec.of === "origin" && f.document instanceof ActiveEffect ? effectSourceActor(f.document) : undefined;
      const from = tokenFor(origin ?? bearer);
      const to = from ? tokenFor(taker, { scene: from.parent, near: from }) : undefined;
      if (!from || !to || to === from) continue;
      // Reach is the taker's: it has to reach the creature it helps
      const within = spec.within === "reach" ? meleeReach(taker) : Number(spec.within);
      const distance = getDistance(from, to, { wallsBlock: false });
      if (distance >= 0 && distance <= within) return true;
    }
  }
  return false;
}

/** The bearer's action entries (its applied effects'), whoever takes them: who is checked when one is taken */
function actionEntries(bearer: Actor.Implementation): FoundEntry[] {
  return actorEffectEntries(bearer, "action");
}

/**
 * Take an action entry (MidiQOL.entries.takeAction): `effect` the effect holding it (or its uuid), `entryId` its id,
 * `taker` who takes it (default the bearer). Spends the taker's action when the economy tracks it.
 * @param effectRef the effect holding the rule, or its uuid; it must be on an actor (the bearer)
 * @param entryId the rule's id
 * @param taker who takes it; the bearer when not given
 * @param options `spent`: the action is already charged, so none is spent; `outcome`: the result of a roll already made
 */
export async function takeAction(effectRef: ActiveEffect.Implementation | string, entryId: string, taker?: Actor.Implementation, options: { spent?: boolean, outcome?: boolean } = {}): Promise<boolean> {
  const effect = typeof effectRef === "string" ? fromUuidSync(effectRef) as ActiveEffect.Implementation | null : effectRef;
  const bearer = effect?.parent instanceof Actor ? effect.parent : undefined;
  if (!effect || !bearer) return false;
  const f = actionEntries(bearer).find(e => e.document === effect && e.entry.id === entryId);
  if (!f) return false;
  const by = taker ?? bearer;
  if (!mayTake(f, by)) {
    ui.notifications?.warn(`${by.name}: ${f.entry.id} is not yours to take`);
    return false;
  }
  // `outcome`: its roll is already made (the feature's own check or save activity)
  // The taker does it (the source), to the bearer (the target)
  const target = tokenFor(bearer) ?? undefined;
  const context: EventContext = { actor: by, source: tokenFor(by) ?? by, ...(target ? { target } : {}),
    event: { effect, ...(options.outcome === undefined ? {} : { outcome: options.outcome }) } };
  const conditionData = conditionDataFor(f, context);
  if (!limitAllows(f, context) || !await entryHolds(f, conditionData)) return false;
  // `spent`: the action is already charged (the bearer's feature, actionFeatures)
  if (!options.spent && isTracked(by, "action")) await spend(by, "action");
  await takeEntry("action", f, context, conditionData);
  return true;
}

function actionLabel(f: FoundEntry): string {
  const label = (f.entry as { label?: unknown }).label;
  return typeof label === "string" ? label : f.entry.id;
}

/** At the bearer's turn start: a card with a button per action it (or someone near) can take */
async function postActionCard(bearer: Actor.Implementation | null | undefined) {
  if (!bearer || !game.user?.isActiveGM) return;
  const list = actionEntries(bearer);
  if (!list.length) return;
  const buttons = list.map(f => {
    const effect = f.document as ActiveEffect.Implementation;
    return `<button type="button" data-midi-entry-action="${effect.uuid}#${f.entry.id}">${foundry.utils.escapeHTML(`${effect.name}: ${actionLabel(f)}`)}</button>`;
  }).join("");
  await ChatMessage.create({
    speaker: { actor: bearer.id, alias: bearer.name },
    content: `<div>${buttons}</div>`
  });
}

function onRenderActionCard(_message: ChatMessage.Implementation, html: HTMLElement) {
  for (const button of Array.from(html.querySelectorAll<HTMLButtonElement>("[data-midi-entry-action]"))) {
    button.addEventListener("click", async () => {
      const [uuid, entryId] = (button.dataset.midiEntryAction ?? "").split("#");
      // The taker: the user's controlled token's actor, else the user's character, else the bearer
      const controlled = canvas?.tokens?.controlled[0]?.actor ?? game.user?.character ?? undefined;
      await takeAction(uuid, entryId, controlled ?? undefined);
    });
  }
}

/** The event's area: as it ended (`area.ended`), else the region of the area event as it is now, else the area the event's use placed */
export function eventArea(run: ActionRun): AreaSnapshot | undefined {
  const event = run.context.event;
  const ended = event?.area as AreaSnapshot | undefined;
  if (ended?.tokens) return ended;
  // At a use's event: the area that use placed
  const uuid = typeof event?.region === "string" ? event.region : run.context.workflow?.templateUuids.find(uuid => uuid.includes(".Region."));
  const region = uuid ? fromUuidSync(uuid, { strict: false }) : undefined;
  return region instanceof RegionDocument ? areaSnapshot(region, run.context.actor) : undefined;
}

/**
 * `{ type: "show", to?, hidden? }`: the tokens of the subjects (`to` as a use's: self, target...; else the event's target
 * or the bearer) hidden from players, shown with `hidden: false` (a corpse a zombie rose from), or with "toggle" the other
 * of the two
 */
async function showAction(run: ActionRun): Promise<void> {
  const near = run.context.target ?? tokenFor(holderOf(run)) ?? null;
  const tokens = typeof run.action.to === "string"
    ? tokensFor(run.action.to, run, "target", near)
    : subjectsOf(run);
  for (const token of tokens) {
    const hidden = run.action.hidden === "toggle" ? !token.hidden : run.action.hidden !== false;
    if (token.hidden !== hidden) await updateDocument(token, { hidden });
  }
}

/**
 * `{ type: "dismiss", to? }`: the creatures' tokens removed (default the rule's own creature: a summoned creature at
 * 0 hit points). When nothing else depends on the effect a token depended on (the last of a summoning), that ends too
 */
async function dismissAction(run: ActionRun): Promise<void> {
  for (const token of tokensFor(run.action.to, run, "self", null)) {
    const uuid: unknown = foundry.utils.getProperty(token, "flags.dnd5e.dependentOn");
    const effect = typeof uuid === "string" && uuid ? fromUuidSync(uuid, { strict: false }) : undefined;
    await unTimedExecuteAsGM("deleteToken", { tokenUuid: token.uuid });
    if (!(effect instanceof ActiveEffect) || !effect.id || !(effect.parent instanceof Actor)) continue;
    const dependents = (effect as { getDependents?(): { uuid?: string }[] }).getDependents?.() ?? [];
    if (!dependents.some(dependent => dependent.uuid !== token.uuid))
      await unTimedExecuteAsGM("removeEffects", { actorUuid: effect.parent.uuid, effects: [effect.id], options: { "expiry-reason": `midi-qol:entry:${run.found.entry.id}` } });
  }
}

/** Token fields `move` changes (walls, movement events): not written */
const MOVED = new Set(["x", "y", "rotation"]);

/** Why a document's field can't be set once: not stored (prepared only), calculated when unset, or a token's position */
function unsettable(document: Actor.Implementation | TokenDocument.Implementation | Item.Implementation, path: string): string | undefined {
  if (document instanceof TokenDocument && MOVED.has(path)) return "a token's position: the move action";
  const system = path.startsWith("system.") ? (document as { system?: { schema?: foundry.data.fields.SchemaField.Any } }).system?.schema : undefined;
  const field = system ? system.getField(path.slice("system.".length)) : document.schema.getField(path);
  if (!field) return "not a stored field";
  const stored = foundry.utils.getProperty(document._source, path);
  if (stored === null || stored === undefined) return foundry.utils.getProperty(document, path) == null ? undefined : "calculated when unset";
  return undefined;
}

/**
 * `{ type: "update", to?, document?, field, value }`: one stored field of the subjects' actors (their tokens with
 * `document: "token"`) set once to `value`, a formula on the rule's data (`@self.…`, `@target.…`, `@rolls.<as>`; a
 * true/false field as written, a text field with the rule's numbers in place). Each of the use's targets is `target`
 * for its own value. `document: "item"`: the rule's own item, whoever the subjects are; with `delete: true` the item
 * is deleted
 */
async function updateAction(run: ActionRun): Promise<void> {
  const path = run.action.field;
  const item = run.action.document === "item" ? entryItem(run.found) : undefined;
  if (run.action.document === "item" && run.action.delete === true) {
    if (item?.actor && item.id) await deleteDocuments(item.actor, "Item", [item.id]);
    return;
  }
  if (typeof path !== "string" || !path || (run.action.document === "item" && !item)) return;
  const near = run.context.target ?? tokenFor(holderOf(run)) ?? null;
  const actors = item ? [item.actor ?? holderOf(run)].filter((a): a is Actor.Implementation => !!a)
    : typeof run.action.to === "string" ? actorsFor(run.action.to, run, "target")
    : subjectsOf(run).map(token => token.actor).filter((a): a is Actor.Implementation => !!a);
  for (const actor of actors) {
    const document = item ?? (run.action.document === "token" ? tokenFor(actor, { near }) : actor);
    if (!document) continue;
    const refused = unsettable(document, path);
    if (refused) {
      console.warn(`midi-qol | entry ${run.found.entry.id}: update ${path} refused (${refused})`);
      return;
    }
    const raw = String(run.action.value ?? "");
    const current = foundry.utils.getProperty(document, path);
    // One of the use's targets that the event is not about: the rule's data with it as `target`
    const token = tokenFor(actor, { near });
    const data = token && token !== run.context.target && run.context.workflow?.targets.has(token)
      ? targetDataFor(run, token) : run.conditionData;
    const value = typeof current === "boolean" ? raw === "true"
      : typeof current === "string" ? withRuleValues(raw, data)
      : (await new Roll(raw, data).evaluate()).total;
    await updateDocument(document, { [path]: value });
  }
}

/**
 * `{ type: "take", rule }`: the bearer takes its effect's action rule `rule` (an `action` rule's id) as that rule is
 * taken from its feature: its limit and condition checked, the action spent. At the bearer's turn's end, asked
 * (`offer: "ask"`), the action save it has not used its action for. A success when the rule was taken.
 */
async function takeRuleAction(run: ActionRun): Promise<ActionResult> {
  const effect = run.found.document;
  const rule = run.action.rule;
  if (!(effect instanceof ActiveEffect) || typeof rule !== "string" || !rule) return { success: false };
  return { success: await takeAction(effect, rule, holderOf(run)) };
}

export function registerActivityActions() {
  registerAction("take", takeRuleAction);
  registerAction("show", showAction);
  registerAction("dismiss", dismissAction);
  registerAction("update", updateAction);
  registerEvent("action", { label: "An action a creature can take (the bearer, or one near it): listed at the bearer's turn start" });
  onTurnEvent("turnStart", "midi-qol.entryActions", ({ actor }) => postActionCard(actor));
  Hooks.on("renderChatMessageHTML", (message, html) => onRenderActionCard(message, html));
}
