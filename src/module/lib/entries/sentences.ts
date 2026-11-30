import { ACTIVITY_REF } from "./activityActions.js";
import { actionKeyOf, actionSchema, actionSentence, eventRecord, type ActionWords, type EventRecord } from "./engine.js";
import { creatureForm, creatureSentence, knownCreature } from "./creatureWords.js";
import { engineWho } from "./names.js";
import type { Entry, EntryAction, EntryHome, EntryWho } from "./types.js";
import { contributedActionText, contributedEventText, contributedTriggerGroups, recognisedTrigger, verbTerms } from "./editorServices.js";
import { conditionText, readyMadeConditions } from "./conditionVocabulary.js";

/*
 * An entry read as a sentence (the entry editor's sentence view): "When the bearer is hit, if the attacker is the
 * caster, deal 1d6 necrotic damage to the target". A reading of the stored entry only: nothing here changes it.
 * Each part names what it shows (`focus`: the form field that edits it), so a view can send the user there.
 */

export type PartKind = "when" | "who" | "what";
export interface SentencePart { text: string, kind?: PartKind, focus?: string, code?: boolean }
export interface SentenceLine { indent: number, parts: SentencePart[] }
export interface EntrySentence { lines: SentenceLine[], options: string }

/** What a sentence needs to know of where the entry lives */
export interface SentenceContext {
  home: EntryHome;
  /** The item's activities, to name one by its id */
  activities?: { id: string, name?: string }[];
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
function condition(expression: string, focus: string): SentencePart[] {
  const { text: words, known } = conditionText(expression);
  return [{ text: words, kind: "who", focus, ...(known ? {} : { code: true }) }];
}

/** A formula's midi references in words ("@entry.origin.dc" → "the caster's save DC") */
export function friendlyFormula(formula: unknown): string {
  return String(formula)
    .replace(/@abilities\.(\w+)\.dc\b/g, (_m, ability) => say("Ref.AbilityDc", { ability: labelOf("abilities", ability) }))
    .replace(/@entry\.origin\.dc\b/g, say("Ref.OriginDc"))
    .replace(/@entry\.origin\.spellLevel\b/g, say("Ref.OriginSpellLevel"))
    .replace(/@entry\.counts\.(\w+)/g, (_m, name) => say("Ref.Count", { name }))
    .replace(/@choices\.(\w+)/g, (_m, name) => choiceNames.has(name) ? `(${choiceText(name)})` : say("Ref.Choice", { name }))
    .replace(/@item\.level\b/g, say("Ref.ItemLevel"))
    // a reference already in brackets keeps one pair
    .replace(/\(\(([^()]*)\)\)/g, "($1)");
}

function subject(stored: EntryWho | undefined, home: EntryHome, forUse: boolean): string {
  const who = engineWho(stored, home);
  if (who && typeof who === "object" && !Array.isArray(who)) {
    const within = who.within === "reach" ? creatureForm("near", "reach") : creatureForm("near", "feet", { n: who.within });
    const of = creatureSentence(who.of === "origin" ? "origin" : "bearer");
    return forUse ? creatureForm("near", "use", { within, of }) : creatureSentence("near", { within, of });
  }
  // An object's rules (a door's) are about the object itself
  const role = home === "object" && (who === undefined || who === "owner" || who === "this") ? "object"
    : typeof who === "string" ? who : home === "effect" ? "bearer" : "this";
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

/** A choice's name for the sentence: its label after any "<feature>: " prefix */
export function choiceName(label: unknown): string | undefined {
  if (typeof label !== "string" || !label.trim()) return undefined;
  const at = label.lastIndexOf(": ");
  return (at >= 0 ? label.slice(at + 2) : label).trim() || undefined;
}
const choiceText = (id: string) => choiceNames.has(id) ? creatureForm("choice", "named", { name: choiceNames.get(id) }) : creatureSentence("choice", { name: id });
const target = (to: unknown, fallback: string) => {
  const id = typeof to === "string" && to ? to : fallback;
  if (id === "self" || id === "bearer") return creatureSentence(selfHome === "effect" ? "bearer" : "owner");
  return knownCreature(id) ? creatureSentence(id) : choiceText(id);
};
/** "DC 15", or a formula's words ("the caster's save DC") */
const dcText = (dc: unknown) => Number.isNumeric(dc) ? say("Dc", { dc }) : friendlyFormula(dc ?? "?");
const rolls = (value: unknown) => {
  const kinds = [value ?? []].flat().map(String);
  return kinds.length ? or(kinds.map(k => has(`Roll.${k}`) ? say(`Roll.${k}`) : k)) : say("Roll.any");
};

function activityName(ref: unknown, context: SentenceContext): string {
  const id = String(ref).startsWith(ACTIVITY_REF) ? String(ref).slice(ACTIVITY_REF.length) : String(ref);
  return context.activities?.find(a => a.id === id)?.name || id;
}

function rollSpec(spec: unknown, check: boolean, context: SentenceContext): string {
  if (typeof spec === "string" && spec.startsWith(ACTIVITY_REF)) return say(check ? "Action.checkActivity" : "Action.saveActivity", { activity: activityName(spec, context) });
  if (!spec || typeof spec !== "object") return say(check ? "Action.checkApplying" : "Action.saveApplying");
  const { ability, skill, dc } = spec as { ability?: string | string[], skill?: string | string[], dc?: unknown };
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
  or, and,
  get atUse() { return atUse; }
};

/** What one action does, in words */
export function actionText(action: EntryAction, context: SentenceContext): string {
  const key = actionKeyOf(action);
  const a = action as Record<string, unknown>;
  // A module's wording first (entryWording)
  const contributed = contributedActionText(action, key, context);
  if (contributed) return contributed;
  const sentence = key ? actionSentence(key) : undefined;
  wordsContext = context;
  return sentence?.(a, words, context) ?? (key ? actionSchema(key).label : "?");
}

function actionLines(actions: EntryAction[], indent: number, path: string | undefined, context: SentenceContext, lead?: string): SentenceLine[] {
  const lines: SentenceLine[] = [];
  const verbs = verbTerms();
  let said = 0;
  actions.forEach((action, i) => {
    if (i < said) return;
    const at = path === undefined ? `${i}` : `${path}_${i}`;
    const parts: SentencePart[] = [];
    if (i === 0 && lead) parts.push(text(lead));
    else if (i > 0) parts.push(text(say("AndThen")));
    // A vocabulary's verb says a run of actions at once (the one saying most)
    wordsContext = context;
    const verb = verbs.map(v => v.read(actions, i, words)).filter(read => !!read).sort((a, b) => b.count - a.count)[0];
    if (verb) {
      said = i + verb.count;
      parts.push({ text: verb.text, kind: "what", focus: `act.${at}.kind` });
      lines.push({ indent, parts });
      return;
    }
    parts.push({ text: actionText(action, context), kind: "what", focus: `act.${at}.kind` });
    if (action.if) parts.push(text(say("If")), ...condition(action.if, `act.${at}.f.if`));
    lines.push({ indent, parts });
    const key = actionKeyOf(action);
    const rolled = key === "save" || key === "check";
    for (const branch of ["then", "else"] as const) {
      const nested = action[branch];
      if (Array.isArray(nested) && nested.length) lines.push(...actionLines(nested, indent + 1, `${at}_${branch}`, context, say(rolled ? `Branch.${branch}` : `Branch.other.${branch}`)));
    }
    const rows = key === "table" ? (action as { table?: { rows?: { range?: number[], label?: string, do?: EntryAction[] }[] } }).table?.rows : undefined;
    for (const row of rows ?? []) {
      const range = row.range ? (row.range[0] === row.range[1] ? `${row.range[0]}` : `${row.range[0]}–${row.range[1]}`) : "?";
      lines.push({ indent: indent + 1, parts: [text(say("TableRow", { range, label: row.label ?? "" }))] });
      (row.do ?? []).forEach((rowAction, n) => lines.push({ indent: indent + 2, parts: [{ text: actionText(rowAction, context), kind: "what", focus: `act.${at}_row${(rows ?? []).indexOf(row)}_${n}.kind` }] }));
    }
  });
  return lines;
}

/** An entry as a sentence */
export function entrySentence(entry: Entry, context: SentenceContext): EntrySentence {
  selfHome = context.home;
  const ownChoice = (entry as { choose?: { kind?: string, label?: unknown } }).choose;
  const ownName = entry.id ? choiceName(ownChoice?.label) : undefined;
  choiceNames = new Map(ownName && entry.id ? [[entry.id, ownName]] : []);
  const events = [entry.on ?? []].flat().filter(Boolean);
  atUse = events.length > 0 && events.every(id => USE_EVENT(id));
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
  if (rest) first.push(text(say("If")), ...condition(rest, "if"));
  const lines: SentenceLine[] = [{ indent: 0, parts: first }];
  if (entry.choose) {
    const choose = entry.choose as { kind?: string, max?: unknown, label?: string, options?: (string | { value: string, label?: string })[], from?: string[] };
    // What may be picked, where the choice lists it
    const table = ({ damageType: "damageTypes", ability: "abilities", skill: "skills", creatureType: "creatureTypes", conditions: "conditionTypes" } as Record<string, string>)[choose.kind ?? ""];
    const offered = (choose.options ?? choose.from ?? []).map(o => typeof o === "string" ? (table ? labelOf(table, o) : o) : o.label ?? o.value);
    lines.push({ indent: 0, parts: [text(say("Choose")), { text: say(has(`Choice.${choose.kind}`) ? `Choice.${choose.kind}` : "Choice.other", { max: friendlyFormula(choose.max ?? "?"), label: choose.label ?? "", kind: choose.kind ?? "" }), kind: "who", focus: "choose" },
      ...(offered.length ? [text(say("Choice.From", { options: or(offered) }))] : [])] });
  }
  lines.push(...actionLines(entry.do ?? [], 0, undefined, context));
  const options: string[] = [];
  if (entry.offer && has(`Offer.${entry.offer}`)) options.push(say(`Offer.${entry.offer}`));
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
export interface TriggerGroup { label: string, choices: TriggerChoice[] }

/** The triggers the picker offers where an entry lives: groups of (event, who) by what an author looks for */
export function triggerGroups(home: EntryHome, registered: readonly string[]): TriggerGroup[] {
  const records = registered.map(eventRecord).filter(r => !r.only || r.only === home);
  const of = (name: string) => records.filter(r => r.group === name);
  // A group that names the subject lists what happens to it ("is hit"); the others the whole trigger
  const short = (record: EventRecord, full: string) => record.sentence?.startsWith("{s} ") ? record.sentence.slice(4) : full;
  const group = (label: string, events: EventRecord[], who: string | undefined, keepWho = false, subjectNamed = true): TriggerGroup => ({
    label,
    choices: events.map(record => {
      const full = triggerText(record.id, who as EntryWho | undefined, home);
      return { event: record.id, ...(keepWho ? {} : { who: who ?? "" }), label: subjectNamed ? short(record, full) : full };
    })
  });
  const creature = creatureSentence(home === "effect" ? "bearer" : home === "object" ? "object" : "owner");
  const uses = (who: string, s: string) => group(say("Group.use", { s }), of("use"), who);
  const about = [group(say("Group.rolls", { s: creature }), of("rolls"), undefined, true), group(say("Group.happens", { s: creature }), of("happens"), undefined, true),
    group(say("Group.does", { s: creature }), of("does"), undefined, true)];
  const time = group(say("Group.time"), of("time"), undefined, true, false);
  const known = new Set(registered);
  const groups: TriggerGroup[] = [];
  if (home === "effect") groups.push(about[1], about[2], time, uses("self", creatureForm("bearer", "use")), uses("origin", creatureForm("origin", "use")), about[0]);
  else {
    groups.push(uses("this", subject("this", home, true)));
    if (home === "item") groups.push(uses("self", creatureForm("owner", "use")));
    groups.push(...about, time);
  }
  groups.push(group(say("Group.other"), of("other"), undefined, true, false));
  // Modules' groups (entryTriggers): only events that are registered
  for (const added of contributedTriggerGroups(home, registered))
    groups.push({ label: added.label, choices: added.choices.filter(c => known.has(c.event)) });
  // Anything registered that no group names (a module's event)
  const grouped = new Set(groups.flatMap(g => g.choices.map(c => c.event)));
  const rest = records.filter(r => !grouped.has(r.id));
  if (rest.length) groups.push(group(say("Group.more"), rest, undefined, true, false));
  return groups.filter(g => g.choices.length);
}
