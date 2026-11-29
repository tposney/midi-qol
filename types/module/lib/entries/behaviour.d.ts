import type { Entry, EntryAction } from "./types.js";
/** An activity as the model reads it (from the stored item: `behaviourItem`) */
export interface BehaviourActivity {
    id: string;
    type: string;
    name?: string;
    identifier?: string;
    /** The identifier set on it (not one made from its name) */
    explicitIdentifier?: string;
    /** dnd5e's activation type: action, bonus, reaction, legendary, special... */
    activation?: string;
    /** What a reaction answers (its use condition) */
    condition?: string;
    automationOnly?: boolean;
    /** Then: the activity it triggers */
    then?: string;
    /** The other activity rolled with it */
    other?: string;
    /** forward: the activity it uses */
    forward?: string;
    /** Its area's rules that use an activity: on entering, a turn there... */
    areaRules?: {
        trigger: string;
        activity: string;
    }[];
    /** A barrier's side: the activity used on those near it */
    side?: string;
    /** Ids of the item's effects it applies */
    applies?: string[];
    /** enchant: activities its enchantment gives the enchanted item (dnd5e's riders) */
    riders?: string[];
    /** Whether it may be rolled as another activity's other activity; `other` unset on an attack: midi pairs one by itself */
    otherCompatible?: boolean;
    otherUnset?: boolean;
    /** Its own macro's code */
    macro?: string;
    entries?: Entry[];
}
export interface BehaviourEffect {
    id: string;
    name: string;
    /** On the item's owner while they have the item */
    transfer?: boolean;
    type?: string;
    entries?: Entry[];
    /** Activities its over-time changes use (ActivityOverTime) */
    overTime?: string[];
    /** midi's optional bonuses among its changes (flags.midi-qol.optional.NAME.*), one per name */
    optionalBonuses?: OptionalBonus[];
    /** Whether it has OverTime changes of its own (a roll or damage each turn, not an activity) */
    hasOverTime?: boolean;
    /** Its changes run a macro (macro.*, an onUse macro) */
    runsMacro?: boolean;
}
/** One roll an optional bonus applies to: `attack.all`, `save.fail.dex`, `acOnHit`... */
export interface OptionalBonusRoll {
    selector: string;
    /** attack, damage, save, check, skill, ac, acOnHit, acOnAttack... */
    roll: string;
    /** Only after the roll failed or succeeded (`save.fail.all`) */
    outcome?: "fail" | "success";
    /** Which of them: all, an action type (mwak), an ability or a skill */
    which?: string;
    /** What it adds or does: a formula, `reroll`, `reroll-kh`, `success`... */
    value: string;
}
/** An effect's optional bonus (flags.midi-qol.optional.NAME.*): its changes read as one bonus */
export interface OptionalBonus {
    name: string;
    label?: string;
    /** How often: a number, `every`, `reaction`, `turn`, `ItemUses.<item>`, a resource path... */
    count?: string;
    countAlt?: string;
    /** Offered only if this holds */
    condition?: string;
    /** Taken without asking if this holds */
    force?: string;
    criticalDamage?: boolean;
    macro?: string;
    rolls: OptionalBonusRoll[];
}
export interface BehaviourItem {
    name: string;
    type?: string;
    activities: BehaviourActivity[];
    effects: BehaviourEffect[];
    /** The item's own entries, and a rule's or overlay's for it */
    entries?: Entry[];
    /** The item's macro's code */
    macro?: string;
    /** It runs macros by name (onUse macros), or a module's code automates it: something unseen may use its activities */
    unseen?: boolean;
    /** Ammunition: the weapon firing it uses its activities */
    ammunition?: boolean;
}
export type RowKind = "step" | "reaction" | "trigger" | "option" | "bonus" | "statement" | "button";
export type Watch = "owner" | "bearer" | "origin" | "near" | "this";
export type LaunchVia = "then" | "other" | "forward" | "area" | "side" | "entry" | "overTime" | "rider" | "macro";
export interface RowSource {
    home: "item" | "activity" | "effect";
    homeId?: string;
    entryId: string;
}
/** One entry, placed */
export interface Row {
    source: RowSource;
    entry: Entry;
    kind: RowKind;
    /** A use's step it acts at (the first of its events that is one), in the order steps run */
    step?: string;
    /** Whom it watches: the owner's uses and what happens to them, an effect's bearer or caster, creatures near */
    watch: Watch;
    /** It replaces an outcome (damage changed or sent elsewhere, the attack retargeted, the use failed): "instead" */
    replaces: boolean;
    /** Activities its actions use */
    launches: Launch[];
}
/** An activity used by something: nested when only automation uses it, else a link to its own block */
export interface Launch {
    via: LaunchVia;
    activityId: string;
    /** Area rules: when (entry, turnEnd...) */
    when?: string;
    /** Its block, when nested here (absent: a link to a chosen activity's own block, or `repeat`: nested elsewhere already) */
    use?: UseNode;
    repeat?: boolean;
    /** No activity of the item matches the reference */
    missing?: boolean;
    /** Paired by midi itself (an attack with no other activity set, one candidate), by the world's default */
    auto?: boolean;
}
export interface UseNode {
    activityId: string;
    /** What is added at its steps, in step order */
    steps: Row[];
    /** What it launches itself: Then, the other activity, a forward, its area's rules, a barrier's side */
    launches: Launch[];
    /** Ids of the effects it applies */
    applies: string[];
}
export interface ReactionNode {
    /** A reaction activity: its trigger is its condition, its response its use */
    use?: UseNode;
    /** An entry offered as a reaction */
    row?: Row;
}
export interface EffectNode {
    effectId: string;
    /** Activities that apply it */
    appliedBy: string[];
    rows: Row[];
    /** Activities its over-time changes use */
    launches: Launch[];
}
export interface BehaviourModel {
    uses: UseNode[];
    reactions: ReactionNode[];
    triggers: Row[];
    bonuses: Row[];
    effects: EffectNode[];
    always: Row[];
    anyUse: Row[];
    unreached: UseNode[];
    /** Activities the item's own macro names (it may use them) */
    macro: Launch[];
    /** The item or one of its activities has a macro, or code elsewhere automates it: it may use what nothing here is seen to */
    hasMacro: boolean;
    /** Ammunition: the weapon firing it uses its activities */
    ammunition: boolean;
}
/** A use's steps, in the order they run */
export declare const USE_STEPS: readonly ["use.configure", "use.targeted", "use.attack", "use.hit", "use.target.hit", "use.missed", "use.target.missed", "use.damageRoll", "use.damageRolled", "use.saves", "use.target.saveFailed", "use.target.saveSucceeded", "use.target.each", "use.effects", "use.end", "use.completed"];
/** An action's kind: its first key that isn't a qualifier */
export declare function actionKind(action: EntryAction): string | undefined;
/** The activities an entry's actions use: `use`, a save or check of an activity, and the activity that is its cost */
export declare function entryActivityRefs(entry: Entry): string[];
export declare function namedActivity(condition: string | undefined): {
    activity: string;
    rest?: string;
} | undefined;
/** What kind of row an entry is, and the step it acts at when it is a step of a use */
export declare function classify(entry: Entry, home: RowSource["home"]): {
    kind: RowKind;
    step?: string;
};
export declare function buildBehaviour(item: BehaviourItem): BehaviourModel;
type Stored = Record<string, unknown>;
/** An effect's optional bonuses from its changes, one per name, in the order first met */
export declare function optionalBonuses(changes: readonly {
    key?: string;
    value?: unknown;
}[]): OptionalBonus[];
/** The model's item from an item as stored (`item.toObject()`, or a pack's source); `extra`: a rule's or overlay's entries for the item */
export declare function behaviourItem(source: Stored, extra?: Entry[]): BehaviourItem;
export {};
