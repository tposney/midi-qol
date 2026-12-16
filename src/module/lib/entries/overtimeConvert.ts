/*
 * An OverTime change's spec (`turn=start, damageRoll=2d6, saveAbility=con, saveDC=15`) as the rules that say the same,
 * in the entries' own actions (save / check / damage, count, end) rather than the parsed spec midi runs an unconverted
 * change with (overtime.ts). Pure: the split fields in (utils splitOvertimeSpec), entries and what couldn't be said out.
 */

export interface OvertimeCount { count: number, mode: "remove" | "permanent", consecutive: boolean, effectSpec?: string }

type Action = Record<string, unknown>;
export interface ConvertedEntry { id: string, on: string, label?: string, if?: string, do: Action[] }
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
 * stem. A spec the entries can't say in full is still converted, with what was left out in `problems`.
 */
export function overtimeAsEntries(fields: Record<string, string>, counts: { save?: OvertimeCount, fail?: OvertimeCount } = {}, id = "overtime"): OvertimeConversion {
  const problems: string[] = [];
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
