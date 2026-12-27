import { actionKeyOf, actionLabel, actionModel, actionSentence, eventRecord, type ActionWords, type EventRecord } from "./engine.js";
import { modelFields, readsItself } from "./modelFields.js";
import { actionTemplate, blank, readTemplate, templateFields, type TemplatePiece } from "./sentenceTemplates.js";
import { extensionField, extensionPieces, templateOverride } from "./actionExtensions.js";
import { creatureAt, creatureForm, creatureSentence, knownCreature } from "./creatureWords.js";
import { engineWho } from "./names.js";
import type { Entry, EntryAction, EntryHome, EntryWho } from "./types.js";
import { branchesOf } from "./branches.js";
import { contributedActionText, contributedEventText, contributedTriggerGroups, recognisedTrigger, verbTerms } from "./editorServices.js";
import { conditionText, readyMadeConditions } from "./conditionVocabulary.js";
import { effectRefName, withEditedItem } from "./actionModels.js";

/*
 * An entry read as a sentence (the entry editor's sentence view): "When the bearer is hit, if the attacker is the
 * caster, deal 1d6 necrotic damage to the target". A reading of the stored entry only: nothing here changes it.
 * Each part names what it shows (`focus`: the form field that edits it), so a view can send the user there.
 */

/**
 * A choice in words, an entry's `choose` or an `ask` action: what is picked (by its kind) and, where it lists them, what
 * from ("" when it doesn't)
 */
function choiceWords(choice: Record<string, unknown>, words: ActionWords): { what: string, from: string } {
  const c = choice as { kind?: string, max?: unknown, label?: string, options?: (string | { value: string, label?: string })[], from?: string[] };
  const key = (k: string) => `midi-qol.Sentence.${k}`;
  // What may be picked, where the choice lists it
  const table = ({ damageType: "damageTypes", ability: "abilities", skill: "skills", creatureType: "creatureTypes", conditions: "conditionTypes" } as Record<string, string>)[c.kind ?? ""];
  const offered = (c.options ?? c.from ?? []).map(o => typeof o === "string" ? (table ? words.label(table, o) : o) : o.label ?? o.value);
  const kind = words.has(key(`Choice.${c.kind}`)) ? `Choice.${c.kind}` : "Choice.other";
  return {
    what: words.say(key(kind), { max: words.formula(c.max ?? "?"), label: c.label ?? "", kind: c.kind ?? "" }),
    from: offered.length ? words.say(key("Choice.From"), { options: words.or(offered) }) : ""
  };
}

export type PartKind = "when" | "who" | "what";
export interface SentencePart { text: string, kind?: PartKind, focus?: string, code?: boolean }
export interface SentenceLine { indent: number, parts: SentencePart[] }
export interface EntrySentence { lines: SentenceLine[], options: string }

/** What a sentence needs to know of where the entry lives */
export interface SentenceContext {
  home: EntryHome;
  /** The item's activities, to name one by its id */
  activities?: { id: string, name?: string, identifier?: string }[];
  /** The item's effects, to name one by its id */
  effects?: { id: string, name?: string }[];
  /** The document a condition's named lists are drawn from (the item's own choices) */
  parent?: Actor | Item | null;
}

const has = (key: string) => !!game.i18n?.has(`midi-qol.Sentence.${key}`);
const say = (key: string, data: Record<string, unknown> = {}) => game.i18n?.format(`midi-qol.Sentence.${key}`, data as Record<string, string>) ?? key;
const text = (t: string): SentencePart => ({ text: t });
const dnd5e = () => (CONFIG as unknown as { DND5E?: Record<string, Record<string, { label?: string }>> }).DND5E ?? {};
const labelOf = (table: string, id: unknown) => {
  const label = dnd5e()[table]?.[String(id)]?.label;
  return label ? game.i18n?.localize(label) ?? String(id) : String(id);
};
const list = (items: string[], joiner: string) => items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} ${joiner} ${items.at(-1)}`;
const or = (items: string[]) => list(items, say("Or"));
const and = (items: string[]) => list(items, say("And"));

/** Events about a use (their subject is the use, not a creature) */
const USE_EVENT = (id: string) => eventRecord(id).about === "use" || id.startsWith("use.");

/** The conditions offered as ready-made (the form's "add a common condition"): the phrases with nothing to fill */
export function conditionPresets(): { value: string, label: string }[] {
  return readyMadeConditions();
}

/** A condition in words where midi knows any of it, else as written */
export function conditionInWords(expression: string): string {
  return conditionText(expression).text;
}

/** A condition as a part: in words where midi knows any of it, else as written */
function condition(expression: string, focus: string, context?: SentenceContext): SentencePart[] {
  const { text: words, known } = conditionText(expression, { parent: context?.parent ?? null });
  return [{ text: words, kind: "who", focus, ...(known ? {} : { code: true }) }];
}

/** A formula's midi references in words ("@origin.dc" → "the caster's save DC") */
export function friendlyFormula(formula: unknown): string {
  return String(formula)
    .replace(/@(?:self|source)\.abilities\.(\w+)\.dc\b/g, (_m, ability) => say("Ref.AbilityDc", { ability: labelOf("abilities", ability) }))
    .replace(/@origin\.dc\b/g, say("Ref.OriginDc"))
    .replace(/@origin\.spellLevel\b/g, say("Ref.OriginSpellLevel"))
    .replace(/@entry\.counts\.(\w+)/g, (_m, name) => say("Ref.Count", { name }))
    .replace(/@choices\.(\w+)/g, (_m, name) => choiceNames.has(name) ? `(${choiceText(name)})` : say("Ref.Choice", { name }))
    .replace(/@item\.level\b/g, say("Ref.ItemLevel"))
    // a reference already in brackets keeps one pair
    .replace(/\(\(([^()]*)\)\)/g, "($1)");
}

function subject(stored: EntryWho | undefined, home: EntryHome, forUse: boolean): string {
  const who = engineWho(stored, home);
  if (who?.is === "near") {
    const within = who.within === "reach" ? creatureForm("near", "reach") : creatureForm("near", "feet", { n: who.within });
    // A creature's own rule (on the actor) is about the creature itself, an effect's about its bearer
    const of = creatureSentence(who.of === "origin" ? "origin" : home === "actor" ? "owner" : "bearer");
    return forUse ? creatureForm("near", "use", { within, of }) : creatureSentence("near", { within, of });
  }
  // An object's rules (a door's) are about the object itself
  const role = home === "object" && (who === undefined || who.is === "owner" || who.is === "this") ? "object"
    : who ? who.is : home === "effect" ? "bearer" : home === "actor" ? "owner" : "this";
  if (forUse) return creatureForm(role, role === "this" && home === "activity" ? "useActivity" : "use");
  // A creature's event on an item or activity is its owner's
  return creatureSentence(role);
}

/** The trigger of one event for a who: "the bearer is hit", "this activity's use hits" */
export function triggerText(eventId: string, who: EntryWho | undefined, home: EntryHome): string {
  const s = subject(who, home, USE_EVENT(eventId));
  const contributed = contributedEventText(eventId, s, home);
  if (contributed) return contributed;
  const record = eventRecord(eventId);
  return record.sentence ? record.sentence.replace(/\{s\}/g, s) : record.label;
}

function whoText(who: EntryWho | EntryWho[] | undefined, home: EntryHome): string {
  return or([who ?? []].flat().map(w => subject(w, home, false)));
}

/** Whose "self" a sentence is being written for (an effect's bearer, else the owner) */
let selfHome: EntryHome = "item";
/** Whether the entry runs at a use's events: its damage and healing go to the use's targets by default, else to self */
let atUse = false;
/** The entry's own choice of targets by its key (the entry's id), named from its label ("Careful Spell: protected creatures") */
let choiceNames = new Map<string, string>();
/** The entry's events: the source and target are worded as each names them ("the mover") */
let scopeEvents: string[] = [];

/** A choice's name for the sentence: its label after any "<feature>: " prefix */
export function choiceName(label: unknown): string | undefined {
  if (typeof label !== "string" || !label.trim()) return undefined;
  const at = label.lastIndexOf(": ");
  return (at >= 0 ? label.slice(at + 2) : label).trim() || undefined;
}
const choiceText = (id: string) => choiceNames.has(id) ? creatureForm("choice", "named", { name: choiceNames.get(id) }) : creatureSentence("choice", { name: id });
const target = (to: unknown, fallback: string) => {
  const id = typeof to === "string" && to ? to : fallback;
  if (id === "self") return creatureSentence(selfHome === "effect" ? "bearer" : "owner");
  if (id === "source" || id === "target") return creatureAt(id, scopeEvents);
  return knownCreature(id) ? creatureSentence(id) : choiceText(id.replace(/^choices\./, ""));
};
/** "DC 15", or a formula's words ("the caster's save DC") */
const dcText = (dc: unknown) => Number.isNumeric(dc) ? say("Dc", { dc }) : friendlyFormula(dc ?? "?");
const rolls = (value: unknown) => {
  const kinds = [value ?? []].flat().map(String);
  return kinds.length ? or(kinds.map(k => has(`Roll.${k}`) ? say(`Roll.${k}`) : k)) : say("Roll.any");
};

/** One of the item's activities by a rule's reference to it: its id, else its identifier */
function activityName(ref: unknown, context: SentenceContext): string {
  const id = String(ref);
  return (context.activities?.find(a => a.id === id) ?? context.activities?.find(a => !!a.identifier && a.identifier === id))?.name || id;
}

/** A save or check action's roll in words: of an activity, the applying save, or its own ability and DC */
function rollSpec(action: Record<string, unknown>, check: boolean, context: SentenceContext): string {
  if (typeof action.activity === "string" && action.activity) return say(check ? "Action.checkActivity" : "Action.saveActivity", { activity: activityName(action.activity, context) });
  if (action.ability === undefined && action.skill === undefined) return say(check ? "Action.checkApplying" : "Action.saveApplying");
  const { ability, skill, dc } = action as { ability?: string | string[], skill?: string | string[], dc?: unknown };
  const abilities = or([ability ?? []].flat().map(a => labelOf("abilities", a)));
  const skills = or([skill ?? []].flat().map(s => labelOf("skills", s)));
  return say(check ? "Action.check" : "Action.save", { ability: skills ? `${abilities} (${skills})` : abilities, dc: dcText(dc) });
}

let wordsContext: SentenceContext = { home: "item" };
const words: ActionWords = {
  say: (key, data = {}) => game.i18n?.format(key, data as Record<string, string>) ?? key,
  has: key => !!game.i18n?.has(key),
  formula: friendlyFormula,
  creature: target,
  label: labelOf,
  rolls,
  activity: ref => activityName(ref, wordsContext),
  rollSpec: (spec, check) => rollSpec(spec, check, wordsContext),
  choice: choice => choiceWords(choice, words),
  or, and,
  get atUse() { return atUse; }
};

const lang = { has: (key: string) => !!game.i18n?.has(key), say: (key: string) => game.i18n?.localize(key) ?? key };

/** An action's template (sentenceTemplates.ts), where its type has one */
export function templateOf(action: Record<string, unknown>): TemplatePiece[] | undefined {
  const { model, variants, templates } = typeof action.type === "string" ? actionModel(action.type) : { model: undefined, variants: undefined, templates: undefined };
  const type = String(action.type);
  // A source's rewording first (a vocabulary's templates), by the template's name under the action's own keys
  const at = `${templates ?? `midi-qol.Template.${type}`}.`;
  const named = (key: string) => key.startsWith(at) ? templateOverride(type, key.slice(at.length)) : undefined;
  const reworded = { has: (key: string) => named(key) !== undefined || lang.has(key), say: (key: string) => named(key) ?? lang.say(key) };
  const template = actionTemplate(action, reworded, field => foundry.utils.getProperty(action, field), variants, templates);
  return template && model && sayable(template, action, model) ? [...template, ...extensionPieces(type)] : undefined;
}

/** Fields whose words are not their value's or their choices' labels: by action and field (`*`: any action's) */
const FIELD_WORDS: Record<string, (value: unknown) => string> = {
  // "the attack roll or the save"
  "*.rolls": value => rolls(value),
  // "DC 15", or a formula's words ("the caster's save DC")
  "save.dc": value => dcText(value),
  "check.dc": value => dcText(value),
  "save.by": value => target(value, "self"),
  "check.by": value => target(value, "self"),
  "save.activity": value => activityName(value, wordsContext),
  "check.activity": value => activityName(value, wordsContext),
  // Everyone it has no effect on
  "fails.to": value => and([value ?? []].flat().map(who => who === "targets" ? game.i18n?.localize("midi-qol.TemplateWord.fails.to.targets") ?? "targets" : target(who, "self"))),
  // An effect of the item by its name (stored by id), a status by its name; everything this item applied
  "effect.what": value => typeof value === "string" ? (value ? effectRefName(value) : "?") : value ? say("Action.effect.applied") : "?"
};

/**
 * A field's value in a template's words: the value's own (`midi-qol.TemplateWord.<type>.<field>.<value>`), the field's
 * own way, a creature, a condition, a formula, its choices' labels; several joined by "or" (one of them) or "and".
 */
function fieldWords(type: string, name: string, field: foundry.data.fields.DataField.Any | undefined, value: unknown, fallback: string | undefined): string {
  // Text as it is: {to|'the creatures in the area'}
  if (blank(value) && fallback?.startsWith("'")) return fallback.replace(/^'|'$/g, "");
  const own = FIELD_WORDS[`${type}.${name}`] ?? FIELD_WORDS[`*.${name}`];
  if (own) return own(value);
  const extra = readsItself(field) ? field.extra : undefined;
  const { FormulaField, ConditionField, ManyField } = modelFields();
  const creature = extra?.choiceKind === "targets";
  // At a use's events / otherwise: {to|target/self}
  // (a creature's only: another field's fallback may hold a "/" of its own)
  const [use, other = use] = creature ? (fallback ?? "self").split("/") : [fallback ?? ""];
  const given: unknown = blank(value) ? (atUse ? use : other) : value;
  if (blank(given)) return "";
  if (field instanceof ConditionField) return conditionInWords(String(given));
  const element = field instanceof foundry.data.fields.SetField ? field.element : field;
  const offered: unknown = element instanceof foundry.data.fields.StringField ? element.choices : undefined;
  const choices: unknown = extra?.choices?.() ?? (typeof offered === "function" ? offered() : offered);
  // A select's option that stores something else (the effects "this item applied"): by its option
  const stored = Object.entries(extra?.stored ?? {}).find(([, kept]) => JSON.stringify(kept) === JSON.stringify(given))?.[0];
  const one = (v: unknown): string => {
    const id = String(v);
    const keys = actionModel(type).templates;
    const key = keys ? `${keys}.words.${name}.${id}` : `midi-qol.TemplateWord.${type}.${name}.${id}`;
    if (game.i18n?.has(key)) return game.i18n.localize(key);
    if (id === "self" || knownCreature(id) || id.startsWith("choices.")) return target(id, id);
    const picked: unknown = choices && typeof choices === "object" ? (choices as Record<string, unknown>)[id] : undefined;
    // A word of the action's own that is no creature (tell's "everyone"): its option's label
    if (creature) return typeof picked === "string" ? picked : target(id, id);
    return typeof picked === "string" && !(field instanceof FormulaField) ? picked : friendlyFormula(v);
  };
  if (Array.isArray(given)) return (field instanceof ManyField ? or : and)(given.map(one));
  return one(stored ?? given);
}

/** Whether a template can say an action: each field it names holds what its field can show (an effect filter can't) */
function sayable(template: TemplatePiece[], action: Record<string, unknown>, model: { schema: foundry.data.fields.SchemaField.Any }): boolean {
  return templateFields(template).every(name => {
    const value: unknown = foundry.utils.getProperty(action, name);
    const field = model.schema.getField(name);
    if (value === undefined || value === null || !field) return true;
    return readsItself(field) ? field.fits(value) : typeof value !== "object" || Array.isArray(value);
  });
}

/** What one action does, in words (inside an entry: entrySentence sets whose words these are) */
export function actionText(action: EntryAction, context: SentenceContext): string {
  const key = actionKeyOf(action);
  const a = action as Record<string, unknown>;
  // A module's wording first (entryWording)
  const contributed = contributedActionText(action, key, context);
  if (contributed) return contributed;
  wordsContext = context;
  const template = templateOf(a);
  const model = key ? actionModel(key).model : undefined;
  const fieldOf = (field: string) => model?.schema.getField(field) ?? (key ? extensionField(key, field) : undefined);
  if (template && model && key)
    return readTemplate(template, field => foundry.utils.getProperty(a, field), (field, value, fallback) => fieldWords(key, field, fieldOf(field), value, fallback));
  const sentence = key ? actionSentence(key) : undefined;
  const said = sentence?.(a, words, context) ?? (key ? actionLabel(key) : "?");
  // An action said by a function: what extensions add comes after it
  const added = key ? extensionPieces(key) : [];
  return added.length ? `${said}${readTemplate(added, field => foundry.utils.getProperty(a, field), (field, value, fallback) => fieldWords(key ?? "", field, fieldOf(field), value, fallback)).replace(/^(?=\S)/, " ")}` : said;
}

/** `stored`: each action's index in the stored list, where `actions` is part of it (one event's actions) */
function actionLines(actions: EntryAction[], indent: number, path: string | undefined, context: SentenceContext, lead?: string, stored?: number[]): SentenceLine[] {
  const lines: SentenceLine[] = [];
  const verbs = verbTerms();
  let said = 0;
  actions.forEach((action, i) => {
    if (i < said) return;
    const index = stored?.[i] ?? i;
    const at = path === undefined ? `${index}` : `${path}_${index}`;
    const parts: SentencePart[] = [];
    // An action of its own condition: its condition first, the action under it (not joined to the others)
    const own = action.if;
    if (i === 0 && lead) parts.push(text(lead));
    else if (i > 0 && !own) parts.push(text(say("AndThen")));
    // A vocabulary's verb says a run of actions at once (the one saying most)
    wordsContext = context;
    const verb = verbs.map(v => v.read(actions, i, words)).filter(read => !!read).sort((a, b) => b.count - a.count)[0];
    if (verb) {
      said = i + verb.count;
      parts.push({ text: verb.text, kind: "what", focus: `act.${at}.kind` });
      lines.push({ indent, parts });
      return;
    }
    if (own) {
      lines.push({ indent, parts: [...parts, text(say("If")), ...condition(own, `act.${at}.f.if`, context)] });
      lines.push({ indent: indent + 1, parts: [{ text: actionText(action, context), kind: "what", focus: `act.${at}.kind` }] });
    } else {
      parts.push({ text: actionText(action, context), kind: "what", focus: `act.${at}.kind` });
      lines.push({ indent, parts });
    }
    const key = actionKeyOf(action);
    for (const [branch, nested] of branchesOf(action)) {
      if (nested.length) lines.push(...actionLines(nested, indent + 1, `${at}_${branch}`, context, say(`Branch.${branch}`)));
    }
    const rows = key === "table" ? (action as { rows?: { range?: number[], label?: string, do?: EntryAction[] }[] }).rows : undefined;
    for (const row of rows ?? []) {
      const range = row.range ? (row.range[0] === row.range[1] ? `${row.range[0]}` : `${row.range[0]}–${row.range[1]}`) : "?";
      lines.push({ indent: indent + 1, parts: [text(say("TableRow", { range, label: row.label ?? "" }))] });
      (row.do ?? []).forEach((rowAction, n) => lines.push({ indent: indent + 2, parts: [{ text: actionText(rowAction, context), kind: "what", focus: `act.${at}_row${(rows ?? []).indexOf(row)}_${n}.kind` }] }));
    }
  });
  return lines;
}

/**
 * Whose words a rule's sentences are (who "self" is, whether it runs at a use's events, what its own choice is called):
 * set before its actions are worded. entrySentence sets it; a view wording a rule's actions one at a time (actionText)
 * sets it for that rule first.
 */
export function sentenceScope(entry: { id?: unknown, on?: unknown, choose?: unknown }, context: SentenceContext): string[] {
  selfHome = context.home;
  const ownChoice = entry.choose as { label?: unknown } | undefined;
  const id = typeof entry.id === "string" ? entry.id : "";
  const ownName = id ? choiceName(ownChoice?.label) : undefined;
  choiceNames = new Map(ownName && id ? [[id, ownName]] : []);
  const events = [entry.on ?? []].flat().filter((event): event is string => typeof event === "string" && !!event);
  atUse = events.length > 0 && events.every(event => USE_EVENT(event));
  scopeEvents = events;
  return events;
}

/** An entry as a sentence */
export function entrySentence(entry: Entry, context: SentenceContext): EntrySentence {
  // The action sentences name the item's effects and activities from the edited item: this sentence's
  if (!context.effects && !context.activities) return wordEntry(entry, context);
  return withEditedItem({ ...(context.effects ? { effects: context.effects } : {}), ...(context.activities ? { activities: context.activities } : {}) }, () => wordEntry(entry, context));
}

function wordEntry(entry: Entry, context: SentenceContext): EntrySentence {
  const events = sentenceScope(entry, context);
  const first: SentencePart[] = [];
  let term: ReturnType<typeof recognisedTrigger>;
  if (events.length === 1 && events[0] === "action") {
    first.push(text(say("Button")), { text: entry.label || entry.id, kind: "when", focus: "on" }, text(say("ForWho")), { text: whoText(entry.who, context.home), kind: "who", focus: "who" });
  } else {
    const who = Array.isArray(entry.who) ? entry.who[0] : entry.who;
    // A vocabulary's trigger says the event, who and part of the condition at once
    term = recognisedTrigger(entry, context.home);
    first.push(text(say("When")), { text: term?.label ?? (events.length ? or(events.map(id => triggerText(id, who, context.home))) : "?"), kind: "when", focus: "on" });
  }
  const rest = term ? term.rest : entry.if;
  if (rest) first.push(text(say("If")), ...condition(rest, "if", context));
  const lines: SentenceLine[] = [{ indent: 0, parts: first }];
  if (entry.choose) {
    const choice = choiceWords(entry.choose as Record<string, unknown>, words);
    lines.push({ indent: 0, parts: [text(say("Choose")), { text: choice.what, kind: "who", focus: "choose" }, ...(choice.from ? [text(choice.from)] : [])] });
  }
  const actions = entry.do ?? [];
  // Several events, and actions that run at one of them: under each event, what runs then
  if (events.length > 1 && actions.some(action => typeof action.on === "string")) {
    const who = Array.isArray(entry.who) ? entry.who[0] : entry.who;
    for (const event of events) {
      const at = actions.map((action, i) => [action, i] as const).filter(([action]) => typeof action.on !== "string" || action.on === event);
      if (!at.length) continue;
      lines.push({ indent: 0, parts: [{ text: say("AtEvent", { when: triggerText(event, who, context.home) }), kind: "when", focus: "on" }] });
      lines.push(...actionLines(at.map(([action]) => action), 1, undefined, context, undefined, at.map(([, i]) => i)));
    }
  } else lines.push(...actionLines(actions, 0, undefined, context));
  const options: string[] = [];
  if (entry.offer && has(`Offer.${entry.offer}`)) options.push(say(`Offer.${entry.offer}`));
  if (entry.when) options.push(`${game.i18n?.localize("midi-qol.Entries.Field.when") ?? ""} ${entry.when}`.trim());
  if (entry.activity) options.push(say("Cost", { activity: activityName(entry.activity, context) }));
  if (entry.cost) options.push(say("PoolCost", { n: String(entry.cost.amount), label: entry.cost.label ? (game.i18n?.localize(entry.cost.label) ?? entry.cost.label) : (entry.cost.from ?? []).join(", ") }));
  if (entry.limit?.per === "total") options.push(say((entry.limit.max ?? 1) > 1 ? "LimitManyTotal" : "LimitOnceTotal", { n: entry.limit.max ?? 1 }));
  else if (entry.limit?.per) options.push(say((entry.limit.max ?? 1) > 1 ? "LimitMany" : "LimitOnce", { n: entry.limit.max ?? 1, per: say(`Per.${entry.limit.per}`) }));
  if (entry.group) options.push(say(typeof entry.groupLimit === "number" ? "SomeOf" : entry.groupLimit ? "GroupByRule" : "OneOf", { group: entry.group, n: String(entry.groupLimit ?? 1) }));
  if (entry.stacks) options.push(say("Stacks"));
  return { lines, options: options.join(" · ") };
}

/** A trigger the picker offers; `if`: a condition the trigger brings with it (a vocabulary's term) */
export interface TriggerChoice { event: string, who?: string, if?: string, label: string }
/** `advanced`: listed apart, after the others; `select`: one list to choose from (a long run of similar points) */
export interface TriggerGroup { label: string, choices: TriggerChoice[], advanced?: boolean, select?: boolean }

/** The advanced groups (points and facts), in the picker's order; the step points as one list */
const ADVANCED_GROUPS = ["pointUse", "pointTarget", "pointStep", "pointOther", "fact"] as const;

/** The triggers the picker offers where an entry lives: groups of (event, who) by what an author looks for */
export function triggerGroups(home: EntryHome, registered: readonly string[]): TriggerGroup[] {
  const records = registered.map(eventRecord).filter(r => r.offered !== false && (!r.only || r.only === home));
  const of = (name: string) => records.filter(r => r.group === name);
  // A group that names the subject lists what happens to it ("is hit"); the others the whole trigger
  const short = (record: EventRecord, full: string) => record.sentence?.startsWith("{s} ") ? record.sentence.slice(4) : full;
  const group = (label: string, events: EventRecord[], who: string | undefined, keepWho = false, subjectNamed = true): TriggerGroup => ({
    label,
    choices: events.map(record => {
      const full = triggerText(record.id, who ? { is: who } as EntryWho : undefined, home);
      return { event: record.id, ...(keepWho ? {} : { who: who ?? "" }), label: subjectNamed ? short(record, full) : full };
    })
  });
  const creature = creatureSentence(home === "effect" ? "bearer" : home === "object" ? "object" : "owner");
  const uses = (who: string, s: string) => group(say("Group.use", { s }), of("use"), who);
  const about = [group(say("Group.rolls", { s: creature }), of("rolls"), undefined, true), group(say("Group.happens", { s: creature }), of("happens"), undefined, true),
    group(say("Group.does", { s: creature }), of("does"), undefined, true)];
  const time = group(say("Group.time"), of("time"), undefined, true, false);
  const movement = group(say("Group.movement"), of("movement"), undefined, true, false);
  const known = new Set(registered);
  const groups: TriggerGroup[] = [];
  if (home === "effect") groups.push(about[1], about[2], movement, time, uses("self", creatureForm("bearer", "use")), uses("origin", creatureForm("origin", "use")), about[0]);
  // The creature's own rules: about it and what it uses, no "this item"
  else if (home === "actor") groups.push(uses("self", creatureForm("owner", "use")), ...about, movement, time);
  else {
    groups.push(uses("this", subject({ is: "this" }, home, true)));
    if (home === "item") groups.push(uses("self", creatureForm("owner", "use")));
    groups.push(...about, movement, time);
  }
  groups.push(group(say("Group.other"), of("other"), undefined, true, false));
  // Modules' groups (entryTriggers): only events that are registered
  for (const added of contributedTriggerGroups(home, registered))
    groups.push({ label: added.label, choices: added.choices.filter(c => known.has(c.event)) });
  // Anything registered that no group names (a module's event)
  const grouped = new Set(groups.flatMap(g => g.choices.map(c => c.event)));
  const advanced = new Set<string>(ADVANCED_GROUPS);
  const rest = records.filter(r => !grouped.has(r.id) && !advanced.has(r.group ?? ""));
  if (rest.length) groups.push(group(say("Group.more"), rest, undefined, true, false));
  // The points and facts: for authors who know midi's steps
  for (const id of ADVANCED_GROUPS)
    groups.push({ ...group(say(`Group.${id}`), of(id).filter(r => !grouped.has(r.id)), undefined, true, false), advanced: true, ...(id === "pointStep" ? { select: true } : {}) });
  return groups.filter(g => g.choices.length);
}
