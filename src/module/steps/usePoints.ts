import type { Workflow } from "../Workflow.js";
import { describeUse, useQuiet, useRoles, type UseInPlainTerms, type UseQuiet } from "../lib/useCause.js";
import { definePoint, intercept, interceptOnce, stopped, stoppedBy, type About, type Interceptor } from "../api/contracts.js";

/*
 * The points of a use: before and after each step of its flow, one interception point each, `use.pre<name>` and
 * `use.post<name>` (the step's name, as its onUse pass and hook are called). What midi did there before is now
 * handlers on the point, in the order it always ran: the onUse macro pass, the rules' events, cues, then the
 * `midi-qol.pre<name>` hooks. A handler of default priority runs after them all; USE_ORDER says where the others sit.
 * No Foundry here: the adapters are given by the workflow.
 */

export interface UsePoint {
  readonly workflow: Workflow;
  /** The step's id (`midi-qol.AttackRollComplete`) */
  readonly step: string;
  readonly phase: "pre" | "post";
  /** `pre<name>` / `post<name>`: what the onUse pass and the hook are called */
  readonly pass: string;
  /** A step inserted where something happens inside another step (a reaction trigger): no rule events or cues */
  readonly inline: boolean;
  /** A quiet use (workflowOptions.quiet): "" | "others" | "all". A handler that reacts to uses in general should leave a quiet one alone */
  readonly quiet: UseQuiet;
  readonly cancelled: boolean;
  /** Cancel the use, as a hook returning false does; the handlers after this one don't run */
  cancel(): void;
}

/** Where midi's own handlers sit on every point of a use (higher first) */
export const USE_ORDER = Object.freeze({ onUse: 400, rules: 300, cues: 200, hooks: 100 });

type Adapter = { id: string, priority: number, handler: Interceptor<UsePoint> };
const adapters: Adapter[] = [];
const points = new Map<string, ReturnType<typeof definePoint<UsePoint>>>();

export const usePointId = (phase: "pre" | "post", name: string) => `use.${phase}${name}`;
/** A point before or after one of a use's steps (not one of its passes) */
export const isUseStepPoint = (id: string): boolean => points.has(id);

/** What a handler at a use's point may be narrowed to (`about`): the user's actor and token, the item, the activity, the use, a target's token */
const USE_ROLES = {
  ...useRoles(({ workflow }: { workflow: Workflow }) => describeUse(workflow)),
  target: ({ workflow }: { workflow: Workflow }) => (workflow.targets?.documents ?? []).map(target => target.uuid).filter((uuid): uuid is string => !!uuid)
};

/** One of midi's own handlers, on every point of a use */
export function addUseAdapter(id: string, priority: number, handler: Interceptor<UsePoint>): void {
  adapters.push({ id, priority, handler });
  for (const point of points.keys()) intercept(point, id, handler, { priority });
}

/** Declare the point before or after the step called `name` */
export function declareUsePoint(phase: "pre" | "post", name: string) {
  const id = usePointId(phase, name);
  let point = points.get(id);
  if (!point) {
    point = definePoint<UsePoint>(id, `${phase === "pre" ? "Before" : "After"} the step ${name} of a use`, { stopped, roles: USE_ROLES });
    points.set(id, point);
    for (const adapter of adapters) intercept(id, adapter.id, adapter.handler, { priority: adapter.priority });
  }
  return point;
}

/** Run the point; false when a handler cancelled the use */
export async function runUsePoint(workflow: Workflow, phase: "pre" | "post", step: string, name: string, inline = false): Promise<boolean> {
  let cancelled = false;
  const context: UsePoint = {
    workflow, step, phase, pass: `${phase}${name}`, inline, quiet: useQuiet(workflow),
    get cancelled() { return cancelled; },
    cancel() { cancelled = true; }
  };
  await declareUsePoint(phase, name).run(context);
  return !cancelled;
}

/*
 * The onUse macro passes that aren't a step's: each is a point too, `use.<pass>`, where the pass has always run.
 * midi's own handlers there: the hook that has always been called just before the pass's macros (`midi-qol.hooks`,
 * at PASS_HOOKS), then the macro pass itself (`midi-qol.onUse`, at USE_ORDER.onUse). A hook not called beside a
 * pass's macros (midi-qol.preAttackRoll, the target hooks) stays where it is.
 */

export interface UsePassPoint {
  readonly workflow: Workflow;
  /** The onUse pass name (`preAttackRoll`) */
  readonly pass: string;
  /** What the point is about (what the pass's macros are given as options): see the point's description */
  readonly data: Readonly<Record<string, unknown>>;
  /** A quiet use (workflowOptions.quiet): "" | "others" | "all" */
  readonly quiet: UseQuiet;
  readonly cancelled: boolean;
  /** What the point's description says cancelling does; where it says nothing, nothing. The handlers after this one don't run */
  cancel(): void;
}

/** The passes and what each is about; "Cancel:" says what cancel() does there */
export const USE_PASSES: Readonly<Record<string, string>> = Object.freeze({
  preTargeting: "A use is about to work out its targets (data: usage, dialog, message). Cancel: the use doesn't start",
  preItemRoll: "A use is about to start, its targets known (data: usage, dialog, message). Cancel: the use is aborted",
  templatePlaced: "The use's template has been placed",
  preAttackRoll: "The attack roll is about to be made",
  preAttackRollConfig: "The attack roll is about to be configured, advantage worked out",
  preCheckHits: "The attack is rolled; hits are about to be checked",
  postAttackRoll: "The attack is rolled and hits checked",
  preDamageRoll: "Damage is about to be rolled",
  preDamageRollConfig: "The damage roll is about to be configured (data: config, dialog, message). Cancel: no damage roll",
  postDamageRoll: "Damage is rolled",
  preSave: "The targets are about to save",
  postSave: "The targets have saved",
  preDamageApplication: "Damage is about to be applied to a target (data: damages, target); the damage may be changed",
  preActiveEffects: "The use's effects are about to be applied. Cancel: no effects are applied",
  postActiveEffects: "The use's effects have been applied",
  preTeleport: "The use is about to teleport (data: teleport). Cancel: no teleport",
  postTeleport: "The use has teleported (data: teleport, with its results)",
  // Not onUse passes: where the three completion hooks are called (midi's handler there is the hook), each followed by a fact
  attackRollComplete: "The attack is rolled and shown, inside the AttackRollComplete step: where the hook midi-qol.AttackRollComplete is called; the fact use.attackRolled follows",
  damageRollComplete: "Damage is rolled, inside the DamageRollComplete step: where the hook midi-qol.DamageRollComplete is called; the fact use.damageRolled follows",
  rollComplete: "The use has done its work, before its turn bookkeeping and Cleanup: where the hook midi-qol.RollComplete is called; the fact use.completed follows"
});

type Own = (context: UsePassPoint) => unknown;
const ownOf = new WeakMap<UsePassPoint, Own>();
const hooksOf = new WeakMap<UsePassPoint, Own>();
/** The id of midi's handler that calls the hook beside a pass */
export const PASS_HOOK_HANDLER = "midi-qol.hooks";

/** Where the hook beside a pass sits: before the pass's macros, as it always was */
export const PASS_HOOKS = USE_ORDER.onUse + 50;
/** Where midi's own work at a pass sits: before the pass's hook and macros */
const MIDI_FIRST = USE_ORDER.onUse + 100;
const passPoints = new Map<string, ReturnType<typeof definePoint<UsePassPoint>>>();
for (const [pass, description] of Object.entries(USE_PASSES)) {
  const id = `use.${pass}`;
  passPoints.set(pass, definePoint<UsePassPoint>(id, description, { stopped, roles: USE_ROLES }));
  intercept<UsePassPoint>(id, PASS_HOOK_HANDLER, context => hooksOf.get(context)?.(context), { priority: PASS_HOOKS });
  intercept<UsePassPoint>(id, "midi-qol.onUse", context => ownOf.get(context)?.(context), { priority: USE_ORDER.onUse });
}

/** midi's own work at a pass, waited for, before the pass's hook and macros; what it returns stops it */
export function atUsePass(pass: keyof typeof USE_PASSES, id: string, handler: (workflow: Workflow) => unknown): () => void {
  return intercept<UsePassPoint>(`use.${pass}`, id, context => handler(context.workflow), { priority: MIDI_FIRST });
}

/** midi waiting, once, for a pass of one use, item or activity (`about`); dropped if what it is about goes first. What it returns stops waiting */
export function onceAtUsePass(pass: keyof typeof USE_PASSES, about: About, handler: (workflow: Workflow) => unknown): () => void {
  return interceptOnce<UsePassPoint>(`use.${pass}`, context => handler(context.workflow), { about, priority: MIDI_FIRST });
}

/**
 * Run a pass's point: `own` is the pass as midi runs it (its macros), `hooks` the hook called just before them, each a
 * handler like the others; false when cancelled
 */
export async function runUsePass(workflow: Workflow, pass: keyof typeof USE_PASSES, own: Own, data: Record<string, unknown> = {}, hooks?: Own): Promise<boolean> {
  return (await runUsePassBy(workflow, pass, own, data, hooks)).proceed;
}

/** As runUsePass, also saying which handler cancelled (PASS_HOOK_HANDLER: the hook did) */
export async function runUsePassBy(workflow: Workflow, pass: keyof typeof USE_PASSES, own: Own, data: Record<string, unknown> = {}, hooks?: Own): Promise<{ proceed: boolean, cancelledBy?: string }> {
  const point = passPoints.get(pass);
  if (!point) throw new Error(`midi-qol | no use point for the pass ${pass}`);
  let cancelled = false;
  const context: UsePassPoint = {
    workflow, pass, data, quiet: useQuiet(workflow),
    get cancelled() { return cancelled; },
    cancel() { cancelled = true; }
  };
  ownOf.set(context, own);
  if (hooks) hooksOf.set(context, hooks);
  await point.run(context);
  return { proceed: !cancelled, cancelledBy: cancelled ? stoppedBy(context) : undefined };
}

/*
 * What happens to a target in a use: a point each, `target.<pass>`, where the target's onUse pass has always run, with
 * the target in its context. midi's own handler there is the target's macros (given the live use, so run by the
 * client running the use). A handler registered `on: "owner"` runs on the client responsible for the target instead
 * (lib/targetPlaces.ts): here if that is this client, else asked of the other and waited for.
 */

export interface TargetPoint {
  /** The live use: on the client running it. On the target's client (a handler placed `on: "owner"` there) a read-only copy if it has one, else undefined */
  readonly workflow: Workflow | undefined;
  /** The use in plain terms, the same on either client */
  readonly use: TargetUse;
  /** The target pass name (`isHit`) */
  readonly pass: string;
  /** The target's token and creature */
  readonly target: TokenDocument.Implementation;
  readonly actor: Actor.Implementation | null;
  /** What the point is about (see its description); on the target's client only what could be sent */
  readonly data: Readonly<Record<string, unknown>>;
  /** True on the target's client when the use runs on another */
  readonly remote: boolean;
  readonly cancelled: boolean;
  /**
   * The handlers after this one don't run, and the use drops the target: no further effect on it (every target cancelled
   * at isTargeted aborts the use). At postTargetEffectApplication only the later handlers are skipped; to keep a use's
   * effects off one target, drop it at use.preActiveEffects (workflow.dropTargets)
   */
  cancel(): void;
}

/** A use as a target's handler sees it on any client */
export interface TargetUse extends UseInPlainTerms {
  attackTotal?: number;
  critical?: boolean;
  fumble?: boolean;
  hit?: boolean;
  saved?: boolean;
}

/** How target points reach the target's client (lib/targetPlaces.ts supplies them; none: every handler runs here) */
export interface TargetPlaces {
  here(place: string, context: TargetPoint): boolean;
  describe(workflow: Workflow, target: TokenDocument.Implementation): TargetUse;
}
let targetPlaces: TargetPlaces | undefined;
export function setTargetPlaces(places: TargetPlaces): void { targetPlaces = places; }
export const targetPointId = (pass: string) => `target.${pass}`;
export const targetStopped = stopped;

export const TARGET_PASSES: Readonly<Record<string, string>> = Object.freeze({
  isTargeted: "The creature has been targeted by the use",
  preAttack: "The creature is about to be attacked, before the attack roll (macros stored under the old name isPreAttacked still run)",
  isAttacked: "The creature has been attacked: the attack is rolled, hits not yet checked",
  isHit: "The creature was hit",
  isMissed: "The creature was missed",
  isAboutToSave: "The creature is about to be asked to save",
  preTargetSave: "The creature's save is about to be rolled",
  isSave: "The creature has saved or failed",
  isSaveSuccess: "The creature saved",
  isSaveFailure: "The creature failed its save",
  preTargetDamageApplication: "Damage is about to be applied to the creature; the damage may be changed (the use's damageItem)",
  isDamaged: "The creature takes damage from the use (data: damages), before it is applied",
  isHealed: "The creature is healed by the use (data: damages), before it is applied",
  postTargetEffectApplication: "The use's effects have been applied to the creature"
});

/** At a target's point: the one target (its token), and the use in plain terms (the same on the target's client) */
const TARGET_ROLES = {
  ...useRoles((context: TargetPoint) => context.use),
  target: (context: TargetPoint) => context.target.uuid
};

type TargetOwn = (context: TargetPoint) => unknown;
const targetOwnOf = new WeakMap<TargetPoint, TargetOwn>();
const targetPoints = new Map<string, ReturnType<typeof definePoint<TargetPoint>>>();
for (const [pass, description] of Object.entries(TARGET_PASSES)) {
  const id = `target.${pass}`;
  targetPoints.set(pass, definePoint<TargetPoint>(id, description, { stopped: targetStopped, here: (place, context) => targetPlaces?.here(place, context) ?? true, roles: TARGET_ROLES }));
  intercept<TargetPoint>(id, "midi-qol.onUse", context => targetOwnOf.get(context)?.(context), { priority: USE_ORDER.onUse });
}

/** Run a target pass's point for one target: `own` is the pass as midi runs it (the target's macros); false when cancelled */
export async function runTargetPass(workflow: Workflow, pass: keyof typeof TARGET_PASSES, target: TokenDocument.Implementation, own: TargetOwn, data: Record<string, unknown> = {}): Promise<boolean> {
  const point = targetPoints.get(pass);
  if (!point) throw new Error(`midi-qol | no target point for the pass ${pass}`);
  let cancelled = false;
  // The use in plain terms is worked out only if a handler, a narrowing or the target's client reads it
  let use: TargetUse | undefined;
  const context: TargetPoint = {
    workflow, pass, target, actor: target.actor, data, remote: false,
    get use() { return use ??= targetPlaces?.describe(workflow, target) ?? {}; },
    get cancelled() { return cancelled; },
    cancel() { cancelled = true; }
  };
  targetOwnOf.set(context, own);
  await point.run(context);
  return !cancelled;
}
