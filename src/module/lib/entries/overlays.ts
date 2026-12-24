import { MODULE_ID } from "../../../midi-qol.js";
import { automatedBy, byPriority, identifierLookups, identifierMatchable, isNarrowed, onAliasesChanged, ruleIdentifiers, declareSourcePriority, defaultSourcePriority, registerRule, ruleFor, ruleFromOverlay, ruleSources, scopeFits, scopeMisfits, missingActivities, overlayScope, standing, RULE_SOURCES_SETTING, sourceOn, sourcePriority, forgetStoredSources, storedSources, type OverlayChange, type OverlayFlag, type SourceChoice, type OverlayRemoval } from "./rules.js";
import type { Entry } from "./types.js";
import { invalidateEntryHomes } from "./engine.js";
import { activityEntries, ENTRIES_PATH } from "./homes.js";
import { mergeOverlay, removalMatches, removalsOf } from "./overlayMerge.js";
import { registerCreatureSettings, type CreatureSettings } from "./config.js";

/*
 * An overlay's data part, stored. An overlay's effect or activity that the base item has (by name; an activity by
 * type and name) only adds entries (the rule); one the base lacks is added to the item once, depending on a marker
 * enchantment on the item that records the overlay and its version: visible among the item's enchantments, and
 * deleting it removes what it added (dnd5e's dependents). A new overlay version replaces the added part. The active
 * GM adds it when the item is created, when a world overlay is made or changed, and at ready for the world's actors.
 *
 * Changed fields: the overlay's `changes` (fields of the item or of an activity the base has) are the marker's own
 * changes. The marker is an applied enchantment (transfer, on the item), so dnd5e applies them as it prepares the
 * item; nothing of the item's own data is written, and disabling or deleting the marker undoes them.
 *
 * On or off: the world setting Overlay items and its source's own switch (lib/entries/rules.ts: sources), which an
 * item's overlayMode (Default / Enable / Disable, on its sheet) overrides. An item overlays don't apply to has no
 * overlay rule, and its marker is suppressed (overlayMarkerOff: dnd5e then leaves out its changes and what it added).
 * Nothing is written to switch one: the settings are read as the item is prepared.
 */

export type OverlayMode = "default" | "enable" | "disable";

export function overlayModeOf(item: Item.Implementation): OverlayMode {
  const mode = item.getFlag(MODULE_ID, "overlayMode");
  return mode === "enable" || mode === "disable" ? mode : "default";
}

let overlaysSetting: boolean | undefined;
/** The world setting (on unless turned off), read once (as storedSources); forgetOverlaysOn: the setting changed */
export function overlaysOn(): boolean {
  if (overlaysSetting !== undefined) return overlaysSetting;
  if (!game.settings) return true;
  try { return overlaysSetting = game.settings.get(MODULE_ID, "OverlayItems") !== false; }
  catch { return true; }
}
export function forgetOverlaysOn(): void { overlaysSetting = undefined; }

/** Whether overlays (a source's, when given) apply to the item: its own mode, else the world setting and the source's switch */
export function overlaysApply(item: Item.Implementation, source?: string): boolean {
  const mode = overlayModeOf(item);
  return mode === "enable" || (mode === "default" && overlaysOn() && (source === undefined || sourceOn(source)));
}

interface OverlaySource { source: string, item: Item.Implementation }

const overlaysByIdentifier = new Map<string, OverlaySource[]>();

/** The rules registered for an identifier's overlays, in the overlays' order */
const ruleOffs = new Map<string, (() => void)[]>();

/**
 * An identifier's overlays as rules, registered again in their order whenever the list changes: a source's later
 * overlay of the same scope stands in for its earlier one (the registry keeps one rule per source and scope), and the
 * earlier one is back when the later goes.
 */
function syncRules(identifier: string) {
  for (const off of ruleOffs.get(identifier) ?? []) off();
  const offs: (() => void)[] = [];
  for (const { source, item } of overlaysByIdentifier.get(identifier) ?? []) {
    const rule = ruleFromOverlay(item);
    if (rule) offs.push(registerRule(source, rule, { appliesTo: target => overlaysApply(target, source) }));
  }
  if (offs.length) ruleOffs.set(identifier, offs);
  else ruleOffs.delete(identifier);
}

/**
 * An overlay item as a rule, and its data part kept for the items it overlays
 * @param item the overlay item (its `flags.midi-qol.overlay` names the identifier); registering it again replaces its earlier registration
 * @param source who provides it: "world", or a module's id
 */
export function registerOverlay(item: Item.Implementation, source: string): (() => void) | undefined {
  const rule = ruleFromOverlay(item);
  if (!rule) return undefined;
  const list = overlaysByIdentifier.get(rule.identifier) ?? [];
  const entry = { source, item };
  // Kept in their sources' priority order: the last is the one that stands (overlayFor, and the rules registry's)
  overlaysByIdentifier.set(rule.identifier, byPriority([...list.filter(o => o.item.uuid !== item.uuid), entry]));
  syncRules(rule.identifier);
  const unregister = () => {
    const rest = (overlaysByIdentifier.get(rule.identifier) ?? []).filter(o => o !== entry);
    if (rest.length) overlaysByIdentifier.set(rule.identifier, rest);
    else overlaysByIdentifier.delete(rule.identifier);
    syncRules(rule.identifier);
    if (item.uuid && registeredByUuid.get(item.uuid) === unregister) registeredByUuid.delete(item.uuid);
  };
  if (item.uuid) {
    registeredByUuid.get(item.uuid)?.();
    registeredByUuid.set(item.uuid, unregister);
  }
  return unregister;
}

/** Each registered overlay item's unregister: a deleted world overlay stops applying */
const registeredByUuid = new Map<string, () => void>();

/** `removed`: the ids, on this item, of the base's activities and effects the overlay takes away */
type OverlayMarker = { overlay: string, version: string, removed?: { activities?: string[], effects?: string[] } };

/** Where an activity the overlay takes away is hidden: a level no creature reaches (dnd5e's own visibility, so dnd5e hides it everywhere) */
const REMOVED_ACTIVITY_LEVEL = "9999";

const markerOf = (effect: { getFlag(scope: string, key: string): unknown }) => {
  const flag = effect.getFlag(MODULE_ID, "overlayPart");
  return flag && typeof flag === "object" ? flag as OverlayMarker : undefined;
};

/**
 * Whether an effect (or enchantment) of an item is one its overlay takes away: the item's marker, while it acts, names
 * it. dnd5e's isSuppressed asks (patching.ts), so it is suppressed, not deleted: the overlay off, it is back.
 */
export function removedByOverlay(effect: ActiveEffect.Implementation): boolean {
  const item = effect.parent;
  if (!(item instanceof Item) || !effect.id) return false;
  for (const other of item.effects) {
    if (other !== effect && markerOf(other)?.removed?.effects?.includes(effect.id) && markerActs(other, item)) return true;
  }
  return false;
}

/** Whether an item's marker acts: not disabled, its overlay allowed to act on the item. Never by the marker's isSuppressed, which asks here. */
const markerActs = (marker: ActiveEffect.Implementation, item: Item.Implementation) => !marker.disabled && overlayStands(item);

/**
 * Whether an effect is an item's marker whose overlay may not act on the item (overlays off for it, or other automation
 * on it). dnd5e's isSuppressed asks (patching.ts): a suppressed marker's changes and what it added are left out, with
 * nothing written to the item.
 */
export function overlayMarkerOff(effect: ActiveEffect.Implementation): boolean {
  const item = effect.parent;
  return item instanceof Item && !!markerOf(effect) && !overlayStands(item);
}

/** The ids of an item's activities and effects its overlay takes away (while its marker acts) */
export function overlayRemovedParts(item: Item.Implementation): { activities: Set<string>, effects: Set<string> } {
  const removed = { activities: new Set<string>(), effects: new Set<string>() };
  for (const effect of item.effects) {
    const marker = markerOf(effect);
    if (!marker || !markerActs(effect, item)) continue;
    for (const id of marker.removed?.activities ?? []) removed.activities.add(id);
    for (const id of marker.removed?.effects ?? []) removed.effects.add(id);
  }
  return removed;
}

/** The item's own activities and effects (not an overlay's parts or marker) that the removals name */
function partsToRemove(item: Item.Implementation, removes: readonly OverlayRemoval[]) {
  if (!removes.length) return { activities: [] as string[], effects: [] as string[] };
  const activities = [...((item.system as { activities?: Iterable<{ id: string, type?: string, name?: string, flags?: unknown }> }).activities ?? [])]
    .filter(a => !isOverlayPart(a.flags) && removes.some(r => removalMatches(r, "activity", a))).map(a => a.id);
  const effects = item.effects.contents.filter(e => !isOverlayPart(e.flags) && removes.some(r => removalMatches(r, "effect", e))).map(e => e.id!);
  return { activities, effects };
}

function versionOf(overlay: Item.Implementation): string {
  return String(overlay.getFlag(MODULE_ID, "overlay")?.version ?? overlay._stats?.modifiedTime ?? "1");
}

/** The overlay item that matches the item (whether or not overlays apply to it) */
export function overlayItemFor(item: Item.Implementation): Item.Implementation | undefined {
  return overlayFor(item)?.item;
}

function overlayFor(item: Item.Implementation): OverlaySource | undefined {
  const flagOf = (o: OverlaySource) => overlayScope(o.item);
  const narrowed = (o: OverlaySource) => isNarrowed(flagOf(o));
  // Under its own identifier first, then the one it is an alias of
  for (const identifier of ruleIdentifiers(item)) {
    const matching = overlaysByIdentifier.get(identifier)?.filter(o => identifierMatchable(identifier, flagOf(o)) && scopeFits(flagOf(o), item)) ?? [];
    // Of the sources that are on for the item; with none, the highest all the same (the overlay it would have)
    const found = standing(matching.filter(o => overlaysApply(item, o.source)), narrowed) ?? standing(matching, narrowed);
    if (found) return found;
  }
  return undefined;
}

/**
 * The overlays that are for the item (identifier, ruleset, type, ids) but change an activity it lacks: an item built
 * another way than the one the overlay was written for (an older copy of it), which no overlay is applied to
 */
export function overlayMisfits(item: Item.Implementation): { overlay: Item.Implementation, source: string, missing: string[] }[] {
  return ruleIdentifiers(item).flatMap(identifier => (overlaysByIdentifier.get(identifier) ?? [])
    .filter(o => identifierMatchable(identifier, overlayScope(o.item)) && scopeMisfits(overlayScope(o.item), item))
    .map(o => ({ overlay: o.item, source: o.source, missing: missingActivities(overlayScope(o.item), item) })));
}

/** The items an unlinked token's stored delta adds, changes or deletes (a deleted one is only its id and a tombstone) */
function deltaItems(token: TokenDocument.Implementation): { _id: string, system?: { identifier?: unknown } }[] {
  const delta: unknown = token._source.delta;
  const stored: unknown = delta && typeof delta === "object" && "items" in delta ? delta.items : undefined;
  return Array.isArray(stored) ? (stored as { _id?: unknown, system?: { identifier?: unknown } }[]).filter((data): data is { _id: string, system?: { identifier?: unknown } } => typeof data._id === "string") : [];
}

/**
 * How many items in the world the overlay acts on now (actors' items, and unlinked tokens' on any scene). A token's
 * items are its actor's, less those its delta changes or deletes, plus those its delta holds. Only a token whose delta
 * holds an item of an identifier the overlay is looked up under is built (token.actor), for that item: building one
 * costs ~20 ms, and the stored identifier is the built item's.
 */
export function overlayReach(overlay: Item.Implementation): number {
  const reached = (item: Item.Implementation | undefined) => !!item && overlayItemFor(item) === overlay && overlayStands(item);
  const lookups = new Set([...overlaysByIdentifier].filter(([, list]) => list.some(o => o.item === overlay)).map(([identifier]) => identifier));
  const mayReach = (data: { system?: { identifier?: unknown } }) => {
    const identifier = data.system?.identifier;
    return typeof identifier === "string" && identifierLookups(identifier).some(id => lookups.has(id));
  };
  const byActor = new Map<string, Set<string>>();
  let count = 0;
  for (const actor of game.actors ?? []) {
    const ids = new Set(actor.items.filter(item => reached(item)).map(item => item.id ?? ""));
    if (actor.id) byActor.set(actor.id, ids);
    count += ids.size;
  }
  for (const scene of game.scenes ?? []) {
    for (const token of scene.tokens) {
      const base = !token.actorLink && token.actorId ? byActor.get(token.actorId) : undefined;
      if (!base) continue;
      const changed = deltaItems(token);
      count += base.size - changed.filter(data => base.has(data._id)).length;
      for (const data of changed) if (mayReach(data) && reached(token.actor?.items.get(data._id))) count++;
    }
  }
  return count;
}

/** Whether an overlay may act on the item: overlays on for it, and nothing else automating it */
function overlayStands(item: Item.Implementation): boolean {
  return overlaysApply(item, overlayFor(item)?.source) && !automatedBy(item);
}

/** An item update that may give or take the item's other automation (CPR's, CAT's, a macro, its own entries) */
function touchesAutomation(change: unknown): boolean {
  const flags = (change as { flags?: Record<string, Record<string, unknown> | null | undefined> } | undefined)?.flags ?? {};
  if (Object.keys(flags).some(key => ["chris-premades", "cat", "dae"].includes(key.replace(/^-=/, "")))) return true;
  return Object.keys(flags[MODULE_ID] ?? {}).some(key => ["entries", "onUseMacroName"].includes(key.replace(/^-=/, "")));
}

/**
 * An item update that may change which overlay fits it: the item replaced whole (CAT's medkit applying or removing an
 * automation sends `recursive: false`, with no automation flag to see in the change), its identifier or ruleset
 * changed, or an activity added or removed
 */
function changesMatch(change: unknown, options: { recursive?: boolean } | undefined): boolean {
  if (options?.recursive === false) return true;
  const system = (change as { system?: { identifier?: unknown, source?: { rules?: unknown }, activities?: Record<string, unknown> } } | undefined)?.system;
  if (!system) return false;
  if (system.identifier !== undefined || system.source?.rules !== undefined) return true;
  // An activity's own edits (uses spent) don't count: one deleted, or one created whole (it comes with its type)
  return Object.entries(system.activities ?? {}).some(([key, value]) => key.startsWith("-=") || !!(value as { type?: unknown } | null)?.type);
}

/**
 * What the overlay has that the item lacks: effects (by name) and activities (by type and name). A base part the
 * overlay removes doesn't count, so the overlay's part of that name replaces it.
 */
function missingParts(overlay: Item.Implementation, item: Item.Implementation, withoutParts = false) {
  const removes = removalsOf(overlay.getFlag(MODULE_ID, "overlay"));
  // `withoutParts`: as the item would be without the parts an overlay added (a new version worked out over the old one's)
  const counted = (part: { flags?: unknown }) => !withoutParts || !isAddedPart(part.flags);
  const kept = (kind: "activity" | "effect", part: { type?: string, name?: string | null, flags?: unknown }) =>
    counted(part) && (isOverlayPart(part.flags) || !removes.some(r => removalMatches(r, kind, part)));
  const allActivities = [...((item.system as { activities?: Iterable<{ id: string, type?: string, name?: string, flags?: unknown }> }).activities ?? [])];
  const itemActivities = allActivities.filter(a => kept("activity", a));
  const itemEffects = item.effects.contents.filter(e => kept("effect", e));
  const overlayActivities = [...((overlay.system as { activities?: Iterable<{ id: string, type?: string, name?: string, flags?: unknown, toObject(): Record<string, unknown> }> }).activities ?? [])];
  // A part carried in a base part's place (overlayReplaces): added unless the item has it already, never matched by name
  const replaces = (flags: unknown) => (flags as Record<string, { overlayReplaces?: unknown } | undefined> | undefined)?.[MODULE_ID]?.overlayReplaces;
  const hasEffect = (id: string) => item.effects.contents.some(e => e.id === id && counted(e));
  const hasActivity = (id: string) => allActivities.some(a => a.id === id && counted(a));
  // An effect flagged overlayRole only says what the base's effect with its id does: never added (Swallow's, named per creature)
  const effects = overlay.effects.contents.filter(e => !e.getFlag(MODULE_ID, "overlayRole")
    && (replaces(e.flags) ? !hasEffect(e.id ?? "") : !itemEffects.some(own => own.id === e.id)));
  const activities = overlayActivities.filter(a => replaces(a.flags)
    ? !hasActivity(a.id)
    : !itemActivities.some(own => own.type === a.type && own.name === a.name));
  return { effects, activities };
}

/** A part an overlay added to the item (an effect or activity flagged overlayPart: true, not its marker) */
const isAddedPart = (flags: unknown) => (flags as Record<string, { overlayPart?: unknown } | undefined> | undefined)?.[MODULE_ID]?.overlayPart === true;

/** Whether the item is still on its actor (a check queued behind another for an item deleted meanwhile has nothing to do) */
/*
 * CAT's Mass Apply: an item an overlay automates is CAT's "Ignore item" (flags.cat.ignoreItem), so Mass Apply leaves
 * it alone, while applying an automation to that item from CAT's medkit still works (the overlay then stands down).
 * overlayGuard is midi's part: "set" (midi ticked it, and unticks it when the overlay no longer stands or the world
 * setting is off) or "declined" (the user unticked it: midi doesn't tick it again). A tick of the user's own is theirs.
 */
type CatGuard = "set" | "declined";
const catGuardOn = () => {
  try { return !!game.modules?.get("cat")?.active && game.settings?.get(MODULE_ID, "OverlayCatGuard") !== false; }
  catch { return false; }
};

/** Items this client is deleting (a request in flight): the guard leaves them alone */
const deleting = new Set<string>();

/** The item's CAT guard flags as they should now be, as an update of its flags; none: they are right */
function catGuardFlags(item: Item.Implementation): NonNullable<Item.UpdateData["flags"]> | undefined {
  const guard: CatGuard | undefined = item.getFlag(MODULE_ID, "overlayGuard");
  const ignored = !!item.getFlag("cat", "ignoreItem");
  const stands = overlayStands(item) && !!overlayFor(item);
  const gone = () => new foundry.data.operators.ForcedDeletion();
  if (stands && catGuardOn()) return !guard && !ignored ? { cat: { ignoreItem: true }, [MODULE_ID]: { overlayGuard: "set" } } : undefined;
  // The world setting off: midi's tick goes, the user's own choices stay; no overlay: nothing of midi's stays.
  // Recorded and unticked in one update, so the untick check (updateItem) never reads it as the user's.
  if (guard === "set") return { ...(ignored ? { cat: { ignoreItem: gone() } } : {}), [MODULE_ID]: { overlayGuard: gone() } };
  if (guard === "declined" && !stands) return { [MODULE_ID]: { overlayGuard: gone() } };
  return undefined;
}

type ItemUpkeep = Item.UpdateData & { _id: string };

/**
 * What midi keeps right on the item itself, as one update of it: its CAT guard flags, and a marker left disabled
 * enabled (an earlier version switched overlays off by disabling markers)
 */
function itemUpkeep(item: Item.Implementation): ItemUpkeep | undefined {
  const flags = catGuardFlags(item);
  const effects = item.effects.contents.filter(e => e.disabled && markerOf(e)).map(e => ({ _id: e.id!, disabled: false }));
  if (!flags && !effects.length) return undefined;
  return { _id: item.id!, ...(flags ? { flags } : {}), ...(effects.length ? { effects } : {}) };
}

/** An actor's items' upkeep in one request. An item deleted meanwhile (a cleanup, a replaced item) is left alone; any other failure is reported */
async function writeUpkeep(actor: Actor.Implementation, updates: ItemUpkeep[]): Promise<void> {
  const held = () => updates.filter(u => actor.items.has(u._id) && !deleting.has(actor.items.get(u._id)?.uuid ?? ""));
  const now = held();
  if (!now.length) return;
  try { await actor.updateEmbeddedDocuments("Item", now); }
  catch (err) { if (held().length === now.length) throw err; }
}

const stillHeld = (item: Item.Implementation) => item.parent instanceof Actor && item.parent.items.get(item.id!) === item;

const overlayChecks = new Map<string, Promise<boolean>>();
/**
 * Add (or replace, for a new version) the data part of the overlay matching the item, if it lacks anything. One check
 * at a time per item: settings changes and item updates each start one, and two at once would both change its marker.
 * @param item an actor's item; one not on an actor is left alone
 * @param upkeep given: what is to be kept on the item itself (itemUpkeep) is added to it, for its actor's one write
 */
export function applyOverlayData(item: Item.Implementation, upkeep?: ItemUpkeep[]): Promise<boolean> {
  const key = item.uuid ?? "";
  const check = (overlayChecks.get(key) ?? Promise.resolve(false)).catch(() => false)
    .then(async () => {
      if (!stillHeld(item)) return false;
      // An item deleted while its overlay was being added: nothing left to change
      const changed = await applyOverlayDataNow(item).catch((err: unknown) => { if (stillHeld(item)) throw err; return false; });
      const update = stillHeld(item) ? itemUpkeep(item) : undefined;
      // One of an actor's items being checked together: written with the others'
      if (update && upkeep) upkeep.push(update);
      else if (update && item.parent instanceof Actor) await writeUpkeep(item.parent, [update]);
      return changed;
    });
  overlayChecks.set(key, check);
  void check.finally(() => { if (overlayChecks.get(key) === check) overlayChecks.delete(key); }).catch(() => undefined);
  return check;
}

/** A write in a batch of them (foundry.documents.modifyBatch) */
type OverlayWrite = { action: "create" | "update" | "delete", documentName: "ActiveEffect" | "Item", parent: Item.Implementation | Actor.Implementation,
  data?: object[], updates?: object[], ids?: string[], keepId?: boolean, recursive?: boolean };

/** Writes made as one request: all applied, or none */
const writeBatch = (writes: OverlayWrite[]) => foundry.documents.modifyBatch(writes as unknown as Parameters<typeof foundry.documents.modifyBatch>[0]);

/** An effect's data as an update that replaces it whole: its objects not merged into what it had */
const wholeUpdate = (data: Record<string, unknown>) => Object.fromEntries(Object.entries(data).map(([key, value]) =>
  [key, key !== "_id" && value && typeof value === "object" && !Array.isArray(value) ? new foundry.data.operators.ForcedReplacement(value) : value]));

/**
 * An actor's items' writes with every update in one: each item's own update, its effects' updates nested in it. Each
 * operation of a batch is applied (and the actor prepared again) on its own, so one update is one preparation, not one
 * per item. Creations and deletions (a first application, a part dropped) stay their own operations, before it.
 */
function oneUpdatePerActor(actor: Actor.Implementation, writes: OverlayWrite[]): OverlayWrite[] {
  const byItem = new Map<string, Record<string, unknown>>();
  const entry = (id: string) => { let update = byItem.get(id); if (!update) byItem.set(id, update = { _id: id }); return update; };
  const others: OverlayWrite[] = [];
  for (const write of writes) {
    if (write.action === "update" && write.documentName === "ActiveEffect") {
      const update = entry((write.parent as Item.Implementation).id!);
      const effects = (update.effects ??= []) as Record<string, unknown>[];
      for (const effect of (write.updates ?? []) as Record<string, unknown>[])
        effects.push(write.recursive === false ? wholeUpdate(effect) : foundry.utils.expandObject(effect) as Record<string, unknown>);
    } else if (write.action === "update" && write.documentName === "Item") {
      for (const update of (write.updates ?? []) as Record<string, unknown>[]) Object.assign(entry(String(update._id)), update);
    } else others.push(write);
  }
  return byItem.size ? [...others, { action: "update", documentName: "Item", parent: actor, updates: [...byItem.values()] }] : others;
}

/**
 * The item's overlay data part brought to its overlay's version, as writes for one batch: the marker updated in place
 * (or created with an id chosen here), the parts it keeps replaced whole, new ones created, dropped ones deleted. The
 * marker is never deleted, so dnd5e deletes none of its dependents and nothing waits for them. "unbatched": a stale
 * marker (another overlay's) or no overlay any more, done by deleting markers (applyOverlayDataUnbatched)
 */
function overlayWrites(item: Item.Implementation): OverlayWrite[] | "unbatched" {
  const actor = item.parent;
  if (!(actor instanceof Actor)) return [];
  const markers = item.effects.contents.filter(e => typeof e.getFlag(MODULE_ID, "overlayPart") === "object");
  // Overlays off for the item, or it has since got other automation: its marker stays, suppressed (overlayMarkerOff)
  if (!overlayStands(item)) return [];
  const found = overlayFor(item);
  if (!found) return markers.length ? "unbatched" : [];
  const isFound = (e: ActiveEffect.Implementation) => (e.getFlag(MODULE_ID, "overlayPart") as OverlayMarker | undefined)?.overlay === found.item.uuid;
  if (markers.some(e => !isFound(e))) return "unbatched";
  const version = versionOf(found.item);
  const current = markers.find(isFound);
  if (current && (current.getFlag(MODULE_ID, "overlayPart") as OverlayMarker).version === version) return [];
  // What the version adds, worked out as if the old version's parts were gone
  const { effects, activities } = missingParts(found.item, item, true);
  const changes = (found.item.getFlag(MODULE_ID, "overlay")?.changes ?? []).filter(c => typeof c?.key === "string");
  // What it takes away: its activities hidden by the marker's changes, its effects suppressed while the marker names them
  const removed = partsToRemove(item, removalsOf(found.item.getFlag(MODULE_ID, "overlay")));
  if (!effects.length && !activities.length && !changes.length && !removed.activities.length && !removed.effects.length)
    return current ? [{ action: "delete", documentName: "ActiveEffect", parent: item, ids: [current.id!] }] : [];
  const hides = removed.activities.map(id => ({ key: `system.activities.${id}.visibility.level.min`, value: REMOVED_ACTIVITY_LEVEL, type: "override" }));
  const markerChanges = [...changes, ...hides].map(c => ({ key: c.key, value: String(c.value), type: c.type ?? "override", priority: 50 }));
  const marking: OverlayMarker = { overlay: found.item.uuid!, version, ...(removed.activities.length || removed.effects.length ? { removed } : {}) };
  const markerId = current?.id ?? foundry.utils.randomID();
  const writes: OverlayWrite[] = [current
    ? { action: "update", documentName: "ActiveEffect", parent: item, updates: [{ _id: markerId, name: found.item.name ?? "midi overlay", img: found.item.img ?? "icons/svg/aura.svg",
      "system.changes": markerChanges, [`flags.${MODULE_ID}.overlayPart`]: new foundry.data.operators.ForcedReplacement(marking) }] }
    : { action: "create", documentName: "ActiveEffect", parent: item, keepId: true, data: [{ _id: markerId, name: found.item.name ?? "midi overlay",
      img: found.item.img ?? "icons/svg/aura.svg", type: "enchantment", transfer: true, system: { changes: markerChanges }, flags: { [MODULE_ID]: { overlayPart: marking } } }] }];
  // By id, as dnd5e's riders name their enchantment: dnd5e's dependentOrigin looks it up among the item's effects, so
  // a marker that doesn't act (suppressed, disabled) suppresses what it added; deleting it deletes them (the dependents registry resolves the id)
  const part = foundry.utils.expandObject({ [`flags.${MODULE_ID}.overlayPart`]: true, "flags.dnd5e.dependentOn": markerId });
  // Parts keep their overlay's ids (keepId): the old version's part with an id is the new version's with it
  const oldEffects = item.effects.contents.filter(e => isAddedPart(e.flags));
  const effectData = effects.map(e => foundry.utils.mergeObject(e.toObject(), part) as Record<string, unknown> & { _id?: string });
  const keptEffects = effectData.filter(d => oldEffects.some(o => o.id === d._id)).map(({ _stats, ...d }) => d);
  const newEffects = effectData.filter(d => !oldEffects.some(o => o.id === d._id));
  const droppedEffects = oldEffects.filter(o => !effectData.some(d => d._id === o.id)).map(o => o.id!);
  if (keptEffects.length) writes.push({ action: "update", documentName: "ActiveEffect", parent: item, updates: keptEffects, recursive: false });
  if (newEffects.length) writes.push({ action: "create", documentName: "ActiveEffect", parent: item, data: newEffects, keepId: true });
  if (droppedEffects.length) writes.push({ action: "delete", documentName: "ActiveEffect", parent: item, ids: droppedEffects });
  const oldActivities = [...((item.system as { activities?: Iterable<{ id: string, flags?: unknown }> }).activities ?? [])].filter(a => isAddedPart(a.flags)).map(a => a.id);
  const update: Record<string, unknown> = {};
  for (const activity of activities) {
    const id = (activity as unknown as { id: string }).id;
    const data = foundry.utils.mergeObject(activity.toObject(), part);
    // Without its entries: the overlay's rule gives them to the activity (by type and name), or they would run twice
    delete ((data as { flags?: Record<string, Record<string, unknown> | undefined> }).flags?.[MODULE_ID] ?? {}).entries;
    update[`system.activities.${id}`] = oldActivities.includes(id) ? new foundry.data.operators.ForcedReplacement(data) : data;
  }
  for (const id of oldActivities) if (!activities.some(a => (a as unknown as { id: string }).id === id)) update[`system.activities.${id}`] = new foundry.data.operators.ForcedDeletion();
  if (Object.keys(update).length) writes.push({ action: "update", documentName: "Item", parent: actor, updates: [{ _id: item.id, ...update }] });
  return writes;
}

async function applyOverlayDataNow(item: Item.Implementation): Promise<boolean> {
  const writes = overlayWrites(item);
  if (writes === "unbatched") return applyOverlayDataUnbatched(item);
  if (!writes.length) return false;
  await writeBatch(writes);
  return true;
}

/** The overlay applied write by write: markers deleted (their parts with them, by dnd5e) before a new one is made */
async function applyOverlayDataUnbatched(item: Item.Implementation): Promise<boolean> {
  if (!(item.parent instanceof Actor)) return false;
  const markers = item.effects.contents.filter(e => typeof e.getFlag(MODULE_ID, "overlayPart") === "object");
  // Overlays off for the item, or it has since got other automation: its marker stays, suppressed (overlayMarkerOff)
  if (!overlayStands(item)) return false;
  const found = overlayFor(item);
  // No overlay fits the item any more (one since narrowed to other activities, or gone): its marker goes, with what it added
  if (!found) {
    if (!markers.length) return false;
    // dnd5e deletes the marker's dependents (what it added) after the delete resolves
    await item.deleteEmbeddedDocuments("ActiveEffect", markers.map(e => e.id!));
    const partsLeft = () => item.effects.some(e => (e.getFlag(MODULE_ID, "overlayPart") as unknown) === true);
    for (let i = 0; i < 40 && partsLeft(); i++) await new Promise(resolve => setTimeout(resolve, 50));
    return true;
  }
  const version = versionOf(found.item);
  const isFound = (e: ActiveEffect.Implementation) => (e.getFlag(MODULE_ID, "overlayPart") as OverlayMarker | undefined)?.overlay === found.item.uuid;
  // Another overlay's marker (an overlay since replaced or moved to another pack): gone, with what it added
  const stale = markers.filter(e => !isFound(e)).map(e => e.id!);
  if (stale.length) {
    await item.deleteEmbeddedDocuments("ActiveEffect", stale);
    for (let i = 0; i < 40 && item.effects.some(e => (e.getFlag(MODULE_ID, "overlayPart") as unknown) === true && stale.includes(String(e.getFlag("dnd5e", "dependentOn")))); i++)
      await new Promise(resolve => setTimeout(resolve, 50));
  }
  const current = markers.find(isFound);
  if (current && (current.getFlag(MODULE_ID, "overlayPart") as OverlayMarker).version === version) return false;
  if (current) {
    // dnd5e deletes the marker's dependents after the delete resolves: what the old version added must be gone before
    // the new version's parts are worked out (they would be found present, then go)
    type Part = { flags?: unknown };
    const partsLeft = () => item.effects.some(e => (e.getFlag(MODULE_ID, "overlayPart") as unknown) === true)
      || [...((item.system as { activities?: Iterable<Part> }).activities ?? [])].some(a => isOverlayPart(a.flags) && (a.flags as Record<string, { overlayPart?: unknown }>)[MODULE_ID]?.overlayPart === true);
    await current.delete();
    for (let i = 0; i < 40 && partsLeft(); i++) await new Promise(resolve => setTimeout(resolve, 50));
    if (partsLeft()) {
      const ids = item.effects.filter(e => (e.getFlag(MODULE_ID, "overlayPart") as unknown) === true).map(e => e.id!);
      if (ids.length) await item.deleteEmbeddedDocuments("ActiveEffect", ids);
    }
  }
  const { effects, activities } = missingParts(found.item, item);
  const changes = (found.item.getFlag(MODULE_ID, "overlay")?.changes ?? []).filter(c => typeof c?.key === "string");
  // What it takes away: its activities hidden by the marker's changes, its effects suppressed while the marker names them
  const removed = partsToRemove(item, removalsOf(found.item.getFlag(MODULE_ID, "overlay")));
  if (!effects.length && !activities.length && !changes.length && !removed.activities.length && !removed.effects.length) return false;
  const hides = removed.activities.map(id => ({ key: `system.activities.${id}.visibility.level.min`, value: REMOVED_ACTIVITY_LEVEL, type: "override" }));
  const [marker] = await item.createEmbeddedDocuments("ActiveEffect", [{
    name: found.item.name ?? "midi overlay", img: found.item.img ?? "icons/svg/aura.svg", type: "enchantment", transfer: true,
    system: { changes: [...changes, ...hides].map(c => ({ key: c.key, value: String(c.value), type: c.type ?? "override", priority: 50 })) },
    flags: { [MODULE_ID]: { overlayPart: { overlay: found.item.uuid, version, ...(removed.activities.length || removed.effects.length ? { removed } : {}) } } }
  } as unknown as ActiveEffect.CreateData]);
  if (!marker?.id) return false;
  // By id, as dnd5e's riders name their enchantment: dnd5e's dependentOrigin looks it up among the item's effects, so
  // a marker that doesn't act (suppressed, disabled) suppresses what it added; deleting it deletes them (the dependents registry resolves the id)
  const part = { [`flags.${MODULE_ID}.overlayPart`]: true, "flags.dnd5e.dependentOn": marker.id };
  if (effects.length) {
    await item.createEmbeddedDocuments("ActiveEffect", effects.map(e => foundry.utils.mergeObject(e.toObject(), foundry.utils.expandObject(part))) as ActiveEffect.CreateData[], { keepId: true });
  }
  if (activities.length) {
    const update: Record<string, unknown> = {};
    // Without its entries: the overlay's rule gives them to the activity (by type and name), or they would run twice
    for (const activity of activities) {
      const data = foundry.utils.mergeObject(activity.toObject(), foundry.utils.expandObject(part));
      delete ((data as { flags?: Record<string, Record<string, unknown> | undefined> }).flags?.[MODULE_ID] ?? {}).entries;
      update[`system.activities.${(activity as unknown as { id: string }).id}`] = data;
    }
    await item.update(update);
  }
  return true;
}

/** The matching overlay's name and version, for an item's view */
export function overlayNoteFor(item: Item.Implementation): { name: string, version: string, stands: boolean, uuid: string } | undefined {
  const found = item.parent instanceof Actor ? overlayFor(item) : undefined;
  return found ? { name: found.item.name ?? "", version: versionOf(found.item), stands: overlayStands(item), uuid: found.item.uuid ?? "" } : undefined;
}

/**
 * "Make it mine": what its overlay gives an actor's item becomes the item's own (the changed fields written, the
 * overlay's entries stored on the item, its activities and its effects, what the overlay added kept), and overlays
 * are switched off for it. False when no overlay is acting on the item.
 */
export async function adoptOverlay(item: Item.Implementation): Promise<boolean> {
  if (!(item.parent instanceof Actor) || !overlayStands(item)) return false;
  const found = overlayFor(item);
  if (!found) return false;
  type Stored = Record<string, unknown>;
  const { merged, marks } = mergeOverlay(item.toObject() as unknown as Stored, found.item.toObject() as unknown as Stored);
  const gone = () => new foundry.data.operators.ForcedDeletion();
  const own = () => ({ [`flags.${MODULE_ID}.overlayPart`]: gone(), "flags.dnd5e.dependentOn": gone() });
  const isPart = (flags: unknown) => (flags as Record<string, { overlayPart?: unknown } | undefined> | undefined)?.[MODULE_ID]?.overlayPart === true;
  // What the overlay added is the item's own before its marker goes (the marker's dependents go with it)
  const mergedEffects = (merged.effects as Stored[] | undefined) ?? [];
  const effectUpdates: Stored[] = [];
  for (const effect of item.effects) {
    const update: Stored = isPart(effect.flags) ? own() : {};
    if (marks.entries.some(key => key.startsWith(`effect:${effect.id}:`)))
      update[`flags.${MODULE_ID}.entries`] = ((mergedEffects.find(e => e._id === effect.id)?.flags as Stored | undefined)?.[MODULE_ID] as Stored | undefined)?.entries;
    if (Object.keys(update).length) effectUpdates.push({ _id: effect.id, ...update });
  }
  if (effectUpdates.length) await item.updateEmbeddedDocuments("ActiveEffect", effectUpdates as ActiveEffect.UpdateData[]);
  const update: Stored = { [`flags.${MODULE_ID}.overlayMode`]: "disable" };
  const mergedActivities = ((merged.system as Stored | undefined)?.activities ?? {}) as Record<string, Stored>;
  for (const activity of ((item.system as { activities?: Iterable<{ id: string, flags?: unknown }> }).activities ?? [])) {
    if (isPart(activity.flags)) for (const [key, value] of Object.entries(own())) update[`system.activities.${activity.id}.${key}`] = value;
    if (marks.entries.some(key => key.startsWith(`activity:${activity.id}:`))) update[`system.activities.${activity.id}.${ENTRIES_PATH}`] = activityEntries(mergedActivities[activity.id]);
  }
  for (const change of marks.changes) update[change.key] = change.value;
  if (marks.entries.some(key => key.startsWith("item:"))) update[`flags.${MODULE_ID}.entries`] = ((merged.flags as Stored | undefined)?.[MODULE_ID] as Stored | undefined)?.entries;
  // What the overlay takes away is gone from the item for good
  for (const id of marks.removed.activities) update[`system.activities.${id}`] = gone();
  // The parts first (still under the marker, in one update with the switch), then the marker
  await item.update(update);
  const removedEffects = marks.removed.effects.filter(id => item.effects.has(id));
  if (removedEffects.length) await item.deleteEmbeddedDocuments("ActiveEffect", removedEffects);
  const markers = item.effects.contents.filter(e => typeof e.getFlag(MODULE_ID, "overlayPart") === "object").map(e => e.id!);
  if (markers.length) await item.deleteEmbeddedDocuments("ActiveEffect", markers);
  return true;
}

/** On the active GM: an item created on an actor, or with its actor, gets its overlay's data part; at ready, the world's actors' items */
export function watchOverlayData(): void {
  Hooks.on("deleteItem", item => { const uuid = (item as Item.Implementation).uuid; if (uuid) registeredByUuid.get(uuid)?.(); });
  // An effect an overlay added, applied to a creature: the copy is not the item's part, and the marker it depends on
  // (a bare id, its item's) means nothing there; dnd5e's dependents registry would throw on its deletion
  Hooks.on("preCreateActiveEffect", (effect, data) => {
    if (!(effect.parent instanceof Actor) || foundry.utils.getProperty(data, `flags.${MODULE_ID}.overlayPart`) !== true) return;
    const dependentOn = foundry.utils.getProperty(data, "flags.dnd5e.dependentOn");
    const gone = () => new foundry.data.operators.ForcedDeletion();
    effect.updateSource({ flags: { [MODULE_ID]: { overlayPart: gone() },
      ...(typeof dependentOn === "string" && !dependentOn.includes(".") ? { dnd5e: { dependentOn: gone() } } : {}) } });
  });
  // Aliases registered once the world is up: the items they now name get their overlays' data parts
  onAliasesChanged(() => { if (game.ready && game.user?.isActiveGM && overlaysByIdentifier.size) applyToWorldSoon(); });
  Hooks.on("createItem", item => {
    if (worldOverlayChanged(item as Item.Implementation)) return;
    if (game.user?.isActiveGM && overlaysByIdentifier.size) void applyOverlayData(item as Item.Implementation).catch(err => console.warn("midi-qol | overlay data", err));
  });
  // An actor's own items come with it: no createItem for them
  Hooks.on("createActor", actor => {
    if (!game.user?.isActiveGM || !overlaysByIdentifier.size || actor.pack) return;
    void applyOverlayDataToActor(actor).catch(err => console.warn("midi-qol | overlay data", err));
  });
  Hooks.on("preDeleteItem", item => { deleting.add(item.uuid ?? ""); });
  Hooks.on("deleteItem", item => { deleting.delete(item.uuid ?? ""); });
  Hooks.on("updateItem", (item, change, options) => {
    if (worldOverlayChanged(item as Item.Implementation)) return;
    // The user unticked CAT's Ignore item that midi ticked: their choice, kept
    const unticked = (foundry.utils.hasProperty(change, "flags.cat.ignoreItem") || foundry.utils.hasProperty(change, "flags.cat.-=ignoreItem")) && !item.getFlag("cat", "ignoreItem");
    if (unticked && game.user?.isActiveGM && item.getFlag(MODULE_ID, "overlayGuard") === "set") {
      void item.setFlag(MODULE_ID, "overlayGuard", "declined");
      return;
    }
    // The item's overlay mode changed: its rule comes or goes, its marker is enabled or disabled
    if (foundry.utils.hasProperty(change, `flags.${MODULE_ID}.overlayMode`) || foundry.utils.hasProperty(change, `flags.${MODULE_ID}.-=overlayMode`)) {
      invalidateEntryHomes();
      if (game.user?.isActiveGM) void applyOverlayData(item as Item.Implementation).catch(err => console.warn("midi-qol | overlay data", err));
    } else if ((touchesAutomation(change) || changesMatch(change, options)) && game.user?.isActiveGM && overlaysByIdentifier.size) {
      // Other automation came or went (CPR's medkit, a macro added), or the item is another one now: the overlay stands down, is back, or another fits
      void applyOverlayData(item as Item.Implementation).catch(err => console.warn("midi-qol | overlay data", err));
    }
  });
}

/**
 * The actors holding a marker prepared again, and what shows them drawn again: markers follow the settings as they are
 * prepared, and a setting's change updates no document
 */
function refreshOverlaidActors(): void {
  const actors = new Set<Actor.Implementation>(game.actors ?? []);
  for (const token of canvas?.scene?.tokens ?? []) if (!token.actorLink && token.actor) actors.add(token.actor);
  for (const actor of actors) {
    const marked = actor.items.filter(item => item.effects.some(e => !!markerOf(e)));
    if (!marked.length) continue;
    actor.reset();
    actor.render(false);
    for (const item of marked) item.render(false);
  }
}

/** The world setting changed (every client): rules looked up again and markers prepared again; the active GM brings the items' own data up to date */
export async function overlaySettingChanged(): Promise<void> {
  invalidateEntryHomes();
  refreshOverlaidActors();
  if (game.user?.isActiveGM) await applyOverlayDataToWorld().catch(err => console.warn("midi-qol | overlay data", err));
}

/**
 * A world item that is an untouched import of an overlay already registered (a sample dragged into the Items
 * directory) is a copy of that overlay, not another one: the overlay it came from stays in charge and stays current
 * when midi's samples change. Once it is edited it is the world's own overlay.
 */
function untouchedImport(item: Item.Implementation): boolean {
  const stats = item._stats as { compendiumSource?: string | null, createdTime?: number | null, modifiedTime?: number | null } | undefined;
  // An import is stamped modified a few milliseconds after it is created
  return !!stats?.compendiumSource && registeredByUuid.has(currentSource(stats.compendiumSource)) && Math.abs((stats.modifiedTime ?? 0) - (stats.createdTime ?? 0)) < 1000;
}

/** An import's source in midi's own packs, as the content module's (same ids) */
const OLD_OVERLAY_PACKS = ["Compendium.midi-qol.midiqol-sample-items.Item.", "Compendium.midi-qol.midiqol-overlays.Item."];
const currentSource = (uuid: string) => {
  const old = OLD_OVERLAY_PACKS.find(prefix => uuid.startsWith(prefix));
  return old ? `Compendium.midi-qol-content.midiqol-overlays.Item.${uuid.slice(old.length)}` : uuid;
};

/** A world overlay made or changed: registered as it now is (every client), its data part brought to the world's items (the active GM) */
function worldOverlayChanged(item: Item.Implementation): boolean {
  if (item.parent || item.pack || !item.getFlag(MODULE_ID, "overlay")) return false;
  if (untouchedImport(item)) return true;
  registerOverlay(item, "world");
  applyToWorldSoon();
  return true;
}
/** Once the edits settle (a sheet saves field by field) */
const applyToWorldSoon = foundry.utils.debounce(() => { void applyOverlayDataToWorld().catch(err => console.warn("midi-qol | overlay data", err)); }, 500);

export async function applyOverlayDataToWorld(): Promise<void> {
  if (!game.user?.isActiveGM) return;
  const started = performance.now();
  let items = 0, actors = 0;
  for (const actor of game.actors ?? []) {
    const changed = await applyOverlayDataToActor(actor).catch(err => { console.warn("midi-qol | overlay data", err); return 0; });
    if (changed) { items += changed; actors++; }
  }
  // Told only when something was written: a load with every item's data current is silent
  if (items) ui.notifications?.info(game.i18n?.format("midi-qol.Overlay.Applied", { items: String(items), actors: String(actors), seconds: ((performance.now() - started) / 1000).toFixed(1) }) ?? "");
}

/**
 * An actor's items checked: every item's overlay writes as one batch (one request, not several per item), what is to
 * be kept on the items themselves as another. A batch fails whole: then each item on its own, so one item's failure
 * is that item's. Items needing the slower way (applyOverlayDataUnbatched) and items with a check queued go on their own.
 */
async function applyOverlayDataToActor(actor: Actor.Implementation): Promise<number> {
  const upkeep: ItemUpkeep[] = [];
  const alone: Item.Implementation[] = [];
  const batched: Item.Implementation[] = [];
  const writes: OverlayWrite[] = [];
  let changed = 0;
  for (const item of actor.items) {
    const planned = overlayChecks.has(item.uuid ?? "") ? "unbatched" : overlayWrites(item);
    if (planned === "unbatched") alone.push(item);
    else if (planned.length) { writes.push(...planned); batched.push(item); }
  }
  if (writes.length) {
    // Each item's check waits for the batch, as for its own
    const batch = writeBatch(oneUpdatePerActor(actor, writes)).then(() => true);
    for (const item of batched) overlayChecks.set(item.uuid ?? "", batch);
    try { await batch; changed += batched.length; }
    catch (err) {
      console.warn(`midi-qol | overlay data for ${actor.name}: written item by item`, err);
      alone.push(...batched.filter(stillHeld));
    }
    finally { for (const item of batched) if (overlayChecks.get(item.uuid ?? "") === batch) overlayChecks.delete(item.uuid ?? ""); }
  }
  for (const item of alone) if (await applyOverlayData(item, upkeep).catch(err => { console.warn("midi-qol | overlay data", err); return false; })) changed++;
  for (const item of actor.items) {
    if (alone.includes(item)) continue;
    const update = itemUpkeep(item);
    if (update) upkeep.push(update);
  }
  await writeUpkeep(actor, upkeep);
  return changed;
}

/**
 * The overlays in a compendium, registered as rules of `source` (a module's id; midi's own pack at ready), and their
 * data parts brought to the world's items (the active GM, once registrations settle)
 * @param packId the Item compendium's id
 * @param source who provides the overlays: a module's id
 * @param options `quiet`: no world pass of its own (registerOverlayPacks: one after them all)
 */
export async function registerOverlayPack(packId: string, source: string, options: { quiet?: boolean } = {}): Promise<number> {
  const pack = game.packs?.get(packId);
  if (!pack || pack.documentName !== "Item") return 0;
  const index = await pack.getIndex({ fields: ["flags.midi-qol.overlay", "flags.midi-qol.creatureSettings"] });
  let count = 0;
  const overlayIds: string[] = [];
  for (const entry of index) {
    // Settings for another source's automation's creatures: registered as such, never an overlay
    const settings = foundry.utils.getProperty(entry, "flags.midi-qol.creatureSettings") as CreatureSettings | undefined;
    if (settings?.identifier && !foundry.utils.getProperty(entry, "flags.midi-qol.overlay.identifier")) {
      const uuid = `Compendium.${pack.collection}.Item.${entry._id}`;
      registeredByUuid.get(uuid)?.();
      registeredByUuid.set(uuid, registerCreatureSettings(source, settings));
      count++;
      continue;
    }
    if (foundry.utils.getProperty(entry, "flags.midi-qol.overlay.identifier")) overlayIds.push(entry._id);
  }
  // The pack's overlays in one request, not one each
  const overlays = overlayIds.length ? await pack.getDocuments({ _id__in: overlayIds }) as Item.Implementation[] : [];
  for (const item of overlays) if (registerOverlay(item, source)) count++;
  if (count && !options.quiet) applyToWorldSoon();
  return count;
}

/**
 * A compendium's overlays no longer registered (the GM unmarked it)
 * @param packId the compendium's id
 */
export function unregisterOverlayPack(packId: string): number {
  const prefix = `Compendium.${packId}.`;
  const offs = [...registeredByUuid.entries()].filter(([uuid]) => uuid.startsWith(prefix)).map(([, off]) => off);
  for (const off of offs) off();
  return offs.length;
}

/* Overlay compendiums: a module's, marked in its manifest (the pack's `flags.midi-qol.overlays: true`, midi's own
   included), and those the GM marks (the compendium's right-click menu: world setting OverlayPacks) */

export const OVERLAY_PACKS_SETTING = "OverlayPacks";
/** The compendiums registered because the GM marked them (the setting changes only these, never a module's) */
const gmPacks = new Set<string>();

const markedPacks = (): string[] => {
  try {
    const value = game.settings?.get(MODULE_ID, OVERLAY_PACKS_SETTING as never) as unknown;
    return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
  } catch { return []; }
};
/** `flags.midi-qol.overlays` of a pack in a module's manifest: true, or `{ priority }` (its source's, lib/entries/rules.ts) */
const manifestMark = (pack: CompendiumCollection.Any) => (pack.metadata as { flags?: Record<string, { overlays?: unknown }> }).flags?.[MODULE_ID]?.overlays;
const manifestMarked = (pack: CompendiumCollection.Any) => manifestMark(pack) === true || (typeof manifestMark(pack) === "object" && manifestMark(pack) !== null);
/** Who an overlay compendium's overlays are from: its module (by manifest), else the GM's (`world:<pack>`) */
const packSource = (pack: CompendiumCollection.Any) => manifestMarked(pack) ? String((pack.metadata as { packageName?: string }).packageName ?? MODULE_ID) : `world:${pack.collection}`;

/** Every overlay compendium registered: those marked in a manifest, then the GM's */
export async function registerOverlayPacks(): Promise<number> {
  let count = 0;
  const marked = new Set(markedPacks());
  for (const pack of game.packs ?? []) {
    if (pack.documentName !== "Item" || !(manifestMarked(pack) || marked.has(pack.collection))) continue;
    if (!manifestMarked(pack)) gmPacks.add(pack.collection);
    const priority = Number((manifestMark(pack) as { priority?: unknown } | undefined)?.priority);
    if (manifestMarked(pack) && Number.isFinite(priority)) declareSourcePriority(packSource(pack), priority);
    // Each pack without its own world pass: the caller's one pass after them all (a pass between packs would find the
    // later packs' overlays missing and take their data parts off the items)
    count += await registerOverlayPack(pack.collection, packSource(pack), { quiet: true }).catch(err => { console.warn(`midi-qol | overlays in ${pack.collection}`, err); return 0; });
  }
  return count;
}

/** The sources' order or switches changed: overlays in their new order, rules registered again, the world's markers set */
function sourcesChanged(): void {
  forgetStoredSources();
  for (const [identifier, list] of overlaysByIdentifier) {
    overlaysByIdentifier.set(identifier, byPriority(list));
    syncRules(identifier);
  }
  void overlaySettingChanged();
}

export interface OverlaySourceRow { id: string, label: string, priority: number, fallback: number, on: boolean }

/** Every source with an overlay or a rule, highest priority first, for the settings panel */
export function overlaySources(): OverlaySourceRow[] {
  const ids = new Set([...ruleSources(), ...[...overlaysByIdentifier.values()].flat().map(o => o.source)]);
  const label = (id: string) => id === "world" ? (game.i18n?.localize("midi-qol.OverlaySources.World") ?? id)
    : id.startsWith("world:") ? (game.packs?.get(id.slice(6))?.metadata.label ?? id)
      : (game.modules?.get(id)?.title ?? id);
  return byPriority([...ids].map(id => ({ source: id })) ).reverse()
    .map(({ source: id }) => ({ id, label: label(id), priority: sourcePriority(id), fallback: defaultSourcePriority(id), on: sourceOn(id) }));
}

/** The panel's rows stored: a source left on at its own priority is not stored */
export async function setOverlaySources(rows: { id?: string, priority?: number | string, on?: boolean }[]): Promise<void> {
  const stored: Record<string, SourceChoice> = { ...storedSources() };
  for (const row of rows) {
    if (!row.id) continue;
    const choice: SourceChoice = {};
    const priority = row.priority === "" || row.priority === undefined ? NaN : Number(row.priority);
    if (Number.isFinite(priority) && priority !== defaultSourcePriority(row.id)) choice.priority = priority;
    if (!row.on) choice.off = true;
    if (Object.keys(choice).length) stored[row.id] = choice;
    else delete stored[row.id];
  }
  if (JSON.stringify(stored) !== JSON.stringify(storedSources())) await game.settings?.set(MODULE_ID, RULE_SOURCES_SETTING as never, stored as never);
}

export function registerOverlayPackSetting(): void {
  game.settings?.register(MODULE_ID, RULE_SOURCES_SETTING as never, { scope: "world", config: false, type: Object, default: {}, onChange: sourcesChanged } as never);
  game.settings?.register(MODULE_ID, OVERLAY_PACKS_SETTING as never, {
    scope: "world", config: false, type: Array, default: [],
    // Every client: the compendiums marked or unmarked since, registered or not
    onChange: (value: unknown) => {
      const now = new Set(Array.isArray(value) ? value as string[] : []);
      for (const pack of game.packs ?? []) {
        if (pack.documentName !== "Item" || manifestMarked(pack)) continue;
        if (now.has(pack.collection) && !gmPacks.has(pack.collection)) {
          gmPacks.add(pack.collection);
          void registerOverlayPack(pack.collection, packSource(pack));
        } else if (!now.has(pack.collection) && gmPacks.has(pack.collection)) {
          gmPacks.delete(pack.collection);
          unregisterOverlayPack(pack.collection);
        }
      }
    }
  } as never);
}

/** The GM marks an Item compendium as holding overlays, or not (a manifest's mark can't be changed) */
export function watchOverlayPackMenu(): void {
  Hooks.on("getCompendiumContextOptions", (_app, options: ContextMenu.Entry<HTMLElement>[]) => {
    const packOf = (li: HTMLElement) => game.packs?.get(li.dataset.pack ?? "");
    const markable = (li: HTMLElement) => { const pack = packOf(li); return !!game.user?.isGM && pack?.documentName === "Item" && !manifestMarked(pack); };
    const set = (li: HTMLElement, on: boolean) => {
      const id = packOf(li)?.collection;
      if (!id) return;
      const list = markedPacks().filter(p => p !== id);
      return game.settings?.set(MODULE_ID, OVERLAY_PACKS_SETTING as never, (on ? [...list, id] : list) as never);
    };
    options.push({
      label: "midi-qol.Overlay.MarkPack", icon: "fa-solid fa-layer-group",
      visible: li => markable(li) && !markedPacks().includes(packOf(li)!.collection),
      onClick: (_event, li) => set(li, true)
    }, {
      label: "midi-qol.Overlay.UnmarkPack", icon: "fa-solid fa-layer-group",
      visible: li => markable(li) && markedPacks().includes(packOf(li)!.collection),
      onClick: (_event, li) => set(li, false)
    });
  });
}

export function registerWorldOverlays(): number {
  let count = 0;
  for (const item of game.items ?? []) if (item.getFlag(MODULE_ID, "overlay") && !untouchedImport(item) && registerOverlay(item, "world")) count++;
  return count;
}

/* Authoring: save an edited copy of a base item as an overlay */

/** Play state and what an overlay carries by other means: not compared */
const ITEM_SKIP = ["identifier", "source", "activities", "description", "container", "quantity", "equipped", "attuned", "prepared", "identified", "uses.spent", "sourceItem", "sourceClass", "advancement"];
const ACTIVITY_SKIP = ["_id", "sort", "uses.spent", "effects", "flags"];
const skipped = (path: string, list: readonly string[]) => list.some(s => path === s || path.startsWith(`${s}.`));

/**
 * The fields that differ between two sources, as override changes under `prefix`: values that are text, numbers or
 * yes/no. A difference in a list or a set of fields can't be said as one change: its path goes in `unsaid`.
 */
function fieldChanges(now: unknown, base: unknown, prefix: string, skip: readonly string[], unsaid: string[]): OverlayChange[] {
  const a = foundry.utils.flattenObject((now ?? {}) as object) as Record<string, unknown>;
  const b = foundry.utils.flattenObject((base ?? {}) as object) as Record<string, unknown>;
  const changes: OverlayChange[] = [];
  for (const path of new Set([...Object.keys(a), ...Object.keys(b)])) {
    if (skipped(path, skip)) continue;
    const value = a[path], was = b[path];
    if (JSON.stringify(value ?? null) === JSON.stringify(was ?? null)) continue;
    // "" and null are the same empty field to dnd5e's forms
    if ((value ?? "") === "" && (was ?? "") === "") continue;
    if (["string", "number", "boolean"].includes(typeof value)) changes.push({ key: `${prefix}${path}`, value: String(value), type: "override" });
    else unsaid.push(`${prefix}${path}`);
  }
  return changes;
}

const isOverlayPart = (flags: unknown) => !!(flags as Record<string, { overlayPart?: unknown } | undefined> | undefined)?.[MODULE_ID]?.overlayPart;

/** What an overlay carries for an item against its base: its changed fields, entries, and the activities and effects the base lacks */
export interface OverlayDiff {
  changes: OverlayChange[];
  /** By activity id: a stub with its entries (the base has the activity), or the whole activity */
  activities: Record<string, unknown>;
  effects: ActiveEffect.CreateData[];
  ownEntries?: Entry[];
  /** Differences an overlay can't carry (a list can't be one change) */
  unsaid: string[];
  /** The base's activities and effects the item no longer has, or that the overlay carries in their place */
  removes: OverlayRemoval[];
  /** A base part's id and the id of the overlay's part carried in its place */
  replaces?: Record<string, string>;
}

/** Entries the item has that its base doesn't (the same entry, to the letter, is the base's own) */
function entriesBeyond<T>(now: readonly T[] | undefined | null, base: readonly unknown[] | undefined | null): T[] {
  const had = new Set((base ?? []).map(e => JSON.stringify(e)));
  return (now ?? []).filter(e => !had.has(JSON.stringify(e)));
}

/** An effect's data as compared: not its id, place, origin or entries */
function effectData(effect: ActiveEffect.Implementation): string {
  const data = effect.toObject() as Record<string, unknown> & { flags?: Record<string, Record<string, unknown> | undefined> };
  for (const key of ["_id", "_stats", "sort", "origin", "folder"]) delete data[key];
  // dnd5e 6 gives a change without one a new id each time it is built (older data has none)
  const system = data.system as { changes?: { _id?: string }[] } | undefined;
  for (const change of system?.changes ?? []) delete change._id;
  const midi = data.flags?.[MODULE_ID];
  if (midi) { delete midi.entries; delete midi.overlayRole; }
  return JSON.stringify(data);
}

/**
 * What an overlay of the item against its base carries; nothing is written. A part the base has with other data is
 * carried whole and the base's removed (an activity also when its applied effects or a list differ).
 * @param item the changed item
 * @param base the item it was made from
 */
export function overlayDiff(item: Item.Implementation, base: Item.Implementation): OverlayDiff {
  type ActivityLike = { id: string, type?: string, name?: string, flags?: unknown, effects?: Iterable<{ _id?: string }>, toObject(): Record<string, unknown> };
  const activitiesOf = (doc: Item.Implementation) => [...((doc.system as { activities?: Iterable<ActivityLike> }).activities ?? [])];
  const baseActivities = activitiesOf(base);
  const activities: Record<string, unknown> = {};
  const removes: OverlayRemoval[] = [];
  const effects: ActiveEffect.CreateData[] = [];
  // An effect the base has with other data replaces the base's (the overlay removes it and carries its own)
  const replacedEffects = new Set<string>();
  for (const effect of item.effects) {
    // What an overlay added, and its marker, are the overlay's already; an enchantment on the item is not the item's
    if (isOverlayPart(effect.flags) || (effect as { isAppliedEnchantment?: boolean }).isAppliedEnchantment) continue;
    const match = base.effects.get(effect.id ?? "");
    const entries = entriesBeyond(effect.getFlag(MODULE_ID, "entries"), match?.getFlag(MODULE_ID, "entries"));
    if (!match) effects.push(effect.toObject());
    else if (effectData(effect) !== effectData(match)) {
      effects.push(effect.toObject());
      removes.push({ kind: "effect", name: match.name ?? "", id: match.id ?? undefined, ...((match.type as string) === "enchantment" ? { enchantment: true } : {}) });
      replacedEffects.add(match.name ?? "");
    }
    // What the base's effect of this name does besides: a stub that is never added, only read for its entries
    else if (entries.length)
      effects.push({ _id: effect.id, name: effect.name, img: effect.img, flags: { [MODULE_ID]: { entries, overlayRole: true } } } as ActiveEffect.CreateData);
  }
  // The item's own source: an overlay's earlier changes (its marker's) are not in it
  const unsaid: string[] = [];
  const sourceOf = (doc: Item.Implementation) => (doc as unknown as { _source: { name?: string, system?: Record<string, unknown> & { activities?: Record<string, unknown> } } })._source;
  const changes = fieldChanges(sourceOf(item).system, sourceOf(base).system, "system.", ITEM_SKIP, unsaid);
  if (sourceOf(item).name !== sourceOf(base).name && sourceOf(item).name) changes.push({ key: "name", value: String(sourceOf(item).name), type: "override" });
  // By the holding item's effect (dnd5e 6.1 deprecates an activity effect's `effect` for the async getEffect())
  // The item's id for an activity the base has under another: what names it (a rule, a trigger) names the base's
  const sameAs = new Map<string, string>();
  const effectNames = (activity: ActivityLike, doc: Item.Implementation) => [...(activity.effects ?? [])].map(e => doc.effects.get(e._id ?? "")?.name ?? "");
  for (const activity of activitiesOf(item)) {
    if (isOverlayPart(activity.flags)) continue;
    // The same id first (a copy keeps its base's ids; two unnamed activities of a type are told apart), else type and name
    const match = baseActivities.find(a => a.id === activity.id && a.type === activity.type) ?? baseActivities.find(a => a.type === activity.type && a.name === activity.name);
    if (!match) { activities[activity.id] = activity.toObject(); continue; }
    const lists: string[] = [];
    // Written for the base's activity: the item's may have another id (matched by type and name)
    const activityChanges = fieldChanges(sourceOf(item).system?.activities?.[activity.id], sourceOf(base).system?.activities?.[match.id], `system.activities.${match.id}.`, ACTIVITY_SKIP, lists);
    // Its applied effects are named by id, which a change can't rewrite: other effects, a replaced one or a list
    // differing, the overlay carries the activity whole in place of the base's
    const applies = effectNames(activity, item);
    if (lists.length || JSON.stringify(applies) !== JSON.stringify(effectNames(match, base)) || applies.some(name => replacedEffects.has(name))) {
      activities[activity.id] = activity.toObject();
      removes.push({ kind: "activity", name: match.name ?? "", id: match.id, ...(match.type ? { type: match.type } : {}) });
      continue;
    }
    changes.push(...activityChanges);
    if (match.id !== activity.id) sameAs.set(activity.id, match.id);
    const beyond = entriesBeyond(activityEntries(activity), activityEntries(match));
    if (beyond.length) activities[match.id] = { _id: match.id, type: activity.type, name: activity.name, flags: { [MODULE_ID]: { entries: beyond } } };
  }
  const beyond = entriesBeyond(item.getFlag(MODULE_ID, "entries"), base.getFlag(MODULE_ID, "entries"));
  const ownEntries = beyond.length ? beyond : undefined;
  // What the base has that the item doesn't: deleted from the item, so the overlay takes it away
  const itemActivities = activitiesOf(item);
  for (const activity of baseActivities)
    if (!itemActivities.some(a => a.id === activity.id || (a.type === activity.type && a.name === activity.name)))
      removes.push({ kind: "activity", name: activity.name ?? "", id: activity.id, ...(activity.type ? { type: activity.type } : {}) });
  for (const effect of base.effects)
    if (!item.effects.has(effect.id ?? ""))
      removes.push({ kind: "effect", name: effect.name ?? "", id: effect.id ?? undefined, ...((effect.type as string) === "enchantment" ? { enchantment: true } : {}) });
  // The item's own rules name its parts by id too: a part carried under a new id is named by that id
  const { renamed, rename, ...parts } = withOwnIds({ activities, effects }, base, baseActivities.map(a => a.id));
  const asBase = (data: unknown) => sameAs.size ? renameIds(data, sameAs) : data;
  return { activities: asBase(parts.activities) as Record<string, unknown>, effects: asBase(parts.effects) as ActiveEffect.CreateData[], changes,
    ...(ownEntries ? { ownEntries: asBase(rename(ownEntries)) as Entry[] } : {}), unsaid, removes, ...(Object.keys(renamed).length ? { replaces: renamed } : {}) };
}

/**
 * A part carried whole goes on the item beside the base's: one with a base part's id (a replacement keeps the item's)
 * gets a new id, and what names it (an activity's applied effects, another activity's trigger) follows
 */
const ID_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
/**
 * The id of a part carried in place of the base part `id`: derived from it, so saving or building the overlay again gives
 * the same id (its rules name it; items it was applied to keep it until the overlay's version changes)
 */
function replacementId(id: string): string {
  let a = 0x811c9dc5, b = 0x01000193;
  let out = "";
  for (let round = 0; out.length < 16; round++) {
    for (const char of `overlay:${id}:${round}`) {
      a = Math.imul(a ^ char.charCodeAt(0), 0x01000193) >>> 0;
      b = Math.imul(b ^ char.charCodeAt(0), 0x5bd1e995) >>> 0;
    }
    for (const value of [a, b]) out += ID_CHARS[value % 62] + ID_CHARS[(value >>> 8) % 62] + ID_CHARS[(value >>> 16) % 62] + ID_CHARS[(value >>> 24) % 62];
  }
  return out.slice(0, 16);
}

/** Ids replaced wherever they stand: a key, a value, or inside a condition's text ('<id>') */
function renameIds(data: unknown, names: Map<string, string>): unknown {
  return JSON.parse(JSON.stringify(data).replace(/(?<![A-Za-z0-9])[A-Za-z0-9]{16}(?![A-Za-z0-9])/g, id => names.get(id) ?? id)) as unknown;
}

function withOwnIds(parts: { activities: Record<string, unknown>, effects: ActiveEffect.CreateData[] }, base: Item.Implementation, baseActivityIds: string[]) {
  const renamed = new Map<string, string>();
  // Not a stub giving entries to the base's activity
  const whole = (data: unknown) => Object.keys(data as object).sort().join() !== "_id,flags,name,type";
  for (const effect of parts.effects) {
    const id = String(effect._id ?? "");
    if (id && base.effects.has(id) && !(effect.flags as Record<string, { overlayRole?: unknown }> | undefined)?.[MODULE_ID]?.overlayRole) renamed.set(id, replacementId(id));
  }
  for (const [id, data] of Object.entries(parts.activities)) if (baseActivityIds.includes(id) && whole(data)) renamed.set(id, replacementId(id));
  if (!renamed.size) return { ...parts, renamed: {}, rename: (data: unknown) => data };
  const rename = (data: unknown) => renameIds(data, renamed);
  // A part carried in a base part's place says which (a name can't: two unnamed saves): applied in its place, never matched by name
  const replacing = (data: unknown, id: string) => {
    if (!renamed.has(id) || !data || typeof data !== "object") return data;
    const flags = ((data as { flags?: Record<string, Record<string, unknown>> }).flags ??= {});
    flags[MODULE_ID] = { ...(flags[MODULE_ID] ?? {}), overlayReplaces: id };
    return data;
  };
  // A stub's entries too: they may name a part carried under a new id
  const activities = Object.fromEntries(Object.entries(parts.activities).map(([id, data]) => [renamed.get(id) ?? id, replacing(rename(data), id)]));
  const effects = parts.effects.map(effect => replacing(rename(effect), String(effect._id ?? "")) as ActiveEffect.CreateData);
  return { activities, effects, renamed: Object.fromEntries(renamed), rename };
}

/**
 * An item in memory that takes writes without saving them: the editor's working copy of an overlay's result. Its
 * update, flags and effects change its own data only; its activities' updates go through it (dnd5e's updateActivity).
 */
export function workingItem(data: Record<string, unknown>): Item.Implementation {
  const item = new Item.implementation(data as unknown as Item.CreateData);
  type Writable = Record<string, unknown> & { updateSource(changes: object): unknown, reset?(): void };
  const own = item as unknown as Writable;
  const adopt = () => {
    for (const effect of item.effects) {
      const e = effect as unknown as Writable;
      e.update = async (changes: object = {}) => { e.updateSource(changes); adopt(); return effect; };
      // From the collection and its source (an update of the list only adds and changes)
      e.delete = async () => { item.effects.delete(effect.id ?? ""); return effect; };
    }
  };
  own.update = async (changes: object = {}) => { own.updateSource(changes); own.reset?.(); adopt(); return item; };
  own.setFlag = async (scope: string, key: string, value: unknown) => (own.update as (c: object) => Promise<unknown>)({ flags: { [scope]: { [key]: value } } });
  own.createEmbeddedDocuments = async (name: string, list: Record<string, unknown>[] = []) => {
    if (name !== "ActiveEffect") return [];
    const made = list.map(d => ({ ...d, _id: typeof d._id === "string" ? d._id : foundry.utils.randomID() }));
    own.updateSource({ effects: [...(item as unknown as { _source: { effects: unknown[] } })._source.effects, ...made] });
    adopt();
    return made.flatMap(d => item.effects.get(d._id) ?? []);
  };
  adopt();
  return item;
}

/**
 * The overlay item rewritten from the item it makes (the editor's working copy) against its base: its changed fields,
 * entries, and the activities and effects the base lacks; its version raised so overlaid items follow. Returns what it
 * couldn't carry.
 */
export async function writeOverlayFrom(overlay: Item.Implementation, working: Item.Implementation, base: Item.Implementation): Promise<string[]> {
  const flag = overlay.getFlag(MODULE_ID, "overlay");
  if (!flag) return [];
  const diff = overlayDiff(working, base);
  const version = Number(flag.version);
  if (overlay.effects.size) await overlay.deleteEmbeddedDocuments("ActiveEffect", overlay.effects.map(e => e.id!));
  if (diff.effects.length) await overlay.createEmbeddedDocuments("ActiveEffect", diff.effects, { keepId: true });
  const update: Record<string, unknown> = {
    [`flags.${MODULE_ID}.overlay`]: { ...flag, changes: diff.changes, removes: diff.removes, version: Number.isFinite(version) ? String(version + 1) : flag.version },
    [`flags.${MODULE_ID}.entries`]: diff.ownEntries ?? []
  };
  const had = Object.keys((overlay as unknown as { _source: { system?: { activities?: Record<string, unknown> } } })._source.system?.activities ?? {});
  for (const id of had) if (!(id in diff.activities)) update[`system.activities.${id}`] = new foundry.data.operators.ForcedDeletion();
  for (const [id, data] of Object.entries(diff.activities)) update[`system.activities.${id}`] = new foundry.data.operators.ForcedReplacement(data as never);
  await overlay.update(update as Item.UpdateData);
  return diff.unsaid;
}

/** How an overlay is opened for editing, where something sets it; else its own sheet */
let openOverlay: ((overlay: Item.Implementation) => void) | undefined;
export function setOverlayOpener(open: (overlay: Item.Implementation) => void): void { openOverlay = open; }

function editAsOverlay(item: Item.Implementation): void {
  void overlayToEdit(item).then(overlay => {
    if (!overlay) return;
    if (openOverlay) openOverlay(overlay);
    else void overlay.sheet?.render(true);
  });
}

/**
 * Edit an item as an overlay: the world's overlay for its identifier (made empty when there is none, against the
 * item's compendium source), to open in the entry editor as the item it makes.
 * @param item the item to overlay: a compendium's own, or one with a compendium source
 */
export async function overlayToEdit(item: Item.Implementation): Promise<Item.Implementation | undefined> {
  // A compendium's own item is its own base (an overlay for it without holding a copy)
  const sourceUuid = item.pack ? item.uuid : item._stats?.compendiumSource;
  const base = item.pack ? item : sourceUuid ? await fromUuid(sourceUuid).catch(() => null) as Item.Implementation | null : null;
  const system = item.system as { identifier?: string, source?: { rules?: string } };
  const identifier = system.identifier || (base?.system as { identifier?: string } | undefined)?.identifier;
  if (!base || !identifier) {
    ui.notifications?.warn(game.i18n?.localize(base ? "midi-qol.Overlay.NoIdentifier" : "midi-qol.Overlay.NoBase") ?? "No base item or identifier");
    return undefined;
  }
  const rules = system.source?.rules === "2014" || system.source?.rules === "2024" ? system.source.rules : undefined;
  const existing = game.items?.find(i => i.getFlag(MODULE_ID, "overlay")?.identifier === identifier && i.getFlag(MODULE_ID, "overlay")?.rules === rules);
  if (existing) return existing;
  const [made] = await Item.createDocuments([{
    name: `${base.name} (overlay)`, type: base.type, img: base.img,
    system: { identifier: `${identifier}-overlay`, source: { rules }, description: { value: "" } },
    flags: { [MODULE_ID]: { overlay: { identifier, ...(rules ? { rules } : {}), version: "0", base: { uuid: base.uuid ?? String(sourceUuid), modifiedTime: base._stats?.modifiedTime ?? undefined } } } }
  } as unknown as Item.CreateData]);
  return made as Item.Implementation | undefined;
}

/**
 * The difference between an item and its base (its compendium source) as a world overlay item: the item's entries if
 * changed; an effect or activity the base has, as a stub with its entries if they changed; one the base lacks, whole
 * (the data part). Saving again for the same identifier updates that overlay and its version. Registered at once.
 * @param item the changed item; it needs a compendium source to compare with
 */
export async function saveAsOverlay(item: Item.Implementation): Promise<Item.Implementation | undefined> {
  const sourceUuid = item._stats?.compendiumSource;
  const base = sourceUuid ? await fromUuid(sourceUuid) as Item.Implementation | null : null;
  if (!base) {
    ui.notifications?.warn(game.i18n?.localize("midi-qol.Overlay.NoBase") ?? "No base item (compendium source) to compare with");
    return undefined;
  }
  const system = item.system as { identifier?: string, source?: { rules?: string } };
  const identifier = system.identifier || (base.system as { identifier?: string }).identifier;
  if (!identifier) {
    ui.notifications?.warn(game.i18n?.localize("midi-qol.Overlay.NoIdentifier") ?? "The item has no identifier");
    return undefined;
  }
  const { changes, activities, effects, ownEntries, unsaid, removes } = overlayDiff(item, base);
  if (!ownEntries && !effects.length && !Object.keys(activities).length && !changes.length && !removes.length) {
    if (unsaid.length) ui.notifications?.warn(`${game.i18n?.localize("midi-qol.Overlay.Unsaid") ?? "An overlay can't carry these changes"}: ${unsaid.join(", ")}`);
    ui.notifications?.info(game.i18n?.localize("midi-qol.Overlay.NoDifference") ?? "No difference from the base item");
    return undefined;
  }
  const rules = system.source?.rules === "2014" || system.source?.rules === "2024" ? system.source.rules : undefined;
  const existing = game.items?.find(i => i.getFlag(MODULE_ID, "overlay")?.identifier === identifier && i.getFlag(MODULE_ID, "overlay")?.rules === rules);
  const version = String(Number(existing?.getFlag(MODULE_ID, "overlay")?.version ?? 0) + 1);
  // Saved again: the same id (so the same uuid and registration), a new version
  if (existing) await existing.delete();
  const created = await Item.createDocuments([{
    ...(existing?.id ? { _id: existing.id } : {}),
    name: `${item.name} (overlay)`, type: item.type, img: item.img,
    system: { identifier: `${identifier}-overlay`, source: { rules }, activities, description: { value: "" } },
    effects,
    flags: { [MODULE_ID]: { overlay: { identifier, ...(rules ? { rules } : {}), version, ...(changes.length ? { changes } : {}), ...(removes.length ? { removes } : {}), base: { uuid: base.uuid ?? String(sourceUuid), modifiedTime: base._stats?.modifiedTime ?? undefined } },
      ...(ownEntries ? { entries: ownEntries } : {}) } }
  }], { keepId: true });
  const overlay = created[0] as Item.Implementation | undefined;
  if (overlay) registerOverlay(overlay, "world");
  // Said, not dropped: what differs but can't be one change (a list: damage parts, properties)
  if (overlay && unsaid.length) ui.notifications?.warn(`${game.i18n?.localize("midi-qol.Overlay.Unsaid") ?? "An overlay can't carry these changes"}: ${unsaid.join(", ")}`);
  return overlay;
}

export function watchOverlayAuthoring(): void {
  Hooks.on("getHeaderControlsItemSheet5e", (app: foundry.applications.api.DocumentSheetV2<Item>, controls: foundry.applications.api.ApplicationV2.HeaderControlsEntry[]) => {
    const item = app.document as Item.Implementation;
    if (!game.user?.isGM || item.getFlag(MODULE_ID, "overlay")) return;
    // A compendium's item: an overlay for it, started from the item itself
    if (item.pack) {
      const make: foundry.applications.api.ApplicationV2.HeaderControlsEntry & { onClick: () => void } = {
        label: "midi-qol.Overlay.MakeFor", icon: "fa-solid fa-layer-group", action: "midiMakeOverlay", onClick: () => editAsOverlay(item) };
      controls.push(make);
      return;
    }
    if (!item._stats?.compendiumSource) return;
    controls.push({
      label: "midi-qol.Overlay.Save",
      icon: "fa-solid fa-layer-group",
      // @ts-expect-error v13-ism
      onClick: () => saveAsOverlay(item)
    });
    // onClick: Foundry 14's header controls (fvtt-types 13 doesn't have it)
    const edit: foundry.applications.api.ApplicationV2.HeaderControlsEntry & { onClick: () => void } = {
      label: "midi-qol.Overlay.EditAs", icon: "fa-solid fa-pen-to-square", action: "midiEditAsOverlay", onClick: () => editAsOverlay(item) };
    controls.push(edit);
  });
}

/* The TroubleShooter's automation sources */

export interface AutomationRow { item: string, identifier?: string, status: string, detail?: string }
export interface OverlayRow { name: string, source: string, identifier: string, rules?: string, version: string, baseChanged?: boolean, base?: string }

const AUTOMATED_BY: Record<string, string> = { "chris-premades": "CPR", cat: "CAT", macro: "a macro", entries: "its own entries" };

/** For each of the actor's items with an identifier something matches: what automates it, or why an overlay doesn't */
export function actorAutomation(actor: Actor.Implementation): AutomationRow[] {
  const rows: AutomationRow[] = [];
  for (const item of actor.items) {
    const identifier = (item.system as { identifier?: string }).identifier;
    const overlay = overlayFor(item);
    const other = automatedBy(item);
    const rule = ruleFor(item);
    const marker = item.effects.find(e => typeof e.getFlag(MODULE_ID, "overlayPart") === "object");
    const markerFlag = marker?.getFlag(MODULE_ID, "overlayPart") as OverlayMarker | undefined;
    const dataPart = markerFlag ? `data part v${markerFlag.version}${overlay && versionOf(overlay.item) !== markerFlag.version ? ` (overlay now v${versionOf(overlay.item)}: replaced when a GM is connected)` : ""}` : undefined;
    const hasOverlays = ruleIdentifiers(item).some(id => overlaysByIdentifier.has(id));
    // Read under another identifier (its own is an alias of the rule's)
    const asAlias = rule && rule.rule.identifier !== identifier ? `as ${rule.rule.identifier}` : undefined;
    if (rule) rows.push({ item: item.name ?? "", identifier, status: `rule: ${rule.source}`, detail: [asAlias, dataPart].filter(Boolean).join("; ") || undefined });
    else if (other && (overlay || hasOverlays)) rows.push({ item: item.name ?? "", identifier, status: AUTOMATED_BY[other] ?? other, detail: "an overlay matches its identifier but doesn't apply: something else automates it" });
    else if (other) rows.push({ item: item.name ?? "", identifier, status: AUTOMATED_BY[other] ?? other });
    else if (hasOverlays) rows.push({ item: item.name ?? "", identifier, status: "no overlay applies", detail: "an overlay has its identifier, for another ruleset or type" });
    // Whatever automates it: an overlay written for another build of the item (its activities) is not applied
    if (!overlay) for (const misfit of overlayMisfits(item)) {
      rows.push({ item: item.name ?? "", identifier, status: "overlay doesn't fit", detail: `${misfit.overlay.name} (${misfit.source}) changes an activity the item lacks (${misfit.missing.join(", ")}): the item is not built as the one the overlay was written for (an older copy?)` });
    }
  }
  return rows;
}

/** The registered overlays, each with whether its base changed since it was saved */
export async function overlayRows(): Promise<OverlayRow[]> {
  const rows: OverlayRow[] = [];
  for (const list of overlaysByIdentifier.values()) {
    for (const { source, item } of list) {
      const flag = item.getFlag(MODULE_ID, "overlay");
      if (!flag) continue;
      let baseChanged: boolean | undefined;
      if (flag.base?.uuid) {
        const base = await fromUuid(flag.base.uuid).catch(() => null) as Item.Implementation | null;
        baseChanged = !base || (!!flag.base.modifiedTime && (base._stats?.modifiedTime ?? 0) > flag.base.modifiedTime);
      }
      rows.push({ name: item.name ?? "", source, identifier: flag.identifier, rules: flag.rules, version: versionOf(item), ...(baseChanged !== undefined ? { baseChanged } : {}), ...(flag.base?.uuid ? { base: flag.base.uuid } : {}) });
    }
  }
  return rows;
}

/** For the TroubleShooter: the world's actors and the viewed scene's unlinked tokens, those with anything to show */
export async function automationReport(): Promise<{ actors: { name: string, rows: AutomationRow[] }[], overlays: OverlayRow[] }> {
  const actors: { name: string, rows: AutomationRow[] }[] = [];
  const seen = new Set<Actor.Implementation>();
  const add = (actor: Actor.Implementation | null | undefined, name?: string) => {
    if (!actor || seen.has(actor)) return;
    seen.add(actor);
    const rows = actorAutomation(actor);
    if (rows.length) actors.push({ name: name ?? actor.name ?? "", rows });
  };
  for (const actor of game.actors ?? []) add(actor);
  for (const token of canvas?.scene?.tokens ?? []) if (!token.actorLink) add(token.actor, `${token.name} (token)`);
  return { actors, overlays: await overlayRows() };
}


/* An overlay item read back: what it matches and what it changes (the entry editor's Overlay part) */

export interface OverlaySummaryRow { index: number, key: string, path: string, label: string, value: string, condition: boolean }
export interface OverlaySummary {
  identifier: string, rules?: string, type?: string, version: string,
  base?: { name: string, uuid: string }, baseChanged?: boolean,
  /** Its changed fields: the item's, then each activity's */
  groups: { label: string, rows: OverlaySummaryRow[] }[],
  /** What else it carries: activities and effects, whole (the base lacks them) or only their entries */
  parts: { kind: "activity" | "effect", name: string, whole: boolean | undefined, entries: number, /** Taken away from the base */ removed?: true, enchantment?: boolean }[],
  entries: number
}

const CONDITION_PATH = /(ConditionText|[cC]ondition)$/;
type SchemaLike = { getField?(path: string): { label?: string } | undefined };
type ActivityRead = { id: string, type?: string, name?: string, flags?: unknown, schema?: SchemaLike };

/** An item the overlay is for: the base it was saved against, else an item of its identifier in the world or dnd5e's packs */
export async function overlayBase(overlay: Item.Implementation, flag: OverlayFlag): Promise<Item.Implementation | undefined> {
  if (flag.base?.uuid) {
    const base = await fromUuid(flag.base.uuid).catch(() => null) as Item.Implementation | null;
    if (base) return base;
  }
  const fits = (item: Item.Implementation) => item !== overlay && !item.getFlag(MODULE_ID, "overlay") && item.type === (flag.type ?? overlay.type)
    && (item.system as { identifier?: string, source?: { rules?: string } }).identifier === flag.identifier
    && (!flag.rules || ((item.system as { source?: { rules?: string } }).source?.rules || "2024") === flag.rules);
  for (const item of game.items ?? []) if (fits(item)) return item;
  for (const actor of game.actors ?? []) for (const item of actor.items) if (fits(item)) return item;
  for (const pack of game.packs ?? []) {
    if (pack.documentName !== "Item" || pack.metadata.packageType !== "system") continue;
    // Only the identifier: an index of `system.source.rules` fails on the server for a pack whose items' source isn't an object
    const index = await pack.getIndex({ fields: ["system.identifier"] as never }).catch(() => undefined);
    for (const entry of (index ?? []) as Iterable<{ _id: string, type?: string, system?: { identifier?: string } }>) {
      if (entry.system?.identifier !== flag.identifier || entry.type !== (flag.type ?? overlay.type)) continue;
      const found = await pack.getDocument(entry._id) as Item.Implementation | null | undefined;
      if (found && fits(found)) return found;
    }
  }
  return undefined;
}

export async function overlaySummary(overlay: Item.Implementation): Promise<OverlaySummary | undefined> {
  const flag = overlay.getFlag(MODULE_ID, "overlay");
  if (!flag?.identifier) return undefined;
  const base = await overlayBase(overlay, flag);
  const activitiesOf = (doc: Item.Implementation | undefined) => [...((doc?.system as { activities?: Iterable<ActivityRead> } | undefined)?.activities ?? [])];
  const baseActivities = activitiesOf(base);
  const own = activitiesOf(overlay);
  const say = (label: string | undefined, fallback: string) => label ? game.i18n?.localize(label) ?? label : fallback;
  const groups = new Map<string, { label: string, rows: OverlaySummaryRow[] }>();
  (flag.changes ?? []).forEach((change, index) => {
    if (typeof change?.key !== "string") return;
    const found = /^system\.activities\.([^.]+)\.(.+)$/.exec(change.key);
    const activity = found ? baseActivities.find(a => a.id === found[1]) ?? own.find(a => a.id === found[1]) : undefined;
    const path = found ? found[2] : change.key.replace(/^system\./, "");
    const group = found ? `activity:${found[1]}` : "item";
    const schema: SchemaLike | undefined = found ? activity?.schema : (base ?? overlay).system.schema as SchemaLike;
    if (!groups.has(group)) groups.set(group, { label: found ? (activity?.name || activity?.type || found[1]) : "", rows: [] });
    let label = path;
    try { label = say(schema?.getField?.(path)?.label, path); } catch { /* a path the schema doesn't have */ }
    groups.get(group)!.rows.push({ index, key: change.key, path, label, value: String(change.value ?? ""), condition: CONDITION_PATH.test(path) });
  });
  const parts: OverlaySummary["parts"] = [];
  for (const activity of own) {
    const whole = base ? !baseActivities.some(a => a.type === activity.type && a.name === activity.name) : undefined;
    parts.push({ kind: "activity", name: activity.name || activity.type || activity.id, whole, entries: activityEntries(activity)?.length ?? 0 });
  }
  for (const effect of overlay.effects) {
    const role = !!effect.getFlag(MODULE_ID, "overlayRole");
    const whole = role ? false : base ? !base.effects.has(effect.id ?? "") : undefined;
    parts.push({ kind: "effect", name: effect.name ?? "", whole, entries: effect.getFlag(MODULE_ID, "entries")?.length ?? 0 });
  }
  for (const removal of removalsOf(flag))
    parts.push({ kind: removal.kind, name: removal.name, whole: false, entries: 0, removed: true, ...(removal.enchantment ? { enchantment: true } : {}) });
  return {
    identifier: flag.identifier, ...(flag.rules ? { rules: flag.rules } : {}), ...(flag.type ? { type: flag.type } : {}), version: versionOf(overlay),
    ...(base?.uuid ? { base: { name: base.name ?? "", uuid: base.uuid } } : {}),
    ...(base && flag.base?.modifiedTime ? { baseChanged: (base._stats?.modifiedTime ?? 0) > flag.base.modifiedTime } : {}),
    groups: [...groups.values()], parts, entries: overlay.getFlag(MODULE_ID, "entries")?.length ?? 0
  };
}

/** One changed field of an overlay set (or, with no value, removed); its version raised so overlaid items follow */
export async function setOverlayChange(overlay: Item.Implementation, index: number, value: string | undefined): Promise<void> {
  const flag = overlay.getFlag(MODULE_ID, "overlay");
  const changes = [...(flag?.changes ?? [])];
  if (!flag || !changes[index]) return;
  if (value === undefined) changes.splice(index, 1);
  else changes[index] = { ...changes[index], value };
  const version = Number(flag.version);
  await overlay.update({ [`flags.${MODULE_ID}.overlay`]: { ...flag, changes, version: Number.isFinite(version) ? String(version + 1) : flag.version } } as Item.UpdateData);
}
