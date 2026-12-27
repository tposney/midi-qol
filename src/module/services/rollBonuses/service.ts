import { usageLevel, type UsageChoices } from "../../lib/usage.js";
import { usesOf } from "../../lib/usableNow.js";
import type { Activity } from "../../../globals.js";
import { diceChoices, rerollChosen, suggestLowChoices } from "../diceReroll/service.js";
import { defineService, entries, reportServiceProblem } from "../../api/services.js";
import type { Workflow } from "../../Workflow.js";
import { addRollToAsync, setBonusActionUsed, setReactionUsed, setActionUsed, refreshRollTotal, configLabel } from "../../utils.js";
import { configSettings, safeGetGameSetting } from "../../settings.js";
import { askOwner, damageTypeOption, FIELDS_FORM, iconSelect, showIconSelects } from "../../lib/askOwner.js";
import { approveBonus } from "./approval.js";
import { reveals } from "../revealPolicy/service.js";
import { bonusDamageTypeKey, isAutoChoice, rememberChoice, rememberCheckbox, rememberedChoice } from "../../lib/rememberedChoices.js";
import { standingKey } from "./standing.js";
import { announceAddedCast } from "../../lib/addedCast.js";
import { addCardNote } from "../../lib/cardNotes.js";
import type { PromptControl, PromptControlType } from "../promptControls/service.js";
import { addCanMatter, canAfford, type BonusCost, type BonusEffect, type BonusPhase, type BonusRollKind, type Outcome } from "./rules.js";

/*
 * rollBonuses (contributors): optional (or automatic) bonuses a module offers on a roll, in phases, shown in midi's
 * bonus prompt next to the flags.midi-qol.optional bonuses.
 *
 *   MidiQOL.services.register("rollBonuses", "my-module.bless", {
 *     kinds: ["attack"],
 *     for: q => [{ id: "bless", label: "Bless", phases: ["preResult"], effect: { kind: "add", formula: "1d4" }, optional: false }]
 *   });
 */

export type { BonusCost, BonusEffect, BonusPhase, BonusRollKind, Outcome } from "./rules.js";

export interface RollBonusQuery {
  kind: BonusRollKind;
  actor: Actor.Implementation;
  token?: TokenDocument.Implementation;
  /** Attack: the target (single target only). */
  target?: TokenDocument.Implementation;
  workflow?: Workflow;
  activity?: Activity;
  item?: Item.Implementation;
  /** mwak, rsak, save, heal... */
  actionType?: string;
  /** Saves and checks: the ability; skills: the skill (when the roll names one). */
  ability?: string;
  skill?: string;
  tool?: string;
  /** dnd5e's roll process, dialog and message config of the roll (live: read, don't keep) */
  rollConfig?: { config: object, dialog: object, message: object };
}

export interface BonusContext {
  query: RollBonusQuery;
  phase: BonusPhase;
  roll: Roll;
  outcome?: Outcome;
  /** What was chosen in the prompt for this bonus */
  selection?: BonusSelection;
}

/** An input shown with a bonus in the prompt (a standard prompt control) */
export type BonusInput = PromptControl & { label: string, type: PromptControlType };

/** What the player chose for a bonus in the prompt */
export interface BonusSelection {
  scaling?: number;
  /** The spell slot chosen (dnd5e's key: `spell3`, `pact`), when the bonus has `usage`; `scaling` is its level */
  usage?: string;
  /** Its inputs' and other prompt controls' values (promptControls), by name */
  inputs: Record<string, unknown>;
  damageType?: string;
  /** Token document uuids picked (targeting) */
  targets: string[];
  /** The roll's dice picked for a "choose" reroll ("die-result" indices into roll.dice; midi's prompt: inputs.dice) */
  dice?: string[];
}

/** configure's answer for a selection: the bonus as it now is */
export interface BonusConfigured {
  effect?: BonusEffect;
  cost?: BonusCost;
  /** The row's label (the formula as configured) */
  label?: string;
  /** Why it can't be taken with this selection */
  disabled?: string;
  /** How many creatures it may pick now (CAT's target scaling) */
  maxTargets?: number;
}

export interface BonusCandidate {
  /** Unique within the contributor; midi prefixes the contributor's id. */
  id: string;
  label: string;
  img?: string;
  phases: readonly BonusPhase[];
  effect: BonusEffect;
  /** False: applied without asking. */
  optional: boolean;
  priority?: number;
  /** Declared costs; a candidate whose cost does not fit what is available is not offered. midi spends them when chosen. */
  cost?: BonusCost;
  /** Its cost is spent only if the roll then succeeds (or fails): Tactical Mind, Peerless Skill, Soul Blades */
  spendIf?: "success" | "failure";
  /** Its onChosen spends the cost itself (as CAT's bonuses do): midi only checks it. */
  spendsOwnCost?: boolean;
  /**
   * Damage only: the bonus is for these targets (token document uuids), not the whole roll. Its formula is rolled when
   * chosen and added to just those targets' damage (the damageModifiers bonus stage); the damage roll is unchanged.
   */
  targets?: readonly string[];
  /** Asked before the bonus is applied (a third party's consent); false or a throw: not applied. */
  approve?: (ctx: BonusContext) => boolean | Promise<boolean>;
  /** An actor whose player is asked (BONUS_APPROVAL_QUERY) before the bonus is applied. */
  approver?: string;
  /** Offered on a natural 1 (attack fumble). */
  onFumble?: boolean;
  /** True, or why it is not offered now. */
  validate?: (ctx: BonusContext) => true | string;
  /** After it was applied: its consumption and side effects. False: its cost could not be paid (an added activity is then not added). */
  onChosen?: (ctx: BonusContext & { roll: Roll }) => Promise<void | boolean> | void | boolean;
  /** Its action was spent to no effect (a spell added to a use, countered): what else that uses up (a once-per-turn limit) */
  onWasted?: (ctx: BonusContext) => Promise<void> | void;
  /** Applies the bonus itself, in place of its effect (a macro value, a flag's own behaviour): returns the new roll. */
  apply?: (ctx: BonusContext, rollData: object) => Promise<Roll>;
  /** The prompt's icon for it (HTML), in place of the default die. */
  iconHTML?: string;
  /** Shown with it in the prompt (its tooltip) */
  description?: string;
  /**
   * postResult: on which result it is offered: "failure" (a miss, a failed save), "success" (a hit: a reaction to an
   * enemy's success) or "any". Absent: the roll's after-result ask, which opens on a failure.
   */
  when?: "failure" | "success" | "any";
  /** Whose resources pay for it (an actor uuid), when not the roller's: a bonus spent by someone else */
  spender?: string;
  /** A damage add whose type is chosen when it is taken: the types offered (one: that type) */
  damageTypes?: readonly string[];
  /**
   * Damage: it reacts to the dice rolled, so it is offered after the damage roll. Without it a damage add is
   * chosen before the roll and becomes part of it (dnd5e doubles its dice on a critical, keeps its type).
   */
  needsRoll?: boolean;
  /**
   * A spell's slot, chosen in the prompt from dnd5e's options (lib/usage.ts); the formula reads its level as
   * `@bonus.scaling`. Its `configure` gives the cost for the slot chosen.
   */
  usage?: UsageChoices;
  /** Spent at a level from `min` (default 1) to `max`; the formula reads it as `@bonus.scaling` */
  scaling?: { max: number, min?: number, label?: string };
  /** Inputs shown with it; the formula reads them as `@bonus.inputs.<name>` */
  inputs?: readonly BonusInput[];
  /**
   * The player picks up to `max` creatures: from `candidates` (token document uuids) when given, else those within
   * `range` feet of the roller, by disposition to it
   */
  targeting?: { max: number, candidates?: readonly string[], range?: number, disposition?: "ally" | "enemy" | "any", self?: boolean };
  /** A spell's bonus: its level (the use card's note names the level it was cast at) */
  spell?: { level: number };
  /** The bonus for a selection, asked as the player changes it (CAT's updateScaling and input formulas) */
  configure?: (selection: BonusSelection, ctx: BonusContext) => BonusConfigured | undefined | Promise<BonusConfigured | undefined>;
}

export interface RollBonusContributor {
  /** Roll kinds it may offer bonuses for (a cheap filter); all when omitted. */
  kinds?: readonly BonusRollKind[];
  for(query: RollBonusQuery): readonly BonusCandidate[] | undefined | Promise<readonly BonusCandidate[] | undefined>;
}

declare module "../../api/services.js" {
  interface MidiServices { rollBonuses: RollBonusContributor }
}

export let rollBonusesService: ReturnType<typeof defineService<RollBonusContributor>>;

/**
 * What rollBonuses reads from a candidate, by version: 1 the base fields; 2 chosen bonuses applied in
 * orderForApplication order, a damage `add` with its own damageType or critical as its own damage roll; 3 `apply`,
 * `iconHTML`, `description`, `when`, `spender`, `damageTypes`; 4 `scaling`, `inputs`, `targeting`, `configure`, the
 * selection on the context, a prompt provider's `ask` answering `{ id, selection }`; 5 the effect kind `rider` (the
 * bonus's own code does the work) is named `custom`, `usage` (a spell's slot chosen in the row), the effect kind
 * `activity` (an activity added to the use), a same-type damage add taken after a critical's roll is doubled as
 * the roll was (critical "never": not), `onChosen` may answer false.
 */
export const ROLL_BONUSES_CONTRACT = 5;

/**
 * A bonus's formula as it will be rolled: its level and inputs (`@bonus.*`) and the roll's data filled in, simplified
 * (`(@bonus.scaling + 1)d8` at level 2: `3d8`); as written if it can't be
 * @param formula the bonus's formula
 * @param rollData the roll data its formula is filled from
 * @param selection the level and inputs chosen; none: its lowest level
 * @param scaling the bonus's levels
 */
export function shownFormula(formula: string, rollData: object, selection?: Pick<BonusSelection, "scaling" | "inputs">, scaling?: number): string {
  const data = { ...rollData, bonus: { scaling: selection?.scaling ?? scaling ?? 1, inputs: selection?.inputs ?? {} } };
  try {
    const filled = Roll.replaceFormulaData(formula, data, { missing: "0" });
    const simplify = (globalThis as { dnd5e?: { dice?: { simplifyRollFormula?: (formula: string) => string } } }).dnd5e?.dice?.simplifyRollFormula;
    return simplify?.(filled) || filled;
  } catch {
    return formula;
  }
}

/** The level a bonus is taken at without a choice: its slot's (the lowest left), else its lowest */
export function defaultScaling(candidate: Pick<BonusCandidate, "scaling" | "usage">): number | undefined {
  return candidate.usage ? usageLevel(candidate.usage) : candidate.scaling ? candidate.scaling.min ?? 1 : undefined;
}

/** A level, inputs or a configured cost chosen in the bonus prompt: not offered where there is no prompt (before a damage roll) */
export function choosesInPrompt(candidate: BonusCandidate): boolean {
  return !!candidate.scaling || !!candidate.usage || !!candidate.configure || !!candidate.inputs?.length;
}

/** Whether a candidate is offered for this result after the roll (its `when`) */
export function offeredForResult(candidate: { when?: "failure" | "success" | "any" }, phase: BonusPhase, outcome: Outcome | undefined): boolean {
  if (phase !== "postResult" || !candidate.when || candidate.when === "any" || outcome?.success === undefined) return true;
  return candidate.when === "success" ? outcome.success : !outcome.success;
}

/**
 * Whether a candidate could change the roll's success against its target (the roll's AC or DC): adds only (a reroll,
 * a replacement or advantage may always matter), not damage; an attack's natural 20 or 1 fixes the result.
 */
async function couldMatter(candidate: BonusCandidate, query: RollBonusQuery, roll: Roll, outcome: Outcome | undefined): Promise<boolean> {
  if (candidate.effect.kind !== "add" || query.kind === "damage" || candidate.apply) return true;
  const target = Number((roll.options as { target?: unknown }).target);
  if (!Number.isFinite(target) || typeof roll.total !== "number") return true;
  if (query.kind === "attack" && (outcome?.isCritical || outcome?.isFumble)) return false;
  try {
    const data = { ...(query.activity ?? query.item ?? query.actor)?.getRollData?.() ?? {}, ...roll.data };
    const formula = Roll.replaceFormulaData(candidate.effect.formula, data, { missing: "0" });
    const max = (await new Roll(formula).evaluate({ maximize: true })).total ?? 0;
    const min = (await new Roll(formula).evaluate({ minimize: true })).total ?? 0;
    return addCanMatter(roll.total, target, min, max);
  } catch {
    return true;
  }
}

/** Whether this user sees what decides the roll's result (an attack's target AC, a save's or check's DC), and hasn't asked to see every offer */
function outcomeVisible(query: RollBonusQuery): boolean {
  const user = game.user ?? undefined;
  if (!user || safeGetGameSetting("midi-qol", "ShowAllBonusOffers")) return false;
  if (query.kind === "attack") return reveals({ subject: "ac", user, caster: query.actor, target: query.target?.actor ?? undefined });
  if (["save", "check", "skill", "tool"].includes(query.kind))
    return reveals({ subject: "challenge", user, caster: query.workflow?.actor ?? undefined, target: query.actor });
  return false;
}

/**
 * The damage type a damage add with several types is taken as: the roller's remembered type while it is one
 * of the types, else asked, with "Remember this choice"
 */
export async function chooseDamageType(types: readonly string[], label: string, actor?: Actor.Implementation, rememberKey?: string, askAgain = false): Promise<string | undefined> {
  if (types.length <= 1) return types[0];
  const remembered = actor && rememberKey ? rememberedChoice(actor, rememberKey) : undefined;
  if (!askAgain && isAutoChoice(remembered) && typeof remembered.value === "string" && types.includes(remembered.value)) return remembered.value;
  // The last answer offered first
  const last = typeof remembered?.value === "string" && types.includes(remembered.value) ? remembered.value : undefined;
  const typeLabel = (type: string) => configLabel("damage", type);
  const content = `${iconSelect("damageType", types.map(damageTypeOption), last)}${actor && rememberKey ? rememberCheckbox("remember") : ""}`;
  const ask = { form: FIELDS_FORM, kind: "choice", title: label, content, buttons: [{ action: "ok", label: game.i18n?.localize("Confirm") ?? "OK", default: true }],
    timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000, fallback: () => null };
  // The actor's owner, with the player save time-out (none: this client): the first type when not answered
  const chosen = (actor ? await askOwner<{ damageType?: string, remember?: boolean }>(actor, ask)
    : await foundry.applications.api.DialogV2.input({ window: { title: label }, content, rejectClose: false, render: (_event: Event, app: foundry.applications.api.DialogV2) => showIconSelects(app.element) }).catch(() => null)) as { damageType?: string, remember?: boolean } | null;
  const type = typeof chosen?.damageType === "string" && types.includes(chosen.damageType) ? chosen.damageType : last ?? types[0];
  if (chosen && actor && rememberKey && type)
    await rememberChoice(actor, { key: rememberKey, value: type, auto: !!chosen.remember, label: `${label}: ${game.i18n?.localize("DND5E.DamageType") ?? "Damage type"}`, valueLabel: typeLabel(type) });
  return type;
}

export function defineRollBonusesService() {
  rollBonusesService = defineService<RollBonusContributor>("rollBonuses", { step: "attack",
    kind: "contributors", contract: ROLL_BONUSES_CONTRACT,
    label: "midi-qol.ItemView.Section.bonuses", description: "midi-qol.Services.About.rollBonuses"
  });
}

/** A contributor's candidate, its id prefixed with the contributor's. */
export type OfferedBonus = BonusCandidate & {
  contributor: string;
  /** The prompt's selection, the bonus already configured for it */
  selection?: BonusSelection;
  /** A flags.midi-qol.optional bonus: its flag (a flag can offer two values, both withdrawn when one is used) and its name */
  flagKey?: string;
  flagLabel?: string;
};

/** Asks every contributor (or only those named) for the roll's candidates for `phase`, keeping those valid now and affordable. */
export async function collectBonusCandidates(query: RollBonusQuery, phase: BonusPhase, roll: Roll, outcome?: Outcome, only?: readonly string[]): Promise<OfferedBonus[]> {
  if (!rollBonusesService) return [];
  const offered: OfferedBonus[] = [];
  for (const { id: contributor, provider } of entries<RollBonusContributor>("rollBonuses")) {
    if (only && !only.includes(contributor)) continue;
    if (provider.kinds && !provider.kinds.includes(query.kind)) continue;
    let candidates: readonly BonusCandidate[] | undefined;
    try {
      candidates = await provider.for(query);
    } catch (err) {
      reportServiceProblem("rollBonuses", contributor, `failed for a ${query.kind} roll`, err);
      continue;
    }
    for (const candidate of candidates ?? []) {
      if (!candidate.phases.includes(phase)) continue;
      if (!offeredForResult(candidate, phase, outcome)) continue;
      if (outcome?.isFumble && !candidate.onFumble) continue;
      if (!canAfford(candidate.cost)) continue;
      // A reroll of 1s with none showing does nothing (and costs nothing)
      if (candidate.effect.kind === "reroll" && candidate.effect.dice === "ones" && !onesOf(roll).length) continue;
      // Advantage or disadvantage the roll already has changes nothing
      if (candidate.effect.kind === "mode" && rollModeOf(roll) === candidate.effect.mode) continue;
      // Skip an optional offer that can't change a result the roller can see (automatic bonuses still apply)
      if (candidate.optional && !await couldMatter(candidate, query, roll, outcome) && outcomeVisible(query)) continue;
      try {
        if (candidate.validate && candidate.validate({ query, phase, roll, outcome }) !== true) continue;
      } catch (err) {
        reportServiceProblem("rollBonuses", contributor, `${candidate.label}: validate failed`, err);
        continue;
      }
      offered.push({ ...candidate, id: `${contributor}:${candidate.id}`, contributor });
    }
  }
  return offered;
}

type D20Result = { result: number, active?: boolean, discarded?: boolean, rerolled?: boolean };

/** A d20's modifiers that keep the higher or lower die: dnd5e's own (adv, dis) and the dice ones (kh, kl) */
const KEEPS_HIGHER = /^(adv|kh)/i, KEEPS_LOWER = /^(dis|kl)/i;

/** The advantage or disadvantage a rolled d20 roll has, from its d20's modifiers */
function rollModeOf(roll: Roll): "advantage" | "disadvantage" | undefined {
  const term = roll.terms[0];
  if (!(term instanceof foundry.dice.terms.Die) || term.faces !== 20) return undefined;
  return term.modifiers.some(m => KEEPS_HIGHER.test(m)) ? "advantage" : term.modifiers.some(m => KEEPS_LOWER.test(m)) ? "disadvantage" : undefined;
}

/**
 * A d20 roll given advantage or disadvantage after it was rolled: a copy whose d20 has a second die (rolled now if it
 * has one) and keeps the higher (advantage) or lower; the other mode already on it cancels to the first die.
 */
export async function applyRollMode(roll: Roll, mode: "advantage" | "disadvantage"): Promise<Roll> {
  const copy = (roll.constructor as typeof Roll).fromData(JSON.parse(JSON.stringify(roll))) as Roll;
  const term = copy.terms[0];
  if (!(term instanceof foundry.dice.terms.Die) || term.faces !== 20) return roll;
  const modifiers = term.modifiers.filter(m => !KEEPS_HIGHER.test(m) && !KEEPS_LOWER.test(m));
  const has = rollModeOf(copy);
  const had = has === "advantage" ? 1 : has === "disadvantage" ? -1 : 0;
  const wanted = mode === "advantage" ? 1 : -1;
  const final = had === 0 ? wanted : had === wanted ? had : 0;
  const results = term.results as D20Result[];
  const live = results.filter(r => !r.rerolled);
  if (final !== 0 && live.length < 2) {
    const extra = await new Roll("1d20").evaluate();
    const result: D20Result = { result: extra.total ?? 1, active: true };
    results.push(result);
    live.push(result);
  }
  for (const r of live) { r.active = false; r.discarded = true; }
  const kept = final === 1 ? live.reduce((a, b) => b.result > a.result ? b : a)
    : final === -1 ? live.reduce((a, b) => b.result < a.result ? b : a) : live[0];
  kept.active = true;
  kept.discarded = false;
  term.modifiers = final === 1 ? [...modifiers, "kh"] : final === -1 ? [...modifiers, "kl"] : modifiers;
  term.number = Math.max(1, live.length);
  refreshRollTotal(copy);
  foundry.utils.setProperty(copy, "options.advantageMode", final);
  return copy;
}

/**
 * A "choose" reroll: the dice picked (the bonus prompt's), else up to `max` below their average, lowest first, rerolled
 * through the diceReroll service, keeping the new, higher or lower result; a copy, the old results kept as rerolled
 */
async function rerollPickedDice(roll: Roll, effect: Extract<BonusEffect, { kind: "reroll" }>, rollData: object): Promise<Roll> {
  let count = typeof effect.max === "number" ? effect.max : 1;
  if (typeof effect.max === "string" && effect.max.trim()) count = (await new Roll(effect.max, { ...roll.data, ...rollData }).evaluate()).total ?? 1;
  count = Math.max(0, Math.floor(count));
  const keys = (effect.picked ?? suggestLowChoices(diceChoices([roll]), count)).slice(0, count);
  const [rerolled] = await rerollChosen([roll], keys, effect.keep === "ask" ? "new" : effect.keep);
  return rerolled;
}

/** The roll's dice showing 1, as diceReroll keys */
const onesOf = (roll: Roll): string[] => diceChoices([roll]).filter(d => d.result === 1).map(d => d.key);

/** The roll after one bonus's effect, from the roll data of the use. */
export async function applyBonusEffect(roll: Roll, effect: BonusEffect, rollData: object, label: string): Promise<Roll> {
  const nameTerms = (bonusRoll: Roll) => {
    for (const term of bonusRoll.terms) if (!(term instanceof foundry.dice.terms.OperatorTerm)) term.options.flavor ||= label;
  };
  switch (effect.kind) {
    case "add": {
      const bonus = await new Roll(effect.formula, { ...roll.data, ...rollData }).evaluate();
      nameTerms(bonus);
      return addRollToAsync(roll, bonus);
    }
    case "reroll": {
      if (effect.dice === "choose") return rerollPickedDice(roll, effect, rollData);
      if (effect.dice === "ones") return (await rerollChosen([roll], onesOf(roll), effect.keep === "ask" ? "new" : effect.keep))[0];
      const options = effect.dice === "max" ? { maximize: true } : effect.dice === "min" ? { minimize: true } : {};
      const RollClass = roll.constructor as typeof Roll;
      const rerolled: Roll = effect.addFormula
        ? await new RollClass(`${roll.formula} ${effect.addFormula}`, { ...roll.data, ...rollData }, roll.options).evaluate(options)
        : await roll.reroll(options);
      if (effect.keep === "higher") return (rerolled.total ?? 0) >= (roll.total ?? 0) ? rerolled : roll;
      if (effect.keep === "lower") return (rerolled.total ?? 0) <= (roll.total ?? 0) ? rerolled : roll;
      return rerolled;
    }
    case "mode":
      return applyRollMode(roll, effect.mode);
    case "replace": {
      const RollClass = roll.constructor as typeof Roll;
      return new RollClass(effect.formula, { ...roll.data, ...rollData }, roll.options).evaluate();
    }
    case "outcome": {
      // A copy with the same dice (clone() would roll them again)
      const changed = (roll.constructor as typeof Roll).fromData(JSON.parse(JSON.stringify(roll))) as Roll;
      foundry.utils.setProperty(changed, "options.success", effect.success);
      return changed;
    }
    case "critical": {
      const term = roll.terms[0];
      if (term instanceof foundry.dice.terms.DiceTerm) {
        const result = term.results.find(r => r.active)?.result ?? roll.total;
        foundry.utils.setProperty(term, "options.critical", result);
        foundry.utils.setProperty(roll, "options.criticalSuccess", result);
      }
      return roll;
    }
    case "custom":
    case "activity":
      return roll;
  }
}

/**
 * Spends a declared cost from `actor`: actions through midi's economy markers, item/activity uses, spell slots, an
 * attribute, hit dice. effectCount and oncePer are midi-flag bookkeeping (the flags spend their own); material is not
 * spent (reported).
 */
export async function spendBonusCost(actor: Actor.Implementation, cost: BonusCost | undefined, label: string): Promise<void> {
  if (!cost) return;
  const report = (message: string) => reportServiceProblem("rollBonuses", "midi-qol", `${label}: ${message}`);
  for (const [key, entry] of Object.entries(cost.actions ?? {})) {
    if (!entry.cost) continue;
    if (key === "reaction") await setReactionUsed(actor);
    else if (key === "bonus") await setBonusActionUsed(actor);
    else if (key === "action") await setActionUsed(actor);
    else report(`unknown action cost "${key}"`);
  }
  for (const [uuid, entry] of Object.entries(cost.itemUses ?? {})) {
    const item = fromUuidSync(uuid);
    if (!(item instanceof Item)) { report(`no item ${uuid}`); continue; }
    await usesOf(item as Item.Implementation)?.spend(entry.cost);
  }
  for (const [uuid, entry] of Object.entries(cost.activityUses ?? {})) {
    const activity = fromUuidSync(uuid) as Activity | null;
    if (!activity?.update) { report(`no activity ${uuid}`); continue; }
    await usesOf(activity)?.spend(entry.cost);
  }
  for (const [slot, entry] of Object.entries(cost.spellSlots ?? {})) {
    const value = foundry.utils.getProperty(actor, `system.spells.${slot}.value`);
    if (typeof value !== "number") { report(`no spell slot ${slot}`); continue; }
    await actor.update({ [`system.spells.${slot}.value`]: Math.max(0, value - entry.cost) });
  }
  for (const [path, entry] of Object.entries(cost.attribute ?? {})) {
    const value = foundry.utils.getProperty(actor, path);
    if (typeof value !== "number") { report(`no number at ${path}`); continue; }
    await actor.update({ [path]: value - entry.cost });
  }
  for (const [die, entry] of Object.entries(cost.hitDice ?? {})) {
    // A class whose hit die is `die` with enough left
    // @ts-expect-error no dnd5e-types
    const cls = actor.items.find(i => i.type === "class" && i.system.hd?.denomination === die && (i.system.hd?.value ?? 0) >= entry.cost);
    if (!cls) { report(`no ${die} hit die left`); continue; }
    // @ts-expect-error no dnd5e-types
    await cls.update({ "system.hd.spent": (cls.system.hd.spent ?? 0) + entry.cost });
  }
  if (Object.keys(cost.material ?? {}).length) report("material costs are not spent by midi");
}

/** Whether a `spendIf` bonus's cost is spent now: the roll's result against its target (DC or AC); spent when unknown */
export function spendsNow(spendIf: "success" | "failure" | undefined, roll: Roll): boolean {
  if (!spendIf) return true;
  const target = Number((roll.options as { target?: number }).target);
  if (!Number.isFinite(target) || typeof roll.total !== "number") return true;
  const success = roll.total >= target;
  return spendIf === "success" ? success : !success;
}

/** Applies a bonus and runs its onChosen; a failure is reported and leaves the roll unchanged. */
export async function applyOfferedBonus(bonus: OfferedBonus, ctx: BonusContext, rollData: object): Promise<Roll> {
  let roll = ctx.roll;
  if (!(await approveBonus(bonus, ctx))) return roll;
  try {
    // The prompt's selection (@bonus.scaling / @bonus.inputs.<name>); without one (a standing choice, a macro's use)
    // its lowest level and its inputs' defaults
    const selection: BonusSelection | undefined = bonus.selection ?? (bonus.scaling || bonus.usage || bonus.inputs?.length
      ? { scaling: defaultScaling(bonus), ...(bonus.usage?.selected ? { usage: bonus.usage.selected } : {}), targets: [],
        inputs: Object.fromEntries((bonus.inputs ?? []).filter(i => i.default !== undefined).map(i => [i.name, i.default!])) }
      : undefined);
    if (selection) {
      ctx = { ...ctx, selection };
      rollData = { ...rollData, bonus: { scaling: selection.scaling ?? 1, inputs: selection.inputs } };
    }
    // Taken without the prompt: configured for that selection here (the prompt configures its own)
    if (!bonus.selection && selection && bonus.configure) {
      const configured = await bonus.configure(selection, ctx);
      if (configured?.disabled) return roll;
      if (configured) bonus = { ...bonus, ...(configured.effect ? { effect: configured.effect } : {}), ...(configured.cost ? { cost: configured.cost } : {}) };
    }
    let effect = bonus.effect;
    if (effect.kind === "add" && !effect.damageType && selection?.damageType) effect = { ...effect, damageType: selection.damageType };
    const pickedDice = selection?.dice ?? (Array.isArray(selection?.inputs.dice) ? selection.inputs.dice.filter((key): key is string => typeof key === "string") : undefined);
    if (effect.kind === "reroll" && effect.dice === "choose" && pickedDice) effect = { ...effect, picked: pickedDice };
    if (effect.kind === "add" && !effect.damageType && bonus.damageTypes?.length)
      effect = { ...effect, damageType: await chooseDamageType(bonus.damageTypes, bonus.label, ctx.query.actor, bonusDamageTypeKey(standingKey(bonus)), !!ctx.query.workflow?.workflowOptions?.askRemembered) };
    const targets = selection?.targets.length ? selection.targets : bonus.targets;
    const rollType = (ctx.roll.options as { type?: string }).type;
    if (targets?.length && ctx.query.kind === "damage" && effect.kind === "add" && ctx.query.workflow) {
      const extra = await new Roll(effect.formula, { ...ctx.roll.data, ...rollData }).evaluate();
      ctx.query.workflow.addTargetedDamageBonus({ targets: [...targets], amount: extra.total ?? 0,
        type: effect.damageType ?? rollType ?? "none", label: bonus.label });
    } else if (ctx.query.kind === "damage" && effect.kind === "add" && ctx.query.workflow
      && ((effect.damageType && effect.damageType !== rollType) || effect.critical === "force" || effect.critical === "never"
        // Taken after a critical's roll: its dice are doubled as the roll's were, in a roll of its own
        || (!bonus.apply && !!ctx.query.workflow.isCritical && /\dd\d|\)d\d/i.test(effect.formula)))) {
      // Its own damage roll: its type and its critical, not merged into the roll it was offered on
      const workflow = ctx.query.workflow;
      const isCritical = effect.critical === "force" ? true : effect.critical === "never" ? false : !!workflow.isCritical;
      // Its formula as shown in the prompt (`3d8`, not `(2 + 1)d8`)
      const data = { ...ctx.roll.data, ...rollData };
      // @ts-expect-error no dnd5e-types
      const extra: Roll = await new CONFIG.Dice.DamageRoll(shownFormula(effect.formula, data, selection, defaultScaling(bonus)), data,
        { type: effect.damageType ?? rollType, isCritical, flavor: bonus.label }).evaluate();
      for (const term of extra.terms) if (!(term instanceof foundry.dice.terms.OperatorTerm)) term.options.flavor ||= bonus.label;
      await workflow.setBonusDamageRolls([...(workflow.bonusDamageRolls ?? []), extra]);
    } else if (bonus.apply) roll = await bonus.apply(ctx, rollData);
    else roll = await applyBonusEffect(ctx.roll, effect, rollData, bonus.label);
    // A changed roll is a new object: carry forward what was used on the roll it came from (an `apply` records its own)
    if (!bonus.apply) {
      const used: string[] = [...(foundry.utils.getProperty(ctx.roll, "flags.midi-qol.optionalsUsed") as string[] ?? [])];
      used.push(bonus.id);
      foundry.utils.setProperty(roll, "flags.midi-qol.optionalsUsed", used);
    }
    const spender = bonus.spender ? fromUuidSync(bonus.spender) : undefined;
    // A spell added to the use is cast now: a reaction may counter it. Countered: the action it took is spent, its
    // slot and uses are not, and it is not added
    const addedSpell = effect.kind === "activity" && bonus.spell && ctx.query.workflow ? fromUuidSync(effect.activity) as Activity | null : null;
    if (addedSpell && ctx.query.workflow) {
      const countered = await announceAddedCast(ctx.query.workflow, addedSpell, selection?.scaling ?? bonus.spell?.level);
      if (countered !== undefined) {
        if (bonus.cost?.actions) await spendBonusCost(spender instanceof Actor ? spender : ctx.query.actor, { actions: bonus.cost.actions }, bonus.label);
        await bonus.onWasted?.(ctx);
        const text = game.i18n?.format("midi-qol.AddedActivity.Countered", { name: bonus.label, by: countered }) ?? `${bonus.label}: ${countered}`;
        await addCardNote(ctx.query.workflow, `<p>${foundry.utils.escapeHTML(text)}</p>`, { anchor: "bonusDamage", position: "after", key: `midi-qol.countered.${bonus.id}` });
        return roll;
      }
    }
    // Paid by its spender, else the roller; a spendIf cost only on that result against the roll's DC or AC
    if (!bonus.spendsOwnCost && spendsNow(bonus.spendIf, roll)) await spendBonusCost(spender instanceof Actor ? spender : ctx.query.actor, bonus.cost, bonus.label);
    const paid = await bonus.onChosen?.({ ...ctx, roll });
    // An activity added to the use, once it is paid for: a spell at the level of its slot, cast by it
    if (effect.kind === "activity" && paid !== false && ctx.query.workflow) {
      const activity = fromUuidSync(effect.activity) as Activity | null;
      if (activity) await ctx.query.workflow.addActivity(activity, { label: bonus.label, ...(bonus.spell ? { level: selection?.scaling ?? bonus.spell.level, cast: true }
        : bonus.usage?.scaled && selection?.scaling ? { scaling: selection.scaling - 1 } : {}),
        ...(effect.mode ? { mode: effect.mode } : {}), ...(effect.critical ? { critical: effect.critical } : {}) });
    }
  } catch (err) {
    reportServiceProblem("rollBonuses", bonus.contributor, `${bonus.label}: applying it failed`, err);
  }
  return roll;
}
