import { tokenFor, tokenOf } from "../tokenResolver.js";
import type { Activity } from "../../../globals.js";
import { resolveActivityMacro, resolveItemMacro, storedMacroMayRun } from "../../utils.js";
import { entryItem } from "./config.js";
import { entryGiver } from "./givenEntries.js";

import { registerAction, type ActionResult, type ActionRun } from "./engine.js";
import { ON_USE_EVENT } from "./onUseRules.js";
import { applyingActivity, effectSourceItem } from "../effectSource.js";

/*
 * { macro: "ItemMacro" | "ActivityMacro" | "<world macro name or uuid>" }: an entry runs a macro. During a use it is
 * called as midi's on-use macros are (the workflow's arguments, macroPass "entry.<event>", tag "Entry"); otherwise
 * (an effect's turn end, a region event) the macro runs with the event's data in scope. `pass` and `tag` say what the
 * macro is told instead (an on-use macro kept as a rule: its pass, "OnUse").
 *
 * What the macro returns comes back: false is the action failing (its `else`), and at a point that can be cancelled
 * (`on: "point:..."`) cancels it, as an on-use macro returning false does; so does { haltEffectsApplication: true }.
 * A caller that reads the results itself (a use's on-use lines, lib/entries/onUseRun.ts) gives `context.results`: every
 * result is added there, and what each means is the caller's (false at preItemRoll, rolls at isSave).
 */

/** The macro's name with nothing given: the item's own */
export function macroName(action: { name?: unknown }): string {
  return typeof action.name === "string" && action.name.trim() ? action.name.trim() : "ItemMacro";
}

type ActivityLike = { item?: Item.Implementation, id?: string };

/** A macro that returned false: the action failed, and the point it ran at (if it can be) is cancelled */
function macroResult(run: ActionRun, results: readonly unknown[]): ActionResult {
  run.context.results?.push(...results);
  const halts = (result: unknown) => result === false || (!!result && typeof result === "object" && (result as { haltEffectsApplication?: unknown }).haltEffectsApplication === true);
  if (!results.some(halts)) return { success: true };
  const point = run.context.event as { cancel?: () => void } | undefined;
  if (run.eventId.startsWith("point:") && typeof point?.cancel === "function") point.cancel();
  return { success: false };
}

/** "ItemMacro" / "ActivityMacro" in a rule an effect gave, named by uuid: the effect's item, the activity that applied it */
function givenMacroName(giver: ActiveEffect.Implementation, name: string): string | undefined {
  if (name === "ActivityMacro") {
    const activity = applyingActivity(giver);
    if (activity?.uuid) return `ActivityMacro.${activity.uuid}`;
  }
  const item = effectSourceItem(giver) as { uuid?: string } | undefined;
  if (item?.uuid) return `ItemMacro.${item.uuid}`;
  // Its item is gone (a potion drunk): named by the effect's origin, the macro is the one in the item data kept for the effect
  return giver.origin ? `ItemMacro.${giver.origin}|${giver.origin}` : undefined;
}

/** `{ type: "macro", name, pass?, tag?, ownMacro? }`: runs a macro (ItemMacro, ActivityMacro, a world macro by name or uuid, `function.<path>`), told `tag` / `pass` as an on-use macro is; see docs/OnUseToRules */
async function macroAction(run: ActionRun): Promise<ActionResult> {
  // ownMacro (an on-use line with no name, kept as a rule): the used activity's macro if it has one, else the item's
  const usedActivity = run.context.activity as { macro?: { command?: string } } | undefined;
  let name = (run.action as { ownMacro?: unknown }).ownMacro === true && usedActivity?.macro?.command ? "ActivityMacro" : macroName(run.action as { name?: unknown });
  // A rule an effect's change gave: its own macro is the effect's item's (its applying activity's), whatever item is in use
  const giver = entryGiver(run.found.entry);
  if (giver && (name === "ItemMacro" || name === "ActivityMacro")) name = givenMacroName(giver, name) ?? name;
  const told = run.action as { pass?: unknown, tag?: unknown };
  const kept = run.eventId.startsWith("point:") && typeof told.tag === "string";
  // The rule's own item (ItemMacro is its macro), in the use's copy when it is the item in use (an item's on-use line);
  // a creature's line with no item of its own (an actor's on-use table) is called for the item in use, as it was
  // A rule an effect's change gave names its macro outright (above): a kept on-use line is told the item in use, as
  // on-use lines were, another the giving item
  const ruleItem = entryItem(run.found);
  const inUse = run.context.item;
  const item = giver ? (kept ? inUse : undefined) ?? ruleItem ?? inUse
    : ruleItem && inUse && ruleItem.id === inUse.id && ruleItem.actor === inUse.actor ? inUse : ruleItem ?? inUse;
  const own = (run.found.document as ActivityLike).item ? run.found.document as unknown as Activity : run.context.activity;
  // A use's on-use line: the macro's options are the pass's own data, as ever
  // The same for a line kept as a rule at the pass's point (it names its tag): the point's data
  const data = run.eventId.startsWith(ON_USE_EVENT) ? run.context.event ?? {}
    // A target's line: the target, as its macros were always given it
    : kept && told.tag === "TargetOnUse" && run.context.target ? { actor: run.context.target.actor, token: tokenOf(run.context.target) ?? null, tokenDocument: run.context.target }
    : kept ? (run.context.event as { data?: Record<string, unknown> } | undefined)?.data ?? {}
    : { entryId: run.found.entry.id, entryEvent: run.eventId, target: run.context.target, event: run.context.event };
  const workflow = run.context.workflow;
  if (workflow) {
    // A tag with no pass (an on-use macro for every pass): the pass of the point it runs at
    const atPass = typeof told.tag === "string" ? /^point:(?:use|target)\.(.+)$/.exec(run.eventId)?.[1] : undefined;
    const pass = typeof told.pass === "string" && told.pass ? told.pass : atPass ?? `entry.${run.eventId}`;
    return macroResult(run, await workflow.callMacros(item, name, typeof told.tag === "string" && told.tag ? told.tag : "Entry", pass, data));
  }
  let macro: Macro.Implementation | undefined;
  if (name === "ItemMacro" || name.startsWith("ItemMacro.")) {
    const resolved = await resolveItemMacro(name, { actor: run.found.actor, originItem: item });
    if (resolved) macro = globalThis.DAE?.createSyntheticMacro(String(resolved.macroData.command), String(resolved.macroData.name));
  } else if (name === "ActivityMacro" || name.startsWith("ActivityMacro")) {
    macro = (await resolveActivityMacro(name, { originItem: item, originActivity: own }))?.macro;
  } else macro = await globalThis.DAE?.resolveWorldMacro(name);
  if (!macro) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: macro "${name}" not found`);
    return { success: false };
  }
  if (!await storedMacroMayRun(macro, own?.item ?? item)) return { success: false };
  const actor = run.context.actor;
  return macroResult(run, [await macro.execute({ actor, token: tokenOf(tokenFor(actor)), item, activity: own, entry: run.found.entry, ...data } as never)]);
}

export function registerMacroAction() {
  registerAction("macro", macroAction);
}
