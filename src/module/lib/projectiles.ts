import { MODULE_ID } from "../../midi-qol.js";
import type { Activity } from "../../globals.js";
import { Workflow } from "../Workflow.js";

/** Weapon types whose Thrown property doesn't make them ordinary projectiles: a giant's boulder, an improvised rock, a siege engine's */
const NOT_PROJECTILES = new Set(["natural", "improv", "siege"]);

/**
 * Whether a use is an ordinary projectile (Wind Wall): a weapon attack with an Ammunition weapon (ranged), or with a Thrown
 * one that isn't natural, improvised or siege, thrown (its use's attack mode) or ranged. `flags.midi-qol.projectile`
 * (true or false) on the item decides instead.
 */
export function isProjectileUse(activity: Activity | undefined | null, workflow?: Workflow): boolean {
  const item = (activity as { item?: Item.Implementation } | undefined)?.item;
  const set = item?.getFlag(MODULE_ID, "projectile" as never) as unknown;
  if (typeof set === "boolean") return set;
  const attack = (activity as { attack?: { type?: { value?: string, classification?: string } } } | undefined)?.attack?.type;
  // dnd5e's item types (weapon) aren't in the core types
  const itemType: string = item?.type ?? "";
  if (itemType !== "weapon" || attack?.classification !== "weapon") return false;
  const system = item!.system as { type?: { value?: string }, properties?: Set<string> };
  const ranged = attack.value === "ranged";
  if (system.properties?.has("amm")) return ranged;
  if (!system.properties?.has("thr") || NOT_PROJECTILES.has(system.type?.value ?? "")) return false;
  if (ranged) return true;
  // The use's attack mode: its attack roll's, else the one it was asked for (before the roll: its targets)
  const use = workflow ?? Workflow.workflowFor(activity);
  const mode = (use?.attackRoll?.options as { attackMode?: string } | undefined)?.attackMode ?? use?.workflowOptions?.attackMode ?? use?.attackMode;
  return !!mode?.startsWith("thrown");
}
