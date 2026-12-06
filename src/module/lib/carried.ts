/*
 * What midi carries on a document operation every client receives anyway, in its options: `options["midi-qol"]`,
 * one entry per kind (a use's cues, world facts). What is raised between writes waits, per document and kind, for that
 * document's next write made through utils _updateAction, which takes it into the write's options; something known as
 * an operation is made goes straight into its options (carryOn). On every other client the operation's hook hands each
 * kind its value. A kind says what goes in the options, what is done when nothing carried it (no write within its wait,
 * the write not made, the document gone), and what a receiving client does.
 */

/** midi's namespace on an operation's options (MODULE_ID, written out: this file loads before it is set) */
export const CARRIED = "midi-qol";
/** How long something with no wait of its own waits for its document's next write before it is dropped */
const DROP_MS = 60_000;

export type NotCarried = "timeout" | "unsent" | "gone" | "dropped";

export interface CarriedKind<T> {
  /** The value for a write's options; undefined: nothing to carry */
  carry(items: T[]): unknown;
  /** Nothing carried them: no write within their wait, the write wasn't made, the document was deleted, or dropped */
  notCarried(documentUuid: string, items: T[], why: NotCarried): void;
  /** Another user's operation carried this kind's value */
  receive(value: unknown): void;
  /** This client's own operation carried it (it is on its way to the others) */
  sent?(value: unknown): void;
}

interface Held { items: unknown[], wait?: ReturnType<typeof setTimeout>, drop: ReturnType<typeof setTimeout> }

const kinds = new Map<string, CarriedKind<unknown>>();
/** By document uuid, then kind */
const held = new Map<string, Map<string, Held>>();

export function registerCarriedKind<T>(key: string, kind: CarriedKind<T>): void {
  kinds.set(key, kind as CarriedKind<unknown>);
}

/**
 * Wait for the document's next write
 * @param documentUuid the document whose write carries it
 * @param key the kind
 * @param item what is carried
 * @param waitMs at most this long; then the kind's notCarried ("timeout"). None: until a write, or dropped after a minute
 */
export function hold<T>(documentUuid: string, key: string, item: T, waitMs?: number): void {
  let byKind = held.get(documentUuid);
  if (!byKind) held.set(documentUuid, byKind = new Map());
  let entry = byKind.get(key);
  if (!entry) byKind.set(key, entry = { items: [], drop: setTimeout(() => expire(documentUuid, key, "dropped"), DROP_MS) });
  entry.items.push(item);
  if (waitMs !== undefined && !entry.wait) entry.wait = setTimeout(() => expire(documentUuid, key, "timeout"), waitMs);
}

/** Stop waiting: what the kind had waiting for the document's write, in order */
export function release<T>(documentUuid: string, key: string): T[] {
  const byKind = held.get(documentUuid);
  const entry = byKind?.get(key);
  if (!entry) return [];
  clearTimeout(entry.wait);
  clearTimeout(entry.drop);
  byKind!.delete(key);
  if (!byKind!.size) held.delete(documentUuid);
  return entry.items as T[];
}

function expire(documentUuid: string, key: string, why: NotCarried): void {
  const items = release(documentUuid, key);
  if (items.length) kinds.get(key)?.notCarried(documentUuid, items, why);
}

/**
 * A write of the document about to be made (utils _updateAction): the options that carry what waits for it, and what
 * was taken (for carriedNotMade). Undefined when nothing waits.
 */
export function takeCarried(documentUuid: string): { options: Record<string, unknown>, taken: Map<string, unknown[]> } | undefined {
  const byKind = held.get(documentUuid);
  if (!byKind?.size) return undefined;
  const value: Record<string, unknown> = {};
  const taken = new Map<string, unknown[]>();
  for (const key of [...byKind.keys()]) {
    const items = release(documentUuid, key);
    taken.set(key, items);
    const carried = kinds.get(key)?.carry(items);
    if (carried !== undefined) value[key] = carried;
  }
  return { options: Object.keys(value).length ? { [CARRIED]: value } : {}, taken };
}

/** The write that was to carry them wasn't made (nothing to change, rejected) */
export function carriedNotMade(documentUuid: string, taken: Map<string, unknown[]>): void {
  for (const [key, items] of taken) if (items.length) kinds.get(key)?.notCarried(documentUuid, items, "unsent");
}

/** Put a kind's value on an operation being made now: into its options */
export function carryOn(options: Record<string, unknown>, key: string, value: unknown): void {
  const carried = (options[CARRIED] ??= {}) as Record<string, unknown>;
  carried[key] = value;
}

/** An operation's carried values, to each kind: another user's received, this client's own sent */
function deliver(options: Record<string, unknown> | undefined, userId: string): void {
  const carried = options?.[CARRIED] as Record<string, unknown> | undefined;
  if (!carried || typeof carried !== "object") return;
  const own = userId === game.user?.id;
  for (const [key, value] of Object.entries(carried)) {
    const kind = kinds.get(key);
    try {
      if (own) kind?.sent?.(value);
      else kind?.receive(value);
    } catch (err) { console.warn(`midi-qol | carried ${key}`, err); }
  }
}

/** A deleted document: what waited for its writes goes to each kind as gone */
function gone(document: { uuid?: string | null }): void {
  const byKind = document.uuid ? held.get(document.uuid) : undefined;
  if (!byKind) return;
  for (const key of [...byKind.keys()]) expire(document.uuid!, key, "gone");
}

export function registerCarried(): void {
  Hooks.on("updateChatMessage", (_message, _changes, options, userId) => deliver(options as Record<string, unknown>, userId));
  Hooks.on("updateActor", (_actor, _changes, options, userId) => deliver(options as Record<string, unknown>, userId));
  Hooks.on("deleteChatMessage", message => gone(message));
  Hooks.on("deleteActor", actor => gone(actor));
}
