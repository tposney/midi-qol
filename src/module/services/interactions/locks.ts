import { unTimedExecuteAsGM } from "../../GMAction.js";
import { rollBy } from "../../lib/entries/activityActions.js";
import { getSpeaker } from "../../utils.js";
import { register, unregister } from "../../api/services.js";
import { registerInteraction, unregisterInteraction, type InteractionContext, type InteractionTarget, type InteractionTargetKind } from "./registry.js";
import type { SearchablesContributor } from "./search.js";

/*
 * M9 stage 1 (plan ~/Documents/midi-next-M9-world-interactions-plan-2026-11-29.md, 3d): locks and traps as one model
 * any lockable thing carries. Its data (lockDC: thieves' tools to pick it; forceDC: Athletics to force it, breaking the
 * lock; key: an item's identifier or name; trap: findDC, disarmDC, a save, damage, resets) lives at the holder's
 * `dataPath`; its state (open, closed, locked) is the holder's own (a door's ds) or `<dataPath>.state`. Each holder gets
 * the same interactions (`<prefix>.open/close/unlock/lock/pick/force/findTrap/disarm`), rolls, messages, config fields
 * and Search contributor (its armed traps). midi's doors are one holder (doors.ts); a module's chest another:
 *   MidiQOL.interactions.locks.register("my-module.chest", { kind: "my-module.chest", dataPath: "flags.my-module.chest",
 *     holds: doc => ..., all: scene => scene.tiles.filter(...) });
 * Opening an armed holder sets its trap off on the opener; so does failing a disarm by 5 or more.
 */

export interface Trap {
  findDC?: number; disarmDC?: number;
  save?: { ability?: string, dc?: number };
  damage?: { formula?: string, type?: string, half?: boolean };
  resets?: boolean;
  /** Dispositions that have found it */
  found?: number[];
  disarmed?: boolean;
  /** The GM's notes: whispered to the GM when it is found or goes off */
  notes?: string;
}
export type LockState = "open" | "closed" | "locked";
/** spiked: wedged shut (iron spikes); it won't open until forced, which pulls the spikes */
export interface LockData { lockDC?: number, forceDC?: number, key?: string, broken?: boolean, spiked?: boolean, state?: LockState, trap?: Trap }

export const LOCK_ACTIONS = ["open", "close", "unlock", "lock", "pick", "force", "findTrap", "disarm"] as const;
export type LockAction = typeof LOCK_ACTIONS[number];
type LockText = LockAction | "trapFound" | "trapLabel";

export interface LockableDefinition {
  /** The interaction target kind it is (registerTargetKind) */
  kind: InteractionTargetKind;
  /** Where its data is on the document ("flags.midi-qol.door") */
  dataPath: string;
  /** The document carrying the data when it isn't the placeable (a chest token's container item: dropped on the map,
   * the item brings its lock and trap); default the placeable */
  source?(target: InteractionTarget): foundry.abstract.Document.Any | undefined;
  /** Whether this document is one (a door, not a plain wall) */
  holds(doc: unknown): boolean;
  /** Its holders on a scene (Search finds their traps) */
  all(scene: Scene.Implementation): InteractionTarget[];
  /** Its own state (a door's ds); default `<dataPath>.state`, closed when unset */
  state?(target: InteractionTarget): LockState;
  /** The changes that put it in a state (a door's ds); default `<dataPath>.state` */
  stateChanges?(target: InteractionTarget, state: LockState): Record<string, unknown>;
  /** Top-level fields of its state a player's change may set through the GM ("ds"); its data path always may */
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
export function lockData(def: LockableDefinition, target: unknown): LockData {
  return (foundry.utils.getProperty(sourceOf(def, target) as object, def.dataPath) as LockData | undefined) ?? {};
}
export function lockState(def: LockableDefinition, target: InteractionTarget): LockState {
  return def.state?.(target) ?? lockData(def, target).state ?? "closed";
}
const stateChanges = (def: LockableDefinition, target: InteractionTarget, state: LockState) =>
  def.stateChanges?.(target, state) ?? { [`${def.dataPath}.state`]: state };

type Updatable = { isOwner: boolean, uuid: string, update(changes: object, options?: object): Promise<unknown> };
const isData = (def: LockableDefinition, key: string) => key === def.dataPath || key.startsWith(`${def.dataPath}.`);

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
  const own = Object.fromEntries(Object.entries(changes).filter(([key]) => fields.includes(key) || (source === target && isData(def, key))));
  const data = source === target ? {} : Object.fromEntries(Object.entries(changes).filter(([key]) => isData(def, key)));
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

/** The holder's trap goes off on the creature: its save, its damage (dnd5e's applyDamage), once unless it resets */
export async function triggerTrap(prefix: string, target: InteractionTarget, token: TokenDocument.Implementation | undefined) {
  const def = lockables.get(prefix);
  const trap = def && lockData(def, target).trap;
  if (!def || !trap || trap.disarmed) return;
  await whisperNotes(trap, "notesTriggered", token?.name ?? "");
  if (!trap.resets) await updateLockable(prefix, target, { [`${def.dataPath}.trap.disarmed`]: true });
  const actor = token?.actor;
  if (!actor) return;
  let saved = false;
  if (trap.save?.ability && trap.save.dc) saved = (await rollBy(actor, "save", { ability: trap.save.ability, dc: trap.save.dc } as never, {}, `${token.name}: ${say(lockKey("trap"))}`)) === true;
  let damage = 0;
  if (trap.damage?.formula) {
    const roll = await new Roll(trap.damage.formula).evaluate();
    await roll.toMessage({ speaker: getSpeaker(actor), flavor: say(lockKey("trapDamage"), { name: token.name ?? "" }) });
    damage = saved ? (trap.damage.half ? Math.floor((roll.total ?? 0) / 2) : 0) : roll.total ?? 0;
  }
  if (damage > 0) {
    const applied = [{ value: damage, type: trap.damage?.type || "piercing" }];
    if (actor.isOwner) await (actor as unknown as { applyDamage(d: object[]): Promise<unknown> }).applyDamage(applied);
    else await unTimedExecuteAsGM("applyDamageToActor", { actorUuid: actor.uuid, damages: applied });
  }
  if (!trap.damage?.formula) await ChatMessage.create({ speaker: getSpeaker(actor), content: `<p>${say(lockKey("trapTriggered"), { name: token.name ?? "" })}</p>` });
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
  await updateLockable(prefix, target, { [`${def.dataPath}.trap.found`]: [...new Set([...(trap?.found ?? []), finder.disposition])] });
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
    registerInteraction(`${prefix}.${id}`, {
      label: textKey(def, id), icon: ICONS[id], targets: def.kind, range: 5, priority: base - LOCK_ACTIONS.indexOf(id), ...definition,
      relevant: c => enabledFor(def) && def.holds(c.target) && definition.relevant(c)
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
    run: c => update(c, stateChanges(def, c.target!, "locked")) });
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
      await open(c, { ...(state(c) === "locked" ? { [`${def.dataPath}.broken`]: true } : {}), ...(data(c).spiked ? { [`${def.dataPath}.spiked`]: false } : {}) });
    } });
  action("findTrap", { cost: { action: 1 },
    relevant: c => armed(c) && !found(c) && num(trap(c)?.findDC) !== undefined,
    run: async c => {
      const dc = trap(c)!.findDC!;
      const skills = (c.subject.actor?.system as { skills?: Record<string, { total?: number }> }).skills ?? {};
      const best = (skills.inv?.total ?? 0) > (skills.prc?.total ?? 0) ? "inv" : "prc";
      const roll = thievesTools(c.subject.actor) && c.options.useTools ? await tools(c, dc) : await skill(c, best, dc);
      if (!roll) return false;
      if ((roll.total ?? 0) < dc) return;
      await markFound(prefix, def, c.target!, c.subject);
      await ChatMessage.create({ speaker: getSpeaker(c.subject.actor!), content: `<p>${say(textKey(def, "trapFound"), { name: c.subject.name ?? "" })}</p>`,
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
      if (total >= dc) await update(c, { [`${def.dataPath}.trap.disarmed`]: true });
      else if (total <= dc - 5) await triggerTrap(prefix, c.target!, c.subject);
    } });
  register("searchables", `${prefix}.traps`, trapsContributor(prefix, def), { label: `${prefix}: traps` });
  return () => {
    lockables.delete(prefix);
    for (const id of ids) unregisterInteraction(id);
    unregister("searchables", `${prefix}.traps`);
  };
}

/** The lock and trap fields of a holder's config (a fieldset), saved with its form; `data-midi-lock` is the prefix */
export function lockFieldset(prefix: string, target: unknown): HTMLFieldSetElement | undefined {
  const def = lockables.get(prefix);
  if (!def) return undefined;
  const data = lockData(def, target);
  const name = (path: string) => `${def.dataPath}.${path}`;
  const label = (key: string) => say(lockKey(`Field.${key}`));
  const row = (key: string, input: string) => `<div class="form-group"><label>${label(key)}</label><div class="form-fields">${input}</div></div>`;
  const numberRow = (path: string, key: string, value: unknown) => row(key, `<input type="number" name="${name(path)}" value="${num(value) ?? ""}" min="0" step="1">`);
  const textRow = (path: string, key: string, value: unknown) => row(key, `<input type="text" name="${name(path)}" value="${foundry.utils.escapeHTML(String(value ?? ""))}">`);
  const checkRow = (path: string, key: string, value: unknown) => row(key, `<input type="checkbox" name="${name(path)}" ${value ? "checked" : ""}>`);
  const notesRow = (path: string, key: string, value: unknown) => `<div class="form-group stacked"><label>${label(key)}</label><textarea name="${name(path)}" rows="2">${foundry.utils.escapeHTML(String(value ?? ""))}</textarea></div>`;
  const dnd5e = (CONFIG as unknown as { DND5E: { abilities: Record<string, { label: string }>, damageTypes: Record<string, { label: string }> } }).DND5E;
  const select = (path: string, key: string, value: unknown, options: Record<string, { label: string }>) =>
    row(key, `<select name="${name(path)}"><option value=""></option>${Object.entries(options).map(([id, o]) => `<option value="${id}" ${id === value ? "selected" : ""}>${o.label}</option>`).join("")}</select>`);
  const trap = data.trap ?? {};
  const fieldset = document.createElement("fieldset");
  fieldset.dataset.midiLock = prefix;
  fieldset.innerHTML = `<legend>${label("legend")}</legend>
    ${numberRow("lockDC", "lockDC", data.lockDC)}${numberRow("forceDC", "forceDC", data.forceDC)}${textRow("key", "key", data.key)}${checkRow("spiked", "spiked", data.spiked)}
    ${numberRow("trap.findDC", "findDC", trap.findDC)}${numberRow("trap.disarmDC", "disarmDC", trap.disarmDC)}
    ${select("trap.save.ability", "saveAbility", trap.save?.ability, dnd5e.abilities)}${numberRow("trap.save.dc", "saveDC", trap.save?.dc)}
    ${textRow("trap.damage.formula", "damage", trap.damage?.formula)}${select("trap.damage.type", "damageType", trap.damage?.type, dnd5e.damageTypes)}
    ${checkRow("trap.damage.half", "half", trap.damage?.half)}${checkRow("trap.resets", "resets", trap.resets)}${checkRow("trap.disarmed", "disarmed", trap.disarmed)}
    ${notesRow("trap.notes", "notes", trap.notes)}`;
  return fieldset;
}

export const locksApi = {
  register: registerLockable,
  data: (prefix: string, target: unknown) => { const def = lockables.get(prefix); return def ? lockData(def, target) : undefined; },
  state: (prefix: string, target: InteractionTarget) => { const def = lockables.get(prefix); return def ? lockState(def, target) : undefined; },
  update: updateLockable,
  trigger: triggerTrap,
  fieldset: lockFieldset
};
