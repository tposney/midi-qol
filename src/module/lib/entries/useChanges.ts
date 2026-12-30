import { applyingActivity, effectSource, effectSourceItem, itemEffect, matchesEffect } from "../effectSource.js";
import { configSettings } from "../../settings.js";
import { askOwner, yesNo, FIELDS_FORM, iconSelect } from "../askOwner.js";
import { changeSpec } from "./actionFields.js";
import { areaEffectAction, isAreaEvent } from "./areaEvents.js";
import { tokenFor } from "../tokenResolver.js";
import { i18n } from "../../../midi-qol.js";
import { effectOf, entryItem, settingRef } from "./config.js";
import type { Activity } from "../../../globals.js";
import { unTimedExecuteAsGM, preferredActiveGM } from "../../GMAction.js";
import { rollTable, type TableDeclaration } from "../tables.js";
import { dependedOn, holderOf, conditionDataFor, keepRoll, registerAction, runActions, type ActionRun } from "./engine.js";
import { keepsCondition, refusesCondition } from "./bearerEvents.js";
import type { Workflow } from "../../Workflow.js";
import type { FoundEntry } from "./types.js";
import type { EntryAction } from "./types.js";
import { actorsFor, useContext } from "./useEvents.js";

import { planConditionRemoval, type EffectFacts } from "./conditionRemoval.js";
import { isEffectFilter, judgeEffect, type EffectFilter, type EffectFacts as FilterFacts } from "./effectFilter.js";
import { directRoll } from "./activityActions.js";
import { MODULE_ID } from "../../../midi-qol.js";
import { withRuleValues } from "./namedValues.js";
import { effectsFromUserItems } from "../tags.js";

/*
 * The actions that change a use or act for it.
 * - `change` at `use.configure` changes the use before dnd5e's use runs: on the use's own copy of the item, so only this
 *   use is affected (the copy's source, so dnd5e's scaled copy for an upcast keeps it). `damageType` / `damageDie`
 *   before the damage is rolled (use.configure, use.targeted) change the activity's damage parts, so the damage is
 *   rolled as that; at `use.damageRoll` / `use.damageRolled` they relabel the rolled damage and work it out again.
 * - `effect` applies or removes an effect: a status, one of the entry's item's effects, or (remove) the effects the
 *   entry's item applied.
 * - `table` draws a table and runs the drawn row's actions as the entry's.
 */

/** A number sets; a string is a formula over `@value` (the current value): "@value * 2", "min(@value * 2, 1440)" */
type NumericChange = number | string;

async function changed(change: NumericChange, value: number, rollData: Record<string, unknown>): Promise<number> {
  if (typeof change === "number") return change;
  const roll = await new Roll(change, { ...rollData, value }).evaluate();
  return roll.total ?? value;
}

/** The activity's own source (shared with the item copy's source) and prepared data, changed together */
async function changeActivity(activity: Activity, updates: Record<string, unknown>) {
  const model = activity as unknown as { updateSource(changes: Record<string, unknown>): unknown, prepareData?(): void, prepareFinalData?(): void };
  model.updateSource(updates);
  model.prepareData?.();
  model.prepareFinalData?.();
}

/** An item-level field of the use's copy: its source (for dnd5e's scaled copy) and the prepared value */
function changeItemField(item: Item.Implementation, path: string, source: unknown, prepared: unknown) {
  foundry.utils.setProperty(item._source, path, source);
  foundry.utils.setProperty(item, path, prepared);
}

const COMPONENTS = ["vocal", "somatic", "material"];

async function useConfigureChange(run: ActionRun, spec: Record<string, unknown>) {
  const workflow = run.context.workflow!;
  const item = (workflow.activity as Activity)?.item as Item.Implementation | undefined;
  const usage = run.context.event?.usage as { spell?: { slot?: string }, midiOptions?: { spellLevel?: number }, scaling?: number | false } | undefined;
  // After dnd5e's usage dialog (an entry chosen at casting) the level is the one cast: raised first, as that rebuilds
  // the copy's activities and the other changes are made on the rebuilt one
  if (run.context.event?.afterDialog && item && usage && spec.spellLevel !== undefined) {
    // @ts-expect-error no dnd5e-types
    const base = Number(item.system.level) || 0;
    const cast = base + (Number(usage.scaling) || 0);
    const level = typeof spec.spellLevel === "number" ? spec.spellLevel : await changed(String(spec.spellLevel).replace(/^\+/, "@value + "), cast, run.conditionData);
    if (level > 9) {
      ui.notifications?.warn(i18n("midi-qol.Entries.Casting.LevelMax").replace("{name}", run.found.entry.label ?? run.found.entry.id));
      workflow.aborted = true;
      return;
    }
    if (level > cast) {
      usage.scaling = level - base;
      item.updateSource({ "flags.dnd5e.scaling": level - base } as never);
      (item as unknown as { prepareFinalAttributes?(): void }).prepareFinalAttributes?.();
      // @ts-expect-error no dnd5e-types
      const rebuilt = item.system.activities?.get(workflow.activity?.id) as Activity | undefined;
      if (rebuilt) workflow.activity = rebuilt;
    }
  }
  const activity = workflow.activity as Activity;
  const rollData = run.conditionData;
  const updates: Record<string, unknown> = {};
  // A spell's activity takes these from the spell unless it overrides them
  if (typeof spec.activation === "string") Object.assign(updates, { "activation.type": spec.activation, "activation.override": true });
  for (const field of ["range", "duration"] as const) {
    const value = spec[field];
    if (value === undefined) continue;
    const current = (activity as unknown as Record<string, { value?: number | string, units?: string, concentration?: boolean }>)[field] ?? {};
    updates[`${field}.override`] = true;
    // An overridden duration is the activity's own: it keeps the spell's concentration
    if (field === "duration" && current.concentration !== undefined) updates["duration.concentration"] = current.concentration;
    if (current.units && !(typeof value === "object" && value && "units" in value)) updates[`${field}.units`] = current.units;
    if (typeof value === "object" && value) {
      const { value: v, units } = value as { value?: NumericChange, units?: string };
      if (units) updates[`${field}.units`] = units;
      if (v !== undefined) updates[`${field}.value`] = String(await changed(v, Number(current.value) || 0, rollData));
    } else updates[`${field}.value`] = String(await changed(value as NumericChange, Number(current.value) || 0, rollData));
  }
  // The save's DC ("+2": from the DC it has): a fixed DC of the use's copy
  const dc = (activity as unknown as { save?: { dc?: { value?: number } } }).save?.dc?.value;
  if (spec.saveDC !== undefined && typeof dc === "number") {
    const change = typeof spec.saveDC === "string" ? spec.saveDC.replace(/^\s*([+-])/, "@value $1") : spec.saveDC as number;
    Object.assign(updates, { "save.dc.calculation": "", "save.dc.formula": String(await changed(change, dc, rollData)) });
  }
  if (Object.keys(updates).length) await changeActivity(activity, updates);
  if (item && spec.components !== undefined) {
    // "none": the spell has no components
    const listed = [spec.components].flat().map(String);
    const remove = listed.includes("none") ? COMPONENTS : listed.filter(c => COMPONENTS.includes(c));
    // @ts-expect-error no dnd5e-types
    const properties: Set<string> = item.system.properties;
    const kept = [...properties].filter(p => !remove.includes(p));
    changeItemField(item, "system.properties", kept, new Set(kept));
  }
  if (item && typeof spec.school === "string") changeItemField(item, "system.school", spec.school, spec.school);
  if (item && usage && spec.spellLevel !== undefined && !run.context.event?.afterDialog) {
    // @ts-expect-error no dnd5e-types
    const base = Number(item.system.level) || 0;
    const level = typeof spec.spellLevel === "number" ? spec.spellLevel : await changed(String(spec.spellLevel).replace(/^\+/, "@value + "), base, rollData);
    if (level > 0) {
      usage.spell = { ...usage.spell, slot: `spell${level}` };
      usage.midiOptions = { ...usage.midiOptions, spellLevel: level };
    }
  }
}

/** A damage type change's target type ("@config.x": read from the condition data) */
function damageTypeTo(run: ActionRun, spec: { to?: string }): string {
  return typeof spec.to === "string" && spec.to.startsWith("@") ? String(foundry.utils.getProperty(run.conditionData, spec.to.slice(1)) ?? "") : spec.to ?? "";
}

/** Before the damage roll: the activity's damage parts of the listed types (all when `from` is omitted) are rolled as `to` */
async function damagePartTypeChange(run: ActionRun, spec: { from?: string | string[], to?: string }) {
  const activity = run.context.workflow?.activity as Activity | undefined;
  const parts = (activity as unknown as { _source?: { damage?: { parts?: { types?: string[] }[] } } } | undefined)?._source?.damage?.parts;
  const to = damageTypeTo(run, spec);
  if (!activity || !parts?.length || !to) return;
  const from = spec.from === undefined ? undefined : [spec.from].flat();
  let any = false;
  const changedParts = parts.map(part => {
    const types = part.types ?? [];
    if (from && !types.some(t => from.includes(t))) return part;
    any = true;
    return { ...part, types: from ? [...new Set(types.map(t => from.includes(t) ? to : t))] : [to] };
  });
  if (any) await changeActivity(activity, { "damage.parts": changedParts });
}

/** The use's rolled damage of the listed types (all when `from` is omitted) becomes `to` ("@choices.x" read from the condition data) */
function damageTypeChange(run: ActionRun, spec: { from?: string | string[], to?: string }) {
  const workflow = run.context.workflow!;
  const to = damageTypeTo(run, spec);
  if (!to) return;
  const from = spec.from === undefined ? undefined : [spec.from].flat();
  let changed = false;
  // The use's damage, and damage added without a type of its own (it inherits the use's)
  const inherits = (workflow.bonusDamageRolls ?? []).filter(roll => foundry.utils.getProperty(roll, `options.${MODULE_ID}.contribution.inherits`));
  for (const roll of [...(workflow.damageRolls ?? []), ...inherits]) {
    const options = roll.options as { type?: string };
    if ((!from || from.includes(options.type ?? "")) && options.type !== to) { options.type = to; changed = true; }
  }
  // Once rolled, the damage to apply was worked out from the rolls: work it out again, or only the label changes
  if (changed && run.eventId === "use.damageRolled") {
    workflow.deriveDamage();
    workflow.damageDetail = foundry.utils.deepClone(workflow.rawDamageDetail);
    workflow.syncDamageMessages();
  }
}

/** Before the damage roll: every damage die of the use's activity becomes `d<die>` (counts and scaling kept) */
async function damageDieChange(run: ActionRun, die: number) {
  const activity = run.context.workflow?.activity as Activity | undefined;
  const source = (activity as unknown as { _source?: { damage?: { parts?: { denomination?: number | null, custom?: { enabled?: boolean, formula?: string } }[] } } } | undefined)?._source;
  const parts = source?.damage?.parts;
  if (!activity || !parts?.length || !Number.isInteger(die) || die < 2) return;
  const changed = parts.map(part => part.custom?.enabled
    ? { ...part, custom: { ...part.custom, formula: (part.custom.formula ?? "").replace(/(\d*)d\d+/g, `$1d${die}`) } }
    : { ...part, denomination: die });
  await changeActivity(activity, { "damage.parts": changed });
}

/** Where a damage die can still change: before the use's damage is rolled */
const BEFORE_DAMAGE = new Set(["use.configure", "use.targeted"]);

/** `{ type: "change", activation?, range?, duration?, components?, school?, spellLevel?, retype?: { from?, to }, damageDie? }` */
async function changeAction(run: ActionRun) {
  const spec = changeSpec(run.action);
  if (!run.context.workflow || !Object.keys(spec).length) return;
  if (spec.damageDie !== undefined) {
    if (BEFORE_DAMAGE.has(run.eventId)) await damageDieChange(run, Number(spec.damageDie));
    else console.warn(`midi-qol | entry ${run.found.entry.id}: change damageDie can't be made at ${run.eventId} (use.configure or use.targeted)`);
    if (Object.keys(spec).length === 1) return;
  }
  // Before the damage is rolled: the parts are rolled as the new type (nothing to work out again afterwards)
  if (spec.damageType && BEFORE_DAMAGE.has(run.eventId)) {
    await damagePartTypeChange(run, spec.damageType as { from?: string[], to?: string });
    const rest = Object.keys(spec).filter(k => k !== "damageType" && k !== "damageDie");
    if (!rest.length) return;
  }
  if (run.eventId === "use.configure") await useConfigureChange(run, spec);
  else if (spec.damageType && ["use.damageRoll", "use.damageRolled"].includes(run.eventId)) damageTypeChange(run, spec.damageType as { from?: string[], to?: string });
  else console.warn(`midi-qol | entry ${run.found.entry.id}: change ${Object.keys(spec).join(", ")} can't be made at ${run.eventId}`);
}

/** The item holding the entry (an effect's: the item it came from) */
/** The creatures on the scene of the entry's actor */
function sceneActors(run: ActionRun): Actor.Implementation[] {
  const actor = holderOf(run);
  const scene = tokenFor(actor)?.parent ?? canvas?.scene;
  const actors = new Set<Actor.Implementation>();
  for (const token of scene?.tokens ?? []) if (token.actor) actors.add(token.actor);
  return [...actors];
}

/**
 * `{ effect: "apply" | "remove", what, to? }`: `what` a status id, an effect on the entry's item (its id or name), or
 * for remove `{ origin: "this item" }` (the effects the entry's item applied). `to` as `for` (default "self"), or
 * "anyone" (every creature on the scene). The copy ends with `dependsOn` ("concentration", one of the item's effects
 * the use's actor has from it, or a status the use's actor has) or `dependsOnItem` (the identifier of the user's item whose effect the creature given the
 * copy has); `expiry: "useEnd"` with the use. A copy records the item effect it was made from (`fromEffect`).
 */
/** The use is over (its Cleanup step, finished or aborted): the effects it applied until it ends are removed */
export async function endUseEffects(workflow: Workflow): Promise<void> {
  const useId = workflow.id;
  if (!useId) return;
  const actors = new Set<Actor.Implementation>([workflow.actor as Actor.Implementation,
    ...(workflow.targets?.documents ?? []).map(t => t.actor as Actor.Implementation | null)].filter((a): a is Actor.Implementation => !!a));
  for (const actor of actors) {
    const ids = actor.effects.filter(e => foundry.utils.getProperty(e, `flags.${MODULE_ID}.untilUseEnd`) === useId).map(e => e.id!);
    if (ids.length && actor.uuid) await unTimedExecuteAsGM("removeEffects", { actorUuid: actor.uuid, effects: ids, options: { "expiry-reason": "midi-qol:useEnd" } });
  }
}

/** The items whose enchantments are applied to `item` (an enchantment's origin: the enchant activity, or its item) */
function enchantersOf(item: Item.Implementation | undefined): Item.Implementation[] {
  const out: Item.Implementation[] = [];
  for (const effect of item?.effects ?? []) {
    if (!(effect as { isAppliedEnchantment?: boolean }).isAppliedEnchantment || !effect.origin) continue;
    const origin = effectSourceItem(effect as ActiveEffect.Implementation);
    if (origin && origin !== item) out.push(origin);
  }
  return out;
}

/** The item effect an applied copy was made from (its id) */
type StatusConfig = { id: string, _id?: string, riders?: string[] };
/** A status by id (CONFIG.statusEffects is a list, with lookup by id in Foundry 14) */
function statusConfig(id: string): StatusConfig | undefined {
  const all = CONFIG.statusEffects as unknown as StatusConfig[] & Record<string, StatusConfig | undefined>;
  return all[id] ?? (Array.isArray(all) ? all.find(status => status.id === id) : undefined);
}

/**
 * The condition ends on the actor (lib/entries/conditionRemoval.ts): every effect of its own that carries the status,
 * not only dnd5e's bare status effect. An item's transfer effect is the item's and is left. `whole`: an effect that
 * carries more (another status, changes that are not the condition's own) ends too, in place of losing just the status.
 */
export async function endCondition(actor: Actor.Implementation, statusId: string, { whole = false, reason }: { whole?: boolean, reason?: string } = {}): Promise<boolean> {
  if (!actor.uuid) return false;
  // An effect that gives it may refuse (Contagion: a save first): then the condition doesn't end
  if (await keepsCondition(actor, statusId)) return false;
  // The condition's own effect: dnd5e's condition effect (its type names the status), or the status's fixed-id effect
  const conditionOf = (effect: ActiveEffect.Implementation) => (effect.type as string) === "condition" ? (effect.system as { type?: string }).type
    : [...effect.statuses].find(status => statusConfig(status)?._id === effect.id);
  const facts: EffectFacts[] = actor.effects.map(effect => ({
    id: effect.id ?? "", uuid: effect.uuid ?? undefined, statuses: [...effect.statuses], condition: conditionOf(effect),
    hasChanges: ((effect.system as { changes?: unknown[] } | undefined)?.changes ?? []).length > 0,
    dependsOn: (effect.flags as Record<string, { dependentOn?: string } | undefined>).dnd5e?.dependentOn
  }));
  const plan = planConditionRemoval(facts, statusId, status => statusConfig(status)?.riders ?? [], whole);
  if (!plan.delete.length && !plan.strip.length) return false;
  // One removal, through the actor's effect queue (dnd5e's own status effect, with its fixed id, among them)
  if (plan.delete.length) await unTimedExecuteAsGM("removeEffects", { actorUuid: actor.uuid, effects: plan.delete, options: reason ? { "expiry-reason": reason } : {} });
  if (plan.strip.length) await unTimedExecuteAsGM("updateEffects", { actorUuid: actor.uuid, updates: plan.strip.map(({ id, statuses }) => ({ _id: id, statuses })) });
  return true;
}

/** `what` as a list: one value, several, or an entry's choice ("@choices.<id>": the conditions chosen) */
function whatList(run: ActionRun): unknown[] {
  // Through a setting ("@config.<key>"): what the item's owner chose, one or several
  const what = settingRef(entryItem(run.found), run.action.what, run.found.entry.settings);
  if (what !== run.action.what) return what === undefined || what === "" ? [] : [what].flat();
  if (typeof what === "string" && what.startsWith("@choices.")) {
    const chosen = (run.conditionData.choices as Record<string, unknown> | undefined)?.[what.slice("@choices.".length)];
    return chosen === undefined || chosen === "" ? [] : [chosen].flat();
  }
  return Array.isArray(what) ? what : what === undefined ? [] : [what];
}

/* Ending effects by what they are (lib/entries/effectFilter.ts) */


type SpellFlags = { castData?: { castLevel?: number, baseLevel?: number } };

/** What an effect on `actor` is, for a filter */
function filterFacts(effect: ActiveEffect.Implementation, actor: Actor.Implementation): FilterFacts {
  const midi = (effect.flags as Record<string, SpellFlags | undefined>)[MODULE_ID];
  const dnd5e = (effect.flags as Record<string, { spellLevel?: number | { value?: number }, item?: { type?: string } } | undefined>).dnd5e;
  const item = effectSourceItem(effect) as (Item.Implementation & { system: { level?: number, duration?: { units?: string } } }) | undefined;
  // dnd5e's item types (spell) aren't in the core types
  const itemType: string | undefined = item?.type;
  const fromSpell = itemType === "spell" || dnd5e?.item?.type === "spell";
  const flagged = typeof dnd5e?.spellLevel === "number" ? dnd5e.spellLevel : dnd5e?.spellLevel?.value;
  const level = midi?.castData?.castLevel ?? midi?.castData?.baseLevel ?? flagged ?? (itemType === "spell" ? item?.system.level : undefined);
  const isSpell = fromSpell || !!midi?.castData || flagged !== undefined;
  const creator = item?.actor;
  return {
    statuses: [...effect.statuses],
    changeKeys: ((effect.system as { changes?: { key?: string }[] } | undefined)?.changes ?? []).map(c => c.key ?? ""),
    ...(isSpell ? { spell: { ...(typeof level === "number" ? { level } : {}), instantaneous: itemType === "spell" && item?.system.duration?.units === "inst" } } : {}),
    originType: (creator?.system as { details?: { type?: { value?: string } } } | undefined)?.details?.type?.value,
    concentration: effect.statuses.has("concentrating"),
    fromOwnItem: !!effect.transfer && !!creator && creator === actor
  };
}

/** The GM decides an effect whose spell level isn't known */
async function gmEnds(effect: ActiveEffect.Implementation, actor: Actor.Implementation, label: string): Promise<boolean> {
  const question = game.i18n?.format("midi-qol.EndEffect.Ask", { effect: effect.name, actor: actor.name }) ?? "";
  const answer = await askOwner<string>(actor, { user: preferredActiveGM(), kind: "endEffect", title: `${label}: ${effect.name}`,
    content: `<p>${foundry.utils.escapeHTML(question)}</p>`, buttons: yesNo(), timeoutMs: 0, fallback: () => "no" });
  return answer === "yes";
}

/** A number, or a formula over the condition data (`@use.spellLevel`) */
async function filterNumber(value: unknown, run: ActionRun): Promise<number | undefined> {
  if (typeof value === "number") return value;
  if (typeof value !== "string" || !value.trim()) return undefined;
  try { return (await new Roll(value, run.conditionData).evaluate()).total ?? undefined; } catch { return undefined; }
}

/**
 * The effects on `actor` the filter ends: at or below its level, by the user's spellcasting check above it (`check`),
 * the GM's call where the level isn't known. A spell's effect on this creature only (Sage Advice SA183), unless the
 * world's DispelEndsWholeSpell: then the caster's concentration on it ends, and with it the spell everywhere.
 */
async function removeByFilter(run: ActionRun, actor: Actor.Implementation, spec: EffectFilter & { maxLevel?: unknown }) {
  const filter: EffectFilter = { ...spec, maxLevel: await filterNumber(spec.maxLevel, run) };
  const user = holderOf(run);
  const label = typeof run.action.label === "string" ? run.action.label : (run.found.document as { name?: string }).name ?? run.found.entry.id;
  const ended: ActiveEffect.Implementation[] = [];
  for (const effect of actor.effects.contents) {
    const verdict = judgeEffect(filterFacts(effect, actor), filter);
    if (verdict.verdict === "end") ended.push(effect);
    else if (verdict.verdict === "ask" && await gmEnds(effect, actor, label)) ended.push(effect);
    else if (verdict.verdict === "check" && user) {
      const ability = (user.system as { attributes?: { spellcasting?: string } }).attributes?.spellcasting || "int";
      if (await directRoll(user, "check", { ability, dc: 10 + verdict.level }, run.conditionData)) ended.push(effect);
    }
  }
  // A condition named by the filter: an effect that gives it may refuse, and then none that give it are ended
  let kept: ActiveEffect.Implementation[] = ended;
  for (const status of filter.statuses ?? []) if (kept.some(e => e.statuses.has(status)) && await keepsCondition(actor, status)) kept = kept.filter(e => !e.statuses.has(status));
  ended.splice(0, ended.length, ...kept);
  if (!ended.length || !actor.uuid) return;
  const reason = { "expiry-reason": `midi-qol:entry:${run.found.entry.id}` };
  await unTimedExecuteAsGM("removeEffects", { actorUuid: actor.uuid, effects: ended.map(e => e.id!), options: reason });
  if (!game.settings?.get(MODULE_ID, "DispelEndsWholeSpell")) return;
  // The whole spell: the concentration it depends on
  for (const effect of ended) {
    const on = (effect.flags as Record<string, { dependentOn?: string } | undefined>).dnd5e?.dependentOn;
    const concentration = on ? fromUuidSync(on, { strict: false }) : undefined;
    if (concentration instanceof ActiveEffect && concentration.parent instanceof Actor && concentration.parent.uuid)
      await unTimedExecuteAsGM("removeEffects", { actorUuid: concentration.parent.uuid, effects: [concentration.id!], options: reason });
  }
}

/** `{ type: "effect", mode, what, to, expiry?, dependsOn?, dependsOnItem? }`: applies (`mode: "apply"`) or removes an effect or status (`what`: a status id (with `expiry` or `dependsOn`, an effect of its own giving the status), an effect of the item, or of an item that enchanted it, by id, else by name; a filter on removal, or "event.effect" for the effect the event is about) to or from `to`. `expiry`: when the applied copy ends; `dependsOn`: ends with concentration or another of the item's effects (id or name) */
async function effectAction(run: ActionRun) {
  const mode = run.action.mode;
  if (mode !== "apply" && mode !== "remove") return;
  // At an area's event, one of the item's effects on the creature in it is the area's to give and take
  if (isAreaEvent(run.eventId) && await areaEffectAction(run)) return;
  // Several things to apply or remove (a list, or the conditions an entry's choice picked): each in turn
  const list = whatList(run);
  if (list.length !== 1 || list[0] !== run.action.what) {
    for (const what of list) await effectAction({ ...run, action: { ...run.action, what } });
    return;
  }
  const what = run.action.what;
  // What the entry's thing depends on (a summoned creature's summoning, a dependent effect's parent): that effect,
  // wherever it is. Ending it ends what depends on it, as the spell ending does
  if (mode === "remove" && what === "dependsOn") {
    const effect = dependedOn(run.found, run.context);
    const holder = effect?.parent instanceof Item ? effect.parent.actor : effect?.parent;
    if (effect?.id && holder instanceof Actor)
      await unTimedExecuteAsGM("removeEffects", { actorUuid: holder.uuid, effects: [effect.id], options: { "expiry-reason": `midi-qol:entry:${run.found.entry.id}` } });
    return;
  }
  // "anyone": every creature on the scene (removing what this item applied wherever it is: Emboldening Bond)
  const actors = run.action.to === "anyone" ? sceneActors(run) : actorsFor(run.action.to, run, "self");
  const item = entryItem(run.found);
  const status = typeof what === "string" ? statusConfig(what) : undefined;
  for (const actor of actors) {
    if (!actor.uuid) continue;
    // A status given an end of its own (expiry, dependsOn) is applied as an effect, as one of the item's is
    const lasting = mode === "apply" && !!(run.action.expiry || run.action.dependsOn || run.action.dependsOnItem);
    if (status && !lasting) {
      // Removing a condition ends it wherever it comes from, not only dnd5e's bare status
      if (mode === "remove") await endCondition(actor, status.id, { whole: run.action.whole === true, reason: `midi-qol:entry:${run.found.entry.id}` });
      else if (!actor.statuses.has(status.id) && !await refusesCondition(actor, status.id, holderOf(run)))
        await unTimedExecuteAsGM("toggleStatusEffect", { actorUuid: actor.uuid, statusId: status.id, options: { active: true } });
      continue;
    }
    // The effect the event is about (gainsCondition's): only that one, if it is on this creature
    if (mode === "remove" && what === "event.effect") {
      const effect = (run.context.event as { effect?: unknown } | undefined)?.effect;
      if (effect instanceof ActiveEffect && effect.parent === actor && effect.id)
        await unTimedExecuteAsGM("removeEffects", { actorUuid: actor.uuid, effects: [effect.id], options: { "expiry-reason": `midi-qol:entry:${run.found.entry.id}` } });
      continue;
    }
    if (mode === "remove" && isEffectFilter(what)) {
      await removeByFilter(run, actor, what as EffectFilter);
      continue;
    }
    if (mode === "remove") {
      const origin = what && typeof what === "object" && "origin" in what ? item?.uuid : undefined;
      // Applied by the item or one of its activities (a copy dnd5e applies has the caster's effect as its origin: its source item)
      const fromItem = (e: ActiveEffect.Implementation) => (!!e.origin && (e.origin === origin || e.origin.startsWith(`${origin}.`)))
        || (!!origin && effectSourceItem(e)?.uuid === origin);
      // One of the item's effects (id or name): the effect itself, or the copies made from it, which have ids of their own
      const ownId = typeof what === "string" ? ([item, ...enchantersOf(item)].map(i => itemEffect(i, what)).find(e => !!e)?.id ?? what) : undefined;
      const copyOf = (e: ActiveEffect.Implementation) => !!ownId && matchesEffect(e, { effect: ownId });
      const ids = actor.effects.filter(e => origin ? fromItem(e) : copyOf(e)).map(e => e.id!);
      if (ids.length) await unTimedExecuteAsGM("removeEffects", { actorUuid: actor.uuid, effects: ids, options: { "expiry-reason": `midi-qol:entry:${run.found.entry.id}` } });
      continue;
    }
    // The rule's item, else an item that enchanted it (Sword of Wounding's rule on the enchanted sword applies the
    // enchantment item's Wounded effect)
    const source = status ? await ActiveEffect.implementation.fromStatusEffect(status.id)
      : typeof what === "string" ? [item, ...enchantersOf(item)].map(i => itemEffect(i, what)).find(e => !!e) : undefined;
    if (!source) {
      console.warn(`midi-qol | entry ${run.found.entry.id}: no effect or status ${JSON.stringify(what)} to apply`);
      continue;
    }
    const data = source.toObject() as ActiveEffect.CreateData & Record<string, unknown>;
    delete data._id;
    Object.assign(data, { origin: item?.uuid, transfer: false, disabled: false });
    // dnd5e derives the origin from system.origin, which the item's effect may hold from where it was made
    if (foundry.utils.hasProperty(data, "system.origin")) foundry.utils.setProperty(data, "system.origin", { item: item?.uuid ?? null });
    // Which of the item's effects it is a copy of (the copy's own id is new): removal and "Ends with" find it by this
    if (source.id && !status) foundry.utils.setProperty(data, `flags.${MODULE_ID}.fromEffect`, source.id);
    // expiry: dnd5e's expiry event for the copy (Protection's "sourceStart": until the start of its origin's next turn)
    if (run.action.expiry === "useEnd") {
      // Removed when this use ends (endUseEffects, at its Cleanup step)
      const useId = run.context.workflow?.id;
      if (useId) foundry.utils.setProperty(data, `flags.${MODULE_ID}.untilUseEnd`, useId);
    } else if (typeof run.action.expiry === "string" && run.action.expiry) foundry.utils.setProperty(data, "duration.expiry", run.action.expiry);
    // dependsOn "concentration": lasts while the use's actor concentrates on its item (on the target too: Compelled
    // Duel's); not applied without it
    if (run.action.dependsOn === "concentration") {
      const used = run.context.workflow?.item?.uuid;
      const user = (run.context.workflow?.actor ?? run.found.actor) as Actor.Implementation & { concentration?: { effects?: Set<ActiveEffect.Implementation> } } | undefined;
      const effects = [...(user?.concentration?.effects ?? [])];
      const concentration = effects.find(e => typeof e.origin === "string" && !!used && e.origin.startsWith(used));
      if (!concentration?.uuid) {
        console.warn(`midi-qol | entry ${run.found.entry.id}: ${user?.name} isn't concentrating on ${run.context.workflow?.item?.name}: ${JSON.stringify(what)} not applied`);
        continue;
      }
      foundry.utils.setProperty(data, "flags.dnd5e.dependentOn", concentration.uuid);
    } else if (typeof run.action.dependsOnItem === "string" && run.action.dependsOnItem) {
      // An effect on the creature given the copy that one of the user's items applied, named by that item's identifier
      // (Antimagic Shot lasts while your Gut Shot does: tags.target.fromSource's lookup); not applied without it
      const user = (run.context.workflow?.actor ?? run.found.actor) as Actor.Implementation | undefined;
      const parent = effectsFromUserItems(actor, user).find(e => e.identifier === run.action.dependsOnItem)?.effect;
      if (!parent?.uuid) continue;
      foundry.utils.setProperty(data, "flags.dnd5e.dependentOn", parent.uuid);
    } else if (typeof run.action.dependsOn === "string" && run.action.dependsOn) {
      // One of the item's effects (id or name): lasts while the use's actor has the copy of it this item applied
      // (Slayer's Prey's mark ends with the ranger's effect, which a rest ends). Else a status (its id): lasts while
      // the use's actor has that condition, whatever gave it. Not applied without it
      const named = effectOf(item, run.action.dependsOn, run.found.entry.settings);
      const user = (run.context.workflow?.actor ?? run.found.actor) as Actor.Implementation | undefined;
      const status = run.action.dependsOn;
      const parent = named ? user?.effects.find(e => effectSource(e).item?.uuid === item?.uuid && matchesEffect(e, { effect: named.id! }))
        : user?.effects.find(e => e.active && e.statuses.has(status));
      if (!parent?.uuid) {
        console.warn(`midi-qol | entry ${run.found.entry.id}: ${run.action.dependsOn} isn't on ${user?.name}: ${JSON.stringify(what)} not applied`);
        continue;
      }
      foundry.utils.setProperty(data, "flags.dnd5e.dependentOn", parent.uuid);
    }
    // The rule's numbers in the copy's changes (@rolls.<as>, @counts.<name>, @taken.<type>): what they are now
    const changes: unknown = foundry.utils.getProperty(data, "system.changes");
    for (const change of Array.isArray(changes) ? changes as { value?: unknown }[] : [])
      if (typeof change.value === "string") change.value = withRuleValues(change.value, run.conditionData);
    // And carried on the copy, for its own rules: the rule's numbers (rolls.<as>) and the use's choices, as an
    // activity's applied effect has them
    const carried = Object.entries((run.conditionData.rolls ?? {}) as Record<string, unknown>).filter(([, value]) => typeof value === "number");
    if (carried.length) foundry.utils.setProperty(data, `flags.${MODULE_ID}.rolls`, Object.fromEntries(carried));
    // The rule's own scaling value (the charges or slot level it paid): which one this copy is of
    const scaling = run.conditionData.scaling as { own?: boolean, value?: number } | undefined;
    if (scaling?.own) foundry.utils.setProperty(data, `flags.${MODULE_ID}.scaling`, scaling.value);
    const choices = run.conditionData.choices;
    if (choices && typeof choices === "object" && Object.keys(choices).length) foundry.utils.setProperty(data, `flags.${MODULE_ID}.choices`, { ...choices });
    // A condition the copy would give that the creature's rules refuse: the copy isn't applied
    let refused = false;
    for (const given of (Array.isArray(data.statuses) ? data.statuses : []) as string[]) if (!refused) refused = await refusesCondition(actor, given, holderOf(run));
    if (refused) continue;
    await unTimedExecuteAsGM("createEffects", { actorUuid: actor.uuid, effects: [data] });
  }
}

/** `{ type: "table", uuid?, find?, formula?, rows?, id? }`: drawn, and the drawn row's actions run as this entry's */
async function tableAction(run: ActionRun) {
  const { type: _type, uuid, if: _if, then: _then, else: _else, on: _on, label: _label, as: _as, speaker: _speaker, ...fields } = run.action;
  // Whom its card speaks as: `speaker` (a creature word), else the rule's creature
  const speaker = typeof run.action.speaker === "string" ? actorsFor(run.action.speaker, run, "self")[0] : undefined;
  const declaration = { id: run.found.entry.id, ...fields, ...(typeof uuid === "string" ? { table: uuid } : {}) } as TableDeclaration;
  const drawn = await rollTable(declaration, { workflow: run.context.workflow, rollData: run.conditionData, name: (run.found.document as { name?: string }).name, actor: speaker ?? holderOf(run) ?? undefined });
  // Its total, for the later actions (rows of our own run by the roll of a book's table drawn for its text)
  if (drawn && typeof run.action.as === "string" && run.action.as) keepRoll(run, run.action.as, drawn.total);
  if (!drawn?.do?.length) return;
  const ran: string[] = [];
  const { action: _action, ...rest } = run;
  await runActions(drawn.do as EntryAction[], rest, ran);
}

/** Actions run for a use as its activity's own (a drawn table row of the activity's table) */
export async function runActivityActions(workflow: Workflow, id: string, list: readonly EntryAction[]): Promise<string[]> {
  const context = useContext(workflow);
  const found: FoundEntry = { entry: { id, on: "table", do: [...list] }, home: "activity", document: workflow.activity as unknown as FoundEntry["document"], who: { is: "this" }, actor: workflow.actor };
  const ran: string[] = [];
  await runActions(list, { eventId: "table", found, context, conditionData: conditionDataFor(found, context) }, ran);
  return ran;
}

type EnchantActivity = Activity & {
  applyEnchantment(profile: string, item: Item.Implementation, options: { chatMessage?: unknown, concentration?: ActiveEffect.Implementation, strict?: boolean }): Promise<ActiveEffect.Implementation | null>;
  canEnchant(item: Item.Implementation): unknown[] | undefined;
  availableEnchantments?: { _id?: string | null }[];
};

/** An item of the owner's by identifier, base item or name */
const isItem = (item: Item.Implementation, wanted: string) => {
  const system = item.system as { identifier?: string, type?: { baseItem?: string } };
  return system.identifier === wanted || system.type?.baseItem === wanted || item.name === wanted;
};

/**
 * The owner's items an enchantment may go on: those named (identifiers, base items or names, comma separated), or with
 * "*" every item the activity may enchant (dnd5e's restrictions)
 */
export function ownItems(actor: Actor.Implementation, wanted: string, activity?: Activity): Item.Implementation[] {
  const names = wanted.split(",").map(n => n.trim()).filter(Boolean);
  const allowed = (item: Item.Implementation) => !activity || !(activity as EnchantActivity).canEnchant(item)?.length;
  // @ts-expect-error no dnd5e-types
  const enchantable: Set<string> | undefined = CONFIG.DND5E.activityTypes.enchant?.documentClass?.enchantableTypes;
  if (names.includes(ANY_ITEM)) return actor.items.filter(i => (enchantable?.has(i.type) ?? true) && allowed(i));
  return actor.items.filter(i => names.some(n => isItem(i, n)) && (names.length === 1 || allowed(i)));
}
export const ANY_ITEM = "*";

/** Which of several items: asked of the user (the action's name as the question) */
async function askItem(actor: Actor.Implementation, items: Item.Implementation[], title: string): Promise<Item.Implementation | undefined> {
  if (items.length < 2) return items[0];
  const options = items.map(i => ({ value: i.id ?? "", label: i.name ?? "", ...(i.img ? { img: i.img } : {}) }));
  const data = await askOwner<{ item?: string }>(actor, { form: FIELDS_FORM, kind: "choice", title,
    content: `<div class="form-group stacked"><label>${i18n("midi-qol.Entries.Action.enchant")}</label>${iconSelect("item", options)}</div>`,
    buttons: [{ action: "ok", label: i18n("Confirm"), default: true }],
    timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000, fallback: () => null });
  return data?.item ? items.find(i => i.id === data.item) : undefined;
}

/**
 * An enchant activity's enchantment (by name, default the first that applies at its level) put on an item of the
 * actor's, without dnd5e's drop, replacing one the activity put there before; several items that fit: the user picks.
 * It ends with an effect the activity's item put on the actor (dnd5e's dependentOn). False: no such item or enchantment.
 */
export async function placeEnchantment(activity: Activity, actor: Actor.Implementation, wanted: string, effectName?: string): Promise<boolean> {
  const enchanter = activity as EnchantActivity;
  const profiles = enchanter.availableEnchantments ?? enchanter.effects;
  const profile = profiles.find(e => !!e._id && (!effectName || e._id === effectName || enchanter.item.effects.get(e._id)?.name === effectName))?._id;
  const items = ownItems(actor, wanted, activity);
  if (!profile || !items.length) return false;
  const item = await askItem(actor, items, activity.name ?? activity.item.name ?? "");
  // Closed without choosing: nothing placed, nothing wrong
  if (!item) return true;
  const mine = (e: ActiveEffect.Implementation) => applyingActivity(e)?.uuid === enchanter.uuid;
  // One item at a time: its enchantment comes off whichever of the actor's items had it
  for (const other of actor.items) {
    const earlier = other.effects.filter(e => (e.type as string) === "enchantment" && mine(e)).map(e => e.id!);
    if (earlier.length) await other.deleteEmbeddedDocuments("ActiveEffect", earlier);
  }
  const from = enchanter.item.uuid;
  const lasting = actor.effects.find(e => (e.type as string) !== "enchantment" && (mine(e) || (typeof e.origin === "string" && (e.origin === from || e.origin.startsWith(`${from}.`)))));
  await enchanter.applyEnchantment(profile, item, { ...(lasting ? { concentration: lasting } : {}), strict: true });
  return true;
}

const enchantMissing = (name: string, item: string) => ui.notifications?.warn(i18n("midi-qol.Entries.Enchant.Missing").replace("{name}", name).replace("{item}", item));

/** An enchant activity that names the user's item to enchant (its `enchantItem`): placed as its effects are applied */
export async function placeOwnEnchantment(workflow: Workflow): Promise<void> {
  const activity = workflow.activity as (Activity & { midiProperties?: { enchantItem?: string } }) | undefined;
  const wanted = activity?.type === "enchant" ? activity.midiProperties?.enchantItem?.trim() : "";
  if (!activity || !wanted || !workflow.actor) return;
  if (!await placeEnchantment(activity, workflow.actor, wanted)) enchantMissing(activity.name ?? "", wanted);
}

/**
 * `{ type: "enchant", item: "<identifier or name>" }`: an enchantment of the use's enchant activity (else the entry's item's) put on that
 * item of the owner's. `profile`: which enchantment, by name. `remove: true` takes the activity's enchantment off.
 */
async function enchantAction(run: ActionRun) {
  const wanted = run.action.item;
  const actor = run.found.actor;
  if (typeof wanted !== "string" || !wanted || !actor) return;
  const used = run.context.workflow?.activity as Activity | undefined;
  // @ts-expect-error no dnd5e-types
  const own: Activity | undefined = entryItem(run.found)?.system.activities?.getByType?.("enchant")[0];
  const activity = (used as { type?: string } | undefined)?.type === "enchant" ? used : own;
  if (run.action.remove === true) {
    for (const item of activity ? ownItems(actor, wanted) : []) {
      const ids = item.effects.filter(e => (e.type as string) === "enchantment" && applyingActivity(e)?.uuid === activity!.uuid).map(e => e.id!);
      if (ids.length) await item.deleteEmbeddedDocuments("ActiveEffect", ids);
    }
    return;
  }
  // By name, or the enchantment a setting names (its id)
  const named = settingRef(entryItem(run.found), run.action.profile, run.found.entry.settings);
  const effect = typeof named === "string" && named ? named : undefined;
  if (!activity || !await placeEnchantment(activity, actor, wanted, effect)) enchantMissing(run.found.entry.label ?? run.found.entry.id, wanted);
}

export function registerUseChanges() {
  registerAction("change", changeAction);
  registerAction("enchant", enchantAction);
  registerAction("effect", effectAction);
  registerAction("table", tableAction);
}
