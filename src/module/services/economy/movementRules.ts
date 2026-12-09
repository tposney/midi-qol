/* The movement budget's pure parts (unit-tested) */

/** Allowed and remaining for a speed, the movement spent and the dashes taken */
export function movementBudget(spent: number, speed: number, dashes: number): { allowed: number, remaining: number } {
  const allowed = Math.max(0, speed) * (1 + Math.max(0, dashes));
  return { allowed, remaining: Math.max(0, allowed - Math.max(0, spent)) };
}

/** dnd5e 6.1's shared Dashing and Disengaged effects (its effects compendium), which its items' activities apply */
const SHARED_EFFECTS: Record<string, "dash" | "disengage"> = {
  "Compendium.dnd5e.effects.ActiveEffect.XoEv3BmHKAGLFX3m": "dash",
  "Compendium.dnd5e.effects.ActiveEffect.DovP6Uo8YmIohHeK": "disengage"
};

/**
 * The Dash and Disengage an activity takes: dnd5e's shared Dashing / Disengaged effects it applies (Monk's Focus,
 * Cunning Action), else by its identifier or name, or its item's when it is the item's only one
 */
export function actionKindsOf(activity: { name?: string | null, identifier?: string, item?: Item.Implementation, effects?: readonly { uuid?: string }[] } | undefined): ("dash" | "disengage")[] {
  if (!activity) return [];
  const shared = (activity.effects ?? []).flatMap(e => SHARED_EFFECTS[e.uuid ?? ""] ?? []);
  if (shared.length) return [...new Set(shared)];
  const words = [activity.identifier, activity.name].map(w => String(w ?? "").trim().toLowerCase());
  const item = activity.item;
  const activities = (item?.system as { activities?: { size?: number } } | undefined)?.activities;
  if (item && (activities?.size ?? 0) <= 1) words.push(String((item.system as { identifier?: string }).identifier ?? "").toLowerCase());
  if (words.includes("dash")) return ["dash"];
  if (words.includes("disengage")) return ["disengage"];
  return [];
}

