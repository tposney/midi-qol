import type { TurnModel } from "../../services/turnModel/model.js";

/*
 * midi's hub is made of sections. A section renders its HTML
 * from the creature's turn model; its buttons carry core's `data-action` (its own actions, or the hub's: use, generic action,
 * dash, disengage, endTurn...). midi's own are sections like any other: a module adds one, replaces one (the same id)
 * or a table turns one off (hub settings).
 *
 *   MidiQOL.hub.sections.register({ id: "my-module.notes", area: "right", order: 70,
 *     render: ({ actor }) => `<div>${actor.name}</div>`, actions: { ping: ({ token }) => … } });
 */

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
export interface HubMenuEntry { label: string, icon: string, run(event: Event): unknown }

const sections = new Map<string, HubSection>();
let changed: (() => void) | undefined;

export function registerHubSection(section: HubSection): () => void {
  sections.set(section.id, section);
  changed?.();
  return () => { if (sections.get(section.id) === section) { sections.delete(section.id); changed?.(); } };
}

export function hubSections(): HubSection[] {
  return [...sections.values()].sort((a, b) => a.order - b.order);
}

export function onSectionsChanged(callback: () => void) { changed = callback; }

export const escape = (value: unknown) => foundry.utils.escapeHTML(String(value ?? ""));

/** A labelled row: the label (html), then what it holds */
export const hubRow = (label: string, inner: string, cls = "", attrs = "") =>
  `<div class="midi-hub-row${cls ? ` ${cls}` : ""}"${attrs}><span class="midi-hub-label">${label}</span>${inner}</div>`;
/** A link running a hub action: its Font Awesome icon, its tooltip (a localization key), then any text */
export const iconLink = (action: string, icon: string, tip: string, { cls = "", attrs = "", text = "" } = {}) =>
  `<a${cls ? ` class="${cls}"` : ""} data-action="${action}"${attrs} data-tooltip="${escape(game.i18n?.localize(tip) ?? tip)}"><i class="fa-solid ${icon}"></i>${text ? ` ${text}` : ""}</a>`;
/** A note: its icon, then its html */
export const hubNote = (icon: string, html: string, cls = "") => `<div class="midi-hub-note${cls ? ` ${cls}` : ""}"><i class="${icon}"></i> ${html}</div>`;

/** The tabs a cost filter narrows (each item type's list); any other tab clears it */
export const LISTS = ["weapons", "spells", "features", "items"] as const;
export type List = typeof LISTS[number];
export const isList = (tab: string): tab is List => (LISTS as readonly string[]).includes(tab);
