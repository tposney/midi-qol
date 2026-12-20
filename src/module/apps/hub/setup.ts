import { activeHud, registerHud } from "../../services/turnModel/hud.js";
import { i18n, i18nFormat } from "../../../midi-qol.js";
import { OFFER_DIALOG, setOfferCloser, setOfferPresenter } from "../../services/multiattack/legendary.js";
import { MidiHub, setupHubRefresh } from "./MidiHub.js";
import { hubOffers, inlineAsks, registerMidiHubSections } from "./midiSections.js";
import { incomingRequests, registerRequestPresenter } from "../../lib/requests.js";
import { validTargets } from "./targetHighlight.js";
import { hubSections, registerHubSection } from "./sections.js";
import { inboxOn, inboxPulseOn } from "./layout.js";

/*
 * midi's hub as a HUD provider (the combat role: docked, it replaces the hotbar), its sections, and the GM's
 * legendary and lair offers shown in it while it runs (else their dialog).
 */

export const HUB_ID = "midi-qol.hub";

/** The hub runs for this user (chosen as their combat HUD and shown) */
export const hubRunning = () => activeHud("combat")?.id === HUB_ID && !!MidiHub.shown;

export function setupHub() {
  registerMidiHubSections();
  setupHubRefresh();
  registerHud(HUB_ID, {
    role: "combat",
    label: "midi-qol.Hub.Title",
    show: token => MidiHub.instance.show(token),
    hide: async () => { await MidiHub.shown?.close(); }
  });
  // Legendary and lair offers in the GM's hub while it runs; a newer offer drops the stale ones
  setOfferPresenter(undefined);
  Hooks.on("renderMidiHub", () => {
    if (!game.user?.isGM) return;
    setOfferPresenter(hubRunning() ? offer => new Promise(resolve => { hubOffers.push({ ...offer, resolve }); void MidiHub.shown?.render(); }) : undefined);
  });
  Hooks.on("closeMidiHub", () => {
    setOfferPresenter(undefined);
    // Requests and legendary/lair offers waiting in the inbox go to their own dialogs
    for (const ask of inlineAsks.splice(0)) ask.resolve(undefined);
    for (const offer of hubOffers.splice(0)) offer.resolve(OFFER_DIALOG);
  });
  // Minimised or hidden to its tab: the requests waiting in it go to their own dialogs
  MidiHub.onHidden = () => {
    for (const ask of inlineAsks.splice(0)) ask.resolve(undefined);
  };
  // A request waiting in the hub: its border pulses (Pulse the hub while asked)
  Hooks.on("renderMidiHub", (_hub, element: HTMLElement) => {
    element.classList.toggle("midi-hub-asking", inboxPulseOn() && inlineAsks.length > 0);
  });
  // The inbox: a request that takes a simple choice is answered in the hub while it runs, is not hidden and the
  // user's Answer requests in the hub is on (else its own dialog)
  // CONFIG.debug.midiInbox: true/false overrides that setting (tests)
  registerRequestPresenter((request, choice) => {
    const forced = (CONFIG.debug as { midiInbox?: boolean }).midiInbox;
    if (!hubRunning() || MidiHub.shown?.hidden || forced === false || (forced !== true && !inboxOn())) return undefined;
    return new Promise(resolve => {
      const ask = { request, choice, resolve };
      inlineAsks.push(ask);
      request.onSettled(() => {
        const at = inlineAsks.indexOf(ask);
        if (at >= 0) { inlineAsks.splice(at, 1); resolve([]); void MidiHub.shown?.render(); }
      });
      void MidiHub.shown?.render();
    });
  });
  // What this user is asked, in one place: a request's window (a dialog it opened, or one picked from the inbox) and the
  // bonus prompt open just above the hub while it runs
  // Placed on each render, and whenever the hub (its rows come and go) or the window changes size, until the window
  // closes or the user moves it: then left where they put it
  type Dockable = { element?: HTMLElement, setPosition?(position: object): unknown };
  const placed = new WeakMap<HTMLElement, { left: number, top: number }>();
  const docked = new Map<HTMLElement, Dockable>();
  let observedHub: HTMLElement | undefined;
  const resized = new ResizeObserver(() => {
    for (const app of [...docked.values()]) dock(app);
  });
  const undock = (element: HTMLElement) => {
    docked.delete(element);
    resized.unobserve(element);
  };
  const dock = (app: Dockable | undefined) => {
    const hub = document.getElementById("midi-qol-hub");
    const element = app?.element;
    if (!element) return;
    if (!element.isConnected || !hubRunning() || !hub) return undock(element);
    const last = placed.get(element);
    if (last && (Math.abs(element.offsetLeft - last.left) > 2 || Math.abs(element.offsetTop - last.top) > 2)) return undock(element);
    if (hub !== observedHub) {
      if (observedHub) resized.unobserve(observedHub);
      resized.observe(observedHub = hub);
    }
    if (!docked.has(element)) {
      docked.set(element, app);
      resized.observe(element);
    }
    requestAnimationFrame(() => {
      const current = document.getElementById("midi-qol-hub");
      if (!element.isConnected || !current) return undock(element);
      const r = current.getBoundingClientRect();
      // A hub being redrawn has no height for a moment: placed when it has one again
      if (!r.height) return;
      const position = { left: Math.max(0, Math.round(r.right - element.offsetWidth)), top: Math.max(0, Math.round(r.top - element.offsetHeight - 8)) };
      app!.setPosition?.(position);
      placed.set(element, { left: element.offsetLeft, top: element.offsetTop });
    });
  };
  Hooks.on("renderBonusPromptApp", (app: Dockable) => dock(app));
  // dnd5e's roll dialogs (attack, damage, saves) with midi's sections in them, docked there too
  Hooks.on("renderRollConfigurationDialog", (app: Dockable) => dock(app));
  Hooks.on("midi-qol.incomingRequestsChanged", () => {
    for (const request of incomingRequests()) if (request.window) dock(foundry.applications.instances.get(request.window.id) as never);
  });
  // Coordination: while an area is being placed, the allies of the hub's creature inside it (core's placement preview)
  window.setInterval(() => {
    const element = MidiHub.shown?.element;
    if (!element) return;
    const context = (canvas?.regions as unknown as { _placementContext?: { preview?: { document?: { testPoint?(point: { x: number, y: number, elevation: number }): boolean } } } } | undefined)?._placementContext;
    const own = MidiHub.shown?.token?.object as Token.Implementation | undefined;
    const testPoint = context?.preview?.document?.testPoint?.bind(context.preview.document);
    const allies = testPoint && own ? (canvas?.tokens?.placeables ?? []).filter(t => t.actor && t.visible && t.document.disposition === own.document.disposition
      && testPoint({ ...t.center, elevation: t.document.elevation ?? 0 })).map(t => t.name ?? "") : [];
    let note = element.querySelector<HTMLElement>(".midi-hub-placing");
    if (!allies.length) { note?.remove(); return; }
    if (!note) {
      note = document.createElement("div");
      note.className = "midi-hub-note midi-hub-placing";
      (element.querySelector(".midi-hub-right") ?? element).prepend(note);
    }
    const text = i18nFormat("midi-qol.Hub.AlliesInArea", { names: allies.join(", ") });
    if (note.textContent !== text) note.textContent = text;
  }, 250);
  setOfferCloser(() => { for (const offer of hubOffers.splice(0)) offer.resolve(undefined); void MidiHub.shown?.render(); });
}

/** midi's hub, the HUD a creature's turn is run from: its sections, showing it for a token, whether it runs, docked or popped out */
export const hubApi = {
  sections: { register: registerHubSection, list: () => hubSections().map(s => s.id) },
  show: (token?: TokenDocument.Implementation) => MidiHub.instance.show(token),
  running: hubRunning,
  switchMode: () => MidiHub.switchMode(),
  /** The tokens an activity could be used on from a token (in range, of the kind it affects, seen): what the hub rings */
  validTargets
};
