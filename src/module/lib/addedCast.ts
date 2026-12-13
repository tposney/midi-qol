import type { Activity } from "../../globals.js";
import type { Workflow } from "../Workflow.js";
import { tagValue } from "./tags.js";
import { raiseCast } from "./entries/useEvents.js";
import { withCastView } from "./entries/castReactions.js";
import { issuePolicy, issues } from "../services/economy/issues.js";
import { spend } from "../services/economy/ledger.js";

/*
 * A spell added to another activity's use (a smite taken on a weapon's hit, lib/addedActivities.ts) is cast: rules on
 * "casts a spell", the one spell slot per turn rule and reactions to a spell being cast (Counterspell) see it as they
 * see any casting. They read a use: this is the weapon's use seen as the spell's casting (its item, activity and
 * level; no tags kept from the weapon's), which a reaction can make fail without failing the weapon's use.
 */

type Spell = Activity & { item: Item.Implementation & { system: { level?: number } } };

/** The weapon's use seen as the casting of `activity` at `level`; `countered` once a reaction made it fail */
function castView(workflow: Workflow, activity: Activity, level: number | undefined): { view: Workflow, countered(): string | undefined } {
  const item = (activity as Spell).item;
  const baseLevel = Number(item.system.level) || 0;
  const castLevel = level ?? baseLevel;
  let failed: string | undefined;
  const own: Record<string | symbol, unknown> = {
    id: `${workflow.id}#cast:${activity.uuid}`, item, activity, itemUuid: item.uuid, spellLevel: castLevel,
    castData: { baseLevel, castLevel, scaling: Math.max(0, castLevel - baseLevel), itemUuid: item.uuid },
    tagSnapshots: [], recordTagSnapshot: () => undefined,
    fail: async (reason: string) => { failed ??= reason; }
  };
  // The use's methods run on the use itself (its private state); only what names the spell is the view's
  const view = new Proxy(workflow, {
    get(target, key) {
      if (key in own) return own[key];
      const value: unknown = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    }
  });
  return { view, countered: () => failed };
}

const SLOT_ISSUE = "leveledSpellThisTurn";

/**
 * Whether the spell can't be added now: a spell slot was already spent this turn and the rule is acted on (the
 * action economy set to warn or enforce; shown only: it may)
 */
export async function addedCastRefused(workflow: Workflow, activity: Activity, level?: number): Promise<boolean> {
  const { view } = castView(workflow, activity, level);
  const raised = await issues(activity, { workflow: view, only: [SLOT_ISSUE] });
  return raised.some(issue => ["warn", "enforce"].includes(issuePolicy(issue, workflow.actor)));
}

/**
 * The spell is cast as part of the use: the `casts` event, then the reactions to a spell being cast
 * @returns why it failed (a Counterspell's name) when a reaction countered it; undefined: it is cast, and counts as
 * the turn's spell slot
 */
export async function announceAddedCast(workflow: Workflow, activity: Activity, level?: number): Promise<string | undefined> {
  const { view, countered } = castView(workflow, activity, level);
  await withCastView(view, () => raiseCast(view));
  if (countered() !== undefined) return countered();
  if (workflow.inCombat && workflow.isTurn && Number(tagValue(view, "use.spellSlot") ?? 0) > 0)
    await spend(workflow.actor, "action", { count: 0, counters: { leveledSpell: true } });
  return undefined;
}
