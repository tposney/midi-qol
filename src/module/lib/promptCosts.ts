import type { Activity } from "../../globals.js";
import type { BonusCost } from "../services/rollBonuses/rules.js";
import { budget } from "../services/economy/ledger.js";
import { usesOf as heldUses } from "./usableNow.js";

/*
 * What a prompt row costs (a bonus, a reaction activity, an offer): its badges, and the pools it draws on with what is
 * left in each (the Bonus Action, the reactions left, an item's uses, a spell slot). Rows that draw on one pool can be
 * ticked together only while the pool covers them (wirePools): two smites both need the one Bonus Action, so they are
 * one choice; a creature with two reactions left may take two. Whatever the prompt, from what its rows consume.
 */

/** The pools a row draws on, by key (`<owner>|<kind>.<name>`): how much it takes and how much is left */
export type PromptPools = Record<string, { amount: number, left: number }>;

export interface PromptCost { badges: string[], reaction: boolean, pools: PromptPools }

/** A row's pools as its data attribute; none: no attribute */
export const poolsAttr = (pools: PromptPools | undefined): string | undefined => pools && Object.keys(pools).length ? JSON.stringify(pools) : undefined;

type Owner = Actor.Implementation | null | undefined;
const ownerKey = (owner: Owner) => owner?.uuid ?? "";
const ACTION_KINDS: Record<string, "action" | "bonus" | "reaction"> = { action: "action", bonus: "bonus", reaction: "reaction" };

/** How many of an action kind the creature has left (its economy budget); 1 when there is no creature to ask */
export function actionsLeft(owner: Owner, kind: string): number {
  const id = ACTION_KINDS[kind];
  if (!owner || !id) return 1;
  const state = budget(owner, id);
  return state.exhausted ? 0 : Math.max(0, state.max - state.used);
}

/** The pool of an action kind for a creature: one of it taken */
export const actionPool = (owner: Owner, kind: string, amount = 1): PromptPools => ({ [`${ownerKey(owner)}|actions.${kind}`]: { amount, left: actionsLeft(owner, kind) } });

/** A row a prompt shows for another part (a failed save's reactions in its bonus prompt) */
export interface PromptRow {
  id: string, label: string, img?: string, tooltip?: string, badges: string[], /** Its pools (poolsAttr) */ pools?: string, checked?: boolean,
  standingKey?: string, standingLabel?: string, choice?: string, choices?: { value: string, label: string }[]
}

/** Rows shown in a bonus prompt for another part: what was ticked comes back in `chosen` (undefined: not answered) */
export interface PromptResponses { rows: PromptRow[], chosen?: string[], shown?: boolean }

const localize = (key: string, data?: Record<string, string | number>) =>
  (data ? game.i18n?.format(key, Object.fromEntries(Object.entries(data).map(([k, v]) => [k, String(v)]))) : game.i18n?.localize(key)) ?? key;

function activationLabel(type: string): string {
  const types = (CONFIG as unknown as { DND5E?: { activityActivationTypes?: Record<string, { label?: string }> } }).DND5E?.activityActivationTypes;
  return localize(types?.[type]?.label ?? type);
}

/**
 * A bonus's declared cost (rollBonuses) as badges and pools
 * @param cost its cost: each resource's amount and what is available
 * @param owner whose resources pay for it
 */
export function bonusCostBadges(cost: BonusCost | undefined, owner?: Owner): PromptCost {
  const badges: string[] = [];
  let reaction = false;
  const pools: PromptPools = {};
  for (const type of ["actions", "itemUses", "activityUses", "spellSlots", "attribute", "hitDice"] as const)
    for (const [key, entry] of Object.entries(cost?.[type] ?? {}))
      if (entry?.cost) pools[`${ownerKey(owner)}|${type}.${key}`] = { amount: entry.cost, left: entry.available };
  for (const [key, entry] of Object.entries(cost?.actions ?? {})) {
    if (!entry?.cost) continue;
    if (key === "reaction") reaction = true;
    badges.push(activationLabel(key === "bonus" ? "bonus" : key));
  }
  for (const [uuid, entry] of [...Object.entries(cost?.itemUses ?? {}), ...Object.entries(cost?.activityUses ?? {})]) {
    if (!entry?.cost) continue;
    const doc = fromUuidSync(uuid, { strict: false }) as { name?: string } | null;
    badges.push(localize("midi-qol.Prompt.Cost.Spend", { cost: entry.cost, name: doc?.name ?? "" }).trim());
  }
  for (const [slot, entry] of Object.entries(cost?.spellSlots ?? {})) {
    if (!entry?.cost) continue;
    const level = Number(slot.replace(/^spell/, ""));
    badges.push(Number.isFinite(level) && level > 0 ? localize("midi-qol.Prompt.Cost.Slot", { level }) : slot);
  }
  for (const [path, entry] of Object.entries(cost?.attribute ?? {})) {
    if (!entry?.cost) continue;
    badges.push(localize("midi-qol.Prompt.Cost.Spend", { cost: entry.cost, name: path.split(".").at(-1) ?? path }));
  }
  for (const [die, entry] of Object.entries(cost?.hitDice ?? {})) {
    if (entry?.cost) badges.push(localize("midi-qol.Prompt.Cost.Spend", { cost: entry.cost, name: die }));
  }
  return { badges, reaction, pools };
}

type Uses = { max?: number | string | null, value?: number | null };

/**
 * A reaction activity's cost: its activation, its uses or its item's, a spell's slot level
 * @param usedAs the activation it is taken with, when not its own: a reaction prompt's rows are reactions (an
 *   opportunity attack's Action attack, a readied action), so they draw on the reaction, not the Action
 */
export function activityCostBadges(activity: Activity, { usedAs }: { usedAs?: string } = {}): PromptCost {
  const badges: string[] = [];
  const { activation, uses: ownUses } = activity as { activation?: { type?: string }, uses?: Uses };
  const type = usedAs ?? activation?.type;
  if (type && type !== "none" && type !== "special") badges.push(activationLabel(type));
  const item = activity.item;
  const system = item?.system as { uses?: Uses, level?: number } | undefined;
  const usesOf = (uses?: Uses) => uses?.max ? localize("midi-qol.Prompt.Cost.Uses", { value: uses.value ?? 0, max: uses.max }) : undefined;
  const uses = usesOf(ownUses) ?? usesOf(system?.uses);
  if (uses) badges.push(uses);
  const level = String(item?.type) === "spell" ? system?.level ?? 0 : 0;
  if (level > 0) badges.push(localize("midi-qol.Prompt.Cost.Slot", { level }));
  // Its activation, and its uses or its item's (a slot is chosen as it is cast)
  const owner = activity.actor ?? item?.actor ?? undefined;
  const pools: PromptPools = type && type in ACTION_KINDS ? actionPool(owner, type) : {};
  const held = heldUses(activity);
  const holder = (held?.holder as { uuid?: string | null } | undefined)?.uuid;
  if (held && holder) pools[`${ownerKey(owner)}|uses.${holder}`] = { amount: 1, left: held.value };
  return { badges, reaction: type === "reaction", pools };
}

/**
 * An offer's declared cost
 * @param cost the actions it takes
 * @param owner whose actions
 */
export function offerCostBadges(cost: { actions?: Partial<Record<string, number>> } | undefined, owner?: Owner): PromptCost {
  const badges: string[] = [];
  let reaction = false;
  let pools: PromptPools = {};
  for (const [key, count] of Object.entries(cost?.actions ?? {})) {
    if (!count) continue;
    if (key === "reaction") reaction = true;
    badges.push(activationLabel(key));
    pools = { ...pools, ...actionPool(owner, key, count) };
  }
  return { badges, reaction, pools };
}

/**
 * Rows drawing on one pool (`data-pools`) can be ticked together only while the pool covers them: ticking one that
 * doesn't fit unticks the earlier ones on that pool (one that can't be paid at all stays unticked). A row is drawn as
 * one of a choice (`midi-qol-pick-one`, a radio button's look, still clearable) when no two rows fit a pool it draws
 * on, and dimmed while another row has taken what it needs. For any prompt whose inputs carry `data-pools`.
 * @param element the prompt
 */
export function wirePools(element: HTMLElement) {
  const inputs = Array.from(element.querySelectorAll<HTMLInputElement>("input[data-pools]"));
  if (!inputs.length) return;
  const poolsOf = new Map<HTMLInputElement, PromptPools>();
  for (const input of inputs) {
    try { poolsOf.set(input, JSON.parse(input.dataset.pools ?? "{}") as PromptPools); } catch { poolsOf.set(input, {}); }
  }
  const amount = (input: HTMLInputElement, key: string) => poolsOf.get(input)?.[key]?.amount ?? 0;
  const left = (key: string) => Math.min(...inputs.map(input => poolsOf.get(input)?.[key]?.left ?? Infinity));
  const drawing = (key: string) => inputs.filter(input => amount(input, key) > 0);
  const taken = (key: string, except?: HTMLInputElement) => drawing(key).filter(input => input.checked && input !== except).reduce((sum, input) => sum + amount(input, key), 0);
  // The order rows were ticked in: the earliest gives way
  const order: HTMLInputElement[] = inputs.filter(input => input.checked);
  const refresh = () => {
    for (const input of inputs) {
      const keys = Object.keys(poolsOf.get(input) ?? {});
      const pickOne = keys.some(key => {
        const amounts = drawing(key).map(other => amount(other, key)).sort((a, b) => a - b);
        return amounts.length > 1 && amounts[0] + amounts[1] > left(key);
      });
      input.classList.toggle("midi-qol-pick-one", pickOne);
      const excluded = !input.checked && keys.some(key => taken(key) + amount(input, key) > left(key));
      (input.closest("li") ?? input.closest("label"))?.classList.toggle("midi-qol-prompt-excluded", excluded);
    }
  };
  for (const input of inputs) input.addEventListener("change", () => {
    const at = order.indexOf(input);
    if (at >= 0) order.splice(at, 1);
    if (input.checked) {
      for (const key of Object.keys(poolsOf.get(input) ?? {})) {
        while (input.checked && taken(key) > left(key)) {
          const earlier = order.find(other => other !== input && other.checked && amount(other, key) > 0);
          if (earlier) { earlier.checked = false; order.splice(order.indexOf(earlier), 1); earlier.dispatchEvent(new Event("midi-qol-unticked", { bubbles: true })); }
          else input.checked = false;
        }
      }
      if (input.checked) order.push(input);
    }
    refresh();
  });
  refresh();
}

/** @deprecated wirePools */
export const wirePickOne = wirePools;
