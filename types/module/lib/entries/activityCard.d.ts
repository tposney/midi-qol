import type { Entry, EntryAction } from "./types.js";
import type { EffectChange, TargetPresetDef } from "./editorServices.js";
export type ActivityBranch = "hit" | "missed" | "saveFailed" | "saveSucceeded" | "each";
export declare const BRANCH_EVENT: Record<ActivityBranch, string>;
export declare const branchEntryId: (branch: ActivityBranch) => string;
/** A branch's own entry: the id and event the editor gives it, and nothing it can't show inside the branch */
export declare function isBranchEntry(entry: Entry): ActivityBranch | undefined;
/** The parts of an activity a card shows, as stored (the activity's _source) */
export interface ActivityData {
    type: string;
    save?: {
        ability?: string[];
        dc?: {
            calculation?: string;
            formula?: string;
        };
    };
    attack?: {
        type?: {
            value?: string;
            classification?: string;
        };
    };
    check?: {
        ability?: string;
        associated?: string[];
        dc?: {
            calculation?: string;
            formula?: string;
        };
    };
    damage?: {
        onSave?: string;
        includeBase?: boolean;
        parts?: DamagePart[];
    };
    healing?: DamagePart;
    effects?: {
        _id: string;
        onSave?: boolean;
    }[];
    /** summon / transform: who or what */
    profiles?: {
        name?: string;
        uuid?: string | null;
        count?: string;
        types?: string[];
    }[];
    /** cast: the spell */
    spell?: {
        uuid?: string | null;
        level?: number | null;
    };
    /** enchant: what can be enchanted */
    restrictions?: {
        type?: string;
    };
    /** forward: the activity used */
    activity?: {
        id?: string;
    };
    /** The item's spell level (0: a cantrip), when it is a spell: how its damage scales */
    spellLevel?: number;
    /** midi's region rules for the area it makes */
    regionBehavior?: {
        enabled?: boolean;
        attachToken?: string;
        dispositionFilter?: number;
        oncePerTurn?: boolean;
        rules?: {
            trigger: string;
            action: string;
            targetId: string;
        }[];
    };
    /** dnd5e's region behaviours (an effect applied while inside) */
    behaviors?: {
        type: string;
        config?: {
            effects?: string[];
        };
    }[];
    /** The area it makes, worded ("15 ft emanation"), when it makes one */
    areaLabel?: string;
    /** Its targeting as dnd5e resolves it (the editor fills it from the prepared activity) */
    targeting?: Targeting;
    /** A weapon's damage the attack adds (includeBase): one-handed, and two-handed when versatile (with its stored data) */
    weapon?: {
        base: DamagePart;
        versatile?: DamagePart;
        versatileSource?: DamagePart;
    };
    /** Registered targeting presets to read it with */
    targetPresets?: readonly TargetPresetDef[];
    /** midi's properties (as stored): the card reads and writes its Trigger Activity */
    midiProperties?: TriggerProps & {
        enchantItem?: string;
    };
}
/** Trigger Activity's stored fields (the activity's midiProperties) */
export interface TriggerProps {
    triggeredActivityId?: string;
    triggeredActivityTargets?: string;
    triggeredActivityRollAs?: string;
    triggeredActivityConditionText?: string;
    triggeredActivityConsume?: boolean;
    triggeredActivityConfigure?: boolean;
    triggeredActivityNearWithin?: number;
    triggeredActivityNearMax?: string;
    triggeredActivityNearDisposition?: string;
    triggeredActivityChainLimit?: string;
}
/** The Then line's edits (Trigger Activity): "none" for activity removes the trigger */
export interface TriggerEdits {
    activity: string;
    to?: string;
    rollAs?: string;
    condition?: string;
    within?: number;
    max?: string;
    disposition?: string;
    chain?: string;
    consume?: boolean;
    configure?: boolean;
}
export declare const TRIGGER_TARGETS: readonly ["targets", "hitTargets", "missedTargets", "failedSaves", "saveTargets", "self", "near", "retarget"];
export declare const TRIGGER_ROLL_AS: readonly ["self", "firstTarget", "firstHitTarget", "firstMissedTarget", "firstSaveTarget", "firstFailedSaveTarget"];
export declare const TRIGGER_DISPOSITIONS: readonly ["any", "enemy", "ally"];
/** The words for which creatures (the Targets line's, plural): enemies, allies, else creatures */
export declare const nearWhoKey: (disposition: unknown) => string;
/** Whether the activity triggers another */
export declare const hasTrigger: (props: TriggerProps | undefined) => boolean;
/** The Then line: "Then use Leap on up to 2 enemies within 30 ft of the target, if …"; undefined without a trigger */
export declare function triggerText(props: TriggerProps | undefined, t: CardText): string | undefined;
/** The midiProperties paths the Then line's edits change (only what changed) */
export declare function triggerUpdate(props: TriggerProps | undefined, edits: TriggerEdits): Record<string, unknown>;
/** What the area an activity makes does: midi's rules, dnd5e's effects while inside */
export interface CardRegion {
    text: string;
    rules: string[];
}
export interface DamagePart {
    number?: number | null;
    denomination?: number | null;
    bonus?: string;
    types?: string[];
    custom?: {
        enabled?: boolean;
        formula?: string;
    };
    scaling?: {
        mode?: string;
        number?: number | null;
        formula?: string;
    };
}
/** A part's formula as dnd5e writes it (its custom formula, else NdX + bonus) */
export declare function partFormula(part: DamagePart): string;
/** A part given a formula: kept as dice when it is plain NdX (+ a number), else a custom formula */
export declare function partWithFormula(part: DamagePart, formula: string): DamagePart;
export type BuiltInKind = "save" | "attack" | "check" | "damage" | "healing" | "effect" | "half" | "none";
/** One thing the activity does by itself; `field`: the card field that edits it */
export interface BuiltInPart {
    kind: BuiltInKind;
    text: string;
    field?: string;
}
export interface CardBranch {
    branch: ActivityBranch;
    builtIn: BuiltInPart[];
}
export interface ActivityCardModel {
    when: BuiltInPart[];
    branches: CardBranch[];
    region?: CardRegion;
    targeting?: BuiltInPart;
    then?: BuiltInPart;
}
export interface CardText {
    ability(id: string): string;
    damageType(id: string): string;
    effectName(id: string): string;
    /** A document's name by uuid (a compendium's index), undefined when unknown */
    documentName(uuid: string): string | undefined;
    /** One of the item's activities by id */
    activityName(id: string): string | undefined;
    /** An item type's or creature type's label */
    typeLabel(kind: "item" | "creature", id: string): string;
    /** A wording (`Activity.Type.<type>` falls back to `Activity.Used` when there is none) */
    say(key: string, data?: Record<string, string>): string;
    /** A condition in words where midi knows it, else as written (absent: as written) */
    condition?(expression: string): string;
    /** An item of the owner's by identifier or name: its name (absent or unowned: undefined) */
    ownItemName?(key: string): string | undefined;
}
/** The weapon's damage edits: one-handed formula and types, versatile (and its two-handed formula and types) */
export interface WeaponEdits {
    formula?: string;
    types?: string[];
    versatile?: boolean;
    versatileFormula?: string;
    versatileTypes?: string[];
}
/** The weapon's update for the edits (only what changed): system.damage.base / versatile, the versatile property */
export declare function editedWeapon(weapon: NonNullable<ActivityData["weapon"]>, edits: WeaponEdits | undefined): NonNullable<ActivityData["weapon"]>;
export declare function weaponUpdate(weapon: NonNullable<ActivityData["weapon"]>, edits: WeaponEdits, properties: readonly string[]): Record<string, unknown>;
/** The area's rules, grouped by what they do: "an enemy that enters it or ends its turn in it: uses Spirit Guardians Save" */
export declare function cardRegion(data: ActivityData, t: CardText): CardRegion | undefined;
/** The area's wording: what it is, each group of rules, rules no group describes, dnd5e's own effects while inside */
export declare function areaView(data: ActivityData, t: CardText): {
    text: string;
    groups: string[];
    other: string[];
    dnd5e: string[];
} | undefined;
/** What the activity does by itself, by branch */
export declare function activityCard(data: ActivityData, t: CardText): ActivityCardModel;
/** The card's fields for an activity: what can be edited here */
export interface CardEdits {
    /** Another roll for the activity: converted on save (same id) */
    convertTo?: RollKind;
    /** The targeting chip's edits */
    target?: TargetEdits;
    /** Effects added in the sentence view (created on the item when saved) */
    newEffects?: NewEffect[];
    /** Effects taken off the activity (left on the item) */
    removeEffects?: string[];
    /** The area's edits: whether it acts, what it is attached to, who, once per turn, its groups of rules */
    area?: AreaEdits;
    /** Activation, duration, concentration, uses (the basics chip) */
    basics?: Partial<Basics>;
    /** The weapon's damage (an attack adding it) */
    weapon?: WeaponEdits;
    /** Whether the attack adds the weapon's damage */
    includeBase?: boolean;
    /** The Then line (Trigger Activity) */
    trigger?: TriggerEdits;
    /** Registered basics fields' values (basicsFields service), by field id */
    basicsExtra?: Record<string, unknown>;
    attackType?: string;
    attackClass?: string;
    saveAbility?: string[];
    checkAbility?: string;
    dcCalculation?: string;
    dcFormula?: string;
    onSave?: string;
    /** A part's formula and its damage types (several: the roller chooses one, as dnd5e's sheet sets them) */
    parts?: {
        formula: string;
        types: string[];
        scaling?: {
            mode: string;
            number: number | null;
        };
    }[];
    healing?: {
        formula: string;
        types: string[];
    };
    effectsOnSave?: Record<string, boolean>;
}
/** The activity update for the card's edits (paths relative to the activity), only what changed */
export declare function activityUpdate(data: ActivityData, edits: CardEdits): Record<string, unknown>;
export type RollKind = "attack" | "save" | "check" | "damage" | "heal" | "utility";
export declare const ROLL_KINDS: readonly RollKind[];
/** The branches each roll has */
export declare function branchesOf(type: string): ActivityBranch[];
/** Where a branch's actions go when the roll changes: a failure is a hit, a success a miss; "each" the main one */
export declare function branchFor(from: ActivityBranch, to: string): ActivityBranch | undefined;
/** An activity's data as another roll: what the types share kept, the new roll's defaults filled */
export declare function convertActivity(source: Record<string, unknown>, to: RollKind, options: {
    spell: boolean;
}): Record<string, unknown>;
/** A branch's own entry, moved to the branch it matches in a roll of `to` (anything else unchanged) */
export declare function moveBranchEntry(entry: Entry, to: string): Entry;
/** An activity's targeting as dnd5e resolves it (its own, else its item's) */
export interface Targeting {
    affectsType?: string;
    count?: string | number | null;
    templateType?: string;
    size?: string | number | null;
    width?: string | number | null;
    rangeUnits?: string;
    rangeValue?: string | number | null;
    /** Only creatures the user can see (midi's targetMustBeSeen; checked for single targets, not areas) */
    mustSee?: boolean;
    /** midi's target condition (midiProperties.targetCondition): which creatures it may target */
    condition?: string;
}
/** The presets "a creature you can see" applies to (midi checks sight for chosen targets, not for areas) */
export declare const SEEN_PRESETS: string[];
/** midi's presets, or a registered one's id (targetPresets service) */
export type TargetPreset = "self" | "touch" | "one" | "several" | "point" | "fromYou" | "emanation" | "custom" | (string & {});
export declare const TARGET_PRESETS: readonly TargetPreset[];
export declare const POINT_SHAPES: string[];
export declare const FROM_YOU_SHAPES: string[];
/** The preset a targeting reads as; data no preset describes exactly is "custom" (never forced into one) */
/** midi's preset for the targeting, else the first registered one that recognises it, else custom */
export declare function targetPreset(t: Targeting, extra?: readonly TargetPresetDef[]): TargetPreset;
/** What the targeting says: "one creature within 60 ft", "a 20 ft sphere at a point within 150 ft" */
export declare function targetingText(tg: Targeting, t: CardText, extra?: readonly TargetPresetDef[]): string;
/** The edits the targeting chip makes */
export interface TargetEdits {
    preset?: TargetPreset;
    count?: number;
    range?: number;
    shape?: string;
    size?: number;
    width?: number;
    who?: string;
    see?: boolean;
    condition?: string;
}
/** The targeting after the chip's edits (a preset changed: its own defaults, kept from before where they fit) */
export declare function editedTargeting(current: Targeting, edits: TargetEdits | undefined, extra?: readonly TargetPresetDef[]): Targeting;
/** The update a targeting makes: on the item (a spell's activity that uses the spell's) or the activity (its own) */
export declare function targetingUpdate(tg: Targeting, onItem: boolean): Record<string, unknown>;
/** An effect added in the sentence view: a condition, an effect of the item, or a new one, for a branch */
export interface NewEffect {
    _id: string;
    /** The item's own effect it is (none: a new effect is made) */
    existing?: boolean;
    name: string;
    img?: string;
    statuses?: string[];
    /** Its changes (a common effect's) */
    changes?: readonly EffectChange[];
    duration?: {
        value: number;
        units: string;
    };
    /** Ends when the creature succeeds on the applying save at the end of each of its turns */
    repeatSave?: boolean;
    branch: ActivityBranch;
}
/** The branch dnd5e applies an activity's own effects in: a failed save, a hit, each target */
export declare function mainBranch(type: string): ActivityBranch;
/** The activity's effects list after the card's edits: removed ones off, main-branch additions on, on-save switches */
export declare function activityEffects(data: ActivityData, edits: CardEdits): {
    _id: string;
    onSave?: boolean;
}[];
/** The effect a new one is made as (an item effect, applied to the target, not to the item's owner) */
export declare function newEffectData(added: NewEffect): Record<string, unknown>;
/** A branch other than the main one applies an effect by an entry action (dnd5e's onSave means "also", not "only") */
export declare function effectAction(added: NewEffect): EntryAction;
export interface RegionRule {
    trigger: string;
    action: string;
    targetId: string;
}
/** "use": run an activity at these triggers; "whileIn": an effect applied on entering, removed on leaving */
export type AreaGroup = {
    kind: "use";
    targetId: string;
    triggers: string[];
} | {
    kind: "whileIn";
    targetId: string;
};
export declare const AREA_TRIGGERS: string[];
/** The rules as groups; rules no group describes are kept as they are */
export declare function areaGroups(rules: readonly RegionRule[]): {
    groups: AreaGroup[];
    other: RegionRule[];
};
/** The groups (and the rules kept as they were) written back as rules */
export declare function areaRules(groups: readonly AreaGroup[], other?: readonly RegionRule[]): RegionRule[];
/** A save activity the area runs, made for it: never offered on its own, never asking */
export declare function areaSaveActivity(id: string, name: string, spell: boolean): Record<string, unknown>;
/** The area chip's edits; groups as edited (a "new" target: a save activity made for the area when saved) */
export interface AreaEdits {
    enabled?: boolean;
    attach?: string;
    who?: number;
    oncePerTurn?: boolean;
    groups?: AreaGroup[];
    other?: RegionRule[];
}
/** The activity's region behaviour after the area's edits */
export declare function editedRegion(rb: ActivityData["regionBehavior"], edits: AreaEdits | undefined): NonNullable<ActivityData["regionBehavior"]>;
export interface Basics {
    activation: string;
    activationValue: number | null;
    durationValue: string;
    durationUnits: string;
    concentration: boolean;
    /** "" no limit, "recharge", or a dnd5e use period (lr, sr, day...) */
    usesPeriod: string;
    usesMax: string;
    recharge: string;
}
/** Where each is kept: a spell's activity without its own reads the spell's; uses the item's when those are consumed */
export interface BasicsWhere {
    activationOnItem: boolean;
    durationOnItem: boolean;
    usesOnItem: boolean;
    /** The spell's properties (concentration is one) */
    itemProperties?: readonly string[];
    /** The activity's consumption targets (an activity given uses consumes them) */
    consumption?: readonly {
        type: string;
    }[];
}
/** The updates for the edited basics, only the groups that changed: { activity paths, item paths } */
export declare function basicsUpdate(current: Basics, edited: Basics, where: BasicsWhere): {
    activity: Record<string, unknown>;
    item: Record<string, unknown>;
};
export declare const NEW_KINDS: readonly ["attack", "save", "damage", "healing", "self", "area"];
export type NewKind = typeof NEW_KINDS[number];
/** The activity (and the effect it applies, for "an effect on yourself") a kind starts as; a spell's uses spell DC and attacks */
export declare function newActivityData(kind: NewKind, ids: {
    activity: string;
    effect: string;
    save: string;
}, item: {
    name: string;
    spell: boolean;
    img?: string;
}): {
    activities: Record<string, unknown>[];
    effects: Record<string, unknown>[];
};
export interface OnUseRow {
    macroName: string;
    option: string;
}
export declare function parseOnUse(value: unknown): OnUseRow[];
export declare function onUseString(rows: readonly OnUseRow[]): string;
