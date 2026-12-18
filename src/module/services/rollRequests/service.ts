import { defineService, entries, reportServiceProblem } from "../../api/services.js";
import { saveSucceeded } from "../outcomeRules/service.js";
import { rollKind } from "./kinds.js";
import { resultFor, routeRequest } from "./route.js";
import type { AdapterAnswer, AdapterEntry, RollAdapter, RollRequest, RollRequestContext, RollResult, RollTarget } from "./types.js";

/*
 * rollRequests (docs/RollRequests-2026-12-05.md): one request per use, its targets sent to adapters. Each target goes to
 * a module's adapter that claims it, else the adapter the settings name for it (playerRollSaves, rollNPCSaves,
 * rollNPCLinkedSaves), if that one can say the request; the rest, and the targets of an adapter that is missing or
 * fails, get midi's automatic roll. Every adapter is asked once, with all its targets.
 *
 *   MidiQOL.services.register("rollRequests", "my-module.rolls", {
 *     supports: { kinds: ["save", "check"], choices: "one", tools: false, hiddenDC: true },
 *     claims: (request, target) => fromUuidSync(target.actorUuid)?.hasPlayerOwner,
 *     send: (request, targets) => targets.map(target => ({ answer: myModuleRoll(request, target) }))
 *   }, { label: "My Module", available: () => game.modules.get("my-module")?.active });
 */

declare module "../../api/services.js" {
  interface MidiServices { rollRequests: RollAdapter }
}

export let rollRequestsService: ReturnType<typeof defineService<RollAdapter>>;

export function defineRollRequestsService() {
  rollRequestsService = defineService<RollAdapter>("rollRequests", { setBy: ["playerRollSaves", "rollNPCSaves", "rollNPCLinkedSaves"], step: "saves",
    kind: "contributors",
    label: "midi-qol.Services.Name.rollRequests", description: "midi-qol.Services.About.rollRequests",
    // An adapter that throws answers for nobody: its targets roll automatically
    failed: { claims: () => false, send: () => [], recognises: () => false, fastForward: () => false }
  });
}

/** What a target of a request was given: its adapter's entry, or the automatic roll */
export interface RollAnswer extends AdapterEntry {
  targetId: string;
  how: RollResult["how"];
  /** The adapter asked (none: the automatic roll) */
  adapter?: string;
}

/** The kind's own roll for a target, with no dialog: midi's automatic roll when the caller gives none */
export async function kindRoll(request: RollRequest, target: RollTarget): Promise<AdapterAnswer> {
  const kind = rollKind(request.kind);
  const actor = fromUuidSync(target.actorUuid, { strict: false }) as Actor.Implementation | null;
  if (!kind || !actor) return null;
  const choice = kind.choiceFrom ? request.choices[kind.choiceFrom]?.[0] : undefined;
  return kind.roll(actor, { choice, mode: target.mode, dc: request.dc, dialog: { configure: false } });
}

function automatic(request: RollRequest, target: RollTarget, context: RollRequestContext, how: RollResult["how"]): RollAnswer {
  let answer: Promise<AdapterAnswer>;
  try { answer = context.autoRoll ? context.autoRoll(target) : kindRoll(request, target); }
  catch (err) { answer = Promise.reject(err); }
  return { targetId: target.id, how, answer };
}

/**
 * Ask for every target's roll: each adapter once with its targets, the rest rolled automatically. Answers come back in
 * the request's target order.
 * @param request the request, one per use
 * @param context `listen` for hooks heard until every answer is in; `autoRoll` the caller's own automatic roll
 */
export function requestRolls(request: RollRequest, context: RollRequestContext): RollAnswer[] {
  const adapters = new Map(entries<RollAdapter>("rollRequests").map(({ id, provider }) => [id, provider]));
  const routed = routeRequest(request, adapters, (id, adapter, target) => {
    try { return !!adapter.claims?.(request, target); }
    catch (err) { reportServiceProblem("rollRequests", id, "claims failed", err); return false; }
  });
  const answers = new Map<string, RollAnswer>();
  for (const { adapter, reason } of routed.fallbacks)
    if (reason === "unavailable") reportServiceProblem("rollRequests", adapter, "not available: midi rolls it");
  for (const target of routed.automatic)
    answers.set(target.id, automatic(request, target, context, routed.fallbacks.some(f => f.target === target) ? "fallback" : "auto"));
  for (const [id, targets] of routed.batches) {
    let sent: AdapterEntry[] | undefined;
    try { sent = adapters.get(id)!.send(request, targets, context); }
    catch (err) { reportServiceProblem("rollRequests", id, "send failed: midi rolls it", err); }
    // A target the adapter gave no entry for (a failing adapter's empty answer) is rolled automatically
    targets.forEach((target, i) => answers.set(target.id, sent?.[i]
      ? { ...sent[i], targetId: target.id, how: "adapter", adapter: id }
      : automatic(request, target, context, "fallback")));
  }
  return request.targets.map(target => answers.get(target.id)!);
}

/**
 * Every target's result once its answer is in, its success decided by midi (saveOutcome) when the request has a DC.
 * A target's request card goes as soon as its own answer is in.
 */
export async function settleRolls(request: RollRequest, answers: RollAnswer[]): Promise<RollResult[]> {
  const settled = await Promise.all(answers.map(async answer => {
    try { return await (answer.answer ?? null); }
    catch (err) {
      reportServiceProblem("rollRequests", answer.adapter ?? "automatic", "its roll failed", err);
      return null;
    } finally {
      // Not one already gone (an undone use deletes its messages): the server would report it
      void answer.requestCard?.then(card => card?.id && game.messages?.has(card.id) ? card.delete() : undefined).catch(() => { });
    }
  }));
  // The outcome rules are told who rolled
  const actorOf = (targetId: string) => {
    const uuid = request.targets.find(target => target.id === targetId)?.actorUuid;
    return uuid ? fromUuidSync(uuid, { strict: false }) as Actor.Implementation | null ?? undefined : undefined;
  };
  return answers.map((answer, i) => resultFor(answer, settled[i], request.dc, query => saveSucceeded({ ...query, actor: actorOf(answer.targetId) })));
}

/**
 * A whole request: asked, waited for, decided. For callers with no workflow (a rule's save, an action save).
 * @param request the request
 * @param context as requestRolls'; `listen` defaults to hooks removed when every answer is in
 */
export async function rollRequest(request: RollRequest, context: Partial<RollRequestContext> = {}): Promise<RollResult[]> {
  const heard: { hook: Hooks.HookName, id: number }[] = [];
  const keys = new Set<string>();
  const listen: RollRequestContext["listen"] = context.listen ?? ((hook, key, fn) => {
    if (keys.has(key)) return;
    keys.add(key);
    heard.push({ hook, id: Hooks.on(hook, fn) });
  });
  try {
    return await settleRolls(request, requestRolls(request, { ...context, listen }));
  } finally {
    for (const { hook, id } of heard) Hooks.off(hook, id);
  }
}
