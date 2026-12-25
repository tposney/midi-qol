import type { ActionSentence, ActionWords } from "./engine.js";
import { changeSpec } from "./actionFields.js";
import { registeredGenericActions } from "../../services/genericActions/registry.js";

/*
 * midi's actions in words: each a sentence over its own fields, given the words a sentence is made of (ActionWords).
 * A module's action reads by the same route (registerAction's `sentence`). An action whose words are one text over
 * its fields has a template instead (sentenceTemplates.ts; lang `midi-qol.Template.<type>`).
 */

let w: ActionWords;
/** Whom a use action's "near" targets are, as the lang key of their words */
const nearWhoKey = (disposition: unknown) => `Activity.Target.who.${disposition === "enemy" ? "enemys" : disposition === "ally" ? "allys" : "creatures"}`;
interface Context { activities?: { id: string, name?: string }[] }
const sentence = (make: (a: Record<string, unknown>, context: Context) => string): ActionSentence => (action, words, context) => { w = words; return make(action, context); };
const has = (key: string) => w.has(`midi-qol.Sentence.${key}`);
const say = (key: string, data: Record<string, unknown> = {}) => w.say(`midi-qol.Sentence.${key}`, data);
const part = (value: unknown) => (value && typeof value === "object" ? value : {}) as Record<string, unknown>;
const target = (to: unknown, fallback: string) => w.creature(to, fallback);
const friendlyFormula = (value: unknown) => w.formula(value);
const labelOf = (table: string, id: unknown) => w.label(table, id);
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
  // Its ordinary forms are templates (midi-qol.Template.effect); a removal by filter (Dispel Magic) is said here
  effect: sentence(a => a.what && typeof a.what === "object" && !("origin" in a.what) ? effectFilterWords(part(a.what), target(a.to, "self")) : ""),
  // Worded as an entry's own choice is
  ask: sentence(a => {
    const words = w.choice(a);
    return [say("Choose"), words.what, words.from].filter(Boolean).join(" ");
  }),
  use: sentence((a, context) => {
    if (!a.activity) return say("Action.use", { activity: String(a.overtime ?? "?") });
    const placed = a.place === "target" ? ` ${say("Action.usePlace")}` : a.place === "area" ? ` ${say("Action.usePlaceArea")}` : a.place === "random" ? ` ${say("Action.usePlaceRandom")}` : "";
    if (!a.to && !a.near) return say("Action.use", { activity: activityName(a.activity, context) }) + placed;
    // The card's Then line's words (one set for both)
    const card = (key: string, data: Record<string, string> = {}) => game.i18n?.format(`midi-qol.EntryEditor.${key}`, data) ?? key;
    const near = part(a.near);
    const to = String(a.to ?? "targets");
    const targets = to === "near"
      ? card("Activity.Then.near", { max: friendlyFormula(near.max ?? 1), who: card(nearWhoKey(near.disposition)), within: String(near.within ?? 30) })
      : to === "target" ? say("Action.useTo.target")
      : to === "area" ? say("Action.useTo.area")
      // Not at a use's events: the bearer or owner, not "the user"
      : to === "self" && !w.atUse ? w.creature("self", "self")
      : card(`Activity.Then.to.${["targets", "hitTargets", "missedTargets", "failedSaves", "saveTargets", "self", "retarget"].includes(to) ? to : "targets"}`);
    const chain = a.chain ? `, ${card("Activity.Then.chain", { n: friendlyFormula(a.chain) })}` : "";
    return say(w.atUse ? "Action.useOn" : "Action.useOnNow", { activity: activityName(a.activity, context), targets }) + placed + chain;
  }),
  counter: sentence(a => {
    const setting = a.set !== undefined && a.set !== "";
    const kept = [["counter.where", a.where], ["per", a.per]].filter(([, v]) => typeof v === "string" && v).map(([list, v]) => game.i18n?.localize(`midi-qol.Entries.Option.${list}.${v}`) ?? String(v));
    return say(setting ? "Action.counterSet" : "Action.counterAdd", { name: String(a.name ?? "?"), amount: friendlyFormula(setting ? a.set : a.add ?? 1) }) + (kept.length ? ` (${kept.join(", ")})` : "");
  }),
  change: sentence(a => {
    return say("Action.change", { what: Object.entries(changeSpec(a)).map(([k, v]) => {
    if (k === "damageDie") return say("Change.damageDieTo", { die: String(v) });
    if (k === "damageType") return say("Change.damageTypeTo", { from: or([part(v).from ?? []].flat().map(t => labelOf("damageTypes", t))), to: friendlyFormula(part(v).to ?? "?") });
    return `${has(`Change.${k}`) ? say(`Change.${k}`) : k} ${typeof v === "object" ? JSON.stringify(v) : friendlyFormula(v)}`;
  }).join(", ") });
  }),
  // The action by its catalogue name
  act: sentence(a => {
    const action = registeredGenericActions().find(entry => entry.id === a.action)?.label ?? String(a.action ?? "?");
    return a.to ? say("Action.actOn", { action, to: target(a.to, "target") }) : say("Action.act", { action });
  }),
  table: sentence(a => {
    const found = part(a.find);
    if (typeof found.name === "string" && found.name) return say("Action.tableFind", { name: found.name });
    return say("Action.table", { formula: friendlyFormula(a.formula ?? "?") });
  }),
};
