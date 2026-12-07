import { markHidden } from "../hiding.js";
import { resolveSearch } from "../../services/interactions/search.js";
import { tokenFor } from "../tokenResolver.js";
import { registerAction, type ActionResult, type ActionRun } from "./engine.js";

/*
 * Hide and Search as rule actions, on the item whose check the use rolled (a self check activity: Stealth for Hide,
 * a Search skill for Search). Its total is the hide's DC to find, or what the search finds with; the check's own DC
 * decides success. The hub's Hide / Search interactions use the creature's item when it has one.
 *   { on: "use.end", do: [{ type: "hide" }] }    { on: "use.end", do: [{ type: "search" }] }
 */

/** The check the use's user rolled on itself: its total, whether it met the activity's DC, and its skill */
function ownCheck(run: ActionRun): { token: TokenDocument.Implementation, total: number, success: boolean, skill?: string } | undefined {
  const workflow = run.context.workflow;
  const token = workflow ? (workflow.token?.document ?? tokenFor(workflow.actor)) : undefined;
  const roll = token ? workflow!.saveRoll(token) : undefined;
  if (!token || !roll) return undefined;
  const skill = (workflow!.activity as { check?: { associated?: Iterable<string> } } | undefined)?.check?.associated;
  return { token, total: roll.total ?? 0, success: !workflow!.failedSaves.has(token), skill: skill ? [...skill][0] : undefined };
}

/** `{ type: "hide", dc? }`: the user hides (Hiding) with its check's total (or `dc`) as the DC to find it, when the check succeeded and it can hide where it stands */
async function hideAction(run: ActionRun): Promise<ActionResult> {
  const check = ownCheck(run);
  if (!check?.success || !check.token.actor) return { success: false };
  const given = run.action.dc;
  const dc = given !== undefined && given !== "" ? (await new Roll(String(given), run.conditionData).evaluate()).total ?? check.total : check.total;
  return { success: await markHidden(check.token.actor, dc, { card: run.context.workflow?.itemCardUuid }) };
}

/** `{ type: "search" }`: the user's check searches with its skill (Perception by default): what its total finds within Search's reach is revealed */
async function searchAction(run: ActionRun): Promise<ActionResult> {
  const check = ownCheck(run);
  if (!check) return { success: false };
  const { found } = await resolveSearch(check.token, check.skill ?? "prc", check.total);
  return { success: found.length > 0 };
}

export function registerHideSearchActions() {
  registerAction("hide", hideAction);
  registerAction("search", searchAction);
}
