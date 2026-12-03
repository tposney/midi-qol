import type { Workflow } from "../../Workflow.js";
import { runActions, type EventContext } from "./engine.js";
import { lineRule, ON_USE_EVENT } from "./onUseRules.js";
import type { Entry, FoundEntry } from "./types.js";

/*
 * A use's on-use macro lines run as rules: each line a rule whose macro action runs it, in the lines' order, at the
 * place the pass always called them. The lines are the use's own (workflow.onUseMacros: the item's table, the
 * actor's, and what a macro added to it), so what runs is what always ran; what the macros return is the caller's.
 */

export interface OnUseRun {
  /** The item the macros are called for (the use's, its ammunition) */
  item: Item.Implementation | undefined;
  /** The lines to run, already chosen for the pass */
  names: readonly string[];
  tag: "OnUse" | "TargetOnUse" | "DamageBonus";
  /** What the macros are told (macroPass) */
  pass: string;
  /** The pass's own data: the macros' options */
  data?: Record<string, unknown>;
  target?: TokenDocument.Implementation;
}

/** What the lines' macros returned, in order */
export async function runOnUseLines(workflow: Workflow, run: OnUseRun): Promise<unknown[]> {
  if (!run.names.length) return [];
  const eventId = `${ON_USE_EVENT}${run.tag === "TargetOnUse" ? "target." : ""}${run.pass}`;
  const document = run.item ?? workflow.item;
  const actor = run.target?.actor ?? workflow.actor;
  // Started together and waited for together, as a pass's macros always were; their results in the lines' order
  const perLine = await Promise.all(run.names.map(async (name, index) => {
    const results: unknown[] = [];
    const context: EventContext = { actor, workflow, activity: workflow.activity, item: run.item, target: run.target, event: run.data, results };
    const entry: Entry = lineRule(index, name, eventId, run.tag === "TargetOnUse" ? "self" : "this", run.tag, run.pass);
    const found: FoundEntry = { entry, home: "item", document, who: entry.who as FoundEntry["who"], actor, source: "onUse" };
    await runActions(entry.do, { eventId, found, context, conditionData: {} }, []);
    return results;
  }));
  return perLine.flat();
}
