import { intercept, onHandlersChanged, pointsPlaced, runPlaced } from "../api/contracts.js";
import { announcer, type Announcer } from "./announced.js";
import { queryUserWithin, registerMidiQuery } from "./midiQueries.js";
import { configSettings } from "../settings.js";
import { setTargetPlaces, TARGET_PASSES, targetPointId, targetStopped, USE_ORDER, type TargetPoint, type TargetUse } from "../steps/usePoints.js";
import { Workflow } from "../Workflow.js";
import { responsibleHere, responsibleUser } from "./responsible.js";
import { describeUse } from "./useCause.js";

/*
 * A target's handlers on the target's client. A handler of a target point registered `on: "owner"` runs on the client
 * responsible for the target (lib/responsible.ts): in place when that is the client running the use; otherwise that
 * client is asked, with the point in plain terms, and the use waits for it (a few seconds at most), after the target's
 * own macros. Each client tells the others which points it has such handlers for, so nothing is sent for a point
 * nobody there answers.
 */

const OWNER = "owner";
const TARGET_POINT = "midiTargetPoint";
/** How long the use waits for the target's client: configSettings.targetOwnerTimeout seconds */
const waitMs = () => Math.max(0, Number(configSettings.targetOwnerTimeout) || 0) * 1000;
/** Where the owner's handlers sit when asked of another client: after midi's own, before handlers of default priority */
const REMOTE_PRIORITY = USE_ORDER.hooks / 2;

/** The target points each client has owner handlers for (lib/announced.ts) */
let announced: Announcer | undefined;

function describe(workflow: Workflow, target: TokenDocument.Implementation): TargetUse {
  const attack = workflow.attackRoll;
  return {
    ...describeUse(workflow),
    ...(attack ? { attackTotal: attack.total ?? undefined, critical: !!workflow.isCritical, fumble: !!workflow.isFumble,
      hit: !!(workflow.hitTargets?.has(target) || workflow.hitTargetsEC?.has(target)) } : {}),
    ...(workflow.saveActivity && workflow.targetSaveDetails?.[target.uuid ?? ""]?.saveRoll ? { saved: !!workflow.saves?.has(target) } : {})
  };
}

/** What of a point's data can cross to another client */
function sendable(data: Readonly<Record<string, unknown>>): Record<string, unknown> {
  try { return JSON.parse(JSON.stringify(data)) as Record<string, unknown>; }
  catch { return {}; }
}

interface TargetRequest { point: string, pass: string, targetUuid: string, use: TargetUse, data: Record<string, unknown> }

/** On the use's client: the owner's handlers on another client, asked and waited for */
async function askOwner(context: TargetPoint) {
  // Nearly always nobody has announced a handler: asked before working out who is responsible
  if (context.remote || !announced || announced.empty) return;
  const point = targetPointId(context.pass);
  const user = responsibleUser(context.actor);
  if (!user?.id || user.isSelf || !user.active || !context.target.uuid) return;
  if (!announced.has(user.id, point)) return;
  const request: TargetRequest = { point, pass: context.pass, targetUuid: context.target.uuid, use: context.use, data: sendable(context.data) };
  // A user query, given up on after the wait: the use goes on without that client's handlers
  const answer = await (queryUserWithin(user, TARGET_POINT, waitMs(), request) as Promise<{ cancelled?: boolean } | undefined>).catch(() => undefined);
  if (answer?.cancelled) context.cancel();
}

/** On the target's client: another client's point (GMAction's socket) */
export async function receiveTargetPoint(request: TargetRequest): Promise<{ cancelled: boolean }> {
  const target = fromUuidSync(request?.targetUuid ?? "", { strict: false });
  if (!(target instanceof TokenDocument) || !request.point?.startsWith("target.")) return { cancelled: false };
  let cancelled = false;
  const workflow = request.use?.id ? Workflow.getWorkflow(request.use.id) : undefined;
  const context: TargetPoint = {
    workflow: workflow instanceof Workflow ? workflow : undefined, use: request.use ?? {}, pass: request.pass, target, actor: target.actor,
    data: request.data ?? {}, remote: true,
    get cancelled() { return cancelled; },
    cancel() { cancelled = true; }
  };
  await runPlaced(request.point, OWNER, context, targetStopped);
  return { cancelled };
}

export function registerTargetPlaces() {
  setTargetPlaces({ here: (place, context) => place !== OWNER || context.remote || responsibleHere(context.actor), describe });
  for (const pass of Object.keys(TARGET_PASSES)) intercept<TargetPoint>(targetPointId(pass), "midi-qol.owner", askOwner, { priority: REMOTE_PRIORITY });
  registerMidiQuery(TARGET_POINT, receiveTargetPoint);
  const mine = announcer("targetHandlers", () => pointsPlaced(OWNER).filter(id => id.startsWith("target.")));
  announced = mine;
  onHandlersChanged(kind => { if (kind === "placed") mine.announce(); });
}

/** By user: the target points their client has said it answers as an owner (MidiQOL.interception.ownerHandlers) */
export function announcedTargetHandlers(): Record<string, string[]> {
  return announced?.known() ?? {};
}
