import { DialogCountdown } from "./dialogCountdown.js";
import { type WaitChoice, type WaitChoiceSpec } from "./playerWaits.js";
import { MidiRequest, type SettledHow } from "./requests/core.js";
export declare const REQUEST_QUERY = "midi-qol.request";
export declare const REQUEST_EVENT_QUERY = "midi-qol.requestEvent";
export type RequestHandler = (data: any, request: IncomingRequest) => unknown;
/**
 * What the asked client runs for a request of `type`: its return value answers the request.
 * @param type the request type it answers (an AskSpec's `type`); registering again replaces the handler
 * @param handler given the request's data and the incoming request (its countdown, claim)
 */
export declare function registerRequestHandler(type: string, handler: RequestHandler): void;
export declare function unregisterRequestHandler(type: string): boolean;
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
/**
 * Ask `user` and hold the request. Settles with the user's answer, a GM's choice from the player list, the fallback
 * when the deadline passes, or the fallback when the user leaves (kept for the GM instead, with choices and the
 * *GM answers for players* setting on).
 * @param user the user asked
 * @param spec the request: its handler type and data, deadline, fallback, and what a GM can answer with
 */
export declare function askUser<T>(user: User.Implementation, spec: AskSpec<T>): MidiRequest<T>;
/**
 * Settle a request this client holds (a GM's answer from a module's own UI).
 * @param id the held request's id
 * @param value the answer it settles with
 * @param how who or what answered, as reported with the settled request; "gm" when not given
 */
export declare function settleRequest(id: string, value: unknown, how?: SettledHow): boolean;
export declare function heldRequests(): MidiRequest<unknown>[];
export declare function requestsFor(actorUuid: string): MidiRequest<unknown>[];
/** What a request is, as the asked client knows it (the hub's inbox) */
export interface IncomingMeta {
    type: string;
    label?: string;
    kind?: string;
    actorUuid?: string;
    /** A GM can answer it for the player from the player list (what claim races against, with the deadline) */
    gmCanAnswer?: boolean;
}
/** A request shown in a choice the asked client's own UI can answer inline (the hub), instead of the handler's dialog */
export interface InlineChoice {
    title: string;
    /** Each a choice; several may be picked when `multiple` */
    choices: {
        value: string;
        label: string;
        img?: string;
        hint?: string;
    }[];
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
export declare function askRollInline(request: IncomingRequest | undefined, title: string, { hint, decline }?: {
    hint?: string;
    decline?: boolean;
}): Promise<RollModeChoice | "dialog" | "settled" | "none">;
type Presenter = (request: IncomingRequest, choice: InlineChoice) => Promise<string[] | undefined> | undefined;
/** The hub (while it runs) answers inline choices; returns how to stop */
export declare function registerRequestPresenter(fn: Presenter): () => void;
/** A request on the asked client: its deadline (shown, owned by the requester), claim, and whether it was settled for them. */
export declare class IncomingRequest {
    #private;
    readonly id: string;
    readonly holderId: string;
    readonly meta: IncomingMeta;
    /** The window answering it (its countdown's), for the inbox to bring forward */
    window: HTMLElement | undefined;
    readonly started: number;
    constructor(id: string, holderId: string, remaining: number, meta?: IncomingMeta);
    /** The time left as of now, by what the requester last said (on asking, pause, resume); paused: it doesn't run down. */
    get remaining(): number;
    get paused(): boolean;
    /** Answered for the player (a GM, the time-out, a disconnect): how, else undefined. */
    get settledHow(): SettledHow | undefined;
    /** A countdown for this request's dialog: display only, the requester decides when time is up. Pausing asks it. */
    countdown(): DialogCountdown | undefined;
    /** The requester's deadline paused or resumed (a pick waiting for another's dialog): false when the requester refused */
    hold(paused: boolean): Promise<boolean>;
    /** Asked inline by the client's own UI (the hub's inbox) when it takes choices: the picked values; undefined: not
     * shown there, so the handler shows its own dialog */
    present(choice: InlineChoice): Promise<string[] | undefined> | undefined;
    /** The player has decided: false when it was already answered for them (drop what they chose). */
    claim(): Promise<boolean>;
    /** Called when the request is answered for the player: close its dialog. */
    onSettled(close: (how: SettledHow) => void): void;
    _settled(how: SettledHow): void;
    _sync(paused: boolean, remaining: number): void;
    _end(): void;
}
/** What this client is being asked now, oldest first (the hub's inbox) */
export declare function incomingRequests(): IncomingRequest[];
/**
 * Pause or resume a request this client holds (the requester's own pause), telling the asked client.
 * @param id the held request's id
 * @param paused true pauses its deadline, false resumes it
 */
export declare function pauseRequest(id: string, paused: boolean): boolean;
/** Register the queries; before setupPlayerWaits, so a disconnect settles a request before playerWaits sees it. */
export declare function setupRequests(): void;
/** Requests between clients: ask a user and hold the request (its deadline, first answer, clean-up); register handlers for a request type */
export declare const requestsApi: {
    ask: typeof askUser;
    registerHandler: typeof registerRequestHandler;
    unregisterHandler: typeof unregisterRequestHandler;
    settle: typeof settleRequest;
    pause: typeof pauseRequest;
    held: typeof heldRequests;
    for: typeof requestsFor;
    incoming: typeof incomingRequests;
};
export {};
