import { answerForm } from "./askOwner.js";
import { i18n } from "../../midi-qol.js";
import type { Workflow } from "../Workflow.js";
import { askUser, registerRequestHandler, type IncomingRequest } from "./requests.js";
import { deferredUses, releaseDeferred, type DeferredUse } from "./deferred.js";
import { onTurnEvent } from "./turnEvents.js";
import { tokenFor } from "./tokenResolver.js";
import { canSense, checkActivityRange } from "../utils.js";
import { getDistance } from "../services/distance/service.js";
import { defineService } from "../api/services.js";
import { atUsePass } from "../steps/usePoints.js";

/*
 * What releases a readied use. A readied use may name its trigger: `{ on, who?, within?, at? }`. Each event is raised
 * once on one client: a creature's turn start or end (on the active GM), its use once resolved (attack, cast, any use;
 * attacked: each creature an attack targeted, released at the attacker: on the user's client), and its move into, out
 * of or within `within` of the readier, or of the place `at` (opportunity.ts: the mover is stopped there while it is
 * decided; a forced move or teleport is asked about once it has landed). Who: hostile, ally, any, or one creature by
 * uuid; never the readier. The readier must perceive the creature (midi's senses), and a mover must be on its level.
 * Reach: `within` feet, else the readied activity's range. For each match the readier's owner (its character's player
 * first, else the GM) is asked once, with the module's prompt (`prompt`: a request handler type) or midi's Release /
 * Hold; time out: hold. Released: the triggering creature is the target unless the prompt chose others.
 *
 * deferredTriggers (single service): midi's rules above are the default provider. A module replaces or wraps it; the
 * pieces are on MidiQOL.deferred (offer, matches, readier).
 *
 *   MidiQOL.services.register("deferredTriggers", "my-module", {
 *     async event({ on, subject }) { for (const use of MidiQOL.deferred.list()) if (…) await MidiQOL.deferred.release(use.id, { targets: [subject.uuid] }); },
 *     movementWatches: () => [], crossed: async () => {}
 *   }, { priority: 10 });
 */

export type DeferredTriggerOn = "attack" | "cast" | "use" | "attacked" | "turnStart" | "turnEnd" | "enters" | "leaves" | "moves";
/** A movement trigger: enters, leaves or moves within a distance */
export type DeferredMoveKind = "enters" | "leaves" | "moves";
/** A place on the scene a movement trigger watches instead of the readier (the centre of its space) */
export interface DeferredPlace { x: number, y: number, elevation?: number, level?: string | null }
export interface DeferredTrigger {
  on: DeferredTriggerOn;
  /** Default "hostile"; for attacked, the creature attacked */
  who?: "hostile" | "ally" | "any" | string;
  /** Feet from the readier, or from `at` (enters/leaves/moves: required; others: else the activity's range) */
  within?: number;
  /** enters/leaves/moves: the distance is from this place, not the readier */
  at?: DeferredPlace;
}
/** What a prompt answers */
export interface DeferredAnswer { release: boolean, targets?: string[] }
/** What a prompt is given */
export interface DeferredPromptData {
  id: string, readier?: string, subject?: string, reason: string, label: string,
  /** What happened (a module words its own reason from these) */
  on?: DeferredTriggerOn, within?: number, item?: string,
  /** attacked: the creature attacked (the subject is the attacker) */
  attacked?: string
}

export const DEFAULT_PROMPT = "midi-qol.deferredPrompt";
const TIMEOUT_MS = 30_000;

export const triggerOf = (use: DeferredUse): DeferredTrigger | undefined => {
  const trigger = use.options.trigger;
  return trigger && typeof trigger === "object" && typeof trigger.on === "string" ? trigger as DeferredTrigger : undefined;
};

/**
 * The readier's token: its card's speaker, else the actor's
 * @param use the readied use
 */
export function readierOf(use: DeferredUse): TokenDocument.Implementation | undefined {
  const speaker = use.card.speaker;
  const fromCard = speaker?.token ? game.scenes?.get(speaker.scene ?? "")?.tokens.get(speaker.token) : undefined;
  return (fromCard as TokenDocument.Implementation | undefined) ?? tokenFor(use.actor ?? undefined);
}

export function whoMatches(trigger: DeferredTrigger, readier: TokenDocument.Implementation, subject: TokenDocument.Implementation): boolean {
  if (subject === readier || subject.actor === readier.actor) return false;
  const who = trigger.who ?? "hostile";
  if (who === "any") return true;
  if (who === "hostile") return subject.disposition !== readier.disposition && subject.disposition !== CONST.TOKEN_DISPOSITIONS.NEUTRAL;
  // A neutral readier has no allies
  if (who === "ally") return readier.disposition !== CONST.TOKEN_DISPOSITIONS.NEUTRAL && subject.disposition === readier.disposition;
  return subject.uuid === who;
}

/** A readied trigger is a circumstance the readier perceives (midi's senses); a token not drawn here can't be checked */
export function perceives(readier: TokenDocument.Implementation, subject: TokenDocument.Implementation): boolean {
  if (!readier.object || !subject.object) return true;
  return canSense(readier, subject, ["all"], { forceVision: true });
}

function inReach(use: DeferredUse, trigger: DeferredTrigger, readier: TokenDocument.Implementation, subject: TokenDocument.Implementation): boolean {
  if (subject.parent !== readier.parent) return false;
  if (trigger.within !== undefined) {
    const distance = getDistance(readier, subject, { wallsBlock: false });
    return distance >= 0 && distance <= trigger.within + 1e-6;
  }
  if (!use.activity) return false;
  // The range check measures drawn tokens (given documents it fails at reach)
  const from = readier.object ?? readier, to = subject.object ?? subject;
  return checkActivityRange(use.activity, from, new Set([to]), false).result !== "fail";
}

/** Who decides for a readier: an active player owner (its character's player first), else the active GM */
function deciderFor(actor: Actor.Implementation | null | undefined): User.Implementation | undefined {
  const players = (game.users?.filter(u => u.active && !u.isGM && !!actor?.testUserPermission(u, "OWNER")) ?? []) as User.Implementation[];
  return players.find(u => u.character === actor) ?? players[0] ?? (game.users?.activeGM ?? undefined);
}

/** Readied uses being decided on this client (a use is asked about once at a time) */
const asking = new Set<string>();

/**
 * Ask the readier's owner whether to release now; released at the creature (or the prompt's targets)
 * @param use the readied use
 * @param subject the triggering creature's token: the target when released, unless the prompt chose others
 * @param reason what happened, given to the prompt
 * @param options `awaitUse`: wait for the released use to finish (up to a minute); `on`, `item`: the trigger and item name given to the prompt
 */
export async function offerRelease(use: DeferredUse, subject: TokenDocument.Implementation | undefined, reason: string,
  { awaitUse = false, on, item, attacked }: { awaitUse?: boolean, on?: DeferredTriggerOn, item?: string, attacked?: string } = {}): Promise<boolean> {
  if (asking.has(use.id)) return false;
  const user = deciderFor(use.actor);
  if (!user) return false;
  asking.add(use.id);
  try {
    const readier = readierOf(use);
    const label = use.activity?.item?.name ?? use.activity?.name ?? "";
    const within = triggerOf(use)?.within;
    const data: DeferredPromptData = { id: use.id, ...(readier?.uuid ? { readier: readier.uuid } : {}), ...(subject?.uuid ? { subject: subject.uuid } : {}), reason, label,
      ...(on ? { on } : {}), ...(within !== undefined ? { within } : {}), ...(item ? { item } : {}), ...(attacked ? { attacked } : {}) };
    const hold = (): DeferredAnswer => ({ release: false });
    const release = (): DeferredAnswer => ({ release: true, ...(subject?.uuid ? { targets: [subject.uuid] } : {}) });
    const request = askUser<DeferredAnswer>(user, {
      type: use.options.prompt ?? DEFAULT_PROMPT, data, kind: "deferred", actorUuid: use.actor?.uuid ?? undefined, tokenUuid: readier?.uuid ?? undefined,
      label: i18n("midi-qol.Deferred.PromptLabel").replace("{name}", label), timeoutMs: use.options.timeoutMs ?? TIMEOUT_MS, fallback: hold,
      gmChoices: { release: { label: "midi-qol.Deferred.Release", value: release }, hold: { label: "midi-qol.Deferred.Hold", value: hold } }
    });
    // Dropped (or released) on any client while the question waits: its card no longer holds it, the question is abandoned
    const gone = (message: ChatMessage.Implementation) => {
      if (message.uuid === use.id && !deferredUses().some(u => u.id === use.id)) request.settle(hold(), "abandoned");
    };
    const onUpdate = Hooks.on("updateChatMessage", gone);
    const onDelete = Hooks.on("deleteChatMessage", (message: ChatMessage.Implementation) => { if (message.uuid === use.id) request.settle(hold(), "abandoned"); });
    let value: DeferredAnswer | undefined;
    try { ({ value } = await request.settled); }
    finally { Hooks.off("updateChatMessage", onUpdate); Hooks.off("deleteChatMessage", onDelete); }
    // Still readied (concentration may have broken, another client may have released it meanwhile)
    if (!value?.release || !deferredUses().some(u => u.id === use.id)) return false;
    const problem = await releaseDeferred(use.id, { targets: value.targets ?? (subject?.uuid ? [subject.uuid] : []) });
    if (problem) { console.warn(`midi-qol | ${problem}`); return false; }
    // A mover waits for the readied use to resolve before it goes on (its card finished, or a minute)
    if (awaitUse) {
      const finished = () => !!(fromUuidSync(use.id) as { system?: { midi?: { progress?: { finished?: boolean } } } } | null)?.system?.midi?.progress?.finished;
      for (let i = 0; i < 600 && !finished(); i++) await new Promise(resolve => setTimeout(resolve, 100));
    }
    return true;
  } finally {
    asking.delete(use.id);
  }
}

/**
 * The readied uses a creature's action sets off, asked about one after another
 * @param on the trigger
 * @param subject the creature who matches (for attacked, the creature attacked)
 * @param reason what happened, given to the prompt
 * @param item the item used
 * @param attacker attacked: the attacker, which is perceived, reached and released at
 */
export async function raiseTrigger(on: DeferredTriggerOn, subject: TokenDocument.Implementation | undefined, reason: string, item?: string,
  attacker?: TokenDocument.Implementation): Promise<void> {
  if (!subject) return;
  const at = attacker ?? subject;
  for (const use of deferredUses()) {
    const trigger = triggerOf(use);
    const readier = readierOf(use);
    if (trigger?.on !== on || !readier || !whoMatches(trigger, readier, subject) || at === readier || !perceives(readier, at) || !inReach(use, trigger, readier, at)) continue;
    await offerRelease(use, at, reason, { on, item, ...(attacker?.uuid && subject.uuid ? { attacked: subject.uuid } : {}) });
  }
}

/** A footprint a watched distance is measured from: a space on the scene (top left, size in spaces) */
export interface WatchAnchor { x: number, y: number, elevation: number, width: number, height: number }
/** A distance around a readier (or a place, `anchor`) a mover's path is checked against */
export interface MovementWatch { use: DeferredUse, readier: TokenDocument.Implementation, within: number, enters: boolean, leaves: boolean, moves: boolean, anchor?: WatchAnchor }

/** What the deferredTriggers service's provider answers */
export interface DeferredTriggerProvider {
  /** A creature started or ended its turn, or made a use (attack, cast, any use): what it sets off */
  event?(event: { on: Exclude<DeferredTriggerOn, DeferredMoveKind>, subject: TokenDocument.Implementation, reason: string, item?: string, attacker?: TokenDocument.Implementation }): Promise<void> | void;
  /** The distances around readiers a mover's path is checked against (midi stops it where one is crossed) */
  movementWatches?(mover: TokenDocument.Implementation): MovementWatch[];
  /** A watched distance was crossed; the mover waits until this resolves */
  crossed?(crossing: { watch: MovementWatch, mover: TokenDocument.Implementation, kind: DeferredMoveKind, reason: string }): Promise<void> | void;
}

declare module "../api/services.js" {
  interface MidiServices { deferredTriggers: DeferredTriggerProvider }
}

let triggersService: ReturnType<typeof defineService<DeferredTriggerProvider>> | undefined;
const provider = () => triggersService?.get();

/** midi's watchers for this mover, from the active provider (none when it has none) */
export function movementWatches(mover: TokenDocument.Implementation): MovementWatch[] {
  try { return provider()?.movementWatches?.(mover) ?? []; }
  catch (err) { console.warn("midi-qol | deferredTriggers movementWatches", err); return []; }
}

/** A watched distance crossed (opportunity.ts, the mover stopped): the active provider decides */
export async function watchCrossed(watch: MovementWatch, mover: TokenDocument.Implementation, kind: DeferredMoveKind, reason: string): Promise<void> {
  try { await provider()?.crossed?.({ watch, mover, kind, reason }); }
  catch (err) { console.warn("midi-qol | deferredTriggers crossed", err); }
}

const levelOf = (token: TokenDocument.Implementation): string | undefined => (token as { level?: string }).level;

/** A place's space as a footprint: one grid space centred on it */
function placeAnchor(place: DeferredPlace, scene: Scene.Implementation): WatchAnchor {
  const size = scene.grid.size;
  return { x: place.x - size / 2, y: place.y - size / 2, elevation: place.elevation ?? 0, width: 1, height: 1 };
}

/** midi's rule: the readied uses with an enters/leaves/moves trigger whose who matches a mover on its level that the readier perceives */
function midiMovementWatches(mover: TokenDocument.Implementation): MovementWatch[] {
  const out: MovementWatch[] = [];
  for (const use of deferredUses()) {
    const trigger = triggerOf(use);
    if (!trigger || !["enters", "leaves", "moves"].includes(trigger.on)) continue;
    const readier = readierOf(use);
    if (!readier || readier.parent !== mover.parent || !whoMatches(trigger, readier, mover)) continue;
    const level = trigger.at ? trigger.at.level ?? undefined : levelOf(readier);
    if (level !== undefined && levelOf(mover) !== undefined && level !== levelOf(mover)) continue;
    if (!perceives(readier, mover)) continue;
    out.push({ use, readier, within: trigger.within ?? (trigger.at ? 0 : 5), enters: trigger.on === "enters", leaves: trigger.on === "leaves", moves: trigger.on === "moves",
      ...(trigger.at ? { anchor: placeAnchor(trigger.at, readier.parent as Scene.Implementation) } : {}) });
  }
  return out;
}

/** midi's own prompt: Release / Hold (answerForm: in the hub while it runs, else a dialog with the request's countdown) */
async function defaultPrompt(data: DeferredPromptData, request: IncomingRequest): Promise<DeferredAnswer | undefined> {
  const escape = foundry.utils.escapeHTML;
  const question = i18n("midi-qol.Deferred.PromptQuestion").replace("{name}", data.label);
  const buttons = [{ action: "release", label: i18n("midi-qol.Deferred.Release"), default: true }, { action: "hold", label: i18n("midi-qol.Deferred.Hold") }];
  const choice = await answerForm({ title: i18n("midi-qol.Deferred.PromptTitle"), buttons,
    content: `<p>${escape(data.reason)}</p><p>${i18n("midi-qol.Deferred.PromptQuestion").replace("{name}", escape(data.label))}</p>`,
    inline: { hint: data.reason, choices: buttons.map(b => ({ value: b.action, label: b.label })) } }, request);
  if (!choice) return undefined;
  return choice === "release" ? { release: true, ...(data.subject ? { targets: [data.subject] } : {}) } : { release: false };
}

const tokenName = (token: TokenDocument.Implementation | null | undefined) => token?.name ?? "";

/** midi's default provider: its matching (who, reach), asking (the request core) and releasing */
const midiTriggers: DeferredTriggerProvider = {
  event: ({ on, subject, reason, item, attacker }) => raiseTrigger(on, subject, reason, item, attacker),
  movementWatches: midiMovementWatches,
  crossed: async ({ watch, mover, kind, reason }) => { await offerRelease(watch.use, mover, reason, { awaitUse: true, on: kind }); }
};

/** Before `midi-qol.registerServices` */
export function defineDeferredTriggersService() {
  triggersService = defineService<DeferredTriggerProvider>("deferredTriggers", { step: "use",
    kind: "single",
    label: "midi-qol.Services.Name.deferredTriggers", description: "midi-qol.Services.About.deferredTriggers"
  });
  triggersService.register("midi-qol", midiTriggers, { label: "midi-qol.EntryEditor.Automation.Source.midi" });
}

/** Whether a provider watches triggers now */
export const watchesTriggers = () => !!provider();

const raise = (event: Parameters<NonNullable<DeferredTriggerProvider["event"]>>[0]) =>
  Promise.resolve(provider()?.event?.(event)).catch(err => console.error("midi-qol | readied trigger", err));

export function registerDeferredTriggers() {
  registerRequestHandler(DEFAULT_PROMPT, defaultPrompt);
  // A creature's turn starts or ends (the active GM): detached, it asks a player
  for (const [event, on, key] of [["turnStart", "turnStart", "midi-qol.Deferred.TurnStart"], ["turnEnd", "turnEnd", "midi-qol.Deferred.TurnEnd"]] as const) {
    onTurnEvent(event, `midi-qol.deferredTrigger.${on}`, async ({ token }) => {
      if (token) await raise({ on, subject: token, reason: i18n(key).replace("{name}", tokenName(token)) });
    }, { detached: true });
  }
  atUsePass("rollComplete", "midi-qol.deferredTriggers", (workflow: Workflow) => {
    const subject = tokenFor(workflow.token ?? workflow.actor);
    const activity = workflow.activity;
    if (!subject || !activity) return;
    const item = activity.item;
    const name = tokenName(subject), used = item?.name ?? activity.name ?? "";
    void (async () => {
      if (activity.type === "attack") {
        await raise({ on: "attack", subject, reason: i18n("midi-qol.Deferred.Attacked").replace("{name}", name).replace("{item}", used), item: used });
        for (const target of workflow.targets ?? []) {
          const attacked = tokenFor(target as never);
          if (attacked) await raise({ on: "attacked", subject: attacked, attacker: subject, item: used,
            reason: i18n("midi-qol.Deferred.AttackedCreature").replace("{name}", name).replace("{target}", tokenName(attacked)).replace("{item}", used) });
        }
      }
      if ((item?.type as string) === "spell") await raise({ on: "cast", subject, reason: i18n("midi-qol.Deferred.Cast").replace("{name}", name).replace("{item}", used), item: used });
      await raise({ on: "use", subject, reason: i18n("midi-qol.Deferred.Used").replace("{name}", name).replace("{item}", used), item: used });
    })();
  });
}
