/*
 * The reaction triggers, in one table: what midi calls each where it asks (its type), what a reaction's condition
 * reads as `reaction` (its label), the prompt's flavour, the inline step run where it is asked (a use can insert,
 * replace or wrap it) and the rule event raised with it. The lists that used to be kept apart are read from here
 * (utils.ts reactionTypes, steps.ts REACTION_STEPS, responseEvents.ts, conditionVocabulary.ts). Pure.
 */

export interface ReactionTrigger {
  /** midi's name where it asks (askReactionsStep / doReactions) */
  type: string;
  /** What a reaction condition reads as `reaction` */
  label: string;
  /** Lang key of the prompt's flavour */
  prompt: string;
  /** The inline step's name after `midi-qol.reaction.` (asked inside a use, so the use's flow can change it) */
  step?: string;
  /** The rule event raised where it is asked */
  event?: string;
  /** Asked only of a creature with a reaction whose condition names the label (Workflow#askNamedReaction): no prompt, and no work, for the others */
  named?: boolean;
}

export const REACTION_TRIGGERS: readonly ReactionTrigger[] = Object.freeze([
  { type: "reaction", label: "isHit", prompt: "midi-qol.reactionFlavorHit", step: "hit", event: "hit" },
  { type: "reactiontargeted", label: "isTargeted", prompt: "midi-qol.reactionFlavorTargeted", named: true },
  { type: "reactionmissed", label: "isMissed", prompt: "midi-qol.reactionFlavorMiss", step: "missed", event: "missed" },
  // After the hit / missed reactions, for an attack that is a critical hit / a fumble. No rule event: the hit and missed events carry `critical` / `fumble`
  { type: "reactioncritical", label: "isCrit", prompt: "midi-qol.reactionFlavorCrit", named: true },
  { type: "reactionfumble", label: "isFumble", prompt: "midi-qol.reactionFlavorFumble", named: true },
  { type: "reactionheal", label: "isHealed", prompt: "midi-qol.reactionFlavorHeal", step: "healed", event: "healing" },
  { type: "reactiondamage", label: "isDamaged", prompt: "midi-qol.reactionFlavorDamage", step: "damaged", event: "damaging" },
  { type: "reactionpreattack", label: "preAttack", prompt: "midi-qol.reactionFlavorPreAttack", step: "preAttack" },
  { type: "reactionattacked", label: "isAttacked", prompt: "midi-qol.reactionFlavorAttacked", step: "attacked", event: "attacked" },
  { type: "reactionsave", label: "isSave", prompt: "midi-qol.reactionFlavorSave", step: "save", event: "saveRequested" },
  { type: "reactionsavefail", label: "isSaveFailure", prompt: "midi-qol.reactionFlavorSaveFail", step: "saveFail", event: "saveFailed" },
  { type: "reactionsavesuccess", label: "isSaveSuccess", prompt: "midi-qol.reactionFlavorSaveSuccess", step: "saveSuccess", event: "saveSucceeded" },
  // Asked outside a use (a creature moving): no use whose flow could change them
  { type: "reactionmoved", label: "isMoved", prompt: "midi-qol.reactionFlavorMoved" },
  { type: "reactionopportunity", label: "isOpportunity", prompt: "midi-qol.reactionFlavorOpportunity" },
  // A spell being cast near the reactor (Counterspell)
  { type: "reactioncast", label: "isCast", prompt: "midi-qol.reactionFlavorCast", step: "cast" }
]);

/** Old names for a trigger (reactionhit was a second name for a hit): still understood where a type is looked up */
const ALIASES: Readonly<Record<string, string>> = { reactionhit: "reaction" };

const byType = new Map(REACTION_TRIGGERS.map(trigger => [trigger.type, trigger]));
export const reactionTrigger = (type: string): ReactionTrigger | undefined => byType.get(ALIASES[type] ?? type);
/** What a reaction's condition reads as `reaction` for a type; a type midi doesn't know (a module's own) reads as itself */
export const reactionLabelOf = (type: string): string => reactionTrigger(type)?.label ?? type;

/** The order the inline steps are registered in (the flow lists and the surface keep it) */
const STEP_ORDER = ["reactionpreattack", "reactionattacked", "reaction", "reactionmissed", "reactiondamage", "reactionheal", "reactionsave", "reactionsavesuccess", "reactionsavefail", "reactioncast"];
// Every trigger with an inline step is in the order, and nothing else: a row added without its place would get no step
{
  const withStep = REACTION_TRIGGERS.filter(trigger => trigger.step).map(trigger => trigger.type);
  const missing = withStep.filter(type => !STEP_ORDER.includes(type)), extra = STEP_ORDER.filter(type => !withStep.includes(type));
  if (missing.length || extra.length) throw new Error(`midi-qol | reaction triggers: STEP_ORDER lacks ${missing.join(", ") || "nothing"} and has ${extra.join(", ") || "nothing"} that is not a trigger with a step`);
}
/** The labels a condition is offered, in the order the condition builder lists them */
const LABEL_ORDER = ["isHit", "isMissed", "isCrit", "isFumble", "isAttacked", "preAttack", "isTargeted", "isDamaged", "isHealed", "isSave", "isSaveFailure", "isSaveSuccess", "isMoved", "isOpportunity", "isCast"];

/** type → { prompt, triggerLabel } */
export const reactionTypeTable = (): Record<string, { prompt: string, triggerLabel: string }> =>
  Object.fromEntries(REACTION_TRIGGERS.map(t => [t.type, { prompt: t.prompt, triggerLabel: t.label }]));
/** type → inline step id */
export const reactionStepTable = (): Record<string, string> =>
  Object.fromEntries(STEP_ORDER.map(type => [type, `midi-qol.reaction.${byType.get(type)!.step}`]));
/** type → rule event */
export const reactionEventTable = (): Record<string, string> =>
  Object.fromEntries(REACTION_TRIGGERS.filter(t => t.event).map(t => [t.type, t.event as string]));
export const reactionLabels = (): string[] => [...LABEL_ORDER];

/** Labels that were spelled otherwise: still understood in a reaction's condition, with a warning */
export const DEPRECATED_REACTION_LABELS: Readonly<Record<string, string>> = Object.freeze({ isSaveFail: "isSaveFailure" });

/** A reaction condition with its old label spellings (as quoted strings) made current; `replaced`: the old ones it had */
export function currentReactionCondition(condition: string): { condition: string, replaced: string[] } {
  const replaced: string[] = [];
  let current = condition;
  for (const [old, now, quoted] of OLD_LABELS) {
    if (!current.includes(old)) continue;
    const rewritten = current.replace(quoted, `$1${now}$1`);
    if (rewritten === current) continue;
    replaced.push(old);
    current = rewritten;
  }
  return { condition: current, replaced };
}
const OLD_LABELS = Object.entries(DEPRECATED_REACTION_LABELS).map(([old, now]) => [old, now, new RegExp(`(["'\`])${old}\\1`, "g")] as const);
