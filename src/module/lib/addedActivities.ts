import { MODULE_ID } from "../../midi-qol.js";
import type { Activity } from "../../globals.js";
import type { TokenDocumentSet } from "./tokenDocumentSet.js";

/*
 * Added activities: activities added to a use of another (the base activity), on that use's card. Each brings its own
 * damage (rolled in the use's other damage, tagged with it), use condition, save and effects. The use's added
 * activities, in order: the item's own other activity ("own"), the loaded ammunition's activity ("ammunition"); later
 * those a bonus adds when the use hits. Its state is the use's (the workflow holds it); its activity is looked up each
 * time, as a use's activities are prepared again while it runs.
 * Not dnd5e's riders (what an enchantment adds to the item it enchants), nor the bonus kind `custom`.
 * Plan: docs/OtherActivities-2026-12-12.md.
 */

export type AddedSource = "own" | "ammunition" | "bonus";

export class AddedActivity {
  /** Its damage is added to the use's, or takes the place of the base activity's base damage part */
  mode: "add" | "replace" = "add";
  /** The targets its use condition matches: the ones it does anything to */
  damageMatches: TokenDocumentSet | undefined;
  /** The targets its effect condition matches, and fails */
  activationMatches: TokenDocumentSet | undefined;
  activationFails: TokenDocumentSet | undefined;
  /** Who gets its effects, and its on-save effects */
  effectTargets: TokenDocumentSet | undefined;
  effectTargetsOnSave: TokenDocumentSet | undefined;

  /**
   * @param id its id within the use: "own", "ammunition"
   * @param source where it comes from
   * @param resolve its activity now (none: the use has no such added activity)
   */
  constructor(readonly id: string, readonly source: AddedSource, readonly resolve: () => Activity | null | undefined) {}

  get activity(): Activity | undefined {
    return this.resolve() ?? undefined;
  }

  /** Whether it has a save or check of its own */
  get hasSave(): boolean {
    const activity = this.activity;
    return !!(activity?.save || activity?.check);
  }

  /** Whether its use condition lets it act on the target (no condition, or not worked out yet: yes) */
  appliesTo(token: Parameters<TokenDocumentSet["has"]>[0]): boolean {
    return this.damageMatches?.has(token) ?? true;
  }
}

/** The added activity a damage roll is of (rolls/damage.ts tags it); an untagged roll is the own other activity's */
export function addedIdOfRoll(roll: Roll): string {
  const tag = foundry.utils.getProperty(roll, `options.${MODULE_ID}.added`);
  if (typeof tag === "string") return tag;
  return foundry.utils.getProperty(roll, `options.${MODULE_ID}.ammunition`) ? "ammunition" : "own";
}

/** The added activity a damage entry is of */
export function addedIdOfDamage(damage: { midiAdded?: string, midiAmmunition?: boolean }): string {
  return damage.midiAdded ?? (damage.midiAmmunition ? "ammunition" : "own");
}
