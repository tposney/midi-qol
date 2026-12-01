import { i18n } from "../../midi-qol.js";
import type { ActionField } from "../lib/entries/engine.js";
import type { EntryAction } from "../lib/entries/types.js";
import { creatureSentence, knownCreature } from "../lib/entries/creatureWords.js";

/*
 * The entry editor's stand-alone helpers: an action's fields read from and written to its stored value, an action
 * found by its card's path, and which chip of an activity's card shows which field. No editor state.
 */

export type TableRowData = { range?: number[], label?: string, do?: EntryAction[] } & Record<string, unknown>;

/** A table action's rows (its inline rows; none for a world table) */
export function rowsOf(action: unknown): TableRowData[] | undefined {
  const rows = (action as { type?: string } | undefined)?.type === "table" ? getByPath(action, "rows") : undefined;
  return Array.isArray(rows) ? rows as TableRowData[] : undefined;
}

/** An action by its card path (`0`, `0_then_1`, a table row's `0_row2_1`): the list it is in and its index */
export function locateAction(root: EntryAction[], path: string): { list: EntryAction[], index: number } | undefined {
  const parts = path.split("_");
  let list = root;
  let index = Number(parts[0]);
  for (let i = 1; i < parts.length; i += 2) {
    const row = /^row(\d+)$/.exec(parts[i]);
    const nested = row ? rowsOf(list[index])?.[Number(row[1])]?.do : (list[index] as Record<string, unknown> | undefined)?.[parts[i]];
    if (!Array.isArray(nested)) return undefined;
    list = nested as EntryAction[];
    index = Number(parts[i + 1]);
  }
  return Number.isInteger(index) && list[index] !== undefined ? { list, index } : undefined;
}

/** A select's value for a stored value none of its options is; an effectRef's "everything this item applied" */
export const CUSTOM = "__custom__";

export const APPLIED = "__applied__";

/** Field types whose widget is a text box: a value they can't show is its JSON there */
export const TEXT_TYPES = new Set<ActionField["type"]>(["string", "formula", "condition", "number", "list", "pairs"]);

export const isPlain = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

export const isPrimitive = (v: unknown) => ["string", "number", "boolean"].includes(typeof v);

export type FieldOption = { value: string, label: string };

/** How a stored value shows in its field's widget: the widget's value; `custom` when the widget can't show it */
export function shownValue(field: ActionField, value: unknown, options: readonly FieldOption[] = []): { text: string | boolean, custom: boolean } {
  const plain = (text: string | boolean) => ({ text, custom: false });
  const custom = () => ({ text: TEXT_TYPES.has(field.type) ? JSON.stringify(value) : CUSTOM, custom: true });
  if (value === undefined || value === null) return plain(field.type === "boolean" ? false : "");
  switch (field.type) {
    case "boolean": return plain(!!value);
    case "number": return typeof value === "number" ? plain(String(value)) : custom();
    case "list": return [value].flat().every(isPrimitive) ? plain([value].flat().join(", ")) : custom();
    case "pairs": return isPlain(value) && Object.values(value).every(isPrimitive)
      ? plain(Object.entries(value).map(([k, v]) => `${k}: ${v}`).join(", ")) : custom();
    case "tristate": return typeof value === "boolean" ? plain(String(value)) : custom();
    case "effectRef":
      if (isPlain(value) && "origin" in value) return plain(APPLIED);
      return typeof value === "string" && options.some(o => o.value === value) ? plain(value) : custom();
    case "select":
    case "activity":
      return typeof value === "string" && (value === "" || options.some(o => o.value === value)) ? plain(value) : custom();
    default: return typeof value === "string" || typeof value === "number" ? plain(String(value)) : custom();
  }
}

/** A widget's text read back as the field's value (undefined: nothing) */
export function parsedValue(field: ActionField, text: string, wasCustom: boolean): unknown {
  // "+1" stays text: a signed number adds, a plain one sets (state)
  const numeric = (v: string): unknown => field.numeric && Number.isNumeric(v) && !/^[+-]/.test(v.trim()) ? Number(v) : v;
  if (wasCustom && TEXT_TYPES.has(field.type)) {
    try { return JSON.parse(text); } catch { /* typed over: read as the field's own kind */ }
  }
  switch (field.type) {
    case "number": return text.trim() === "" || Number.isNaN(Number(text)) ? undefined : Number(text);
    case "list": return text.split(",").map(v => v.trim()).filter(Boolean);
    case "pairs": {
      const pairs: Record<string, unknown> = {};
      for (const part of text.split(",")) {
        const at = part.indexOf(":");
        const name = at > 0 ? part.slice(0, at).trim() : "";
        if (name) pairs[name] = numeric(part.slice(at + 1).trim());
      }
      return pairs;
    }
    case "tristate": return text === "true" ? true : text === "false" ? false : undefined;
    case "effectRef": return text === APPLIED ? { origin: "this item" } : text || undefined;
    default: return text === "" ? undefined : numeric(text);
  }
}

/** A value by path; undefined through anything that isn't an object (a `cover` level has no `ignore`) */
export function getByPath(target: unknown, path: string): unknown {
  let at = target;
  for (const part of path.split(".")) {
    if (!isPlain(at)) return undefined;
    at = at[part];
  }
  return at;
}

export function deleteByPath(target: Record<string, unknown>, path: string) {
  const parts = path.split(".");
  const parent = parts.length > 1 ? getByPath(target, parts.slice(0, -1).join(".")) : target;
  if (isPlain(parent)) delete parent[parts.at(-1)!];
}

/** Sets a value by path, making an object of anything on the way that isn't one (a `cover` level given an `ignore`) */
export function setByPath(target: Record<string, unknown>, path: string, value: unknown) {
  const parts = path.split(".");
  let at = target;
  for (const part of parts.slice(0, -1)) {
    if (!isPlain(at[part])) at[part] = {};
    at = at[part] as Record<string, unknown>;
  }
  at[parts.at(-1)!] = value;
}

/** A listed value's words: the field's own (Entries.Option.<path>.<value>), else shared (Entries.Option.<value>), else the value */
/** A field's option in words: `midi-qol.Entries.Option.<action>.<field>.<value>`, else shared by field name, else by value */
export function optionLabel(path: string, value: string, action?: string): string {
  const keys = [...(action ? [`midi-qol.Entries.Option.${action}.${path}.${value}`] : []), `midi-qol.Entries.Option.${path}.${value}`, `midi-qol.Entries.Option.${value}`];
  for (const key of keys) if (game.i18n?.has(key)) return i18n(key);
  return ["by", "to", "for"].includes(path) && knownCreature(value) ? creatureSentence(value) : value;
}

/** The part of an entry a sentence chip edits: who, its condition, its choice, or one action (by its card's path) */
export function onlyPart(focus: string): string | undefined {
  if (["who", "if", "choose"].includes(focus)) return focus;
  const action = /^act\.([^.]+)\./.exec(focus);
  return action ? `action:${action[1]}` : undefined;
}

/** Of a card's fields, the ones a chip edits (its data-field): what its in-place editor shows */
export function chipFields(fields: Record<string, unknown>, field: string): Record<string, unknown> {
  if ("contributed" in fields) return { contributed: fields.contributed };
  // What happens to the target: the roll, and that roll's own fields
  if (field === "roll") return { roll: fields.roll, save: fields.save, check: fields.check };
  if (field === "target") return { target: fields.target };
  if (field === "newEffect") return { newEffect: fields.newEffect };
  if (field === "area") return { area: fields.area };
  if (field === "basics") return { basics: fields.basics };
  if (field === "weapon") return { weapon: fields.weapon };
  if (field === "trigger") return { trigger: fields.trigger };
  if (field.startsWith("onuse.")) return { onUse: fields.onUse };
  if (field.startsWith("area.")) return { areaGroup: fields.areaGroup };
  if (field === "save") return { save: fields.save };
  if (field === "dc") return fields.save ? { save: fields.save } : { check: fields.check };
  if (field === "check") return { check: fields.check };
  if (field === "healing") return { healing: fields.healing };
  const part = /^part\.(\d+)$/.exec(field);
  if (part) {
    const row = (fields.parts as { i: number }[] | undefined)?.find(p => p.i === Number(part[1]));
    return row ? { parts: [row] } : { empty: true };
  }
  const effect = /^effect\.(.+)$/.exec(field);
  if (effect) {
    const row = (fields.effects as { id: string }[] | undefined)?.find(e => e.id === effect[1]);
    return row ? { effects: [{ ...row, removable: true }] } : { empty: true };
  }
  return { empty: true };
}

/** The chip of an activity's card that shows a stored field (an overlay's change is marked on it) */
export function chipField(path: string): string | undefined {
  if (/^(save|check)\.dc\b/.test(path)) return "dc";
  if (/^(attack|save|check)\b/.test(path)) return "roll";
  if (/^(target|range)\b/.test(path)) return "target";
  const part = /^damage\.parts\.(\d+)\b/.exec(path);
  if (part) return `part.${part[1]}`;
  if (path === "damage.includeBase") return "weapon";
  if (/^healing\b/.test(path)) return "healing";
  if (/^(activation|duration|uses|consumption)\b/.test(path)) return "basics";
  if (/^midiProperties\.triggeredActivity/.test(path)) return "trigger";
  if (/^regionBehavior\b/.test(path)) return "area";
  return undefined;
}

/** The card field a built-in part edits (its chip's data-field) */
export function cardFieldName(part: string): string {
  if (part.startsWith("part.")) return `card.${part}.formula`;
  if (part.startsWith("effect.")) return `card.${part}`;
  const named: Record<string, string> = { trigger: "trigger.activity", target: "target.preset", roll: "rollKind", save: "saveAbility", check: "checkAbility", dc: "dcCalculation", healing: "healing.formula" };
  return `card.${named[part] ?? part}`;
}
