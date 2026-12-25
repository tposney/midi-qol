import { MODULE_ID } from "../../../midi-qol.js";
import { tokenFor } from "../tokenResolver.js";
import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import { completeActivityUse, playerForActor } from "../../utils.js";
import { configSettings } from "../../settings.js";
import { saveSucceeded } from "../../services/outcomeRules/service.js";
import { rollRequest } from "../../services/rollRequests/service.js";
import { MIDI_ROLL_ADAPTERS } from "../../services/rollRequests/ids.js";
import { rollTargetFor } from "../../services/rollRequests/adapters.js";
import { getDistance } from "../../services/distance/service.js";
import { meleeReach } from "../../services/economy/reach.js";
import { isTracked, spend } from "../../services/economy/ledger.js";
import { onTurnEvent } from "../turnEvents.js";
import { actorEffectEntries, conditionDataFor, entryHolds, targetDataFor, registerAction, registerEvent, takeEntry, type ActionResult, type ActionRun, type EventContext } from "./engine.js";
import { areaSnapshot, type AreaSnapshot } from "./areaEvents.js";
import { deleteDocuments, updateDocument } from "../../GMAction.js";
import { withRuleValues } from "./namedValues.js";
import type { FoundEntry } from "./types.js";
import { activityOf, entryItem } from "./config.js";
import { actorsFor, withActivityModifiers } from "./useEvents.js";
import { randomFreeSpot } from "../../services/genericActions/carried.js";
import { evaluateChainLimit, nearCandidates, pickNearTargets } from "../chain.js";
import { activityTargetFilter } from "../targetFilter.js";
import { finishRollNote, rollNoteMessageData, rollNoteSaveDetails, startRollNote } from "./rollNotes.js";
import { applyingActivity, effectSourceActor } from "../effectSource.js";

/*
 * Actions that run an activity, and the `action` event.
 * - `{ type: "use", activity: "<id>" }` outside a use's and an area's events: the activity (of the entry's item; an effect's: the item that
 *   applied it) used against the subject: the event's target, else the use's hit targets (else its targets), else
 *   the effect's bearer. Nothing is consumed. `ifSaved` if every subject saved, `ifFailed` if any failed (Petrifying Bite's
 *   second save, Menacing Attack's frightened save).
 * - `save` / `check` with `ability`, `skill?`, `dc` at an `action` event: rolled by the creature taking the action
 *   (directRoll), on its owner's client.
 * - `action`: an action a creature can take (Ensnaring Strike's "free", Web's "break"): the effect's `action` entries
 *   are listed on a card at the bearer's turn start; taking one (the card's button, or MidiQOL.entries.takeAction)
 *   spends the taker's action and runs the entry, the taker the source and the bearer the target. `who` says who may take it:
 *   the bearer, or a near spec (`{ within: "reach", of: "self" }`), or a list of both. `within: "reach"` is the taker's
 *   melee reach.
 */

/** An item given by uuid (a cast choice's: "@choices.<id>"), whose activity an action names or uses the first of */
export const itemByUuid = (item: unknown): Item.Implementation | undefined => {
  const found = typeof item === "string" && item.includes(".Item.") ? fromUuidSync(item) : undefined;
  return found instanceof Item ? found as Item.Implementation : undefined;
};

/**
 * A given item's activity (a cast choice's: Glyph of Warding's spell, True Strike's weapon): the one named (id,
 * identifier or name), else the first of the type named ("attack"); none named ("this" or blank): its first
 */
export function itemActivity(item: Item.Implementation, ref: unknown): Activity | undefined {
  const activities = (item.system as { activities?: { contents: Activity[], getByType(type: string): Activity[] } }).activities;
  if (typeof ref !== "string" || !ref || ref === "this") return activities?.contents[0];
  return activityOf(item, ref) ?? activities?.getByType(ref)[0];
}

/** An action naming an activity (`activity`: its id, identifier or name, or "this"; or an item by uuid) */
export function isActivityRef(action: Record<string, unknown>): boolean {
  return (typeof action.activity === "string" && !!action.activity) || !!itemByUuid(action.item);
}

/**
 * An action's `item`: by uuid, else by identifier, another item of the entry's creature (the Ooze Cube's entry using its
 * Engulf's save); undefined when none is named or none is found
 */
export function actionItem(f: FoundEntry, item: unknown): Item.Implementation | undefined {
  const byUuid = itemByUuid(item);
  if (byUuid || typeof item !== "string" || !item) return byUuid;
  return entryItem(f)?.actor?.items.find(i => (i.system as { identifier?: string }).identifier === item) as Item.Implementation | undefined;
}

/** An activity of the entry's item by id, identifier or name; `itemIdentifier`: of another item (actionItem) */
export function entryActivity(f: FoundEntry, ref: string, itemIdentifier?: unknown): Activity | undefined {
  const id = ref;
  // "this": the rule's own activity, or the one whose use applied its effect
  if (id === "this" && !itemIdentifier) {
    if (f.home === "activity") return f.document as Activity;
    if (f.document instanceof ActiveEffect) return applyingActivity(f.document);
  }
  if (typeof itemIdentifier === "string" && itemIdentifier) {
    const other = actionItem(f, itemIdentifier);
    if (!other) return undefined;
    // Another item's activity: that item's settings, not this entry's scope; by uuid with none named, its first
    return activityOf(other, id) ?? (itemByUuid(itemIdentifier) ? (other.system as { activities?: { contents: Activity[] } }).activities?.contents[0] : undefined);
  }
  return activityOf(entryItem(f), id, f.entry.settings);
}

function documents(set: { documents?: TokenDocument.Implementation[] } | undefined): TokenDocument.Implementation[] {
  return set?.documents ?? [];
}

/** Who an activity action is used against */
function subjectsOf(run: ActionRun): TokenDocument.Implementation[] {
  const { context, found } = run;
  if (context.target) return [context.target];
  const workflow = context.workflow;
  if (workflow) {
    const hit = [...new Set([...documents(workflow.hitTargets), ...documents(workflow.hitTargetsEC)])];
    if (workflow.activity?.attack) return hit;
    return documents(workflow.targets);
  }
  const bearer = found.actor ?? context.actor;
  const token = tokenFor(bearer);
  return token ? [token] : [];
}

/**
 * `to: "near"` with `near: { within, disposition, max, of, withTarget, wallsBlock }`: the creatures around the entry's bearer (`of:
 * "target"`: around the event's target, Ice Knife's burst, Chromatic Orb's leap; `withTarget`: that target too), as a
 * triggered activity's near targets are chosen (lib/chain.ts: the activity's target condition applies; disposition is
 * relative to the bearer, who is never one of them; `wallsBlock: false`: those behind a wall too). Without `max`, every one of them (an aura on its owner's turn, a
 * burst when it dies); with one, the nearest, or the owner's player picks.
 */
async function nearSubjects(run: ActionRun, activity: Activity): Promise<TokenDocument.Implementation[]> {
  const spec = (run.action.near && typeof run.action.near === "object" ? run.action.near : {}) as { within?: unknown, max?: unknown, disposition?: unknown, of?: unknown, withTarget?: unknown, wallsBlock?: unknown };
  const bearer = tokenFor(run.found.actor ?? run.context.actor);
  const target = spec.of === "target" ? run.context.target ?? run.context.workflow?.targets.documents[0] : undefined;
  const anchor = target ?? bearer;
  if (!anchor || (spec.of === "target" && !target)) return [];
  const disposition = spec.disposition === "enemy" || spec.disposition === "ally" ? spec.disposition : "any";
  const candidates = nearCandidates({ anchor, within: Number(spec.within ?? 30), disposition, source: bearer, filter: activityTargetFilter(activity), wallsBlock: spec.wallsBlock !== false });
  const around = await (async () => {
    if (spec.max === undefined || spec.max === "" || spec.max === "all") return candidates;
    const max = Math.max(0, Math.floor(evaluateChainLimit(String(spec.max), run.conditionData)));
    if (max >= candidates.length) return candidates;
    return await pickNearTargets(candidates, max, { actor: bearer?.actor, label: activity.name ?? run.found.entry.id }) ?? [];
  })();
  return target && spec.withTarget ? [target, ...around] : around;
}

/** A random unoccupied space within `within` feet (default 30) of the creature's token, for a summon's creatures */
export function randomPlace(actor: Actor.Implementation | undefined | null, within: unknown): { x: number, y: number, elevation: number } | undefined {
  const token = tokenFor(actor ?? undefined);
  const spot = token ? randomFreeSpot(token, Number(within) || 30) : undefined;
  return spot && token ? { ...spot, elevation: token.elevation } : undefined;
}

/**
 * `{ type: "use", activity: "<id>" }` at an event that isn't a use's or an area's: the activity used against the subjects,
 * nothing consumed (a swallowed creature's damage at its swallower's turn, an effect's own save each turn)
 */
export async function activityRollAction(run: ActionRun): Promise<ActionResult> {
  const ref = String(run.action.activity);
  const activity = entryActivity(run.found, ref, run.action.item);
  if (!activity) {
    console.warn(`midi-qol | entry ${run.found.entry.id}: no activity ${ref}`);
    return;
  }
  // `to`: whom (as `for` elsewhere: self, source, target...), else the event's target, the use's targets or the bearer;
  // "area": the creatures in the event's area, the use's cover measured from its centre and its counts as @trigger.area
  // `place: "area"`: an area activity's own template placed at the event's area's centre, its targets those inside it
  if (run.action.place === "area") {
    const at = eventArea(run);
    return at?.center ? useAtArea(activity, at) : undefined;
  }
  const area = run.action.to === "area" ? eventArea(run) : undefined;
  const near = run.context.target ?? tokenFor(run.found.actor ?? run.context.actor) ?? null;
  const subjects = area ? area.tokens
    : run.action.to === "near" ? await nearSubjects(run, activity)
    : typeof run.action.to === "string" ? actorsFor(run.action.to, run, "target").map(actor => tokenFor(actor, { near })).filter((t): t is TokenDocument.Implementation => !!t)
    : subjectsOf(run);
  if (!subjects.length) return;
  // `place: "target"`: a summon activity's creatures placed where the (first) subject is (raised where it fell)
  const placeAt = run.action.place === "target" ? subjects[0] : run.action.place === "random" ? randomPlace(run.found.actor ?? run.context.actor, run.action.within) : undefined;
  const trigger = area ? { mod: 0, area: { counts: area.counts } } : undefined;
  // `rollModifier` (`rolls`): on the subjects' rolls of that use (a save with disadvantage)
  const used = await withActivityModifiers(run, activity.uuid ?? "", subjects.map(t => t.actor?.uuid).filter((u): u is string => !!u), () => completeActivityUse(activity, {
    consume: { action: false, resources: false, spellSlot: false },
    // Placed by the rule: created there (dnd5e otherwise creates summons only when the activity prompts)
    ...(placeAt ? { create: { summons: true }, summons: { placements: [{ x: placeAt.x, y: placeAt.y, elevation: placeAt.elevation }] } } : {}),
    midiOptions: {
      targetUuids: subjects.map(t => t.uuid).filter((uuid): uuid is string => !!uuid),
      ...(trigger ? { trigger } : {}),
      workflowOptions: { targetConfirmation: "none", autoRollAttack: true, autoRollDamage: "always", fastForwardAttack: true, fastForwardDamage: true, isTriggered: true,
        ...(area?.center ? { coverOrigin: { ...area.center, elevation: area.elevation } } : {}) }
    }
  }, { configure: false }, {}) as Promise<Workflow | undefined>);
  return useResult(used, subjects);
}

/**
 * A use's result for the action that ran it. With a save (or a check): failed when any of `subjects` failed it, a
 * success when all saved. An attack with no save: a success when it hit any of them, failed when it hit none (an
 * attack with a save: `hit` says so too, for an action that has only `ifHit` / `ifMissed`). Neither:
 * no result (a use without a save counts those it reached among its failed saves, which is no result of a roll).
 */
export function useResult(used: Workflow | undefined, subjects: readonly TokenDocument.Implementation[] = used?.targets.documents ?? []): ActionResult {
  if (!used || !subjects.length) return;
  const hit = used.activity?.hasAttack ? subjects.some(t => used.hitTargets.has(t) || used.hitTargetsEC.has(t)) : undefined;
  if (used.hasSave) {
    const rolled = used.activity?.type === "check" ? "check" : "save";
    if (subjects.some(t => used.failedSaves.has(t))) return { success: false, rolled, hit };
    if (subjects.every(t => used.saves.has(t))) return { success: true, rolled, hit };
    return hit === undefined ? undefined : { hit };
  }
  if (hit !== undefined) return { success: hit, rolled: "attack", hit };
}

/** The activity used with its template placed at the area's centre (a trap's use); nothing consumed, nothing asked */
async function useAtArea(activity: Activity, area: AreaSnapshot): Promise<{ success?: boolean } | void> {
  const used = await completeActivityUse(activity, { consume: { action: false, resources: false, spellSlot: false }, midiOptions: {
    templateLocation: { x: area.center!.x, y: area.center!.y },
    workflowOptions: { targetConfirmation: "none", autoRollAttack: true, autoRollDamage: "always", fastForwardAttack: true, fastForwardDamage: true, isTriggered: true }
  } }, { configure: false }, {}) as Workflow | undefined;
  return useResult(used);
}

/** A DC: a number, or a formula over the condition data (`@origin.dc`) */
export function dcOf(value: unknown, conditionData: Record<string, unknown>): number | undefined {
  if (typeof value === "number") return value > 0 ? value : undefined;
  if (typeof value !== "string" || !value.trim()) return undefined;
  try {
    const result = Roll.safeEval(Roll.replaceFormulaData(value, conditionData, { missing: "0" }));
    return typeof result === "number" && Number.isFinite(result) && result > 0 ? result : undefined;
  } catch {
    return undefined;
  }
}

interface DirectSpec { ability?: string | string[], skill?: string | string[], dc?: unknown }

/** An action's own save or check: its ability or skill and DC */
function directSpec(action: Record<string, unknown>): DirectSpec | undefined {
  if (action.ability === undefined && action.skill === undefined) return undefined;
  return { ability: action.ability as DirectSpec["ability"], skill: action.skill as DirectSpec["skill"], dc: action.dc };
}

/** A save or check the actor rolls here, against a DC (an action's check, rolled by the creature taking it) */
export async function directRoll(actor: Actor.Implementation, kind: "save" | "check", spec: DirectSpec, conditionData: Record<string, unknown>, note?: ChatMessage.Implementation, against?: string): Promise<boolean | undefined> {
  const dc = dcOf(spec.dc, conditionData);
  if (dc === undefined) return undefined;
  const skills = [spec.skill ?? []].flat();
  const abilities = [spec.ability ?? []].flat();
  const system = actor.system as { skills?: Record<string, { total?: number }>, abilities?: Record<string, { mod?: number, save?: { value?: number } }> };
  const message = { create: true, ...(note ? { data: rollNoteMessageData(note, actor) } : {}) };
  // The effect whose rule asks for the roll (roll.preRoll's event.against)
  const midiOptions = against ? { midiOptions: { against } } : {};
  let rolls: Roll[] | Roll | null | undefined;
  if (kind === "check" && skills.length) {
    // The creature's best of the skills allowed (Athletics or Acrobatics)
    const skill = [...skills].sort((a, b) => (system.skills?.[b]?.total ?? 0) - (system.skills?.[a]?.total ?? 0))[0];
    // @ts-expect-error no dnd5e-types
    rolls = await actor.rollSkill({ skill, target: dc, ...midiOptions }, { configure: false }, message);
  } else {
    const ability = abilities[0];
    if (!ability) return undefined;
    // @ts-expect-error no dnd5e-types
    rolls = kind === "save" ? await actor.rollSavingThrow({ ability, target: dc, ...midiOptions }, { configure: false }, message)
      // @ts-expect-error no dnd5e-types
      : await actor.rollAbilityCheck({ ability, target: dc, ...midiOptions }, { configure: false }, message);
  }
  const roll = (Array.isArray(rolls) ? rolls[0] : rolls) as (Roll & { isCritical?: boolean, isFumble?: boolean }) | null | undefined;
  if (!roll) return undefined;
  return saveSucceeded({ total: roll.total ?? 0, dc, critical: !!roll.isCritical, fumble: !!roll.isFumble, actor });
}

/** Who `by` names (the first, of a word for several): "source" the use's actor, "self" the entry's holder... */
function rollerOf(run: ActionRun): Actor.Implementation | undefined {
  return typeof run.action.by === "string" ? actorsFor(run.action.by, run, "self")[0] : undefined;
}

/**
 * A save or check made by another creature (`by`: Sanctuary's attacker): its owner rolls on their own client through
 * the request core (its deadline; the GM can roll for them); this client rolls when it owns it or nobody else is there.
 */
export async function rollBy(actor: Actor.Implementation, kind: "save" | "check", spec: DirectSpec, conditionData: Record<string, unknown>, label: string, note?: ChatMessage.Implementation, against?: string): Promise<boolean | undefined> {
  const owner = playerForActor(actor) as User.Implementation | undefined;
  if (!owner || owner.isSelf || !owner.active || owner.isGM) return directRoll(actor, kind, spec, conditionData, note, against);
  const dc = dcOf(spec.dc, conditionData);
  if (dc === undefined) return undefined;
  const skills = [spec.skill ?? []].flat();
  const abilities = [spec.ability ?? []].flat();
  const rollType = kind === "check" && skills.length ? "skill" : kind;
  const [result] = await rollRequest({
    id: foundry.utils.randomID(), kind: rollType, choices: rollType === "skill" ? { skills } : { abilities }, dc, showDC: true,
    messageMode: "public", timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000, cause: { label }, tags: {},
    targets: [rollTargetFor(actor, { player: owner, adapter: MIDI_ROLL_ADAPTERS.player }, "normal", note || against
      ? { ask: { saveDetails: { ...(note ? rollNoteSaveDetails(note, actor) : {}), ...(against ? { against } : {}) } } } : undefined)]
  });
  return result?.success;
}

/** The effect whose rule makes the roll (its uuid): what the roll is against */
const againstOf = (run: ActionRun) => run.found.document instanceof ActiveEffect ? run.found.document.uuid ?? undefined : undefined;

/** `save` / `check` with `by`: rolled by that creature (rollBy) */
export async function byRollAction(run: ActionRun, kind: "save" | "check"): Promise<{ success?: boolean } | void> {
  const spec = directSpec(run.action);
  const roller = rollerOf(run);
  if (!spec || !roller) return;
  const entryLabel = typeof run.action.label === "string" ? run.action.label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
  const note = await startRollNote(run, kind, { ...spec, dc: dcOf(spec.dc, run.conditionData) }, [roller], entryLabel);
  const success = await rollBy(roller, kind, spec, run.conditionData, `${roller.name}: ${entryLabel}`, note, againstOf(run));
  await finishRollNote(note, new Map([[roller, success]]), run);
  return success === undefined ? undefined : { success };
}

/**
 * `save` / `check` with `ability`, `skill?`, `dc` and a `to` at a use's event: those creatures roll (the use's target
 * against the user's DC), failing if any of them fails. Without `to` the entry's bearer rolls, as on its turn.
 */
export async function toRollAction(run: ActionRun, kind: "save" | "check"): Promise<{ success?: boolean } | void> {
  const spec = directSpec(run.action);
  if (!spec || typeof run.action.to !== "string") return;
  const label = typeof run.action.label === "string" ? run.action.label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
  const actors = actorsFor(run.action.to, run, "target");
  const note = await startRollNote(run, kind, { ...spec, dc: dcOf(spec.dc, run.conditionData) }, actors, label);
  const results = new Map<Actor.Implementation, boolean | undefined>();
  for (const actor of actors) results.set(actor, await rollBy(actor, kind, spec, run.conditionData, `${actor.name}: ${label}`, note, againstOf(run)));
  await finishRollNote(note, results, run);
  const rolled = [...results.values()].filter(r => r !== undefined);
  return rolled.length ? { success: rolled.every(Boolean) } : undefined;
}

/** `applying` on an effect's rule: the save of the use that applied the effect, against its DC */
function applyingSpec(run: ActionRun): DirectSpec | undefined {
  const effect = run.found.document;
  if (!run.action.applying || !(effect instanceof ActiveEffect)) return undefined;
  const save = (applyingActivity(effect) as { save?: { ability?: Set<string>, dc?: { value?: number } } } | undefined)?.save;
  const ability = [...(save?.ability ?? [])];
  const dc = effect.flags?.[MODULE_ID]?.castData?.saveDC ?? save?.dc?.value;
  return ability.length && dc ? { ability, dc } : undefined;
}

/** `save` / `check` with `ability`, `skill?`, `dc` (a save: or `applying`) at an action: the taker rolls */
export async function actionRollAction(run: ActionRun, kind: "save" | "check"): Promise<{ success?: boolean } | void> {
  const spec = directSpec(run.action) ?? (kind === "save" ? applyingSpec(run) : undefined);
  if (!spec) return;
  const given = (run.context.event as { outcome?: boolean } | undefined)?.outcome;
  const success = given ?? await directRoll(run.context.actor, kind, spec, run.conditionData, undefined, againstOf(run));
  return success === undefined ? undefined : { success };
}

/* The action event */

const whoList = (f: FoundEntry) => [f.entry.who ?? { is: "bearer" as const }].flat();

/** Whether `taker` may take the bearer's action entry: the bearer itself, or someone its near spec reaches */
function mayTake(f: FoundEntry, taker: Actor.Implementation): boolean {
  const bearer = f.actor;
  for (const who of whoList(f)) {
    if (who.is === "bearer" && taker === bearer) return true;
    if (who.is === "near") {
      const spec = who;
      // Measured from the bearer, or from the creature whose use applied the effect (pulling a creature out of a Gelatinous Cube)
      const origin = spec.of === "origin" && f.document instanceof ActiveEffect ? effectSourceActor(f.document) : undefined;
      const from = tokenFor(origin ?? bearer);
      const to = from ? tokenFor(taker, { scene: from.parent, near: from }) : undefined;
      if (!from || !to || to === from) continue;
      // Reach is the taker's: it has to reach the creature it helps
      const within = spec.within === "reach" ? meleeReach(taker) : Number(spec.within);
      const distance = getDistance(from, to, { wallsBlock: false });
      if (distance >= 0 && distance <= within) return true;
    }
  }
  return false;
}

/** The bearer's action entries (its applied effects'), whoever takes them: who is checked when one is taken */
function actionEntries(bearer: Actor.Implementation): FoundEntry[] {
  return actorEffectEntries(bearer, "action");
}

/**
 * Take an action entry (MidiQOL.entries.takeAction): `effect` the effect holding it (or its uuid), `entryId` its id,
 * `taker` who takes it (default the bearer). Spends the taker's action when the economy tracks it.
 * @param effectRef the effect holding the rule, or its uuid; it must be on an actor (the bearer)
 * @param entryId the rule's id
 * @param taker who takes it; the bearer when not given
 * @param options `spent`: the action is already charged, so none is spent; `outcome`: the result of a roll already made
 */
export async function takeAction(effectRef: ActiveEffect.Implementation | string, entryId: string, taker?: Actor.Implementation, options: { spent?: boolean, outcome?: boolean } = {}): Promise<boolean> {
  const effect = typeof effectRef === "string" ? fromUuidSync(effectRef) as ActiveEffect.Implementation | null : effectRef;
  const bearer = effect?.parent instanceof Actor ? effect.parent : undefined;
  if (!effect || !bearer) return false;
  const f = actionEntries(bearer).find(e => e.document === effect && e.entry.id === entryId);
  if (!f) return false;
  const by = taker ?? bearer;
  if (!mayTake(f, by)) {
    ui.notifications?.warn(`${by.name}: ${f.entry.id} is not yours to take`);
    return false;
  }
  // `outcome`: its roll is already made (the feature's own check or save activity)
  // The taker does it (the source), to the bearer (the target)
  const target = tokenFor(bearer) ?? undefined;
  const context: EventContext = { actor: by, source: tokenFor(by) ?? by, ...(target ? { target } : {}),
    event: { effect, ...(options.outcome === undefined ? {} : { outcome: options.outcome }) } };
  const conditionData = conditionDataFor(f, context);
  if (!await entryHolds(f, conditionData)) return false;
  // `spent`: the action is already charged (the bearer's feature, actionFeatures)
  if (!options.spent && isTracked(by, "action")) await spend(by, "action");
  await takeEntry("action", f, context, conditionData);
  return true;
}

function actionLabel(f: FoundEntry): string {
  const label = (f.entry as { label?: unknown }).label;
  return typeof label === "string" ? label : f.entry.id;
}

/** At the bearer's turn start: a card with a button per action it (or someone near) can take */
async function postActionCard(bearer: Actor.Implementation | null | undefined) {
  if (!bearer || !game.user?.isActiveGM) return;
  const list = actionEntries(bearer);
  if (!list.length) return;
  const buttons = list.map(f => {
    const effect = f.document as ActiveEffect.Implementation;
    return `<button type="button" data-midi-entry-action="${effect.uuid}#${f.entry.id}">${foundry.utils.escapeHTML(`${effect.name}: ${actionLabel(f)}`)}</button>`;
  }).join("");
  await ChatMessage.create({
    speaker: { actor: bearer.id, alias: bearer.name },
    content: `<div>${buttons}</div>`
  });
}

function onRenderActionCard(_message: ChatMessage.Implementation, html: HTMLElement) {
  for (const button of Array.from(html.querySelectorAll<HTMLButtonElement>("[data-midi-entry-action]"))) {
    button.addEventListener("click", async () => {
      const [uuid, entryId] = (button.dataset.midiEntryAction ?? "").split("#");
      // The taker: the user's controlled token's actor, else the user's character, else the bearer
      const controlled = canvas?.tokens?.controlled[0]?.actor ?? game.user?.character ?? undefined;
      await takeAction(uuid, entryId, controlled ?? undefined);
    });
  }
}

/** The event's area: as it ended (`area.ended`), else the region of the area event as it is now */
function eventArea(run: ActionRun): AreaSnapshot | undefined {
  const event = run.context.event;
  const ended = event?.area as AreaSnapshot | undefined;
  if (ended?.tokens) return ended;
  const region = typeof event?.region === "string" ? fromUuidSync(event.region, { strict: false }) : undefined;
  return region instanceof RegionDocument ? areaSnapshot(region, run.context.actor) : undefined;
}

/**
 * `{ type: "show", to?, hidden? }`: the tokens of the subjects (`to` as a use's: self, target...; else the event's target
 * or the bearer) hidden from players, shown with `hidden: false` (a corpse a zombie rose from), or with "toggle" the other
 * of the two
 */
async function showAction(run: ActionRun): Promise<void> {
  const near = run.context.target ?? tokenFor(run.found.actor ?? run.context.actor) ?? null;
  const tokens = typeof run.action.to === "string"
    ? actorsFor(run.action.to, run, "target").map(actor => tokenFor(actor, { near })).filter((t): t is TokenDocument.Implementation => !!t)
    : subjectsOf(run);
  for (const token of tokens) {
    const hidden = run.action.hidden === "toggle" ? !token.hidden : run.action.hidden !== false;
    if (token.hidden !== hidden) await updateDocument(token, { hidden });
  }
}

/** Token fields `move` changes (walls, movement events): not written */
const MOVED = new Set(["x", "y", "rotation"]);

/** Why a document's field can't be set once: not stored (prepared only), calculated when unset, or a token's position */
function unsettable(document: Actor.Implementation | TokenDocument.Implementation | Item.Implementation, path: string): string | undefined {
  if (document instanceof TokenDocument && MOVED.has(path)) return "a token's position: the move action";
  const system = path.startsWith("system.") ? (document as { system?: { schema?: foundry.data.fields.SchemaField.Any } }).system?.schema : undefined;
  const field = system ? system.getField(path.slice("system.".length)) : document.schema.getField(path);
  if (!field) return "not a stored field";
  const stored = foundry.utils.getProperty(document._source, path);
  if (stored === null || stored === undefined) return foundry.utils.getProperty(document, path) == null ? undefined : "calculated when unset";
  return undefined;
}

/**
 * `{ type: "update", to?, document?, field, value }`: one stored field of the subjects' actors (their tokens with
 * `document: "token"`) set once to `value`, a formula on the rule's data (`@self.…`, `@target.…`, `@rolls.<as>`; a
 * true/false field as written, a text field with the rule's numbers in place). Each of the use's targets is `target`
 * for its own value. `document: "item"`: the rule's own item, whoever the subjects are; with `delete: true` the item
 * is deleted
 */
async function updateAction(run: ActionRun): Promise<void> {
  const path = run.action.field;
  const item = run.action.document === "item" ? entryItem(run.found) : undefined;
  if (run.action.document === "item" && run.action.delete === true) {
    if (item?.actor && item.id) await deleteDocuments(item.actor, "Item", [item.id]);
    return;
  }
  if (typeof path !== "string" || !path || (run.action.document === "item" && !item)) return;
  const near = run.context.target ?? tokenFor(run.found.actor ?? run.context.actor) ?? null;
  const actors = item ? [item.actor ?? run.found.actor ?? run.context.actor].filter((a): a is Actor.Implementation => !!a)
    : typeof run.action.to === "string" ? actorsFor(run.action.to, run, "target")
    : subjectsOf(run).map(token => token.actor).filter((a): a is Actor.Implementation => !!a);
  for (const actor of actors) {
    const document = item ?? (run.action.document === "token" ? tokenFor(actor, { near }) : actor);
    if (!document) continue;
    const refused = unsettable(document, path);
    if (refused) {
      console.warn(`midi-qol | entry ${run.found.entry.id}: update ${path} refused (${refused})`);
      return;
    }
    const raw = String(run.action.value ?? "");
    const current = foundry.utils.getProperty(document, path);
    // One of the use's targets that the event is not about: the rule's data with it as `target`
    const token = tokenFor(actor, { near });
    const data = token && token !== run.context.target && run.context.workflow?.targets.has(token)
      ? targetDataFor(run, token) : run.conditionData;
    const value = typeof current === "boolean" ? raw === "true"
      : typeof current === "string" ? withRuleValues(raw, data)
      : (await new Roll(raw, data).evaluate()).total;
    await updateDocument(document, { [path]: value });
  }
}

export function registerActivityActions() {
  registerAction("show", showAction);
  registerAction("update", updateAction);
  registerEvent("action", { label: "An action a creature can take (the bearer, or one near it): listed at the bearer's turn start" });
  onTurnEvent("turnStart", "midi-qol.entryActions", ({ actor }) => postActionCard(actor));
  Hooks.on("renderChatMessageHTML", (message, html) => onRenderActionCard(message, html));
}
