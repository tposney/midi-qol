import { isEntry, type Entry } from "./types.js";
import { formatRuleText, parseRuleText } from "./ruleText.js";

/*
 * Rules an effect gives: a change with key `flags.midi-qol.entries` whose value is a rule (or a list of rules) as rule
 * text (lib/entries/ruleText.ts: unquoted keys, or strict JSON).
 * An effect on a creature gives them to the creature, an applied enchantment to its item, while it applies; they join
 * the stored ones in the prepared flag, never the stored data.
 */

export const ENTRIES_KEY = "flags.midi-qol.entries";

/** A change's value for the rules, as rule text (what the effect sheet's editor shows and writes): one rule as itself, several as a list */
export const givenRulesValue = (rules: readonly unknown[]): string => formatRuleText(rules.length === 1 ? rules[0] : rules);

const givers = new WeakMap<Entry, ActiveEffect.Implementation>();
/** The effect whose change gave the rule */
export const entryGiver = (entry: Entry): ActiveEffect.Implementation | undefined => givers.get(entry);

/** A copy of a rule (its who as the engine names it) was given by the effect that gave the rule */
export function sameGiver(entry: Entry, copy: Entry): Entry {
  const giver = givers.get(entry);
  if (giver) givers.set(copy, giver);
  return copy;
}

const reported = new Set<string>();
function report(effect: ActiveEffect.Implementation, problem: string): void {
  const message = `midi-qol | ${effect.name} (${effect.uuid}): ${ENTRIES_KEY} change ${problem}`;
  if (reported.has(message)) return;
  reported.add(message);
  console.warn(message);
}

/** The rules an effect's changes give */
export function effectGivenEntries(effect: ActiveEffect.Implementation): Entry[] {
  const list: Entry[] = [];
  for (const change of (foundry.utils.getProperty(effect, "system.changes") ?? []) as { key: string, value: unknown }[]) {
    if (change.key !== ENTRIES_KEY) continue;
    let value = change.value;
    if (typeof value === "string") {
      try { value = parseRuleText(value); }
      catch (err) { report(effect, `is not rule text: ${(err as Error).message}`); continue; }
    }
    for (const entry of Array.isArray(value) ? value : [value]) {
      if (!isEntry(entry)) { report(effect, "has a value that is not a rule (it needs an id and a do list)"); continue; }
      givers.set(entry, effect);
      list.push(entry);
    }
  }
  return list;
}

/** The document's prepared rules: its stored ones, then those its applying effects give */
export function prepareGivenEntries(document: Actor.Implementation | Item.Implementation, effects: Iterable<ActiveEffect.Implementation>): void {
  const given: Entry[] = [];
  for (const effect of effects) given.push(...effectGivenEntries(effect));
  const stored = foundry.utils.getProperty(document._source, ENTRIES_KEY);
  if (!given.length && foundry.utils.getProperty(document, ENTRIES_KEY) === stored) return;
  foundry.utils.setProperty(document, ENTRIES_KEY, [...(Array.isArray(stored) ? foundry.utils.deepClone(stored) : []), ...given]);
}
