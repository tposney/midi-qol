/*
 * An OverTime change's spec (`turn=start, damageRoll=2d6, saveAbility=con, saveDC=15`) as the rules that say the same,
 * in the entries' own actions (save / check / damage, count, end, take) rather than the parsed spec midi runs an unconverted
 * change with (overtime.ts). Pure: the split fields in (utils splitOvertimeSpec), entries and what couldn't be said out.
 *
 * A spec reads the bearer's roll data bare; a rule names every creature. Its conditions (applyCondition, condition,
 * removeCondition) and formulas (saveDC, damageRoll) are written in the rule's names:
 * - `##name` (DAE: the bearer's, live) and a condition's bare name (`attributes.hp.value`): `self.name`;
 * - `@name` of a creature's roll data: on an item's effect that a use applies, DAE fills it from the caster as it is
 *   applied, so it is `@origin.name` (the caster's, read when the rule runs); on a transfer effect, or an effect
 *   already on a creature (what DAE would fill is filled), it is read from the bearer at each tick: `@self.name`;
 * - `@attributes.spell.dc` on an item's applied effect: `@origin.dc` (the DC recorded when it was applied);
 *   `@spellLevel` and `@item.level`: `@origin.spellLevel`;
 * - `target` (the bearer, in a spec): `self`; `flags.midiqol`: `midiFlags`.
 * Left as written: `@stackCount`, `@item.*` other than its level, a macro's name, and whatever is not a creature's name.
 */

import { CREATURE_ONLY_NAMES, DEFAULT_CREATURE_KEYS, renameHeads } from "./bareNames.js";

export interface OvertimeNames {
  /** Whose data a spec's `@name` is: "origin" (an item's effect a use applies, the default) or "self" (a transfer effect, an effect on a creature) */
  caster?: "origin" | "self";
  /** A creature's roll data keys (default: dnd5e's) */
  creatureKeys?: Iterable<string>;
}

/** A spec's condition or formula in a rule's names */
export function inRuleNames(text: string, condition: boolean, names: OvertimeNames = {}): string {
  const caster = names.caster ?? "origin";
  const keys = new Set([...(names.creatureKeys ?? DEFAULT_CREATURE_KEYS), ...CREATURE_ONLY_NAMES]);
  keys.delete("source");
  let out = text.replace(/flags\.midiqol\b/g, "midiFlags").replace(/##(?=[A-Za-z_])/g, condition ? "self." : "@self.");
  if (caster === "origin") out = out.replace(/@attributes\.spell\.dc\b/g, "@origin.dc");
  out = out.replace(/@(spellLevel|item\.level)\b/g, "@origin.spellLevel");
  return renameHeads(out, condition, (name, ref) => name === "target" ? "self" : !keys.has(name) ? undefined : ref ? `${caster}.${name}` : `self.${name}`);
}

export interface OvertimeCount { count: number, mode: "remove" | "permanent", consecutive: boolean, effectSpec?: string }

type Action = Record<string, unknown>;
export interface ConvertedEntry { id: string, on: string, label?: string, offer?: string, if?: string, do: Action[] }
export interface OvertimeConversion { entries: ConvertedEntry[], problems: string[] }

const truthy = (value: string | undefined, fallback: boolean) => value === undefined ? fallback : value === "true" || value === "1";
const unquote = (value: string | undefined) => value?.replace(/^(["'`])(.*)\1$/, "$2");
const list = (value: string | undefined) => (value ?? "").split("|").map(v => v.trim().toLowerCase()).filter(Boolean);
const numberOr = (value: string) => /^\d+(\.\d+)?$/.test(value.trim()) ? Number(value) : value.trim();

const ROLL_MODES: Record<string, string> = { roll: "publicroll", publicroll: "publicroll", public: "publicroll", gmroll: "gmroll", gm: "gmroll", blindroll: "blindroll", blind: "blindroll", selfroll: "selfroll", self: "selfroll" };

/** What a count reached does (overtime.ts's count action) */
function counted(kind: "saves" | "fails", count: OvertimeCount | undefined, other: OvertimeCount | undefined): Action[] {
  if (!count) return kind === "saves" ? [{ type: "count", counts: "saves" }] : [];
  // One save ending it, nothing applied in its place: said as it is
  if (kind === "saves" && count.count === 1 && count.mode === "remove" && !count.effectSpec && !other) return [{ type: "end" }];
  return [{ type: "count", counts: kind, max: count.count, mode: count.mode, ...(count.effectSpec ? { replacement: count.effectSpec } : {}),
    ...(other?.consecutive ? { reset: other.count } : {}) }];
}

/**
 * The entries for one spec. `counts`: its saveCount / failCount parsed (utils parseCountAction). `id`: the entries' id
 * stem. `names`: whose data its `@name` references were. A spec the entries can't say in full is still converted, with
 * what was left out in `problems`.
 */
export function overtimeAsEntries(given: Record<string, string>, counts: { save?: OvertimeCount, fail?: OvertimeCount } = {}, id = "overtime", names: OvertimeNames = {}): OvertimeConversion {
  const problems: string[] = [];
  const fields = { ...given };
  for (const key of ["applyCondition", "condition", "removeCondition"]) if (fields[key]) fields[key] = inRuleNames(fields[key], true, names);
  for (const key of ["saveDC", "damageRoll"]) if (fields[key]) fields[key] = inRuleNames(fields[key], false, names);
  const turn = fields.turn === "end" ? "turnEnd" : "turnStart";
  const abilities = list(fields.saveAbility);
  const kinds = list(fields.rollType);
  const kind = kinds[0] ?? (abilities.length ? "save" : "damage");
  if (kinds.length > 1) problems.push(`rollType=${fields.rollType}: only "${kind}" is kept`);
  const label = unquote(fields.name ?? fields.label);
  const condition = fields.applyCondition ?? fields.condition;
  const hasDC = !!fields.saveDC?.trim();
  const rolls = kind !== "damage" && abilities.length > 0 && hasDC;
  if (kind !== "damage" && !rolls) problems.push("a save or check needs saveAbility and saveDC: only its damage is kept");

  // The tick's card and how it is rolled
  const card: Action = {
    ...(label ? { label } : {}),
    ...(unquote(fields.chatFlavor) ? { flavor: unquote(fields.chatFlavor) } : {}),
    ...(fields.rollMode && ROLL_MODES[fields.rollMode.toLowerCase()] ? { rollMode: ROLL_MODES[fields.rollMode.toLowerCase()] } : {}),
    ...(truthy(fields.killAnim, false) ? { killAnim: true } : {}),
    ...(fields.macro ? { macro: fields.macro } : {}),
    ...(truthy(fields.saveMagic, false) ? { magic: true } : {}),
    ...(truthy(fields.allowIncapacitated, false) ? { incapacitated: true } : {})
  };
  if (fields.rollMode && !ROLL_MODES[fields.rollMode.toLowerCase()]) problems.push(`rollMode=${fields.rollMode}: not a roll mode`);
  for (const key of ["fastForwardDamage", "fastForwardAttack", "autoRollAttack", "autoRollDamage"])
    if (fields[key] !== undefined && !truthy(fields[key], true)) problems.push(`${key}=${fields[key]}: a rule's tick always rolls by itself`);
  // An unconverted tick's damage is once per stack unless its formula counts the stacks itself
  const damage: Action = fields.damageRoll ? {
    formula: fields.damageRoll, ...(fields.damageType ? { damageType: fields.damageType } : {}),
    ...(fields.damageRoll.includes("@stackCount") ? {} : { perStack: true })
  } : {};
  const onSave = fields.saveDamage === "halfdamage" ? "half" : fields.saveDamage === "fulldamage" ? "full" : undefined;

  const roll = (): Action => ({
    type: kind === "save" ? "save" : "check",
    ...(kind === "skill" ? { skill: abilities.length === 1 ? abilities[0] : abilities } : { ability: abilities.length === 1 ? abilities[0] : abilities }),
    dc: numberOr(fields.saveDC), ...card
  });
  const passed = kind === "save" ? "ifSaved" : "ifPassed";
  const withDamage = (action: Action): Action => {
    if (!fields.damageRoll) return action;
    if (action.type !== "save") { problems.push("damage on a check: dealt as its own action, whatever the check's result"); return action; }
    return { ...action, damage: damage.formula, ...(damage.damageType ? { damageType: damage.damageType } : {}), ...(onSave ? { onSave } : {}),
      ...(damage.perStack ? { perStack: true } : {}), ...(truthy(fields.damageBeforeSave, false) ? { damageFirst: true } : {}) };
  };
  const damageAction = (): Action => ({ type: "damage", ...damage, ...card });
  const entry = (suffix: string, on: string, actions: Action[]): ConvertedEntry =>
    ({ id: `${id}${suffix}`, on, ...(label ? { label } : {}), ...(condition ? { if: condition } : {}), do: actions });
  // Ends the effect once its condition holds, after the tick
  const removal: Action[] = fields.removeCondition ? [{ type: "end", if: fields.removeCondition }] : [];

  const entries: ConvertedEntry[] = [];
  const actionSave = fields.actionSave !== undefined && !["0", "false"].includes(fields.actionSave);
  if (!rolls) {
    if (fields.damageRoll || fields.macro || removal.length) entries.push(entry("", turn, [...(fields.damageRoll || fields.macro ? [damageAction()] : []), ...removal]));
    else problems.push("nothing to do each turn");
  } else if (actionSave) {
    // The bearer's own action: a feature on it rolls the save, a success ends the effect; the damage stays the turn's
    entries.push(entry("-action", "action", [{ ...roll(), [passed]: [{ type: "end" }] }]));
    // Its action not used by its turn's end: asked whether to take it then, before the turn's damage
    const unspent = "self.economy.left.action";
    entries.push({ ...entry("-ask", "turnEnd", [{ type: "take", rule: `${id}-action` }]), offer: "ask", if: condition ? `(${condition}) && ${unspent}` : unspent });
    if (fields.damageRoll || removal.length) entries.push(entry("", turn, [...(fields.damageRoll ? [damageAction()] : []), ...removal]));
    if (counts.save || counts.fail) problems.push("saveCount / failCount with an action save: the first success ends it");
  } else {
    const rolled = withDamage(roll());
    const save = counts.save ?? (counts.fail ? undefined : { count: 1, mode: "remove" as const, consecutive: false });
    const then = counted("saves", save, counts.fail);
    const otherwise = counts.fail ? counted("fails", counts.fail, save) : save?.consecutive ? [{ type: "count", counts: "saves", reset: save.count, only: "reset" }] : [];
    entries.push(entry("", turn, [{ ...rolled, [passed]: then, ...(otherwise.length ? { ifFailed: otherwise } : {}) },
      ...(rolled.type !== "save" && fields.damageRoll ? [damageAction()] : []), ...removal]));
  }
  if (fields.itemName) problems.push(`itemName=${fields.itemName}: not used`);
  return { entries, problems };
}
