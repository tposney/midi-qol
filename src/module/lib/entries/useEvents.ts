import { targetShare } from "../choices.js";
import { bonusEffectOf } from "./actionFields.js";
import { trace } from "../../api/trace.js";
import { isCasting, quietProfile } from "../useCause.js";
import { register } from "../../api/services.js";
import { applyTokenDamage, hasUsedReaction, setReactionUsed, updateUserTargets } from "../../utils.js";
import { takenByType } from "../../damage/application.js";
import { TokenDocumentSet } from "../tokenDocumentSet.js";
import { tokenFor } from "../tokenResolver.js";
import { insideOf } from "../../services/genericActions/carried.js";
import { offerCastReactions } from "./castReactions.js";
import { Workflow } from "../../Workflow.js";
import type { Activity } from "../../../globals.js";
import type { RollKind, RollModifier, RollModifierEffect, RollQuery } from "../../services/rollModifiers/service.js";
import type { DamageContribution } from "../../services/damageContributions/service.js";
import type { DamageChange, DamageStage } from "../../services/damageModifiers/rules.js";
import { DAMAGE_STAGES } from "../../services/damageModifiers/rules.js";
import { applyBonusEffect, type BonusEffect } from "../../services/rollBonuses/service.js";
import { diceChoices, rerollDice, suggestLowChoices } from "../../services/diceReroll/service.js";
import { diceControlHTML, pickedIn, wireDicePickers } from "../dicePicker.js";
import type { PromptControlContributor } from "../../services/promptControls/service.js";
import type { EntryAction } from "./types.js";
import { branchesOf } from "./branches.js";
import { raiseDealsDamage } from "./bearerEvents.js";
import { onFact } from "../../api/contracts.js";
import type { DamageApplied } from "../worldFacts.js";
import { activityByRef } from "./activityActions.js";
import { endUseEffects } from "./useChanges.js";
import { askOffers, entryLabel, offeredScaling, offerOption, toggleOn } from "./offers.js";
import { raiseAreaCover } from "./areaEvents.js";

import { dependedOn, holderOf, chosenOr, collectEntries, conditionDataFor, ruleFormula, entryHolds, eventSource, holds, limitAllows, registerAction, registerEvent, runActions, runEvent, spendEntryLimit, type ActionRun, type EventContext } from "./engine.js";
import { effectSourceActor } from "../effectSource.js";

/*
 * The use events and the target events, and the actions that contribute to a use. A use event is
 * raised for the use's actor (`who: "this"` / `"owner"`, an effect's bearer); a target event for each target, the
 * target as the actor (and the event's target), the use's user the source. Both are raised from the step passes (USE_EVENTS),
 * `use.configure` from prepareUse and `damaged` with midi's isDamaged.
 * A contribution an action makes (a roll modifier, damage, a damage change) is kept on the use and read by midi's
 * contributors when the service asks (as rollBonuses' targeted damage bonuses are), so it applies on whichever client
 * asks, as long as the use is known there.
 */

type TargetsOf = (workflow: Workflow) => TokenDocument.Implementation[];

interface EventAt {
  eventId: string;
  /** For each of these targets (a target event); a use event when absent */
  targets?: TargetsOf;
  /** With `targets`: the user's event about each target (the use's own entries run, the target as `target`) */
  asUse?: boolean;
  when?: (workflow: Workflow) => boolean;
}

const documents = (set: { documents?: TokenDocument.Implementation[] } | undefined) => set?.documents ?? [];
const allTargets: TargetsOf = w => documents(w.targets);
const hitTargets: TargetsOf = w => [...new Set([...documents(w.hitTargets), ...documents(w.hitTargetsEC)])];
const attacks = (w: Workflow) => !!w.activity?.attack;
const casts = isCasting;
const missedTargets: TargetsOf = w => { const hit = new Set(hitTargets(w)); return allTargets(w).filter(t => !hit.has(t)); };
const failedTargets: TargetsOf = w => documents(w.failedSaves);
const savedTargets: TargetsOf = w => documents(w.saves);

/** The events each step pass raises, by "pre"/"post" and step id */
const USE_EVENTS: Record<string, EventAt[]> = {
  "post midi-qol.PreambleComplete": [
    { eventId: "use.targeted" }, { eventId: "targeted", targets: allTargets }, { eventId: "casts", when: casts },
    // The services' questions for this use, answered now for midi's synchronous checks (lib/entries/serviceEvents.ts)
    { eventId: "cover" }, { eventId: "cover", targets: allTargets }, { eventId: "perception" }, { eventId: "perception", targets: allTargets }
  ],
  "pre midi-qol.WaitForAttackRoll": [{ eventId: "use.attack", when: attacks }, { eventId: "attacks", when: attacks }],
  // attacked, hit, missed, saveRequested, saveFailed, saveSucceeded, damaging, healing: raised where midi asks for
  // reactions, so they share its prompt (lib/entries/responseEvents.ts)
  "post midi-qol.AttackRollComplete": [
    { eventId: "use.hit", when: w => attacks(w) && hitTargets(w).length > 0 },
    { eventId: "use.missed", when: w => attacks(w) && !!w.attackRoll && hitTargets(w).length === 0 },
    { eventId: "use.target.hit", targets: hitTargets, asUse: true, when: attacks },
    { eventId: "use.target.missed", targets: missedTargets, asUse: true, when: w => attacks(w) && !!w.attackRoll }
  ],
  "pre midi-qol.DamageRollStarted": [{ eventId: "use.damageRoll" }],
  "post midi-qol.DamageRollComplete": [{ eventId: "use.damageRolled" }],
  "pre midi-qol.WaitForSaves": [{ eventId: "use.saves", when: w => !!w.saveActivity }],
  "post midi-qol.SavesComplete": [
    { eventId: "use.target.saveFailed", targets: failedTargets, asUse: true, when: w => !!w.saveActivity },
    { eventId: "use.target.saveSucceeded", targets: savedTargets, asUse: true, when: w => !!w.saveActivity }
  ],
  "pre midi-qol.ApplyDynamicEffects": [{ eventId: "use.effects" }],
  "post midi-qol.RollFinished": [{ eventId: "use.end" }, { eventId: "use.target.each", targets: allTargets, asUse: true }]
};

const SITE_EVENTS = ["attacked", "hit", "missed", "saveRequested", "saveFailed", "saveSucceeded", "damaging", "healing", "damaged"];
const USE_EVENT_IDS = new Set(["use.configure", "use.completed", ...Object.values(USE_EVENTS).flat().map(m => m.eventId), ...SITE_EVENTS]);

/** A event raised by a use (its contributions go to the use) */
export function isUseEvent(eventId: string): boolean { return USE_EVENT_IDS.has(eventId); }

/** The context of a use event: the user's */
export function useContext(workflow: Workflow, event: Record<string, unknown> = {}): EventContext {
  return { actor: workflow.actor, workflow, activity: workflow.activity as Activity, item: workflow.item, event };
}

/** The context of the user's event about one target (use.target.*): the use's own entries run, the target as `target` */
export function useTargetContext(workflow: Workflow, target: TokenDocument.Implementation, event: Record<string, unknown> = {}): EventContext {
  return { ...useContext(workflow, event), target };
}

/** The context of a target event: the target's rules run (it is the actor), the use's user the source */
export function targetContext(workflow: Workflow, target: TokenDocument.Implementation, event: Record<string, unknown> = {}): EventContext | undefined {
  const actor = target.actor;
  if (!actor) return undefined;
  return { actor, workflow, target, event };
}

/** What midi asks of a use as a contribution, raised as events: answered by every rule, quiet use or not */
const QUESTIONS = new Set(["cover", "perception"]);

/** The user's event of a quiet use: only the used item's own rules among the user's answer it */
export function quietUseContext(workflow: Workflow, eventId: string, context: EventContext): EventContext {
  const itemUuid = workflow.item?.uuid;
  return itemUuid && !QUESTIONS.has(eventId) && !quietProfile(workflow).otherRules ? { ...context, quiet: itemUuid } : context;
}

/** Whether any of the actor's homes has an entry for the event (most uses have none: no condition data built) */
function anyEntries(eventId: string, context: EventContext): boolean {
  return collectEntries(eventId, context).length > 0;
}

/** The step pass hook: raise the events of this pass (Workflow's engine host) */
export async function raiseUseEvents(workflow: Workflow, prePost: "pre" | "post", step: string | undefined): Promise<void> {
  // Every use ends here, finished or aborted: what it applied until it ends goes
  if (prePost === "pre" && step === "midi-qol.Cleanup" && !workflow.readOnly) await endUseEffects(workflow);
  const list = step ? USE_EVENTS[`${prePost} ${step}`] : undefined;
  if (!list || workflow.readOnly) return;
  await raiseListed(workflow, list);
  // Areas a use's line to a target crosses answer that target's cover from it (lib/entries/areaEvents.ts)
  if (prePost === "post" && step === "midi-qol.PreambleComplete" && !workflow.aborted) await raiseAreaCover(workflow);
  // A spell being cast: reactions to it (Counterspell), its slot spent and nothing rolled yet (lib/entries/castReactions.ts).
  // Only its casting (lib/useCause.ts isCasting): a leap, a chain's arc, an effect's tick or an area's turn use is not a cast
  if (prePost === "post" && step === "midi-qol.PreambleComplete" && isCasting(workflow) && !workflow.aborted) await offerCastReactions(workflow);
}

/**
 * A spell cast outside a use's own preamble (one added to another activity's use, lib/addedCast.ts): the `casts`
 * event, then the reactions to a spell being cast
 * @param workflow the use as the spell's casting
 */
export async function raiseCast(workflow: Workflow): Promise<void> {
  if (!isCasting(workflow)) return;
  trace("event", "casts");
  const context = quietUseContext(workflow, "casts", useContext(workflow));
  if (anyEntries("casts", context)) await runEvent("casts", context);
  if (!workflow.aborted) await offerCastReactions(workflow);
}

async function raiseListed(workflow: Workflow, list: EventAt[]): Promise<void> {
  for (const at of list) {
    if (workflow.aborted) return;
    if (at.when && !at.when(workflow)) continue;
    // Where the use raises the event, whether or not anything has a rule for it
    trace("event", at.eventId);
    if (!at.targets) {
      const context = quietUseContext(workflow, at.eventId, useContext(workflow));
      if (anyEntries(at.eventId, context)) await runEvent(at.eventId, context);
      continue;
    }
    for (const target of at.targets(workflow)) {
      // The target's own event (targetContext) is the target's: never quiet
      const context = at.asUse ? quietUseContext(workflow, at.eventId, useTargetContext(workflow, target)) : targetContext(workflow, target);
      if (context && anyEntries(at.eventId, context)) await runEvent(at.eventId, context);
    }
  }
}

/** `use.configure`: before the use's checks and targeting; false when an entry aborted it */
export async function raiseUseConfigure(workflow: Workflow, usage: object): Promise<boolean> {
  const context = quietUseContext(workflow, "use.configure", useContext(workflow, { usage }));
  if (!anyEntries("use.configure", context)) return true;
  await runEvent("use.configure", context);
  return !workflow.aborted;
}

/** Damage by type ({ fire: 5 }) from a damage list's entries */
const byType = (list: unknown): Record<string, number> => {
  const out: Record<string, number> = {};
  for (const { type, value } of (Array.isArray(list) ? list : []) as { type?: string, value?: number }[]) if (type) out[type] = (out[type] ?? 0) + (Number(value) || 0);
  return out;
};

/**
 * `damaged`: a creature's damage was applied. `event.damage` is `{ rolled, applied }` by type, as at `damaging`,
 * `event.total` the damage in all and `event.hpLost` the hit points it cost; `taken` what it took by type. With a use (its
 * damage, applied as the GM reports it) the use's context, its user the source; without one (dnd5e's card, a midi
 * damage card's buttons, another module's applyDamage) the creature's alone, with no source
 * @param entry the damage list's entry (calculatedDamages: applied by type; damages: rolled; totalDamage; hpDamage)
 */
export async function raiseDamaged(target: TokenDocument.Implementation | undefined, entry: Record<string, unknown>, workflow?: Workflow): Promise<void> {
  const actorUuid = target?.actor?.uuid;
  if (!target?.actor || !actorUuid || workflow?.readOnly) return;
  const event = { total: entry.totalDamage, hpLost: entry.hpDamage,
    damage: { rolled: byType(entry.damages ?? entry.calculatedDamages), applied: byType(entry.calculatedDamages) } };
  const taken = takenByType(entry.calculatedDamages as { type?: string, value?: number }[] | undefined);
  const context: EventContext | undefined = workflow ? targetContext(workflow, target, event) : { actor: target.actor, target, event };
  if (context) context.taken = taken;
  // Damage its own damaged rules deal it doesn't raise them again (no loop)
  if (context && !raisingDamaged.has(actorUuid) && anyEntries("damaged", context)) {
    raisingDamaged.add(actorUuid);
    try { await runEvent("damaged", context); } finally { raisingDamaged.delete(actorUuid); }
  }
  if (workflow) await raiseDealsDamage(workflow, target);
}
const raisingDamaged = new Set<string>();

/**
 * `damaging` / `healing` for damage applied outside a use (applyTokenDamage): the creature's own context (the target),
 * whoever deals it the source; `damage` (worked out only when it has rules for it) becomes `event.damage`. Returns the
 * damage changes its rules made. A creature already in `chain` (its rules dealt this damage, however indirectly) is not asked again
 */
export async function raiseDamaging(target: TokenDocument.Implementation, eventId: "damaging" | "healing", event: Record<string, unknown>,
  damage: () => unknown, chain: readonly string[] = [], source?: TokenDocument.Implementation | Actor.Implementation): Promise<NonNullable<EventContext["damageChanges"]>> {
  const actor = target.actor;
  if (!actor?.uuid || chain.includes(actor.uuid)) return [];
  const context: EventContext = { actor, target, ...(source ? { source } : {}), event, damageChanges: [], damageChain: [...chain, actor.uuid] };
  if (!anyEntries(eventId, context)) return [];
  event.damage = damage();
  await runEvent(eventId, context);
  return context.damageChanges ?? [];
}

/** Damage applied that no request raises the rules of (creature.damaged): a use's own are raised by its request */
function onDamageFact(payload: Readonly<DamageApplied>) {
  if (payload.rulesRaised || payload.direct) return;
  const actor = fromUuidSync(payload.actorUuid, { strict: false });
  const token = actor instanceof Actor ? tokenFor(actor as Actor.Implementation) : undefined;
  if (!token) return;
  const calculatedDamages = Object.entries(payload.types).map(([type, value]) => ({ type, value }));
  return raiseDamaged(token, { calculatedDamages, totalDamage: payload.amount, hpDamage: payload.amount });
}

/* What the use's entries contributed */

interface UseContributions {
  modifiers: { actorUuid: string, rolls?: readonly RollKind[], modifier: RollModifier }[];
  damage: DamageContribution[];
  damageChanges: { targetUuid?: string, stage: DamageStage, change: DamageChange }[];
  /** An attack's critical at a lower natural roll, against one target or all (`modifier` criticalThreshold) */
  thresholds: { targetUuid?: string, value: number, label: string, source: string }[];
}

const contributions = new WeakMap<Workflow, UseContributions>();

function contributionsOf(workflow: Workflow): UseContributions {
  let found = contributions.get(workflow);
  if (!found) contributions.set(workflow, found = { modifiers: [], damage: [], damageChanges: [], thresholds: [] });
  return found;
}

/** The lowest critical threshold the use's rules give its attack against a target, with why */
export function criticalThresholdFor(workflow: Workflow, targetUuid: string | null | undefined): { value: number, label: string, source: string } | undefined {
  const found = contributions.get(workflow)?.thresholds.filter(t => !t.targetUuid || t.targetUuid === targetUuid) ?? [];
  return found.sort((a, b) => a.value - b.value)[0];
}

/** What the entry is called on a card: the action's label, else its document's name */
function labelOf(run: ActionRun): string {
  const label = run.action.label;
  return typeof label === "string" ? label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
}

const warned = new Set<string>();
/** An entry's problem, said once a session */
function warnOnce(entryId: string, problem: string): void {
  const key = `${entryId}:${problem}`;
  if (warned.has(key)) return;
  warned.add(key);
  console.warn(`midi-qol | entry ${entryId}: ${problem}`);
}

/** Words a creature once had, each with the one that names it now */
const OLDER_WORDS: Record<string, string> = { attacker: "source", "event.actor": "source", user: "source", bearer: "self", owner: "self",
  creature: "source or target (who does it, who it is done to)", "event.creature": "source or target", taker: "source" };
/** The use's creatures a word names as a set */
const USE_SETS: Record<string, TargetsOf> = { targets: allTargets, hitTargets, missedTargets, failedSaves: failedTargets, saveTargets: savedTargets };
const CHOICE = "choices.";

/** An older word for a creature, where one is still written: reported with the word that names it now */
export function olderWord(entryId: string, word: unknown): boolean {
  const now = typeof word === "string" ? OLDER_WORDS[word] : undefined;
  if (now) warnOnce(entryId, `"${String(word)}" is now "${now}"`);
  return !!now;
}

/** The id of the choice of creatures a word names (`choices.<id>`) */
export const choiceOf = (word: unknown): string | undefined => typeof word === "string" && word.startsWith(CHOICE) ? word.slice(CHOICE.length) : undefined;

/**
 * The creatures a word names, wherever an action names one (`to`, `by`), as conditions name them: "self" the rule's
 * holder; "source" who does what the event is about (the use's user, the mover, the taker of an action rule...);
 * "target" who it is done to or happens to (nobody, with a warning, at an event with none); "targets", "hitTargets",
 * "missedTargets", "failedSaves", "saveTargets" the use's; "origin" whoever applied the rule's effect; "roller" the creature making the roll (a roll's events); "inside" the
 * creatures inside the holder (a near rule's creature is the event's source or target); "choices.<id>" those a choice of targets picked.
 */
export function actorsFor(spec: unknown, run: ActionRun, fallback: "self" | "target"): Actor.Implementation[] {
  const { context, found } = run;
  const which = typeof spec === "string" ? spec : fallback;
  switch (which) {
    case "self": return [holderOf(run)];
    case "source": {
      const source = eventSource(context);
      const actor = source instanceof Actor ? source : source?.actor;
      if (!actor) warnOnce(found.entry.id, `"source" at ${run.eventId}: the event has no source`);
      return actor ? [actor as Actor.Implementation] : [];
    }
    // The creature making the roll (a roll event's): its source, or its target when it saves against someone else's use
    case "roller": {
      if (!run.eventId.startsWith("roll.")) warnOnce(found.entry.id, `"roller" at ${run.eventId}: not a roll's event`);
      return run.eventId.startsWith("roll.") ? [context.actor] : [];
    }
    // The creatures inside the entry's creature (swallowed, engulfed: genericActions/carried.ts)
    case "inside": {
      const token = tokenFor(holderOf(run));
      return token ? insideOf(token).map(t => t.actor).filter((a): a is Actor.Implementation => !!a) : [];
    }
    // Whoever holds what the entry's thing depends on (the caster concentrating on it, carrying its summon effect)
    case "sustainer": {
      const holder = dependedOn(run.found, run.context)?.parent;
      const actor = holder instanceof Item ? holder.actor : holder;
      return actor instanceof Actor ? [actor] : [];
    }
    // Whoever applied the entry's effect
    case "origin": {
      const origin = found.document instanceof ActiveEffect ? effectSourceActor(found.document as ActiveEffect.Implementation) : undefined;
      return origin ? [origin] : [];
    }
    case "target": {
      if (context.target?.actor) return [context.target.actor];
      // Never a silent nobody, and never quietly everyone
      warnOnce(found.entry.id, context.workflow ? `"target" at ${run.eventId}: the event is about no one target ("targets": all of the use's)`
        : `"target" at ${run.eventId}: the event has no target`);
      return [];
    }
    default: {
      const ofUse = USE_SETS[which];
      if (ofUse) {
        if (!context.workflow) warnOnce(found.entry.id, `"${which}" at ${run.eventId}: no use, so none`);
        return context.workflow ? ofUse(context.workflow).map(t => t.actor).filter((a): a is Actor.Implementation => !!a) : [];
      }
      // A choice of targets (Careful Spell's): those the player chose
      const choice = choiceOf(which);
      const chosen = choice ? (run.conditionData.choices as Record<string, unknown> | undefined)?.[choice] ?? context.workflow?.choices[choice] : undefined;
      // Several picked (a list of uuids), or one from a list (its uuid)
      const picked = Array.isArray(chosen) ? chosen : typeof chosen === "string" && chosen ? [chosen] : undefined;
      if (picked) return picked.map(uuid => (fromUuidSync(String(uuid)) as TokenDocument.Implementation | null)?.actor).filter((a): a is Actor.Implementation => !!a);
      warnOnce(found.entry.id, OLDER_WORDS[which] ? `"${which}" is now "${OLDER_WORDS[which]}"`
        : choice ? `"${which}": no such choice of creatures` : `unknown creature "${which}" (a choice of creatures is "choices.<id>")`);
      return [];
    }
  }
}

/** Their tokens, each the one nearest `near` (a creature with several) */
export function tokensFor(spec: unknown, run: ActionRun, fallback: "self" | "target", near: TokenDocument.Implementation | null | undefined): TokenDocument.Implementation[] {
  return actorsFor(spec, run, fallback).map(actor => tokenFor(actor, { near: near ?? null })).filter((token): token is TokenDocument.Implementation => !!token);
}

/** A use's damage: the event's target, else (undefined) every creature the use's damage reaches; "target" with no one target is nobody */
function targetDocumentsFor(spec: unknown, run: ActionRun): TokenDocument.Implementation[] | undefined {
  if (spec === "targets") return undefined;
  // A set of the use's creatures by name (hitTargets, failedSaves...)
  if (typeof spec === "string" && USE_SETS[spec]) return run.context.workflow ? USE_SETS[spec](run.context.workflow) : [];
  if (spec !== undefined && spec !== "target") return [];
  return run.context.target ? [run.context.target] : spec === "target" ? [] : undefined;
}

const MODIFIER_EFFECTS = new Set<RollModifierEffect>(["advantage", "disadvantage", "noAdvantage", "noDisadvantage", "critical", "noCritical", "fumble", "noFumble", "success", "fail", "min", "max"]);

function rollKinds(value: unknown): readonly RollKind[] | undefined {
  return value === undefined ? undefined : [value].flat() as RollKind[];
}

function modifierOf(run: ActionRun): RollModifier | undefined {
  const effect = run.action.mode as RollModifierEffect;
  if (!MODIFIER_EFFECTS.has(effect)) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: unknown modifier ${String(effect)}`);
    return undefined;
  }
  const value = typeof run.action.value === "number" ? run.action.value : undefined;
  return { effect, value, label: labelOf(run), source: `${(run.found.document as { uuid?: string }).uuid ?? ""}#${run.found.entry.id}` };
}

/** Roll modifiers on the subjects of an activity an action uses (activityRollAction's `rollModifier`), by activity uuid, while that use runs */
const activityModifiers = new Map<string, { actorUuid: string, rolls?: readonly RollKind[], modifier: RollModifier }[]>();

export async function withActivityModifiers<T>(run: ActionRun, activityUuid: string, actorUuids: string[], use: () => Promise<T>): Promise<T> {
  const modifier = run.action.rollModifier ? modifierOf({ ...run, action: { ...run.action, mode: run.action.rollModifier } }) : undefined;
  if (!modifier || !activityUuid) return use();
  const rolls = rollKinds(run.action.rolls);
  activityModifiers.set(activityUuid, actorUuids.map(actorUuid => ({ actorUuid, rolls, modifier })));
  try { return await use(); } finally { activityModifiers.delete(activityUuid); }
}

/** `{ type: "modifier", mode, rolls?, to? }` at a use or target event: on the rolls of the use it names (default: the entry's actor) */
async function modifierAction(run: ActionRun) {
  // In a branch of a roll.preRoll rule (after its save): on the roll being made
  if (run.eventId === "roll.preRoll") {
    const rolls = rollKinds(run.action.rolls);
    const modifier = !rolls || rolls.includes((run.context.event as { kind?: RollKind } | undefined)?.kind as RollKind) ? modifierOf(run) : undefined;
    if (modifier) run.context.rollModifiers?.push(modifier);
    return;
  }
  const workflow = run.context.workflow;
  if (!workflow || !isUseEvent(run.eventId)) return;
  // A lower critical threshold for the attack: against the event's target, else every target
  if (run.action.mode === "criticalThreshold") {
    const value = Number(run.action.value);
    if (!Number.isFinite(value)) return;
    contributionsOf(workflow).thresholds.push({ targetUuid: run.context.target?.uuid ?? undefined, value, label: labelOf(run),
      source: `${(run.found.document as { uuid?: string }).uuid ?? ""}#${run.found.entry.id}` });
    return;
  }
  const modifier = modifierOf(run);
  if (!modifier) return;
  const rolls = rollKinds(run.action.rolls);
  for (const actor of actorsFor(run.action.to, run, "self")) if (actor.uuid) contributionsOf(workflow).modifiers.push({ actorUuid: actor.uuid, rolls, modifier });
}

async function rolled(formula: string, rollData: Record<string, unknown>): Promise<number> {
  const roll = await new Roll(formula, rollData).evaluate();
  return roll.total ?? 0;
}

/** Target events after the use's damage is rolled: healing there heals the bearer at once (Black Absorbing Tattoo) */
const AFTER_DAMAGE = new Set(["damaging", "damaged", "healing"]);

/** midi's damage application for a rule's damage or healing dealt at once: its own damage card; during a use, tagged to it with a note on its card */
function applyNow(run: ActionRun, token: TokenDocument.Implementation, type: string, amount: number) {
  const workflow = run.context.workflow;
  return applyTokenDamage([{ type, value: amount, properties: new Set<string>() }], amount, new Set([token]), undefined, new Set(),
    { forceApply: true, label: "defaultDamage", existingDamage: [], superSavers: new Set(), semiSuperSavers: new Set(),
      sourceActor: run.found.actor, damageChain: run.context.damageChain,
      ...(workflow ? { workflow, note: { label: labelOf(run) } } : {}) });
}

async function healNow(run: ActionRun, formula: string, actor = run.context.target?.actor) {
  const token = actor ? tokenFor(actor) : undefined;
  if (!token) return;
  const amount = Math.max(0, Math.floor(await rolled(formula, run.conditionData)));
  if (!amount) return;
  // healingType "temphp": temporary hit points, which don't add up (dnd5e keeps the higher)
  await applyNow(run, token, chosenOr(run, run.action.healingType) === "temphp" ? "temphp" : "healing", amount);
}

/** Damage to the entry's bearer itself (a feature that costs its user hit points): applied at once, through midi's damage */
/** A use's events once its damage is applied: damage and healing then are dealt at once, not added to a use already done */
const AFTER_USE_DAMAGE = new Set(["use.target.each", "use.end", "use.completed"]);
async function damageNow(run: ActionRun, formula: string, actor: Actor.Implementation | undefined, scene: Scene.Implementation | null | undefined) {
  const token = actor ? tokenFor(actor, { scene: scene ?? undefined }) : undefined;
  if (!token) return;
  // "activity": each damage part of the rule's activity, of its own type
  const parts = formula === "activity" ? activityDamage(run) : [{ formula, damageType: String(chosenOr(run, run.action.damageType) || "none") }];
  for (const part of parts) {
    const amount = Math.max(0, Math.floor(await rolled(part.formula, run.conditionData)));
    if (amount) await applyNow(run, token, part.damageType ?? "none", amount);
  }
}

/** The damage parts of the rule's activity (Menacing Attack's superiority die), with its roll data filled in */
function activityDamage(run: ActionRun): { formula: string, damageType?: string }[] {
  const activity = run.found.entry.activity ? activityByRef(run.found, run.found.entry.activity) : undefined;
  const parts = (activity as { damage?: { parts?: { formula?: string, types?: Set<string> }[] } } | undefined)?.damage?.parts ?? [];
  if (!parts.length) console.warn(`midi-qol | entry ${run.found.entry.id}: damage "activity" but its activity ${run.found.entry.activity ?? "(none)"} has no damage`);
  const rollData = activity?.getRollData() ?? {};
  return parts.filter(part => part.formula).map(part => ({ formula: Roll.replaceFormulaData(part.formula!, rollData, { missing: "0" }), damageType: [...(part.types ?? [])][0] }));
}

/** Damage or healing dealt at once outside a use (a feature's turn start, a death): to `to`, else the bearer */
export async function dealNow(run: ActionRun, healing: boolean): Promise<void> {
  const formula = run.action.formula;
  if (typeof formula !== "string" || (healing && formula === "activity")) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: ${healing ? "heal" : "damage"} at ${run.eventId} needs a formula`);
    return;
  }
  for (const actor of actorsFor(run.action.to, run, "self").filter(Boolean)) {
    if (healing) await healNow(run, formula, actor);
    else await damageNow(run, formula, actor, undefined);
  }
}

/** `{ type: "damage" | "heal", formula, damageType? | healingType?, to? }` at a use event: damage the use deals (its damage step), to the target or every target hit */
export async function useDamageAction(run: ActionRun, healing: boolean) {
  const workflow = run.context.workflow;
  if (!workflow) return;
  const formula = run.action.formula;
  if (typeof formula !== "string") return;
  if (healing && run.context.target && (AFTER_DAMAGE.has(run.eventId) || AFTER_USE_DAMAGE.has(run.eventId)) && (run.action.to === undefined || run.action.to === "target")) return healNow(run, formula);
  // Healing the entry's bearer itself (Blessed Healer): at once, not part of the use's damage
  if (healing && run.action.to === "self") return healNow(run, formula, (run.found.actor ?? workflow.actor) as Actor.Implementation | undefined);
  const scene = workflow.token?.document?.parent as Scene.Implementation | null | undefined;
  if (!healing && run.action.to === "self")
    return damageNow(run, formula, (run.found.actor ?? workflow.actor) as Actor.Implementation | undefined, scene);
  // The use's actor, struck back at once (a burning door, a fire shield): not part of the use's damage
  if (!healing && run.action.to === "source" && run.found.actor !== workflow.actor)
    return damageNow(run, formula, workflow.actor as Actor.Implementation | undefined, scene);
  // Anyone else by name (the creature the event is about, the effect's origin, a choice of creatures): dealt at once
  const to = run.action.to;
  if (typeof to === "string" && !["target", "targets", "self"].includes(to) && !USE_SETS[to] && (healing || to !== "source") && !(healing && formula === "activity")) {
    for (const actor of actorsFor(to, run, "self")) await (healing ? healNow(run, formula, actor) : damageNow(run, formula, actor, scene));
    return;
  }
  const targets = targetDocumentsFor(run.action.to, run);
  if (targets && !targets.length) {
    // A set of the use's creatures with nobody in it (missedTargets when every attack hit): nothing to do, and nothing wrong
    if (typeof run.action.to === "string" && USE_SETS[run.action.to]) return;
    console.warn(`midi-qol | entry ${run.found.entry.id}: damage at ${run.eventId} goes to the event's target ("target"), the use's ("targets"), "self" or "source"`);
    return;
  }
  // The use's damage is done (Life Drain's maximum hit points by what the target took): dealt now, to the event's
  // target, else every creature the use reached
  if (!healing && formula !== "activity" && AFTER_USE_DAMAGE.has(run.eventId)) {
    const struck = targets ?? (workflow.activity?.attack ? documents(workflow.hitTargets) : documents(workflow.targets));
    for (const target of struck) await damageNow(run, formula, target.actor ?? undefined, target.parent ?? scene);
    return;
  }
  const targetUuids = targets?.map(t => t.uuid).filter((uuid): uuid is string => !!uuid);
  // "activity": the damage parts of the entry's activity (Menacing Attack's superiority die), with its roll data
  if (formula === "activity") {
    for (const part of activityDamage(run))
      contributionsOf(workflow).damage.push({ role: "midi-qol.entries", ...part, label: labelOf(run), targets: targetUuids, ...(run.action.critical === false ? { critical: false as const } : {}) });
    return;
  }
  const picked = chosenOr(run, healing ? run.action.healingType : run.action.damageType);
  const type = typeof picked === "string" && picked ? picked : healing ? "healing" : undefined;
  // `critical: false`: never critical (default: as the use's damage roll); healing never is. `as`: its total kept as rolls.<as>
  // Rolled with the use's damage, away from the rule: its references are filled from the rule's data here
  const contribution = { role: "midi-qol.entries", formula: ruleFormula(formula, run.conditionData), damageType: type, label: labelOf(run), targets: targetUuids,
    ...(run.action.critical === false || healing ? { critical: false as const } : {}),
    ...(typeof run.action.as === "string" && run.action.as ? { name: run.action.as } : {}) };
  // An added activity's own rule: part of that activity's damage (its targets, its save, its section)
  const riding = healing ? undefined : addedOfRule(workflow, run);
  if (riding) return workflow.contributeToAdded(riding, contribution);
  // The use's damage already rolled (a save's branch, the saves after the damage): rolled now, before it is applied
  if (workflow.damageRolls?.length) return workflow.rollContribution(contribution);
  contributionsOf(workflow).damage.push(contribution);
}

/** The use's added activity a rule belongs to (the rule is that activity's own) */
function addedOfRule(workflow: Workflow, run: ActionRun): string | undefined {
  const holder = run.found.document as { id?: string, item?: { uuid?: string } };
  if (run.found.home !== "activity" || !holder.id) return undefined;
  const added = workflow.addedActivities.find(a => { const activity = a.resolve() as typeof holder | null | undefined; return activity?.id === holder.id && activity?.item?.uuid === holder.item?.uuid; });
  return added?.id;
}

/** `{ type: "damageChange", stage, amount?, multiplier?, keepAt?, damageTypes?, for? }`: a change to the damage a target takes (the event's target, else every target); `keepAt` (stage complete): it is left at least that many hit points */
async function damageChangeAction(run: ActionRun) {
  const workflow = run.context.workflow;
  const action = run.action as { stage?: DamageStage, amount?: number | string, multiplier?: number | string, keepAt?: number | string, damageTypes?: string[] };
  const spec = { stage: action.stage, amount: action.amount, multiplier: action.multiplier, keepAt: action.keepAt, types: action.damageTypes };
  // Damage applied outside a use: the changes go with that damage
  const own = run.context.damageChanges;
  if (!workflow && !own) return;
  const stage = spec.stage ?? "complete";
  if (!DAMAGE_STAGES.includes(stage)) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: unknown damage stage ${stage}`);
    return;
  }
  const changeFor = async (rollData: Record<string, unknown>): Promise<DamageChange> => {
    const amount = typeof spec.amount === "string" ? await rolled(spec.amount, rollData) : spec.amount;
    const multiplier = typeof spec.multiplier === "string" ? await rolled(spec.multiplier, rollData) : spec.multiplier;
    const keepAt = typeof spec.keepAt === "string" ? await rolled(spec.keepAt, rollData) : spec.keepAt;
    return { label: labelOf(run), ...(amount !== undefined ? { amount } : {}), ...(multiplier !== undefined ? { multiplier } : {}), ...(keepAt !== undefined ? { keepAt } : {}), ...(spec.types ? { types: spec.types } : {}) };
  };
  if (own) {
    own.push({ stage, change: await changeFor(run.conditionData) });
    return;
  }
  if (!workflow) return;
  const store = contributionsOf(workflow).damageChanges;
  const target = run.context.target;
  if (target) {
    store.push({ targetUuid: target.uuid ?? undefined, stage, change: await changeFor(run.conditionData) });
    return;
  }
  const to = run.action.to;
  if (typeof to === "string" && to !== "targets") {
    // A choice of targets (Careful Spell's): those the player chose
    const choice = choiceOf(to);
    const chosen = choice ? (run.conditionData.choices as Record<string, unknown> | undefined)?.[choice] ?? workflow.choices[choice] : undefined;
    if (!Array.isArray(chosen)) {
      console.warn(`midi-qol | entry ${run.found.entry.id}: damageChange to "${to}" at ${run.eventId}: the event's target ("target"), the use's ("targets") or a choice of creatures ("choices.<id>")`);
      return;
    }
    for (const uuid of chosen) store.push({ targetUuid: String(uuid), stage, change: await changeFor(targetRollData(run.conditionData, String(uuid))) });
    return;
  }
  // At a use event, a formula is worked out for each target (Magic Missile's darts: an allocation read as that
  // target's share); a plain number is one change for all
  const perTarget = [spec.amount, spec.multiplier].some(value => typeof value === "string" && value.includes("@"));
  if (!perTarget) {
    store.push({ stage, change: await changeFor(run.conditionData) });
    return;
  }
  for (const token of documents(workflow.targets)) {
    if (!token.uuid) continue;
    store.push({ targetUuid: token.uuid, stage, change: await changeFor(targetRollData(run.conditionData, token.uuid)) });
  }
}

/** Condition data for one target: an allocation choice ({ uuid: count }) reads as that target's count */
function targetRollData(conditionData: Record<string, unknown>, targetUuid: string): Record<string, unknown> {
  return { ...conditionData, choices: targetShare((conditionData.choices ?? {}) as Record<string, unknown>, targetUuid) };
}

/**
 * `{ bonus: BonusEffect, rolls? }` at a use or target event: applied to the use's attack roll as it stands (at
 * `attacked`, a target giving the attacker disadvantage: 2024 Lucky; at `use.missed`, a reroll). A roll event's
 * bonus is a rollBonuses candidate instead (lib/entries/rollBonuses.ts).
 */
async function bonusAction(run: ActionRun) {
  const workflow = run.context.workflow;
  const effect = bonusEffectOf(run.action);
  if (!workflow || !isUseEvent(run.eventId) || !effect) return;
  const rolls = rollKinds(run.action.rolls);
  // An AC bonus at a target event: this attack's AC for the target (the reaction site adds it)
  if (rolls?.includes("ac" as RollKind)) {
    const target = run.context.target;
    if (!target?.uuid || effect.kind !== "add") return;
    const change = await rolled(effect.formula, run.conditionData);
    const byTarget = acChanges.get(workflow) ?? new Map<string, number>();
    byTarget.set(target.uuid, (byTarget.get(target.uuid) ?? 0) + change);
    acChanges.set(workflow, byTarget);
    return;
  }
  // On the use's damage once rolled (Empowered Spell, Empowered Evocation): an add or a reroll of chosen dice goes to
  // the first damage roll, any other bonus to each
  if (onDamage(run.eventId, run.action)) {
    const damageRolls = workflow.damageRolls ?? [];
    if (!damageRolls.length) return;
    // Chosen dice (Empowered Spell): picked by the roller from all the use's damage rolls
    if (effect.kind === "reroll" && effect.dice === "choose") {
      const changed = await rerollChosenDice(run, damageRolls, effect);
      if (changed.some((roll, index) => roll !== damageRolls[index])) await workflow.setDamageRolls(changed);
      return;
    }
    // "One damage roll" (Empowered Evocation's add): the first
    const onlyFirst = effect.kind === "add";
    const changed: Roll[] = [];
    for (const [index, roll] of damageRolls.entries()) changed.push(onlyFirst && index > 0 ? roll : await applyBonusEffect(roll, effect, run.conditionData, labelOf(run)));
    if (changed.some((roll, index) => roll !== damageRolls[index])) await workflow.setDamageRolls(changed);
    return;
  }
  // On a target's save once judged (a reroll by a creature nearby): the save the event carries, taken up where it was judged
  if (rolls?.includes("save" as RollKind) && (run.eventId === "saveFailed" || run.eventId === "saveSucceeded")) {
    const target = run.context.target;
    const judged = (run.context.event as { roll?: unknown } | undefined)?.roll;
    if (!target?.uuid || !(judged instanceof Roll)) return;
    const byTarget = saveRollChanges.get(workflow) ?? new Map<string, Roll>();
    const current = byTarget.get(target.uuid) ?? judged;
    const changed = await applyBonusEffect(current, effect, run.conditionData, labelOf(run));
    if (changed !== current) byTarget.set(target.uuid, changed);
    saveRollChanges.set(workflow, byTarget);
    return;
  }
  if (rolls && !rolls.includes("attack")) return;
  if (!workflow.attackRoll) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: no attack roll at ${run.eventId} for its bonus`);
    return;
  }
  const changed = effect.kind === "reroll" && effect.dice === "choose" ? (await rerollChosenDice(run, [workflow.attackRoll], effect))[0]
    : await applyBonusEffect(workflow.attackRoll, effect, run.conditionData, labelOf(run));
  if (changed !== workflow.attackRoll) await workflow.setAttackRoll(changed);
}

/** Whether a use event's bonus works on the use's damage rolls (else its attack roll) */
function onDamage(eventId: string, action: EntryAction): boolean {
  const rolls = rollKinds(action.rolls);
  return eventId === "use.damageRolled" || ([action.rolls].flat().includes("damage") && !rolls?.includes("attack"));
}

/** The rolls a "choose" reroll at a use event picks from: all the use's damage rolls, or its attack roll */
function chooseRolls(eventId: string, action: EntryAction, workflow: Workflow | undefined): Roll[] {
  if (!workflow) return [];
  if (onDamage(eventId, action)) return (workflow.damageRolls ?? []) as Roll[];
  return workflow.attackRoll ? [workflow.attackRoll as Roll] : [];
}

const chooseEffect = (action: EntryAction): Extract<BonusEffect, { kind: "reroll" }> | undefined => {
  const effect = bonusEffectOf(action);
  return effect && effect.kind === "reroll" && effect.dice === "choose" ? effect : undefined;
};

/**
 * A "choose" reroll (Empowered Spell): the dice picked in its offer's row (offer.dice), else the roller picks up to
 * `max` of the rolls' dice (the diceReroll service)
 */
async function rerollChosenDice(run: ActionRun, rolls: Roll[], effect: Extract<BonusEffect, { kind: "reroll" }>): Promise<Roll[]> {
  const max = await rolled(String(effect.max ?? 1), { ...(rolls[0]?.data as Record<string, unknown> ?? {}), ...run.conditionData });
  const keep = effect.keep === "higher" || effect.keep === "lower" ? effect.keep : "new";
  const workflow = run.context.workflow;
  const offered = (run.conditionData.offer as { dice?: unknown } | undefined)?.dice;
  const picked = Array.isArray(offered) ? offered.filter((key): key is string => typeof key === "string") : undefined;
  return rerollDice(rolls, { max, keep, title: labelOf(run), actor: workflow?.actor, tokenUuid: workflow?.token?.document?.uuid ?? undefined, owner: workflow, ...(picked ? { picked } : {}) });
}

/**
 * midi's prompt control: a "choose" reroll's dice in its row (the lowest suggested), for an offered entry (read as
 * offer.dice) and for an optional bonus (its selection's dice)
 */
const chosenDiceControl: PromptControlContributor = {
  async controls(query) {
    let effect: Extract<BonusEffect, { kind: "reroll" }> | undefined;
    let rolls: Roll[];
    let data: Record<string, unknown>;
    let chosen: unknown;
    if (query.source === "entry") {
      effect = chooseEffect(query.action);
      if (!effect || !isUseEvent(query.eventId)) return [];
      rolls = chooseRolls(query.eventId, query.action, query.context.workflow);
      data = query.conditionData;
    } else {
      const candidate = query.candidate.effect;
      effect = candidate.kind === "reroll" && candidate.dice === "choose" ? candidate : undefined;
      if (!effect) return [];
      rolls = [query.roll];
      data = query.query.actor.getRollData() as Record<string, unknown>;
      chosen = query.values.dice;
    }
    const choices = diceChoices(rolls);
    if (!choices.length) return [];
    const max = Math.max(0, Math.floor(await rolled(String(effect.max ?? 1), { ...(rolls[0]?.data as Record<string, unknown> ?? {}), ...data })));
    if (!max) return [];
    const picked = Array.isArray(chosen) ? chosen.filter((key): key is string => typeof key === "string") : suggestLowChoices(choices, max);
    return [{ name: "dice", label: game.i18n?.format("midi-qol.BonusPrompt.Dice", { max: String(max) }) ?? "",
      html: diceControlHTML(choices, { max, chosen: picked }) }];
  },
  read: (_name, element) => {
    const picker = element.querySelector<HTMLElement>(".midi-qol-dice-picker");
    return picker ? pickedIn(picker) : [];
  },
  wire: element => wireDicePickers(element)
};

/** `{ abort: reason }`: the use stops (at use.configure, before anything is spent); at a cancellable event that isn't a use's (spendingReaction), that doesn't happen */
async function abortAction(run: ActionRun) {
  const workflow = run.context.workflow;
  // At a cancellable event that isn't a use's (spendingReaction): what it is about doesn't happen
  const cancel = (run.context.event as { cancel?: unknown } | undefined)?.cancel;
  if (typeof cancel === "function" && (!workflow || !isUseEvent(run.eventId))) return void cancel();
  if (!workflow || !isUseEvent(run.eventId)) return;
  const reason = typeof run.action.reason === "string" ? run.action.reason : labelOf(run);
  ui.notifications?.warn(`${workflow.activity?.name ?? workflow.item?.name}: ${reason}`);
  workflow.aborted = true;
}

/**
 * `{ type: "designate", to: "choices.<id>" }` at use.configure: the choice's creatures are the use's chosen
 * ones (`target.chosen`: its target condition's, and its area's rules'), in place of those targeted before it
 */
function designateAction(run: ActionRun) {
  const workflow = run.context.workflow;
  const chosen = (run.conditionData.choices as Record<string, unknown> | undefined)?.[choiceOf(run.action.to) ?? ""];
  if (!workflow || !Array.isArray(chosen)) return;
  workflow.preSelectedTargets = new TokenDocumentSet(workflow.workflowOptions.preSelectedTargetUuids = chosen.map(String));
  // The use takes the user's targets as its pre-selection when it goes on
  updateUserTargets(workflow.preSelectedTargets.documents.map(document => document.id));
}

/** A damage change for the event's target (a transfer: what moves to another creature or a pool): the use's, or damage applied outside one */
export function addTargetDamageChange(run: ActionRun, targetUuid: string, stage: DamageStage, change: DamageChange): void {
  if (run.context.damageChanges) run.context.damageChanges.push({ stage, change });
  else if (run.context.workflow) contributionsOf(run.context.workflow).damageChanges.push({ targetUuid, stage, change });
}

/** AC changes the target's entries made for this use's attack, not yet taken by the hit check */
const acChanges = new WeakMap<Workflow, Map<string, number>>();

/** The AC change waiting for the target (and cleared) */
export function takeACChange(workflow: Workflow, target: TokenDocument.Implementation): number {
  const byTarget = acChanges.get(workflow);
  const change = target.uuid ? byTarget?.get(target.uuid) ?? 0 : 0;
  if (target.uuid) byTarget?.delete(target.uuid);
  return change;
}

const saveRollChanges = new WeakMap<Workflow, Map<string, Roll>>();

/** The target's save as entries at saveFailed / saveSucceeded changed it (a reroll), taken once */
export function takeSaveRoll(workflow: Workflow, target: TokenDocument.Implementation): Roll | undefined {
  const byTarget = saveRollChanges.get(workflow);
  const roll = target.uuid ? byTarget?.get(target.uuid) : undefined;
  if (target.uuid) byTarget?.delete(target.uuid);
  return roll;
}

/* midi's contributors over the use's contributions */

/** A rule's save or check, or an over-time use's (an effect's turn save, old OverTime too): the effect it is for (`event.against`: its statuses, and `origin` the creature whose item, activity or enchantment made it) */
function againstView(uuid: string | undefined): { effect: ActiveEffect.Implementation, name: string, statuses: string[], origin?: Actor.Implementation } | undefined {
  const effect = uuid ? fromUuidSync(uuid, { strict: false }) : undefined;
  if (!(effect instanceof ActiveEffect)) return undefined;
  return { effect, name: effect.name, statuses: [...effect.statuses], origin: effectSourceActor(effect) };
}

/** What a roll's rules are given (roll.preRoll, roll.preResult, roll.postResult: modifiers and bonuses alike) */
export interface RollEventQuery {
  actor: Actor.Implementation;
  workflow?: Workflow;
  activity?: Activity;
  item?: Item.Implementation;
  kind: string;
  ability?: string;
  skill?: string;
  tool?: string;
  /** The roll's single target (an attack's) */
  target?: TokenDocument.Implementation;
  /** The effect a save or check is against (a uuid) */
  against?: string;
  /** Before the roll: its mode as it stands */
  mode?: string;
}

/**
 * A roll's event contexts: `collect` to find its rules by (a near rule measures from the roller), `condition` to
 * evaluate them with. The source is the use's user, else the roller; the target the roll's target, else the roller
 * when the use is someone else's (a save against a spell: the caster does it to the saver)
 */
export function rollEventContexts(query: RollEventQuery): { collect: EventContext, condition: EventContext } {
  const { actor, workflow } = query;
  const event = { kind: query.kind, ability: query.ability, skill: query.skill, tool: query.tool, ...(query.mode ? { mode: query.mode } : {}),
    against: againstView(query.against ?? (workflow?.workflowOptions as { overTimeEffectUuid?: string } | undefined)?.overTimeEffectUuid) };
  const collect: EventContext = { actor, workflow, activity: query.activity, item: query.item, event, ...(workflow ? {} : { source: tokenFor(actor) ?? actor }) };
  const target = query.target ?? (workflow && workflow.actor !== actor ? tokenFor(actor) ?? undefined : undefined);
  return { collect, condition: target ? { ...collect, target } : collect };
}

/** An offered rule whose activity's consumption scales (a wand's charges, a slot's levels): its scaling value, picked in its row (`offer.scaling`) */
const scalingControl: PromptControlContributor = {
  async controls(query) {
    const choices = query.source === "entry" && query.action === query.entry.do[0] ? await offeredScaling(query.found, query.conditionData) : undefined;
    return choices?.selected ? [{ name: "scaling", label: game.i18n?.localize(choices.slots ? "DND5E.SpellCastUpcast" : "DND5E.ScalingValue") ?? "Scaling", type: "select", default: choices.selected,
      options: choices.options.map(({ value, label, disabled }) => ({ value, label, disabled })) }] : [];
  }
};

/** Roll rules whose actions are running: not asked again by a roll those actions make */
const runningRollRules = new Set<string>();
export const rollRuleRunning = (key: string) => runningRollRules.has(key);
export async function runRollRule(key: string, run: () => Promise<void>): Promise<void> {
  runningRollRules.add(key);
  try { await run(); } finally { runningRollRules.delete(key); }
}

/** A modifier among the actions, or in a branch of one */
export const hasModifier = (list: readonly EntryAction[]): boolean => list.some(action => action.type === "modifier" || branchesOf(action).some(([, branch]) => hasModifier(branch)));

/** rollModifiers: the use's modifiers for this roller, and the roller's `roll.preRoll` entries with a modifier action (its own, or in a branch of another: after a save) */
async function entryRollModifiers(query: RollQuery): Promise<RollModifier[]> {
  const found: RollModifier[] = [];
  // A save or check names its use, not the activity
  const activityUuid = query.activity?.uuid ?? (query.workflow?.activity as { uuid?: string } | undefined)?.uuid;
  for (const m of (activityUuid ? activityModifiers.get(activityUuid) : undefined) ?? []) {
    if (m.actorUuid === query.actor.uuid && (!m.rolls || m.rolls.includes(query.kind))) found.push(m.modifier);
  }
  if (query.workflow) {
    for (const m of contributions.get(query.workflow)?.modifiers ?? []) {
      if (m.actorUuid === query.actor.uuid && (!m.rolls || m.rolls.includes(query.kind))) found.push(m.modifier);
    }
  }
  const { collect: context, condition } = rollEventContexts(query);
  for (const f of collectEntries("roll.preRoll", context)) {
    // ask: its owner is asked before the roll (the d20 not yet seen); reaction: asked as ask, costing its holder's
    // reaction; toggle: while its toggle is on
    const offer = f.entry.offer ?? "always";
    const asks = offer === "ask" || offer === "reaction";
    if (offer === "toggle" ? !toggleOn(f) : offer !== "always" && !asks) continue;
    if (asks && query.preview) continue;
    if (offer === "reaction" && hasUsedReaction(f.actor ?? query.actor)) continue;
    const key = `${(f.document as { uuid?: string }).uuid ?? ""}#${f.entry.id}`;
    if (rollRuleRunning(key)) continue;
    const actions = f.entry.do.filter(action => action.type === "modifier");
    // Its other actions run once it is taken (never for a preview): a modifier in a branch of one joins the roll
    const others = query.preview ? [] : f.entry.do.filter(action => action.type !== "modifier");
    if (!(actions.length || hasModifier(others)) || !limitAllows(f, context)) continue;
    const conditionData = conditionDataFor(f, condition);
    if (!await entryHolds(f, conditionData)) continue;
    const modifiers: RollModifier[] = [];
    for (const action of actions) {
      const rolls = rollKinds(action.rolls);
      if (rolls && !rolls.includes(query.kind)) continue;
      if (!await holds(action.if, conditionData)) continue;
      const modifier = modifierOf({ eventId: "roll.preRoll", action, found: f, context, conditionData });
      if (modifier) modifiers.push(modifier);
    }
    if (!modifiers.length && !hasModifier(others)) continue;
    if (asks && !(await askOffers(f.actor ?? query.actor, entryLabel(f), [offerOption(f, "take")], undefined, true)).length) continue;
    if (!query.preview) await spendEntryLimit(f, context);
    const ran: string[] = [];
    if (others.length) await runRollRule(key, () => runActions(others, { eventId: "roll.preRoll", found: f, context: { ...condition, rollModifiers: modifiers }, conditionData }, ran));
    // The reaction is spent once something it offered happened: a modifier, or an action that ran
    if (offer === "reaction" && (modifiers.length || ran.length)) await setReactionUsed(f.actor ?? query.actor);
    found.push(...modifiers);
  }
  return found;
}

function workflowOfDamage(options: { midi?: { itemCardUuid?: string } }): Workflow | undefined {
  const uuid = options?.midi?.itemCardUuid;
  return uuid ? Workflow.getWorkflow(uuid) : undefined;
}

export function registerUseEvents() {
  registerEvent("use.configure", { label: "A use starts, before its checks, targets and costs" });
  registerEvent("use.targeted", { label: "The use's targets are chosen" });
  registerEvent("use.attack", { label: "Before the use's attack roll" });
  registerEvent("use.hit", { label: "The use's attack hit a target" });
  registerEvent("use.missed", { label: "The use's attack missed every target" });
  registerEvent("use.damageRoll", { label: "The use's damage is rolled (damage added here joins it)" });
  registerEvent("use.damageRolled", { label: "The use's damage was rolled" });
  registerEvent("use.saves", { label: "Before the use's targets are asked to save" });
  registerEvent("use.effects", { label: "Before the use's effects are applied" });
  registerEvent("use.end", { label: "The use finished" });
  registerEvent("use.completed", { label: "The use's card is complete (when Trigger Activity runs; a use: activity action queued earlier runs then)" });
  registerEvent("use.target.hit", { label: "Each target the use's attack hit (the use's own entries; the target as target)" });
  registerEvent("use.target.missed", { label: "Each target the use's attack missed" });
  registerEvent("use.target.saveFailed", { label: "Each target that failed its save against the use" });
  registerEvent("use.target.saveSucceeded", { label: "Each target that made its save against the use" });
  registerEvent("use.target.each", { label: "Each of the use's targets, once the use is done" });
  registerEvent("targeted", { label: "The bearer is targeted by a use" });
  registerEvent("attacked", { label: "The bearer is attacked: the roll is made, the result not yet known" });
  registerEvent("hit", { label: "The bearer is hit by an attack" });
  registerEvent("missed", { label: "The bearer is missed by an attack" });
  registerEvent("saveRequested", { label: "The bearer is about to be asked to save against a use" });
  registerEvent("saveFailed", { label: "The bearer failed its save against a use" });
  registerEvent("saveSucceeded", { label: "The bearer made its save against a use" });
  registerEvent("damaging", { label: "The bearer is about to take a use's damage (event.damage: worked out, not applied)" });
  registerEvent("healing", { label: "The bearer is about to be healed by a use" });
  registerEvent("damaged", { label: "The bearer took damage (applied: a use's, a damage card's, another module's)" });
  onFact<DamageApplied>("creature.damaged", "midi-qol.entries.damaged", onDamageFact);
  registerEvent("roll.preRoll", { label: "Before the bearer's roll (modifiers and bonuses)" });
  registerEvent("roll.preResult", { label: "The bearer's roll is made, before its result (bonuses)" });
  registerEvent("roll.postResult", { label: "After the bearer's roll's result (bonuses)" });
  registerAction("modifier", modifierAction);
  registerAction("damageChange", damageChangeAction);
  registerAction("abort", abortAction);
  registerAction("designate", designateAction);
  registerAction("bonus", bonusAction);
  register("promptControls", "midi-qol.chosenDice", chosenDiceControl, { label: "midi-qol.Services.Member.rerollDice" });
  register("promptControls", "midi-qol.scaling", scalingControl, { label: "DND5E.ScalingValue" });
  /** `{ type: "heal", formula, healingType?, to? }`: healing (`healingType`: healing or temphp): at once for `to: "self"` or a target after the use's damage, else added to the use's rolls for its targets; outside a use, at once to `to` (default the bearer) */
  registerAction("heal", run => run.context.workflow ? useDamageAction(run, true) : dealNow(run, true));
  register("rollModifiers", "midi-qol.entries", { for: entryRollModifiers }, { label: "midi-qol.Services.Member.rules" });
  register("damageContributions", "midi-qol.entries", {
    for: ({ workflow }) => workflow instanceof Workflow ? [...(contributions.get(workflow)?.damage ?? [])] : []
  }, { label: "midi-qol.Services.Member.rules" });
  register("damageModifiers", "midi-qol.entries", {
    stage: DAMAGE_STAGES,
    for: ({ stage, options }) => {
      const workflow = workflowOfDamage(options as { midi?: { itemCardUuid?: string } });
      const targetUuid = (options as { midi?: { targetUuid?: string } }).midi?.targetUuid;
      // The use's, then those of damage applied outside a use (kept with that damage)
      return [...(contributions.get(workflow!)?.damageChanges.filter(c => !c.targetUuid || c.targetUuid === targetUuid) ?? []), ...(options.midi?.damageChanges ?? [])]
        .filter(c => c.stage === stage).map(c => c.change);
    }
  }, { label: "midi-qol.Services.Member.rules" });
}
