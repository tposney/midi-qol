import { defineService, reportServiceProblem } from "../../api/services.js";

/*
 * combatRecord (single): what happened in a combat, for the hub's "since my last turn". A module records it (Encounter
 * Chronicle); midi's own provider keeps the current session in memory. What is known about creatures is midi's own
 * (lib/creatureKnowledge.ts), whichever provider records events.
 *
 *   MidiQOL.services.register("combatRecord", "my-module", {
 *     events: ({ subject, since, viewer }) => [...]
 *   }, { priority: 10 });
 *
 * It answers for one viewer: a provider leaves out what that user shouldn't learn (an unseen creature's name, a hit or
 * miss the reveal policy hides). Records come from midi's cues (`midi-qol.cue` on the using client,
 * `midi-qol.cueReceived` on the others) with their per-target outcomes, and from effects created and deleted.
 */

export type RecordKind = "attacked" | "saved" | "damaged" | "healed" | "effectGained" | "effectEnded";

export interface RecordEvent {
  kind: RecordKind;
  round: number;
  turn: number;
  /** Who did it, as the viewer may know it */
  source?: { uuid?: string, name: string };
  /** What was used */
  item?: string;
  /** damaged / healed */
  amount?: number;
  damageType?: string;
  /** effectGained / effectEnded */
  effect?: string;
  outcome?: "hit" | "miss" | "critical" | "success" | "failure";
}

export interface EventsQuery {
  /** Token document uuid */
  subject: string;
  /** Since the subject's last turn ended, or since a point in its combat */
  since: "lastTurn" | { round: number, turn: number };
  kinds?: RecordKind[];
  viewer: User.Implementation;
}

export interface CombatRecordProvider {
  events?(query: EventsQuery): RecordEvent[];
}

declare module "../../api/services.js" {
  interface MidiServices { combatRecord: CombatRecordProvider }
}

export let combatRecordService: ReturnType<typeof defineService<CombatRecordProvider>>;

export function defineCombatRecordService() {
  combatRecordService = defineService<CombatRecordProvider>("combatRecord", {
    kind: "single",
    label: "midi-qol.Services.Name.combatRecord", description: "midi-qol.Services.About.combatRecord"
  });
}

/** The active provider's events (none without one, or on its failure) */
export function recordEvents(query: Omit<EventsQuery, "viewer"> & { viewer?: User.Implementation }): RecordEvent[] {
  const viewer = query.viewer ?? game.user;
  const provider = combatRecordService?.get();
  if (!viewer || !provider?.events) return [];
  try { return provider.events({ ...query, viewer }) ?? []; }
  catch (err) { reportServiceProblem("combatRecord", "active provider", "events failed", err); return []; }
}

