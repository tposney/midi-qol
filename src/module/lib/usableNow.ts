import { isUnprepared } from "./afterCast.js";
import type { Activity } from "../../globals.js";
import { maxCastLevel } from "../utils.js";

type UsableActivity = Activity & {
  activity?: { id?: string },
  relativeUUID?: string
} & ConsumingActivity;

/**
 * Whether the creature could use the activity now, the action economy aside (MidiQOL.economy.usableNow): dnd5e
 * allows it, an attuned item, a prepared spell with a slot of its level or higher, and dnd5e's consumption check
 * passes (uses, quantity). A forward (dnd5e's free casting of a granted spell) is checked as the activity it forwards
 * to, paying the forward's consumption, with no slot.
 * @param activity the activity
 * @param actor the creature (default: the activity's)
 * @param options `ignoreSpellLimits`: a spell's preparation, slot and consumption not checked (*Ignore spell reaction restriction*)
 */
export async function usableNow(activity: UsableActivity, actor: Actor.Implementation | undefined = activity.actor ?? undefined,
  options: { ignoreSpellLimits?: boolean } = {}): Promise<boolean> {
  const item = activity.item as Item.Implementation | undefined;
  if (!item || !actor || activity.canUse === false || item.getFlag("dnd5e", "cachedFor")) return false;
  const system = item.system as { prepared?: number, method?: string, level?: number, attuned?: boolean, attunement?: string,
    activities?: { get(id: string): UsableActivity | undefined } };
  if (system.attunement === "required" && !system.attuned) return false;
  const forwarded = activity.type === "forward" ? system.activities?.get(activity.activity?.id ?? "") : undefined;
  if (activity.type === "forward" && !forwarded) return false;
  const isSpell = (item.type as string) === "spell";
  if (isSpell && options.ignoreSpellLimits) return true;
  if (isSpell) {
    if (isUnprepared(item)) return false;
    if (!forwarded && (system.level ?? 0) > 0 && !["atwill", "innate"].includes(system.method ?? "") && (system.level ?? 0) > maxCastLevel(actor)) return false;
  }
  const checked = forwarded ?? activity;
  const config = usageConfigFor<{ consume?: object }>(checked, forwarded
    ? { create: false, cause: { activity: activity.relativeUUID }, consume: { resources: false, spellSlot: false } }
    : { create: false });
  if (isSpell) foundry.utils.setProperty(config, "consume.spellSlot", false);
  return !(await consumptionErrors(checked, config)).length;
}

type ConsumingActivity = { _prepareUsageConfig?(config: object): object, _prepareUsageUpdates?(config: object, options: object): Promise<unknown> };

/**
 * dnd5e's usage config for the activity from a partial one (its own defaults filled in, per activity type). With
 * consumptionErrors, the one place midi reads dnd5e's consumption internals: dnd5e has no public check that a use's
 * costs can be paid without spending them (review on dnd5e upgrades).
 */
export function usageConfigFor<T extends object = object>(activity: ConsumingActivity, config: object): T {
  return (activity._prepareUsageConfig?.(config) ?? config) as T;
}

/** dnd5e's reasons the costs under `config` (from usageConfigFor) can't be paid now; none when they can. Nothing is spent */
export async function consumptionErrors(activity: ConsumingActivity, config: object): Promise<Error[]> {
  const result = await activity._prepareUsageUpdates?.(config, { returnErrors: true });
  return Array.isArray(result) ? result : [];
}

/** dnd5e's check that the activity's consumption can be paid under `config` (its usage config); nothing is spent */
export async function canConsume(activity: UsableActivity, config: object): Promise<boolean> {
  return !(await consumptionErrors(activity, usageConfigFor(activity, config))).length;
}

type UsesData = { value?: number, max?: number | string | null, spent?: number };
type UsesHolder = { uuid?: string | null, update?(data: object): Promise<unknown>, uses?: UsesData, system?: { uses?: UsesData } };

export interface Uses {
  /** The activity or item whose uses they are */
  holder: Item.Implementation | Activity;
  kind: "activity" | "item";
  value: number;
  max: number;
  spent: number;
  /** Spend up to `n` (default 1), no more than are left: how many were spent */
  spend(n?: number): Promise<number>;
  /** Give back up to `n` (default 1) */
  refund(n?: number): Promise<void>;
}

/**
 * The uses that count for an activity or item (MidiQOL.economy.uses): an activity's own when it has them, else its
 * item's; an item's. None when neither has a maximum.
 * @param document an activity or an item
 * @param options `itemOnly`: an activity's item's uses, not its own
 */
export function usesOf(document: Activity | Item.Implementation | null | undefined, options: { itemOnly?: boolean } = {}): Uses | undefined {
  if (!document) return undefined;
  const isItem = document instanceof Item;
  const activity = isItem ? undefined : document as UsesHolder;
  const own = !options.itemOnly && activity?.uses?.max ? activity : undefined;
  const item = (isItem ? document : (document as Activity).item) as UsesHolder | undefined;
  const holder = own ?? (item?.system?.uses?.max ? item : undefined);
  if (!holder) return undefined;
  const data = (own ? own.uses : holder.system?.uses) as UsesData;
  const path = own ? "uses.spent" : "system.uses.spent";
  const spent = Number(data.spent ?? 0);
  const value = Number(data.value ?? 0);
  return {
    holder: holder as Item.Implementation | Activity, kind: own ? "activity" : "item", value, max: Number(data.max) || 0, spent,
    async spend(n = 1) {
      const taken = Math.max(0, Math.min(n, value));
      if (taken) await holder.update?.({ [path]: spent + taken });
      return taken;
    },
    async refund(n = 1) {
      if (n > 0) await holder.update?.({ [path]: Math.max(0, spent - n) });
    }
  };
}
