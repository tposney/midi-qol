import type { Entry } from "./types.js";

/*
 * An area's rules in their first form (`regionBehavior.rules`: a trigger, one of three actions, an activity or effect
 * of the item) read as entries at the area's events. Pure: no Foundry.
 */

/** The area's events, by the region event that raises each */
export const AREA_EVENTS = Object.freeze({ entry: "area.entered", exit: "area.left", turnStart: "area.turnStart", turnEnd: "area.turnEnd", moved: "area.moved" } as const);
export type AreaTrigger = keyof typeof AREA_EVENTS;
const AREA_EVENT_IDS: readonly string[] = Object.values(AREA_EVENTS);
export const isAreaEvent = (eventId: unknown): boolean => typeof eventId === "string" && AREA_EVENT_IDS.includes(eventId);
/** Whether an entry answers any of the area's events */
export const onArea = (entry: { on?: unknown }): boolean => [entry.on].flat().some(isAreaEvent);

export interface RegionRule { trigger?: string, action?: string, targetId?: string }

/** The entries' ids: `region.<n>`, the rule's place in the list */
export const REGION_RULE_ID = "region.";

export function regionRulesAsEntries(rules: readonly RegionRule[] | undefined | null): Entry[] {
  const entries: Entry[] = [];
  (rules ?? []).forEach((rule, index) => {
    const on = AREA_EVENTS[rule?.trigger as AreaTrigger];
    const target = typeof rule?.targetId === "string" ? rule.targetId : "";
    if (!on || !target) return;
    const id = `${REGION_RULE_ID}${index}`;
    if (rule.action === "useActivity") entries.push({ id, on, do: [{ type: "use", activity: target }] });
    else if (rule.action === "applyEffect") entries.push({ id, on, do: [{ type: "effect", mode: "apply", what: target, to: "target" }] });
    else if (rule.action === "removeEffect") entries.push({ id, on, do: [{ type: "effect", mode: "remove", what: target, to: "target" }] });
  });
  return entries;
}
