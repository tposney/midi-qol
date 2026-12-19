import type { Workflow } from "../Workflow.js";
import { deprecation, RELEASES } from "./compatLine.js";

/*
 * How a use came about, as data (tags `use.cause` and `use.casts`, lib/tags.ts), set where uses are launched, never
 * per caller:
 * - "direct": its user chose it; "reaction": its user chose it as a reaction (workflowOptions.reactionTrigger);
 * - "triggered": another use launched it (a Then activity, an entry's `use`: workflowOptions.isTriggered);
 * - "chain": a chain's leap or arc (workflowOptions.chain: Chromatic Orb, Chain Lightning);
 * - "overTime": an effect's tick (workflowOptions.isOverTime);
 * - "area": an area's use on a creature in it (entering it, a turn there: workflowOptions.areaTargets).
 * Casting a spell (`use.casts`): a spell's use its user chose (direct or as a reaction) of an activity that spends a
 * slot (dnd5e's consumption.spellSlot: Moonbeam's move doesn't). Counterspell's condition reads it.
 */

export type UseCause = "direct" | "reaction" | "triggered" | "chain" | "overTime" | "area";

export function useCause(workflow: Workflow): UseCause {
  const options = (workflow.workflowOptions ?? {}) as { isTriggered?: boolean, isOverTime?: boolean, areaTargets?: boolean, chain?: unknown, reactionTrigger?: string };
  if (options.isOverTime) return "overTime";
  if (options.areaTargets) return "area";
  if (options.chain) return "chain";
  if (options.isTriggered) return "triggered";
  if (options.reactionTrigger) return "reaction";
  return "direct";
}

/** Whether the use is the casting of a spell */
export function isCasting(workflow: Workflow): boolean {
  // @ts-expect-error item.type includes dnd5e subtypes
  if (workflow.item?.type !== "spell") return false;
  if (!["direct", "reaction"].includes(useCause(workflow))) return false;
  return (workflow.activity as { consumption?: { spellSlot?: boolean } } | undefined)?.consumption?.spellSlot !== false;
}

/**
 * Whether its user chose a spell's slotless activity: an action the spell gives once cast (Detect Magic's Sense Magic,
 * Call Lightning's strike), not a casting. A slotless activity another use launched (an area's save, Ice Knife's
 * explosion) is part of a cast and is not this.
 */
export function isSpellFollowUp(workflow: Workflow): boolean {
  // @ts-expect-error item.type includes dnd5e subtypes
  if (workflow.item?.type !== "spell" || !["direct", "reaction"].includes(useCause(workflow))) return false;
  return (workflow.activity as { consumption?: { spellSlot?: boolean } } | undefined)?.consumption?.spellSlot === false;
}

/*
 * A quiet use (workflowOptions.quiet): automation launched it, so the user's other automation must not treat it as a
 * fresh use (no loops, no feature firing twice). What a quiet use leaves out is a profile, looked up in one table
 * (QUIET_PROFILES) by the option's value; every place that would call a macro or run a rule asks the table
 * (runsMacros, quietProfile), none decides for itself. To change what a profile leaves out, or add a profile, change
 * the table.
 *
 * The used item's own rules always run (they may be how it works), as do what midi asks as a contribution (cover, a
 * roll bonus), the targets' and other creatures' reactions and rules, and handlers and facts, which are told
 * (`quiet`). Formerly noOnUseMacro ("all") and onlyOnUseItemMacros ("others"): still read, deprecated.
 */

export interface QuietProfile {
  /** The use's onUse passes (`use.<pass>`) whose macros are not called */
  blocked: readonly string[];
  /** Whether the macros of the steps' passes (pre<Step> / post<Step>) are called */
  stepMacros: boolean;
  /** Whether the actor's onUse macros are among those called (false: the used item's only) */
  actorMacros: boolean;
  /** Whether the rules of the user's other items and effects answer the use's events (false: the used item's own only) */
  otherRules: boolean;
}

/** The passes noOnUseMacro has always left out. It never left out preTargeting, preItemRoll, preDamageRollConfig or preDamageApplication: add them here to change that */
const ALL_BLOCKED = ["templatePlaced", "preAttackRoll", "preAttackRollConfig", "preCheckHits", "postAttackRoll", "preDamageRoll", "postDamageRoll",
  "preSave", "postSave", "preActiveEffects", "postActiveEffects", "preTeleport", "postTeleport"] as const;

export const QUIET_PROFILES: Readonly<Record<string, QuietProfile>> = Object.freeze({
  "": { blocked: [], stepMacros: true, actorMacros: true, otherRules: true },
  others: { blocked: [], stepMacros: true, actorMacros: false, otherRules: false },
  all: { blocked: ALL_BLOCKED, stepMacros: false, actorMacros: true, otherRules: false }
});

/** A profile's name in QUIET_PROFILES ("others", "all"), or "" for a use that isn't quiet */
export type UseQuiet = string;

const OLD_QUIET = [["noOnUseMacro", "all"], ["onlyOnUseItemMacros", "others"]] as const;

type Quietable = Pick<Workflow, "workflowOptions">;

/** The use's quiet profile name: "" when it isn't quiet */
export function useQuiet(workflow: Quietable): UseQuiet {
  const options = (workflow.workflowOptions ?? {}) as { quiet?: unknown, noOnUseMacro?: boolean, onlyOnUseItemMacros?: boolean };
  if (typeof options.quiet === "string" && options.quiet && options.quiet in QUIET_PROFILES) return options.quiet;
  for (const [old, quiet] of OLD_QUIET) {
    if (options[old] !== true) continue;
    deprecation(`midi-qol | the use option ${old} is now quiet: "${quiet}" (workflowOptions.quiet)`, { since: RELEASES.first, until: RELEASES.usedHooks, once: true });
    return quiet;
  }
  return "";
}

export function quietProfile(workflow: Quietable): QuietProfile {
  const profile = QUIET_PROFILES[useQuiet(workflow)] ?? QUIET_PROFILES[""];
  // The two old options together: noOnUseMacro's passes, and the actor's macros out of the rest too
  const old = (workflow.workflowOptions ?? {}) as { quiet?: unknown, onlyOnUseItemMacros?: boolean };
  return old.quiet === undefined && old.onlyOnUseItemMacros === true && profile.actorMacros ? { ...profile, actorMacros: false } : profile;
}

/** Whether a pass's onUse macros are called for this use; `step`: a step's pass (pre<Step> / post<Step>) */
export function runsMacros(workflow: Quietable, pass: string, step = false): boolean {
  const profile = quietProfile(workflow);
  return step ? profile.stepMacros : !profile.blocked.includes(pass);
}

/** The target passes whose macros are not called, by the use option that says so */
export const TARGET_BLOCKED: Readonly<Record<string, readonly string[] | "all">> = Object.freeze({ noTargetOnUseMacro: "all" });

/** Whether the targets' onUse macros for a pass are called for this use (their points run either way) */
export function runsTargetMacros(workflow: Quietable, pass: string): boolean {
  const options = (workflow.workflowOptions ?? {}) as Record<string, unknown>;
  return !Object.entries(TARGET_BLOCKED).some(([option, passes]) => options[option] === true && (passes === "all" || passes.includes(pass)));
}

/** Whether a rule's holder belongs to the used item: the item, its activities or its own effects (uuids under the item's). An effect it applied: give its item's uuid (lib/entries/rules.ts itemOfEffect) */
export function belongsToItem(itemUuid: string | null | undefined, holderUuid: string | null | undefined): boolean {
  return !!itemUuid && !!holderUuid && (holderUuid === itemUuid || holderUuid.startsWith(`${itemUuid}.`));
}

/** A use in plain terms, the same on every client: who, what with, its ids, whether it is quiet. What a target's handler and a use fact are both given */
export interface UseInPlainTerms {
  /** The use's id: its card's uuid once the card exists */
  id?: string;
  /** Its key and every id it has had: what `about: { use }` is matched against */
  ids?: string[];
  actorUuid?: string;
  tokenUuid?: string;
  itemUuid?: string;
  activityUuid?: string;
  /** A quiet use: its profile ("others", "all"); absent when it isn't */
  quiet?: string;
}

export function describeUse(workflow: Workflow): UseInPlainTerms {
  const quiet = useQuiet(workflow);
  return {
    id: workflow.id, ids: workflow.ids,
    ...(workflow.actor?.uuid ? { actorUuid: workflow.actor.uuid } : {}), ...(workflow.tokenUuid ? { tokenUuid: workflow.tokenUuid } : {}),
    ...(workflow.item?.uuid ? { itemUuid: workflow.item.uuid } : {}), ...(workflow.activity?.uuid ? { activityUuid: workflow.activity.uuid } : {}),
    ...(quiet ? { quiet } : {})
  };
}

/** The roles of a use, read from wherever a subject keeps it in plain terms (a fact's payload, a target point's `use`) */
export function useRoles<S>(of: (subject: S) => UseInPlainTerms | undefined) {
  return {
    actor: (subject: S) => of(subject)?.actorUuid,
    token: (subject: S) => of(subject)?.tokenUuid,
    item: (subject: S) => of(subject)?.itemUuid,
    activity: (subject: S) => of(subject)?.activityUuid,
    // Every id it has had: a handler narrowed before its card existed still matches after
    use: (subject: S) => of(subject)?.ids ?? of(subject)?.id
  };
}
