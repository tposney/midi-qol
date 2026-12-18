import type { Entry } from "./types.js";
import type { OverlayRemoval } from "./rules.js";
import { parseRuleText } from "./ruleText.js";

/*
 * An overlay applied to its base item, as stored data, with what it added and changed marked: the item view draws an
 * overlay as the item it makes. Applied as lib/entries/overlays.ts applies one to an actor's item: its changed fields
 * set, its entries given to the item, to the base's activity of the same type and name and to the base's effect of
 * the same name, the activities and effects the base lacks (or that it removes) added. Pure: no Foundry.
 */

type Stored = Record<string, unknown>;
const record = (value: unknown): Stored => value && typeof value === "object" && !Array.isArray(value) ? value as Stored : {};
const clone = <T>(value: T): T => value === undefined ? value : JSON.parse(JSON.stringify(value)) as T;
const entriesOf = (value: unknown): Entry[] => Array.isArray(value) ? value.filter(e => e && typeof e === "object") as Entry[] : [];
/** A part's midi flags (an activity's rules are its flags' entries, as an item's), made when `make` */
const midiFlags = (part: Stored, make = false): Stored => {
  const flags = record(part.flags), midi = record(flags["midi-qol"]);
  if (make) { part.flags = flags; flags["midi-qol"] = midi; }
  return midi;
};

export interface OverlayFieldChange {
  key: string;
  /** "item", or the activity's id */
  home: string;
  /** The field's path in its home ("range.units") */
  path: string;
  base: unknown;
  value: unknown;
}
export interface OverlayMarks {
  changes: OverlayFieldChange[];
  /** Ids of activities and effects the overlay adds */
  activities: string[];
  effects: string[];
  /** Entries the overlay gives: "item::<id>", "activity:<activity id>:<id>", "effect:<effect id>:<id>" */
  entries: string[];
  /** Ids of the base's activities and effects the overlay takes away */
  removed: { activities: string[], effects: string[] };
}

/** Whether a removal names an activity (its id, else type and name) or an effect (its id, else name) */
export function removalMatches(removal: OverlayRemoval, kind: "activity" | "effect", part: { type?: unknown, name?: unknown, id?: unknown, _id?: unknown }): boolean {
  if (removal.kind !== kind) return false;
  if (removal.id) return removal.id === (part.id ?? part._id);
  return removal.name === (part.name ?? "") && (kind === "effect" || removal.type === part.type);
}

/** The overlay flag's removals, as stored */
export function removalsOf(flag: unknown): OverlayRemoval[] {
  const list = record(flag).removes;
  return Array.isArray(list) ? list.filter(r => r && typeof r === "object" && (r.kind === "activity" || r.kind === "effect") && typeof r.name === "string") as OverlayRemoval[] : [];
}

/** A change's stored text as the value its field takes */
export function changeValue(value: unknown): unknown {
  if (typeof value !== "string") return value;
  const text = value.trim();
  if (text === "true") return true;
  if (text === "false") return false;
  if (/^-?\d+(\.\d+)?$/.test(text)) return Number(text);
  if (/^[[{]/.test(text)) { try { return parseRuleText(text); } catch { /* as written */ } }
  return value;
}

function getPath(object: Stored, path: string): unknown {
  let at: unknown = object;
  for (const key of path.split(".")) at = at && typeof at === "object" ? (at as Stored)[key] : undefined;
  return at;
}
function setPath(object: Stored, path: string, value: unknown): void {
  const keys = path.split(".");
  let at = object;
  for (const key of keys.slice(0, -1)) {
    if (!at[key] || typeof at[key] !== "object") at[key] = {};
    at = at[key] as Stored;
  }
  at[keys.at(-1)!] = value;
}

const entryKey = (home: string, homeId: string, id: string) => `${home}:${homeId}:${id}`;

/** The base item with the overlay applied (a copy: neither is changed), and what the overlay added and changed */
export function mergeOverlay(base: Stored, overlay: Stored): { merged: Stored, marks: OverlayMarks } {
  const merged = clone(base);
  const marks: OverlayMarks = { changes: [], activities: [], effects: [], entries: [], removed: { activities: [], effects: [] } };
  const midi = (doc: Stored) => record(record(doc.flags)["midi-qol"]);
  const flag = record(midi(overlay).overlay);

  const system = record(merged.system);
  merged.system = system;
  const activities = record(system.activities);
  system.activities = activities;
  for (const change of Array.isArray(flag.changes) ? flag.changes as { key?: string, value?: unknown }[] : []) {
    if (typeof change?.key !== "string") continue;
    const found = /^system\.activities\.([^.]+)\.(.+)$/.exec(change.key);
    const home = found ? found[1] : "item";
    const path = found ? found[2] : change.key;
    const target = found ? activities[found[1]] : merged;
    // A field of an activity the base doesn't have changes nothing
    if (!target || typeof target !== "object") continue;
    const value = changeValue(change.value);
    marks.changes.push({ key: change.key, home, path: found ? path : path.replace(/^system\./, ""), base: clone(getPath(target as Stored, path)), value });
    setPath(target as Stored, path, value);
  }

  // The item's entries
  const flags = record(merged.flags);
  merged.flags = flags;
  const own = record(flags["midi-qol"]);
  flags["midi-qol"] = own;
  const given = entriesOf(midi(overlay).entries);
  if (given.length) {
    own.entries = [...entriesOf(own.entries), ...clone(given)];
    marks.entries.push(...given.map(e => entryKey("item", "", e.id)));
  }

  // Its activities: entries for the base's of the same type and name, else the activity itself (replacing a base one it removes)
  const removes = removalsOf(flag);
  // Matched against the base's parts only: two of the overlay's parts of one name are both added (Tactical Planner's two
  // "Tactical Plan" effects), never the second taken as the first's
  const baseActivities = Object.entries(activities);
  for (const [key, raw] of Object.entries(record(record(overlay.system).activities))) {
    const activity = record(raw);
    const id = String(activity._id ?? key);
    // A part carried in a base part's place (overlayReplaces) is added, never matched by name
    const replacing = !!record(record(activity.flags)["midi-qol"]).overlayReplaces;
    const match = replacing ? undefined : baseActivities.find(([, b]) => record(b).type === activity.type && (record(b).name ?? "") === (activity.name ?? "")
      && !removes.some(r => removalMatches(r, "activity", record(b))));
    const entries = entriesOf(midiFlags(activity).entries);
    if (match) {
      const target = record(match[1]);
      const targetId = String(target._id ?? match[0]);
      if (entries.length) {
        midiFlags(target, true).entries = [...entriesOf(midiFlags(target).entries), ...clone(entries)];
        marks.entries.push(...entries.map(e => entryKey("activity", targetId, e.id)));
      }
    } else {
      activities[id] = clone(activity);
      marks.activities.push(id);
    }
  }

  // Its effects: entries for the base's with the same id (names are translated), else the effect itself
  const effects = Array.isArray(merged.effects) ? merged.effects as Stored[] : [];
  merged.effects = effects;
  const baseEffects = [...effects];
  for (const effect of Array.isArray(overlay.effects) ? overlay.effects as Stored[] : []) {
    const entries = entriesOf(midi(effect).entries);
    const match = record(midi(effect)).overlayReplaces ? undefined : baseEffects.find(e => e._id === effect._id && !removes.some(r => removalMatches(r, "effect", e)));
    if (match) {
      if (!entries.length) continue;
      const matchFlags = record(match.flags);
      match.flags = matchFlags;
      const matchMidi = record(matchFlags["midi-qol"]);
      matchFlags["midi-qol"] = matchMidi;
      matchMidi.entries = [...entriesOf(matchMidi.entries), ...clone(entries)];
      marks.entries.push(...entries.map(e => entryKey("effect", String(match._id ?? ""), e.id)));
    } else if (!midi(effect).overlayRole) {
      effects.push(clone(effect));
      marks.effects.push(String(effect._id ?? ""));
    }
  }
  // What it takes away of the base (never what it added)
  for (const [key, raw] of Object.entries(activities)) {
    if (marks.activities.includes(key) || !removes.some(r => removalMatches(r, "activity", record(raw)))) continue;
    delete activities[key];
    marks.removed.activities.push(key);
  }
  for (let i = effects.length - 1; i >= 0; i--) {
    const effect = effects[i];
    if (marks.effects.includes(String(effect._id ?? "")) || !removes.some(r => removalMatches(r, "effect", effect))) continue;
    effects.splice(i, 1);
    marks.removed.effects.unshift(String(effect._id ?? ""));
  }
  // It is the item now, not an overlay
  delete own.overlay;
  return { merged, marks };
}
