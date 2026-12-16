import type { Entry } from "./types.js";
/** The area's events, by the region event that raises each */
export declare const AREA_EVENTS: Readonly<{
    readonly entry: "area.entered";
    readonly exit: "area.left";
    readonly turnStart: "area.turnStart";
    readonly turnEnd: "area.turnEnd";
    readonly moved: "area.moved";
}>;
export type AreaTrigger = keyof typeof AREA_EVENTS;
export declare const isAreaEvent: (eventId: unknown) => boolean;
/** Whether an entry answers any of the area's events */
export declare const onArea: (entry: {
    on?: unknown;
}) => boolean;
export interface RegionRule {
    trigger?: string;
    action?: string;
    targetId?: string;
}
/** The entries' ids: `region.<n>`, the rule's place in the list */
export declare const REGION_RULE_ID = "region.";
export declare function regionRulesAsEntries(rules: readonly RegionRule[] | undefined | null): Entry[];
