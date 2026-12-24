/*
 * In a rule no creature's data is at the top level: a creature is read by name (`self`, `source`, `target`, `origin`,
 * `near`). This reads a rule's text for the names it reads bare that are a creature's (`attributes.hp.value`, `@prof`):
 * each is an error, as the name does not resolve (undefined in a condition, 0 in a formula). Pure: no Foundry.
 */

/** The creatures a rule names */
export const CREATURE_NAMES: readonly string[] = Object.freeze(["self", "source", "target", "origin", "near"]);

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

const FORMULA_REF = /@([A-Za-z_][\w]*)/g;

type Head = { name: string, /** Written `@name` */ ref: boolean, /** Where the name starts in the text */ index: number };

const refHeads = (text: string): Head[] => [...text.matchAll(FORMULA_REF)].map(match => ({ name: match[1], ref: true, index: match.index + 1 }));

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
  const code = text.replace(/@[A-Za-z_][\w.-]*/g, blank).replace(/'(?:[^'\\]|\\.)*'|"(?:[^"\\]|\\.)*"|`(?:[^`\\]|\\.)*`/g, blank);
  const parameters = new Set<string>();
  for (const match of code.matchAll(/([A-Za-z_$][\w$]*)\s*=>/g)) parameters.add(match[1]);
  for (const match of code.matchAll(/\(([\w$,\s]*)\)\s*=>/g)) for (const name of match[1].split(",")) if (name.trim()) parameters.add(name.trim());
  for (const match of code.matchAll(/(?<![\w$.])([A-Za-z_$][\w$]*)/g)) {
    const head = match[1];
    if (KEYWORDS.has(head) || parameters.has(head)) continue;
    const after = code.slice(match.index + head.length);
    if (/^\s*:(?!:)/.test(after) && /[{,]\s*$/.test(code.slice(0, match.index))) continue;
    heads.push({ name: head, ref: false, index: match.index });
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

export interface RuleRead { /** Where in the rule: "if", "do[0].formula" */ at: string, name: string, /** Written `@name` */ ref: boolean }

const isObject = (value: unknown): value is Record<string, unknown> => !!value && typeof value === "object" && !Array.isArray(value);

/**
 * Every name a rule's texts read from its data: each condition at every level, each formula-like field, every nested
 * action list and branch
 * @param rule the rule as stored
 * @param isCondition whether a field holds a condition (default: the rule format's own condition fields)
 */
export function ruleReads(rule: unknown, isCondition: (key: string, holder: Record<string, unknown>) => boolean = () => false): RuleRead[] {
  const reads: RuleRead[] = [];
  const text = (value: string, key: string, at: string, holder: Record<string, unknown>) => {
    const condition = CONDITION_KEYS.has(key) || (key === "value" && holder.type === "tell") || isCondition(key, holder);
    for (const { name, ref } of condition ? codeHeads(value) : refHeads(value)) reads.push({ at, name, ref });
    // A tell's text: each {{ expression }} is a condition
    if (key === "text" && holder.type === "tell")
      for (const match of value.matchAll(/\{\{([\s\S]+?)\}\}/g)) for (const { name, ref } of codeHeads(match[1])) reads.push({ at, name, ref });
  };
  const walk = (value: unknown, key: string, at: string, holder: Record<string, unknown>) => {
    if (typeof value === "string") text(value, key, at, holder);
    else if (Array.isArray(value)) value.forEach((item, index) => walk(item, key, `${at}[${index}]`, holder));
    else if (isObject(value)) for (const [name, held] of Object.entries(value)) if (!NOT_READ.has(name)) walk(held, name, at ? `${at}.${name}` : name, value);
  };
  if (isObject(rule)) walk(rule, "", "", rule);
  return reads;
}

export interface BareName extends RuleRead { /** What to write in its place */ instead: string }

/** What a bare creature name is written as in a rule */
export function insteadOf(name: string, ref = false): string {
  const named = name === "tokenUuid" ? "source.uuid" : name === "tokenId" ? "source.token.id" : name === "actorUuid" ? "source.actor.uuid"
    : name === "actor" ? "source" : `self.${name}`;
  return ref ? `@${named}` : named;
}

/**
 * The creature names a rule reads bare
 * @param rule the rule as stored
 * @param creatureKeys the keys of a creature's roll data (the rule's bearer's)
 * @param isCondition whether a field holds a condition (ruleReads)
 */
export function bareCreatureNames(rule: unknown, creatureKeys: Iterable<string>, isCondition?: (key: string, holder: Record<string, unknown>) => boolean): BareName[] {
  const creature = new Set([...creatureKeys, ...CREATURE_ONLY_NAMES]);
  for (const name of [...RULE_NAMES, ...CREATURE_NAMES]) creature.delete(name);
  const seen = new Set<string>();
  const bare: BareName[] = [];
  for (const read of ruleReads(rule, isCondition)) {
    if (!creature.has(read.name) || seen.has(`${read.at}|${read.name}`)) continue;
    seen.add(`${read.at}|${read.name}`);
    bare.push({ ...read, instead: insteadOf(read.name, read.ref) });
  }
  return bare;
}
