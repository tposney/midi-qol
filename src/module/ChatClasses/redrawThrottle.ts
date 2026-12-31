/*
 * A card's redraws in the chat log, throttled: core redraws a message on each of its updates and dnd5e redraws a card
 * whenever one of its linked messages is created or updated, so one attack's card was redrawn 13 times in a second
 * (every redraw a new element: its images blank until decoded, so its target chips flashed). The first redraw after
 * a quiet spell is at once; those within REDRAW_MS of it are one redraw of the card as it then is. Per chat log (the
 * popout is its own), and awaiting `updateMessage` still waits for the redraw.
 */

const REDRAW_MS = 250;

interface Pending { last: number, timer?: ReturnType<typeof setTimeout>, waiting: (() => void)[], notify: boolean, flush?: () => Promise<void> }
const pending = new WeakMap<object, Map<string, Pending>>();

/** A card's held redraw made now (nothing until the throttle is installed) */
export let redrawNow: (id: string) => void = () => undefined;

type UpdateMessage = (message: ChatMessage.Implementation, options?: { notify?: boolean }) => Promise<void>;

/** A card's redraw: at once after a quiet spell, else held and merged with the others within REDRAW_MS */
function throttledUpdate(log: object, update: UpdateMessage, message: ChatMessage.Implementation, options: { notify?: boolean }): Promise<void> {
  let byLog = pending.get(log);
  if (!byLog) pending.set(log, byLog = new Map());
  const id = message.id!;
  const state = byLog.get(id) ?? { last: -Infinity, waiting: [], notify: false };
  byLog.set(id, state);
  const now = performance.now();
  if (!state.timer && now - state.last >= REDRAW_MS) {
    state.last = now;
    return update(message, options);
  }
  state.notify ||= !!options.notify;
  return new Promise<void>(resolve => {
    state.waiting.push(resolve);
    state.timer ??= setTimeout(state.flush = async () => {
      clearTimeout(state.timer);
      const { waiting, notify } = state;
      Object.assign(state, { timer: undefined, waiting: [], notify: false, last: performance.now() });
      const latest = game.messages?.get(id);
      try { if (latest) await update(latest, { notify }); }
      finally { for (const done of waiting) done(); }
    }, Math.max(0, state.last + REDRAW_MS - now));
  });
}

/**
 * midi's chat log, a subclass of the configured one (dnd5e's), installed at setup before core builds the UI (popouts
 * are built from the log's own class): usage cards' redraws throttled, and no popup for a message hidden in the log.
 * Notifications render with canClose, which dnd5e treats as a popout and so doesn't hide a message a card summarises:
 * a message hidden in the log (a save or check on its card, a card note, a note's checks) would pop up on its own.
 */
export function installMidiChatLog(isCard: (message: ChatMessage.Implementation) => boolean) {
  const BaseChatLog = CONFIG.ui.chat;
  class MidiChatLog extends BaseChatLog {
    override updateMessage(message: ChatMessage.Implementation, options: { notify?: boolean } = {}) {
      if (!message?.id || !isCard(message)) return super.updateMessage(message, options);
      return throttledUpdate(this, (m, o) => super.updateMessage(m, o), message, options);
    }
    override notify(message: ChatMessage.Implementation, options: { existing?: HTMLElement } = {}) {
      const logged = options.existing ?? ui.chat?.element?.querySelector<HTMLElement>(`.message[data-message-id="${message?.id}"]`);
      if (logged?.hidden) return;
      return super.notify(message, options);
    }
  }
  CONFIG.ui.chat = MidiChatLog as unknown as typeof CONFIG.ui.chat;
  // A card's held redraw made now, in each chat log (a person is about to look at it)
  redrawNow = id => { for (const log of [ui.chat, ui.chat?.popout]) if (log && pending.get(log)?.get(id)?.timer) void pending.get(log)!.get(id)!.flush?.(); };
  Hooks.on("deleteChatMessage", (message: ChatMessage.Implementation) => {
    for (const log of [ui.chat, ui.chat?.popout]) {
      const state = log ? pending.get(log)?.get(message.id ?? "") : undefined;
      if (state?.timer) clearTimeout(state.timer);
      for (const done of state?.waiting ?? []) done();
      if (log) pending.get(log)?.delete(message.id ?? "");
    }
  });
}
