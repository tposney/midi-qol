import { markHidden } from "../hiding.js";
import { resolveSearch } from "../../services/interactions/search.js";
import { searchSkills } from "../../services/interactions/registry.js";
import { tokenFor } from "../tokenResolver.js";
import { registerAction, type ActionResult, type ActionRun } from "./engine.js";

/*
 * Hide and Search as rule actions, on the item whose check the use rolled (a self check activity: Stealth for Hide,
 * a Search skill for Search). Its total is the hide's DC to find, or what the search finds with; the check's own DC
 * decides success. The hub's Hide / Search interactions use the creature's item when it has one.
 *   { on: "use.end", do: [{ type: "hide" }] }    { on: "use.end", do: [{ type: "search" }] }
 * With no check of the use's, for an effect's rules (a search that takes time). `take`: that number on the die with each
 * skill searching allows (take 20). `rolls`: the best of that many checks made unseen, only what is found said.
 *   { on: "ended", if: "event.expired", do: [{ type: "search", take: 20 }] }
 *   { on: "timePassed", if: "event.minutes > 0", do: [{ type: "search", rolls: "@event.minutes" }] }
 */

type Roller = { rollSkill(config: object, dialog?: object, message?: object): Promise<Roll[] | null> };

/** The best of `count` checks made without a message, with each skill searching allows */
async function bestChecks(actor: Actor.Implementation, count: number): Promise<Record<string, number>> {
  const scores: Record<string, number> = {};
  for (const skill of searchSkills()) {
    let roll = count < 1 ? undefined : (await (actor as unknown as Roller).rollSkill({ skill }, { configure: false }, { create: false }))?.[0];
    for (let made = 1; roll; roll = made++ < count ? await roll.reroll() : undefined) scores[skill] = Math.max(scores[skill] ?? -Infinity, roll.total ?? 0);
  }
  return scores;
}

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
  // A use made for the Hide action: the action hides
  if (run.context.workflow?.workflowOptions.genericAction) return { success: true };
  const check = ownCheck(run);
  if (!check?.success || !check.token.actor) return { success: false };
  const given = run.action.dc;
  const dc = given !== undefined && given !== "" ? (await new Roll(String(given), run.conditionData).evaluate()).total ?? check.total : check.total;
  return { success: await markHidden(check.token.actor, dc, { card: run.context.workflow?.itemCardUuid }) };
}

/** `{ type: "search" }`: the user's check searches with its skill (Perception by default): what its total finds within Search's reach is revealed */
async function searchAction(run: ActionRun): Promise<ActionResult> {
  const { take, rolls } = run.action;
  const given = [take, rolls].find(value => value !== undefined && value !== "");
  if (given !== undefined) {
    const token = tokenFor(run.context.actor);
    if (!token?.actor) return { success: false };
    const count = Math.floor((await new Roll(String(given), run.conditionData).evaluate()).total ?? 0);
    const skills = (token.actor.system as { skills?: Record<string, { total?: number }> }).skills ?? {};
    const scores = given === take ? Object.fromEntries(searchSkills().map(id => [id, count + (skills[id]?.total ?? 0)])) : await bestChecks(token.actor, count);
    const { found } = await resolveSearch(token, scores, 0, given !== take);
    return { success: found.length > 0 };
  }
  // A use made for the Search action: the action searches
  if (run.context.workflow?.workflowOptions.genericAction) return { success: true };
  const check = ownCheck(run);
  if (!check) return { success: false };
  const { found } = await resolveSearch(check.token, check.skill ?? "prc", check.total);
  return { success: found.length > 0 };
}

export function registerHideSearchActions() {
  registerAction("hide", hideAction);
  registerAction("search", searchAction);
}
