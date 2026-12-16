import { tokenFor } from "../tokenResolver.js";
import { actorsFor } from "./useEvents.js";
import { Workflow } from "../../Workflow.js";
import { registerMidiQuery, queryUser } from "../midiQueries.js";
import { registerAction, type ActionRun } from "./engine.js";

/*
 * Reacting to a spell being cast (Counterspell):
 * - after the preamble of a spell's casting (its slot spent, nothing rolled; lib/useCause.ts isCasting: not a leap, a
 *   chain's arc, an effect's tick or an area's turn use), the reaction step "reactioncast" asks the creatures with an
 *   isCast reaction (`source` and `target` are the caster) whose activity reaches the caster (lib/reactionReach.ts),
 *   the caster as its target; doReactions sets workflowOptions.reactionTrigger, triggeringWorkflowId and
 *   triggeringUserId on the reaction's use;
 * - `{ fails: "triggering" | "use" }`: that use (or, with "use", the event's own use) fails: no attack, save, damage
 *   or effects, its card kept and marked with why, and what dnd5e consumed handed back (Workflow#fail; "the slot
 *   isn't expended"; the action stays spent). Runs where that use runs: asked of its user's client when not here.
 * - `{ fails: "triggering" | "use", for: "targets" | "self" | [...] }`: that use has no effect on those creatures
 *   (the entry's own use's targets, or its holder): they are dropped from its targets (Workflow#redirect) and its card
 *   says so (Protective Field: the attack or area that triggered it does nothing to those in the field).
 */

export const REACTION_CAST = "reactioncast";
const FAIL_USE_QUERY = "failUse";

/** A use seen as a spell's casting (lib/addedCast.ts), by its id, while its cast reactions are asked: what `fails` finds */
const castViews = new Map<string, Workflow>();

/**
 * Runs `ask` with the view findable by the reactions it asks
 * @param view the use seen as a spell's casting
 * @param ask what asks the reactions
 */
export async function withCastView(view: Workflow, ask: () => Promise<void>): Promise<void> {
  const id = view.id ?? "";
  castViews.set(id, view);
  try {
    await ask();
  } finally {
    castViews.delete(id);
  }
}

/** After a spell's preamble: the creatures with an isCast reaction for creatures within its reach that reaches it */
export async function offerCastReactions(workflow: Workflow): Promise<void> {
  const caster = workflow.token?.document ?? (workflow.token as unknown as TokenDocument.Implementation | undefined);
  if (!caster?.uuid || !caster.parent) return;
  await workflow.askReactionsStep(caster, caster.uuid, null, REACTION_CAST, { workflow, item: workflow.item, activity: workflow.activity, ownReactions: false });
}

/**
 * Here: the use fails (Workflow#fail: its card kept and marked, its consumption handed back), or with `for`, has no
 * effect on those creatures (dropped from its targets, the card noting it); false if it isn't running here
 */
async function failUseHere(workflowId: string, label: string, forUuids?: readonly string[]): Promise<boolean> {
  // Only a use running in this client's memory: getWorkflow(id, false) would rebuild a live copy of another client's
  const workflow = castViews.get(workflowId) ?? Workflow.findWorkflow(workflowId);
  if (!workflow || workflow.aborted) return false;
  if (!forUuids) {
    await workflow.fail(label);
    return true;
  }
  await workflow.dropTargets(workflow.targets.documents.filter(target => !!target.uuid && forUuids.includes(target.uuid)), label, "fails");
  return true;
}


/** The creatures `to` names (one or a list) among those a use can fail for: the entry's own use's targets, its holder */
function failsFor(run: ActionRun, forSpec: string | string[] | undefined): string[] | undefined {
  if (!forSpec) return undefined;
  const uuids = new Set<string>();
  for (const which of [forSpec].flat()) {
    // The bearer's token on the use's scene (any scene, not only the viewed one)
    const self = (run.found.actor ?? run.context.actor) as Actor.Implementation | undefined;
    const useToken = run.context.workflow?.token as Token.Implementation | TokenDocument.Implementation | undefined;
    const scene = (useToken instanceof TokenDocument ? useToken.parent : useToken?.document?.parent) ?? undefined;
    const tokens = which === "self" ? [self ? tokenFor(self, { scene }) : undefined].filter((t): t is TokenDocument.Implementation => !!t)
      : which === "targets" ? run.context.workflow?.targets.documents ?? []
      : (actors => (run.context.workflow?.targets.documents ?? []).filter(t => !!t.actor && actors.has(t.actor)))(new Set(actorsFor(which, run, "self")));
    for (const token of tokens) if (token.uuid) uuids.add(token.uuid);
  }
  return [...uuids];
}

/** `{ type: "fails", which: "triggering" | "use", to? }` */
async function failsAction(run: ActionRun): Promise<void> {
  const label = typeof run.action.label === "string" ? run.action.label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
  const own = run.context.workflow;
  const which = run.action.which;
  const forSpec = run.action.to;
  const forUuids = typeof forSpec === "string" || Array.isArray(forSpec) ? failsFor(run, forSpec as string | string[]) : undefined;
  if (forUuids && !forUuids.length) return;
  if (which !== "triggering") {
    if (own?.id) await failUseHere(own.id, label, forUuids);
    return;
  }
  const options = (own?.workflowOptions ?? {}) as { triggeringWorkflowId?: string, triggeringUserId?: string };
  if (!options.triggeringWorkflowId) return;
  if (await failUseHere(options.triggeringWorkflowId, label, forUuids)) return;
  const user = options.triggeringUserId ? game.users?.get(options.triggeringUserId) : undefined;
  if (!user || user.isSelf) return;
  try { await queryUser(user, FAIL_USE_QUERY, options.triggeringWorkflowId, label, forUuids); }
  catch (err) { console.warn("midi-qol | failing the use a reaction answered", err); }
}

export function registerCastReactions() {
  registerAction("fails", failsAction);
  registerMidiQuery(FAIL_USE_QUERY, (workflowId: string, label: string, forUuids?: string[]) => failUseHere(workflowId, label, forUuids));
}
