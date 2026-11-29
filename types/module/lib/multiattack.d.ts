/** A reference in the text, before it is matched to the creature's items */
export type RawRef = 
/** `label`: the link's own text ("[[/item .id]]{beak}"), for notes shown to the GM */
{
    kind: "item";
    id?: string;
    activity?: string;
    name?: string;
    label?: string;
} | {
    kind: "spell";
    uuid?: string;
    name?: string;
} | {
    kind: "cast";
    via: RawRef;
    spell: RawRef;
    level?: number;
}
/** Any attack, or any melee / ranged one ("two melee attacks or two ranged attacks") */
 | {
    kind: "attack";
    range?: "melee" | "ranged";
};
/** How many: a number, as many as allowed (replace any), a formula (summons), or a rule in words (the Hydra's heads) */
export type Count = number | "any" | {
    formula: string;
} | {
    text: string;
};
export interface ParsedGroup {
    n: Count;
    refs: RawRef[];
}
export interface ParsedExtra {
    refs: RawRef[];
    ifAvailable?: boolean;
}
/** At most `max` of an option's attacks may be these (2014: "two attacks, only one of which can be a bite attack") */
export interface ParsedLimit {
    refs: RawRef[];
    max: number;
}
export interface ParsedOption {
    groups: ParsedGroup[];
    extra: ParsedExtra[];
    condition?: string;
    limits?: ParsedLimit[];
}
export interface ParsedReplace {
    n: number | "any";
    refs: RawRef[];
    of?: RawRef[];
}
export interface ParsedPlan {
    options: ParsedOption[];
    replace: ParsedReplace[];
    /** Sentences or parts of them that held references but weren't understood */
    unread: string[];
    /** Rules the plan doesn't enforce, shown to the GM (2014: "It can't make both attacks against the same target") */
    notes?: string[];
}
export interface ParseOptions {
    /** The creature's item names, to find attacks named without a link ("two Clockwork Blade attacks") */
    names?: string[];
}
interface Tokenized {
    text: string;
    refs: RawRef[];
    rolls: string[];
    notes: string[];
    limits: ParsedLimit[];
}
/** Links become tokens ⟦n⟧ (refs[n]), tags and entities go, paragraphs end sentences */
export declare function tokenize(html: string, { names }?: ParseOptions): Tokenized;
/** The plan in a Multiattack description, or null when nothing in it reads as one */
export declare function parseMultiattack(html: string, options?: ParseOptions): ParsedPlan | null;
export type PlanRef = string;
/** A shipped plan holds no text from the books: `true` marks a count rule, condition or notes to read from the creature's own description */
export interface PlanGroup {
    n: number | "any" | {
        formula: string;
    } | {
        text: string | true;
    };
    refs: PlanRef[];
}
export interface PlanOption {
    groups: PlanGroup[];
    extra: {
        refs: PlanRef[];
        ifAvailable?: boolean;
    }[];
    condition?: string | true;
    limits?: {
        refs: PlanRef[];
        max: number;
    }[];
}
export interface PlanReplace {
    n: number | "any";
    refs: PlanRef[];
    of?: PlanRef[];
}
export interface MultiattackPlan {
    options: PlanOption[];
    replace: PlanReplace[];
    notes?: string[] | true;
    /** References that matched none of the creature's items */
    unresolved?: string[];
}
/** One of an item's activities, as the resolver and binding need it */
export interface PlanActivity {
    id: string;
    type?: string;
    name?: string;
    /** A cast activity's spell uuid */
    spell?: string;
    /** Its activation type ("action", "bonus", "special"...) */
    activation?: string;
    /** midi's automation-only marker: triggered by another activity, never used on its own */
    automationOnly?: boolean;
}
/** One of the creature's items, as the resolver needs it */
export interface PlanItem {
    id: string;
    name: string;
    identifier?: string | null;
    activities?: PlanActivity[];
}
export interface PlanSources {
    items: PlanItem[];
    /** A spell's identifier and name from its uuid (a compendium index, or `fromUuidSync`) */
    spell?(uuid: string): {
        identifier?: string | null;
        name?: string;
    } | undefined;
}
/** dnd5e's identifier for a name (as `String#slugify({ strict: true })`) */
export declare function slug(name: string): string;
/** A reference to one activity: `<item identifier>.<activity id>` */
export declare const activityRef: (item: string, activity: string) => PlanRef;
/** The item and activity of an activity reference */
export declare function parseActivityRef(ref: PlanRef): {
    item: string;
    activity: string;
} | undefined;
/** An activity reference made an item reference again (a plan adopted from another creature, whose ids differ) */
export declare function unbindRef(ref: PlanRef): PlanRef;
/** An activity that can be one of a Multiattack's uses: it takes an action (dnd5e's default when none is stored) and isn't automation-only */
export declare const usable: (activity: PlanActivity) => boolean;
/** An activity a GM may pick for a plan (the editor; named with its item when its item has several): not "special", not automation-only */
export declare const selectable: (activity: PlanActivity) => boolean;
/**
 * The activities an item reference means: the item's usable attacks, else its usable activities (Spellcasting: its
 * casts); an item with none that take an action (the Roper's Reel, a bonus action its Multiattack uses), any not
 * "special" (never an Escape Check) or automation-only.
 */
export declare function itemActivities(item: PlanItem): PlanActivity[];
/**
 * The plan with each item reference made the activities it means on this creature (`itemActivities`), once, when the
 * plan is chosen for it: what's stored and shown then names exact activities (a cast by its spell: `<item>><spell>`). Activity, cast and any-attack/spell
 * references are kept; an item the creature lacks, or one with nothing usable, is kept as it is (reported missing).
 */
export declare function bindPlan(plan: MultiattackPlan, items: PlanItem[], spell?: PlanSources["spell"]): MultiattackPlan;
/** Every reference in a plan */
export declare function planRefs(plan: MultiattackPlan): PlanRef[];
/** The plan with every reference changed by `change` (duplicates in a list dropped) */
export declare function mapRefs(plan: MultiattackPlan, change: (ref: PlanRef) => PlanRef): MultiattackPlan;
export declare function resolvePlan(parsed: ParsedPlan, sources: PlanSources): MultiattackPlan;
export interface PlanFit {
    /** The option all the uses fit */
    option: number;
    /** Attacks still to make in it (its groups' remaining counts; Infinity when unbounded) */
    attacksLeft: number;
}
/** Where the uses fit, or null when they can't all be placed (`option`: only that one) */
export declare function fitUses(plan: MultiattackPlan, uses: string[][], { option, evaluate }?: {
    option?: number;
    evaluate?: (formula: string) => number;
}): PlanFit | null;
/** Which of the candidates can be used next (each `{ id, keys }`) */
export declare function nextUses<T extends {
    keys: string[];
}>(plan: MultiattackPlan, uses: string[][], candidates: T[], options?: {
    option?: number;
    evaluate?: (formula: string) => number;
}): T[];
export {};
