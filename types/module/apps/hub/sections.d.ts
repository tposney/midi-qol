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
    /** The Spells drawer's level filter ("0" cantrips, "1"...; "" for all) */
    spellLevel: string;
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
    /** Its own `data-action` handlers (left click); `remove`, `hide` and `handsRemoveSet` are also the right-click menu's */
    actions?: Record<string, (ctx: HubContext, target: HTMLElement, event: Event) => unknown>;
    /** Right-click menu entries for one of its elements, listed before the hub's own (Remove from the bar...) */
    menu?(ctx: HubContext, target: HTMLElement): HubMenuEntry[];
}
/** A section's right-click menu entry: its label (shown as given), Font Awesome icon classes, what it does */
export interface HubMenuEntry {
    label: string;
    icon: string;
    run(event: Event): unknown;
}
export declare function registerHubSection(section: HubSection): () => void;
export declare function hubSections(): HubSection[];
export declare function onSectionsChanged(callback: () => void): void;
export declare const escape: (value: unknown) => string;
/** A labelled row: the label (html), then what it holds */
export declare const hubRow: (label: string, inner: string, cls?: string, attrs?: string) => string;
/** A link running a hub action: its Font Awesome icon, its tooltip (a localization key), then any text */
export declare const iconLink: (action: string, icon: string, tip: string, { cls, attrs, text }?: {
    cls?: string | undefined;
    attrs?: string | undefined;
    text?: string | undefined;
}) => string;
/** A note: its icon, then its html */
export declare const hubNote: (icon: string, html: string, cls?: string) => string;
/** The tabs a cost filter narrows (each item type's list); any other tab clears it */
export declare const LISTS: readonly ["weapons", "spells", "features", "items"];
export type List = typeof LISTS[number];
export declare const isList: (tab: string) => tab is List;
