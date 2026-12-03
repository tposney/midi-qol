import { queryEach, registerMidiQuery } from "./midiQueries.js";

/*
 * "Tell the other clients which handlers I have": a client's list of ids on a channel (the target points it answers
 * as an owner, the relayed facts it hears), sent to the others when it changes and again to a client that has just
 * connected, so nothing is sent to a client that has no handler for it. Each list goes by a user query.
 */

export interface Announcer {
  /** Tell the others this client's list if it has changed (`again`: whatever it is) */
  announce(again?: boolean): void;
  /** Whether that user's client has announced the id */
  has(userId: string, id: string): boolean;
  /** The active users, other than this one, whose client has announced the id */
  hearing(id: string): User.Implementation[];
  /** Whether no other client has announced anything */
  readonly empty: boolean;
  /** By user: what their client announced */
  known(): Record<string, string[]>;
}

/** An announcer for `channel`; `mine` is this client's list. Call at init: it registers its query and its hooks */
export function announcer(channel: string, mine: () => string[]): Announcer {
  const query = `midiAnnounce.${channel}`;
  const lists = new Map<string, Set<string>>();
  let pending = false;
  let lastSent: string | undefined;

  function announce(again = false) {
    if (again) lastSent = undefined;
    if (pending || !game.ready) return;
    pending = true;
    queueMicrotask(() => {
      pending = false;
      const userId = game.user?.id;
      if (!userId) return;
      const list = mine();
      const sent = list.join(",");
      if (sent === lastSent) return;
      lastSent = sent;
      queryEach(game.users?.filter(user => !user.isSelf) ?? [], query, userId, list);
    });
  }

  registerMidiQuery(query, (userId: string, ids: string[]) => {
    if (typeof userId === "string" && Array.isArray(ids)) lists.set(userId, new Set(ids));
  });
  Hooks.once("ready", () => announce(true));
  // A client that has just connected knows nobody's list: everyone says theirs again. One that left has none
  Hooks.on("userConnected", (user, connected) => {
    if (connected) announce(true);
    else if (user.id) lists.delete(user.id);
  });

  return {
    announce,
    has: (userId, id) => !!lists.get(userId)?.has(id),
    hearing: id => (game.users?.filter(user => user.active && !user.isSelf && !!user.id && !!lists.get(user.id)?.has(id)) ?? []),
    get empty() { return lists.size === 0; },
    known: () => Object.fromEntries([...lists].map(([userId, ids]) => [userId, [...ids]]))
  };
}
