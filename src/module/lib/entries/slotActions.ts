import { spellSlots } from "../../utils.js";
import { configSettings } from "../../settings.js";
import { askOwner, FIELDS_FORM } from "../askOwner.js";
import { i18n } from "../../../midi-qol.js";
import { registerAction, type ActionResult, type ActionRun } from "./engine.js";
import { actorsFor } from "./useEvents.js";

/*
 * Spell slots and dice an entry rolls:
 * - `{ roll: "1d4", as: "name" }`: the formula rolled (shown in chat); later actions of the entry read the total as
 *   `rolls.name` in their `if` (Boon of Spell Recall's d4 matching the slot's level).
 * - `{ restore: { what: "slots", level } }`: one spent slot of that level back (a formula: `@tags.use.spellSlot`, or
 *   `"lowest"`: the lowest level with one spent).
 * - `{ restore: { what: "slots", total, maxLevel? } }`: spent slots back whose levels add up to at most `total` (a
 *   formula), none above `maxLevel` (Arcane Recovery, Natural Recovery: 5); its user picks which, the highest suggested.
 * - `{ restore: { what: "uses", item, activity?, amount? } }`: uses of an item (or of one of its activities) back,
 *   `amount` of them (a formula) or all.
 * Each of `to` (default the bearer). Pact slots are not restored.
 */

type SlotData = { value?: number, max?: number };
const slotsOf = (actor: Actor.Implementation) => (actor.system as { spells?: Record<string, SlotData | undefined> }).spells ?? {};

/** A formula's total over the entry's data (dice rolled); undefined when it can't be read */
async function total(formula: unknown, data: Record<string, unknown>): Promise<number | undefined> {
  if (typeof formula === "number") return formula;
  if (typeof formula !== "string" || !formula.trim()) return undefined;
  try { return (await new Roll(formula, data).evaluate()).total ?? undefined; } catch { return undefined; }
}

/** Spent slots of each level (1 to `maxLevel`) */
function spentSlots(actor: Actor.Implementation, maxLevel: number): { level: number, spent: number }[] {
  return spellSlots(actor).filter(slot => !slot.pact && slot.level <= maxLevel && slot.max > slot.value)
    .map(slot => ({ level: slot.level, spent: slot.max - slot.value }));
}

/** The highest levels first, as many as fit the total */
export function suggestSlots(spent: { level: number, spent: number }[], budget: number): Record<number, number> {
  const chosen: Record<number, number> = {};
  let left = budget;
  for (const { level, spent: count } of [...spent].sort((a, b) => b.level - a.level)) {
    const take = Math.min(count, Math.floor(left / level));
    if (take > 0) { chosen[level] = take; left -= take * level; }
  }
  return chosen;
}

/** The bearer's user picks the slots to regain (each level up to what's spent, the levels' sum up to the total) */
async function pickSlots(actor: Actor.Implementation, spent: { level: number, spent: number }[], budget: number, label: string): Promise<Record<number, number> | undefined> {
  const suggested = suggestSlots(spent, budget);
  const rows = spent.map(({ level, spent: count }) => `<div class="form-group"><label>${i18n("midi-qol.Entries.Slots.Level").replace("{level}", String(level))} (${count})</label>
    <input type="number" name="slot${level}" min="0" max="${count}" step="1" value="${suggested[level] ?? 0}"></div>`).join("");
  for (;;) {
    const data = await askOwner<Record<string, number>>(actor, { form: FIELDS_FORM, kind: "choice", title: `${actor.name}: ${label}`,
      content: `<p>${i18n("midi-qol.Entries.Slots.Prompt").replace("{total}", String(budget))}</p>${rows}`,
      buttons: [{ action: "ok", label: i18n("Confirm"), default: true }],
      timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000, fallback: () => Object.fromEntries(Object.entries(suggested).map(([level, n]) => [`slot${level}`, n])) });
    if (!data) return undefined;
    const chosen: Record<number, number> = {};
    for (const { level, spent: count } of spent) chosen[level] = Math.max(0, Math.min(count, Math.floor(Number(data[`slot${level}`]) || 0)));
    const used = Object.entries(chosen).reduce((sum, [level, n]) => sum + Number(level) * n, 0);
    if (used <= budget) return chosen;
    ui.notifications?.warn(i18n("midi-qol.Entries.Slots.TooMany").replace("{total}", String(budget)));
  }
}

async function restore(actor: Actor.Implementation, chosen: Record<number, number>): Promise<void> {
  const spells = slotsOf(actor);
  const update: Record<string, number> = {};
  for (const [level, n] of Object.entries(chosen)) {
    const slot = spells[`spell${level}`];
    if (!slot || !n) continue;
    update[`system.spells.spell${level}.value`] = Math.min(Number(slot.max ?? 0), Number(slot.value ?? 0) + n);
  }
  if (Object.keys(update).length) await actor.update(update);
}

type UsesData = { spent?: number };
/** The uses of the creature's item (by identifier, else name), or of one of its activities (by id, identifier, else name) */
function usesHolder(actor: Actor.Implementation, item: string, activity: unknown): { spent: number, set(spent: number): Promise<unknown> } | undefined {
  const owned = actor.items.find(i => (i.system as { identifier?: string }).identifier === item) ?? actor.items.getName(item);
  if (!owned) return undefined;
  if (typeof activity !== "string" || !activity) {
    const uses = (owned.system as { uses?: UsesData }).uses;
    return uses ? { spent: Number(uses.spent ?? 0), set: spent => owned.update({ "system.uses.spent": spent } as Item.UpdateData) } : undefined;
  }
  const activities = [...((owned.system as { activities?: Iterable<{ id: string, identifier?: string, name?: string, uses?: UsesData, update(data: object): Promise<unknown> }> }).activities ?? [])];
  const found = activities.find(a => a.id === activity) ?? activities.find(a => a.identifier === activity) ?? activities.find(a => a.name === activity);
  return found?.uses ? { spent: Number(found.uses.spent ?? 0), set: spent => found.update({ "uses.spent": spent }) } : undefined;
}

/** `{ type: "restore", what, to?, ... }`: spell slots or an item's (or activity's) uses back, for each of `to` (default the bearer) */
async function restoreAction(run: ActionRun): Promise<ActionResult> {
  const spec = run.action as { what?: string, level?: unknown, total?: unknown, maxLevel?: unknown, item?: unknown, activity?: unknown, amount?: unknown };
  const actors = actorsFor(run.action.to, run, "self").filter((a): a is Actor.Implementation => !!a);
  let restored = false;
  for (const actor of actors) {
    if (spec.what === "uses") {
      const holder = typeof spec.item === "string" && spec.item ? usesHolder(actor, spec.item, spec.activity) : undefined;
      const spent = holder?.spent ?? 0;
      if (!holder || !(spent > 0)) continue;
      const amount = spec.amount === undefined || spec.amount === "" || spec.amount === "all" ? spent : await total(spec.amount, run.conditionData);
      if (!(amount && amount > 0)) continue;
      await holder.set(Math.max(0, spent - Math.floor(amount)));
      restored = true;
      continue;
    }
    if (spec.level !== undefined) {
      const level = spec.level === "lowest" ? spentSlots(actor, 9).map(s => s.level).sort((a, b) => a - b)[0] : await total(spec.level, run.conditionData);
      if (level && level >= 1 && level <= 9 && spentSlots(actor, 9).some(s => s.level === Math.floor(level))) {
        await restore(actor, { [Math.floor(level)]: 1 });
        restored = true;
      }
      continue;
    }
    const budget = Math.floor(await total(spec.total, run.conditionData) ?? 0);
    if (budget <= 0) continue;
    const spent = spentSlots(actor, typeof spec.maxLevel === "number" ? spec.maxLevel : 9).filter(s => s.level <= budget);
    if (!spent.length) continue;
    const label = typeof run.action.label === "string" ? run.action.label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
    const chosen = await pickSlots(actor, spent, budget, label);
    if (chosen) { await restore(actor, chosen); restored = true; }
  }
  return { success: restored };
}

/**
 * `{ type: "spendSlot", level }` or `{ type: "spendSlot", item }` (a spell, by uuid: "@choices.<id>"; its level): the owner
 * spends its lowest slot left at or above that level (pact slots after the others). None left: a use whose event it is
 * stops (Glyph of Warding's stored spell, cast as the glyph is made). A cantrip spends nothing.
 */
async function spendSlotAction(run: ActionRun): Promise<void> {
  const actor = (run.found.actor ?? run.context.actor) as Actor.Implementation | undefined;
  const spell = typeof run.action.item === "string" && run.action.item ? fromUuidSync(run.action.item) : undefined;
  const level = spell instanceof Item ? Number((spell.system as { level?: number }).level) || 0
    : Math.floor(await total(run.action.level, run.conditionData) ?? 0);
  if (!actor || !(level >= 1)) return;
  const slot = spellSlots(actor).filter(s => s.level >= level && s.value > 0).sort((a, b) => Number(a.pact) - Number(b.pact) || a.level - b.level)[0];
  if (slot) {
    await actor.update({ [`system.spells.${slot.key}.value`]: slot.value - 1 });
    return;
  }
  const label = spell instanceof Item ? spell.name : typeof run.action.label === "string" ? run.action.label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
  ui.notifications?.warn(game.i18n?.format("DND5E.SpellCastNoSlotsLeft", { name: label }) ?? label);
  if (run.context.workflow) run.context.workflow.aborted = true;
}

type HitDiceActor = {
  system: { attributes?: { hd?: { denomination?: number | string, value?: number, classes?: Iterable<{ system: { hd: { denomination: string, value: number } } }> } } },
  rollHitDie(config: object, dialog: object, message: object): Promise<Roll[] | null>
};

/** The creature's largest Hit Point Die it has left ("d10"), or none */
function largestHitDie(actor: HitDiceActor): string | undefined {
  const hd = actor.system.attributes?.hd;
  const classes = [...(hd?.classes ?? [])].filter(cls => cls.system.hd.value > 0);
  if (classes.length) return classes.map(cls => cls.system.hd.denomination).sort((a, b) => Number(b.slice(1)) - Number(a.slice(1)))[0];
  return hd?.denomination && (hd.value ?? 0) > 0 ? `d${String(hd.denomination).replace(/^d/, "")}` : undefined;
}

/**
 * `{ type: "hitDice", count, as?, to? }`: the subject (default the bearer) rolls and spends up to `count` of its Hit
 * Point Dice, the largest first, through dnd5e's hit die roll (its hooks run; no hit points regained, no Constitution).
 * The dice's total is shown and kept as `rolls.<as>` (default "hitDice") for the entry's later actions (Arcane Vigor's
 * heal). Failed when none was left.
 */
async function hitDiceAction(run: ActionRun): Promise<ActionResult> {
  const wanted = Math.floor(await total(run.action.count ?? 1, run.conditionData) ?? 0);
  const [actor] = actorsFor(run.action.to, run, "self");
  if (!actor || !(wanted >= 1)) return { success: false };
  const roller = actor as unknown as HitDiceActor;
  const faces: number[] = [];
  for (let n = 0; n < wanted; n++) {
    const denomination = largestHitDie(roller);
    if (!denomination) break;
    const rolls = await roller.rollHitDie({ denomination, modifyHitPoints: false }, { configure: false }, { create: false });
    const face = rolls?.[0]?.dice[0]?.total;
    if (face === undefined) break;
    faces.push(face);
  }
  const label = typeof run.action.label === "string" ? run.action.label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
  if (!faces.length) {
    ui.notifications?.warn(game.i18n?.format("DND5E.HitDiceWarn", { name: actor.name ?? "", formula: "" }) ?? label);
    return { success: false };
  }
  const name = typeof run.action.as === "string" && run.action.as ? run.action.as : "hitDice";
  const rolls = (run.conditionData.rolls ??= {}) as Record<string, number>;
  rolls[name] = faces.reduce((sum, face) => sum + face, 0);
  await new Roll(faces.join(" + ")).evaluate().then(roll => roll.toMessage({ flavor: `${label}: ${game.i18n?.localize("DND5E.HitDice") ?? ""}`, speaker: ChatMessage.getSpeaker({ actor: actor as never }) }));
  return { success: true };
}

/** `{ type: "roll", formula, as }`: rolled and shown; `rolls.<as>` for the entry's later actions */
async function rollAction(run: ActionRun): Promise<void> {
  const formula = run.action.formula;
  if (typeof formula !== "string" || !formula.trim()) return;
  const name = typeof run.action.as === "string" && run.action.as ? run.action.as : "roll";
  const roll = await new Roll(formula, run.conditionData).evaluate();
  const label = typeof run.action.label === "string" ? run.action.label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
  const actor = (run.found.actor ?? run.context.actor) as Actor.Implementation | undefined;
  await roll.toMessage({ flavor: label, speaker: ChatMessage.getSpeaker({ actor: actor as never }) });
  const rolls = (run.conditionData.rolls ??= {}) as Record<string, number>;
  rolls[name] = roll.total ?? 0;
}

export function registerSlotActions() {
  registerAction("restore", restoreAction);
  registerAction("spendSlot", spendSlotAction);
  registerAction("roll", rollAction);
  registerAction("hitDice", hitDiceAction);
}
