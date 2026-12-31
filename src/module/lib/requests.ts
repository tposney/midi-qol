import { configSettings } from "../settings.js";
import { decodeRolls, encodeRolls } from "./rollCodec.js";
import { DialogCountdown } from "./dialogCountdown.js";
import { beginPlayerWait, type PlayerWait, type WaitChoice, type WaitChoiceSpec } from "./playerWaits.js";
import { MidiRequest, RequestRegistry, type SettledHow } from "./requests/core.js";
import { Registry } from "../api/registry.js";

/*
 * Requests between clients. The requester asks
 * a user through Foundry's User#query and holds the request (lib/requests/core.ts): its deadline, the first answer,
 * clean-up. The asked client runs the handler registered for the request's type and shows the requester's deadline
 * (display only). Messages about a request (pause, resume, claim, settled) are queries too. A GM can answer for the
 * player from the player list (playerWaits) when the request gives choices.
 *
 *   registerRequestHandler("my-mod.pick", async (data, request) => { …show a dialog with request.countdown()…;
 *     if (!await request.claim()) return undefined; return choice; });
 *   const { value, how } = await askUser(user, { type: "my-mod.pick", data, kind: "pick", label: "Pick one",
 *     timeoutMs: 30_000, fallback: () => "none" }).settled;
 */

export const REQUEST_QUERY = "midi-qol.request";
export const REQUEST_EVENT_QUERY = "midi-qol.requestEvent";

type RequestEvent =
  // To the requester
  | { to: "holder", id: string, event: "pause" | "resume" | "claim" }
  // To the asked client
  | { to: "asked", id: string, event: "settled", how: SettledHow }
  | { to: "asked", id: string, event: "paused" | "resumed", remaining: number };

export type RequestHandler = (data: any, request: IncomingRequest) => unknown;
const handlers = new Registry<RequestHandler>();

/**
 * What the asked client runs for a request of `type`: its return value answers the request.
 * @param type the request type it answers (an AskSpec's `type`); registering again replaces the handler
 * @param handler given the request's data and the incoming request (its countdown, claim)
 */
export function registerRequestHandler(type: string, handler: RequestHandler): void {
  handlers.set(type, handler);
}

export function unregisterRequestHandler(type: string): boolean {
  return handlers.delete(type);
}

const held = new RequestRegistry();
/** The player-list entry of a held request a GM can answer */
const waits = new Map<string, PlayerWait<unknown>>();
const incoming = new Map<string, IncomingRequest>();

export interface AskSpec<T> {
  /** The registered handler (registerRequestHandler) the asked client runs. */
  type: string;
  /** JSON-serialisable. */
  data?: object;
  kind: string;
  actorUuid?: string;
  tokenUuid?: string;
  /** Shown to the GM in the player list. */
  label: string;
  /** Deciding time; 0 or less: none. */
  timeoutMs: number;
  /** The answer on time-out, disconnect or error (non-interactive). */
  fallback: () => T | Promise<T>;
  /** What a GM can answer with from the player list (playerWaits); the first is the default. None: the GM can't. */
  gmChoices?: Partial<Record<WaitChoice, WaitChoiceSpec<T>>>;
  source?: string;
  /** What asked (a workflow): the request's badge ends with it (endPlayerWaitsOwnedBy); the request itself is unchanged */
  owner?: object;
}

async function sendEvent(userId: string, event: RequestEvent): Promise<{ ok: boolean, remaining?: number }> {
  const user = game.users?.get(userId);
  if (!user?.active) return { ok: false };
  try { return (await user.query(REQUEST_EVENT_QUERY, event)) as { ok: boolean, remaining?: number }; }
  catch { return { ok: false }; }
}

/**
 * Ask `user` and hold the request. Settles with the user's answer, a GM's choice from the player list, the fallback
 * when the deadline passes, or the fallback when the user leaves (kept for the GM instead, with choices and the
 * *GM answers for players* setting on).
 * @param user the user asked
 * @param spec the request: its handler type and data, deadline, fallback, and what a GM can answer with
 */
export function askUser<T>(user: User.Implementation, spec: AskSpec<T>): MidiRequest<T> {
    const request = held.add(new MidiRequest<T>({
    kind: spec.kind, userId: user.id ?? undefined, actorUuid: spec.actorUuid, timeoutMs: spec.timeoutMs, fallback: spec.fallback,
    onSettled: ({ how }) => {
      waits.get(request.id)?.end();
      if (how !== "player") void sendEvent(user.id!, { to: "asked", id: request.id, event: "settled", how });
      Hooks.callAll("midi-qol.requestSettled", request, how);
    },
    onFailed: () => {
      waits.get(request.id)?.end();
      void sendEvent(user.id!, { to: "asked", id: request.id, event: "settled", how: "error" });
      Hooks.callAll("midi-qol.requestSettled", request, "error");
    }
  }, { id: foundry.utils.randomID() }));
  Hooks.callAll("midi-qol.requestStarted", request);
  // Every request asked of a player is listed as a wait (by a player's own client too); one with no answers of its own
  // the GM can answer with its default (what a time-out gives)
  const gmChoices = spec.gmChoices ?? { default: { label: "midi-qol.PlayerWaits.Choice.default", value: spec.fallback } };
  {
    const wait = beginPlayerWait<T>({
      kind: spec.kind, userId: user.id!, actorUuid: spec.actorUuid, tokenUuid: spec.tokenUuid, label: spec.label,
      choices: gmChoices, source: spec.source, keepDialogs: true, owner: spec.owner
    });
    if (wait) {
      waits.set(request.id, wait);
      const forget = () => { waits.delete(request.id); };
      void request.settled.then(forget, forget);
      void wait.settled.then(({ value }) => request.settle(value, "gm"));
    }
  }
  const keepForGM = () => waits.has(request.id) && configSettings.playerWaitGM;
  if (!user.active) {
    if (!keepForGM()) request.settleWith(spec.fallback, "disconnect");
    return request;
  }
  void user.query(REQUEST_QUERY, { type: spec.type, id: request.id, holderId: game.user!.id, remaining: request.deadline.remaining, data: encodeRolls(spec.data ?? {}) as object,
    label: spec.label, kind: spec.kind, actorUuid: spec.actorUuid, gmCanAnswer: waits.has(request.id) })
    .then(value => { request.settle(decodeRolls(value) as T, "player"); })
    .catch(err => {
      if (!request.pending) return;
      if (!user.active) { if (!keepForGM()) request.settleWith(spec.fallback, "disconnect"); return; }
      console.warn(`midi-qol | request ${spec.type} to ${user.name} failed`, err);
      request.settleWith(spec.fallback, "error");
    });
  return request;
}

/**
 * Settle a request this client holds (a GM's answer from a module's own UI).
 * @param id the held request's id
 * @param value the answer it settles with
 * @param how who or what answered, as reported with the settled request; "gm" when not given
 */
export function settleRequest(id: string, value: unknown, how: SettledHow = "gm"): boolean {
  return held.get(id)?.settle(value, how) ?? false;
}

export function heldRequests(): MidiRequest<unknown>[] {
  return held.all();
}

export function requestsFor(actorUuid: string): MidiRequest<unknown>[] {
  return held.forActor(actorUuid);
}

/** What a request is, as the asked client knows it (the hub's inbox) */
export interface IncomingMeta {
  type: string, label?: string, kind?: string, actorUuid?: string,
  /** A GM can answer it for the player from the player list (what claim races against, with the deadline) */
  gmCanAnswer?: boolean
}

/** A request shown in a choice the asked client's own UI can answer inline (the hub), instead of the handler's dialog */
export interface InlineChoice {
  title: string;
  /** Each a choice; several may be picked when `multiple` */
  choices: { value: string, label: string, img?: string, hint?: string }[];
  multiple?: boolean;
  /** A None answer (default: shown); off for a roll that must be made */
  none?: boolean;
  /** A way to the handler's own dialog instead (default: shown): the presenter answers undefined */
  dialog?: boolean;
  /** A line under the title */
  hint?: string;
}

export type RollModeChoice = "normal" | "advantage" | "disadvantage";

/**
 * A d20 roll request (a save, a concentration check, a defence roll) asked inline where the client's UI can (the hub):
 * the mode picked (roll without the dialog), "dialog" (no inline UI, or the player asked for the dialog: the handler's
 * own), "settled" (answered for the player meanwhile), or "none" when `decline` is offered and taken.
 */
export async function askRollInline(request: IncomingRequest | undefined, title: string, { hint, decline }: { hint?: string, decline?: boolean } = {}): Promise<RollModeChoice | "dialog" | "settled" | "none"> {
  if (!request) return "dialog";
  const say = (key: string) => game.i18n?.localize(key) ?? key;
  const answer = await request.present({ title, hint, none: !!decline, choices: [
    { value: "normal", label: say("midi-qol.Inbox.Roll") },
    { value: "advantage", label: say("DND5E.Advantage") },
    { value: "disadvantage", label: say("DND5E.Disadvantage") }
  ] });
  if (answer === undefined) return "dialog";
  if (request.settledHow) return "settled";
  if (!answer.length) return decline ? "none" : "settled";
  return answer[0] as RollModeChoice;
}
type Presenter = (request: IncomingRequest, choice: InlineChoice) => Promise<string[] | undefined> | undefined;
let presenter: Presenter | undefined;
/** The hub (while it runs) answers inline choices; returns how to stop */
export function registerRequestPresenter(fn: Presenter): () => void {
  presenter = fn;
  return () => { if (presenter === fn) presenter = undefined; };
}

/** A request on the asked client: its deadline (shown, owned by the requester), claim, and whether it was settled for them. */
export class IncomingRequest {
  readonly id: string;
  readonly holderId: string;
  readonly meta: IncomingMeta;
  /** The window answering it (its countdown's), for the inbox to bring forward */
  window: HTMLElement | undefined;
  readonly started = Date.now();
  /** Time left as last told by the requester (on asking, then on each pause and resume), and when */
  #toldRemaining: number;
  #toldAt = Date.now();
  #paused = false;
  /** The request had a deadline when asked (none: no countdown) */
  readonly #hasDeadline: boolean;
  #countdowns: DialogCountdown[] = [];
  #closers: ((how: SettledHow) => void)[] = [];
  #settledHow: SettledHow | undefined;

  constructor(id: string, holderId: string, remaining: number, meta: IncomingMeta = { type: "" }) {
    this.id = id;
    this.holderId = holderId;
    this.meta = meta;
    this.#toldRemaining = remaining;
    this.#hasDeadline = remaining > 0;
  }

  /** The time left as of now, by what the requester last said (on asking, pause, resume); paused: it doesn't run down. */
  get remaining(): number { return this.#paused ? this.#toldRemaining : Math.max(0, this.#toldRemaining - (Date.now() - this.#toldAt)); }
  get paused(): boolean { return this.#paused; }
  /** Answered for the player (a GM, the time-out, a disconnect): how, else undefined. */
  get settledHow(): SettledHow | undefined { return this.#settledHow; }

  /** A countdown for this request's dialog: display only, the requester decides when time is up. Pausing asks it. */
  countdown(): DialogCountdown | undefined {
    if (!this.#hasDeadline) return undefined;
    const countdown: DialogCountdown = new DialogCountdown({
      seconds: this.remaining / 1000,
      onExpire: () => { },
      onAttach: element => {
        if (this.window === element) return;
        this.window = element;
        Hooks.callAll("midi-qol.incomingRequestsChanged");
      },
      onPause: paused => {
        void this.#ask(paused).then(answer => {
          if (!answer.ok && paused) countdown.resume(false);
          else if (answer.remaining !== undefined) countdown.sync(answer.remaining);
        });
      }
    });
    this.#countdowns.push(countdown);
    return countdown;
  }

  /** The requester's deadline paused or resumed (a pick waiting for another's dialog): false when the requester refused */
  async hold(paused: boolean): Promise<boolean> {
    if (!this.#hasDeadline || this.#settledHow) return false;
    return (await this.#ask(paused)).ok;
  }

  async #ask(paused: boolean) {
    const answer = await sendEvent(this.holderId, { to: "holder", id: this.id, event: paused ? "pause" : "resume" });
    if (answer.ok && answer.remaining !== undefined) { this.#toldRemaining = answer.remaining; this.#toldAt = Date.now(); this.#paused = paused; }
    return answer;
  }

  /** Asked inline by the client's own UI (the hub's inbox) when it takes choices: the picked values; undefined: not
   * shown there, so the handler shows its own dialog */
  present(choice: InlineChoice): Promise<string[] | undefined> | undefined {
    return presenter?.(this, choice);
  }

  /** The player has decided: false when it was already answered for them (drop what they chose). */
  async claim(): Promise<boolean> {
    if (this.#settledHow) return false;
    // Nothing else can answer it (no deadline, no GM answering for the player): the requester needn't be asked. Its
    // other endings (its use abandoned, a disconnect) reach this client as settled
    if (!this.#hasDeadline && !this.meta.gmCanAnswer) return true;
    const answer = await sendEvent(this.holderId, { to: "holder", id: this.id, event: "claim" });
    if (answer.ok) for (const countdown of this.#countdowns) countdown.stop();
    return answer.ok;
  }

  /** Called when the request is answered for the player: close its dialog. */
  onSettled(close: (how: SettledHow) => void): void {
    if (this.#settledHow) close(this.#settledHow);
    else this.#closers.push(close);
  }

  _settled(how: SettledHow) {
    if (this.#settledHow) return;
    this.#settledHow = how;
    for (const countdown of this.#countdowns) countdown.stop();
    for (const close of this.#closers.splice(0)) {
      try { close(how); } catch (err) { console.error("midi-qol | closing a settled request", err); }
    }
  }

  _sync(paused: boolean, remaining: number) {
    this.#toldRemaining = remaining;
    this.#toldAt = Date.now();
    this.#paused = paused;
    for (const countdown of this.#countdowns) {
      countdown.sync(remaining);
      if (paused) countdown.pause(false);
      else countdown.resume(false);
    }
  }

  _end() {
    for (const countdown of this.#countdowns) countdown.stop();
    this.#closers = [];
  }
}

async function onRequest({ type, id, holderId, remaining, data, label, kind, actorUuid, gmCanAnswer }: { type: string, id: string, holderId: string, remaining: number, data: object, label?: string, kind?: string, actorUuid?: string, gmCanAnswer?: boolean }) {
  const handler = handlers.get(type)?.value;
  if (!handler) throw new Error(`midi-qol | no request handler ${type} on ${game.user?.name}`);
  const request = new IncomingRequest(id, holderId, remaining, { type, label, kind, actorUuid, gmCanAnswer });
  incoming.set(id, request);
  Hooks.callAll("midi-qol.incomingRequestsChanged");
  // An answer's rolls travel as roll data, revived as Rolls by the requester
  try { return encodeRolls(await handler(decodeRolls(data), request)); }
  finally {
    incoming.delete(id);
    request._end();
    Hooks.callAll("midi-qol.incomingRequestsChanged");
  }
}

/** What this client is being asked now, oldest first (the hub's inbox) */
export function incomingRequests(): IncomingRequest[] {
  return [...incoming.values()].sort((a, b) => a.started - b.started);
}

function onRequestEvent(data: { to: "holder" | "asked", id: string, event: string, how?: string, remaining?: number }): { ok: boolean, remaining?: number } {
  const event = data as RequestEvent;
  if (event.to === "holder") {
    const request = held.get(event.id);
    if (!request?.pending) return { ok: false };
    const ok = event.event === "pause" ? request.pause() : event.event === "resume" ? request.resume() : request.claim();
    // Claimed: the player is acting on their answer, so the GM can't answer for them any more
    if (ok && event.event === "claim") waits.get(event.id)?.end();
    return { ok, remaining: request.deadline.remaining };
  }
  const request = incoming.get(event.id);
  if (!request) return { ok: false };
  if (event.event === "settled") request._settled(event.how);
  else request._sync(event.event === "paused", event.remaining);
  return { ok: true };
}

/**
 * Pause or resume a request this client holds (the requester's own pause), telling the asked client.
 * @param id the held request's id
 * @param paused true pauses its deadline, false resumes it
 */
export function pauseRequest(id: string, paused: boolean): boolean {
  const request = held.get(id);
  if (!request) return false;
  const ok = paused ? request.pause() : request.resume();
  if (ok && request.spec.userId) void sendEvent(request.spec.userId, { to: "asked", id, event: paused ? "paused" : "resumed", remaining: request.deadline.remaining });
  return ok;
}

/** Register the queries; before setupPlayerWaits, so a disconnect settles a request before playerWaits sees it. */
export function setupRequests() {
  CONFIG.queries[REQUEST_QUERY] = onRequest;
  CONFIG.queries[REQUEST_EVENT_QUERY] = onRequestEvent;
  Hooks.on("userConnected", (user: User.Implementation, connected: boolean) => {
    if (connected) return;
    for (const request of held.forUser(user.id!)) {
      // Kept for the GM when the player list can answer it (playerWaits marks it offline)
      if (request.phase === "deciding" && configSettings.playerWaitGM && waits.has(request.id)) continue;
      request.settleWith(request.spec.fallback, "disconnect");
    }
  });
}

/** Requests between clients: ask a user and hold the request (its deadline, first answer, clean-up); register handlers for a request type */
export const requestsApi = { ask: askUser, registerHandler: registerRequestHandler, unregisterHandler: unregisterRequestHandler, settle: settleRequest, pause: pauseRequest, held: heldRequests, for: requestsFor, incoming: incomingRequests };
