import type { Workflow } from "../Workflow.js";
import { definePoint, intercept, type Interceptor } from "../api/contracts.js";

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
    point = definePoint<UsePoint>(id, `${phase === "pre" ? "Before" : "After"} the step ${name} of a use`, { stopped: context => context.cancelled });
    points.set(id, point);
    for (const adapter of adapters) intercept(id, adapter.id, adapter.handler, { priority: adapter.priority });
  }
  return point;
}

/** Run the point; false when a handler cancelled the use */
export async function runUsePoint(workflow: Workflow, phase: "pre" | "post", step: string, name: string, inline = false): Promise<boolean> {
  let cancelled = false;
  const context: UsePoint = {
    workflow, step, phase, pass: `${phase}${name}`, inline,
    get cancelled() { return cancelled; },
    cancel() { cancelled = true; }
  };
  await declareUsePoint(phase, name).run(context);
  return !cancelled;
}

/*
 * The onUse macro passes that aren't a step's: each is a point too, `use.<pass>`, where the pass has always run.
 * midi's own handler there is the macro pass itself (at USE_ORDER.onUse); the hooks beside it stay where they are.
 */

export interface UsePassPoint {
  readonly workflow: Workflow;
  /** The onUse pass name (`preAttackRoll`) */
  readonly pass: string;
  /** What the point is about (what the pass's macros are given as options): see the point's description */
  readonly data: Readonly<Record<string, unknown>>;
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
  postTeleport: "The use has teleported (data: teleport, with its results)"
});

type Own = (context: UsePassPoint) => unknown;
const ownOf = new WeakMap<UsePassPoint, Own>();
const passPoints = new Map<string, ReturnType<typeof definePoint<UsePassPoint>>>();
for (const [pass, description] of Object.entries(USE_PASSES)) {
  const id = `use.${pass}`;
  passPoints.set(pass, definePoint<UsePassPoint>(id, description, { stopped: context => context.cancelled }));
  intercept<UsePassPoint>(id, "midi-qol.onUse", context => ownOf.get(context)?.(context), { priority: USE_ORDER.onUse });
}

/** Run a pass's point: `own` is the pass as midi runs it (its macros), a handler like the others; false when cancelled */
export async function runUsePass(workflow: Workflow, pass: keyof typeof USE_PASSES, own: Own, data: Record<string, unknown> = {}): Promise<boolean> {
  const point = passPoints.get(pass);
  if (!point) throw new Error(`midi-qol | no use point for the pass ${pass}`);
  let cancelled = false;
  const context: UsePassPoint = {
    workflow, pass, data,
    get cancelled() { return cancelled; },
    cancel() { cancelled = true; }
  };
  ownOf.set(context, own);
  await point.run(context);
  return !cancelled;
}
