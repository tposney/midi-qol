import { MODULE_ID } from "../../../midi-qol.js";
import type { Activity } from "../../../globals.js";
import type { Workflow } from "../../Workflow.js";
import { addDependent, expireEffects, type OvertimeDetails } from "../../utils.js";
import { actorEffectEntries, conditionDataFor } from "./engine.js";
import type { FoundEntry } from "./types.js";
import { dcOf, takeAction } from "./activityActions.js";
import { atUsePass } from "../../steps/usePoints.js";

/*
 * An effect's `action` entries the bearer can take (Ensnaring Strike's "Break free") and its OverTime action saves
 * become one feature on the bearer, one activity per entry costing an action: a check or save activity for an entry
 * that rolls one, else a utility whose use takes the entry. The roll's result is the entry's (`then` / `else`).
 * The feature is a dependent of the effect (dnd5e deletes it with the effect), removed while the effect is disabled,
 * and favourited on a character. The active GM creates and removes it. The turn's card is still posted.
 */

const FLAG = "actionFeature";
const ENTRY_FLAG = "actionEntry";

const effectOf = (item: Item.Implementation | null | undefined) => (item?.flags?.[MODULE_ID]?.[FLAG] as { effect?: string } | undefined)?.effect;
const entryOf = (activity: Activity | null | undefined) => (activity as { flags?: Record<string, Record<string, unknown>> } | null | undefined)?.flags?.[MODULE_ID]?.[ENTRY_FLAG] as string | undefined;
const labelOf = (f: FoundEntry) => typeof (f.entry as { label?: unknown }).label === "string" ? (f.entry as { label?: string }).label! : f.entry.id;

/** A converted OverTime action save (`actionSave=`): its spec */
const overtimeSave = (f: FoundEntry) => ((f.entry.do ?? []) as Record<string, unknown>[]).find(action => action.type === "actionSave")?.details as OvertimeDetails | undefined;

/** The entries the bearer itself can take: its `action` entries, and OverTime action saves */
function bearerActions(effect: ActiveEffect.Implementation, actor: Actor.Implementation): FoundEntry[] {
  const actions = actorEffectEntries(actor, "action").filter(f => f.document === effect).filter(f => {
    const who = [f.entry.who ?? { is: "bearer" as const }].flat();
    return who.some(w => w.is === "bearer" || w.is === "self");
  });
  const saves = actorEffectEntries(actor, "turnStart").filter(f => f.document === effect && overtimeSave(f)?.saveDC !== undefined && (overtimeSave(f)?.saveDC ?? -1) > -1);
  return [...actions, ...saves];
}

const featureOf = (actor: Actor.Implementation, effect: ActiveEffect.Implementation) => actor.items.find(item => effectOf(item) === effect.uuid);

/** An entry's activity: the check or save it rolls, with its choices, else a utility */
function activityData(f: FoundEntry, effect: ActiveEffect.Implementation, actor: Actor.Implementation): Record<string, unknown> {
  const common = {
    _id: foundry.utils.randomID(), name: labelOf(f), img: effect.img,
    activation: { type: "action", value: 1, override: true },
    target: { override: true, prompt: false, affects: { type: "self" } },
    range: { override: true, units: "self" },
    duration: { units: "inst", override: true },
    midiProperties: { forceConsumeDialog: "never" },
    flags: { [MODULE_ID]: { [ENTRY_FLAG]: f.entry.id } }
  };
  const formulaOf = (dc: number) => ({ calculation: "", formula: String(dc) });
  const overtime = overtimeSave(f);
  if (overtime) {
    const name = overtime.label || effect.name;
    if (overtime.rollType === "save") return { ...common, name, type: "save", save: { ability: overtime.saveAbility, dc: formulaOf(overtime.saveDC) } };
    const skill = overtime.rollType === "skill";
    return { ...common, name, type: "check", check: { associated: skill ? overtime.saveAbility : [], ability: skill ? "" : overtime.saveAbility[0] ?? "", dc: formulaOf(overtime.saveDC), visible: true } };
  }
  const actions = (f.entry.do ?? []) as Record<string, unknown>[];
  for (const kind of ["check", "save"] as const) {
    const spec = actions.find(action => action.type === kind && (action.ability !== undefined || action.skill !== undefined)) as { ability?: string | string[], skill?: string | string[], dc?: unknown } | undefined;
    if (!spec) continue;
    const dc = dcOf(spec.dc, conditionDataFor(f, { actor, event: { bearer: actor, effect, taker: actor } }));
    if (dc === undefined) continue;
    const abilities = [spec.ability ?? []].flat();
    const skills = [spec.skill ?? []].flat();
    const formula = formulaOf(dc);
    return kind === "save" ? { ...common, type: "save", save: { ability: abilities, dc: formula } }
      : { ...common, type: "check", check: { associated: skills, ability: skills.length ? "" : abilities[0] ?? "", dc: formula, visible: true } };
  }
  return { ...common, type: "utility" };
}

async function addFeature(effect: ActiveEffect.Implementation) {
  const actor = effect.parent;
  if (!(actor instanceof Actor) || effect.disabled || featureOf(actor, effect)) return;
  const wanted = bearerActions(effect, actor);
  if (!wanted.length) return;
  const activities = wanted.map(f => activityData(f, effect, actor));
  const names = wanted.map(f => overtimeSave(f)?.label || labelOf(f));
  const name = wanted.length === 1 && names[0] !== effect.name ? `${effect.name}: ${names[0]}` : effect.name;
  const [item] = await actor.createEmbeddedDocuments("Item", [{
    name, type: "feat", img: effect.img,
    system: {
      description: { value: `<p>${names.map(n => foundry.utils.escapeHTML(n)).join(", ")}</p>` },
      activities: Object.fromEntries(activities.map(a => [a._id, a]))
    },
    flags: { [MODULE_ID]: { [FLAG]: { effect: effect.uuid } } }
  }] as never) as Item.Implementation[];
  if (!item) return;
  // The effect ended while its feature was being made
  if (!actor.effects.has(effect.id ?? "")) {
    if (item.id && actor.items.has(item.id)) await actor.deleteEmbeddedDocuments("Item", [item.id]).catch(() => undefined);
    return;
  }
  await addDependent(effect, item);
  const favorites = (actor.system as unknown as { favorites?: { type: string, id: string, sort: number }[] }).favorites;
  if ((actor.type as string) === "character" && favorites) {
    const sort = Math.max(0, ...favorites.map(f => f.sort ?? 0)) + CONST.SORT_INTEGER_DENSITY;
    await actor.update({ "system.favorites": [...favorites.map(f => ({ ...f })), { type: "item", id: `.Item.${item.id}`, sort }] } as never);
  }
}

async function removeFeature(effect: ActiveEffect.Implementation) {
  const actor = effect.parent;
  if (!(actor instanceof Actor)) return;
  const id = featureOf(actor, effect)?.id;
  if (id) await actor.deleteEmbeddedDocuments("Item", [id]);
}

/**
 * Features whose effect is gone (dnd5e's dependent clean-up missed them: seen on unlinked tokens' actors), removed after
 * any effect of the actor is deleted. Later than dnd5e's own deletion of the dependent, so the two don't both delete one.
 */
async function removeOrphanFeatures(actor: Actor.Implementation) {
  await new Promise(resolve => setTimeout(resolve, 250));
  const orphans = actor.items.filter(item => {
    const uuid = effectOf(item);
    return !!uuid && !fromUuidSync(uuid, { strict: false });
  }).map(item => item.id!);
  if (orphans.length) await actor.deleteEmbeddedDocuments("Item", orphans).catch(() => undefined);
}

export function registerActionFeatures() {
  Hooks.on("deleteActiveEffect", effect => {
    if (game.users?.activeGM?.isSelf && effect.parent instanceof Actor) void removeOrphanFeatures(effect.parent as Actor.Implementation);
  });
  Hooks.on("createActiveEffect", effect => {
    if (game.users?.activeGM?.isSelf) void addFeature(effect);
  });
  Hooks.on("updateActiveEffect", (effect, changes) => {
    if (!game.users?.activeGM?.isSelf || !("disabled" in changes)) return;
    void (effect.disabled ? removeFeature(effect) : addFeature(effect));
  });
  // A utility used: its entry taken by the bearer; the use has charged the action
  Hooks.on("dnd5e.postUseActivity", (activity: Activity) => {
    const effect = effectOf(activity.item as Item.Implementation);
    const entry = entryOf(activity);
    if (effect && entry && activity.type === "utility" && activity.actor) void takeAction(effect, entry, activity.actor as Actor.Implementation, { spent: true });
    return true;
  });
  // A check or save rolled: its result is the entry's
  atUsePass("rollComplete", "midi-qol.actionFeatures", async (workflow: Workflow) => {
    const activity = workflow.activity;
    const effect = effectOf(activity?.item as Item.Implementation | undefined);
    const entry = entryOf(activity);
    if (!effect || !entry || !workflow.actor || activity?.type === "utility") return;
    if (!workflow.saves.size && !workflow.failedSaves.size) return;
    const success = !workflow.failedSaves.size;
    const document = fromUuidSync(effect) as ActiveEffect.Implementation | null;
    const overtime = document && actorEffectEntries(workflow.actor, "turnStart").some(f => f.document === document && f.entry.id === entry && overtimeSave(f));
    // An OverTime action save made: the effect ends (its turn's tick is the effect's own)
    if (overtime) {
      if (success && document) await expireEffects(workflow.actor, [document], { "expiry-reason": "midi-qol:overTime:actionSave" });
    } else await takeAction(effect, entry, workflow.actor, { spent: true, outcome: success });
  });
}
