import { configSettings } from "../settings.js";

/*
 * The one read of the chat log. midi's indexes of its cards (held uses, a save's pending cover...) each register a
 * reader; at ready every client reads the latest messages once (configSettings.chatScanLimit, default 1000; older ones
 * are never read) and hands each to every reader, and from then on tells them of each message created, updated or
 * deleted. Nothing else reads the whole chat log: a new index is a reader here, never a scan of its own.
 */

export interface CardReader {
  /** A message to take in: one of the latest at ready, or one created since */
  add(message: ChatMessage.Implementation): void;
  /** A message changed; none: taken in again */
  update?(message: ChatMessage.Implementation, changed: object): void;
  remove(message: ChatMessage.Implementation): void;
}

const readers = new Map<string, CardReader>();
let read = false;

/** The messages the read covers: the latest `chatScanLimit` */
function latest(): ChatMessage.Implementation[] {
  const limit = Math.max(0, Math.floor(Number(configSettings.chatScanLimit ?? 1000)));
  return limit ? (game.messages?.contents ?? []).slice(-limit) : [];
}

function each(id: string, fn: () => void) {
  try { fn(); } catch (err) { console.warn(`midi-qol | card reader ${id}`, err); }
}

/**
 * An index of cards kept from the one read of the chat log and the messages after it
 * @param id the reader's id (registering it again replaces it)
 * @param reader what it does with each message
 */
export function registerCardReader(id: string, reader: CardReader): void {
  readers.set(id, reader);
  // Registered after the read (a module's, late): the same messages, for it alone
  if (read) for (const message of latest()) each(id, () => reader.add(message));
}

export function setupCardScan() {
  Hooks.once("ready", () => {
    read = true;
    for (const message of latest()) for (const [id, reader] of readers) each(id, () => reader.add(message));
  });
  Hooks.on("createChatMessage", (message: ChatMessage.Implementation) => {
    if (read) for (const [id, reader] of readers) each(id, () => reader.add(message));
  });
  Hooks.on("updateChatMessage", (message: ChatMessage.Implementation, changed: object) => {
    if (read) for (const [id, reader] of readers) each(id, () => reader.update ? reader.update(message, changed) : reader.add(message));
  });
  Hooks.on("deleteChatMessage", (message: ChatMessage.Implementation) => {
    if (read) for (const [id, reader] of readers) each(id, () => reader.remove(message));
  });
}
