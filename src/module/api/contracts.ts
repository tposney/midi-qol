import { Registry } from "./registry.js";

/*
 * Two of midi's three contracts for code that reacts to what happens (the third, contributions, is the services
 * registry: midi asks, handlers answer). Pure: no Foundry globals.
 *
 * A fact: something happened. Raised once, where it happens, after it happens. A handler can't cancel or change it
 * (its payload is frozen), the raiser never waits for handlers, and one that throws doesn't stop the others.
 *
 * An interception point: something is about to happen and may be changed. The point's context carries its commands
 * (what may change, whether it can be cancelled). Handlers run higher priority first and each is waited for; one that
 * throws is reported and the next runs. A point that can be stopped says how (`stopped`): the rest are then skipped.
 *
 * Each is declared once with what it is about; a handler may be registered before its fact or point is declared.
 *
 * A placed fact is raised on every client; each handler says which one runs it (`on`: the fact's definition decides
 * what a place means for a payload), so the work a fact causes isn't all one client's. Default: "gm".
 *
 * Roles: a fact or point says who and what it is about (`roles`: the actor, the item, the use, the target...), and a
 * handler may be narrowed to one of them (`about: { item: uuid }`): it then runs only for that item's. What a hook
 * named with a uuid (`midi-qol.RollComplete.<uuid>`) did.
 *
 * Once: a handler registered with `once` runs the first time it matches and is then removed (Hooks.once). One that
 * can no longer run is dropped: when what it is narrowed to is gone (dropAbout: a use ended, a document deleted),
 * or after its `timeout`.
 */

export interface Declared { id: string, description: string, /** Raised on every client; a handler picks where it runs (`on`) */ placed?: boolean, /** What a handler may be narrowed to (`about`) */ roles?: string[] }
/** Role → the uuid (a use: its id) a handler is narrowed to; every role given must match */
export type About = Readonly<Record<string, string>>;
/** What a fact or point is about: role → how its uuid, or uuids, are read from the payload or context */
export type Roles<S> = Readonly<Record<string, (subject: S) => string | readonly string[] | null | undefined>>;
export interface Narrowing { about?: About }
export interface OnceOptions { /** Milliseconds after which a handler that hasn't run is dropped */ timeout?: number }
export interface FactOptions extends Narrowing { priority?: number, /** A placed fact: the client that runs the handler (the fact's places; default "gm") */ on?: string }
export interface PointOptions extends Narrowing { priority?: number, /** A placed point: the client that runs the handler (default: the one running the point) */ on?: string }
export type FactHandler<P = unknown> = (payload: Readonly<P>) => unknown;
export type Interceptor<C = unknown> = (context: C) => unknown;

/** A context a handler may cancel: the handlers after the one that does don't run */
export interface Cancellable {
  readonly cancelled: boolean;
  cancel(): void;
}
/** The `stopped` of a point whose context is cancellable */
export const stopped = (context: Cancellable): boolean => context.cancelled;
/** A point's context from what it is about, with `cancelled` and `cancel()` */
export function cancellable<T extends object>(about: T): T & Cancellable {
  let cancelled = false;
  return Object.defineProperties(about as T & Cancellable, {
    cancelled: { get: () => cancelled, enumerable: true },
    cancel: { value: () => { cancelled = true; } }
  });
}

const report = (kind: string, id: string, handler: string, err: unknown) => console.warn(`midi-qol | ${kind} ${id}: handler ${handler} failed`, err);

/** What the registry keeps about a handler; `gone` is told when a once handler is removed without having run */
interface Meta { on?: string, about?: About, once?: boolean, timer?: ReturnType<typeof setTimeout>, gone?: () => void }
interface Entry<H> { description?: string, placed?: boolean, roles?: Roles<never>, here?: unknown, handlers: Registry<H, Meta> }
const facts = new Map<string, Entry<FactHandler<never>>>();
const points = new Map<string, Entry<Interceptor<never>>>();
/** Told when handlers come or go: a fact's ("fact"), or a point's with a place ("placed"). Whoever tells other clients what this one has */
const changeListeners: ((kind: "fact" | "placed") => void)[] = [];
export function onHandlersChanged(listener: (kind: "fact" | "placed") => void): () => void {
  changeListeners.push(listener);
  return () => { const index = changeListeners.indexOf(listener); if (index >= 0) changeListeners.splice(index, 1); };
}

function entryOf<E>(map: Map<string, E>, id: string, fresh: () => NoInfer<E>): E {
  let entry = map.get(id);
  if (!entry) map.set(id, entry = fresh());
  return entry;
}
const factOf = (id: string) => entryOf(facts, id, () => ({ handlers: new Registry<FactHandler<never>, Meta>() }));
const pointOf = (id: string) => entryOf(points, id, () => ({ handlers: new Registry<Interceptor<never>, Meta>() }));
/** A handler came or went: the listeners that tell other clients are told only of what they pass on */
function changed(kind: string, meta: Meta | undefined): void {
  const what = kind === "fact" ? "fact" : meta?.on ? "placed" : undefined;
  if (what) for (const listener of [...changeListeners]) listener(what);
}

/** Whether a handler narrowed to `about` is for this payload or context */
function matches<S>(about: About | undefined, roles: Roles<S> | undefined, subject: S): boolean {
  if (!about) return true;
  for (const [role, uuid] of Object.entries(about)) {
    const value = roles?.[role]?.(subject);
    if (!(typeof value === "string" ? value === uuid : value?.includes(uuid))) return false;
  }
  return true;
}

/** A role the fact or point doesn't have: refused when it is known, else when it is declared */
function checkAbout(kind: string, id: string, roles: Roles<never> | undefined, about: About | undefined, declared: boolean): void {
  // Whatever the fact or point, a role is narrowed to a uuid: anything else (an id not yet known) could never match
  const empty = Object.entries(about ?? {}).filter(([, uuid]) => typeof uuid !== "string" || !uuid).map(([role]) => role);
  if (empty.length) throw new Error(`midi-qol | ${kind} ${id}: about.${empty.join(", about.")} must be a uuid (or a use's key or id), got nothing`);
  const unknown = Object.keys(about ?? {}).filter(role => !roles?.[role]);
  if (unknown.length && declared) throw new Error(`midi-qol | ${kind} ${id} has no role ${unknown.join(", ")}: it is about ${Object.keys(roles ?? {}).join(", ") || "nothing a handler can be narrowed to"}`);
}

/** Take a once handler out as it runs */
function take<H>(kind: string, handlers: Registry<H, Meta>, id: string, meta: Meta): void {
  if (!meta.once) return;
  if (meta.timer) clearTimeout(meta.timer);
  handlers.delete(id);
  track(handlers, id, meta, false);
  changed(kind, meta);
}

/** Remove a handler that hasn't run (its remover, its timeout, dropAbout) */
function remove<H>(kind: string, handlers: Registry<H, Meta>, id: string, value: H): void {
  const entry = handlers.get(id);
  if (!entry || entry.value !== value) return;
  if (entry.meta.timer) clearTimeout(entry.meta.timer);
  handlers.delete(id);
  track(handlers, id, entry.meta, false);
  changed(kind, entry.meta);
  entry.meta.gone?.();
}

/** The once handlers narrowed to something, by registry and id: what dropAbout has to look at (usually none) */
const narrowedOnce = new Map<Registry<never, Meta>, Set<string>>();
function track<H>(handlers: Registry<H, Meta>, id: string, meta: Meta | undefined, on: boolean): void {
  if (!meta?.once || !meta.about) return;
  const key = handlers as unknown as Registry<never, Meta>;
  if (on) (narrowedOnce.get(key) ?? narrowedOnce.set(key, new Set()).get(key)!).add(id);
  else if (narrowedOnce.get(key)?.delete(id) && !narrowedOnce.get(key)!.size) narrowedOnce.delete(key);
}

let onces = 0;
function add<H>(kind: string, target: string, entry: Entry<H>, id: string, handler: H, options: FactOptions & OnceOptions, once?: { gone?: () => void }): () => void {
  checkAbout(kind, target, entry.roles, options.about, entry.description !== undefined);
  const meta: Meta = { on: options.on, about: options.about, ...(once ? { once: true, gone: once.gone } : {}) };
  const replaced = entry.handlers.get(id)?.meta;
  track(entry.handlers, id, replaced, false);
  entry.handlers.set(id, handler, { priority: options.priority }, meta);
  track(entry.handlers, id, meta, true);
  changed(kind, meta.on ? meta : replaced);
  if (once && options.timeout !== undefined) meta.timer = setTimeout(() => remove(kind, entry.handlers, id, handler), options.timeout);
  return () => remove(kind, entry.handlers, id, handler);
}

const declaredListeners = new Set<(id: string) => void>();
/** Told each fact as it is declared (the rules bridge: a fact declared after the rules that name it) */
export function onFactDeclared(listener: (id: string) => void): () => void {
  declaredListeners.add(listener);
  return () => { declaredListeners.delete(listener); };
}

let delivering: Promise<void> = Promise.resolve();
/** After what is already queued; a step that throws is reported and the queue goes on */
function queue(step: () => void): void {
  delivering = delivering.then(step).catch((err: unknown) => console.warn("midi-qol | facts: a queued step failed", err));
}

/** Declare a fact; what it returns raises it */
export function defineFact<P extends object>(id: string, description: string, options: {
  here?: (place: string, payload: Readonly<P>) => boolean, roles?: Roles<Readonly<P>>,
  /** The fact is the last about these (a use that is over: its ids): once handlers narrowed to them that haven't run are dropped after it */
  ends?: (payload: Readonly<P>) => readonly string[]
} = {}): { raise(payload: P): void, readonly heard: boolean } {
  const fact = factOf(id);
  fact.description = description;
  fact.placed = !!options.here;
  fact.roles = options.roles as Roles<never> | undefined;
  for (const { id: handler, meta } of fact.handlers.list())
    try { checkAbout("fact", id, fact.roles, meta.about, true); } catch (err) { report("fact", id, handler, err); }
  for (const listener of declaredListeners) try { listener(id); } catch (err) { report("fact", id, "declared", err); }
  return {
    /** Whether anything listens (a raiser may skip building its payload) */
    get heard() { return fact.handlers.size > 0; },
    raise(payload) {
      if (!fact.handlers.size) {
        if (options.ends) for (const uuid of options.ends(payload)) dropAbout(uuid);
        return;
      }
      const frozen = Object.freeze({ ...payload });
      // Delivered in the order raised, after the raiser has gone on
      queue(() => {
        for (const { id: handler, value, meta } of fact.handlers.entries()) {
          try {
            if (options.here && !options.here(meta.on ?? "gm", frozen)) continue;
            if (!matches(meta.about, options.roles, frozen)) continue;
            take("fact", fact.handlers, handler, meta);
            const result = (value as FactHandler<P>)(frozen);
            if (result instanceof Promise) result.catch((err: unknown) => report("fact", id, handler, err));
          } catch (err) { report("fact", id, handler, err); }
        }
      });
      if (options.ends) for (const uuid of options.ends(frozen)) dropAbout(uuid);
    }
  };
}

/**
 * Hear a fact (MidiQOL.facts.register); what it returns stops hearing it
 * @param fact the fact's id
 * @param id the handler's id; registering it again replaces the handler
 * @param handler called with the fact's frozen payload
 * @param options `priority`: higher is called first; `on`: the client that runs it for a placed fact (default "gm"); `about`: the roles it is narrowed to
 */
export function onFact<P = unknown>(fact: string, id: string, handler: FactHandler<P>, options: FactOptions = {}): () => void {
  return add("fact", fact, factOf(fact), id, handler as FactHandler<never>, options);
}

/**
 * Hear a fact once (MidiQOL.facts.once), as Hooks.once: removed as it runs; what it returns removes it before then
 * @param fact the fact's id
 * @param handler called with the fact's frozen payload
 * @param options as register's, and `timeout`: milliseconds after which a handler that hasn't run is dropped
 */
export function onceFact<P = unknown>(fact: string, handler: FactHandler<P>, options: FactOptions & OnceOptions = {}): () => void {
  return add("fact", fact, factOf(fact), `once.${++onces}`, handler as FactHandler<never>, options, {});
}

/**
 * The next time a fact is raised (MidiQOL.facts.next): its payload, or undefined when the wait is dropped (dropAbout, `timeout`)
 * @param fact the fact's id
 * @param options as register's, and `timeout`: milliseconds after which the wait is dropped
 */
export function nextFact<P = unknown>(fact: string, options: FactOptions & OnceOptions = {}): Promise<Readonly<P> | undefined> {
  return new Promise(resolve => { add("fact", fact, factOf(fact), `once.${++onces}`, ((payload: Readonly<P>) => resolve(payload)) as FactHandler<never>, options, { gone: () => resolve(undefined) }); });
}

/**
 * What a handler was narrowed to is gone (a use ended: its id; a document deleted: its uuid, which also covers what it
 * holds): the once handlers narrowed to it are dropped, after the facts already raised have been delivered.
 */
export function dropAbout(uuid: string): void {
  if (!uuid || !narrowedOnce.size) return;
  const gone = (about: About | undefined) => Object.values(about ?? {}).some(value => typeof value === "string" && (value === uuid || value.startsWith(`${uuid}.`)));
  queue(() => {
    for (const [handlers, ids] of [...narrowedOnce]) {
      const kind = [...facts.values()].some(fact => (fact.handlers as unknown) === handlers) ? "fact" : "point";
      for (const id of [...ids]) {
        const entry = handlers.get(id);
        if (entry && gone(entry.meta.about)) remove(kind, handlers, id, entry.value);
      }
    }
  });
}

/** Every fact raised so far has been delivered (tests) */
export function factsDelivered(): Promise<void> { return delivering; }

/** Declare an interception point; what it returns runs it */
export function definePoint<C extends object>(id: string, description: string, options: { stopped?: (context: C) => boolean, here?: (place: string, context: C) => boolean, roles?: Roles<C> } = {}): { run(context: C): Promise<C>, readonly intercepted: boolean } {
  const point = pointOf(id);
  point.description = description;
  point.placed = !!options.here;
  point.roles = options.roles as Roles<never> | undefined;
  point.here = options.here;
  for (const { id: handler, meta } of point.handlers.list())
    try { checkAbout("point", id, point.roles, meta.about, true); } catch (err) { report("point", id, handler, err); }
  return {
    /** Whether anything intercepts (a caller may skip building its context) */
    get intercepted() { return point.handlers.size > 0; },
    async run(context) {
      await runHandlers(id, point, context, undefined, options.stopped);
      return context;
    }
  };
}

/**
 * Step in at a point (MidiQOL.interception.register); what it returns steps out
 * @param point the point's id
 * @param id the handler's id; registering it again replaces the handler
 * @param handler called with the point's context, and waited for
 * @param options `priority`: higher runs first; `on`: the client that runs it for a placed point (default: the one running the point); `about`: the roles it is narrowed to
 */
export function intercept<C = unknown>(point: string, id: string, handler: Interceptor<C>, options: PointOptions = {}): () => void {
  return add("point", point, pointOf(point), id, handler as Interceptor<never>, options);
}

/**
 * Step in at a point once (MidiQOL.interception.once): removed as it runs; what it returns removes it before then
 * @param point the point's id
 * @param handler called with the point's context, and waited for
 * @param options as register's, and `timeout`: milliseconds after which a handler that hasn't run is dropped
 */
export function interceptOnce<C = unknown>(point: string, handler: Interceptor<C>, options: PointOptions & OnceOptions = {}): () => void {
  return add("point", point, pointOf(point), `once.${++onces}`, handler as Interceptor<never>, options, {});
}

/** The points with a handler placed at `place` (what a client tells the others it can run) */
export function pointsPlaced(place: string): string[] {
  return [...points].filter(([, point]) => point.handlers.list().some(entry => entry.meta.on === place)).map(([id]) => id);
}

/** Run only a point's handlers placed at `place`, in order (the client asked to run them for another's point); stops when `stopped` says */
export async function runPlaced<C extends object>(pointId: string, place: string, context: C, stopped?: (context: C) => boolean): Promise<void> {
  const point = points.get(pointId);
  if (point) await runHandlers(pointId, point, context, place, stopped);
}

/**
 * A point's handlers, in order, each waited for; narrowed handlers only when they match, once handlers taken as they
 * run. `place`: only the handlers placed there (another client's point); else those whose place means this client
 */
async function runHandlers<C extends object>(id: string, point: Entry<Interceptor<never>>, context: C, place: string | undefined, stopped?: (context: C) => boolean): Promise<void> {
  const here = point.here as ((place: string, context: C) => boolean) | undefined;
  for (const { id: handler, value, meta } of point.handlers.entries()) {
    if (place !== undefined ? meta.on !== place : meta.on && here && !here(meta.on, context)) continue;
    if (!matches(meta.about, point.roles as Roles<C> | undefined, context)) continue;
    take("point", point.handlers, handler, meta);
    try { await (value as Interceptor<C>)(context); }
    catch (err) { report("point", id, handler, err); }
    if (stopped?.(context)) { stoppers.set(context, handler); break; }
  }
}

/** The handler that stopped a point's run, by its context (undefined: it ran through) */
const stoppers = new WeakMap<object, string>();
export function stoppedBy(context: object): string | undefined { return stoppers.get(context); }

const declared = (map: Map<string, Entry<unknown>>): Declared[] =>
  [...map].filter(([, entry]) => entry.description !== undefined).map(([id, entry]) =>
    ({ id, description: entry.description ?? "", ...(entry.placed ? { placed: true } : {}), ...(entry.roles ? { roles: Object.keys(entry.roles) } : {}) }));

/** The facts something hears on this client */

/**
 * Declare a fact (MidiQOL.facts.define): the call midi declares its own with. A fact already declared is refused (a
 * module can't redefine another's or midi's). Every declared fact is also a rule event, `fact:<id>`, run for the
 * creature its payload's `actorUuid` names (lib/entries/contractEvents.ts).
 */
export function defineOwnFact<P extends object>(id: string, description: string, options: Parameters<typeof defineFact<P>>[2] = {}): ReturnType<typeof defineFact<P>> {
  if (facts.get(id)?.description !== undefined) throw new Error(`midi-qol | fact ${id} is already declared`);
  return defineFact<P>(id, description, options);
}

export const factsApi = { register: onFact, once: onceFact, next: nextFact, define: defineOwnFact, list: () => declared(facts as Map<string, Entry<unknown>>) };
export const interceptionApi = { register: intercept, once: interceptOnce, list: () => declared(points as Map<string, Entry<unknown>>) };
