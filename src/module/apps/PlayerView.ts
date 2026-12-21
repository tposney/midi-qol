import { DAMAGE_MESSAGE_TYPE, isPreviewed } from "../ChatClasses/DamageCardMessage.js";
import { contentVisibleTo, drawAs, visibleTo } from "../lib/viewer.js";
import { i18n } from "../../midi-qol.js";

/*
 * View as a player (the settings panel's What players see tab): the latest cards drawn as the GM sees them and, beside
 * them, as a chosen player sees them (each card's scene level applied). Opened from the panel, the player's side follows
 * the panel's unsaved What players see values, redrawn as they change, so settings can be tried before they are saved;
 * otherwise, and once the panel is closed, the saved settings (redrawn when they change). A player's view is a copy of
 * the message drawn for that user (lib/viewer.ts); the log's messages and play are left alone.
 */
const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

const isDamageCard = (message: ChatMessage.Implementation) => message.type === DAMAGE_MESSAGE_TYPE;
/** A damage card is public when players are shown it (as stored, or as a copy's unsaved values have it) */
const damageShown = (message: ChatMessage.Implementation) => !!(message.system as { shownToPlayers?: { playerView: boolean } }).shownToPlayers?.playerView;
function notShown(): HTMLElement {
  const note = document.createElement("p");
  note.className = "notes";
  note.textContent = i18n("midi-qol.PlayerView.NotShown");
  return note;
}
/** The latest cards drawn: usage cards and their damage cards */
const CARDS = 6;

export class PlayerView extends HandlebarsApplicationMixin(ApplicationV2) {
  static DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions = {
    id: "midi-qol-player-view",
    classes: ["midi-qol", "midi-qol-player-view"],
    window: { title: "midi-qol.PlayerView.Menu.Name", icon: "fa-solid fa-user-secret", resizable: true },
    position: { width: 820, height: 680 }
  };

  static PARTS = { body: { template: "modules/midi-qol/templates/apps/PlayerView.hbs", scrollable: [".midi-qol-player-view-cards"] } };

  #userId: string | undefined;
  #hooks: [string, number][] = [];
  /** The settings panel it was opened from: its form's unsaved values are drawn */
  #panel: foundry.applications.api.ApplicationV2 | undefined;
  /** These messages (the chat log's View as a player entry), else the latest cards */
  #messageIds: string[] | undefined;
  #onPanelChange = foundry.utils.debounce(() => { if (this.rendered) void this.render(); }, 250);

  constructor({ panel, messageIds }: { panel?: foundry.applications.api.ApplicationV2, messageIds?: string[] } = {}) {
    super({});
    this.#panel = panel;
    this.#messageIds = messageIds;
  }

  /** The panel's form values, while it is open */
  #pending(): Record<string, unknown> | undefined {
    const element = this.#panel?.rendered ? this.#panel.element : undefined;
    const form = element instanceof HTMLFormElement ? element : element?.querySelector("form");
    return form ? new foundry.applications.ux.FormDataExtended(form).object as Record<string, unknown> : undefined;
  }

  get viewer(): User.Implementation | undefined {
    const players = game.users?.filter(u => !u.isGM) ?? [];
    return players.find(u => u.id === this.#userId) ?? players[0];
  }

  async _prepareContext(options) {
    const context = await super._prepareContext(options);
    const viewer = this.viewer;
    const users = (game.users?.filter(u => !u.isGM) ?? []).map(u => ({ id: u.id, name: u.name, selected: u.id === viewer?.id }));
    const cards = (this.#messageIds ?? (game.messages?.contents ?? []).filter(m => isPreviewed(m as ChatMessage.Implementation)).slice(-CARDS).reverse()
      .map(m => m.id!)).map(id => ({ id }));
    return { ...context, users, cards, hasViewer: !!viewer, viewerName: viewer?.name ?? "" };
  }

  async _onRender(context, options) {
    await super._onRender(context, options);
    this.element.querySelector<HTMLSelectElement>("select[name=viewer]")?.addEventListener("change", event => {
      this.#userId = (event.target as HTMLSelectElement).value;
      void this.render();
    });
    const viewer = this.viewer;
    const pending = this.#pending();
    this.element.querySelector(".midi-qol-player-view-unsaved")?.toggleAttribute("hidden", !pending);
    for (const slot of Array.from(this.element.querySelectorAll<HTMLElement>("[data-card]"))) {
      const message = game.messages?.get(slot.dataset.card ?? "") as ChatMessage.Implementation | undefined;
      if (!message) continue;
      const asGM = slot.querySelector(".midi-qol-player-view-gm");
      const asPlayer = slot.querySelector(".midi-qol-player-view-player");
      try {
        asGM?.replaceChildren(await message.renderHTML());
        if (viewer && asPlayer) {
          const copy = message.clone({}, { keepId: true }) as ChatMessage.Implementation;
          drawAs(copy, viewer, pending);
          // A card the player isn't sent (whispered to the GM: a damage card players aren't shown) isn't in their log
          const shown = isDamageCard(copy) ? damageShown(copy) : visibleTo(copy, viewer) || contentVisibleTo(copy, viewer);
          asPlayer.replaceChildren(shown ? await copy.renderHTML() : notShown());
        }
      } catch (err) {
        console.warn("midi-qol | View as a player could not draw a card", err);
        asPlayer?.replaceChildren(i18n("midi-qol.PlayerView.Failed"));
      }
    }
    // The panel's form changing: drawn again with its values
    const panelForm = this.#panel?.element;
    if (panelForm && !panelForm.dataset.midiPlayerView) {
      panelForm.dataset.midiPlayerView = "1";
      panelForm.addEventListener("change", this.#onPanelChange);
    }
    if (!this.#hooks.length) {
      const redraw = this.#onPanelChange;
      // A setting changed (midi's or dnd5e's), a midi card posted, or one shown here updated (its hits and saves filled in)
      this.#hooks = [
        ["updateSetting", Hooks.on("updateSetting", setting => { if (/^(midi-qol|dnd5e)\./.test((setting as { key?: string }).key ?? "")) redraw(); })],
        ["createChatMessage", Hooks.on("createChatMessage", message => { if (!this.#messageIds && isPreviewed(message as ChatMessage.Implementation)) redraw(); })],
        ["updateChatMessage", Hooks.on("updateChatMessage", message => { if (this.element?.querySelector(`[data-card="${(message as ChatMessage.Implementation).id}"]`)) redraw(); })],
        ["deleteChatMessage", Hooks.on("deleteChatMessage", message => { if (this.element?.querySelector(`[data-card="${(message as ChatMessage.Implementation).id}"]`)) redraw(); })]
      ];
    }
  }

  async _onClose(options) {
    const panelForm = this.#panel?.element;
    panelForm?.removeEventListener("change", this.#onPanelChange);
    if (panelForm) delete panelForm.dataset.midiPlayerView;
    for (const [hook, id] of this.#hooks.splice(0)) Hooks.off(hook as never, id);
    return super._onClose(options);
  }
}
