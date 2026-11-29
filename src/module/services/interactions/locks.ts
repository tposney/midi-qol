import { unTimedExecuteAsGM } from "../../GMAction.js";
import { getSpeaker } from "../../utils.js";
import { register, unregister } from "../../api/services.js";
import { registerInteraction, unregisterInteraction, type InteractionContext, type InteractionTarget, type InteractionTargetKind } from "./registry.js";
import type { SearchablesContributor } from "./search.js";
import { checkInput, compactRow, numberInput, statusLine, textInput, type ConfigPart } from "./configSection.js";
import { TrapWorkflow } from "../../Workflow.js";
import type { Activity } from "../../../globals.js";
import { inParts, partOf, partPath } from "./record.js";

/*
 * M9 stage 1 (plan ~/Documents/midi-next-M9-world-interactions-plan-2026-11-29.md, 3d): locks and traps as one model
 * any lockable thing carries. Its data is two parts of the holder's record (record.ts): lock (lockDC: thieves' tools to
 * pick it; forceDC: Athletics to force it, breaking the lock; key: an item's identifier or name) and trap (findDC,
 * disarmDC, its item, resets); its state (open, closed, locked) is the holder's own (a door's ds) or the lock part's
 * `state`. Each holder gets
 * the same interactions (`<prefix>.open/close/unlock/lock/pick/force/findTrap/disarm`), rolls, messages, config fields
 * and Search contributor (its armed traps). midi's doors are one holder (doors.ts); a module's chest another:
 *   MidiQOL.interactions.locks.register("my-module.chest", { kind: "my-module.chest",
 *     holds: doc => ..., all: scene => scene.tiles.filter(...) });
 * Opening an armed holder sets its trap off on the opener; so does failing a disarm by 5 or more.
 */

export interface Trap {
  findDC?: number; disarmDC?: number;
  /** What it does: an item's uuid (a feature with a save, damage or attack activity), used on whoever sets it off */
  item?: string;
  resets?: boolean;
  /** Dispositions that have found it */
  found?: number[];
  disarmed?: boolean;
  /** The GM's notes: whispered to the GM when it is found or goes off */
  notes?: string;
}
export type LockState = "open" | "closed" | "locked";
/** spiked: wedged shut (iron spikes); it won't open until forced, which pulls the spikes */
export interface LockData { lockDC?: number, forceDC?: number, key?: string, broken?: boolean, spiked?: boolean, state?: LockState, trap?: Trap,
  /** Who has tried what (actor uuids by action): with the One attempt rule each gets one try at each */
  tried?: Partial<Record<TriedAction, string[]>> }

/** The attempts that are tracked: a roll each, made once per character with the One attempt rule */
export const TRIED_ACTIONS = ["pick", "force", "findTrap", "disarm"] as const;
export type TriedAction = typeof TRIED_ACTIONS[number];
const isTried = (id: string): id is TriedAction => (TRIED_ACTIONS as readonly string[]).includes(id);
/** House rules a module (or the GM's macro) turns on: MidiQOL.interactions.locks.rules.oneAttempt = true. Off: any number of tries */
export const lockRules = { oneAttempt: false };
const oneAttempt = () => lockRules.oneAttempt === true;
/** The changes that forget the attempts (all, or some actions') */
export const clearTried = (actions: readonly TriedAction[] = TRIED_ACTIONS) => Object.fromEntries(actions.map(action => [LOCK(`tried.${action}`), []]));

export const LOCK_ACTIONS = ["open", "close", "unlock", "lock", "pick", "force", "findTrap", "disarm"] as const;
export type LockAction = typeof LOCK_ACTIONS[number];
type LockText = LockAction | "trapFound" | "trapLabel";

export interface LockableDefinition {
  /** The interaction target kind it is (registerTargetKind) */
  kind: InteractionTargetKind;
  /** The document carrying the record when it isn't the placeable (a chest token's container item: dropped on the map,
   * the item brings its lock and trap); default the placeable */
  source?(target: InteractionTarget): foundry.abstract.Document.Any | undefined;
  /** Whether this document is one (a door, not a plain wall) */
  holds(doc: unknown): boolean;
  /** Its holders on a scene (Search finds their traps) */
  all(scene: Scene.Implementation): InteractionTarget[];
  /** Its own state (a door's ds); default the lock part's `state`, closed when unset */
  state?(target: InteractionTarget): LockState;
  /** The changes that put it in a state (a door's ds); default the lock part's `state` */
  stateChanges?(target: InteractionTarget, state: LockState): Record<string, unknown>;
  /** Top-level fields of its state a player's change may set through the GM ("ds"); its lock and trap parts always may */
  stateFields?: string[];
  /** It sets its own trap off when it opens, however it is opened (doors: the door control too) */
  triggersOnOpen?: boolean;
  /** Whether it is in use (doors: the Doors and object interactions setting) */
  enabled?(): boolean;
  /** Lang keys replacing the generic labels and messages ("Open the door") */
  text?: Partial<Record<LockText, string>>;
  /** Listing order of its interactions (each action below the one before) */
  priority?: number;
}

const lockables = new Map<string, LockableDefinition>();
const say = (key: string, data?: Record<string, string>) => (data ? game.i18n?.format(key, data) : game.i18n?.localize(key)) ?? key;
const lockKey = (key: string) => `midi-qol.Interactions.Lock.${key}`;
const textKey = (def: LockableDefinition, key: LockText) => def.text?.[key] ?? lockKey(key);
const num = (v: unknown) => (typeof v === "number" && Number.isFinite(v) ? v : undefined);
const enabledFor = (def: LockableDefinition) => def.enabled?.() ?? true;

export function lockableFor(prefix: string): LockableDefinition | undefined {
  return lockables.get(prefix);
}

/** The lock holder this document is (its prefix), if any */
export function lockableOf(doc: unknown): string | undefined {
  for (const [prefix, def] of lockables) if (def.holds(doc)) return prefix;
  return undefined;
}

const sourceOf = (def: LockableDefinition, target: unknown): unknown => def.source?.(target as InteractionTarget) ?? target;
/** The holder's lock part, with its trap part as `trap` */
export function lockData(def: LockableDefinition, target: unknown): LockData {
  const source = sourceOf(def, target);
  const trap = partOf<Trap>(source, "trap");
  return { ...(partOf<LockData>(source, "lock") ?? {}), ...(trap ? { trap } : {}) };
}
export function lockState(def: LockableDefinition, target: InteractionTarget): LockState {
  return def.state?.(target) ?? lockData(def, target).state ?? "closed";
}
const stateChanges = (def: LockableDefinition, target: InteractionTarget, state: LockState) =>
  def.stateChanges?.(target, state) ?? { [LOCK("state")]: state };

type Updatable = { isOwner: boolean, uuid: string, update(changes: object, options?: object): Promise<unknown> };
const LOCK = (field: string) => partPath("lock", field);
const TRAP = (field: string) => partPath("trap", field);
const isData = (key: string) => inParts(key, ["lock", "trap"]);

/** A holder's state or data changed (the data on its source), by the GM when this user can't (GMAction updateLockable allows only those) */
export async function updateLockable(prefix: string, target: InteractionTarget, changes: Record<string, unknown>, options: Record<string, unknown> = {}) {
  const def = lockables.get(prefix);
  const doc = target as unknown as Updatable;
  if (!def) return;
  const applied = applyLockChanges(def, doc, changes, options, true);
  if (applied) await applied;
  else await unTimedExecuteAsGM("updateLockable", { prefix, uuid: doc.uuid, changes, options });
}

/** Applies the changes this user may make (the holder's state fields on it, its data on the source); false if it may not */
function applyLockChanges(def: LockableDefinition, target: Updatable, changes: Record<string, unknown>, options: Record<string, unknown>, ownerOnly: boolean): Promise<unknown> | false {
  const source = sourceOf(def, target) as Updatable;
  const fields = def.stateFields ?? [];
  const own = Object.fromEntries(Object.entries(changes).filter(([key]) => fields.includes(key) || (source === target && isData(key))));
  const data = source === target ? {} : Object.fromEntries(Object.entries(changes).filter(([key]) => isData(key)));
  const docs = [[target, own], [source, data]].filter(([, c]) => Object.keys(c as object).length) as [Updatable, object][];
  if (ownerOnly && docs.some(([doc]) => !doc.isOwner)) return false;
  return Promise.all(docs.map(([doc, c]) => doc.update(c, options)));
}

/** GMAction updateLockable: only a holder's state fields and data */
export async function gmUpdateLockable(prefix: string, doc: unknown, changes: Record<string, unknown>, options: Record<string, unknown>) {
  const def = lockables.get(prefix);
  if (!def || !def.holds(doc)) return;
  await applyLockChanges(def, doc as Updatable, changes, options, false);
}

type CheckRoll = { total?: number } | undefined;
async function skill(context: InteractionContext, skillId: string, target?: number): Promise<CheckRoll> {
  const actor = context.subject.actor as unknown as { rollSkill(config: object, dialog?: object): Promise<CheckRoll[] | null> };
  return (await actor.rollSkill({ skill: skillId, ...(target ? { target } : {}) }))?.[0];
}
function thievesTools(actor: Actor.Implementation | null | undefined): Item.Implementation | undefined {
  return actor?.items.find(i => (i.type as string) === "tool" && (i.system as { type?: { baseItem?: string } }).type?.baseItem === "thief");
}
async function tools(context: InteractionContext, target?: number): Promise<CheckRoll> {
  const item = thievesTools(context.subject.actor);
  if (!item) return undefined;
  const system = item.system as { ability?: string, bonus?: string, prof?: unknown };
  const actor = context.subject.actor as unknown as { rollToolCheck(config: object, dialog?: object): Promise<CheckRoll[] | null> };
  return (await actor.rollToolCheck({ ability: system.ability, bonus: system.bonus, prof: system.prof, item, tool: "thief", ...(target ? { target } : {}) }))?.[0];
}
function hasKey(actor: Actor.Implementation | null | undefined, key: string | undefined): boolean {
  if (!actor || !key) return false;
  const wanted = key.trim().toLowerCase();
  return actor.items.some(i => (i.system as { identifier?: string }).identifier === wanted || i.name.trim().toLowerCase() === wanted);
}

/** The trap's notes, whispered to the GM (found, set off) */
async function whisperNotes(trap: Trap | undefined, key: "notesFound" | "notesTriggered", name: string) {
  const notes = trap?.notes?.trim();
  if (!notes) return;
  await ChatMessage.create({ whisper: game.users!.filter(u => u.isGM).map(u => u.id!),
    content: `<p>${say(lockKey(key), { name })}</p><p>${foundry.utils.escapeHTML(notes)}</p>` });
}

/** The holder's trap goes off on the creature: its item's activity used on it (a TrapWorkflow, on the GM), once unless it resets */
export async function triggerTrap(prefix: string, target: InteractionTarget, token: TokenDocument.Implementation | undefined) {
  const def = lockables.get(prefix);
  const trap = def && lockData(def, target).trap;
  if (!def || !trap || trap.disarmed) return;
  await whisperNotes(trap, "notesTriggered", token?.name ?? "");
  if (!trap.resets) await updateLockable(prefix, target, { [TRAP("disarmed")]: true });
  if (trap.item && token?.uuid) {
    if (game.user?.isGM) await gmRunTrapItem(trap.item, token.uuid);
    else await unTimedExecuteAsGM("runTrapItem", { itemUuid: trap.item, tokenUuid: token.uuid });
    return;
  }
  await ChatMessage.create({ speaker: token?.actor ? getSpeaker(token.actor) : {}, content: `<p>${say(lockKey("trapTriggered"), { name: token?.name ?? "" })}</p>` });
}

const TRAP_ACTOR = "trapActor";
const TRAP_SOURCE = "trapSource";

/** midi's trap actor (it uses traps' items), made once (GM) */
async function trapActor(): Promise<Actor.Implementation | undefined> {
  const existing = game.actors?.find(a => !!a.getFlag("midi-qol" as never, TRAP_ACTOR as never));
  if (existing) return existing as Actor.Implementation;
  const [actor] = await Actor.implementation.createDocuments([{
    name: game.i18n?.localize("midi-qol.Interactions.Lock.trapActor") ?? "Midi-QOL: traps", type: "npc", img: "icons/svg/trap.svg",
    flags: { "midi-qol": { [TRAP_ACTOR]: true } }
  }] as never);
  return actor as Actor.Implementation | undefined;
}

/** GMAction runTrapItem: the trap's item (a copy on midi's trap actor, refreshed when the item changes) used on the creature */
export async function gmRunTrapItem(itemUuid: string, tokenUuid: string): Promise<void> {
  const source = await fromUuid(itemUuid);
  const token = fromUuidSync(tokenUuid) as TokenDocument.Implementation | null;
  if (!(source instanceof Item) || !token?.object) return;
  const actor = await trapActor();
  if (!actor) return;
  const stamp = `${source.uuid}@${(source as { _stats?: { modifiedTime?: number } })._stats?.modifiedTime ?? 0}`;
  let copy: Item.Implementation | undefined = actor.items.find(i => i.getFlag("midi-qol" as never, TRAP_SOURCE as never) === stamp) as Item.Implementation | undefined;
  if (!copy) {
    const stale = actor.items.filter(i => String(i.getFlag("midi-qol" as never, TRAP_SOURCE as never) ?? "").startsWith(`${source.uuid}@`));
    if (stale.length) await actor.deleteEmbeddedDocuments("Item", stale.map(i => i.id!));
    const data = source.toObject() as { _id?: string, flags?: Record<string, Record<string, unknown>> };
    delete data._id;
    foundry.utils.setProperty(data, `flags.midi-qol.${TRAP_SOURCE}`, stamp);
    copy = (await actor.createEmbeddedDocuments("Item", [data as never]))?.[0] as Item.Implementation | undefined;
  }
  const activities = (copy?.system as { activities?: { contents: Activity[] } } | undefined)?.activities?.contents ?? [];
  const activity = activities.find(a => !(a as { midiProperties?: { automationOnly?: boolean } }).midiProperties?.automationOnly) ?? activities[0];
  if (!activity) return;
  new TrapWorkflow(actor, activity, [token.object as Token.Implementation]);
}

/** Search (3c): the holders' armed traps with a find DC, not yet found by the searcher's side */
function trapsContributor(prefix: string, def: LockableDefinition): SearchablesContributor {
  return {
    candidates: searcher => {
      if (!enabledFor(def) || !searcher.parent) return [];
      return def.all(searcher.parent).flatMap(target => {
        const trap = lockData(def, target).trap;
        const dc = num(trap?.findDC);
        if (!trap || trap.disarmed || dc === undefined || trap.found?.includes(searcher.disposition)) return [];
        return [{ id: target.uuid ?? "", label: say(textKey(def, "trapLabel")), dc, skills: ["prc"], target, kind: def.kind,
          found: (finder: TokenDocument.Implementation) => markFound(prefix, def, target, finder) }];
      });
    }
  };
}
async function markFound(prefix: string, def: LockableDefinition, target: InteractionTarget, finder: TokenDocument.Implementation) {
  const trap = lockData(def, target).trap;
  await updateLockable(prefix, target, { [TRAP("found")]: [...new Set([...(trap?.found ?? []), finder.disposition])] });
  await whisperNotes(trap, "notesFound", finder.name ?? "");
}

const ICONS: Record<LockAction, string> = {
  open: "fa-solid fa-door-open", close: "fa-solid fa-door-closed", unlock: "fa-solid fa-key", lock: "fa-solid fa-lock",
  pick: "fa-solid fa-unlock-keyhole", force: "fa-solid fa-hammer", findTrap: "fa-solid fa-magnifying-glass", disarm: "fa-solid fa-screwdriver-wrench"
};

/** A lockable kind: its interactions and its Search contributor. Returns its unregistration */
export function registerLockable(prefix: string, def: LockableDefinition): () => void {
  lockables.set(prefix, def);
  const data = (c: InteractionContext) => lockData(def, c.target);
  const state = (c: InteractionContext) => lockState(def, c.target!);
  const trap = (c: InteractionContext) => data(c).trap;
  const armed = (c: InteractionContext) => { const t = trap(c); return !!t && !t.disarmed; };
  const found = (c: InteractionContext) => !!trap(c)?.found?.includes(c.subject.disposition);
  const update = (c: InteractionContext, changes: Record<string, unknown>, options: Record<string, unknown> = {}) => updateLockable(prefix, c.target!, changes, options);
  const open = async (c: InteractionContext, extra: Record<string, unknown> = {}) => {
    await update(c, { ...stateChanges(def, c.target!, "open"), ...extra }, { midiOpener: c.subject.uuid });
    if (!def.triggersOnOpen) await triggerTrap(prefix, c.target!, c.subject);
  };
  const base = def.priority ?? 20;
  const ids: string[] = [];
  const action = (id: LockAction, definition: Omit<Parameters<typeof registerInteraction>[1], "targets" | "label" | "relevant"> & { relevant: (c: InteractionContext) => boolean }) => {
    ids.push(`${prefix}.${id}`);
    const tracked = isTried(id);
    const actorId = (c: InteractionContext) => c.subject.actor?.uuid ?? "";
    registerInteraction(`${prefix}.${id}`, {
      label: textKey(def, id), icon: ICONS[id], targets: def.kind, range: 5, priority: base - LOCK_ACTIONS.indexOf(id), ...definition,
      relevant: c => enabledFor(def) && def.holds(c.target) && definition.relevant(c),
      // One attempt (the rule): refused once tried; every attempt that was rolled is recorded on the holder
      ...(tracked ? {
        available: c => oneAttempt() && data(c).tried?.[id]?.includes(actorId(c)) ? say(lockKey("tried")) : definition.available?.(c),
        run: async c => {
          const before = data(c).tried?.[id] ?? [];
          const result = await definition.run?.(c);
          if (result !== false && actorId(c) && !before.includes(actorId(c)) && def.holds(c.target)) await update(c, { [LOCK(`tried.${id}`)]: [...before, actorId(c)] });
          return result;
        }
      } : {})
    });
  };
  action("open", { sight: false, cost: { object: 1 }, relevant: c => state(c) === "closed",
    available: c => data(c).spiked ? say(lockKey("spikedShut")) : undefined, run: c => open(c) });
  action("close", { sight: false, cost: { object: 1 }, relevant: c => state(c) === "open", run: c => update(c, stateChanges(def, c.target!, "closed")) });
  action("unlock", { sight: false, cost: { object: 1 },
    relevant: c => state(c) === "locked" && !!data(c).key,
    available: c => hasKey(c.subject.actor, data(c).key) ? undefined : say(lockKey("noKey")),
    run: c => update(c, stateChanges(def, c.target!, "closed")) });
  action("lock", { sight: false, cost: { object: 1 },
    relevant: c => state(c) === "closed" && !!data(c).key && !data(c).broken,
    available: c => hasKey(c.subject.actor, data(c).key) ? undefined : say(lockKey("noKey")),
    run: c => update(c, { ...stateChanges(def, c.target!, "locked"), ...clearTried(["pick", "force"]) }) });
  action("pick", { cost: { action: 1 },
    relevant: c => state(c) === "locked" && num(data(c).lockDC) !== undefined,
    available: c => thievesTools(c.subject.actor) ? undefined : say(lockKey("noTools")),
    run: async c => {
      const dc = data(c).lockDC!;
      const roll = await tools(c, dc);
      if (!roll) return false;
      if ((roll.total ?? 0) >= dc) await update(c, stateChanges(def, c.target!, "closed"));
    } });
  // A locked one opens with its lock broken; a spiked one opens with the spikes pulled
  action("force", { sight: false, cost: { action: 1 },
    relevant: c => (state(c) === "locked" || (state(c) === "closed" && !!data(c).spiked)) && num(data(c).forceDC) !== undefined,
    run: async c => {
      const dc = data(c).forceDC!;
      const roll = await skill(c, "ath", dc);
      if (!roll) return false;
      if ((roll.total ?? 0) < dc) return;
      await open(c, { ...(state(c) === "locked" ? { [LOCK("broken")]: true } : {}), ...(data(c).spiked ? { [LOCK("spiked")]: false } : {}) });
    } });
  // Offered whether or not there is a trap (the players don't know): the roll shows no DC, and a miss reads as no trap does
  action("findTrap", { cost: { action: 1 },
    relevant: c => !found(c),
    run: async c => {
      const dc = armed(c) ? num(trap(c)?.findDC) : undefined;
      const skills = (c.subject.actor?.system as { skills?: Record<string, { total?: number }> }).skills ?? {};
      const best = (skills.inv?.total ?? 0) > (skills.prc?.total ?? 0) ? "inv" : "prc";
      const roll = thievesTools(c.subject.actor) && c.options.useTools ? await tools(c) : await skill(c, best);
      if (!roll) return false;
      const finds = dc !== undefined && (roll.total ?? 0) >= dc;
      if (finds) await markFound(prefix, def, c.target!, c.subject);
      await ChatMessage.create({ speaker: getSpeaker(c.subject.actor!), content: `<p>${say(finds ? textKey(def, "trapFound") : lockKey("noTrapFound"), { name: c.subject.name ?? "" })}</p>`,
        whisper: [game.user!.id, ...game.users!.filter(u => u.isGM).map(u => u.id)] });
    } });
  action("disarm", { cost: { action: 1 },
    relevant: c => armed(c) && found(c),
    available: c => thievesTools(c.subject.actor) ? undefined : say(lockKey("noTools")),
    run: async c => {
      const dc = num(trap(c)!.disarmDC) ?? 15;
      const roll = await tools(c, dc);
      if (!roll) return false;
      const total = roll.total ?? 0;
      if (total >= dc) await update(c, { [TRAP("disarmed")]: true });
      else if (total <= dc - 5) await triggerTrap(prefix, c.target!, c.subject);
    } });
  register("searchables", `${prefix}.traps`, trapsContributor(prefix, def), { label: `${prefix}: traps` });
  return () => {
    lockables.delete(prefix);
    for (const id of ids) unregisterInteraction(id);
    unregister("searchables", `${prefix}.traps`);
  };
}

/** A holder's config parts (midi's Interactions section): its lock (data-midi-lock) and its trap (data-midi-trap), each
 * with its toggle; saved with the form */
export function lockConfigParts(prefix: string, target: unknown): { lock: ConfigPart, trap: ConfigPart } | undefined {
  const def = lockables.get(prefix);
  if (!def) return undefined;
  const data = lockData(def, target);
  const trap = data.trap ?? {};
  const name = (path: string) => path.startsWith("trap.") ? TRAP(path.slice(5)) : LOCK(path);
  const label = (key: string, values?: Record<string, string>) => say(lockKey(`Field.${key}`), values);
  const holder = target as InteractionTarget;
  const set = (changes: Record<string, unknown>) => updateLockable(prefix, holder, Object.fromEntries(Object.entries(changes).map(([k, v]) => [name(k), v])));

  const lock = document.createElement("fieldset");
  lock.dataset.midiLock = prefix;
  lock.append(
    compactRow(label("dcs"), [label("lockDC"), numberInput(name("lockDC"), data.lockDC)], [label("forceDC"), numberInput(name("forceDC"), data.forceDC)]),
    compactRow(label("key"), textInput(name("key"), data.key, label("keyHint")), [label("spiked"), checkInput(name("spiked"), data.spiked)]));
  if (data.broken) lock.append(statusLine(label("brokenStatus"), { label: label("repair"), onClick: () => set({ broken: false }) }));
  const names = [...new Set(Object.values(data.tried ?? {}).flat())].map(uuid => (fromUuidSync(uuid) as { name?: string } | null)?.name).filter(Boolean);
  if (names.length) lock.append(statusLine(label("triedStatus", { names: names.join(", ") }), { label: label("reset"), onClick: () => updateLockable(prefix, holder, clearTried()) }));

  const trapSet = document.createElement("fieldset");
  trapSet.dataset.midiTrap = prefix;
  const item = foundry.applications.elements.HTMLDocumentTagsElement.create({ name: name("trap.item"), type: "Item", single: true, value: trap.item ? [trap.item] : [] } as never);
  const notes = document.createElement("textarea");
  Object.assign(notes, { name: name("trap.notes"), rows: 2, value: trap.notes ?? "", placeholder: label("notesHint") });
  trapSet.append(
    compactRow(label("dcs"), [label("findDC"), numberInput(name("trap.findDC"), trap.findDC)], [label("disarmDC"), numberInput(name("trap.disarmDC"), trap.disarmDC)],
      [label("resets"), checkInput(name("trap.resets"), trap.resets)]),
    foundry.applications.fields.createFormGroup({ label: label("item"), hint: label("itemHint"), input: item as unknown as HTMLElement }),
    foundry.applications.fields.createFormGroup({ label: label("notes"), input: notes, stacked: true } as never));
  const status = [trap.found?.length ? label("foundStatus", { count: String(trap.found.length) }) : "", trap.disarmed ? label("disarmedStatus") : ""].filter(Boolean);
  if (status.length) trapSet.append(statusLine(status.join(" · "), { label: label("reset"), onClick: () => set({ "trap.found": [], "trap.disarmed": false }) }));

  return {
    lock: { fieldset: lock, label: label("toggleLock"), on: num(data.lockDC) !== undefined || num(data.forceDC) !== undefined || !!data.key || !!data.spiked || !!data.broken },
    trap: { fieldset: trapSet, label: label("toggleTrap"), on: num(trap.findDC) !== undefined || num(trap.disarmDC) !== undefined || !!trap.item || !!trap.notes }
  };
}

export const locksApi = {
  register: registerLockable,
  rules: lockRules,
  clearTried: (prefix: string, target: InteractionTarget, actions?: readonly TriedAction[]) => updateLockable(prefix, target, clearTried(actions)),
  data: (prefix: string, target: unknown) => { const def = lockables.get(prefix); return def ? lockData(def, target) : undefined; },
  state: (prefix: string, target: InteractionTarget) => { const def = lockables.get(prefix); return def ? lockState(def, target) : undefined; },
  update: updateLockable,
  trigger: triggerTrap,
  configParts: lockConfigParts
};
