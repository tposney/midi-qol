import { MODULE_ID } from "../../midi-qol.js";
import type { Activity } from "../../globals.js";
import type { TokenDocumentSet } from "./tokenDocumentSet.js";

/*
 * Added activities: activities added to a use of another (the base activity), on that use's card. Each brings its own
 * damage (rolled in the use's other damage, tagged with it), use condition, save and effects. The use's added
 * activities, in order: the item's own other activity ("own"), the loaded ammunition's activity ("ammunition"), then
 * those added as the use runs (a bonus of kind `activity` taken when it hits, `workflow.addActivity`). Its state is the use's (the workflow holds it); its activity is looked up each
 * time, as a use's activities are prepared again while it runs.
 * Not dnd5e's riders (what an enchantment adds to the item it enchants), nor the bonus kind `custom`.
 * Plan: docs/OtherActivities-2026-12-12.md.
 */

export type AddedSource = "own" | "ammunition" | "bonus";

/** What an activity added as the use runs is added with (Workflow#addActivity); kept on the use's card */
export interface AddedOptions {
  /** Its name on the card; none: its item's name */
  label?: string;
  /** A spell: the level it is cast at (its damage and effects scale from its own level) */
  level?: number;
  /** dnd5e's scaling, when not a spell's level */
  scaling?: number;
  mode?: "add" | "replace";
  /** "never": its damage is not doubled by the use's critical */
  critical?: "never";
  /** A spell cast by being added: its concentration starts */
  cast?: boolean;
}

/** An added activity as the card keeps it */
export type StoredAdded = AddedOptions & { id: string, activity: string, matches?: string[], saved?: string[], failed?: string[] };

type Scalable = Activity & { id: string, item: Item.Implementation & { system: { level?: number, activities: { get(id: string): Activity | undefined } } } };

export class AddedActivity {
  /** Its name on the card */
  label: string | undefined;
  /** dnd5e's scaling its damage and effects are worked out at; the level it was cast at */
  scaling = 0;
  level: number | undefined;
  critical: "never" | undefined;
  /** Its activity at its scaling: one copy for as long as the activity it is of stays the same object */
  #scaled: { of: Activity, activity: Activity } | undefined;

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
   * Its own save's results, when the use's one save was another's (Workflow#rollAddedSaves): who saved and who failed.
   * Undefined: it has no save, or its save is the use's
   */
  saves: TokenDocumentSet | undefined;
  failedSaves: TokenDocumentSet | undefined;

  /**
   * @param id its id within the use: "own", "ammunition", "added:<activity uuid>"
   * @param source where it comes from
   * @param resolve its activity now (none: the use has no such added activity)
   */
  constructor(readonly id: string, readonly source: AddedSource, readonly resolve: () => Activity | null | undefined) {}

  get activity(): Activity | undefined {
    const activity = this.resolve() ?? undefined;
    if (!activity || !this.scaling) return activity;
    if (this.#scaled?.of !== activity) {
      const item = (activity as Scalable).item.clone({ flags: { dnd5e: { scaling: this.scaling } } }, { keepId: true }) as Scalable["item"];
      this.#scaled = { of: activity, activity: item.system.activities.get((activity as Scalable).id) ?? activity };
    }
    return this.#scaled.activity;
  }

  /** Its name on the card, with the level a spell was cast at: Searing Smite (2nd Level) */
  get cardLabel(): string {
    const levelName = this.level === undefined ? undefined : (CONFIG as { DND5E?: { spellLevels?: Record<number, string> } }).DND5E?.spellLevels?.[this.level];
    return `${this.label ?? this.activity?.item?.name ?? ""}${levelName ? ` (${game.i18n?.localize(levelName) ?? levelName})` : ""}`;
  }

  /**
   * An activity added as the use runs
   * @param stored what the card keeps of it
   */
  static fromStored(stored: StoredAdded): AddedActivity {
    const added = new AddedActivity(stored.id, "bonus", () => fromUuidSync(stored.activity) as Activity | null);
    const item = (fromUuidSync(stored.activity) as Scalable | null)?.item;
    added.label = stored.label ?? item?.name;
    added.level = stored.level;
    added.scaling = stored.scaling ?? (stored.level !== undefined ? Math.max(0, stored.level - (Number(item?.system.level) || 0)) : 0);
    added.mode = stored.mode ?? "add";
    added.critical = stored.critical;
    return added;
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

/** The item's base damage part's roll (rolls/damage.ts tags it from dnd5e's roll config) */
export function isBaseDamageRoll(roll: Roll): boolean {
  return !!foundry.utils.getProperty(roll, `options.${MODULE_ID}.base`);
}

/** The added activity a damage entry is of */
export function addedIdOfDamage(damage: { midiAdded?: string, midiAmmunition?: boolean }): string {
  return damage.midiAdded ?? (damage.midiAmmunition ? "ammunition" : "own");
}
