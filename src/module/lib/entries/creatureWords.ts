/*
 * The creatures a sentence names (who an entry is for, who an action goes to), each worded once:
 * midi-qol.Creature.<id>.label (in a list: "The effect's bearer"), .sentence ("the bearer") and, for whose use an
 * entry watches, .use ("a use by the bearer"). One form missing reads as the other.
 */

/** A use's creatures as a set are worded as the `use` action words them */
const USE_SETS = new Set(["hitTargets", "missedTargets", "failedSaves", "saveTargets"]);
const key = (id: string, form: string) => USE_SETS.has(id) ? `midi-qol.TriggeredActivityTargetOptions.${id}` : `midi-qol.Creature.${id}.${form}`;
const has = (id: string, form: string) => !!game.i18n?.has(key(id, form));
const word = (id: string, form: string, data: Record<string, unknown> = {}) => game.i18n?.format(key(id, form), data as Record<string, string>) ?? id;

/** Whether the creature has words at all (else it is an entry's own choice of targets) */
export function knownCreature(id: string): boolean {
  return has(id, "sentence") || has(id, "label");
}

export function creatureLabel(id: string, data: Record<string, unknown> = {}): string {
  return has(id, "label") ? word(id, "label", data) : has(id, "sentence") ? word(id, "sentence", data) : id;
}

export function creatureSentence(id: string, data: Record<string, unknown> = {}): string {
  return has(id, "sentence") ? word(id, "sentence", data) : has(id, "label") ? word(id, "label", data) : id;
}

/** Another form of its words: "use" (a use by it), "useActivity", "reach", "feet", "named" */
export function creatureForm(id: string, form: string, data: Record<string, unknown> = {}): string {
  return has(id, form) ? word(id, form, data) : creatureSentence(id, data);
}
