import { i18n, i18nFormat } from "../../../midi-qol.js";
import { turnModelApi, type TurnModel } from "../../services/turnModel/model.js";
import { escape, hubSections, iconLink, isList, onSectionsChanged, type HubContext, type HubSection } from "./sections.js";
import { preview } from "../../lib/preview.js";
import type { Activity } from "../../../globals.js";
import { hudApi } from "../../services/turnModel/hud.js";
import { useOrPrime } from "../../services/clickToAttack/service.js";
import { averageBonus, clearHighlights, coordinationLines, hitChance, showHighlights, validTargets } from "./targetHighlight.js";
import { reveals } from "../../services/revealPolicy/service.js";
import { applyLayout, collapsedOn, COLLAPSED_SETTING, hubScale, keysOn, turnCardOn } from "./layout.js";
import { incomingRequests } from "../../lib/requests.js";
import { skillTooltip } from "./outOfCombat.js";

/*
 * midi's hub: where a creature's turn is run from, for players and (for the selected NPC) the GM. It only displays and
 * launches: it reads the turn model, and every button goes through `activity.use` or a generic action, so other modules'
 * hooks fire as for any use. Its parts are sections (sections.ts). Docked at the bottom (a HUD provider replacing the
 * hotbar) or popped out as a window (a user flag).
 */

const { ApplicationV2 } = foundry.applications.api;

type ActivityLike = Activity & { uuid: string, use(usage?: object, dialog?: object, message?: object): Promise<unknown> };

export class MidiHub extends ApplicationV2 {
  // Clicks are core's: buttons carry data-action; midi's own actions are here, a section's go to _onClickAction
  static DEFAULT_OPTIONS = {
    classes: ["midi-qol", "midi-qol-hub"],
    window: { frame: false, positioned: false },
    position: {},
    actions: {
      use: MidiHub.#onUse,
      hubTab: MidiHub.#onTab,
      filter: MidiHub.#onFilter,
      spellLevel: MidiHub.#onSpellLevel,
      filterMenu: MidiHub.#onFilterMenu,
      drawerPin: MidiHub.#onDrawerPin,
      drawerClose: MidiHub.#onDrawerClose,
      toggleWindow: MidiHub.#onToggleWindow,
      toggleCollapsed: MidiHub.#onToggleCollapsed,
      settings: MidiHub.#onSettings
    }
  };

  /** The one hub (docked or a window, as the user chose); remade when the mode changes */
  static #instance: MidiHub | undefined;
  token: TokenDocument.Implementation | undefined;
  #tab = "bar";
  #filter = "";
  #spellLevel = "";
  #pinned = false;

  /** The drawer is open: a tab other than the bar, or a cost filter */
  get drawerOpen(): boolean { return this.#tab !== "bar" || !!this.#filter; }

  closeDrawer() {
    if (!this.drawerOpen) return;
    this.#tab = "bar";
    this.#filter = "";
    this.#spellLevel = "";
    void this.render();
  }
  #model: TurnModel | undefined;

  /** Popped out as a window (the user's choice) */
  static get windowed(): boolean {
    return !!game.user?.flags?.["midi-qol"]?.hubWindow;
  }

  /** Docked (frameless, at the bottom) or a window (framed, movable, resizable, themed as core's pop-outs) */
  static #options(windowed: boolean): object {
    return windowed
      ? { id: "midi-qol-hub", window: { frame: true, positioned: true, title: "midi-qol.Hub.Title", icon: "fa-solid fa-chess-knight", resizable: true, minimizable: true }, position: { width: 760, height: "auto" } }
      : { id: "midi-qol-hub" };
  }

  static get instance(): MidiHub {
    return MidiHub.#instance ??= new MidiHub(MidiHub.#options(MidiHub.windowed) as never);
  }

  /** The hub when one is shown */
  static get shown(): MidiHub | undefined {
    return MidiHub.#instance?.rendered ? MidiHub.#instance : undefined;
  }

  /** Docked <-> window: this hub closed and discarded, one made in the other mode for the same token */
  static async switchMode() {
    const token = MidiHub.#instance?.token;
    await MidiHub.#instance?.close();
    MidiHub.#instance = undefined;
    await game.user?.setFlag("midi-qol", "hubWindow", !MidiHub.windowed);
    await MidiHub.instance.show(token);
  }

  get actor(): Actor.Implementation | undefined {
    return (this.token?.actor ?? undefined) as Actor.Implementation | undefined;
  }

  async show(token: TokenDocument.Implementation | undefined) {
    if (token !== this.token) { this.#filter = ""; this.#spellLevel = ""; }
    this.token = token;
    if (!token?.actor) { if (this.rendered) await this.close(); return; }
    await this.render({ force: true });
  }

  #context(model: TurnModel): HubContext {
    const actor = this.actor!;
    return {
      actor, token: this.token, model, gm: !!game.user?.isGM, owner: !!actor.isOwner, tab: this.#tab, filter: this.#filter, spellLevel: this.#spellLevel,
      refresh: () => { void this.render(); },
      pinned: this.#pinned,
      afterUse: () => { if (!this.#pinned) this.closeDrawer(); }
    };
  }

  async _prepareContext(): Promise<Record<string, unknown>> {
    const token = this.token;
    this.#model = token ? await turnModelApi.get(token) : undefined;
    return {};
  }

  async _renderHTML(): Promise<string> {
    const model = this.#model;
    if (!model || !this.actor) return "";
    const ctx = this.#context(model);
    const areas: Record<string, string[]> = { left: [], center: [], right: [] };
    for (const section of hubSections()) {
      try {
        if (section.when && !section.when(ctx)) continue;
        const html = await section.render(ctx);
        if (html) areas[section.area].push(`<section class="midi-hub-section" data-section="${escape(section.id)}">${html}</section>`);
      } catch (err) { console.warn(`midi-qol | hub section ${section.id}`, err); }
    }
    const windowed = MidiHub.windowed;
    // Hide / show, as the party HUD's toggle: hidden, only the button remains (with what this user is asked meanwhile)
    const toggle = (hidden: boolean) => {
      const asked = hidden ? incomingRequests().length : 0;
      return `<button type="button" class="midi-hub-toggle" data-action="toggleCollapsed" data-tooltip="${escape(i18n(hidden ? "midi-qol.Hub.Expand" : "midi-qol.Hub.Collapse"))}"><i class="fa-solid ${hidden ? "fa-chess-knight" : "fa-chevron-down"}"></i>${asked ? ` <i class="fa-solid fa-inbox"></i> ${asked}` : ""}</button>`;
    };
    if (!windowed && collapsedOn()) return `<div class="midi-hub-body midi-hub-collapsed">${toggle(true)}</div>`;
    // A window docks from its header (_renderFrame): always in sight, never under the hub's content
    const controls = `<div class="midi-hub-controls">
      ${windowed ? "" : toggle(false)}${windowed ? "" : iconLink("toggleWindow", "fa-up-right-from-square", "midi-qol.Hub.PopOut")}${iconLink("settings", "fa-gear", "midi-qol.Hud.Settings")}
    </div>`;
    return `<div class="midi-hub-body${windowed ? " midi-hub-windowed" : " midi-hub-docked"}">
      ${controls}
      ${(["left", "center", "right"] as const).filter(area => areas[area].length)
        .map(area => `<div class="midi-hub-area midi-hub-${area}">${areas[area].join("")}</div>`).join("")}
    </div>`;
  }

  _replaceHTML(result: string, content: HTMLElement) {
    content.innerHTML = result;
  }

  /** A turn's start, for the player who asked: what happened since the last one, on its card for a few seconds */
  #turnShown = "";
  #showTurnCard() {
    const combat = game.combat;
    const chip = this.element?.querySelector<HTMLElement>(".midi-hub-since-chip");
    const turn = combat ? `${combat.id}.${combat.round}.${combat.turn}.${this.token?.id ?? ""}` : "";
    if (!turnCardOn() || !this.#model?.isTurn || !chip || !turn || turn === this.#turnShown) return;
    this.#turnShown = turn;
    game.tooltip?.activate(chip, { html: chip.dataset.tooltipHtml ?? "", direction: "UP" } as never);
    // Unless the pointer has since moved it elsewhere
    window.setTimeout(() => { if (game.tooltip?.element === this.element?.querySelector(".midi-hub-since-chip") || game.tooltip?.element === chip) game.tooltip?.deactivate(); }, 5000);
  }

  /** Called when the hub is minimised or hidden to its tab (setup.ts: requests in its inbox go to their own dialogs) */
  static onHidden: (() => void) | undefined;

  /** Minimised (a window) or hidden to its tab: not where the user looks for requests */
  get hidden(): boolean { return this.minimized || collapsedOn(); }

  async minimize() {
    await super.minimize();
    MidiHub.onHidden?.();
  }

  /** Hidden to its tab or shown again (a window: minimised or restored) */
  async toggleHidden() {
    if (MidiHub.windowed) return this.minimized ? this.maximize() : this.minimize();
    const hide = !collapsedOn();
    await game.settings?.set("midi-qol", COLLAPSED_SETTING as never, hide as never);
    if (hide) MidiHub.onHidden?.();
  }

  /** After a redraw: the layout and turn card applied; docked, fitted to its space; a window, the interface's colour
   * scheme (as core's pop-outs) */
  async _onRender(context: object, options: object) {
    await super._onRender?.(context as never, options as never);
    // A redraw replaces the hovered button without a mouseout
    this.#previewing = "";
    clearHighlights();
    applyLayout(this.element);
    this.#showTurnCard();
    this.element.classList.toggle("midi-hub-is-docked", !MidiHub.windowed);
    // Drag and drop as core's hotbar: bar buttons and list entries dragged (as core drag data, so the hotbar, sheets
    // and the canvas take them too), dropped on the bar or a hand
    new foundry.applications.ux.DragDrop.implementation({
      dragSelector: "[draggable][data-uuid]",
      dropSelector: "[data-hub-drop]",
      callbacks: { dragstart: this.#onDragStart.bind(this), drop: this.#onDrop.bind(this) }
    }).bind(this.element);
    if (!MidiHub.windowed) return fitDockedSpace(this.element);
    this.element.classList.remove("theme-light", "theme-dark");
    const scheme = (game.settings?.get("core", "uiConfig") as { colorScheme?: { interface?: string } } | undefined)?.colorScheme?.interface;
    if (scheme) this.element.classList.add("themed", `theme-${scheme}`);
  }

  /** The inbox's countdowns (data-ends: when, ms), redrawn twice a second while the hub is open */
  #tick: number | undefined;
  #drawCountdowns() {
    for (const span of Array.from(this.element?.querySelectorAll<HTMLElement>("[data-ends]") ?? [])) {
      span.textContent = `${Math.max(0, Math.ceil((Number(span.dataset.ends) - Date.now()) / 1000))}s`;
    }
  }

  /** Listeners once, on the element (kept across renders: only its content is replaced) */
  #listening: AbortController | undefined;

  async _onFirstRender(context: object, options: object) {
    await super._onFirstRender?.(context as never, options as never);
    this.#tick = window.setInterval(() => this.#drawCountdowns(), 500);
    const element = this.element;
    // The hub's tooltips are drawn at the hub's size (css: .midi-hub-tooltip)
    element.dataset.tooltipClass = "midi-hub-tooltip";
    element.addEventListener("dblclick", this.#onDoubleClick, { passive: true });
    element.addEventListener("mouseover", this.#onHover);
    element.addEventListener("mouseout", this.#onHoverOut);
    // A right-click's menu (as core's hotbar): remove from the bar, hide, remove a hand set; modules add entries with
    // the getMidiHubContextOptions hook
    // Each opening lists the target's section entries first (an item's activities), then these
    const menu = this._createContextMenu(this.#contextOptions, "[data-bar-index], [data-hide], [data-removable-set], .midi-hub-use",
      { fixed: true, hookName: "getMidiHubContextOptions", parentClassHooks: false,
        onOpen: (target: HTMLElement) => { if (menu) menu.menuItems = [...this.#sectionMenu(target), ...base]; } } as never);
    const base = [...(menu?.menuItems ?? [])];
    // Removed together on close
    this.#listening = new AbortController();
    const { signal } = this.#listening;
    // The drawer closes on Escape or a click outside the hub
    document.addEventListener("pointerdown", this.#onOutside, { capture: true, signal });
    // A button's tooltip ends as the pointer leaves it for no other tooltip (core waits 500ms first): an overshoot
    // past the hub leaves nothing over the canvas
    element.addEventListener("pointerout", event => {
      const from = (event.target as HTMLElement | null)?.closest?.<HTMLElement>("[data-tooltip]");
      const to = (event.relatedTarget as HTMLElement | null)?.closest?.("[data-tooltip]");
      if (from && !to && game.tooltip?.element === from) game.tooltip.deactivate();
    }, { signal });
    // Alt held over a button: its item's details (DAS HUD's)
    document.addEventListener("keydown", this.#onAlt, { signal });
    document.addEventListener("keyup", this.#onAlt, { signal });
    // Docked: in Foundry's interface layer, at the bottom (where the hotbar was)
    if (!MidiHub.windowed) document.getElementById("interface")?.append(element);
  }

  /** The window's header: Dock at the bottom, beside Close (as core's and dnd5e's header buttons) */
  async _renderFrame(options: object): Promise<HTMLElement> {
    const frame = await super._renderFrame(options as never);
    if (!MidiHub.windowed) return frame;
    const label = i18n("midi-qol.Hub.Dock");
    const dock = `<button type="button" class="header-control icon fa-solid fa-down-to-line" data-action="toggleWindow" data-tooltip="${escape(label)}" aria-label="${escape(label)}"></button>`;
    frame.querySelector(".window-header [data-action='close']")?.insertAdjacentHTML("beforebegin", dock);
    return frame;
  }

  #onOutside = (event: PointerEvent) => {
    // The loadouts list closes on a click anywhere else
    const loadouts = this.rendered ? this.element.querySelector<HTMLDetailsElement>("details.midi-hub-hand-sets[open]") : null;
    if (loadouts && !loadouts.contains(event.target as Node)) loadouts.open = false;
    if (!this.rendered || this.#pinned || !this.drawerOpen) return;
    if (!this.element.contains(event.target as Node)) this.closeDrawer();
  };


  async _onClose(options: object) {
    clearHighlights();
    window.clearInterval(this.#tick);
    this.#listening?.abort();
    await super._onClose?.(options as never);
  }

  /** The section that owns an element */
  #section(target: HTMLElement): HubSection | undefined {
    const id = target.closest<HTMLElement>("[data-section]")?.dataset.section;
    return hubSections().find(s => s.id === id);
  }

  /** A section's own action (its data-action); midi's are DEFAULT_OPTIONS.actions. Left button only (core routes
   * auxclick here too: a right-click opens the context menu instead) */
  async _onClickAction(event: PointerEvent, target: HTMLElement) {
    if (event.button !== 0 || !this.#model || !this.actor) return;
    await this.#sectionAction(target.dataset.action ?? "", target, event);
  }

  async #sectionAction(action: string, target: HTMLElement, event: Event) {
    if (!this.#model || !this.actor) return;
    const own = this.#section(target)?.actions?.[action];
    if (own) await own(this.#context(this.#model), target, event);
  }

  static async #onUse(this: MidiHub, event: PointerEvent, target: HTMLElement) {
    if (!this.#model || !this.actor) return;
    const activity = fromUuidSync(target.dataset.uuid ?? "") as ActivityLike | null;
    if (!activity?.use || target.classList.contains("midi-hub-unusable")) return;
    this.#context(this.#model).afterUse();
    await useOrPrime(activity as never, { event });
  }

  /** A tab or a filter opens the drawer. A filter narrows the open tab and stays as tabs change; the open tab again
   * closes the drawer. (Core reserves data-action="tab" for its own tabs.) */
  static #onTab(this: MidiHub, _event: PointerEvent, target: HTMLElement) {
    const tab = target.dataset.tab ?? "bar";
    if (tab === this.#tab) { this.closeDrawer(); return; }
    this.#tab = tab;
    // A cost filter narrows the lists only: another tab clears it
    if (!isList(tab)) this.#filter = "";
    void this.render();
  }
  static #onFilter(this: MidiHub, _event: PointerEvent, target: HTMLElement) {
    this.#filter = target.dataset.filter === this.#filter ? "" : target.dataset.filter ?? "";
    void this.render();
  }
  static #onSpellLevel(this: MidiHub, _event: PointerEvent, target: HTMLElement) {
    this.#spellLevel = target.dataset.level === this.#spellLevel ? "" : target.dataset.level ?? "";
    void this.render();
  }
  static #onFilterMenu(this: MidiHub, _event: PointerEvent, target: HTMLElement) {
    target.closest(".midi-hub-filter-menu")?.querySelector(".midi-hub-filter-pop")?.toggleAttribute("hidden");
  }
  static #onDrawerPin(this: MidiHub) { this.#pinned = !this.#pinned; void this.render(); }
  static #onDrawerClose(this: MidiHub) { this.closeDrawer(); }
  static async #onToggleWindow() { await MidiHub.switchMode(); }
  static async #onToggleCollapsed(this: MidiHub) { await this.toggleHidden(); }
  static #onSettings() { hudApi.openSettings(); }

  /** The right-click menu's entries the target's section adds */
  #sectionMenu(target: HTMLElement): foundry.applications.ux.ContextMenu.Entry<JQuery>[] {
    if (!this.#model || !this.actor) return [];
    const entries = this.#section(target)?.menu?.(this.#context(this.#model), target) ?? [];
    return entries.map(e => ({ label: e.label, icon: e.icon, onClick: async (event: PointerEvent) => { await e.run(event); } }));
  }

  /** The right-click menu's entries: each is its section's action of that name */
  #contextOptions(): foundry.applications.ux.ContextMenu.Entry<HTMLElement>[] {
    const entry = (label: string, icon: string, action: string, visible: (li: HTMLElement) => boolean) => ({
      label, icon: `fa-solid ${icon}`, visible,
      onClick: (event: Event, li: HTMLElement) => this.#sectionAction(action, li, event)
    });
    return [
      entry("midi-qol.Hub.Menu.RemoveFromBar", "fa-xmark", "remove", li => li.dataset.barIndex !== undefined),
      entry("midi-qol.Hub.Menu.Hide", "fa-eye-slash", "hide", li => !!li.dataset.hide),
      entry("midi-qol.Hub.Menu.RemoveSet", "fa-trash", "handsRemoveSet", li => li.dataset.removableSet !== undefined)
    ];
  }

  /** A number key (the hub's keybindings, a user setting): that bar button, or with Shift that tab; true when it was the hub's */
  pressKey(index: number, tab: boolean): boolean {
    if (!this.rendered) return false;
    const selector = tab ? ".midi-hub-tabs .midi-hub-tab" : ".midi-hub-bar .midi-hub-use";
    const target = this.element.querySelectorAll<HTMLElement>(selector)[index];
    if (!target) return false;
    target.click();
    return true;
  }

  /** A double click on the portrait: the actor's sheet, for a user who may observe it (as core's combat tracker) */
  #onDoubleClick = (event: MouseEvent) => {
    if (!(event.target as HTMLElement).closest(".midi-hub-portrait-box")) return;
    if (this.actor?.testUserPermission(game.user!, "OBSERVER")) void this.actor.sheet?.render(true);
  };

  /** Hovering a button: its valid targets ringed on the canvas; with a target, the preview (range, cover, advantage and
   * why, the chance to hit where the AC may be shown, what allies make possible, the save DC) */
  #previewing = "";
  #onHoverOut = (event: MouseEvent) => {
    const from = (event.target as HTMLElement).closest<HTMLElement>("[data-preview]");
    const to = (event.relatedTarget as HTMLElement | null)?.closest?.<HTMLElement>("[data-preview]");
    if (!from || from === to) return;
    this.#previewing = "";
    this.#hovered = null;
    clearHighlights();
  };
  #onHover = async (event: MouseEvent) => {
    const target = (event.target as HTMLElement).closest<HTMLElement>("[data-preview]");
    if (!target || target.dataset.preview === this.#previewing) return;
    this.#previewing = target.dataset.preview ?? "";
    this.#hovered = target;
    if (event.altKey) { void this.#showDetails(target); return; }
    if (this.#previewing.startsWith("skill:")) {
      const actor = this.token?.actor;
      const html = actor ? await skillTooltip(actor, this.#previewing.slice(6)) : "";
      if (html && this.#hovered === target) game.tooltip?.activate(target, { html, direction: "UP" } as never);
      return;
    }
    const activity = fromUuidSync(this.#previewing) as Activity | null;
    if (!activity) return;
    const attacker = this.token?.object as Token.Implementation | undefined;
    if (attacker) showHighlights(validTargets(activity, attacker));
    const targets = [...(game.user?.targets ?? [])];
    if (!targets.length) return;
    try {
      const result = await preview(activity, targets, { token: this.token });
      if (this.#previewing !== target.dataset.preview) return;
      const bonus = result.attack ? averageBonus(result.attack.formula) : undefined;
      const extras = new Map<string, string[]>();
      if (attacker) for (const t of targets) extras.set(t.document.uuid ?? "", await coordinationLines(attacker, t));
      const lines = result.targets.map(t => {
        const parts: string[] = [];
        const targetActor = (fromUuidSync(t.uuid) as TokenDocument.Implementation | null)?.actor ?? undefined;
        const showAC = !!t.ac && reveals({ subject: "ac", caster: activity.actor ?? undefined, target: targetActor });
        if (t.range) parts.push(i18n(`midi-qol.Hub.Range.${t.range.result}`));
        if (showAC) parts.push(`${i18n("midi-qol.Hub.AC")} ${t.ac!.effective}${t.ac!.cover ? ` (${i18n("midi-qol.Hub.Cover")} +${t.ac!.cover})` : ""}`);
        if (showAC && bonus !== undefined && typeof t.ac!.effective === "number")
          parts.push(i18nFormat("midi-qol.Hub.HitChance", { n: String(Math.round(hitChance(bonus, t.ac!.effective, t.advantage?.mode ?? 0) * 100)) }));
        parts.push(...(extras.get(t.uuid) ?? []));
        if (t.advantage?.mode) parts.push(i18n(t.advantage.mode > 0 ? "midi-qol.Hub.Advantage" : "midi-qol.Hub.Disadvantage")
          + (t.advantage.attribution?.length ? `: ${t.advantage.attribution.filter(a => a.type === (t.advantage!.mode > 0 ? "ADV" : "DIS")).map(a => escape(a.displayName ?? "")).filter(Boolean).join(", ")}` : ""));
        return `<div><strong>${escape(t.name)}</strong>: ${parts.join("; ")}</div>`;
      });
      if (result.save?.dc !== undefined) lines.push(`<div>${i18n("midi-qol.Hub.SaveDC")} ${result.save.dc}</div>`);
      const base = target.dataset.tooltipHtml ?? "";
      game.tooltip?.activate(target, { html: `${base}<hr>${lines.join("")}`, direction: "UP" } as never);
    } catch { /* no preview: the plain tooltip stays */ }
  };

  /** The button under the pointer: Alt shows its item's details */
  #hovered: HTMLElement | null = null;
  #detailsShown = false;

  /** Alt pressed over a button: its item's card; released: the button's own tooltip again */
  #onAlt = (event: KeyboardEvent) => {
    if (event.key !== "Alt" || !this.rendered) return;
    const target = this.#hovered;
    if (!target?.isConnected) return;
    if (event.type === "keydown") {
      if (!event.repeat) void this.#showDetails(target);
    } else if (this.#detailsShown) {
      this.#detailsShown = false;
      if (game.tooltip?.element === target) game.tooltip.activate(target, { html: target.dataset.tooltipHtml ?? "", direction: "UP" });
    }
  };

  /** dnd5e's item card (as the sheet shows it) under the button's own lines: cost, slots, why it can't be used */
  async #showDetails(target: HTMLElement) {
    const doc = fromUuidSync(target.dataset.preview ?? target.dataset.uuid ?? "") as { item?: Item.Implementation } | Item.Implementation | null;
    const item = doc instanceof Item ? doc : doc?.item;
    const card = await (item as { richTooltip?: () => Promise<{ content: string, classes: string[] } | null> } | undefined)?.richTooltip?.();
    if (!card || this.#hovered !== target || !target.isConnected) return;
    this.#detailsShown = true;
    game.tooltip?.activate(target, { html: `<div class="midi-hub-tooltip-zoom"><div class="midi-hub-details-short">${target.dataset.tooltipHtml ?? ""}</div>${card.content}</div>`,
      cssClass: [...card.classes, "midi-hub-tooltip"].join(" "), direction: "UP" });
  }

  /** Core drag data (an item's or activity's `{ type, uuid }`), with where it came from on the bar for a move */
  #onDragStart(event: DragEvent) {
    const target = (event.currentTarget ?? event.target) as HTMLElement;
    const uuid = target.dataset.entry ?? target.dataset.uuid ?? "";
    const doc = fromUuidSync(uuid) as { toDragData?: () => object } | null;
    event.dataTransfer?.setData("text/plain", JSON.stringify({ ...(doc?.toDragData?.() ?? { uuid }), midiHub: uuid, from: target.dataset.barIndex ?? null }));
  }

  /** A drop on the bar or a hand: from the hub, or an item (its choices) or activity dragged from a sheet */
  async #onDrop(event: DragEvent) {
    const zone = (event.target as HTMLElement).closest<HTMLElement>("[data-hub-drop]");
    if (!zone || !this.#model) return;
    const data = foundry.applications.ux.TextEditor.implementation.getDragEventData(event) as { midiHub?: string, from?: string | null, uuid?: string, type?: string };
    let uuid = data.midiHub;
    if (!uuid && (data.type === "Item" || data.type === "Activity") && data.uuid) uuid = data.uuid;
    if (!uuid) return;
    const before = (event.target as HTMLElement).closest<HTMLElement>("[data-bar-index]")?.dataset.barIndex;
    const own = this.#section(zone)?.actions?.["drop"];
    if (own) await own(this.#context(this.#model), zone, Object.assign(event, { midiHub: { uuid, from: data.from ?? null, before: before ?? null } }));
  }

}

/** The least the docked hub is shrunk to (of the user's Hub size) before it wraps instead */
const FIT_FLOOR = 0.6;

/**
 * Docked, the hub is centred between Foundry's player list and the sidebar, as wide as its content, at the user's Hub
 * size (css: --midi-hub-clear-left/right, --midi-hub-zoom, --midi-hub-bottom). Where that space is short (a laptop
 * screen) it is shrunk to fit, down to FIT_FLOOR of its size, rather than squeezed: squeezed, its middle wraps into a
 * tall column that covers the scene. The column beside the sidebar is kept clear of only while the chat input is in it
 * (the chat log not showing), and then only if the hub fits beside it; else the hub sits above the chat input.
 * @param element the hub's element
 */
function fitDockedSpace(element: HTMLElement) {
  const gap = 8;
  // The player list overflows its column (#players is the scene controls' width): its widest part
  const players = document.getElementById("players");
  const playersRight = players ? Math.max(0, ...[players, ...Array.from(players.children)].map(e => e.getBoundingClientRect()).filter(r => r.width).map(r => r.right)) : 0;
  const sidebar = document.getElementById("sidebar")?.getBoundingClientRect();
  // Beside the sidebar: the chat input, there while the chat log is collapsed or another tab shows
  const chatInput = document.querySelector<HTMLElement>("#chat-notifications #chat-message")?.getBoundingClientRect();
  const left = playersRight ? playersRight + gap : gap;
  const toSidebar = sidebar?.width ? Math.max(gap, window.innerWidth - sidebar.left + gap) : gap;
  const toChatInput = chatInput?.width && chatInput.height ? Math.max(toSidebar, window.innerWidth - chatInput.left + gap) : toSidebar;
  // Its width unsqueezed, at the user's size
  const user = hubScale();
  element.style.setProperty("--midi-hub-zoom", String(user));
  element.classList.add("midi-hub-measuring");
  const natural = element.getBoundingClientRect().width;
  element.classList.remove("midi-hub-measuring");
  const space = (right: number) => Math.max(0, window.innerWidth - left - right);
  let right = toChatInput, bottom = gap;
  if (toChatInput > toSidebar && natural * FIT_FLOOR > space(toChatInput)) {
    right = toSidebar;
    bottom = Math.max(gap, window.innerHeight - chatInput!.top + gap);
  }
  const fit = natural > 0 ? Math.min(1, Math.max(FIT_FLOOR, space(right) / natural)) : 1;
  element.style.setProperty("--midi-hub-zoom", String(Math.round(user * fit * 1000) / 1000));
  element.style.setProperty("--midi-hub-clear-left", `${Math.round(left)}px`);
  element.style.setProperty("--midi-hub-clear-right", `${Math.round(right)}px`);
  element.style.setProperty("--midi-hub-bottom", `${Math.round(bottom)}px`);
}

/** The docked hub's space again when what it keeps clear of changes */
function refitDocked() {
  const hub = MidiHub.shown;
  if (hub?.element && !MidiHub.windowed) fitDockedSpace(hub.element);
}

/**
 * A bar button's tooltip opens above the whole hub (and its open drawer), not just above the button: over the tabs it
 * hid them while the pointer came back up from the bar (a touchpad overshoot). Core's and dnd5e's anchoring alike.
 */
function hubTooltipAnchor(this: foundry.helpers.interaction.TooltipManager, wrapped: (direction: string) => unknown, direction: string) {
  const result = wrapped(direction);
  const element = this.element as HTMLElement | null;
  const hub = element?.closest<HTMLElement>("#midi-qol-hub");
  if (!hub || !element?.closest(".midi-hub-bar") || direction !== foundry.helpers.interaction.TooltipManager.TOOLTIP_DIRECTIONS.UP) return result;
  const drawer = hub.querySelector<HTMLElement>(".midi-hub-drawer")?.getBoundingClientRect();
  const top = Math.min(hub.getBoundingClientRect().top, drawer?.height ? drawer.top : Infinity);
  this.tooltip.style.bottom = `${Math.round(window.innerHeight - top + foundry.helpers.interaction.TooltipManager.TOOLTIP_MARGIN_PX)}px`;
  return result;
}

/** Re-render on a change to the shown creature's model */
export function setupHubRefresh() {
  (globalThis as { libWrapper?: { register(module: string, target: string, fn: Function, type: string): unknown } }).libWrapper
    ?.register("midi-qol", "foundry.helpers.interaction.TooltipManager.prototype._setAnchor", hubTooltipAnchor, "WRAPPER");
  Hooks.on("renderPlayers", () => requestAnimationFrame(refitDocked));
  window.addEventListener("resize", () => refitDocked());
  // The right column once it has changed width (the sidebar collapsing or opening animates: its hook comes first)
  Hooks.once("ready", () => {
    const column = document.getElementById("ui-right");
    if (column) new ResizeObserver(() => refitDocked()).observe(column);
    // The chat input moving into or out of the column beside the sidebar (the chat tab closed or opened)
    const beside = document.getElementById("chat-notifications");
    if (beside) new MutationObserver(() => requestAnimationFrame(refitDocked)).observe(beside, { childList: true });
  });
  // The inbox: what this user is asked, and the requests this client waits on
  for (const hook of ["midi-qol.incomingRequestsChanged", "midi-qol.requestStarted", "midi-qol.requestSettled"] as const)
    Hooks.on(hook, () => { void MidiHub.shown?.render(); });
  Hooks.on("midi-qol.turnModelChanged", (actorUuid: string) => {
    const hub = MidiHub.shown;
    if (hub?.actor?.uuid === actorUuid) void hub.render();
  });
  // The user's bar changed
  Hooks.on("updateUser", (user: User.Implementation) => { if (user.isSelf) void MidiHub.shown?.render(); });
  onSectionsChanged(() => { void MidiHub.shown?.render(); });
}

/**
 * The hub's keys as Foundry keybindings (Configure Controls; registered at init): 1-0 a bar button and Shift+1-0 a tab
 * while the Hub keys setting is on, ahead of core's hotbar keys on the same digits; Escape closes the open drawer
 * (ahead of core's dismiss).
 */
export function registerHubKeys() {
  const { PRIORITY } = CONST.KEYBINDING_PRECEDENCE;
  const press = (index: number, tab: boolean) => () => keysOn() && !!MidiHub.shown?.pressKey(index, tab);
  for (const n of [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]) {
    const index = n === 0 ? 9 : n - 1;
    game.keybindings?.register("midi-qol", `hubButton${n}`, { name: i18nFormat("midi-qol.Hub.Keys.Button", { n: String(n) }),
      editable: [{ key: `Digit${n}` }], onDown: press(index, false), precedence: PRIORITY });
    game.keybindings?.register("midi-qol", `hubTab${n}`, { name: i18nFormat("midi-qol.Hub.Keys.Tab", { n: String(n) }),
      editable: [{ key: `Digit${n}`, modifiers: [foundry.helpers.interaction.KeyboardManager.MODIFIER_KEYS.SHIFT] }], onDown: press(index, true), precedence: PRIORITY });
  }
  // No key by default (as DAS's bar)
  game.keybindings?.register("midi-qol", "hubToggle", { name: "midi-qol.Hub.Keys.Toggle", editable: [],
    onDown: () => { const hub = MidiHub.shown; if (!hub) return false; void hub.toggleHidden(); return true; } });
  game.keybindings?.register("midi-qol", "hubCloseDrawer", { name: "midi-qol.Hub.Keys.CloseDrawer", editable: [{ key: "Escape" }],
    onDown: () => {
      const hub = MidiHub.shown;
      if (!hub?.drawerOpen || hub.element.querySelector(".midi-hub-menu")) return false;
      hub.closeDrawer();
      return true;
    }, precedence: PRIORITY });
}
