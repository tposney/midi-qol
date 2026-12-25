import type { EntryAction } from "./types.js";

/** What an action rolled, which names its branches */
export type Rolled = "save" | "check" | "attack";

/** The branch run on a success and the one run on a failure, per roll; an action that rolls nothing has then / else */
const ROLLED: Record<Rolled, readonly [string, string]> = { save: ["ifSaved", "ifFailed"], check: ["ifPassed", "ifFailed"], attack: ["ifHit", "ifMissed"] };
const PLAIN: readonly [string, string] = ["then", "else"];
/** The actions that roll: a use's activity decides which of its pairs its result picks */
const ROLLS: Record<string, readonly Rolled[]> = { save: ["save"], check: ["check"], use: ["save", "check", "attack"] };

/** Every key that holds a branch */
export const BRANCH_KEYS: readonly string[] = [...new Set([...PLAIN, ...Object.values(ROLLED).flat()])];

/** The branch keys an action of a type takes (every branch key with no type) */
export function branchKeys(type?: string): string[] {
  if (type === undefined) return [...BRANCH_KEYS];
  const rolls = ROLLS[type];
  return rolls ? [...new Set(rolls.flatMap(rolled => ROLLED[rolled]))] : [...PLAIN];
}

/** An action's branches that are lists, by key */
export function branchesOf(action: unknown): [string, EntryAction[]][] {
  if (!action || typeof action !== "object") return [];
  return BRANCH_KEYS.flatMap((key): [string, EntryAction[]][] => {
    const list = (action as Record<string, unknown>)[key];
    return Array.isArray(list) ? [[key, list as EntryAction[]]] : [];
  });
}

/** The branch a result picks: of the pair its roll names (the action's own roll when the result names none) */
export function branchFor(action: EntryAction, key: string | undefined, result: { success?: boolean, rolled?: Rolled, hit?: boolean } | void): EntryAction[] | undefined {
  if (!result) return undefined;
  const own = key ? ROLLS[key] : undefined;
  const named = result.rolled ?? (own?.length === 1 ? own[0] : undefined);
  // An attack that also had a save: by the hit, when the action has no branch for the save
  const byHit = result.hit !== undefined && named !== "attack" && !(named ? ROLLED[named] : PLAIN).some(k => Array.isArray(action[k]));
  const rolled = byHit ? "attack" : named;
  const success = byHit ? result.hit : result.success;
  if (success === undefined) return undefined;
  const list = action[(rolled ? ROLLED[rolled] : PLAIN)[success ? 0 : 1]];
  return Array.isArray(list) && list.length ? list as EntryAction[] : undefined;
}
