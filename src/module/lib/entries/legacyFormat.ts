/*
 * The entry format before actions were flat ({type, ...fields}) and `who` an object ({is}). Converts stored entries,
 * actions and whos; already-converted values pass through unchanged. Pre-release only: delete once content, tests and
 * companion modules are converted.
 */

type Obj = Record<string, unknown>;
const isObj = (value: unknown): value is Obj => !!value && typeof value === "object" && !Array.isArray(value);

/** The old key order: the engine took the first registered key the action carried, save/check first */
const LEGACY_KEYS = [
  "save", "check", "tally", "ask", "end", "actionSave", "use", "damage", "count", "modifier", "damageChange", "abort", "bonus", "heal",
  "move", "opportunityAttack", "grantAttacks", "restoreSlots", "roll", "fails", "moveArea", "cover", "perception", "transfer",
  "retarget", "state", "change", "enchant", "effect", "table", "macro"
];
const ACTIVITY_REF = "activity:";

/** The old action's own key (the first known one it carries) */
export function legacyActionKey(action: Obj, known: readonly string[] = LEGACY_KEYS): string | undefined {
  return known.find(key => key in action);
}

function nested(list: unknown): unknown {
  return Array.isArray(list) ? list.map(action => migrateAction(action)) : list;
}

const activityOf = (value: unknown) => typeof value === "string" && value.startsWith(ACTIVITY_REF) ? value.slice(ACTIVITY_REF.length) : undefined;

/** Drops undefined values */
function clean(action: Obj): Obj {
  for (const key of Object.keys(action)) if (action[key] === undefined) delete action[key];
  return action;
}

/** Already flat: its type names an action (an old damage action's `type` was a damage type) */
function isFlat(action: Obj, extraKeys: readonly string[]): boolean {
  return typeof action.type === "string" && (LEGACY_KEYS.includes(action.type) || extraKeys.includes(action.type));
}

/** An action in the flat format; `extraKeys` are registered action keys midi doesn't know (another module's), moved as `{type, value}` */
export function migrateAction(action: unknown, extraKeys: readonly string[] = []): unknown {
  if (!isObj(action) || isFlat(action, extraKeys)) return action;
  const key = legacyActionKey(action) ?? extraKeys.find(k => k in action);
  if (!key) return action;
  const { [key]: value, type: sideType, ...rest } = action;
  const out: Obj = { type: key, ...rest };
  if ("then" in rest) out.then = nested(rest.then);
  if ("else" in rest) out.else = nested(rest.else);
  const v = isObj(value) ? value : undefined;
  switch (key) {
    case "damage":
    case "heal":
      out.formula = value;
      break;
    case "save":
    case "check": {
      const ref = activityOf(value);
      if (ref !== undefined) out.activity = ref;
      else if (value === "applying" || value === true) out.applying = true;
      else if (v && "rollType" in v) out.tick = v;
      else if (v) Object.assign(out, { ability: v.ability, skill: v.skill, dc: v.dc });
      break;
    }
    case "use": {
      const ref = activityOf(value);
      if (ref !== undefined) out.activity = ref;
      else if (v) Object.assign(out, v);
      else out.overtime = value;
      break;
    }
    case "roll": out.formula = value; break;
    case "tally": out.name = value; break;
    case "macro": out.name = value; break;
    case "abort": if (typeof value === "string") out.reason = value; break;
    case "fails": out.which = value; break;
    case "modifier": out.mode = value; break;
    case "effect": out.mode = value; break;
    case "count": {
      out.counts = value;
      if ("effect" in rest) { out.replacement = rest.effect; delete out.effect; }
      break;
    }
    case "enchant": {
      out.item = value;
      if ("effect" in rest) { out.profile = rest.effect; delete out.effect; }
      break;
    }
    case "cover":
      if (v) out.ignore = v.ignore; else out.level = value;
      break;
    case "retarget":
      if (v) Object.assign(out, { to: v.to, orLose: v.orLose }); else out.to = value;
      break;
    case "transfer":
      if (v) { const { type, ...fields } = v; Object.assign(out, fields, type !== undefined ? { damageType: type } : {}); }
      break;
    case "damageChange":
      if (v) { const { types, ...fields } = v; Object.assign(out, fields, types !== undefined ? { damageTypes: types } : {}); }
      break;
    case "change":
      if (v) { const { damageType, ...fields } = v; Object.assign(out, fields, damageType !== undefined ? { retype: damageType } : {}); }
      if (typeof out.components === "string") out.components = [out.components];
      break;
    case "ask":
      if (v) Object.assign(out, v);
      break;
    case "table":
      if (typeof value === "string") out.uuid = value;
      else if (v) {
        const { table, rows, ...fields } = v;
        Object.assign(out, fields, table !== undefined ? { uuid: table } : {});
        if (Array.isArray(rows)) out.rows = rows.map(row => isObj(row) ? { ...row, do: nested(row.do) } : row);
      }
      break;
    case "state": out.values = value; break;
    case "actionSave": out.details = value; break;
    case "end": case "opportunityAttack": break;
    // Object values whose fields don't collide: spread
    case "move": case "grantAttacks": case "restoreSlots": case "moveArea": case "perception": case "bonus":
      if (v) Object.assign(out, v);
      break;
    // Another module's action: an object's fields spread, anything else its `value`
    default:
      if (v) Object.assign(out, v); else out.value = value;
  }
  // A damage or healing type given beside the action
  if (sideType !== undefined) out[key === "heal" ? "healingType" : "damageType"] = sideType;
  // The type, the action's own fields, then the controls it had beside them
  const own = Object.keys(out).filter(k => k !== "type" && !(k in rest));
  return clean(Object.fromEntries([["type", key], ...own.map(k => [k, out[k]]), ...Object.keys(rest).filter(k => k in out).map(k => [k, out[k]])]));
}

/** A who in the object format */
export function migrateWho(who: unknown): unknown {
  if (Array.isArray(who)) return who.map(migrateWho);
  if (typeof who === "string") return { is: who };
  if (isObj(who) && !("is" in who)) return { is: "near", ...who };
  return who;
}

/** An entry with flat actions and an object who */
export function migrateEntry(entry: unknown, extraKeys: readonly string[] = []): unknown {
  if (!isObj(entry)) return entry;
  const out: Obj = { ...entry };
  if ("who" in out && out.who !== undefined) out.who = migrateWho(out.who);
  if (Array.isArray(out.do)) out.do = out.do.map(action => migrateAction(action, extraKeys));
  return out;
}

/** True when anything in the entries is still in the old format */
export function isLegacyEntries(entries: unknown): boolean {
  if (!Array.isArray(entries)) return false;
  return JSON.stringify(entries.map(entry => migrateEntry(entry))) !== JSON.stringify(entries);
}
