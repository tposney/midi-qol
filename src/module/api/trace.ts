/*
 * Where midi's own reactions to a use sit, for whoever is listening (MidiQOL.trace.listen): `event` a use raising a
 * rule event (rules for it or not), `rules` an event's rules being run, `reaction` / `reaction.ask` a reaction asked
 * about, `expire.*` special durations checked. Called in line, so a listener sees them in order with the hooks
 * and onUse passes around them (the order tests pin these before any of them moves). Nothing listening: nothing done.
 * Pure: no Foundry globals.
 */

export type TraceListener = (kind: string, id: string) => void;

const listeners = new Set<TraceListener>();

export function trace(kind: string, id: string): void {
  if (!listeners.size) return;
  for (const listener of listeners) {
    try { listener(kind, id); }
    catch (err) { console.warn("midi-qol | trace listener failed", err); }
  }
}

export const traceApi = {
  /**
   * Hear each traced point as it is reached; what it returns stops listening
   * @param listener called with the kind and id of each one
   */
  listen(listener: TraceListener): () => void {
    listeners.add(listener);
    return () => { listeners.delete(listener); };
  }
};
