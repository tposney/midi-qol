import { factsApi, interceptionApi, intercept, onFact } from "../../api/contracts.js";
import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import { collectEntries, registerEvent, runEvent, watchEventsNamed, type EventContext } from "./engine.js";
import { quietUseContext } from "./useEvents.js";
import { isUseStepPoint } from "../../steps/usePoints.js";
import { setFactRuleRecipients } from "../worldFacts.js";
import { responsibleUser } from "../responsible.js";

/*
 * Any point or fact as a rule's event: `on: "point:use.preAttackRoll"`, `on: "fact:concentration.rolled"`. One
 * handler of midi's per point and fact runs the rules that name it. A point's rules run inside the point (awaited,
 * with its live context as `event`); a fact's after it, once, on the client responsible for each rule's creature.
 */

export const POINT_EVENT = "point:";
export const FACT_EVENT = "fact:";
/** Where rules already sit at a use's points (steps/usePoints.ts USE_ORDER.rules): after the on-use macros, before hooks */
export const RULES_AT_POINT = 300;
const HANDLER = "midi-qol.rules";

interface PointContext {
  workflow?: Workflow;
  actor?: Actor.Implementation;
  activity?: Activity;
  item?: Item.Implementation;
  target?: TokenDocument.Implementation;
}

/** The rule event's context from a point's: its creature (a target point's is the target), the use it is in */
export function pointEventContext(eventId: string, context: PointContext): EventContext | undefined {
  const workflow = context.workflow;
  const actor = context.actor ?? workflow?.actor;
  if (!actor) return undefined;
  const event: EventContext = {
    actor, workflow, activity: context.activity ?? workflow?.activity, item: context.item ?? workflow?.item ?? undefined,
    target: context.target instanceof TokenDocument ? context.target : undefined, event: context as Record<string, unknown>
  };
  // A quiet use keeps its user's other rules out; a target's rules are not the user's
  return workflow && actor === workflow.actor ? quietUseContext(workflow, eventId, event) : event;
}

/** The rule event's context from a fact's payload: the creature it names, the payload as `event` */
export function factEventContext(payload: Readonly<Record<string, unknown>>, placed: boolean): EventContext | undefined {
  const uuid = payload.actorUuid;
  const actor = typeof uuid === "string" ? fromUuidSync(uuid, { strict: false }) : undefined;
  if (!(actor instanceof Actor)) return undefined;
  return { actor, event: { ...payload }, ...(placed ? { mine: true } : {}) };
}

const bridged = new Set<string>();

/** midi's handler on the point or fact a rule names, placed when the first rule names it: nothing is heard for nothing */
function bridge(eventId: string): void {
  if (bridged.has(eventId)) return;
  if (eventId.startsWith(POINT_EVENT)) {
    const id = eventId.slice(POINT_EVENT.length);
    if (!interceptionApi.list().some(point => point.id === id)) return;
    bridged.add(eventId);
    intercept<PointContext>(id, HANDLER, async context => {
      const event = pointEventContext(eventId, context);
      if (event && collectEntries(eventId, event).length) await runEvent(eventId, event);
    }, { priority: RULES_AT_POINT });
  } else if (eventId.startsWith(FACT_EVENT)) {
    const fact = factsApi.list().find(f => f.id === eventId.slice(FACT_EVENT.length));
    if (!fact) return;
    bridged.add(eventId);
    onFact<Record<string, unknown>>(fact.id, HANDLER, async payload => {
      const event = factEventContext(payload, !!fact.placed);
      if (event && collectEntries(eventId, event).length) await runEvent(eventId, event);
    }, fact.placed ? { on: "all" } : {});
  }
}

const worded = new Set<string>();
/** A point or fact as a trigger reads: what it is, in its description's first sentence, and its id */
function word(eventId: string, id: string, description: string): void {
  if (worded.has(eventId)) return;
  worded.add(eventId);
  const first = (/^(.*?[^.]{3})(?:\.(?:\s|$)| \(|: )/.exec(description)?.[1] ?? description).trim();
  const text = `${first.charAt(0).toLocaleLowerCase()}${first.slice(1)} (${id})`;
  const group = eventId.startsWith(FACT_EVENT) ? "fact" : isUseStepPoint(id) ? "pointStep" : id.startsWith("use.") ? "pointUse" : id.startsWith("target.") ? "pointTarget" : "pointOther";
  registerEvent(eventId, { wording: { label: text, sentence: text, group } });
}

const named = new Set<string>();
let watching = false;

/**
 * Who runs the rules a fact sets off: the clients responsible for the creatures whose rules answer it (its creature's,
 * and those of creatures near it), as each of them collects them (factEventContext's `mine`)
 */
function factRuleRecipients(factId: string, payload: Readonly<Record<string, unknown>>): User.Implementation[] {
  const eventId = FACT_EVENT + factId;
  if (!bridged.has(eventId)) return [];
  const event = factEventContext(payload, false);
  if (!event) return [];
  const users = new Set<User.Implementation>();
  for (const found of collectEntries(eventId, event)) {
    const user = responsibleUser(found.actor ?? event.actor);
    if (user) users.add(user);
  }
  return [...users];
}

/** Rules naming a point or fact get midi's handler there; called again at ready for those declared since (a module's) */
export function bridgeContractEvents(): void {
  if (!watching) {
    watchEventsNamed(eventId => { if (eventId.startsWith(POINT_EVENT) || eventId.startsWith(FACT_EVENT)) { named.add(eventId); bridge(eventId); } });
    setFactRuleRecipients(HANDLER, factRuleRecipients);
  }
  watching = true;
  for (const eventId of named) bridge(eventId);
  // Every declared point and fact can be chosen as a trigger, with words
  for (const point of interceptionApi.list()) word(POINT_EVENT + point.id, point.id, point.description);
  for (const fact of factsApi.list()) word(FACT_EVENT + fact.id, fact.id, fact.description);
}
