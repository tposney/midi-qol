import { nearWhoKey } from "./activityCard.js";
import type { ActionSentence, ActionWords } from "./engine.js";
import { changeSpec } from "./actionFields.js";

/*
 * midi's actions in words: each a sentence over its own fields, given the words a sentence is made of (ActionWords).
 * A module's action reads by the same route (registerAction's `sentence`).
 */

let w: ActionWords;
interface Context { activities?: { id: string, name?: string }[] }
const sentence = (make: (a: Record<string, unknown>, context: Context) => string): ActionSentence => (action, words, context) => { w = words; return make(action, context); };
const has = (key: string) => w.has(`midi-qol.Sentence.${key}`);
const say = (key: string, data: Record<string, unknown> = {}) => w.say(`midi-qol.Sentence.${key}`, data);
const part = (value: unknown) => (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
const target = (to: unknown, fallback: string) => w.creature(to, fallback);
const friendlyFormula = (value: unknown) => w.formula(value);
const labelOf = (table: string, id: unknown) => w.label(table, id);
const rolls = (value: unknown) => w.rolls(value);
const or = (items: string[]) => w.or(items);
const and = (items: string[]) => w.and(items);
const activityName = (ref: unknown, _context: Context) => w.activity(ref);
const rollSpec = (action: Record<string, unknown>, check: boolean, _context: Context) => w.rollSpec(action, check);

/** `{ type: "effect", mode: "remove", what: <filter> }` in words (lib/entries/effectFilter.ts): Dispel Magic, Remove Curse... */
function effectFilterWords(f: Record<string, unknown>, to: string): string {
  const names = (key: string, table: string) => (Array.isArray(f[key]) ? f[key] as string[] : []).map(id => labelOf(table, id));
  if (f.spell) {
    const level = f.maxLevel === undefined ? "" : friendlyFormula(f.maxLevel);
    return say(level ? "Action.effectFilter.spells" : "Action.effectFilter.allSpells", { level, to }) + (f.check ? ` ${say("Action.effectFilter.check")}` : "");
  }
  const statuses = names("statuses", "conditionTypes");
  const from = names("fromTypes", "creatureTypes");
  if (statuses.length) return say(from.length ? "Action.effectFilter.statusesFrom" : "Action.effectFilter.statuses", { to, statuses: or(statuses), from: or(from) });
  const changes = Array.isArray(f.changes) ? (f.changes as string[]).join(", ") : "";
  return say("Action.effectFilter.changes", { to, changes });
}

export const MIDI_ACTION_SENTENCES: Readonly<Record<string, ActionSentence>> = {
  damage: sentence(a => {
    if (a.formula === "activity") return say("Action.damageActivity", { to: target(a.to, "target") });
    return say("Action.damage", { formula: friendlyFormula(a.formula), type: a.damageType ? (String(a.damageType).startsWith("@") ? friendlyFormula(a.damageType) : labelOf("damageTypes", a.damageType)) : "", to: target(a.to, w.atUse ? "target" : "self") }).replace(/\s+/g, " ");
  }),
  heal: sentence(a => {
    return say("Action.heal", { formula: friendlyFormula(a.formula), to: target(a.to, w.atUse ? "target" : "self") });
  }),
  bonus: sentence(a => {
    const b = a;
    const kind = has(`Action.bonus.${b.kind}`) ? String(b.kind) : "other";
    return say(`Action.bonus.${kind}`, { formula: friendlyFormula(b.formula ?? ""), mode: b.mode ?? "", keep: b.keep ?? "", kind: b.kind ?? "", rolls: rolls(a.rolls) });
  }),
  modifier: sentence(a => {
    const who = a.for ? ` ${say("For", { who: target(a.for, "self") })}` : "";
    return say(has(`Action.modifier.${a.mode}`) ? `Action.modifier.${a.mode}` : "Action.modifier.other", { modifier: a.mode, value: a.value ?? "", rolls: rolls(a.rolls) }) + who;
  }),
  damageChange: sentence(a => {
    const c: Record<string, unknown> = { ...a, types: a.damageTypes };
    const what = c.multiplier !== undefined ? say("Action.damageChange.multiplier", { n: friendlyFormula(c.multiplier) })
      : say(has(`Action.damageChange.${c.stage}`) ? `Action.damageChange.${c.stage}` : "Action.damageChange.other", { amount: friendlyFormula(c.amount ?? ""), stage: c.stage ?? "" });
    const types = Array.isArray(c.types) && c.types.length ? ` (${and(c.types.map(t => labelOf("damageTypes", t)))})` : "";
    return what + types + (a.for ? ` ${say("For", { who: target(a.for, "target") })}` : "");
  }),
  transfer: sentence(a => {
    const t = a;
    const amount = t.amount === undefined || t.amount === "all" ? say("Action.transfer.all") : t.amount === "half" ? say("Action.transfer.half") : friendlyFormula(t.amount);
    return say(t.keep ? "Action.transfer.copy" : "Action.transfer.move", { amount, to: has(`Action.transfer.to.${t.to}`) ? say(`Action.transfer.to.${t.to}`) : target(t.to === "bearer" ? "bearer" : "origin", "origin") });
  }),
  retarget: sentence(a => {
    const r = a;
    return say(`Action.retarget.${has(`Action.retarget.${r.to}`) ? r.to : "choose"}`) + (r.orLose ? ` ${say("Action.retarget.orLose")}` : "");
  }),
  effect: sentence(a => {
    if (a.mode === "remove" && a.what && typeof a.what === "object" && !("origin" in a.what)) return effectFilterWords(part(a.what), target(a.to, "self"));
    const what = a.what && typeof a.what === "object" ? say("Action.effect.applied") : String(a.what ?? "?");
    const words = say(a.mode === "remove" ? "Action.effect.remove" : "Action.effect.apply", { what, to: target(a.to, "self") });
    return a.mode !== "remove" && typeof a.expiry === "string" && a.expiry ? `${words} ${say(`Action.effect.until.${a.expiry}`)}` : words;
  }),
  end: sentence(a => {
    return say("Action.end");
  }),
  fails: sentence(a => {
    const which = a.which === "triggering" ? "triggering" : "use";
    const forList = [a.for ?? []].flat().map(String);
    if (!forList.length) return say(`Action.fails.${which}`);
    return say(`Action.fails.${which}For`, { who: and(forList.map(f => f === "self" ? target("self", "self") : say("Action.fails.forTargets"))) });
  }),
  // Worded as an entry's own choice is
  ask: sentence(a => {
    const spec = a as { label?: string, options?: unknown[] };
    const options = (spec.options ?? []).map(o => typeof o === "string" ? o : (o as { label?: string, value?: string }).label ?? (o as { value?: string }).value ?? "");
    return [say("Choose"), say("Choice.option", { label: spec.label ?? "" }), ...(options.length ? [say("Choice.From", { options: or(options) })] : [])].join(" ");
  }),
  enchant: sentence(a => say(a.remove === true ? "Action.enchantRemove" : "Action.enchant", { item: String(a.item || "?"), effect: a.profile ? ` (${a.profile})` : "" })),
  abort: sentence(a => {
    return say("Action.abort", { reason: a.reason ? `: ${a.reason}` : "" });
  }),
  save: sentence((a, context) => {
    const by = a.by ? `${target(a.by, "self")}: ` : "";
    const damage = a.damage ? ` ${say("Action.saveDamage", { formula: friendlyFormula(a.damage), type: a.damageType ? labelOf("damageTypes", a.damageType) : "" }).replace(/\s+/g, " ")}` : "";
    return by + rollSpec(a, false, context) + damage;
  }),
  check: sentence((a, context) => {
    return (a.by ? `${target(a.by, "self")}: ` : "") + rollSpec(a, true, context);
  }),
  use: sentence((a, context) => {
    if (!a.activity) return say("Action.use", { activity: String(a.overtime ?? "?") });
    if (!a.to && !a.near) return say("Action.use", { activity: activityName(a.activity, context) });
    // The card's Then line's words (one set for both)
    const card = (key: string, data: Record<string, string> = {}) => game.i18n?.format(`midi-qol.EntryEditor.${key}`, data) ?? key;
    const near = part(a.near);
    const to = String(a.to ?? "targets");
    const targets = to === "near"
      ? card("Activity.Then.near", { max: friendlyFormula(near.max ?? 1), who: card(nearWhoKey(near.disposition)), within: String(near.within ?? 30) })
      : to === "target" ? say("Action.useTo.target")
      : card(`Activity.Then.to.${["targets", "hitTargets", "missedTargets", "failedSaves", "saveTargets", "self", "retarget"].includes(to) ? to : "targets"}`);
    const chain = a.chain ? `, ${card("Activity.Then.chain", { n: friendlyFormula(a.chain) })}` : "";
    return say("Action.useOn", { activity: activityName(a.activity, context), targets }) + chain;
  }),
  moveArea: sentence(a => {
    const m = a;
    return say(m.teleport ? "Action.moveArea.teleport" : "Action.moveArea.move", { n: friendlyFormula(m.within ?? 30) });
  }),
  move: sentence(a => {
    const m = a;
    if (m.place === "outside") return a.to ? say("Action.move.outsideWho", { who: target(a.to, "target") }) : say("Action.move.outside");
    if (m.place === "inside" || m.place === "beside")
      return say(`Action.move.${m.place}`, { who: target(a.to, "target"), from: say(`Action.move.from.${has(`Action.move.from.${m.from}`) ? m.from : "user"}`) });
    const kind = m.pull !== undefined ? "pull" : m.slide !== undefined ? "slide" : "push";
    const from = say(`Action.move.from.${has(`Action.move.from.${m.from}`) ? m.from : "user"}`);
    return say(`Action.move.${kind}`, { who: target(a.to, "target"), n: friendlyFormula(m[kind] ?? "?"), from });
  }),
  opportunityAttack: sentence(a => {
    return say("Action.opportunityAttack");
  }),
  restoreSlots: sentence(a => {
    const r = a;
    if (r.level !== undefined) return say("Action.restoreSlots.level", { level: friendlyFormula(r.level) });
    return say(r.maxLevel ? "Action.restoreSlots.totalMax" : "Action.restoreSlots.total", { total: friendlyFormula(r.total ?? 1), max: String(r.maxLevel ?? "") });
  }),
  roll: sentence(a => {
    return say("Action.roll", { formula: friendlyFormula(a.formula), name: String(a.as ?? "roll") });
  }),
  tally: sentence(a => {
    return say("Action.tally", { n: friendlyFormula(a.add ?? 1), name: String(a.name), per: say(`Per.${a.per === "round" ? "round" : "turn"}`) });
  }),
  grantAttacks: sentence(a => {
    const g = a;
    const filter = has(`Action.grantAttacks.filter.${g.filter}`) ? say(`Action.grantAttacks.filter.${g.filter}`) : String(g.filter ?? say("Action.grantAttacks.filter.weapon"));
    const kind = g.kind ? say(`Action.grantAttacks.kind.${g.kind}`) : say("Action.grantAttacks.kind.use");
    return say(g.spends ? "Action.grantAttacks.spends" : "Action.grantAttacks.free", { n: friendlyFormula(g.count ?? 1), filter, kind, spends: g.spends ? say(`Action.grantAttacks.kind.${g.spends}`) : "" });
  }),
  cover: sentence(a => {
    if (typeof a.level === "string") return say("Action.cover.level", { level: say(`Cover.${a.level}`) });
    return say("Action.cover.ignore", { levels: and([a.ignore ?? []].flat().map(l => say(`Cover.${l}`))) });
  }),
  perception: sentence(a => {
    return say(a.invisible === false ? "Action.perception.noInvisible" : "Action.perception.other");
  }),
  state: sentence(a => {
    return say("Action.state", { pairs: Object.entries(part(a.values)).map(([k, v]) => `${k} ${v}`).join(", ") });
  }),
  change: sentence(a => {
    return say("Action.change", { what: Object.entries(changeSpec(a)).map(([k, v]) => {
    if (k === "damageDie") return say("Change.damageDieTo", { die: String(v) });
    if (k === "damageType") return say("Change.damageTypeTo", { from: or([part(v).from ?? []].flat().map(t => labelOf("damageTypes", t))), to: friendlyFormula(part(v).to ?? "?") });
    return `${has(`Change.${k}`) ? say(`Change.${k}`) : k} ${typeof v === "object" ? JSON.stringify(v) : friendlyFormula(v)}`;
  }).join(", ") });
  }),
  macro: sentence(a => {
    const name = typeof a.name === "string" && a.name.trim() ? a.name.trim() : "ItemMacro";
    if (name === "ItemMacro") return say("Action.macroItem");
    if (name === "ActivityMacro") return say("Action.macroActivity");
    return say("Action.macro", { name: name.replace(/^Macro\./, "") });
  }),
  table: sentence(a => {
    const found = part(a.find);
    if (typeof found.name === "string" && found.name) return say("Action.tableFind", { name: found.name });
    return say("Action.table", { formula: friendlyFormula(a.formula ?? "?") });
  }),
};
