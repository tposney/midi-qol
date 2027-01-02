/*
 * In a rule no creature's data is at the top level: a creature is read by name (`self`, `source`, `target`, `origin`,
 * `near`). This reads a rule's text for the names it reads bare that are a creature's (`attributes.hp.value`, `@prof`):
 * each is an error, as the name does not resolve (undefined in a condition, 0 in a formula). Pure: no Foundry.
 */

/** The creatures a rule names */
export const CREATURE_NAMES: readonly string[] = Object.freeze(["self", "source", "target", "origin", "near", "sustainer"]);

/**
 * What a rule's data holds at its top level beside the creatures: the use's, the rule's and the event's, and the
 * globals. Helper functions and what an action adds for its own values (a choice's `option`) are not creature keys, so
 * they need no listing here; a name in this list is the rule's even where a creature's roll data has one (`rolls`).
 */
export const RULE_NAMES: readonly string[] = Object.freeze([
  // The use's
  "use", "item", "activity", "a", "mod", "consumed", "scaling", "labels", "workflow", "tags", "outcome", "outcomes", "targets", "mastery",
  "damageTypes", "defaultDamageType", "otherDamageActivity", "isAttuned", "options", "trigger",
  // The rule's and the event's
  "event", "rolls", "taken", "takenSinceTurn", "counts", "choices", "config", "entry", "effect", "stackCount", "combat", "offered", "offer",
  "subject", "option", "optionCount", "castLevel", "value", "bonus",
  // Globals
  "worldTime", "CONFIG", "CONST", "humanoid", "isProvider"
]);

/** The helpers every rule's data has beside the condition helpers (conditionData.ts entryConditionExtras) */
export const RULE_HELPERS: readonly string[] = Object.freeze(["nearby", "bearing", "holding", "hasEffect", "applied", "inside", "fitsInside", "light", "dice"]);

/** What `entry` has: nothing else */
export const ENTRY_NAMES: readonly string[] = Object.freeze(["id", "self", "home", "counts", "item"]);

/** What a creature's view has beside its roll data; `target` the use's results for it, `origin` the applying use, `self` its economy */
export const VIEW_NAMES: readonly string[] = Object.freeze(["actor", "token", "uuid", "name", "system", "items", "equippedItems", "identifiedItems", "effects", "isSelf", "isOrigin", "isAlly",
  "isSeen", "seesYou", "distance", "sizeRank", "kinds", "raceOrType", "typeOrRace", "isCombatTurn", "saved", "failedSave", "superSaver", "semiSuperSaver", "isHit", "isHitEC",
  "canSee", "canSense", "dc", "spellLevel", "item", "activity", "economy"]);

/** Set on a rule's data (a symbol: copied with the data): tells of a problem met as the rule runs (engine.ts) */
export const RULE_REPORT: unique symbol = Symbol("midi-qol.ruleReport");
export type RuleReport = (kind: "throws" | "missing", reference: string, detail?: string) => void;
/** The report of the rule whose data this is: none for data that is not a rule's */
export const ruleReportOf = (data: unknown): RuleReport | undefined => data && typeof data === "object" ? (data as { [RULE_REPORT]?: RuleReport })[RULE_REPORT] : undefined;

/** dnd5e's creatures' roll data keys (with DAE's and midi's): for reading a rule where no creature is at hand; a rule that runs is read by its bearer's */
export const DEFAULT_CREATURE_KEYS: readonly string[] = Object.freeze(["abilities", "actorId", "actorType", "actorUuid", "attributes", "bastion", "bonuses", "cfg", "classes",
  "conditions", "currency", "details", "effects", "favorites", "flags", "identifier", "midiFlags", "name", "prof", "resources", "rolls", "scale", "skills", "source", "spells",
  "statuses", "statusesSet", "subclasses", "tools", "traits"]);

/** A creature's own that is not in its roll data, and the user's identifiers: never bare in a rule either */
export const CREATURE_ONLY_NAMES: readonly string[] = Object.freeze(["items", "equippedItems", "identifiedItems", "tokenUuid", "tokenId", "actorUuid", "actor"]);

/** The fields of a rule that are conditions (JavaScript); a `tell` action's `value` too. Every other text is read for `@name` only */
const CONDITION_KEYS = new Set(["if", "filter", "selected", "condition", "groupLimit"]);
/** Not read from the rule's data: a cost's amount (the bearer's roll data), an effect's change values (DAE's) */
const NOT_READ = new Set(["cost", "changes"]);

const KEYWORDS = new Set(("true false null undefined typeof instanceof in of new return if else let const var function this void delete NaN Infinity "
  + "Math Number String Array Object Boolean JSON Set Map Date parseInt parseFloat isNaN isFinite await async").split(" "));

const FORMULA_REF = /@([A-Za-z_][\w]*)((?:\.[\w-]+)*)/g;

type Head = { name: string, /** Written `@name` */ ref: boolean, /** Where the name starts in the text */ index: number, /** What follows it: `entry.origin`'s origin */ next?: string };

const refHeads = (text: string): Head[] => [...text.matchAll(FORMULA_REF)].map(match => ({ name: match[1], ref: true, index: match.index + 1, ...(match[2] ? { next: match[2].split(".")[1] } : {}) }));

/** A formula's `@name.path` references, each as its names */
export function formulaRefs(text: string): string[][] {
  return [...text.matchAll(FORMULA_REF)].map(match => [match[1], ...match[2].split(".").slice(1)]);
}

/**
 * Where a path leaves what a value has: the index of the first name it lacks, -1 when it has them all. A name that is
 * there with no value (null, undefined) is not missing, nor is anything under it or under a Map or a plain value.
 */
export function missingAt(value: unknown, path: readonly string[]): number {
  let at = value;
  for (let i = 0; i < path.length; i++) {
    if (!at || typeof at !== "object" || at instanceof Map || at instanceof Set) return -1;
    if (!(path[i] in at)) return i;
    at = (at as Record<string, unknown>)[path[i]];
  }
  return -1;
}

/** The heads of a formula's `@name.path` references */
export function formulaHeads(text: string): string[] {
  return refHeads(text).map(head => head.name);
}

/**
 * The names a condition reads from its data: the head of each `@name.path`, and each identifier standing alone or
 * heading a member chain. Not a string's content, a member after a dot, an object literal's key, an arrow function's
 * parameter or a JavaScript keyword or global.
 */
export function conditionHeads(text: string): string[] {
  return codeHeads(text).map(head => head.name);
}

const blank = (matched: string) => " ".repeat(matched.length);

function codeHeads(text: string): Head[] {
  const heads = refHeads(text);
  // References and strings blanked in place: what is left is code, each name where it was
  const code = text.replace(/@[A-Za-z_][\w.-]*/g, blank).replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"/g, blank)
    // A template's text, not its ${ expressions }
    .replace(/`(?:[^`\\]|\\.)*`/g, template => template.replace(/\$\{[^}]*\}|[\s\S]/g, part => part.length > 1 ? `  ${part.slice(2, -1)} ` : " "))
    // A regular expression where a value may start (not a division)
    .replace(/(?<=(?:^|[(,=:[!&|?{;])\s*)\/(?![*/])(?:\\.|[^/\\\n])+\/[a-z]*/g, blank);
  const parameters = new Set<string>();
  for (const match of code.matchAll(/([A-Za-z_$][\w$]*)\s*=>/g)) parameters.add(match[1]);
  // Also a destructured or defaulted parameter's names: ({ token }, i = 0) =>
  for (const match of code.matchAll(/\(([^()]*)\)\s*=>/g)) for (const name of match[1].matchAll(/[A-Za-z_$][\w$]*/g)) parameters.add(name[0]);
  for (const match of code.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)/g)) {
    const head = match[1];
    if (KEYWORDS.has(head) || parameters.has(head)) continue;
    const after = code.slice(match.index + head.length);
    if (/^\s*:(?!:)/.test(after) && /[{,]\s*$/.test(code.slice(0, match.index))) continue;
    const next = /^\s*\??\.\s*([A-Za-z_$][\w$]*)/.exec(after)?.[1];
    heads.push({ name: head, ref: false, index: match.index, ...(next ? { next } : {}) });
  }
  return heads;
}

/**
 * A condition or formula with the names it reads renamed: `rename` gives what a name is written as (undefined: as it is)
 * @param text the condition or formula
 * @param condition whether it is a condition (its bare identifiers are names too) or a formula (`@name` only)
 */
export function renameHeads(text: string, condition: boolean, rename: (name: string, ref: boolean) => string | undefined): string {
  const heads = (condition ? codeHeads(text) : refHeads(text)).sort((a, b) => b.index - a.index);
  let out = text;
  for (const head of heads) {
    const named = rename(head.name, head.ref);
    if (named !== undefined) out = out.slice(0, head.index) + named + out.slice(head.index + head.name.length);
  }
  return out;
}

export interface RuleRead { /** Where in the rule: "if", "do[0].formula" */ at: string, name: string, /** Written `@name` */ ref: boolean, /** The name after it (`entry.origin`) */ next?: string }

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);
/** Whether a field holds a condition; undefined: by the rule format's own condition fields */
type IsCondition = (key: string, holder: Record<string, unknown>) => boolean | undefined;
interface RuleText { text: string, at: string, condition: boolean }

/** A rule's texts, each a condition or not: every level, every nested action list and branch */
function ruleTexts(rule: unknown, isCondition: IsCondition = () => undefined): RuleText[] {
  const texts: RuleText[] = [];
  const walk = (value: unknown, key: string, at: string, holder: Record<string, unknown>) => {
    if (typeof value === "string") {
      texts.push({ text: value, at, condition: isCondition(key, holder) ?? (CONDITION_KEYS.has(key) || (key === "value" && holder.type === "tell")) });
      // A tell's text: each {{ expression }} is a condition
      if (key === "text" && holder.type === "tell") for (const match of value.matchAll(/\{\{([\s\S]+?)\}\}/g)) texts.push({ text: match[1], at, condition: true });
    }
    else if (Array.isArray(value)) value.forEach((item, index) => walk(item, key, `${at}[${index}]`, holder));
    else if (isObject(value)) for (const [name, held] of Object.entries(value)) if (!NOT_READ.has(name)) walk(held, name, at ? `${at}.${name}` : name, value);
  };
  if (isObject(rule)) walk(rule, "", "", rule);
  return texts;
}

/** The names a text reads: a condition's, or a formula's `@name` references */
export function textReads(text: string, condition: boolean, at: string): RuleRead[] {
  return (condition ? codeHeads(text) : refHeads(text)).map(({ name, ref, next }) => ({ at, name, ref, ...(next ? { next } : {}) }));
}

/**
 * Every name a rule's texts read from its data: each condition at every level, each formula-like field, every nested
 * action list and branch
 * @param rule the rule as stored
 * @param isCondition whether a field holds a condition (undefined: by the rule format's own condition fields)
 */
export function ruleReads(rule: unknown, isCondition?: IsCondition): RuleRead[] {
  return ruleTexts(rule, isCondition).flatMap(({ text, at, condition }) => textReads(text, condition, at));
}

/** A rule's formula texts with where each is (an action's own, as it runs: a field a setting filled is its formula) */
export function formulaTexts(rule: unknown, isCondition?: IsCondition): { text: string, at: string }[] {
  return ruleTexts(rule, isCondition).filter(text => !text.condition && text.text.includes("@"));
}

const SETTING_REF = /@config\.([\w.-]+)/g;

export interface SettingUse { /** The setting, as the rule names it (`dc`, `scope.dc`) */ key: string, at: string, /** Its text is read as a condition */ condition: boolean }

/**
 * The settings whose text a rule's data evaluates: one a field names whole (`formula: "@config.formula"`: the field
 * takes the setting's value, namedValues.ts) and one a condition names with `@` (its text goes into the condition).
 * Not `config.key` read as a value, nor `@config.key` inside a longer formula (its text is not evaluated).
 */
export function settingUses(rule: unknown, isCondition?: IsCondition): SettingUse[] {
  const uses: SettingUse[] = [];
  for (const { text, at, condition } of ruleTexts(rule, isCondition)) {
    if (condition) for (const match of text.matchAll(SETTING_REF)) uses.push({ key: match[1], at, condition });
    else { const whole = /^@config\.([\w.-]+)$/.exec(text); if (whole) uses.push({ key: whole[1], at, condition }); }
  }
  return uses;
}

export interface BareName extends RuleRead { /** What to write in its place */ instead: string }

/** What a bare creature name is written as in a rule */
export function insteadOf(name: string, ref = false): string {
  const named = name === "tokenUuid" ? "source.uuid" : name === "tokenId" ? "source.token.id" : name === "actorUuid" ? "source.actor.uuid"
    : name === "actor" ? "source" : `self.${name}`;
  return ref ? `@${named}` : named;
}

/** The creature names among what is read, each once for a field */
export function bareAmong(reads: readonly RuleRead[], creatureKeys: Iterable<string>): BareName[] {
  const creature = new Set([...creatureKeys, ...CREATURE_ONLY_NAMES]);
  for (const name of [...RULE_NAMES, ...CREATURE_NAMES]) creature.delete(name);
  const seen = new Set<string>();
  const bare: BareName[] = [];
  for (const read of reads) {
    if (!creature.has(read.name) || seen.has(`${read.at}|${read.name}`)) continue;
    seen.add(`${read.at}|${read.name}`);
    bare.push({ ...read, instead: insteadOf(read.name, read.ref) });
  }
  return bare;
}

/**
 * The creature names a rule reads bare
 * @param rule the rule as stored
 * @param creatureKeys the keys of a creature's roll data (the rule's bearer's)
 * @param isCondition whether a field holds a condition (ruleReads)
 */
export function bareCreatureNames(rule: unknown, creatureKeys: Iterable<string>, isCondition?: IsCondition): BareName[] {
  return bareAmong(ruleReads(rule, isCondition), creatureKeys);
}

/**
 * The names among what is read that a rule's data does not have: a name at the top level that is none of the rule's
 * (`sefl.prof`, `@entry_item.uses`), and a name under `entry` that `entry` lacks (`entry.origin`). Each once for a
 * field, as it is written (`sefl`, `entry.origin`). A creature's name read bare is not one of these (bareAmong).
 * @param known whether the data has a top-level name (the rule's names and the creatures are known here)
 */
export function unknownAmong(reads: readonly RuleRead[], known: (name: string) => boolean): RuleRead[] {
  const rules = new Set([...RULE_NAMES, ...CREATURE_NAMES, ...RULE_HELPERS]);
  const seen = new Set<string>();
  const unknown: RuleRead[] = [];
  for (const read of reads) {
    const name = read.name === "entry" ? (read.next && !ENTRY_NAMES.includes(read.next) ? `entry.${read.next}` : undefined)
      : rules.has(read.name) || known(read.name) ? undefined : read.name;
    if (!name || seen.has(`${read.at}|${name}`)) continue;
    seen.add(`${read.at}|${name}`);
    unknown.push({ at: read.at, name, ref: read.ref });
  }
  return unknown;
}

interface NameTree<T> { children?: Record<string, T> }

/**
 * A rule's names from a condition's (the condition editor's completions): no creature's name at the root, and the
 * creature's tree under each creature (`self.attributes`, `target.items`); `entry.item` the rule's own item
 * @param root a condition's names, by name
 * @param creature a creature's own tree: its roll data's and its items'
 * @param dropped names a rule's data lacks beside a creature's (deprecated names, an activity's `reaction`)
 */
export function ruleNameTree<T extends NameTree<T>>(root: Record<string, T>, creature: Record<string, T>, dropped: Iterable<string> = []): Record<string, T> {
  const rules = new Set([...RULE_NAMES, ...CREATURE_NAMES]);
  const out = new Set([...Object.keys(creature), ...DEFAULT_CREATURE_KEYS, ...CREATURE_ONLY_NAMES, ...dropped]);
  const tree: Record<string, T> = {};
  for (const [name, entry] of Object.entries(root)) {
    if (CREATURE_NAMES.includes(name)) tree[name] = { ...entry, children: { ...creature, ...(entry.children ?? {}) } };
    else if (rules.has(name) || !out.has(name)) tree[name] = entry;
  }
  if (tree.entry && root.item) tree.entry = { ...tree.entry, children: { ...(tree.entry.children ?? {}), item: root.item } };
  return tree;
}
