import { deprecation, RELEASES } from "../lib/compatLine.js";

/*
 * The step hooks (`midi-qol.pre<Step>` / `midi-qol.post<Step>`, and their `midi-qol.premades.` form) are the old way
 * into a step: each is called by midi's handler on the step's point (`use.pre<Step>` / `use.post<Step>`), which is
 * what to use instead. They go in two releases: those an installed module was found using (2026-12-03 scan,
 * docs/Deprecations-2026-12-03.md) in 14.24.0, the others in 14.21.0. A warning is given only for a hook something
 * has listened to this session (the caller asks the hook registry with `in`: reading the entry is how midi's awaited
 * hooks are called, and is what the order tests record).
 */

export const STEP_HOOKS_SINCE = RELEASES.first;
export const STEP_HOOKS_UNUSED_UNTIL = RELEASES.unusedHooks;
export const STEP_HOOKS_USED_UNTIL = RELEASES.usedHooks;

const USED = new Set(["preStart", "postStart", "preValidateRoll", "prePreambleComplete", "preTemplatePlaced", "preAttackRollComplete",
  "postAttackRollComplete", "preDamageRollComplete", "preWaitForSaves", "preSavesComplete", "postSavesComplete", "preCompleted",
  "postCleanup", "preAbort"]);
// CAT 0.1.14's workflowHookNames (lib/constants.mjs) among them: CPR's passes run from these
const USED_PREMADES = new Set(["postNoAction", "postPreambleComplete", "postRollFinished", "postSavesComplete", "postTemplatePlaced",
  "postWaitForAttackRoll", "preDamageRollComplete", "postAttackRollComplete", "preUtilityRollComplete"]);

/** The release a step hook is removed in; `name` is `pre<Step>` / `post<Step>` */
export function stepHookUntil(name: string, premades = false): string {
  return (premades ? USED_PREMADES : USED).has(name) ? STEP_HOOKS_USED_UNTIL : STEP_HOOKS_UNUSED_UNTIL;
}

const warned = new Set<string>();

/** Called as a step's hooks are about to be: warns once per hook that something listens to (`suffixes`: the item, activity and use ids a hook may be narrowed to) */
export function warnStepHooks(name: string, suffixes: (string | null | undefined)[], listening: (hook: string) => boolean): void {
  for (const premades of [false, true]) {
    const hook = `midi-qol.${premades ? "premades." : ""}${name}`;
    if (warned.has(hook)) continue;
    if (!listening(hook) && !suffixes.some(suffix => suffix && listening(`${hook}.${suffix}`))) continue;
    warned.add(hook);
    deprecation(`midi-qol | the hook ${hook} is deprecated: register a handler on the point use.${name} (MidiQOL.interception.register)`,
      { since: STEP_HOOKS_SINCE, until: stepHookUntil(name, premades), once: true });
  }
}

/**
 * Where a use's attack, its damage and the use itself are done, by the pass of its point (`use.<pass>`): the hook
 * called there (deprecated: midi's handler on the point) and the fact raised after it. What replaces the hook like for
 * like is the point (waited for, the workflow in hand): most listeners do awaited work there. The fact is for those
 * that only observe.
 */
export const COMPLETIONS = Object.freeze({
  attackRollComplete: { hook: "midi-qol.AttackRollComplete", fact: "use.attackRolled" },
  damageRollComplete: { hook: "midi-qol.DamageRollComplete", fact: "use.damageRolled" },
  rollComplete: { hook: "midi-qol.RollComplete", fact: "use.completed" }
} as const);
export type CompletionPass = keyof typeof COMPLETIONS;

/** As warnStepHooks, for a completion place's hook: these go in 14.24.0 */
export function warnCompletionHook(pass: CompletionPass, suffixes: (string | null | undefined)[], listening: (hook: string) => boolean): void {
  const { hook, fact } = COMPLETIONS[pass];
  if (warned.has(hook)) return;
  if (!listening(hook) && !suffixes.some(suffix => suffix && listening(`${hook}.${suffix}`))) return;
  warned.add(hook);
  deprecation(`midi-qol | the hook ${hook} is deprecated: register a handler of the point use.${pass} (MidiQOL.interception.register), which is waited for and given the workflow as the hook was. Only to observe, without holding the use up, the fact ${fact} (MidiQOL.facts.register)`,
    { since: STEP_HOOKS_SINCE, until: STEP_HOOKS_USED_UNTIL, once: true });
}
