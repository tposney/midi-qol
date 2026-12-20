import { MODULE_ID } from "../../../midi-qol.js";
import { optionList, type FieldOption } from "./editorServices.js";
import { byPriority, ruleFor, ruleIdentifiers, sourceOn } from "./rules.js";
import { creatureKeys } from "../creatureKeys.js";
import type { FoundEntry } from "./types.js";
import type { Activity } from "../../../globals.js";
import { entryGiver } from "./givenEntries.js";
import { modelFields } from "./modelFields.js";
import { evalCondition } from "../../utils.js";
import { effectSourceItem, itemEffect } from "../effectSource.js";

/*
 * An item's automation settings: what its automation lets the item's owner choose (Spirit Guardians' damage type), as
 * CPR's automations have a config. The automation declares its fields (`flags.midi-qol.configSpec`); the owner's values
 * are `flags.midi-qol.config`. Every entry of the item (its own, its activities', its effects' wherever applied) reads
 * them as `config.<key>` in conditions and `@config.<key>` in formulas, a field's default when unset. The settings are a
 * schema (configSchema): the rules form draws and saves them as it does a rule's fields.
 *
 * A part of the item as a setting: a field of type `activity` or `effect` holds one of the item's own (its id), and an
 * entry names it where it would name the part: "@config.<key>" (activityOf, effectOf). The automation then says "the
 * save" and its owner says which.
 *
 * Scopes: a field with a `scope` is stored apart (`flags.midi-qol.config.<scope>.<key>`), and an entry that names the
 * scope (`settings`) reads the scope's values over the item's own: one automation on an item twice, each with its values.
 */

export interface ConfigField {
  key: string;
  label: string;
  type: "select" | "number" | "text" | "checkbox" | "activity" | "effect";
  /**
   * activity, effect: which of the item's parts are offered, a condition on each. An activity's `id`, `type`, `name`,
   * `identifier`, `abilities` (a save's or check's) and `effects` (ids of those it applies); an effect's `id`, `name`,
   * `statuses`, `transfer`, `enchantment` and `appliedBy` (ids of the activities that apply it). `config`: the
   * settings as they are, so one field narrows another (the effects the chosen save applies:
   * "appliedBy.includes(config.save)")
   */
  filter?: string;
  /** Its scope: stored and read apart from the item's own settings, for the entries that name it (`settings`) */
  scope?: string;
  /**
   * select: its values, a named list (entryOptions) with values of the field's own first, or the owner's items a
   * condition admits (`type`, `name`, `identifier`, `system`: Agonizing Blast's cantrips), by identifier
   */
  options?: readonly FieldOption[] | { list: string, extra?: readonly FieldOption[] } | { items: string };
  /** select: several may be chosen (one is stored as itself, several as a list) */
  multiple?: boolean;
  default?: unknown;
  /**
   * The default for a creature's item, by the creature (`flags.cat.identifier`, else its name slugified): one
   * automation for an item many creatures share (Swallow: the Giant Toad's damage at the end of its turn)
   */
  byCreature?: Record<string, unknown>;
  hint?: string;
}

type ConfigItem = { getFlag?(scope: string, key: string): unknown } | undefined;

/** The item's settings: its own, else its rule's (an overlay's) */
export function configSpec(item: ConfigItem): ConfigField[] {
  let spec = item?.getFlag?.(MODULE_ID, "configSpec");
  if ((!Array.isArray(spec) || !spec.length) && item instanceof Item) spec = ruleFor(item)?.rule.config;
  return Array.isArray(spec) ? (spec as ConfigField[]).filter(f => f && typeof f.key === "string" && f.key) : [];
}

/**
 * Settings for an automation's creatures from another source: a module that knows those creatures (ember-packs' for
 * Ember's swallowers) adds their values to an automation it doesn't provide, without overlaying the item. By the
 * item's identifier; each creature's values by field key.
 */
export interface CreatureSettings { identifier: string, byCreature: Record<string, Record<string, unknown>> }

const creatureSettings = new Map<string, { source: string, byCreature: CreatureSettings["byCreature"] }[]>();

/**
 * Register settings for an automation's creatures (also an overlay compendium's item with `flags.midi-qol.creatureSettings`)
 * @param source who provides them: a module's id; its source switch and priority apply
 * @param settings the automation's identifier and each creature's values (keyed as byCreature is)
 * @returns unregisters them
 */
export function registerCreatureSettings(source: string, settings: CreatureSettings): () => void {
  if (!settings?.identifier || !settings.byCreature || typeof settings.byCreature !== "object") return () => undefined;
  const registered = { source, byCreature: settings.byCreature };
  creatureSettings.set(settings.identifier, [...(creatureSettings.get(settings.identifier) ?? []), registered]);
  return () => {
    const rest = (creatureSettings.get(settings.identifier) ?? []).filter(r => r !== registered);
    if (rest.length) creatureSettings.set(settings.identifier, rest);
    else creatureSettings.delete(settings.identifier);
  };
}

/** A creature's keys as byCreature names them: its compendium source and that source's id, its own id (an Adventure import keeps it), its identifier */
function settingKeys(actor: Actor.Implementation): string[] {
  const keys = creatureKeys(actor).flatMap(key => key.startsWith("id:") ? [key.slice(3)] : [key, key.split(".").at(-1) ?? ""]);
  return [...new Set([...keys.slice(0, -1), ...(actor.id ? [actor.id] : []), ...keys.slice(-1)])].filter(Boolean);
}

/**
 * A field's default for the item: its creature's (another source's settings for it first, then the field's own
 * byCreature), else the field's. byCreature names a creature by its compendium source, that source's actor id (the
 * same in dnd5e's and the book's packs), its own id, or its identifier (CAT's, else its name's slug)
 */
export function fieldDefault(field: ConfigField, item: ConfigItem): unknown {
  const actor = item instanceof Item ? item.actor : undefined;
  if (!actor) return field.default;
  // Under its own identifier first, then the one it is an alias of
  const others = ruleIdentifiers(item as Item.Implementation).flatMap(identifier => byPriority(creatureSettings.get(identifier) ?? []).filter(r => sourceOn(r.source)).reverse());
  if (!others.length && !field.byCreature) return field.default;
  const keys = settingKeys(actor);
  for (const { byCreature } of others) {
    const key = keys.find(k => byCreature[k] && field.key in byCreature[k]);
    if (key) return byCreature[key][field.key];
  }
  const byCreature = field.byCreature;
  const key = byCreature ? keys.find(k => k in byCreature) : undefined;
  return key ? byCreature![key] : field.default;
}

const isRecord = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

/** A field's key among the item's settings: its own, under its scope when it has one */
export const fieldPath = (field: ConfigField): string => field.scope ? `${field.scope}.${field.key}` : field.key;

/**
 * The item's settings: each field's value, else its default; a scope's fields under the scope
 * @param item the item
 * @param scope the scope read (an entry's `settings`): its values stand over the item's own of the same key
 */
export function configValues(item: ConfigItem, scope?: string): Record<string, unknown> {
  const stored = (item?.getFlag?.(MODULE_ID, "config") ?? {}) as Record<string, unknown>;
  const values: Record<string, unknown> = {};
  for (const field of configSpec(item)) {
    if (!field.scope) { values[field.key] = stored[field.key] ?? fieldDefault(field, item); continue; }
    const kept = stored[field.scope];
    const own = isRecord(kept) ? kept : {};
    const scoped = (isRecord(values[field.scope]) ? values[field.scope] : values[field.scope] = {}) as Record<string, unknown>;
    scoped[field.key] = own[field.key] ?? fieldDefault(field, item);
  }
  // Values the spec no longer names are kept for entries that still read them
  for (const [key, value] of Object.entries(stored)) {
    if (!(key in values)) values[key] = value;
    else if (isRecord(value) && isRecord(values[key])) values[key] = { ...value, ...values[key] };
  }
  const scoped = scope ? values[scope] : undefined;
  return isRecord(scoped) ? { ...values, ...scoped } : values;
}

const identifierOf = (item: Item.Implementation) => (item.system as { identifier?: string }).identifier || item.name.slugify({ strict: true });

type PartActivity = { id?: string, type?: string, name?: string, identifier?: string, midiProperties?: { identifier?: string },
  save?: { ability?: Iterable<string> }, check?: { ability?: Iterable<string> | string }, effects?: Iterable<{ _id?: string }> };

/** The item's activities or effects a part field offers: those its filter admits */
function partOptions(field: ConfigField, item: ConfigItem): FieldOption[] {
  if (!(item instanceof Item)) return [];
  const activities = [...((item.system as { activities?: Iterable<PartActivity> }).activities ?? [])];
  const applied = (a: PartActivity) => [...(a.effects ?? [])].map(e => e._id).filter((id): id is string => !!id);
  const config = field.filter ? configValues(item, field.scope) : {};
  const admits = (facts: Record<string, unknown>) => !field.filter || !!evalCondition(field.filter, { ...facts, config }, { errorReturn: false });
  if (field.type === "activity") {
    const abilities = (a: PartActivity) => [a.save?.ability, a.check?.ability].flatMap(v => typeof v === "string" ? [v] : [...(v ?? [])]);
    return activities.filter(a => !!a.id && admits({ id: a.id, type: a.type, name: a.name, identifier: a.midiProperties?.identifier ?? a.identifier, abilities: abilities(a), effects: applied(a) }))
      .map(a => ({ value: a.id!, label: a.name || a.type || a.id! }));
  }
  return item.effects.filter(e => !!e.id && admits({ id: e.id, name: e.name, statuses: [...e.statuses], transfer: e.transfer, enchantment: (e.type as string) === "enchantment",
    appliedBy: activities.filter(a => applied(a).includes(e.id!)).map(a => a.id) })).map(e => ({ value: e.id!, label: e.name || e.id! }));
}

export function configOptions(field: ConfigField, item?: ConfigItem): FieldOption[] {
  if (field.type === "activity" || field.type === "effect") return partOptions(field, item);
  const options = field.options;
  if (!options) return [];
  if (Array.isArray(options)) return [...options];
  if ("items" in options) {
    const owner = item instanceof Item ? item.actor : undefined;
    return (owner?.items.contents ?? []).filter(i => !!evalCondition(options.items, { type: i.type, name: i.name, identifier: identifierOf(i), system: i.system }, { errorReturn: false }))
      .map(i => ({ value: identifierOf(i), label: i.name }));
  }
  const named = options as { list: string, extra?: readonly FieldOption[] };
  return [...(named.extra ?? []), ...optionList(named.list)];
}

/** The item's settings as a schema: what the rules form draws (a select's choices read as it is drawn) */
export function configSchema(item: ConfigItem): foundry.data.fields.DataSchema {
  const f = foundry.data.fields;
  const { SelectField, ManyField } = modelFields();
  const schema: foundry.data.fields.DataSchema = {};
  for (const field of configSpec(item)) {
    const base = { required: false, label: field.label, hint: field.hint };
    const choices = () => Object.fromEntries(configOptions(field, item).map(o => [o.value, o.label]));
    // A scope's field by its path: read from the values and saved under the scope
    schema[fieldPath(field)] = field.type === "number" ? new f.NumberField({ ...base, nullable: true })
      : field.type === "checkbox" ? new f.BooleanField(base)
      : field.type === "select" || field.type === "activity" || field.type === "effect" ? new (field.multiple ? ManyField : SelectField)({ ...base, blank: true }, { choices })
      : new f.StringField({ ...base, blank: true });
  }
  return schema;
}

type NamedActivity = Activity & { name?: string, midiProperties?: { identifier?: string } };

const SETTING = "@config.";

/**
 * What an entry names through a setting ("@config.<key>"): the setting's value; anything else as it is
 * @param item the entry's item
 * @param ref what the entry names
 * @param scope the entry's settings scope
 */
export const isSettingRef = (ref: unknown): ref is string => typeof ref === "string" && ref.startsWith(SETTING);

export function settingRef(item: Item.Implementation | null | undefined, ref: unknown, scope?: string): unknown {
  if (!isSettingRef(ref)) return ref;
  return foundry.utils.getProperty(configValues(item ?? undefined, scope), ref.slice(SETTING.length));
}

/** One of an item's effects as a rule names it: by id, else by name, or through a setting ("@config.<key>") */
export function effectOf(item: Item.Implementation | null | undefined, ref: unknown, scope?: string): ActiveEffect.Implementation | undefined {
  return itemEffect(item, settingRef(item, ref, scope));
}

/** An item's activity by what a rule calls it: its id, else its identifier (midi's, when set) or its name; or through a setting ("@config.<key>") */
export function activityOf(item: Item.Implementation | undefined, ref: unknown, scope?: string): Activity | undefined {
  ref = settingRef(item, ref, scope);
  if (typeof ref !== "string" || !ref) return undefined;
  // @ts-expect-error no dnd5e-types
  const activities = item?.system.activities;
  return (activities?.get(ref) ?? activities?.find((a: NamedActivity) => [a.identifier, a.midiProperties?.identifier, a.name].includes(ref))) as Activity | undefined;
}

/** The item an entry belongs to: its own, its activity's, or the item an effect came from */
export function entryItem(f: FoundEntry): Item.Implementation | undefined {
  const document = f.document as { item?: Item.Implementation, parent?: unknown };
  if (document instanceof Item) return document as Item.Implementation;
  if (document instanceof ActiveEffect) return effectSourceItem(document as ActiveEffect.Implementation) as Item.Implementation | undefined;
  // A creature's rule an effect gave it: the effect's item
  const giver = document instanceof Actor ? entryGiver(f.entry) : undefined;
  if (giver) return effectSourceItem(giver) as Item.Implementation | undefined;
  return document.item;
}
