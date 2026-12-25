import { resolveSearch } from "../../services/genericActions/search.js";
import { runGenericAction, searchSkills } from "../../services/genericActions/registry.js";
import { actorsFor } from "./useEvents.js";
import { tokenFor } from "../tokenResolver.js";
import { registerAction, registerEvent, type ActionResult, type ActionRun } from "./engine.js";

/*
 * Generic actions in rules.
 *   { type: "act", action: "midi-qol.hide" }    the rule's creature takes the action (Hide, Search, Dash, Help... the
 *     catalogue: MidiQOL.genericActions.list()), on `to` when the action acts on something. Nothing more is paid: the
 *     feature's own activity cost what it costs (Cunning Action's bonus action). It is carried out the way the GM
 *     chose for the action (its provider).
 *   { on: "acts", if: "event.action === 'midi-qol.hide'", do: [...] }    after the creature (or, with `who`, one near
 *     the bearer) has taken an action: `source` the creature, `target` what it acted on.
 * A search that takes time, for an effect's rules. `take`: that number on the die with each skill searching allows
 * (take 20). `rolls`: the best of that many checks made unseen, only what is found said.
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

/** `{ type: "act", action, to? }`: the rule's creature takes a generic action, already paid for */
async function actAction(run: ActionRun): Promise<ActionResult> {
  const id = String(run.action.action ?? "");
  // The use that carries this very action out (the creature's own item, used by the action's provider): the action is under way
  if (!id || run.context.workflow?.workflowOptions.genericAction === id) return { success: !!id };
  const subject = tokenFor(run.found.actor ?? run.context.actor, { near: run.context.target ?? undefined });
  if (!subject) return { success: false };
  const onto = typeof run.action.to === "string" ? actorsFor(run.action.to, run, "target").map(actor => tokenFor(actor, { near: subject })).find(token => !!token) : undefined;
  if (typeof run.action.to === "string" && !onto) return { success: false };
  const { done, reason } = await runGenericAction(id, subject, onto, { paid: true });
  if (!done && reason) ui.notifications?.warn(reason);
  return { success: done };
}

/** `{ type: "search", take | rolls }`: the creature searches with no check of a use's: what its scores find within Search's reach is revealed */
async function searchAction(run: ActionRun): Promise<ActionResult> {
  const { take, rolls } = run.action;
  const given = [take, rolls].find(value => value !== undefined && value !== "");
  const token = given === undefined ? undefined : tokenFor(run.context.actor);
  if (given === undefined || !token?.actor) return { success: false };
  const count = Math.floor((await new Roll(String(given), run.conditionData).evaluate()).total ?? 0);
  const skills = (token.actor.system as { skills?: Record<string, { total?: number }> }).skills ?? {};
  const scores = given === take ? Object.fromEntries(searchSkills().map(id => [id, count + (skills[id]?.total ?? 0)])) : await bestChecks(token.actor, count);
  const { found } = await resolveSearch(token, scores, 0, given !== take);
  return { success: found.length > 0 };
}

export function registerHideSearchActions() {
  registerAction("act", actAction);
  // Raised by the catalogue when an action has been carried out (services/genericActions/registry.ts)
  registerEvent("acts", { label: "The creature takes a generic action (event.action: its id; event.provider: what carried it out, none for the built in way)" });
  registerAction("search", searchAction);
}
