import type { Activity } from "../../globals.js";
import type { TokenDocumentSet } from "./tokenDocumentSet.js";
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
export type StoredAdded = AddedOptions & {
    id: string;
    activity: string;
    matches?: string[];
    saved?: string[];
    failed?: string[];
};
export declare class AddedActivity {
    #private;
    readonly id: string;
    readonly source: AddedSource;
    readonly resolve: () => Activity | null | undefined;
    /** Its name on the card */
    label: string | undefined;
    /** dnd5e's scaling its damage and effects are worked out at; the level it was cast at */
    scaling: number;
    level: number | undefined;
    critical: "never" | undefined;
    /** Its damage is added to the use's, or takes the place of the base activity's base damage part */
    mode: "add" | "replace";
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
    constructor(id: string, source: AddedSource, resolve: () => Activity | null | undefined);
    get activity(): Activity | undefined;
    /** Its name on the card, with the level a spell was cast at: Searing Smite (2nd Level) */
    get cardLabel(): string;
    /**
     * An activity added as the use runs
     * @param stored what the card keeps of it
     */
    static fromStored(stored: StoredAdded): AddedActivity;
    /** Whether it has a save or check of its own */
    get hasSave(): boolean;
    /** Whether its use condition lets it act on the target (no condition, or not worked out yet: yes) */
    appliesTo(token: Parameters<TokenDocumentSet["has"]>[0]): boolean;
}
/** The added activity a damage roll is of (rolls/damage.ts tags it); an untagged roll is the own other activity's */
export declare function addedIdOfRoll(roll: Roll): string;
/** The item's base damage part's roll (rolls/damage.ts tags it from dnd5e's roll config) */
export declare function isBaseDamageRoll(roll: Roll): boolean;
/** The added activity a damage entry is of */
export declare function addedIdOfDamage(damage: {
    midiAdded?: string;
    midiAmmunition?: boolean;
}): string;
