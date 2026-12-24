import { grantAttacks } from "../../services/economy/cost.js";
import { budget, spend, type BudgetKindId } from "../../services/economy/ledger.js";
import { registerAction, type ActionResult, type ActionRun } from "./engine.js";
import { actorsFor } from "./useEvents.js";

/*
 * `{ grantAttacks: { count, filter, kind?, spends? } }`: the entry's actor may make `count` more attacks this turn
 * (a formula in the rule's data: "@self.scale.monk.flurry-of-blows", "2 + (@self.classes.monk.levels >= 10 ? 1 : 0)"),
 * with attacks `filter` allows (unarmed, light, weapon, an item identifier), on `kind`'s window (default: the kind the
 * use spent: Flurry of Blows' bonus action), each spending `spends` (default nothing: the use paid; Two-Weapon
 * Fighting's off-hand attack: "bonus"). Granted attacks are used before the action (services/economy/cost.ts).
 */

const KINDS: readonly BudgetKindId[] = ["action", "bonus", "reaction"];

function useKind(run: ActionRun): BudgetKindId {
  const activation = (run.context.workflow?.activity as { activation?: { type?: string } } | undefined)?.activation?.type;
  return KINDS.includes(activation as BudgetKindId) ? activation as BudgetKindId : "action";
}

async function count(value: unknown, run: ActionRun): Promise<number> {
  if (typeof value === "number") return value;
  if (typeof value !== "string" || !value.trim()) return 0;
  try { return (await new Roll(value, run.conditionData).evaluate()).total ?? 0; }
  catch { return 0; }
}

/** `{ type: "grantAttacks", count, filter?, kind?, spends? }`: `count` more attacks (`filter`: weapon, unarmed or light) in the bearer's action, bonus action or reaction (`kind`; default the use's), optionally spending another (`spends`) */
async function grantAttacksAction(run: ActionRun) {
  const spec = run.action as { count?: unknown, filter?: string, kind?: string, spends?: string };
  const actor = run.found.actor ?? run.context.actor;
  const n = await count(spec.count ?? 1, run);
  if (!actor || !(n > 0)) return { success: false };
  const kind = KINDS.includes(spec.kind as BudgetKindId) ? spec.kind as BudgetKindId : useKind(run);
  const spends = KINDS.includes(spec.spends as BudgetKindId) ? spec.spends as BudgetKindId : undefined;
  await grantAttacks(actor, { kind, count: n, filter: spec.filter || "weapon", ...(spends ? { spends } : {}) });
  return { success: true };
}

/**
 * `{ type: "spend", kind, to? }`: the subjects (default the bearer) spend an action, bonus action or reaction (`kind`). A
 * success when each had it left, which picks `then` (Dissonant Whispers' target flees only with its Reaction).
 */
async function spendAction(run: ActionRun): Promise<ActionResult> {
  const kind = KINDS.includes(run.action.kind as BudgetKindId) ? run.action.kind as BudgetKindId : "action";
  const actors = actorsFor(run.action.to, run, "self").filter(Boolean);
  let spent = actors.length > 0;
  for (const actor of actors) {
    if (budget(actor, kind).exhausted) spent = false;
    else await spend(actor, kind);
  }
  return { success: spent };
}

export function registerEconomyActions() {
  registerAction("grantAttacks", grantAttacksAction);
  registerAction("spend", spendAction);
}
