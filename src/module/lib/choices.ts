import type { Workflow } from "../Workflow.js";
import { MODULE_ID } from "../../midi-qol.js";
import type { Activity } from "../../globals.js";
import type { TableResultChoice } from "./tables.js";
import { activityChoiceKey, isAutoChoice, rememberChoices, rememberCheckbox, rememberedChoice } from "./rememberedChoices.js";
import { conditionsPresent } from "./entries/conditionRemoval.js";
import { askOwner, damageTypeOption, FIELDS_FORM, iconSelect, type FormOption } from "./askOwner.js";
import { configSettings } from "../settings.js";
import { evalCondition, findNearby } from "../utils.js";
import { tokenFor } from "./tokenResolver.js";
import { tokenOf } from "./tokenDocumentSet.js";
import { chooseTokens } from "../services/targetConfirmation/chooseTokens.js";

/*
 * Choices: named choices an activity declares
 * (`midiChoices`), asked once in the `midi-qol.Choices` step after target confirmation, before any roll; supplied by a
 * caller (`workflowOptions.choices`) or, for an NPC with no player owner, its default. Stored on the use (the card's
 * `state.choices`), copied to the effects it applies (`flags.midi-qol.choices`), read by conditions (`choices.<id>`).
 * dnd5e's own damage type pick (a part with several types) is read from the rolls as `choices.damageType`, not stored.
 *
 * A choice is data: a source lists its options (registerChoiceSource: code), `filter` and `selected` pick among them
 * (conditions), `multi` makes it ticked boxes. A kind (registerChoiceKind) is a named preset of those fields; a kind
 * with no options (a number, an allocation) brings its own form. Rules and activities name a kind, or spell the fields.
 */

export type ChoiceKind = string;
export type ChoiceValue = string | number | string[] | Record<string, number> | TableResultChoice;

export interface ChoiceDeclaration {
  id: string;
  label?: string;
  /** A registered kind: its preset fills the fields the declaration leaves out */
  kind?: ChoiceKind;
  /** Where the options come from (a registered source): list, config, items, statuses, targets, effects, partTypes */
  source?: string;
  /** config: the CONFIG.DND5E table ("damageTypes", "abilities") */
  table?: string;
  options?: (string | { value: string, label?: string, img?: string })[];
  /** Ticked boxes: the answer is a list of the ticked options' values */
  multi?: boolean;
  /** One answer shown as radio buttons (every option in view), not a drop-down */
  radio?: boolean;
  /** The source's options offered: a condition, the option in scope (`option`, its document under the source's name) */
  filter?: string;
  /** multi: those ticked to start with, and taken when nobody answers (a condition, as filter) */
  selected?: string;
  /** "subject": the creature the choice is about answers (through its owner), not the user */
  ask?: "subject";
  default?: ChoiceValue;
  min?: number;
  max?: number | string;
  /** statuses: the conditions that may be chosen (all of dnd5e's when absent); offered are those the creatures have */
  from?: string[];
  /** allocate: a formula over the activity's roll data ("2 + @item.level") */
  total?: string;
  /** allocate: each target's starting share, a formula with that target's roll data as @target (Mass Heal: its missing
   * hit points), taken in target order up to the total; none: the whole total on the first target */
  each?: string;
  /** allocate: the shares may add up to less than the total (Mass Heal's "up to 700") */
  upTo?: boolean;
  /** creatures: those the chooser can't see are listed too (Spirit Guardians' "designate creatures", with no sight required) */
  unseen?: boolean;
  /** Nobody is asked: this many of the options (a formula) taken at random; one, unless multi (a list) */
  random?: number | string;
  /** Kept per actor (declared, not read: every list-like choice can be remembered by the player) */
  remember?: "standing";
  /** Not stored: the rule's condition data, in scope for filter and selected */
  scope?: Record<string, unknown>;
}

/** One stored answer (a list: ids may have dots, which an update reads as a path) */
export interface StoredChoice { id: string, value: ChoiceValue }

/** The creatures a choice is about, when not the use's targets (an entry at one target's event) */
export type ChoiceSubjects = readonly (Actor.Implementation | null | undefined)[] | undefined;

/** Who an allocation shares among when not the use's targets (strikes left after a target dropped), and their starting shares */
interface Among { targets: TokenDocument.Implementation[], start?: number[] }

/** An option; `img` shown beside its label; `doc` the document it stands for, in scope for filter and selected */
export interface ChoiceOption extends FormOption { doc?: unknown }

/** What a source, a kind's form and its checks are given: the declaration with its kind's preset filled in */
export interface ChoiceContext {
  declaration: ChoiceDeclaration;
  workflow: Workflow;
  subjects?: ChoiceSubjects;
  among?: Among;
}

export interface ChoiceSourceDefinition {
  /** The options before `filter` */
  options(context: ChoiceContext): ChoiceOption[];
  /** The name an option's `doc` has in filter and selected ("item") */
  as?: string;
}

export interface ChoiceKindDefinition {
  /** Shown in the rule editor (a lang key or text) */
  label?: string;
  /** The fields this kind sets (data): source, table, multi, filter, selected, max... */
  preset?: Partial<Omit<ChoiceDeclaration, "id" | "kind" | "scope">>;
  /** A single pick the player may remember */
  rememberable?: boolean;
  /** A kind with its own form (no options: a number, an allocation): the form row, its answer, its check, its value unanswered */
  form?(context: ChoiceContext, name: string, label: string): string;
  read?(context: ChoiceContext, data: Record<string, unknown>, name: string): ChoiceValue;
  valid?(context: ChoiceContext, value: unknown): boolean;
  fallback?(context: ChoiceContext): ChoiceValue;
}

const sources = new Map<string, ChoiceSourceDefinition>();
const kinds = new Map<string, ChoiceKindDefinition>();

/** Add (or replace) a source of options */
export function registerChoiceSource(id: string, definition: ChoiceSourceDefinition): void { sources.set(id, definition); }
/** Add (or replace) a kind: a preset of a declaration's fields, or a kind with its own form */
export function registerChoiceKind(id: string, definition: ChoiceKindDefinition): void { kinds.set(id, definition); }
export const choiceKinds = (): { id: string, label: string }[] =>
  [...kinds.entries()].map(([id, kind]) => ({ id, label: kind.label ? game.i18n?.localize(kind.label) ?? kind.label : id }));
export const choiceSources = (): string[] => [...sources.keys()];
/** The names sources give an option's document in a filter or selected condition (`token`, `item`, `effect`) */
export const choiceSourceNames = (): string[] => [...new Set([...sources.values()].map(source => source.as).filter((as): as is string => !!as))];

const kindOf = (declaration: ChoiceDeclaration) => kinds.get(declaration.kind ?? "option");

/** The declaration with its kind's preset under it (the declaration's own fields win) */
export function resolvedDeclaration(declaration: ChoiceDeclaration): ChoiceDeclaration {
  const preset = kindOf(declaration)?.preset ?? {};
  const own = Object.fromEntries(Object.entries(declaration).filter(([, value]) => value !== undefined && value !== ""));
  return { ...preset, ...own } as ChoiceDeclaration;
}

const contextOf = (declaration: ChoiceDeclaration, workflow: Workflow, subjects?: ChoiceSubjects, among?: Among): ChoiceContext =>
  ({ declaration: resolvedDeclaration(declaration), workflow, subjects, among });

/** The kind's own form handling, for a kind with no options */
const ownForm = (context: ChoiceContext) => { const kind = kindOf(context.declaration); return kind?.form ? kind : undefined; };
const rememberable = (declaration: ChoiceDeclaration) => !!kindOf(declaration)?.rememberable && !resolvedDeclaration(declaration).multi;

/** The activity's declarations that are well formed */
export function choiceDeclarations(activity: Activity | undefined | null): ChoiceDeclaration[] {
  const declared = activity?.midiChoices;
  if (!Array.isArray(declared)) return [];
  return declared.filter((d): d is ChoiceDeclaration => !!d && typeof d.id === "string" && !!d.id && (kinds.has(d.kind ?? "option") || sources.has(d.source ?? "")));
}

/** The creature a choice is about: the subject given, else the user */
const subjectOf = (context: ChoiceContext) => context.subjects?.find(actor => !!actor) ?? context.workflow.actor ?? undefined;

/** An option's condition (filter, selected): the rule's condition data, the option, its document, the subject */
function optionHolds(condition: string, context: ChoiceContext, option: ChoiceOption, count: number): boolean {
  const as = sources.get(context.declaration.source ?? "list")?.as;
  const data = { ...(context.declaration.scope ?? {}), subject: subjectOf(context), option: option.value, optionCount: count, castLevel: context.workflow.spellLevel,
    ...(as ? { [as]: option.doc } : {}) };
  return !!evalCondition(condition, data, { errorReturn: false, async: false });
}

/** The options of a list-like choice, filtered */
export function choiceOptions(declaration: ChoiceDeclaration, workflow: Workflow, subjects?: ChoiceSubjects, among?: Among): ChoiceOption[] {
  const context = contextOf(declaration, workflow, subjects, among);
  const listed = sources.get(context.declaration.source ?? "list")?.options(context) ?? [];
  const filter = context.declaration.filter;
  return filter ? listed.filter(option => optionHolds(filter, context, option, listed.length)) : listed;
}

/** multi: the options ticked to start with */
function selectedOptions(context: ChoiceContext, options: ChoiceOption[]): string[] {
  const selected = context.declaration.selected;
  if (!selected) return [];
  return options.filter(option => optionHolds(selected, context, option, options.length)).map(option => option.value);
}

/** A multi or list choice has nothing to offer (the rule is then not offered): its source lists nothing that passes */
export function nothingToChoose(declaration: ChoiceDeclaration, workflow: Workflow, subjects?: ChoiceSubjects): boolean {
  const context = contextOf(declaration, workflow, subjects);
  return !ownForm(context) && !!context.declaration.multi && !choiceOptions(declaration, workflow, subjects).length;
}

/** A multi choice answered with nothing ticked: the rule is not taken, unless it allows none (min: 0) */
export const emptyMulti = (declaration: ChoiceDeclaration, value: unknown) => {
  const resolved = resolvedDeclaration(declaration);
  return !!resolved.multi && resolved.min !== 0 && Array.isArray(value) && !value.length;
};

function configOptions(record: Record<string, { label?: string, icon?: string } | string> | undefined): ChoiceOption[] {
  return Object.entries(record ?? {}).map(([value, entry]) => ({ value, label: game.i18n?.localize(typeof entry === "string" ? entry : entry?.label ?? value) ?? value,
    ...(typeof entry === "object" && entry?.icon ? { img: entry.icon } : {}) }));
}

/** The declaration's own options as given (a value, or { value, label, img }) */
const listedOptions = (declaration: ChoiceDeclaration) => (declaration.options ?? []).map(option =>
  typeof option === "string" ? { value: option, label: undefined as string | undefined, img: undefined as string | undefined } : option);

/**
 * A `conditions` choice's options: of `from` (dnd5e's conditions when it gives none), those a creature it is about
 * has now. The answer is a list of status ids, at most `max` (any number when absent).
 */
export function conditionChoices(declaration: Pick<ChoiceDeclaration, "from">, workflow: Workflow, subjects?: ChoiceSubjects): { value: string, label: string }[] {
  const config = (CONFIG as unknown as { DND5E?: { conditionTypes?: Record<string, { label?: string, name?: string }> } }).DND5E?.conditionTypes ?? {};
  const from = declaration.from?.length ? declaration.from : Object.keys(config);
  const actors = subjects?.length ? subjects : workflow.targets.documents.map(token => token.actor);
  return conditionsPresent(from, actors.flatMap(actor => actor ? [actor.statuses as Iterable<string>] : []))
    .map(value => ({ value, label: game.i18n?.localize(config[value]?.label ?? config[value]?.name ?? value) ?? value }));
}

/**
 * The choices as one target reads them: an allocation ({ <target uuid>: share }) becomes that target's share (Magic
 * Missile's darts, Mass Heal's hit points); other choices as they are
 */
export function targetShare(choices: Record<string, unknown>, targetUuid: string | null | undefined): Record<string, unknown> {
  if (!targetUuid) return choices;
  const own: Record<string, unknown> = {};
  for (const [id, value] of Object.entries(choices))
    own[id] = value && typeof value === "object" && !Array.isArray(value) && targetUuid in value ? (value as Record<string, unknown>)[targetUuid] : value;
  return own;
}


/** An allocation's starting shares: `each` per target in order, none past the total; else the total on the first */
function startingShares(declaration: ChoiceDeclaration, workflow: Workflow, targets: TokenDocument.Implementation[], total: number): number[] {
  if (!declaration.each) return targets.map((_, t) => t === 0 ? total : 0);
  const rollData = numberData(declaration, workflow);
  let left = total;
  return targets.map(token => {
    const wanted = Number(new Roll(declaration.each!, { ...rollData, target: token.actor?.getRollData() ?? {} }).evaluateSync({ strict: false }).total);
    const share = Math.max(0, Math.min(left, Number.isFinite(wanted) ? Math.floor(wanted) : 0));
    left -= share;
    return share;
  });
}

/** What a choice's numbers (max, min, total, each) read: a rule's choice the rule's data, an activity's own its roll data */
const numberData = (declaration: Pick<ChoiceDeclaration, "scope">, workflow: Workflow): Record<string, unknown> =>
  declaration.scope ?? (workflow.activity?.getRollData() ?? {}) as Record<string, unknown>;

function evaluateNumber(formula: string | number | undefined, workflow: Workflow, declaration: Pick<ChoiceDeclaration, "scope"> = {}): number | undefined {
  if (typeof formula === "number") return formula;
  if (!formula) return undefined;
  const value = Number(new Roll(formula, numberData(declaration, workflow)).evaluateSync({ strict: false }).total);
  return Number.isFinite(value) ? value : undefined;
}

const targetsOf = (context: ChoiceContext) => context.among?.targets ?? context.workflow.targets.documents;

/* midi's sources and kinds */

registerChoiceSource("list", { options: ({ declaration }) => listedOptions(declaration).map(({ value, label, img }) =>
  declaration.kind === "damageType" && !label && !img ? damageTypeOption(value) : { value, label: label ?? value, ...(img ? { img } : {}) }) });
registerChoiceSource("config", { options: ({ declaration }) => {
  const table = (CONFIG.DND5E as unknown as Record<string, Record<string, { label?: string, icon?: string } | string>>)[declaration.table ?? ""];
  const all = declaration.table === "damageTypes" ? Object.keys(table ?? {}).map(damageTypeOption) : configOptions(table);
  // Given options narrow the table (Transmuted Spell's six types), with their own labels when they have them
  const listed = listedOptions(declaration);
  if (!listed.length) return all;
  return listed.flatMap(({ value, label, img }) => {
    const known = all.find(option => option.value === value);
    return known || label ? [{ ...(known ?? { value }), label: label ?? known!.label, ...(img ? { img } : {}) }] : [];
  });
} });
registerChoiceSource("statuses", { options: ({ declaration, workflow, subjects }) => conditionChoices(declaration, workflow, subjects) });
registerChoiceSource("targets", { as: "token", options: context => targetsOf(context).map(token => ({ value: token.uuid ?? "", label: token.name ?? "", doc: token })) });
// The creatures the one choosing can see (`unseen`: every creature on the scene); picking one from a list, itself first ("you or one creature")
registerChoiceSource("creatures", { as: "token", options: context => {
  const own = tokenOf(tokenFor(subjectOf(context)));
  const seen = own ? findNearby(null, own, Infinity, { isSeen: !context.declaration.unseen, includeIncapacitated: true }) : [];
  return [...(own && !context.declaration.multi ? [own] : []), ...seen]
    .map(token => ({ value: token.document.uuid ?? "", label: token.name ?? "", doc: token.document }));
} });
registerChoiceSource("partTypes", { options: ({ workflow }) => {
  const types = new Set<string>();
  for (const part of workflow.activity?.damage?.parts ?? []) for (const type of part.types ?? []) types.add(type);
  return [...types].map(damageTypeOption);
} });
registerChoiceSource("effects", { as: "effect", options: ({ workflow }) => (workflow.activity?.effects ?? []).flatMap(profile => {
  const effect = workflow.activity?.item?.effects.get(profile._id ?? "");
  return effect ? [{ value: effect.id ?? "", label: effect.name, ...(effect.img ? { img: effect.img } : {}), doc: effect }] : [];
}) });
registerChoiceSource("items", { as: "item", options: context => [...(subjectOf(context)?.items ?? [])]
  .map(item => ({ value: item.uuid ?? "", label: item.name ?? "", ...(item.img ? { img: item.img } : {}), doc: item })) });

const KIND_LABEL = (id: string) => `midi-qol.EntryEditor.ChoiceKind.${id}`;
registerChoiceKind("option", { label: KIND_LABEL("option"), rememberable: true, preset: { source: "list" } });
for (const [id, table] of [["damageType", "damageTypes"], ["ability", "abilities"], ["skill", "skills"], ["creatureType", "creatureTypes"]] as const)
  registerChoiceKind(id, { label: KIND_LABEL(id), rememberable: true, preset: { source: "config", table } });
// The conditions the creature has; the only one ticked
registerChoiceKind("conditions", { label: KIND_LABEL("conditions"), preset: { source: "statuses", multi: true, selected: "optionCount === 1" } });
registerChoiceKind("targets", { label: KIND_LABEL("targets"), preset: { source: "targets", multi: true } });
// Creatures in sight, targeted to start with (others are added by targeting them): a use's creatures set apart before it has targets
for (const [kind, from] of [["creatures", undefined], ["allies", ["allies"]], ["enemies", ["enemies"]]] as const)
  registerChoiceKind(kind, { label: KIND_LABEL(kind), preset: { source: "creatures", multi: true, ...(from ? { from: [...from] } : {}) } });
// The creature's items: a rule's filter says which (Command's Drop: its equipped weapons, shields and focuses)
registerChoiceKind("items", { label: KIND_LABEL("items"), rememberable: true, preset: { source: "items", multi: true } });
registerChoiceKind("number", {
  label: KIND_LABEL("number"),
  form: ({ declaration: d }, name, label) => `<div class="form-group"><label>${label}</label><input type="number" name="${name}" value="${Number(d.default ?? d.min ?? 0)}"
    ${d.min !== undefined ? `min="${d.min}"` : ""} ${typeof d.max === "number" ? `max="${d.max}"` : ""}></div>`,
  read: (_context, data, name) => Number(data[name]),
  valid: ({ declaration: d }, value) => typeof value === "number" && Number.isFinite(value)
    && (d.min === undefined || value >= d.min) && (typeof d.max !== "number" || value <= d.max),
  fallback: ({ declaration: d }) => d.min ?? 0
});
registerChoiceKind("allocate", {
  label: KIND_LABEL("allocate"),
  form: (context, name, label) => {
    const { declaration: d, workflow, among } = context;
    const targets = targetsOf(context);
    const total = evaluateNumber(d.total, workflow, d) ?? 0;
    const shares = among?.start ?? startingShares(d, workflow, targets, total);
    const each = targets.map((token, t) => `<div class="form-group"><label>${escape(token.name ?? "")}</label>
      <input type="number" name="${name}-${t}" min="0" step="1" value="${shares[t]}"></div>`).join("");
    return `<fieldset><legend>${label} (${d.upTo ? (game.i18n?.format("midi-qol.Choice.UpTo", { total: String(total) }) ?? total) : total})</legend>${each}</fieldset>`;
  },
  read: (context, data, name) => Object.fromEntries(targetsOf(context).map((token, t) => [token.uuid ?? "", Number(data[`${name}-${t}`] ?? 0)])),
  valid: ({ declaration: d, workflow }, value) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return false;
    const counts = Object.values(value);
    if (!counts.every(count => Number.isInteger(count) && count >= 0)) return false;
    const total = evaluateNumber(d.total, workflow, d);
    const sum = counts.reduce((a, b) => a + b, 0);
    return total === undefined || (d.upTo ? sum <= total : sum === total);
  },
  fallback: () => ({})
});

/** A value is one this declaration can take (supplied values are checked, not trusted) */
export function validChoice(declaration: ChoiceDeclaration, value: unknown, workflow: Workflow, subjects?: ChoiceSubjects): value is ChoiceValue {
  const context = contextOf(declaration, workflow, subjects);
  const own = ownForm(context);
  if (own) return own.valid?.(context, value) ?? value !== undefined;
  const options = choiceOptions(declaration, workflow, subjects);
  if (context.declaration.multi) {
    if (!Array.isArray(value) || !value.every(v => typeof v === "string")) return false;
    const offered = new Set(options.map(option => option.value));
    const max = evaluateNumber(context.declaration.max, workflow, context.declaration);
    const min = context.declaration.min;
    return value.every(v => offered.has(v)) && (max === undefined || value.length <= max) && (min === undefined || value.length >= min);
  }
  if (typeof value !== "string") return false;
  return !options.length || options.some(option => option.value === value);
}

function escape(text: string) { return foundry.utils.escapeHTML(text); }

/** The form for the choices still to answer */
function choicesForm(declarations: ChoiceDeclaration[], workflow: Workflow, subjects?: ChoiceSubjects, among?: Among): string {
  const rows = declarations.map((declaration, index) => {
    const context = contextOf(declaration, workflow, subjects, among);
    const label = escape(declaration.label ?? declaration.id);
    const name = `choice-${index}`;
    const own = ownForm(context);
    if (own) return own.form!(context, name, label);
    const options = choiceOptions(declaration, workflow, subjects, among);
    if (context.declaration.multi) {
      const ticked = new Set(selectedOptions(context, options));
      const max = evaluateNumber(context.declaration.max, workflow, context.declaration);
      const each = options.map((option, c) => `<label class="checkbox"><input type="checkbox" name="${name}-${c}" value="${escape(option.value)}" ${ticked.has(option.value) ? "checked" : ""}> ${escape(option.label)}</label>`).join("");
      const kindClass = context.declaration.source === "statuses" ? ' class="midi-qol-choice-conditions"' : "";
      return `<fieldset${kindClass}><legend>${label}${max !== undefined ? ` (${max})` : ""}</legend>${each}</fieldset>`;
    }
    // Radio buttons: every option in view, with its image (a creature's: its token's)
    if (context.declaration.radio) {
      const start = startingChoice(declaration, workflow, subjects);
      const checked = options.some(option => option.value === start) ? start : options[0]?.value;
      const each = options.map(option => {
        const img = option.img ?? (option.doc instanceof TokenDocument ? option.doc.texture?.src : undefined);
        return `<label class="checkbox"><input type="radio" name="${name}" value="${escape(option.value)}" ${option.value === checked ? "checked" : ""}>${img ? ` <img src="${escape(img)}" width="32" height="32" alt="">` : ""} ${escape(option.label)}</label>`;
      }).join("");
      return `<fieldset><legend>${label}</legend>${each}</fieldset>`;
    }
    return `<div class="form-group stacked"><label>${label}</label>${iconSelect(name, options, startingChoice(declaration, workflow, subjects))}</div>${rememberable(declaration) ? rememberCheckbox(`${name}-remember`) : ""}`;
  });
  return rows.join("");
}

function readForm(declarations: ChoiceDeclaration[], data: Record<string, unknown>, workflow: Workflow, subjects?: ChoiceSubjects, among?: Among): Record<string, ChoiceValue> {
  const answers: Record<string, ChoiceValue> = {};
  declarations.forEach((declaration, index) => {
    const context = contextOf(declaration, workflow, subjects, among);
    const name = `choice-${index}`;
    const own = ownForm(context);
    if (own) answers[declaration.id] = own.read!(context, data, name);
    else if (context.declaration.multi) answers[declaration.id] = choiceOptions(declaration, workflow, subjects, among).filter((_, c) => !!data[`${name}-${c}`]).map(option => option.value);
    else answers[declaration.id] = String(data[name] ?? "");
  });
  return answers;
}

/** Who answers: the subject's owner for `ask: "subject"`, else the user's */
const answererOf = (declarations: ChoiceDeclaration[], workflow: Workflow, subjects?: ChoiceSubjects) =>
  declarations.some(d => resolvedDeclaration(d).ask === "subject") ? subjects?.find(actor => !!actor) ?? workflow.actor : workflow.actor;

/** Ask the choices; undefined when the dialog was closed. Answers ticked "Remember this choice" are kept for the actor */
async function askChoices(declarations: ChoiceDeclaration[], workflow: Workflow, subjects?: ChoiceSubjects, title?: string, among?: Among): Promise<Record<string, ChoiceValue> | undefined> {
  const asked = answererOf(declarations, workflow, subjects);
  for (;;) {
    // The answerer's owner, with the player save time-out: on a time-out each choice's default, else its first option
    const ask = { form: FIELDS_FORM, kind: "choice", title: title || `${workflow.activity?.name ?? workflow.item?.name ?? ""}: ${game.i18n?.localize(`${MODULE_ID}.Choices.Title`)}`,
      content: choicesForm(declarations, workflow, subjects, among),
      buttons: [{ action: "ok", label: game.i18n?.localize(`${MODULE_ID}.Choices.Confirm`) ?? "OK", default: true }],
      timeoutMs: (configSettings.playerSaveTimeout ?? 0) * 1000,
      fallback: () => ({ [TIMED_OUT]: true }) };
    const data = asked ? await askOwner<Record<string, unknown>>(asked, ask) : null;
    if (!data) return undefined;
    if (data[TIMED_OUT]) return Object.fromEntries(declarations.map(declaration => [declaration.id, fallbackChoice(declaration, workflow, subjects, among)]));
    const answers = readForm(declarations, data as Record<string, unknown>, workflow, subjects, among);
    const invalid = declarations.filter(declaration => !validChoice(declaration, answers[declaration.id], workflow, subjects));
    if (!invalid.length) {
      const actor = workflow.actor;
      // Each answer remembered (the next prompt starts from it); used without asking when its box was ticked
      if (actor && asked === actor) await rememberChoices(actor, [...declarations.entries()].filter(([, declaration]) => rememberable(declaration)).map(([index, declaration]) => {
        const value = answers[declaration.id];
        return { key: activityChoiceKey(workflow.activity, declaration.id), value, auto: !!(data as Record<string, unknown>)[`choice-${index}-remember`],
          label: `${workflow.activity?.item?.name ?? ""}: ${declaration.label ?? declaration.id}`,
          valueLabel: choiceOptions(declaration, workflow).find(option => option.value === value)?.label ?? String(value) };
      }));
      return answers;
    }
    ui.notifications?.warn(game.i18n?.format(`${MODULE_ID}.Choices.Invalid`, { choices: invalid.map(d => d.label ?? d.id).join(", ") }) ?? "");
  }
}

const TIMED_OUT = "timedOut";

/** A choice not answered in time: its default; else multi's ticked options, a kind's own, or the first option */
function fallbackChoice(declaration: ChoiceDeclaration, workflow: Workflow, subjects?: ChoiceSubjects, among?: Among): ChoiceValue {
  const start = startingChoice(declaration, workflow, subjects);
  if (start !== undefined) return start;
  const context = contextOf(declaration, workflow, subjects, among);
  const own = ownForm(context);
  if (own) return own.fallback?.(context) ?? "";
  const options = choiceOptions(declaration, workflow, subjects, among);
  if (context.declaration.multi) return selectedOptions(context, options);
  return options[0]?.value ?? "";
}

/** The player's answer chosen automatically, unless the use asks again (workflowOptions.askRemembered) */
function rememberedFor(workflow: Workflow, declaration: ChoiceDeclaration) {
  if (workflow.workflowOptions?.askRemembered || !rememberable(declaration)) return undefined;
  const remembered = rememberedChoice(workflow.actor, activityChoiceKey(workflow.activity, declaration.id));
  return isAutoChoice(remembered) ? remembered : undefined;
}

/** A list-like choice's answer to start from: the last one remembered while still an option, else the declaration's default */
function startingChoice(declaration: ChoiceDeclaration, workflow: Workflow, subjects?: ChoiceSubjects): ChoiceValue | undefined {
  if (rememberable(declaration)) {
    const last = rememberedChoice(workflow.actor, activityChoiceKey(workflow.activity, declaration.id))?.value;
    if (typeof last === "string" && validChoice(declaration, last, workflow, subjects)) return last;
  }
  return resolvedDeclaration(declaration).default;
}

/** A random choice's answer: that many of its options, shuffled; one (or "") unless multi. Undefined when it isn't random */
function randomChoice(declaration: ChoiceDeclaration, workflow: Workflow, subjects?: ChoiceSubjects): ChoiceValue | undefined {
  const d = resolvedDeclaration(declaration);
  if (d.random === undefined || d.random === "") return undefined;
  const options = choiceOptions(declaration, workflow, subjects).map(option => option.value);
  for (let i = options.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [options[i], options[j]] = [options[j], options[i]];
  }
  const count = Math.max(0, Math.floor(evaluateNumber(d.random, workflow, d) ?? 1));
  return d.multi ? options.slice(0, count) : options[0] ?? "";
}

/** Creatures picked several at a time: chosen as the user's targets, in the target confirmation (one: a list in the choice form) */
const confirmsTargets = (declaration: ChoiceDeclaration) => { const d = resolvedDeclaration(declaration); return d.source === "creatures" && !!d.multi; };

/**
 * An entry's own choice (`choose`), asked when the entry is taken: its value, or undefined when the
 * dialog was closed. `choose.if` (an expression, checked by the caller) says when it is asked at all.
 */
export async function askEntryChoice(declaration: ChoiceDeclaration, workflow: Workflow, subjects?: ChoiceSubjects, title?: string): Promise<ChoiceValue | undefined> {
  const known = answeredChoice(declaration, workflow, subjects);
  if (known !== undefined) return known;
  const drawn = randomChoice(declaration, workflow, subjects);
  if (drawn !== undefined) return drawn;
  const asked = askedTogether.get(workflow);
  if (asked?.has(declaration.id)) {
    const value = asked.get(declaration.id);
    asked.delete(declaration.id);
    return value === CLOSED ? undefined : value as ChoiceValue;
  }
  // The user's targets and the choice's creatures to start with; any creature added or removed in the target confirmation
  if (confirmsTargets(declaration)) {
    // Targeted to start with (`from: ["allies"]` or `["enemies"]`): those of its side, or of another; else all it can see
    const context = contextOf(declaration, workflow, subjects);
    const side = context.declaration.from?.[0], own = tokenFor(subjectOf(context))?.disposition;
    const options = choiceOptions(declaration, workflow, subjects);
    // Only the creatures its filter allows can be picked
    const tokens = options.flatMap(({ doc }) => doc instanceof TokenDocument ? [doc] : []);
    const offered = tokens.filter(doc => side === "allies" ? doc.disposition === own : side === "enemies" ? doc.disposition !== own : true);
    // At most `max` may be picked: more than that offered, none is targeted to start with (the user picks)
    const max = evaluateNumber(context.declaration.max, workflow, context.declaration);
    const targeted = new Set([...game.user?.targets ?? []].map(token => token.document));
    const preselected = [...tokens.filter(doc => targeted.has(doc) && !offered.includes(doc)), ...(max !== undefined && offered.length > max ? [] : offered)];
    // A use that confirms no targets (a triggered one) is not asked
    const picked = ["none", "never"].includes(workflow.workflowOptions?.targetConfirmation ?? "") ? preselected
      : await chooseTokens({ tokens, preselected, min: 0, max: max ?? tokens.length, actor: answererOf([declaration], workflow, subjects), title: title || declaration.label });
    return picked?.slice(0, max).map(doc => doc.uuid ?? "");
  }
  const answers = await askChoices([declaration], workflow, subjects, title);
  return answers?.[declaration.id];
}

/**
 * Share a number of strikes among creatures (Eldritch Blast's beams), asked of the actor's owner with the allocate
 * form: { <token uuid>: strikes }, or undefined when the dialog was closed or timed out
 */
export async function askAllocation(workflow: Workflow, label: string, total: number, targets: TokenDocument.Implementation[], start: number[]): Promise<Record<string, number> | undefined> {
  const declaration: ChoiceDeclaration = { id: "allocation", kind: "allocate", label, total: String(total) };
  const value = (await askChoices([declaration], workflow, undefined, undefined, { targets, start }))?.allocation;
  if (!value || typeof value !== "object" || Array.isArray(value)) return undefined;
  const shares = value as Record<string, number>;
  return Object.values(shares).reduce((a, b) => a + b, 0) === total ? shares : undefined;
}

/** Supplied by the caller (workflowOptions.choices, by the rule's id, as an activity's choices are), else remembered */
function answeredChoice(declaration: ChoiceDeclaration, workflow: Workflow, subjects?: ChoiceSubjects): ChoiceValue | undefined {
  const given = (workflow.workflowOptions?.choices as Record<string, unknown> | undefined)?.[declaration.id];
  if (given !== undefined && validChoice(declaration, given, workflow, subjects)) return given;
  const remembered = rememberedFor(workflow, declaration);
  if (remembered && validChoice(declaration, remembered.value, workflow)) return remembered.value;
  return undefined;
}

const CLOSED = Symbol("closed");
/** Entry choices asked in one form (askEntryChoicesTogether), taken by askEntryChoice as each entry runs */
const askedTogether = new WeakMap<Workflow, Map<string, ChoiceValue | typeof CLOSED>>();

/**
 * The choices of the entries taken at one event, asked in one form when there are several (Elemental Strike's and
 * Empowered Strikes' damage types); a closed form declines them all
 */
export async function askEntryChoicesTogether(declarations: ChoiceDeclaration[], workflow: Workflow, subjects?: ChoiceSubjects): Promise<void> {
  const toAsk = declarations.filter(declaration => answeredChoice(declaration, workflow, subjects) === undefined && !confirmsTargets(declaration)
    && resolvedDeclaration(declaration).random === undefined);
  // Together only when one creature answers them all (a choice asked of the subject is asked on its own)
  if (toAsk.length < 2 || toAsk.some(declaration => resolvedDeclaration(declaration).ask === "subject")) return;
  const answers = await askChoices(toAsk, workflow, subjects);
  const asked = askedTogether.get(workflow) ?? new Map();
  askedTogether.set(workflow, asked);
  for (const declaration of toAsk) asked.set(declaration.id, answers ? answers[declaration.id] : CLOSED);
}

/**
 * The Choices step's work: the activity's choices answered and stored on the use. False when the user closed the
 * dialog (the use is abandoned).
 */
export async function resolveChoices(workflow: Workflow): Promise<boolean> {
  const declarations = choiceDeclarations(workflow.activity);
  if (!declarations.length) return true;
  const supplied: Record<string, unknown> = workflow.workflowOptions.choices ?? {};
  const answers: Record<string, ChoiceValue> = {};
  const toAsk: ChoiceDeclaration[] = [];
  for (const declaration of declarations) {
    const kept = workflow.choices[declaration.id];
    if (kept !== undefined) continue;
    const given = supplied[declaration.id];
    const remembered = rememberedFor(workflow, declaration);
    const drawn = given === undefined ? randomChoice(declaration, workflow) : undefined;
    if (drawn !== undefined) answers[declaration.id] = drawn;
    else if (given !== undefined && validChoice(declaration, given, workflow)) answers[declaration.id] = given;
    else if (remembered && validChoice(declaration, remembered.value, workflow)) answers[declaration.id] = remembered.value;
    else if (declaration.default !== undefined && !workflow.actor?.hasPlayerOwner) answers[declaration.id] = declaration.default;
    else toAsk.push(declaration);
  }
  if (toAsk.length) {
    const asked = await askChoices(toAsk, workflow);
    if (!asked) return false;
    Object.assign(answers, asked);
  }
  for (const [id, value] of Object.entries(answers)) workflow.setChoice(id, value);
  return true;
}

/** dnd5e's own damage type picks: the first damage roll whose part offered several types */
export function rolledDamageTypeChoice(workflow: Workflow): string | undefined {
  for (const roll of workflow.damageRolls ?? []) {
    // @ts-expect-error no dnd5e-types
    const { type, types } = roll.options ?? {};
    if (typeof type === "string" && Array.isArray(types) && types.length > 1) return type;
  }
  return undefined;
}

/** A damage type choice from the parts' types sets the roll's type, as dnd5e's picker would; true if one did */
export function applyDamageTypeChoice(workflow: Workflow, rolls: { options?: Record<string, unknown> }[]): boolean {
  const declaration = choiceDeclarations(workflow.activity).find(d => d.kind === "damageType" && d.source === "partTypes");
  const chosen = declaration ? workflow.choices[declaration.id] : undefined;
  if (typeof chosen !== "string") return false;
  let applied = false;
  for (const roll of rolls) {
    const types = roll.options?.types;
    if (Array.isArray(types) && types.includes(chosen)) {
      roll.options!.type = chosen;
      applied = true;
    }
  }
  return applied;
}

/** A damage type given to the use (workflowOptions.damageTypeChoice: a region's cast chose it) for a part that offers it */
export function applyGivenDamageType(workflow: Workflow, rolls: { options?: Record<string, unknown> }[]): boolean {
  const given = workflow.workflowOptions?.damageTypeChoice;
  if (typeof given !== "string" || !given) return false;
  let applied = false;
  for (const roll of rolls) {
    const types = roll.options?.types;
    if (Array.isArray(types) && types.includes(given)) {
      roll.options!.type = given;
      applied = true;
    }
  }
  return applied;
}

/** The effect a `source: "effects"` choice chose, if the activity has one answered */
export function chosenEffectId(workflow: Workflow): string | undefined {
  const declaration = choiceDeclarations(workflow.activity).find(d => d.source === "effects");
  const chosen = declaration ? workflow.choices[declaration.id] : undefined;
  return typeof chosen === "string" ? chosen : undefined;
}
