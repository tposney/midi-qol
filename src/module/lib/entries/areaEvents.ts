import type { Activity } from "../../../globals.js";
import { MODULE_ID } from "../../../midi-qol.js";
import { activityEntries, ENTRIES_PATH } from "./homes.js";
import { evalCondition, fromActorUuid } from "../../utils.js";
import { preferredActiveGM, updateDocument } from "../../GMAction.js";
import { computeTargetsFromTemplates, regionShapeOrigin } from "../../activities/activityHelpers.js";
import { tokenFor } from "../tokenResolver.js";
import { allItemEntries, collectEntries, judgeEvent, registerActivityEntryReader, registerEvent, runEvent, type ActionRun, type EventContext, type JudgedEvent } from "./engine.js";
import { onTurnEvent } from "../turnEvents.js";
import { AREA_EVENTS, isAreaEvent, onArea, regionRulesAsEntries, type AreaTrigger, type RegionRule } from "./regionRuleEntries.js";
import type { Entry, EntryAction, FoundEntry } from "./types.js";
import { branchesOf } from "./branches.js";
import { activityOf, effectOf } from "./config.js";
import { crossesArea, pointOf } from "../barrierUses.js";
import { readUse } from "./activityActions.js";
import type { Workflow } from "../../Workflow.js";
import { applyingActivity } from "../effectSource.js";

/*
 * An area's events: a creature enters the area an activity placed, leaves it, starts or ends its turn in it, or moves
 * into or within it (`area.entered`, `area.left`, `area.turnStart`, `area.turnEnd`, `area.moved`: event.travelled the
 * feet it travelled inside, not a teleport; event.forced for forced movement). Raised by the area's region behaviour
 * (regionBehaviors/MidiRegionActivityBehaviorType.ts) once its own filters pass (who it affects, reach, line of
 * effect), for the rules of the activity that placed the area and of its item: the caster is the source, the creature
 * in the area the target; `event.spellLevel` the level the area was cast at.
 *
 * At these events `{ type: "use", activity }` is the area's use of that activity on the creature (once a turn when the
 * area says so, creatures arriving together one use, at the level the area was cast at), and `{ type: "effect" }` of
 * one of the item's effects on that creature is applied as the area's (removed with it). An effect applied on entry by
 * a rule with no condition, in an area that affects every creature it filters in, is dnd5e's apply-effect behaviour's.
 *
 * An area acts on the creatures in it only while the activity's region behaviour is on (`regionBehavior.enabled`): its
 * settings (who, once a turn) and its rules go together.
 *
 * An activity's rules in their first form (`regionBehavior.rules`) are read as these (regionRuleEntries.ts).
 */

/** What the area's behaviour gives its rules */
export interface AreaBehaviour {
  region?: RegionDocument.Implementation;
  /** The activity that placed the area; the region's own flag (dnd5e's) when not given */
  activityUuid?: string;
  /** The effects given on entry are applied by midi, not dnd5e's behaviour (a target condition; an item its use destroyed) */
  ownEffects?: boolean;
  sourceActorUuid: string;
  targetCondition: string;
  castLevel?: number;
  /** The cast's choices (choices.<id>) */
  choices?: Record<string, unknown>;
  _useActivity(token: TokenDocument.Implementation, activityUuid: string, turn?: string, at?: { x: number, y: number }): Promise<void>;
  _applyEffect(token: TokenDocument.Implementation, effectUuid: string): Promise<void>;
  _removeEffect(token: TokenDocument.Implementation, effectUuid: string): Promise<void>;
  /** Whether the area's turn events are for this creature: its own filters (who it affects, its condition, reach) */
  _affects?(token: TokenDocument.Implementation): boolean;
}

/** The area an event is of, by the event's own data */
const running = new WeakMap<object, { area: AreaBehaviour, turn?: string }>();

type Named = { id?: string, uuid?: string };

function itemOf(activity: Activity): Item.Implementation | undefined {
  return (activity as { item?: Item.Implementation }).item;
}

/** One of the item's activities as an area's rule names it; "this": the activity that placed the area */
const areaActivityOf = (item: Item.Implementation | undefined, ref: unknown, own?: Activity, scope?: string): Activity | undefined => ref === "this" ? own : activityOf(item, ref, scope);


const cardItems = new WeakMap<ChatMessage.Implementation, Item.Implementation | undefined>();

/**
 * An area's item, activity or effect by uuid: the live document, else the copy the card of the use that placed the area
 * keeps of an item that use destroyed (a consumable's last use), which has the same uuids
 */
export function areaDocument(region: RegionDocument.Implementation | null | undefined, uuid: unknown): unknown {
  if (typeof uuid !== "string" || !uuid) return undefined;
  const live = fromUuidSync(uuid, { strict: false });
  if (live) return live;
  const cardUuid: unknown = foundry.utils.getProperty(region ?? {}, `flags.${MODULE_ID}.card`);
  const card = typeof cardUuid === "string" && cardUuid ? fromUuidSync(cardUuid, { strict: false }) : null;
  if (!(card instanceof ChatMessage)) return undefined;
  // @ts-expect-error no dnd5e-types
  if (!cardItems.has(card)) cardItems.set(card, card.getAssociatedItem());
  const item = cardItems.get(card);
  if (!item) return undefined;
  if (item.uuid === uuid) return item;
  // @ts-expect-error no dnd5e-types
  const activities: Iterable<Activity> = item.system.activities ?? [];
  return [...activities].find(activity => activity.uuid === uuid) ?? item.effects.find(effect => effect.uuid === uuid);
}

const warnedAreas = new WeakSet<RegionDocument.Implementation>();

/** The activity that placed an area: the behaviour's own record, else the region's (dnd5e's flag) */
export function areaActivity(area: Pick<AreaBehaviour, "region" | "activityUuid">): Activity | undefined {
  const uuid: unknown = area.activityUuid || foundry.utils.getProperty(area.region ?? {}, "flags.dnd5e.activity");
  const activity = areaDocument(area.region, uuid) as Activity | undefined;
  if (!activity && uuid && area.region && !warnedAreas.has(area.region)) {
    warnedAreas.add(area.region);
    console.warn(`midi-qol | area ${area.region.name}: its item or creature is gone, its rules no longer run`);
  }
  return activity;
}

/** Whether the activity's area acts on the creatures in it (its region behaviour is on): its area rules run only then */
export const areaActs = (activity: Activity): boolean => !!(activity as { regionBehavior?: { enabled?: boolean } }).regionBehavior?.enabled;

/** An activity's area rules, whether its area acts or not: its own, those its first form is read as, and its item's */
export function areaRulesOf(activity: Activity): FoundEntry[] {
  const item = itemOf(activity);
  if (!item) return [];
  const id = (activity as Named).id;
  return allItemEntries(item).filter(f => onArea(f.entry) && (f.home === "activity" ? (f.document as Named).id === id : f.home === "item" && f.document instanceof Item));
}

/** The area rules an activity's area runs: none while its region behaviour is off */
export function areaEntries(activity: Activity): FoundEntry[] {
  return areaActs(activity) ? areaRulesOf(activity) : [];
}

const toCreature = (action: EntryAction) => action.to === "target";

/** An action that applies one of the item's effects to the creature in the area, under no condition */
function plainApply(entry: Entry, action: EntryAction, item: Item.Implementation | undefined): ActiveEffect.Implementation | undefined {
  if (entry.if || entry.offer || entry.limit || entry.cost || action.if || action.type !== "effect" || action.mode !== "apply" || !toCreature(action)) return undefined;
  return effectOf(item, action.what, entry.settings);
}

/**
 * The item's effects the area gives a creature as it enters, by a rule with no condition: dnd5e's apply-effect
 * behaviour applies and removes them when nothing else limits whom (no target condition); the use that placed the
 * area doesn't apply them as well.
 */
export function enteredEffects(activity: Activity): ActiveEffect.Implementation[] {
  const item = itemOf(activity);
  const effects = new Set<ActiveEffect.Implementation>();
  for (const { entry } of areaEntries(activity)) {
    if (![entry.on].flat().includes(AREA_EVENTS.entry)) continue;
    for (const action of entry.do) {
      const effect = plainApply(entry, action, item);
      if (effect) effects.add(effect);
    }
  }
  return [...effects];
}

/** An entry that is all dnd5e's: on entry (or leaving) only, each action applying (removing) an effect the area gives on entry */
function givenByDnd5e(entry: Entry, item: Item.Implementation | undefined, entered: Set<ActiveEffect.Implementation>): boolean {
  const on = [entry.on].flat();
  if (on.length !== 1 || !entry.do.length) return false;
  if (on[0] === AREA_EVENTS.entry) return entry.do.every(action => !!plainApply(entry, action, item));
  if (on[0] !== AREA_EVENTS.exit || entry.if) return false;
  return entry.do.every(action => {
    const effect = action.type === "effect" && action.mode === "remove" && !action.if && toCreature(action) ? effectOf(item, action.what, entry.settings) : undefined;
    return !!effect && entered.has(effect);
  });
}

/** Whether the area needs midi's behaviour for its rules: any that dnd5e's apply-effect behaviour doesn't cover */
export function areaNeedsRules(activity: Activity, ownEffects: boolean): boolean {
  const found = areaEntries(activity);
  if (!found.length) return false;
  if (ownEffects) return true;
  const entered = new Set(enteredEffects(activity));
  return found.some(f => !givenByDnd5e(f.entry, itemOf(activity), entered));
}

/** The activities the area's rules use (their damage types may need choosing once, as the area is made) */
export function areaUsedActivities(activity: Activity): Activity[] {
  const used = new Set<Activity>();
  const walk = (actions: readonly EntryAction[] | undefined, scope: string | undefined) => {
    for (const action of actions ?? []) {
      if (action.type === "use") {
        const target = areaActivityOf(itemOf(activity), action.activity, activity, scope);
        if (target) used.add(target);
      }
      for (const [, list] of branchesOf(action)) walk(list, scope);
    }
  };
  for (const { entry } of areaEntries(activity)) walk(entry.do, entry.settings);
  return [...used];
}

/** What makes two areas the same for combining: their item's identifier, else its name */
const itemKey = (item: Item.Implementation | undefined) => ((item?.system as { identifier?: string } | undefined)?.identifier || item?.name) ?? "";

/**
 * Same-named areas don't combine (Combining Effects): a creature in two areas of the same item, whoever placed them,
 * gets only the most potent one's rules, the higher cast level, else the one placed first. Leaving an area isn't
 * affected (what it gave goes).
 */
function outranked(area: AreaBehaviour, activity: Activity, token: TokenDocument.Implementation): boolean {
  const key = itemKey(itemOf(activity));
  const region = area.region;
  if (!key || !region?.parent) return false;
  const placed = (r: RegionDocument.Implementation) => (r._stats as { createdTime?: number | null } | undefined)?.createdTime ?? 0;
  for (const other of region.parent.regions) {
    if (other === region || !other.tokens?.has(token)) continue;
    for (const behavior of other.behaviors) {
      if (behavior.type !== `${MODULE_ID}.regionActivity` || behavior.disabled) continue;
      const theirs = behavior.system as unknown as AreaBehaviour;
      const otherActivity = areaActivity({ region: other, activityUuid: theirs.activityUuid });
      if (!otherActivity || itemKey(itemOf(otherActivity)) !== key) continue;
      const mine = area.castLevel ?? 0, level = theirs.castLevel ?? 0;
      if (level > mine || (level === mine && placed(other) < placed(region))) return true;
    }
  }
  return false;
}

/** A creature moved into or within the area (Spike Growth) */
export const AREA_MOVED = AREA_EVENTS.moved;

/** The area's event for a creature in it; `turn` ("round.turn") the turn a turn event belongs to; `data` the event's own fields */
/** Raises the area's event for the creature; true when a rule aborted it (a move into or out of the area: it goes back) */
export async function raiseAreaEvent(area: AreaBehaviour, token: TokenDocument.Implementation, trigger: string, turn?: string, data?: Record<string, unknown>): Promise<boolean> {
  // A turn event judged as the turn began or ended: acted on now
  const key = turn ? judgedKey(area, token, trigger, turn) : undefined;
  if (key && judged.has(key)) {
    const kept = judged.get(key);
    judged.delete(key);
    await kept?.run();
    return false;
  }
  const made = areaEvent(area, token, trigger, turn, data);
  if (!made) return false;
  if (collectEntries(made.eventId, made.context).length) await runEvent(made.eventId, made.context);
  const stop = made.stopped();
  // An effect given on entry to those the area's condition lets in goes as they leave, said or not
  // (a move a rule turned back: an aborted exit keeps them, an aborted entry gives none)
  if (area.ownEffects && (trigger === "exit" ? !stop : trigger === "entry" && stop)) for (const effect of enteredEffects(made.activity)) if (effect.uuid) await area._removeEffect(token, effect.uuid);
  return stop;
}

/** The area's event for the creature, as the rules take it: none when the area has no say (no activity, a stronger same-named area) */
function areaEvent(area: AreaBehaviour, token: TokenDocument.Implementation, trigger: string, turn?: string, data?: Record<string, unknown>) {
  const eventId = AREA_EVENTS[trigger as AreaTrigger];
  const activity = areaActivity(area);
  const actor = (area.sourceActorUuid ? fromActorUuid(area.sourceActorUuid) : null) ?? (activity as { actor?: Actor.Implementation } | undefined)?.actor;
  if (!eventId || !activity || !actor || !token.actor) return undefined;
  if (trigger !== "exit" && outranked(area, activity, token)) return undefined;
  let stop = false;
  const event = { ...data, region: area.region?.uuid, spellLevel: area.castLevel ?? 0, choices: area.choices ?? {},
    ...(data?.moved ? { cancel: () => { stop = true; } } : {}) };
  running.set(event, { area, turn });
  // The area's placer does it to the creature in it
  const context: EventContext = { actor, activity, item: itemOf(activity), source: actor, target: token, event };
  return { eventId, activity, context, stopped: () => stop };
}

const areaOf = (run: ActionRun) => run.context.event ? running.get(run.context.event) : undefined;

/*
 * A turn's start and end are a moment: an area's rules for the creature whose turn it is are judged then, on midi's
 * turn event, before that creature's own rules run, and act when core raises the area's turn event. Kept by area,
 * creature and turn; null: the area's filters or rules said no. Not judged (a re-sorted turn order, another GM's
 * client): judged as core raises it.
 */
const judged = new Map<string, JudgedEvent | null>();
const judgedKey = (area: AreaBehaviour, token: TokenDocument.Implementation, trigger: string, turn: string) => `${area.region?.uuid}|${area.activityUuid}|${token.uuid}|${trigger}|${turn}`;

/** Whether the area's turn event for the creature was judged as the turn began or ended */
export const areaTurnJudged = (area: AreaBehaviour, token: TokenDocument.Implementation, trigger: string, turn: string) => judged.has(judgedKey(area, token, trigger, turn));

async function judgeAreaTurns(token: TokenDocument.Implementation | null | undefined, trigger: "turnStart" | "turnEnd", turn: string): Promise<void> {
  // What an earlier turn left unclaimed is given up
  for (const [key, kept] of judged) if (!key.endsWith(`|${turn}`)) { kept?.discard(); judged.delete(key); }
  for (const region of token?.regions ?? []) for (const behavior of region.behaviors) {
    if (behavior.type !== `${MODULE_ID}.regionActivity` || behavior.disabled) continue;
    const area = behavior.system as unknown as AreaBehaviour & { engine?: boolean };
    if (!area.engine || !token?.actor) continue;
    const made = area._affects?.(token) ? areaEvent(area, token, trigger, turn) : undefined;
    judged.set(judgedKey(area, token, trigger, turn), made && collectEntries(made.eventId, made.context).length ? await judgeEvent(made.eventId, made.context) : null);
  }
}

/** The item a found entry is on */
function foundItem(f: FoundEntry): Item.Implementation | undefined {
  const document = f.document as { item?: Item.Implementation };
  return f.document instanceof Item ? f.document : document.item;
}

/** `use` at an area's event: the area's use of the activity on the creature. False: not an area's event (the action's usual handler runs) */
export async function areaUseAction(run: ActionRun): Promise<boolean> {
  const state = areaOf(run);
  const token = run.context.target;
  if (!state || !token) return false;
  // "this": the rule's own activity, else the one that placed the area
  const spec = readUse(run, run.found.home === "activity" ? run.found.document as unknown as Activity : run.context.activity);
  const activity = spec?.activity;
  const uuid = (activity as Named | undefined)?.uuid;
  if (!uuid) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: no activity ${String(run.action.activity)}`);
    return true;
  }
  if (spec?.condition && !(await evalCondition(spec.condition, run.conditionData, { async: true, errorReturn: false }))) return true;
  // `place: "area"`: the activity's template placed at the area's centre; "target": an activity with an area of its own
  // centred on the creature (a targeted one is used on it in any case)
  const hasArea = !!(activity as { target?: { template?: { type?: string } } }).target?.template?.type;
  const at = spec?.templateAt && state.area.region ? regionShapeOrigin(state.area.region)
    : spec?.place === "target" && hasArea ? pointOf(token) : undefined;
  await state.area._useActivity(token, uuid, state.turn, at ?? undefined);
  return true;
}

/** `effect` at an area's event, of one of the item's effects on the creature: applied or removed as the area's. False: the action's usual handler runs */
export async function areaEffectAction(run: ActionRun): Promise<boolean> {
  const state = areaOf(run);
  const token = run.context.target;
  const { action } = run;
  if (!state || !token || !toCreature(action) || (action.mode !== "apply" && action.mode !== "remove")) return false;
  const effect = effectOf(foundItem(run.found), action.what, run.found.entry.settings);
  const uuid = effect?.uuid;
  if (!effect || !uuid) return false;
  // dnd5e's apply-effect behaviour gives and takes the effects of entry when nothing else limits whom
  const activity = areaActivity(state.area);
  const dnd5es = !state.area.ownEffects && !!activity && enteredEffects(activity).includes(effect);
  if (dnd5es && ((action.mode === "apply" && run.eventId === AREA_EVENTS.entry && !!plainApply(run.found.entry, action, foundItem(run.found)))
    || (action.mode === "remove" && run.eventId === AREA_EVENTS.exit))) return true;
  if (action.mode === "apply") await state.area._applyEffect(token, uuid);
  else await state.area._removeEffect(token, uuid);
  return true;
}

/** An activity's area rules in their first form, as entries (while its area behaviour is on) */
function regionRuleEntries(activity: Activity): Entry[] {
  const settings = (activity as { regionBehavior?: { enabled?: boolean, rules?: RegionRule[] } }).regionBehavior;
  return settings?.enabled ? regionRulesAsEntries(settings.rules) : [];
}

type RuledActivity = Activity & { regionBehavior?: { enabled?: boolean, rules?: RegionRule[] }, update(data: object): Promise<unknown> };

/** How many of the activity's area rules are still in their first form */
export function regionRuleCount(activity: Activity): number {
  return regionRulesAsEntries((activity as RuledActivity).regionBehavior?.rules).length;
}

/** The activity's area rules in their first form written as its own rules (ids `area-<n>`); how many */
export async function convertRegionRules(activity: Activity): Promise<number> {
  const ruled = activity as RuledActivity;
  const converted = regionRulesAsEntries(ruled.regionBehavior?.rules);
  if (!converted.length) return 0;
  const stored: unknown = activityEntries(ruled);
  const own = (Array.isArray(stored) ? foundry.utils.deepClone(stored) : []) as { id?: string }[];
  const taken = new Set(own.map(entry => entry.id));
  let n = 0;
  for (const entry of converted) {
    do { n += 1; } while (taken.has(`area-${n}`));
    own.push({ ...entry, id: `area-${n}` });
  }
  await ruled.update({ [ENTRIES_PATH]: own, "regionBehavior.rules": [] });
  return converted.length;
}

export { isAreaEvent };

/*
 * `area.ended`: an area an activity placed is gone (deleted by hand, with the spell or concentration that held it, or
 * expired). Raised once, on the active GM, for the rules of that activity and of its item, whatever the area's
 * behaviour: `event.area` is its creatures as it ended (midi's area targeting), its centre, elevation and counts.
 */
export const AREA_ENDED = "area.ended";

/** What an ended area gives its rules (`event.area`) and a `use` with `to: "area"` */
export interface AreaSnapshot { tokens: TokenDocument.Implementation[], center?: { x: number, y: number }, elevation: number, counts: Record<string, number> }

const onEnded = (entry: Entry) => [entry.on].flat().includes(AREA_ENDED);

/** The rules of the activity that placed the area and of its item, for `area.ended` */
function endedEntries(context: EventContext): FoundEntry[] {
  const activity = context.activity;
  const item = activity ? itemOf(activity) : undefined;
  if (!activity || !item) return [];
  const id = (activity as Named).id;
  return allItemEntries(item).filter(f => onEnded(f.entry) && (f.home === "activity" ? (f.document as Named).id === id : f.home === "item" && f.document instanceof Item));
}

/** A use's line to a target crosses the area: the area's rules answer the target's cover from it (Wind Wall) */
export const AREA_COVER = "area.cover";

const onCover = (entry: Entry) => [entry.on].flat().includes(AREA_COVER);

/** The rules of the activity that placed the area and of its item, for `area.cover` */
function coverEntries(context: EventContext): FoundEntry[] {
  const activity = context.activity;
  const item = activity ? itemOf(activity) : undefined;
  if (!activity || !item) return [];
  const id = (activity as Named).id;
  return allItemEntries(item).filter(f => onCover(f.entry) && (f.home === "activity" ? (f.document as Named).id === id : f.home === "item" && f.document instanceof Item));
}

/**
 * The use's targets whose line from the user crosses an area with `area.cover` rules: those rules run for each, the
 * use as the use and the target as `target`, so a `cover` action gives the target cover from this use
 */
export async function raiseAreaCover(workflow: Workflow): Promise<void> {
  const from = workflow.token?.document ?? tokenFor(workflow.actor);
  const scene = from?.parent;
  const targets = workflow.targets?.documents ?? [];
  if (!from || !scene || !targets.length) return;
  for (const region of scene.regions) {
    const activity = areaActivity({ region });
    const actor = (activity as { actor?: Actor.Implementation } | undefined)?.actor;
    if (!activity || !actor) continue;
    const base: EventContext = { actor, activity, item: itemOf(activity), workflow };
    if (!coverEntries(base).length) continue;
    for (const target of targets) {
      if (target === from || !crossesArea(region, pointOf(from), pointOf(target))) continue;
      await runEvent(AREA_COVER, { ...base, target, event: { region: region.uuid } });
    }
  }
}

/** The counts kept on an area (a rule's `state` with `where: "area"`) */
export function areaCounts(region: RegionDocument.Implementation | null | undefined): Record<string, number> {
  const state: unknown = region ? foundry.utils.getProperty(region, `flags.${MODULE_ID}.areaState`) : undefined;
  return state && typeof state === "object" ? { ...(state as Record<string, number>) } : {};
}

/** The creatures in an area: midi's area targeting from the placing creature's token */
function areaTokens(region: RegionDocument.Implementation, actor: Actor.Implementation | undefined): TokenDocument.Implementation[] {
  return computeTargetsFromTemplates([region], tokenFor(actor)).map(token => token.document);
}

/** An area as its rules read it: its creatures, centre, elevation and counts */
export function areaSnapshot(region: RegionDocument.Implementation, actor: Actor.Implementation | undefined): AreaSnapshot {
  return { tokens: areaTokens(region, actor), center: regionShapeOrigin(region), elevation: region.elevation?.bottom ?? 0, counts: areaCounts(region) };
}

async function areaEnded(region: RegionDocument.Implementation, options: { undo?: boolean } | undefined): Promise<void> {
  if (!preferredActiveGM()?.isSelf || options?.undo) return;
  const activity = areaActivity({ region });
  const actor = (activity as { actor?: Actor.Implementation } | undefined)?.actor;
  if (!activity || !actor) return;
  const context: EventContext = { actor, activity, item: itemOf(activity), source: actor };
  if (!endedEntries(context).length) return;
  context.event = { region: region.uuid, area: areaSnapshot(region, actor), choices: region.getFlag(MODULE_ID, "choices") ?? {} };
  await runEvent(AREA_ENDED, context);
}

/** The regions an effect's rule keeps its area counts on: the areas its applying activity placed, on its bearer's scene */
function effectAreas(effect: ActiveEffect.Implementation): RegionDocument.Implementation[] {
  const activity = applyingActivity(effect) as Named | undefined;
  const bearer = effect.parent instanceof Actor ? effect.parent : undefined;
  const scene = tokenFor(bearer)?.parent ?? canvas?.scene;
  if (!activity?.uuid || !scene) return [];
  return scene.regions.filter(region => foundry.utils.getProperty(region, "flags.dnd5e.activity") === activity.uuid);
}

/** The areas a rule's `state` with `where: "area"` keeps its counts on: the event's area, else its effect's */
export function stateAreas(run: ActionRun): RegionDocument.Implementation[] {
  const uuid = run.context.event?.region;
  if (typeof uuid === "string") {
    const region = fromUuidSync(uuid, { strict: false });
    return region instanceof RegionDocument ? [region] : [];
  }
  return run.found.document instanceof ActiveEffect ? effectAreas(run.found.document) : [];
}

/** Counts kept on an area (only numbers, in midi's own flag), by the GM when this user can't */
export async function setAreaCounts(region: RegionDocument.Implementation, counts: Record<string, number>): Promise<void> {
  await updateDocument(region, { [`flags.${MODULE_ID}.areaState`]: counts });
}

export function registerAreaEvents() {
  // Before the creature's own rules at its turn (priority 100)
  for (const trigger of ["turnStart", "turnEnd"] as const)
    onTurnEvent(trigger, "midi-qol.areas.judge", ({ token, round, turn }) => judgeAreaTurns(token, trigger, `${round}.${turn}`), { priority: 110 });
  registerEvent(AREA_EVENTS.entry, { label: "A creature enters the area the activity placed (the caster the source, the creature the target)" });
  registerEvent(AREA_EVENTS.exit, { label: "A creature leaves the area the activity placed" });
  registerEvent(AREA_EVENTS.turnStart, { label: "A creature starts its turn in the area the activity placed" });
  registerEvent(AREA_EVENTS.turnEnd, { label: "A creature ends its turn in the area the activity placed" });
  registerEvent(AREA_EVENTS.moved, { label: "A creature moves into or within the area the activity placed (event.travelled: feet inside)" });
  registerEvent(AREA_ENDED, { label: "The area the activity placed ends", collect: endedEntries });
  registerEvent(AREA_COVER, { label: "A use's line to a target crosses the area the activity placed: the target's cover from that use", collect: coverEntries });
  Hooks.on("deleteRegion", (region, options) => void areaEnded(region as RegionDocument.Implementation, options as { undo?: boolean }).catch(err => console.warn("midi-qol | area.ended", err)));
  registerActivityEntryReader("midi-qol.regionRules", regionRuleEntries);
  // An effect an area gives (dnd5e's apply-effect behaviour, its origin) carries the cast's choices, as midi's own do
  Hooks.on("preCreateActiveEffect", effect => {
    const origin = typeof effect.origin === "string" && effect.origin.includes(".RegionBehavior.") ? fromUuidSync(effect.origin) : null;
    const choices = origin instanceof RegionBehavior ? origin.parent?.getFlag(MODULE_ID, "choices") : undefined;
    if (choices && typeof choices === "object" && Object.keys(choices).length && !effect.getFlag(MODULE_ID, "choices"))
      effect.updateSource({ flags: { [MODULE_ID]: { choices } } });
  });
}
