import type { Activity } from "../../../globals.js";
import { Registry } from "../../api/registry.js";
import { completeActivityUse, expireEffects, getAppliedEffects, measurePointDistance } from "../../utils.js";
import { configSettings } from "../../settings.js";
import { getDistance } from "../distance/service.js";
import { budget, isTracked, spend, type BudgetKindId } from "../economy/ledger.js";
import { meleeReach } from "../economy/reach.js";
import { tokenFor, combatOfToken } from "../../lib/tokenResolver.js";
import { seesPoints, type ScenePoint } from "../perception/service.js";
import { defineService, reportServiceProblem } from "../../api/services.js";
import { defineObjectSurface, objectAccess } from "./objectSurface.js";
import { economyPolicy } from "../economy/issues.js";
import { registerCostContributor } from "../economy/cost.js";
import { collectEntries, runEvent, type EventContext } from "../../lib/entries/engine.js";
import { confirmUse } from "../../activities/useChecks.js";
import type { Workflow } from "../../Workflow.js";

/*
 * Interactions: Hide, Search, Help, Stabilize, Grapple / Shove, Escape, doors. midi's own are registered as a module's:
 *
 *   MidiQOL.interactions.register("my-module.peek", {
 *     label: "Peek", icon: "fa-solid fa-eye", targets: "door", range: 5, cost: { action: 1 },
 *     available: ({ subject, target }) => target.ds === CONST.WALL_DOOR_STATES.LOCKED ? undefined : "only a locked door",
 *     run: async ({ subject, target }) => { ... }
 *   });
 *
 * `available` gives the reason it can't be done now; the registry adds the common ones (wrong target kind, out of
 * range, cost not affordable). `run` does it, or `activity` names an activity used against the target (that use
 * charges its own cost); a `run` interaction's cost is spent here. Costs apply only in a running combat.
 */

/** midi's kinds, and those a module registers (registerTargetKind) */
export type InteractionTargetKind = "self" | "creature" | "door" | "wall" | (string & {});
/** What an interaction acts on: a placeable, or an item the creature carries (a container, by a module's target kind) */
export type InteractionTarget = TokenDocument.Implementation | WallDocument.Implementation | TileDocument.Implementation | RegionDocument.Implementation | Item.Implementation;
/**
 * What an interaction costs this turn: the ledger's kinds, and `object`: the free object interaction (the turn window's
 * objectInteraction counter, with the Doors and object interactions setting), or the action once it is used (2024:
 * the Utilize action)
 */
export type InteractionCost = Partial<Record<BudgetKindId | "object", number>>;

const objectUsed = (actor: Actor.Implementation) => !!budget(actor, "action").counters.objectInteraction;
const trackObjects = () => configSettings.objectInteractions === true;

export interface InteractionContext {
  id: string;
  /** The creature acting */
  subject: TokenDocument.Implementation;
  /** What it acts on: a creature's token, a door (wall), a module's kind of placeable, or none for self */
  target?: InteractionTarget;
  targetKind: InteractionTargetKind;
  /** Free data from the caller (a choice already made; `event`, the click that started it) */
  options: Record<string, unknown>;
}

/** The click that started the interaction: its Shift, Alt and Ctrl decide a roll's dialog and mode, as on a sheet */
export const interactionEvent = (context: InteractionContext): Event | undefined =>
  context.options.event instanceof Event ? context.options.event : undefined;

export interface InteractionDefinition {
  label: string;
  icon?: string;
  img?: string;
  /** A tooltip */
  hint?: string;
  targets: InteractionTargetKind | readonly InteractionTargetKind[];
  /** Feet from the subject to a creature or a door; "reach": the subject's melee reach. None: any distance. The GM's
   * row for the interaction (the Interactions tab) overrides it. */
  range?: number | "reach";
  /** The subject must be able to see the target (walls, darkness, its senses: the perception service). Default true
   * for an interaction with a target, false for one on itself; the GM's row overrides it. */
  sight?: boolean;
  /** Interactions doing one thing to different kinds of object (a door's, a chest's Pick the lock) share a reach rule:
   * one row on the Interactions tab (labelled `label`, a lang key), stored under `id` */
  reachGroup?: { id: string, label: string };
  /** Whether the GM sets its range and sight on the Interactions tab. Default: when it acts on a target (one on oneself
   * is never measured). False when something else decides: an activity's own range, a range the rules fix. */
  reachSetting?: boolean;
  /** What doing it costs this turn (in a running combat); a function when it depends on what is done (decided before it runs) */
  cost?: InteractionCost | ((context: InteractionContext) => InteractionCost);
  /** The reason it can't be done now (a string), or nothing when it can */
  available?(context: InteractionContext): string | undefined | null | false | void;
  /** Whether it is offered at all here (Escape only to a grappled creature); default: always */
  relevant?(context: InteractionContext): boolean;
  /** An action item's activity used against the target (its use charges its own cost); false: the choice was cancelled */
  activity?(context: InteractionContext): Activity | undefined | null | false | Promise<Activity | undefined | null | false>;
  run?(context: InteractionContext): Promise<unknown> | unknown;
  /** Listing order (higher first) */
  priority?: number;
  /**
   * Several offers of this interaction on one target, each its own label (an object's "Pull the lever", "Examine"):
   * offered as `<id>#<variant id>`; cost, available and run see the chosen one as `options.variant`
   */
  variants?(context: InteractionContext): readonly InteractionVariant[];
}

/** One of an interaction's offers on a target */
export interface InteractionVariant {
  id: string;
  label: string;
  icon?: string;
  img?: string;
  hint?: string;
}

const VARIANT = "#";

export interface InteractionOffer {
  id: string;
  label: string;
  icon?: string;
  img?: string;
  hint?: string;
  /** Why it can't be done now; absent: it can */
  reason?: string;
}

const interactions = new Registry<InteractionDefinition>();

/** The Interactions setting (midi's and other modules' interactions alike) */
const interactionsEnabled = () => configSettings.interactions !== false;

export function registerInteraction(id: string, definition: InteractionDefinition): () => void {
  interactions.set(id, definition, { priority: definition.priority });
  return () => { interactions.delete(id); };
}

export function unregisterInteraction(id: string): boolean {
  return interactions.delete(id);
}

/*
 * Providers: another way of carrying an action out (the creature's own Hide item, another module's window). Any
 * module may add one to any action, midi's or another module's; the GM chooses per action (the Interactions tab's
 * table; the world setting interactionProviders, action id -> provider id). None chosen, or the chosen one not
 * applying here: the action's own `run`.
 *
 *   MidiQOL.interactions.providers.register("midi-qol.hide", "my-module.hide", {
 *     label: "My Module", applies: ({ subject }) => ..., perform: async ({ subject }) => { ... } });
 */
export interface ActionProvider {
  /** Its name in the GM's choice (a lang key, or text) */
  label: string;
  /** Whether it can carry the action out here (its module active, the creature has what it needs); default: it can */
  applies?(context: InteractionContext): boolean;
  /** Carries the action out; false: nothing was done (cancelled) */
  perform(context: InteractionContext): Promise<unknown> | unknown;
  /** It charges what it costs itself (an item's use): the action's cost is neither checked nor spent */
  chargesCost?: boolean;
}

const providers = new Map<string, Map<string, ActionProvider>>();
const PROVIDER_SETTING = "interactionProviders";

export function registerActionProvider(actionId: string, providerId: string, provider: ActionProvider): () => void {
  if (!providers.has(actionId)) providers.set(actionId, new Map());
  providers.get(actionId)!.set(providerId, provider);
  return () => { providers.get(actionId)?.delete(providerId); };
}

/** The GM's choices: action id -> provider id */
export function storedProviders(): Record<string, string> {
  try { return (game.settings?.get("midi-qol", PROVIDER_SETTING as never) as unknown as Record<string, string>) ?? {}; }
  catch { return {}; }
}

/** An action's providers, and the one the GM chose (none: its own way) */
export function actionProviders(actionId: string): { id: string, label: string, chosen: boolean }[] {
  const chosen = storedProviders()[actionId];
  return [...providers.get(actionId) ?? []].map(([id, provider]) => ({ id, label: label(provider.label), chosen: id === chosen }));
}

export async function setActionProvider(actionId: string, providerId: string | null): Promise<void> {
  const all = { ...storedProviders() };
  if (providerId) all[actionId] = providerId;
  else delete all[actionId];
  await game.settings?.set("midi-qol", PROVIDER_SETTING as never, all as never);
}

/** The provider carrying the action out here: the GM's choice, when it is registered and applies */
function providerFor(context: InteractionContext): ActionProvider | undefined {
  const provider = providers.get(context.id)?.get(storedProviders()[context.id] ?? "");
  try { return provider && (provider.applies?.(context) ?? true) ? provider : undefined; }
  catch (err) { console.warn(`midi-qol | interaction ${context.id}: its provider's applies failed`, err); return undefined; }
}

/** An action already paid for (a rule's `act`: the feature's own activity cost what it costs): nothing more is charged or asked */
const paid = (context: InteractionContext) => context.options.paid === true;

/** The provider that uses the creature's own item for an action (midi registers it for Hide and Search) */
export const ITEM_PROVIDER = "midi-qol.item";

/** The check activities of the creature's item with this identifier (an action item: Hide, Search), in the item's order */
export function ownChecks(actor: Actor.Implementation | null | undefined, identifier: string): Activity[] {
  const item = actor?.items.find(i => (i.system as { identifier?: string }).identifier === identifier);
  return [...((item?.system as { activities?: Iterable<Activity> } | undefined)?.activities ?? [])].filter(activity => activity.type === "check");
}

/**
 * An activity used to carry an action out (a provider's: the creature's own item): the use is marked with the action,
 * so the item's own hide or search rule leaves the result to the action
 * @returns the use's workflow, or nothing when it was not completed
 */
export async function useForAction(context: InteractionContext, activity: Activity): Promise<Workflow | undefined> {
  const { target } = context;
  const targetUuids = target instanceof TokenDocument && target.uuid ? [target.uuid] : [];
  const event = interactionEvent(context);
  const workflow = await completeActivityUse(activity, { ...(event ? { event } : {}), midiOptions: { targetUuids, workflowOptions: { targetConfirmation: "none", genericAction: context.id, ...(paid(context) ? { costPaid: true } : {}) } } }, {}, {});
  return workflow && !workflow.aborted ? workflow : undefined;
}

type TargetRef = InteractionTarget | Token.Implementation | foundry.canvas.placeables.PlaceableObject.Any | null | undefined;

/**
 * A kind of thing an interaction can act on. midi registers creature, door and wall; a module registers its own (a
 * chest tile, a trap region, an item pile token), asked first by priority, so a pile's token is a pile, not a creature.
 *   MidiQOL.interactions.registerTargetKind("my-module.chest", { claim: ref => isChest(ref) ? ref : undefined, priority: 10 });
 */
export interface TargetKindDefinition {
  /** The document this kind acts on when the reference (a placeable or its document) is one of its kind; else undefined */
  claim(ref: unknown, subject: TokenDocument.Implementation): InteractionTarget | undefined;
  /** Where the target is, for range and sight; default: its centre */
  points?(target: InteractionTarget, subject: TokenDocument.Implementation): ScenePoint[];
  /** Feet from the subject; default: to the nearest of its points */
  distance?(subject: TokenDocument.Implementation, target: InteractionTarget): number;
  /** Its name in the reasons ("only a door"): a lang key */
  label?: string;
  priority?: number;
}

const targetKinds = new Registry<TargetKindDefinition>();

export function registerTargetKind(id: string, definition: TargetKindDefinition): () => void {
  targetKinds.set(id, definition, { priority: definition.priority });
  return () => { targetKinds.delete(id); };
}

const documentOf = (ref: unknown): unknown => ref instanceof foundry.canvas.placeables.PlaceableObject ? ref.document : ref;

function targetOf(subject: TokenDocument.Implementation, ref: TargetRef): { target?: InteractionTarget, kind: InteractionTargetKind } {
  if (!ref) return { kind: "self" };
  for (const { id, value: kind } of targetKinds.entries()) {
    let target: InteractionTarget | undefined;
    try { target = kind.claim(documentOf(ref), subject); }
    catch (err) { reportServiceProblem("interactions", id, "claim() failed", err); continue; }
    if (target) return target === subject ? { kind: "self" } : { target, kind: id };
  }
  return { kind: "self" };
}

const centreOf = (subject: TokenDocument.Implementation): ScenePoint => {
  const size = subject.parent?.grid.size ?? canvas!.grid!.size;
  return { x: subject._source.x + (subject.width * size) / 2, y: subject._source.y + (subject.height * size) / 2, elevation: subject.elevation };
};

/** A wall's midpoint, moved a little towards the subject: the wall itself would block a sight ray ending on it */
const wallMid = (wall: WallDocument.Implementation, subject: TokenDocument.Implementation): ScenePoint => {
  const [x0, y0, x1, y1] = wall.c;
  const mid = { x: (x0 + x1) / 2, y: (y0 + y1) / 2 };
  const from = centreOf(subject);
  const dx = from.x - mid.x, dy = from.y - mid.y, len = Math.hypot(dx, dy);
  const step = len > 0 ? Math.min(2, len) / len : 0;
  return { x: mid.x + dx * step, y: mid.y + dy * step, elevation: subject.elevation };
};

function defaultPoints(target: InteractionTarget, subject: TokenDocument.Implementation): ScenePoint[] {
  if (target instanceof WallDocument) return [wallMid(target as WallDocument.Implementation, subject)];
  const object = (target as { object?: { center?: { x: number, y: number } } }).object;
  if (object?.center) return [{ ...object.center, elevation: (target as { elevation?: number }).elevation ?? subject.elevation }];
  return [];
}

function kindPoints(kind: InteractionTargetKind, target: InteractionTarget, subject: TokenDocument.Implementation): ScenePoint[] {
  const definition = targetKinds.get(kind)?.value;
  try { return definition?.points?.(target, subject) ?? defaultPoints(target, subject); }
  catch (err) { reportServiceProblem("interactions", kind, "points() failed", err); return defaultPoints(target, subject); }
}

const measure = (from: ScenePoint, to: ScenePoint) => measurePointDistance(from, to);

/** Feet from the subject to the target: the kind's measure, else to the nearest of its points */
function distanceTo(subject: TokenDocument.Implementation, target: InteractionTarget, kind: InteractionTargetKind): number {
  const definition = targetKinds.get(kind)?.value;
  if (definition?.distance) return definition.distance(subject, target);
  const points = kindPoints(kind, target, subject);
  if (!points.length) return -1;
  const from = centreOf(subject);
  return Math.min(...points.map(point => measure(from, point)));
}

function registerMidiTargetKinds() {
  registerTargetKind("door", { label: "midi-qol.Interactions.Target.door", priority: 0,
    claim: ref => ref instanceof WallDocument && ((ref as WallDocument.Implementation).door ?? 0) > 0 ? ref as WallDocument.Implementation : undefined });
  registerTargetKind("wall", { label: "midi-qol.Interactions.Target.wall", priority: -1,
    claim: ref => ref instanceof WallDocument ? ref as WallDocument.Implementation : undefined });
  registerTargetKind("tile", { label: "midi-qol.Interactions.Target.tile", priority: -2,
    claim: ref => ref instanceof TileDocument ? ref as TileDocument.Implementation : undefined });
  // Any other placeable (a drawing, light, sound, note, region): measured to its centre
  registerTargetKind("placeable", { label: "midi-qol.Interactions.Target.placeable", priority: -20,
    claim: ref => ref instanceof foundry.abstract.Document && !(ref instanceof TokenDocument) && ref.parent instanceof Scene ? ref as unknown as InteractionTarget : undefined });
  // Last: any token another kind didn't take
  registerTargetKind("creature", { label: "midi-qol.Interactions.Target.creature", priority: -10,
    claim: ref => ref instanceof TokenDocument ? tokenFor(ref as TokenDocument.Implementation) : undefined,
    points: target => {
      const token = target as TokenDocument.Implementation;
      const elevation = token.elevation ?? 0;
      return (token.getVisibilityTestPoints?.() ?? []).map(p => ({ x: p.x, y: p.y, elevation: p.elevation ?? elevation }));
    },
    distance: (subject, target) => getDistance(subject, target as TokenDocument.Implementation, { wallsBlock: false }) });
}

/*
 * Reach: the range and sight rule every interaction is held to (interactionReach service, single). The GM's rows
 * (world setting interactionReach, keyed by interaction id) override the definition's default.
 */
export type ReachRange = number | "reach" | "any";
export interface InteractionReachRule { range: ReachRange, sight: boolean }
export interface ReachQuery {
  id: string;
  subject: TokenDocument.Implementation;
  target: InteractionTarget;
  kind: InteractionTargetKind;
  rule: InteractionReachRule;
  points: ScenePoint[];
  /** Feet, from the kind's measure */
  distance: number;
}
export interface InteractionReachProvider {
  /** Why the subject can't reach the target for this interaction, or nothing when it can */
  reason(query: ReachQuery): string | undefined;
}

declare module "../../api/services.js" {
  interface MidiServices { interactionReach: InteractionReachProvider }
}

const REACH_SETTING = "interactionReach";

/** The GM's rows: interaction id -> { range, sight } */
export function storedReach(): Record<string, Partial<InteractionReachRule>> {
  try { return (game.settings?.get("midi-qol", REACH_SETTING as never) as unknown as Record<string, Partial<InteractionReachRule>>) ?? {}; }
  catch { return {}; }
}

/**
 * An interaction's rule as its definition gives it
 * @param id the interaction's id
 */
export function defaultReachRule(id: string): InteractionReachRule {
  const definition = interactions.get(id)?.value;
  const kinds = definition ? [definition.targets].flat() : [];
  return { range: definition?.range ?? "any", sight: definition?.sight ?? kinds.some(kind => kind !== "self") };
}

/** Where an interaction's rule is stored: its reach group, else its own id */
export function reachKey(id: string): string {
  return interactions.get(id)?.value.reachGroup?.id ?? id;
}

/**
 * An interaction's rule: the GM's row (its group's), else the definition's default
 * @param id the interaction's id
 */
export function reachRule(id: string): InteractionReachRule {
  return { ...defaultReachRule(id), ...storedReach()[reachKey(id)] };
}

/** The Interactions tab's rows: one per reach group or ungrouped interaction, its rule and default (its first member's) */
export function reachRows(): { id: string, label: string, targets: InteractionTargetKind[], rule: InteractionReachRule, fallback: InteractionReachRule }[] {
  const rows = new Map<string, { id: string, label: string, targets: InteractionTargetKind[], rule: InteractionReachRule, fallback: InteractionReachRule }>();
  for (const { id, value } of interactions.entries()) {
    if (!(value.reachSetting ?? [value.targets].flat().some(kind => kind !== "self"))) continue;
    const key = reachKey(id);
    if (!rows.has(key)) rows.set(key, { id: key, label: label(value.reachGroup?.label ?? value.label), targets: [value.targets].flat(), rule: reachRule(id), fallback: defaultReachRule(id) });
  }
  return [...rows.values()];
}

/**
 * The settings panel's choices: a field for each action that can be carried out in more than its own way (whoever
 * registered the action or the providers), blank for built in
 */
export function providerChoices(): { id: string, field: foundry.data.fields.DataField.Any, value: string }[] {
  const stored = storedProviders();
  return interactions.entries().flatMap(({ id, value }) => {
    const list = actionProviders(id);
    if (!list.length) return [];
    return [{ id, value: stored[id] ?? "", field: new foundry.data.fields.StringField({ label: label(value.label), required: false, blank: true,
      choices: Object.fromEntries(list.map(provider => [provider.id, provider.label])) }) }];
  });
}

export async function setReachRule(id: string, rule: Partial<InteractionReachRule> | null): Promise<void> {
  const all = { ...storedReach() };
  const key = reachKey(id);
  if (rule) all[key] = { ...all[key], ...rule };
  else delete all[key];
  await game.settings?.set("midi-qol", REACH_SETTING as never, all as never);
}

const midiReach: InteractionReachProvider = {
  reason({ subject, rule, points, distance }) {
    if (rule.range !== "any") {
      const feet = rule.range === "reach" ? meleeReach(subject.actor) : rule.range;
      if (distance < 0 || distance > feet + 1e-6) return label("midi-qol.Interactions.Reason.range", { range: String(feet) });
    }
    if (rule.sight && !seesPoints(subject, points)) return label("midi-qol.Interactions.Reason.sight");
    return undefined;
  }
};

let reachService: ReturnType<typeof defineService<InteractionReachProvider>> | undefined;

/**
 * Whether the subject reaches the target under the interaction's rule (or the given one): the reason it doesn't
 * @param id the interaction's id
 * @param subject the token of the creature interacting
 * @param target what the interaction acts on
 * @param kind the target's kind (creature, door, wall, a module's own): how points and distance are measured
 * @param rule the range and sight rule checked (default: the interaction's)
 */
export function reachReason(id: string, subject: TokenDocument.Implementation, target: InteractionTarget, kind: InteractionTargetKind, rule: InteractionReachRule = reachRule(id)): string | undefined {
  const points = kindPoints(kind, target, subject);
  const query: ReachQuery = { id, subject, target, kind, rule, points, distance: distanceTo(subject, target, kind) };
  const provider = reachService?.get();
  try { return (provider ?? midiReach).reason(query); }
  catch (err) { reportServiceProblem("interactionReach", "active provider", "reason() failed; midi's is used", err); return midiReach.reason(query); }
}

/** The interaction's rule on this object: the object's own range (its access part) over the interaction's */
function ruleOn(id: string, target: InteractionTarget, kind: InteractionTargetKind): InteractionReachRule {
  const range = objectAccess(target, kind)?.range;
  return typeof range === "number" ? { ...reachRule(id), range } : reachRule(id);
}
/** An object only the GM may use */
const gmOnly = (target: InteractionTarget | undefined, kind: InteractionTargetKind) => !game.user?.isGM && !!objectAccess(target, kind)?.gmOnly;

export function registerInteractionBasics() {
  // A use made to carry out an action already paid for costs nothing
  registerCostContributor("midi-qol.actionPaid", ({ workflow }) => workflow?.workflowOptions.costPaid ? { action: 0, bonus: 0, reaction: 0 } : undefined, { priority: -100 });
  reachService = defineService<InteractionReachProvider>("interactionReach", { kind: "single",
    label: "midi-qol.Services.Name.interactionReach", description: "midi-qol.Services.About.interactionReach" });
  reachService.register("midi-qol", midiReach, { label: "midi-qol.EntryEditor.Automation.Source.midi", priority: 0 });
  game.settings?.register("midi-qol", REACH_SETTING as never, { scope: "world", config: false, type: Object, default: {} } as never);
  game.settings?.register("midi-qol", PROVIDER_SETTING as never, { scope: "world", config: false, type: Object, default: {} } as never);
  registerMidiTargetKinds();
  defineObjectSurface();
}

// The token's own combat, whichever is viewed (token.combatant only knows the viewed one)
const inCombat = (token: TokenDocument.Implementation) => !!combatOfToken(token);

const label = (key: string, data?: Record<string, string>) => (data ? game.i18n?.format(key, data) : game.i18n?.localize(key)) ?? key;

const costOf = (definition: InteractionDefinition, context: InteractionContext): InteractionCost =>
  (typeof definition.cost === "function" ? definition.cost(context) : definition.cost) ?? {};

/** The budget this use would overspend this turn, if any: its kind (an object interaction's is the action) and why */
function overBudget(definition: InteractionDefinition, context: InteractionContext): { kind: BudgetKindId, reason: string } | undefined {
  const { subject } = context;
  for (const [key, count] of Object.entries(costOf(definition, context)) as [BudgetKindId | "object", number][]) {
    if (!count || !subject.actor || !inCombat(subject)) continue;
    if (key === "object") {
      if (trackObjects() && objectUsed(subject.actor) && budget(subject.actor, "action").exhausted)
        return { kind: "action", reason: label("midi-qol.Interactions.Reason.object") };
      continue;
    }
    if (!isTracked(subject.actor, key)) continue;
    const state = budget(subject.actor, key);
    if (state.used + count > state.max) return { kind: key, reason: label("midi-qol.Interactions.Reason.cost", { kind: label(`midi-qol.Interactions.Cost.${key}`) }) };
  }
  return undefined;
}

/** The creature's effects that end when it takes an action (DAE's special durations), as a use ends them: an interaction has no use */
async function expireOnAction(actor: Actor.Implementation | null | undefined, cost: InteractionCost): Promise<void> {
  const ends = [cost.action || cost.object ? "Turn Action" : "", cost.bonus ? "Bonus Action" : "", cost.reaction ? "Reaction" : ""].filter(Boolean);
  if (!actor || !ends.length) return;
  const effects = getAppliedEffects(actor, { includeEnchantments: true })
    .filter(effect => (effect.flags?.dae?.specialDuration as string[] | undefined)?.some(special => special === "1Action" || ends.includes(special)));
  if (effects.length) await expireEffects(actor, effects, { "expiry-reason": `midi-qol:${ends}` });
}

const CONFIRM: Partial<Record<BudgetKindId, [string, string]>> = {
  action: ["midi-qol.EnforceActions.Name", "midi-qol.EnforceActions.Content"],
  bonus: ["midi-qol.EnforceBonusActions.Name", "midi-qol.EnforceBonusActions.Content"],
  reaction: ["midi-qol.EnforceReactions.Name", "midi-qol.EnforceReactions.Content"]
};

/** The common reasons, then the interaction's own. Overspending follows the Enforce settings as a use does: refused
 * only when enforced; warn asks when it runs (runInteraction); display only and off allow it */
function reasonFor(definition: InteractionDefinition, context: InteractionContext): string | undefined {
  const kinds = [definition.targets].flat();
  if (!kinds.includes(context.targetKind)) return label("midi-qol.Interactions.Reason.target", { kind: label(targetKinds.get(kinds[0])?.value.label ?? `midi-qol.Interactions.Target.${kinds[0]}`) });
  const { subject, target } = context;
  if (target) {
    const reach = reachReason(context.id, subject, target, context.targetKind, ruleOn(context.id, target, context.targetKind));
    if (reach) return reach;
  }
  const over = paid(context) || providerFor(context)?.chargesCost ? undefined : overBudget(definition, context);
  if (over && subject.actor && economyPolicy(subject.actor, over.kind) === "enforce") return over.reason;
  try {
    const own = definition.available?.(context);
    if (typeof own === "string" && own) return own;
  } catch (err) {
    console.warn(`midi-qol | interaction ${context.id}: available failed`, err);
    return label("midi-qol.Interactions.Reason.error");
  }
  return undefined;
}

function variantsOf(definition: InteractionDefinition, context: InteractionContext): readonly InteractionVariant[] {
  try { return definition.variants?.(context) ?? []; }
  catch (err) { reportServiceProblem("interactions", context.id, "variants() failed", err); return []; }
}

/** The interactions for this kind of target that apply here (none on an object only the GM may use), before reach and cost */
function relevantTo(subject: TokenDocument.Implementation, target: InteractionTarget | undefined, kind: InteractionTargetKind, options: Record<string, unknown>) {
  const out: { definition: InteractionDefinition, context: InteractionContext }[] = [];
  if (gmOnly(target, kind)) return out;
  for (const { id, value: definition } of interactions.entries()) {
    if (![definition.targets].flat().includes(kind)) continue;
    const context: InteractionContext = { id, subject, target, targetKind: kind, options };
    try { if (definition.relevant && !definition.relevant(context)) continue; }
    catch (err) { console.warn(`midi-qol | interaction ${id}: relevant failed`, err); continue; }
    out.push({ definition, context });
  }
  return out;
}

/**
 * Whether the subject has anything to do with the target at all (wherever it stands)
 * @param subjectRef the creature interacting: its token or token document
 * @param targetRef what it would act on: a document or its placeable
 */
export function hasInteractions(subjectRef: TargetRef, targetRef: TargetRef): boolean {
  if (!interactionsEnabled()) return false;
  const subject = tokenFor(subjectRef as TokenDocument.Implementation);
  if (!subject) return false;
  const { target, kind } = targetOf(subject, targetRef);
  return !!target && relevantTo(subject, target, kind, {}).length > 0;
}

/**
 * What the subject is offered against the target (none: itself): every interaction for that kind of target, with the reason it can't be done now
 * @param subjectRef the creature interacting: its token or token document
 * @param targetRef what it would act on: a document or its placeable; none: the subject itself
 * @param options passed to each interaction's definition in its context
 */
export function availableInteractions(subjectRef: TargetRef, targetRef?: TargetRef, options: Record<string, unknown> = {}): InteractionOffer[] {
  if (!interactionsEnabled()) return [];
  const subject = tokenFor(subjectRef as TokenDocument.Implementation);
  if (!subject) return [];
  const { target, kind } = targetOf(subject, targetRef);
  const offers: InteractionOffer[] = [];
  for (const { definition, context } of relevantTo(subject, target, kind, options)) {
    const id = context.id;
    if (definition.variants) {
      for (const variant of variantsOf(definition, context)) {
        const reason = reasonFor(definition, { ...context, options: { ...options, variant: variant.id } });
        offers.push({ id: `${id}${VARIANT}${variant.id}`, label: label(variant.label), icon: variant.icon ?? definition.icon, img: variant.img ?? definition.img,
          hint: variant.hint ? label(variant.hint) : undefined, ...(reason ? { reason } : {}) });
      }
      continue;
    }
    const reason = reasonFor(definition, context);
    offers.push({ id, label: label(definition.label), icon: definition.icon, img: definition.img, hint: definition.hint ? label(definition.hint) : undefined, ...(reason ? { reason } : {}) });
  }
  return offers;
}

export interface InteractionResult { done: boolean, reason?: string, result?: unknown }

/** The rule event `acts`: the creature took the action (its rules and those of creatures that watch it are asked) */
async function raiseActs(context: InteractionContext, provider?: string): Promise<void> {
  const { subject, target } = context;
  if (!subject.actor) return;
  const event: EventContext = { actor: subject.actor, source: subject, ...(target instanceof TokenDocument ? { target } : {}),
    event: { action: context.id, ...(provider ? { provider } : {}), ...(typeof context.options.variant === "string" ? { variant: context.options.variant } : {}) } };
  try { if (collectEntries("acts", event).length) await runEvent("acts", event); }
  catch (err) { console.error(`midi-qol | acts rules of ${subject.name}`, err); }
}

/**
 * Do an interaction: refused with its reason when it can't be done now
 * @param id the interaction's id, or a variant's offer id (`<id>#<variant>`)
 * @param subjectRef the creature interacting: its token or token document
 * @param targetRef what it acts on: a document or its placeable; none: the subject itself
 * @param options passed to the interaction's definition in its context; `paid: true`: already paid for (a rule's
 *   `act`), so it costs nothing more, whichever way it is carried out
 */
export async function runInteraction(id: string, subjectRef: TargetRef, targetRef?: TargetRef, options: Record<string, unknown> = {}): Promise<InteractionResult> {
  if (!interactionsEnabled()) return { done: false, reason: label("midi-qol.Interactions.Reason.off") };
  // A variant's offer (`<id>#<variant>`): the interaction, told which
  const split = !interactions.get(id) && id.includes(VARIANT) ? id.lastIndexOf(VARIANT) : -1;
  const baseId = split >= 0 ? id.slice(0, split) : id;
  if (split >= 0) options = { ...options, variant: id.slice(split + 1) };
  const entry = interactions.get(baseId);
  const subject = tokenFor(subjectRef as TokenDocument.Implementation);
  if (!entry || !subject) return { done: false, reason: label("midi-qol.Interactions.Reason.unknown") };
  const definition = entry.value;
  const { target, kind } = targetOf(subject, targetRef);
  const context: InteractionContext = { id: baseId, subject, target, targetKind: kind, options };
  if (definition.variants && !variantsOf(definition, context).some(v => v.id === options.variant))
    return { done: false, reason: label("midi-qol.Interactions.Reason.unknown") };
  const reason = gmOnly(target, kind) ? label("midi-qol.Interactions.Reason.unknown") : reasonFor(definition, context);
  if (reason) return { done: false, reason };
  const activity = await definition.activity?.(context);
  if (activity === false) return { done: false };
  if (activity) {
    const targetUuids = target instanceof TokenDocument && target.uuid ? [target.uuid] : [];
    const event = interactionEvent(context);
    const workflow = await completeActivityUse(activity, { ...(event ? { event } : {}), midiOptions: { targetUuids, workflowOptions: { targetConfirmation: "none", ...(paid(context) ? { costPaid: true } : {}) } } }, {}, {});
    const done = !!workflow && !(workflow as { aborted?: boolean }).aborted;
    if (done) await raiseActs(context);
    return { done, result: workflow };
  }
  // The way the GM chose for it, else its own
  const provider = providerFor(context);
  const providerId = provider ? storedProviders()[context.id] : undefined;
  if (provider?.chargesCost) {
    const result = await provider.perform(context);
    if (result === false) return { done: false };
    Hooks.callAll("midi-qol.interaction", { id, subject, target, result });
    await raiseActs(context, providerId);
    return { done: true, result };
  }
  const perform = provider ? provider.perform.bind(provider) : definition.run;
  if (!perform) return { done: false, reason: label("midi-qol.Interactions.Reason.unknown") };
  // An activity's use asks for itself (useChecks)
  const over = paid(context) ? undefined : overBudget(definition, context);
  const confirm = over && subject.actor && economyPolicy(subject.actor, over.kind) === "warn" ? CONFIRM[over.kind] : undefined;
  if (confirm && !(await confirmUse(subject.actor, ...confirm))) return { done: false };
  // Before it runs: what it changes may decide the cost
  const cost = paid(context) ? {} : costOf(definition, context);
  await expireOnAction(subject.actor, cost);
  const result = await perform(context);
  if (result === false) return { done: false };
  for (const [key, count] of Object.entries(cost) as [BudgetKindId | "object", number][]) {
    if (!count || !subject.actor || !inCombat(subject)) continue;
    if (key === "object") {
      if (!trackObjects()) continue;
      if (!objectUsed(subject.actor)) await spend(subject.actor, "action", { count: 0, counters: { objectInteraction: true } });
      else await spend(subject.actor, "action");
      continue;
    }
    if (isTracked(subject.actor, key)) await spend(subject.actor, key, { count });
  }
  Hooks.callAll("midi-qol.interaction", { id, subject, target, result });
  await raiseActs(context, providerId);
  return { done: true, result };
}

export function registeredInteractions(): { id: string, label: string, targets: InteractionTargetKind[], range?: number | "reach", sight?: boolean }[] {
  return interactions.entries().map(e => ({ id: e.id, label: label(e.value.label), targets: [e.value.targets].flat(), range: e.value.range, sight: e.value.sight }));
}

/** The skills a Search can be made with (the GM's setting: Perception and Investigation by default) */
export function searchSkills(): string[] {
  return Array.isArray(configSettings.searchSkills) && configSettings.searchSkills.length ? [...configSettings.searchSkills] : ["prc", "inv"];
}

export const interactionsApi = {
  register: registerInteraction,
  unregister: unregisterInteraction,
  available: availableInteractions,
  run: runInteraction,
  list: registeredInteractions,
  searchSkills,
  has: hasInteractions,
  registerTargetKind,
  targetKind: (subject: TargetRef, ref: TargetRef) => { const token = tokenFor(subject as TokenDocument.Implementation); return token ? targetOf(token, ref).kind : undefined; },
  reach: { rule: reachRule, defaultRule: defaultReachRule, set: setReachRule, reason: reachReason, rows: reachRows },
  providers: { register: registerActionProvider, list: actionProviders, set: setActionProvider }
};
