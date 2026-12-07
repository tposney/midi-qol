// A literal, not midi-qol.ts's MODULE_ID: this module is evaluated inside midi-qol.ts's import cycle
const MODULE_ID = "midi-qol";

/*
 * Damage midi has calculated, applied through dnd5e's Actor5e#applyDamage.
 *
 * - calculateDamage short-circuit: an application carrying PRECALCULATED returns midi's totals; dnd5e's calculation
 *   and the calculate hooks don't run a second time.
 * - Update marker: applyDamage drops the caller's options before its actor update, so midi's preApplyDamage handler
 *   stamps the update with a one-off flag and midi's preUpdateActor handler swaps it for the recorded update options
 *   and pinned values. The flag is never stored. (Goes when dnd5e forwards update options.)
 */

/** What dnd5e's calculateDamage returns: the damages with the totals attached. */
export interface DamageSummary {
  damages: object[];
  amount: number;
  temp: number;
  tempMax: number;
}

export interface CalculatedDamageApplication {
  /** Update options for the actor update (noConcentrationCheck, isUndo, dnd5e.concentrationCheck...). */
  updateOptions?: Record<string, unknown>;
  /** Added to dnd5e's updates before other preApplyDamage handlers see them (death save failures): flat paths. */
  updates?: Record<string, unknown>;
  /** Values written last, after every hook (undo/redo restores): flat paths. */
  extraUpdates?: Record<string, unknown>;
}

const PRECALCULATED = Symbol("midi-qol.precalculatedDamage");
const UPDATE_OPTIONS = Symbol("midi-qol.damageUpdateOptions");
const MARKER = `flags.${MODULE_ID}.damageApplication`;
/** A record whose update never came (preApplyDamage or modifyTokenAttribute cancelled) is dropped after this. */
const ABANDONED_MS = 30_000;

const pending = new Map<string, CalculatedDamageApplication & { timer: ReturnType<typeof setTimeout> }>();

type DamageOptions = Record<string | symbol, unknown>;

const DAMAGE_TYPES = Symbol("midi-qol.calculatedDamageTypes");

/** The damage types with a value in the options' last calculation (applyDamage passes its options to calculateDamage) */
export function calculatedDamageTypes(options: object | undefined): Set<string> {
  return ((options as DamageOptions | undefined)?.[DAMAGE_TYPES] as Set<string> | undefined) ?? new Set();
}

const DAMAGE_BY_TYPE = Symbol("midi-qol.calculatedDamage");

/** The amounts by type of the options' last calculation */
export function calculatedDamage(options: object | undefined): Map<string, number> {
  return ((options as DamageOptions | undefined)?.[DAMAGE_BY_TYPE] as Map<string, number> | undefined) ?? new Map();
}

/** Not damage taken: healing, temporary hit points, midi's own types */
const NOT_TAKEN = new Set(["healing", "temphp", "midi-none", "vitality", "maximum"]);

/** The damage taken in calculated damages, by type and in all: `{ total, <type>: amount }` */
export function takenByType(calculated: Iterable<{ type?: string, value?: number }> | undefined): Record<string, number> {
  const taken: Record<string, number> = { total: 0 };
  for (const { type, value } of calculated ?? []) {
    if (!type || NOT_TAKEN.has(type) || !(Number(value) > 0)) continue;
    taken[type] = (taken[type] ?? 0) + Number(value);
    taken.total += Number(value);
  }
  return taken;
}

/**
 * On an application's options (not stored): its `damaged` rules are raised by whoever asked for it, once the GM
 * reports it applied (requestReverseDamageCard), not from the applyDamage fact
 */
export const RULES_RAISED_OPTION = "midiRulesRaised";

function noteDamageTypes(options: DamageOptions, result: unknown) {
  if (!options || typeof options !== "object" || !Array.isArray(result)) return;
  const byType = new Map<string, number>();
  for (const d of result as { type?: string, value?: number }[]) if (d.type && Number(d.value)) byType.set(d.type, (byType.get(d.type) ?? 0) + Number(d.value));
  Object.defineProperty(options, DAMAGE_TYPES, { value: new Set(byType.keys()), enumerable: false, configurable: true });
  Object.defineProperty(options, DAMAGE_BY_TYPE, { value: byType, enumerable: false, configurable: true });
}

/** libWrapper MIXED on Actor5e#calculateDamage (a precalculated application never calls dnd5e's). */
function calculateDamageWrapper(this: Actor.Implementation, wrapped: (damages: object[], options?: object) => unknown, damages: object[], options: DamageOptions = {}) {
  const summary = options?.[PRECALCULATED] as DamageSummary | undefined;
  if (!summary) {
    const calculated = wrapped(damages, options);
    noteDamageTypes(options, calculated);
    return calculated;
  }
  const result = foundry.utils.deepClone(summary.damages ?? damages) as object[] & Partial<DamageSummary>;
  result.amount = summary.amount;
  result.temp = summary.temp;
  result.tempMax = summary.tempMax;
  noteDamageTypes(options, result);
  return result;
}

export function registerDamageApplication() {
  globalThis.libWrapper.register(MODULE_ID, "CONFIG.Actor.documentClass.prototype.calculateDamage", calculateDamageWrapper, "MIXED");
}

/**
 * Applies damage midi has already calculated with dnd5e's applyDamage: dnd5e fires preApplyDamage,
 * modifyTokenAttribute and applyDamage and makes the update; `application` reaches that update. `options` is used as
 * it is (not copied): the hooks get the same object, non-enumerable properties included (the card origin).
 * @param actor the actor damaged
 * @param summary what dnd5e's calculateDamage returned: the damages with their totals
 * @param application update options and extra values for the actor update
 * @param options dnd5e's applyDamage options
 */
export async function applyCalculatedDamage(actor: Actor.Implementation, summary: DamageSummary,
  application: CalculatedDamageApplication = {}, options: Record<string, unknown> = {}): Promise<Actor.Implementation> {
  return applyThroughDnd5e(actor, summary.damages, summary, application, options);
}

/** dnd5e's applyDamage with its own calculation (the card's ×N), `application` reaching the update. */
export async function applyDamageWithOptions(actor: Actor.Implementation, damages: object[],
  application: CalculatedDamageApplication = {}, options: Record<string, unknown> = {}): Promise<Actor.Implementation> {
  return applyThroughDnd5e(actor, damages, undefined, application, options);
}

async function applyThroughDnd5e(actor: Actor.Implementation, damages: object[], summary: DamageSummary | undefined,
  application: CalculatedDamageApplication, options: Record<string, unknown>): Promise<Actor.Implementation> {
  const applyOptions = options as DamageOptions;
  if (summary) Object.defineProperty(applyOptions, PRECALCULATED, { value: summary, enumerable: false, configurable: true });
  Object.defineProperty(applyOptions, UPDATE_OPTIONS, { value: application, enumerable: false, configurable: true });
  try {
    // @ts-expect-error no dnd5e-types
    return await actor.applyDamage(damages, applyOptions);
  } finally {
    delete applyOptions[PRECALCULATED];
    delete applyOptions[UPDATE_OPTIONS];
  }
}

/**
 * From midi's dnd5e.preApplyDamage handler, after its own work: stamps the update when the application is midi's or
 * midi's handler wants update options of its own on it (`extraOptions`).
 */
export function stampDamageApplication(updates: Record<string, unknown>, options: DamageOptions | undefined, extraOptions?: Record<string, unknown>) {
  const given = options?.[UPDATE_OPTIONS] as CalculatedDamageApplication | undefined;
  if (!given && !extraOptions) return;
  if (given?.updates) Object.assign(updates, given.updates);
  const application: CalculatedDamageApplication = { ...given };
  if (extraOptions) application.updateOptions = foundry.utils.mergeObject(application.updateOptions ?? {}, extraOptions, { inplace: false });
  const id = foundry.utils.randomID();
  pending.set(id, { ...application, timer: setTimeout(() => pending.delete(id), ABANDONED_MS) });
  updates[MARKER] = id;
}

const AFTER_APPLIED = Symbol("midi-qol.afterDamageApplied");

/** Runs `step` once the actor update of this applyDamage call has been made (from dnd5e.applyDamage); not if it is cancelled. */
export function afterDamageApplied(options: DamageOptions, step: () => Promise<unknown>) {
  const steps = (options[AFTER_APPLIED] as (() => Promise<unknown>)[] | undefined) ?? [];
  if (!steps.length) Object.defineProperty(options, AFTER_APPLIED, { value: steps, enumerable: false, configurable: true });
  steps.push(step);
}

/** From midi's dnd5e.applyDamage handler. */
export async function runAfterDamageApplied(options: DamageOptions | undefined) {
  const steps = options?.[AFTER_APPLIED] as (() => Promise<unknown>)[] | undefined;
  if (!steps?.length) return;
  delete options![AFTER_APPLIED];
  for (const step of steps) {
    try { await step(); } catch (err) { console.error("midi-qol | after damage applied", err); }
  }
}

/** From midi's preUpdateActor handler (first): swaps the stamp for the recorded options and pinned values. */
export function consumeDamageApplication(changes: Record<string, any>, options: Record<string, unknown>) {
  let id: unknown = changes[MARKER];
  if (id !== undefined) delete changes[MARKER];
  else {
    const flags = changes.flags?.[MODULE_ID];
    id = flags?.damageApplication;
    if (id === undefined) return;
    delete flags.damageApplication;
    if (foundry.utils.isEmpty(flags)) delete changes.flags[MODULE_ID];
    if (foundry.utils.isEmpty(changes.flags)) delete changes.flags;
  }
  const application = pending.get(id as string);
  if (!application) return;
  clearTimeout(application.timer);
  pending.delete(id as string);
  if (application.updateOptions) foundry.utils.mergeObject(options, application.updateOptions);
  if (application.extraUpdates) foundry.utils.mergeObject(changes, foundry.utils.expandObject(application.extraUpdates));
}
