import type { TurnModel } from "../../services/turnModel/model.js";
export type HubArea = "left" | "center" | "right";
export interface HubContext {
    actor: Actor.Implementation;
    token?: TokenDocument.Implementation;
    model: TurnModel;
    /** The viewer is a GM */
    gm: boolean;
    /** The viewer owns the creature */
    owner: boolean;
    /** The open tab of the things-to-use section */
    tab: string;
    /** The cost filter (action, bonus, reaction...; "" for all) */
    filter: string;
    /** Re-render the hub */
    refresh(): void;
    /** The drawer (a tab or a filter, above the bar) is pinned open */
    pinned: boolean;
    /** After a use from the hub: the drawer closes unless pinned */
    afterUse(): void;
}
export interface HubSection {
    id: string;
    area: HubArea;
    /** Lower first within its area */
    order: number;
    /** Shown only when this holds (default: always) */
    when?(ctx: HubContext): boolean;
    render(ctx: HubContext): string | Promise<string>;
    /** Its own `data-hub-action` handlers */
    actions?: Record<string, (ctx: HubContext, target: HTMLElement, event: Event) => unknown>;
}
export declare function registerHubSection(section: HubSection): () => void;
export declare function hubSections(): HubSection[];
export declare function onSectionsChanged(callback: () => void): void;
export declare const escape: (value: unknown) => string;
