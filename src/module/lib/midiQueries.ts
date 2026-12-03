import { decodeWorkflowOptions, encodeWorkflowOptions, mapPayload } from "./workflowOptionsCodec.js";
import { decodeRolls, encodeRolls } from "./rollCodec.js";
import { Registry } from "../api/registry.js";

/** The codec at both ends: workflow options through their schemas, rolls as roll data revived as Rolls */
const mapOptions = (value: unknown, fn: typeof encodeWorkflowOptions) => fn === encodeWorkflowOptions
  ? encodeRolls(mapPayload(value, fn)) : decodeRolls(mapPayload(value, fn));

/*
 * midi's GM actions and commands to a user over Foundry's user queries, in place of socketlib: one query,
 * `midi-qol.call`, names the socketlib handler to run. The socketlib names stay for other modules' MidiQOL.socket() calls.
 * A handler is called as socketlib called it: its arguments, with `this.socketdata.userId` the caller.
 */

/** A socketlib handler, as registered: any arguments (never[] accepts every handler's own) */
export type MidiQueryHandler = (this: { socketdata: { userId?: string } }, ...args: never[]) => unknown;
type Callable = (this: { socketdata: { userId?: string } }, ...args: unknown[]) => unknown;
const handlers = new Registry<Callable>();
const QUERY = "midi-qol.call";

/** A handler midi registers with socketlib, run by the midi-qol.call query too */
export function registerMidiQuery(name: string, handler: MidiQueryHandler): void {
  // Called with the arguments its caller passed, as socketlib called it
  handlers.set(name, handler as unknown as Callable);
  CONFIG.queries[QUERY] ??= async (data: { name: string, args: unknown[], userId?: string }) => {
    const handler = handlers.get(data?.name)?.value;
    if (!handler) throw new Error(`midi-qol | ${data?.name} is not a midi query`);
    const args = (data.args ?? []).map(arg => mapOptions(arg, decodeWorkflowOptions));
    return mapOptions(await handler.call({ socketdata: { userId: data.userId } }, ...args), encodeWorkflowOptions);
  };
}

/**
 * Run `name` on `user`'s client: its handler directly when that is this client (socketlib did the same), else a
 * Foundry query. Throws what the handler throws, or Foundry's error for an inactive user.
 * `CONFIG.debug.midiQueriesViaServer` sends a query to oneself through the server too (tests).
 */
export async function queryUser(user: User.Implementation | null | undefined, name: string, ...args: unknown[]): Promise<any> {
  return queryUserWithin(user, name, undefined, ...args);
}

/** As queryUser, giving up after `timeout` milliseconds (Foundry's query timeout: it then rejects) */
export async function queryUserWithin(user: User.Implementation | null | undefined, name: string, timeout: number | undefined, ...args: unknown[]): Promise<any> {
  if (!user) throw new Error(`midi-qol | ${name}: no user to ask`);
  const handler = handlers.get(name)?.value;
  if (!handler) throw new Error(`midi-qol | ${name} is not a midi query`);
  const viaServer = !!(CONFIG.debug as { midiQueriesViaServer?: boolean }).midiQueriesViaServer;
  // As a remote call sees them: through the codec (socketlib's wrapper did the same for a call to oneself)
  const roundTrip = (value: unknown) => mapOptions(mapOptions(value, encodeWorkflowOptions), decodeWorkflowOptions);
  if (user.isSelf && !viaServer) return roundTrip(await handler.call({ socketdata: { userId: game.user?.id } }, ...args.map(roundTrip)));
  const result = await user.query(QUERY, { name, args: args.map(arg => mapOptions(arg, encodeWorkflowOptions)), userId: game.user?.id }, timeout === undefined ? undefined : { timeout });
  return mapOptions(result, decodeWorkflowOptions);
}

/** Each of `users`, not awaited: a broadcast (the player waits' messages); a failure is logged */
export function queryEach(users: Iterable<User.Implementation>, name: string, ...args: unknown[]): void {
  for (const user of users) {
    if (!user.active) continue;
    queryUser(user, name, ...args).catch(err => console.warn(`midi-qol | ${name} to ${user.name} failed`, err));
  }
}
