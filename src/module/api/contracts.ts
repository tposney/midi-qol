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
 */

export interface Declared { id: string, description: string, /** Raised on every client; a handler picks where it runs (`on`) */ placed?: boolean }
export interface FactOptions { priority?: number, /** A placed fact: the client that runs the handler (the fact's places; default "gm") */ on?: string }
export type FactHandler<P = unknown> = (payload: Readonly<P>) => unknown;
export type Interceptor<C = unknown> = (context: C) => unknown;

const report = (kind: string, id: string, handler: string, err: unknown) => console.warn(`midi-qol | ${kind} ${id}: handler ${handler} failed`, err);

const facts = new Map<string, { description?: string, placed?: boolean, handlers: Registry<FactHandler<never>, { on?: string }> }>();
const points = new Map<string, { description?: string, handlers: Registry<Interceptor<never>> }>();

function entryOf<E>(map: Map<string, E>, id: string, fresh: () => NoInfer<E>): E {
  let entry = map.get(id);
  if (!entry) map.set(id, entry = fresh());
  return entry;
}
const factOf = (id: string) => entryOf(facts, id, () => ({ handlers: new Registry<FactHandler<never>, { on?: string }>() }));
const pointOf = (id: string) => entryOf(points, id, () => ({ handlers: new Registry<Interceptor<never>>() }));

let delivering: Promise<void> = Promise.resolve();

/** Declare a fact; what it returns raises it */
export function defineFact<P extends object>(id: string, description: string, options: { here?: (place: string, payload: Readonly<P>) => boolean } = {}): { raise(payload: P): void, readonly heard: boolean } {
  const fact = factOf(id);
  fact.description = description;
  fact.placed = !!options.here;
  return {
    /** Whether anything listens (a raiser may skip building its payload) */
    get heard() { return fact.handlers.size > 0; },
    raise(payload) {
      if (!fact.handlers.size) return;
      const frozen = Object.freeze({ ...payload });
      // Delivered in the order raised, after the raiser has gone on
      delivering = delivering.then(() => {
        for (const { id: handler, value, meta } of fact.handlers.entries()) {
          try {
            if (options.here && !options.here(meta.on ?? "gm", frozen)) continue;
            const result = (value as FactHandler<P>)(frozen);
            if (result instanceof Promise) result.catch((err: unknown) => report("fact", id, handler, err));
          } catch (err) { report("fact", id, handler, err); }
        }
      });
    }
  };
}

/** Hear a fact (MidiQOL.facts.register); what it returns stops hearing it */
export function onFact<P = unknown>(fact: string, id: string, handler: FactHandler<P>, options: FactOptions = {}): () => void {
  const handlers = factOf(fact).handlers;
  handlers.set(id, handler as FactHandler<never>, { priority: options.priority }, { on: options.on });
  return () => { if (handlers.get(id)?.value === handler) handlers.delete(id); };
}

/** Every fact raised so far has been delivered (tests) */
export function factsDelivered(): Promise<void> { return delivering; }

/** Declare an interception point; what it returns runs it */
export function definePoint<C extends object>(id: string, description: string, options: { stopped?: (context: C) => boolean } = {}): { run(context: C): Promise<C>, readonly intercepted: boolean } {
  const point = pointOf(id);
  point.description = description;
  return {
    /** Whether anything intercepts (a caller may skip building its context) */
    get intercepted() { return point.handlers.size > 0; },
    async run(context) {
      for (const { id: handler, value } of point.handlers.entries()) {
        try { await (value as Interceptor<C>)(context); }
        catch (err) { report("point", id, handler, err); }
        if (options.stopped?.(context)) break;
      }
      return context;
    }
  };
}

/** Step in at a point (MidiQOL.interception.register); what it returns steps out */
export function intercept<C = unknown>(point: string, id: string, handler: Interceptor<C>, options: { priority?: number } = {}): () => void {
  const handlers = pointOf(point).handlers;
  handlers.set(id, handler as Interceptor<never>, options);
  return () => { if (handlers.get(id)?.value === handler) handlers.delete(id); };
}

const declared = (map: Map<string, { description?: string, placed?: boolean }>): Declared[] =>
  [...map].filter(([, entry]) => entry.description !== undefined).map(([id, entry]) => ({ id, description: entry.description ?? "", ...(entry.placed ? { placed: true } : {}) }));

export const factsApi = { register: onFact, list: () => declared(facts) };
export const interceptionApi = { register: intercept, list: () => declared(points) };
