import { effectSource } from "../effectSource.js";
import type { Entry } from "./types.js";
import type { ConfigField } from "./config.js";
import { applyingActivity, invalidateEntryHomes } from "./engine.js";
import { byPriority, sourceOn } from "./sources.js";
export * from "./sources.js";

/*
 * Rules as data. A rule is entries keyed by an item's identifier (with its ruleset and type when it says), registered
 * by a source (midi, a module, a world script): `MidiQOL.rules.register(source, rule)`. The entry engine collects a
 * matching rule's entries as the item's own (its activities' and effects' by role), for items nothing else automates
 * (one automation per item).
 */

export interface RoleMatch { type?: string; name?: string; status?: string; identifier?: string; id?: string }

export interface Rule {
  identifier: string;
  rules?: "2014" | "2024";
  type?: string;
  /** Only an item with all of these activities (ids): one creature's version of the item, whatever its actor is called */
  hasActivities?: string[];
  /**
   * Only these items: an item's id, or `<actor id>.<item id>` for one creature's (an item copied between creatures keeps
   * its id); an Adventure import keeps both
   */
  itemIds?: string[];
  /** Only an item with all of these activities (ids): the ones an overlay's changes set fields of. Not a narrowing */
  needsActivities?: string[];
  entries?: Entry[];
  activities?: { match: RoleMatch, entries: Entry[] }[];
  /** An effect's role: its entries, and midi flags the effect is read as having (`inside`: carried.ts) */
  effects?: { match: RoleMatch, entries: Entry[], flags?: Record<string, unknown> }[];
  /** The automation's settings (lib/entries/config.ts), when the item has none of its own */
  config?: ConfigField[];
}

interface Registered {
  source: string;
  rule: Rule;
  /** Whether it applies to an item at all (an overlay's: overlays on for the item) */
  appliesTo?: (item: ItemLike) => boolean;
}

const byIdentifier = new Map<string, Registered[]>();

/** The sources with a rule registered */
export function ruleSources(): string[] {
  return [...new Set([...byIdentifier.values()].flat().map(r => r.source))];
}

/** Identifiers that are copy leftovers, never matched */
const LEFTOVERS = new Set(["", "feature", "new-item", "item", "weapon", "spell", "feat"]);

/*
 * Aliases: another identifier of the same item (an importer's, another compendium's), read as the one its rules and
 * overlays are filed under. A source registers a table `{ <other identifier>: <identifier> }`; of two sources naming
 * the same other identifier, the higher priority's stands. An item's own identifier is always tried first, and an alias
 * is followed once.
 */
const aliasTables = new Map<string, Record<string, string>>();
let aliasIndex: Map<string, string> | undefined;
const aliasListeners: (() => void)[] = [];
/** Called when the aliases change (overlays.ts: what overlays added to the world's items is looked at again) */
export function onAliasesChanged(listener: () => void): void { aliasListeners.push(listener); }

/**
 * Registers a source's aliases, in place of those it registered before
 * @param source who provides them: a module's id, or "world"
 * @param table other identifier -> the identifier its rules are filed under
 * @returns a function that takes them away
 */
export function registerAliases(source: string, table: Record<string, string>): () => void {
  const kept: Record<string, string> = {};
  for (const [other, identifier] of Object.entries(table ?? {})) {
    if (typeof identifier !== "string" || !identifier || other === identifier || LEFTOVERS.has(other))
      throw new Error(`midi-qol | rules.aliases.register(${source}): "${other}" -> "${String(identifier)}": an alias is another identifier, not a copy leftover's (feature, new-item...)`);
    kept[other] = identifier;
  }
  const changed = () => { aliasIndex = undefined; invalidateEntryHomes(); for (const listener of aliasListeners) listener(); };
  aliasTables.set(source, kept);
  changed();
  return () => { if (aliasTables.get(source) === kept) { aliasTables.delete(source); changed(); } };
}

/** The identifier an identifier is an alias of, if any */
export function aliasOf(identifier: string | undefined): string | undefined {
  if (!identifier || !aliasTables.size) return undefined;
  if (!aliasIndex) {
    aliasIndex = new Map();
    for (const { source } of byPriority([...aliasTables.keys()].map(source => ({ source }))))
      for (const [other, target] of Object.entries(aliasTables.get(source) ?? {})) aliasIndex.set(other, target);
  }
  return aliasIndex.get(identifier);
}

/** The identifiers an item's rules and overlays are looked up under: its own, then the one it is an alias of */
export function ruleIdentifiers(item: ItemLike | undefined | null): string[] {
  const identifier = item ? systemOf(item).identifier : undefined;
  if (!identifier) return [];
  const alias = aliasOf(identifier);
  return alias ? [identifier, alias] : [identifier];
}

export function registerRule(source: string, rule: Rule, { appliesTo }: { appliesTo?: (item: ItemLike) => boolean } = {}): () => void {
  if (!rule?.identifier || typeof rule.identifier !== "string") throw new Error(`midi-qol | rules.register(${source}): a rule needs an identifier`);
  const list = byIdentifier.get(rule.identifier) ?? [];
  const registered: Registered = { source, rule, ...(appliesTo ? { appliesTo } : {}) };
  byIdentifier.set(rule.identifier, [...list.filter(r => !(r.source === source && sameScope(r.rule, rule))), registered]);
  invalidateEntryHomes();
  return () => {
    const now = byIdentifier.get(rule.identifier)?.filter(r => r !== registered) ?? [];
    if (now.length) byIdentifier.set(rule.identifier, now);
    else byIdentifier.delete(rule.identifier);
    invalidateEntryHomes();
  };
}

const sameScope = (a: Rule, b: Rule) => a.rules === b.rules && a.type === b.type && String(a.hasActivities ?? "") === String(b.hasActivities ?? "")
  && String(a.itemIds ?? "") === String(b.itemIds ?? "") && String(a.needsActivities ?? "") === String(b.needsActivities ?? "");

export function hasRules(): boolean { return byIdentifier.size > 0; }

type ItemLike = Item.Implementation;

function systemOf(item: ItemLike): { identifier?: string, source?: { rules?: string } } {
  return item.system as { identifier?: string, source?: { rules?: string } };
}

export interface RuleScope { rules?: string, type?: string, hasActivities?: string[], itemIds?: string[], needsActivities?: string[] }

const hasActivity = (item: ItemLike, id: string) => !!(item.system as { activities?: { get(id: string): unknown } }).activities?.get(id);

/** Whether a rule's (an overlay's) ruleset, type, item ids and the activities it is narrowed to fit the item */
function scopeMatches(scope: RuleScope | undefined, item: ItemLike): boolean {
  return (!scope?.rules || scope.rules === systemOf(item).source?.rules) && (!scope?.type || scope.type === item.type)
    && (!scope?.hasActivities?.length || scope.hasActivities.every(id => hasActivity(item, id)))
    && (!scope?.itemIds?.length || (!!item.id && scope.itemIds.some(id => id === item.id || id === `${item.actor?.id}.${item.id}`)));
}

/** The activities a rule (an overlay) needs that the item lacks: an item of its identifier built another way (an older copy) */
export function missingActivities(scope: RuleScope | undefined, item: ItemLike): string[] {
  return scope?.needsActivities?.filter(id => !hasActivity(item, id)) ?? [];
}

/** Whether a rule's (an overlay's) scope fits the item, and the item has the activities it needs */
export function scopeFits(scope: RuleScope | undefined, item: ItemLike): boolean {
  return scopeMatches(scope, item) && !missingActivities(scope, item).length;
}

/** Whether a rule (an overlay) is for the item but the item lacks an activity it needs */
export function scopeMisfits(scope: RuleScope | undefined, item: ItemLike): boolean {
  return scopeMatches(scope, item) && missingActivities(scope, item).length > 0;
}

/** A scope for some items only (by their activities or ids): it stands over its source's general one */
export const isNarrowed = (scope: RuleScope | undefined): boolean => !!scope?.hasActivities?.length || !!scope?.itemIds?.length;

/** A leftover identifier (a copy's `feature`, `new-item`) is matched only by a rule or overlay narrowed to the item */
export const identifierMatchable = (identifier: string, scope: RuleScope | undefined): boolean => !LEFTOVERS.has(identifier) || isNarrowed(scope);

/** Of a priority-ordered list, the one that stands: the last, or its source's last one narrowed to the item's activities */
export function standing<T extends { source: string }>(list: readonly T[], narrowed: (entry: T) => boolean): T | undefined {
  const last = list.at(-1);
  return list.filter(entry => entry.source === last?.source && narrowed(entry)).at(-1) ?? last;
}

/** What automates the item instead of a registered rule, if anything (its own entries, a macro, CAT, CPR) */
export function automatedBy(item: ItemLike): string | undefined {
  const flags = item.flags as Record<string, Record<string, unknown> | undefined>;
  if (flags["chris-premades"]?.info) return "chris-premades";
  if (flags.cat?.automation) return "cat";
  if (flags.dae?.macro) return "macro";
  const midi = flags["midi-qol"] as { entries?: unknown[], onUseMacroName?: string } | undefined;
  if (midi?.onUseMacroName?.trim()) return "macro";
  if (midi?.entries?.length) return "entries";
  const activities = (item.system as { activities?: Iterable<{ midiEntries?: unknown[] }> }).activities;
  // What an overlay added is the overlay's, not the item's own
  const own = (flags: unknown) => !(flags as Record<string, { overlayPart?: unknown } | undefined> | undefined)?.["midi-qol"]?.overlayPart;
  for (const activity of activities ?? []) if (activity.midiEntries?.length && own((activity as { flags?: unknown }).flags)) return "entries";
  // An enchantment on the item is something done to it, not its own automation: enchanting a weapon leaves its rule on
  const applied = (effect: ActiveEffect.Implementation) => !!(effect as { isAppliedEnchantment?: boolean }).isAppliedEnchantment;
  for (const effect of item.effects) if ((effect.flags as Record<string, { entries?: unknown[] } | undefined>)["midi-qol"]?.entries?.length && own(effect.flags) && !applied(effect)) return "entries";
  return undefined;
}

/** The rule for an item (the last registered that matches), unless something else automates it */
export function ruleFor(item: ItemLike | undefined | null): Registered | undefined {
  if (!item || !byIdentifier.size) return undefined;
  let automated: boolean | undefined;
  for (const identifier of ruleIdentifiers(item)) {
    const candidates = byIdentifier.get(identifier)?.filter(r => identifierMatchable(identifier, r.rule));
    if (!candidates?.length) continue;
    if (automated ??= !!automatedBy(item)) return undefined;
    const matching = candidates.filter(r => scopeFits(r.rule, item) && (r.appliesTo ? r.appliesTo(item) : sourceOn(r.source)));
    const found = standing(byPriority(matching), r => isNarrowed(r.rule));
    if (found) return found;
  }
  return undefined;
}

/** A registered rule the item's other automation keeps from applying: the rule's source, and what automates the item */
export function unusedRuleFor(item: ItemLike | undefined | null): { source: string, by: string } | undefined {
  if (!item || !byIdentifier.size) return undefined;
  const by = automatedBy(item);
  if (!by) return undefined;
  for (const identifier of ruleIdentifiers(item)) {
    const matching = (byIdentifier.get(identifier) ?? []).filter(r => identifierMatchable(identifier, r.rule) && scopeFits(r.rule, item));
    const found = standing(byPriority(matching), r => isNarrowed(r.rule));
    if (found) return { source: found.source, by };
  }
  return undefined;
}

/** Whether a document (an activity or effect) fills a role */
export function matchesRole(document: { type?: string, name?: string, statuses?: Set<string>, identifier?: string, id?: string | null }, match: RoleMatch): boolean {
  // An effect's id also matches its copies (applied to a target: ids of their own)
  if (match.id && document.id !== match.id && !(document instanceof ActiveEffect && effectSource(document as ActiveEffect.Implementation).effectId === match.id)) return false;
  if (match.type && document.type !== match.type) return false;
  if (match.name && document.name !== match.name) return false;
  if (match.identifier && document.identifier !== match.identifier) return false;
  if (match.status && !document.statuses?.has(match.status)) return false;
  return true;
}

/** The item an effect belongs to: its parent (a transfer effect), else the item its origin names (an applied one) */
export function itemOfEffect(effect: ActiveEffect.Implementation): ItemLike | undefined {
  if (effect.parent instanceof Item) return effect.parent as ItemLike;
  // The applying activity's (an applied effect's origin is often the caster's concentration effect)
  const applying = applyingActivity(effect) as { item?: ItemLike } | undefined;
  if (applying?.item) return applying.item;
  let origin: unknown = effect.origin ? fromUuidSync(effect.origin, { strict: false }) : undefined;
  while (origin && !(origin instanceof Item) && (origin as { parent?: unknown }).parent) origin = (origin as { parent?: unknown }).parent;
  return origin instanceof Item ? origin as ItemLike : undefined;
}

/** The creature type of the creature whose item made the effect (a Vampire's charm: undead) */
export function effectCreatorType(effect: ActiveEffect.Implementation): string | undefined {
  return (itemOfEffect(effect)?.actor?.system as { details?: { type?: { value?: string } } } | undefined)?.details?.type?.value;
}

/** A midi flag of an effect: its own, else what its item's rule says of its role (an overlay's effect of that name) */
export function effectFlag(effect: ActiveEffect.Implementation, key: string): unknown {
  const own = effect.getFlag("midi-qol", key as never) as unknown;
  if (own !== undefined || !hasRules()) return own;
  const rule = ruleFor(itemOfEffect(effect))?.rule;
  for (const role of rule?.effects ?? []) if (role.flags && key in role.flags && matchesRole(effect, role.match)) return role.flags[key];
  return undefined;
}

/**
 * For MidiQOL.rules.for(item): the rule automating it and its source, or what automates it instead
 * @param item the item asked about
 */
export function describeRuleFor(item: ItemLike): { source: string, identifier: string, alias?: string } | { automatedBy: string } | undefined {
  const other = automatedBy(item);
  if (other) return { automatedBy: other };
  const found = ruleFor(item);
  if (!found) return undefined;
  // `alias`: the item's own identifier, when the rule is filed under another it is an alias of
  const own = systemOf(item).identifier;
  return { source: found.source, identifier: found.rule.identifier, ...(own && own !== found.rule.identifier ? { alias: own } : {}) };
}

/* Overlays: an item that holds only the difference, keyed by identifier */

export interface OverlayFlag {
  identifier: string, rules?: "2014" | "2024", type?: string, hasActivities?: string[], itemIds?: string[], version?: string,
  /** The base it was saved against (save as overlay): a base changed since is reported */
  base?: { uuid: string, modifiedTime?: number },
  /**
   * Fields of the item, or of an activity the base has, that the overlay changes: applied to the item as the changes
   * of the overlay's marker enchantment (dnd5e's own: `system.<path>`, `system.activities.<id>.<path>`, `name`)
   */
  changes?: OverlayChange[],
  /** What of the base item the overlay takes away: its activities (by type and name), effects and enchantments (by name) */
  removes?: OverlayRemoval[]
}
export interface OverlayChange { key: string, value: string, type?: string,
  /** An activity's field: the item need not have that activity (the overlay names several versions' activities) */
  optional?: boolean }

const needs = new WeakMap<object, string[]>();
/**
 * The activities (ids) an item must have for the overlay to apply to it: those its changes set fields of, but for
 * a change marked optional and the activities the overlay brings itself
 */
export function overlayNeeds(overlay: ItemLike): string[] {
  const flag = overlay.getFlag("midi-qol", "overlay");
  const changes = flag?.changes;
  if (!changes?.length) return [];
  let ids = needs.get(changes);
  if (!ids) {
    const named = changes.filter(c => !c.optional).map(c => /^system\.activities\.([^.]+)\./.exec(String(c.key))?.[1]).filter((id): id is string => !!id);
    ids = [...new Set(named)].filter(id => !hasActivity(overlay, id));
    needs.set(changes, ids);
  }
  return ids;
}

/** An overlay's scope: its flag's, with the activities its changes need */
export function overlayScope(overlay: ItemLike): RuleScope | undefined {
  const flag = overlay.getFlag("midi-qol", "overlay");
  if (!flag) return undefined;
  const needed = overlayNeeds(overlay);
  return needed.length ? { ...flag, needsActivities: needed } : flag;
}
export interface OverlayRemoval { kind: "activity" | "effect", name: string, /** An activity's type */ type?: string, /** The effect is an enchantment (for its wording) */ enchantment?: boolean,
  /** The base part's id: matched by it when given (two parts of one type and name, an unnamed pair of saves, are told apart) */
  id?: string }

/** An overlay item as a rule: its entries, its activities' (by type and name), its effects' (by id: the base effect's for one that adds to it) */
export function ruleFromOverlay(item: ItemLike): Rule | undefined {
  const overlay = item.getFlag("midi-qol", "overlay");
  if (!overlay?.identifier) return undefined;
  const entriesOf = (value: unknown) => Array.isArray(value) ? value as Entry[] : [];
  const activities: Rule["activities"] = [];
  for (const activity of (item.system as { activities?: Iterable<{ type?: string, name?: string, midiEntries?: unknown[] }> }).activities ?? []) {
    if (activity.midiEntries?.length) activities.push({ match: { type: activity.type, name: activity.name }, entries: entriesOf(activity.midiEntries) });
  }
  const effects: Rule["effects"] = [];
  for (const effect of item.effects) {
    const { entries, overlayPart: _part, overlayRole: _role, ...flags } = ((effect.flags as Record<string, Record<string, unknown> | undefined>)["midi-qol"] ?? {}) as Record<string, unknown>;
    const list = entriesOf(entries);
    if (list.length || Object.keys(flags).length) effects.push({ match: { id: effect.id ?? "" }, entries: list, ...(Object.keys(flags).length ? { flags } : {}) });
  }
  const config = item.getFlag("midi-qol", "configSpec");
  return { identifier: overlay.identifier, rules: overlay.rules, type: overlay.type ?? item.type, ...(overlay.hasActivities?.length ? { hasActivities: overlay.hasActivities } : {}),
    ...(overlay.itemIds?.length ? { itemIds: overlay.itemIds } : {}),
    ...(overlayNeeds(item).length ? { needsActivities: overlayNeeds(item) } : {}),
    entries: entriesOf((item.flags as Record<string, { entries?: unknown[] } | undefined>)["midi-qol"]?.entries), activities, effects,
    ...(Array.isArray(config) && config.length ? { config: config as ConfigField[] } : {}) };
}

/**
 * For the TroubleShooter: what automates each of the actor's items (a rule's source, or another automation)
 * @param actor the actor whose items are reported
 */
export function rulesReport(actor: Actor.Implementation): { item: string, identifier?: string, rule?: string, automatedBy?: string }[] {
  return actor.items.contents.map(item => {
    const identifier = systemOf(item).identifier;
    const found = describeRuleFor(item);
    return { item: item.name ?? "", identifier, ...(found && "source" in found ? { rule: found.source } : {}), ...(found && "automatedBy" in found ? { automatedBy: found.automatedBy } : {}) };
  }).filter(row => row.rule || row.automatedBy);
}

export const rulesApi = {
  report: rulesReport,
  register: registerRule,
  for: describeRuleFor,
  /** Other identifiers of the same items: `register(source, { <other identifier>: <identifier> })`, `of(identifier)`, `registered()` by source */
  aliases: { register: registerAliases, of: aliasOf, registered: () => Object.fromEntries([...aliasTables].map(([source, table]) => [source, { ...table }])) },
  sources: () => [...byIdentifier.values()].flat().map(r => ({ source: r.source, identifier: r.rule.identifier, rules: r.rule.rules, type: r.rule.type }))
};
