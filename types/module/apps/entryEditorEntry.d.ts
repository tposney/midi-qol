import { type ActionField } from "../lib/entries/engine.js";
import type { EntryAction } from "../lib/entries/types.js";
import { type FieldOption } from "./entryEditorFields.js";
import { type Draft, type EditorState } from "./entryEditorState.js";
/** The parsed action list, or undefined while its JSON doesn't parse */
export declare function actionsOf(draft: Draft): EntryAction[] | undefined;
/**
 * M32d step 2 (and the follow-up): each action as a card, its nested then / else actions (a save's or check's) as
 * cards under it, each card's path its place (`0`, `0_then_1`); an action without a schema is its own JSON
 */
/** The entry's own choice as parsed from its JSON: its key (the entry's id) and its name for the actions' For / To lists */
export declare function choiceOf(ed: EditorState, draft: Draft): {
    declaration: Record<string, unknown>;
    id: string;
    name: string;
} | undefined;
/** A choice of one of a dnd5e list: the list its options are of */
export declare const CHOICE_LISTS: Record<string, string>;
/** A choice's listed options as values (an option may be { value, label }) */
export declare const choiceValues: (options: unknown) => string[];
/** The choice's fields: what is chosen, its label, how many, how long it is kept */
export declare function choiceContext(ed: EditorState, draft: Draft): {
    has: boolean;
    kinds: {
        value: string;
        label: string;
        selected: boolean;
    }[];
    isConditions: boolean;
    listOptions: {
        value: string;
        label: string;
        selected: boolean;
    }[] | undefined;
    isOption: boolean;
    optionsText: string;
    from: string;
    label: string;
    min: {};
    max: {};
    keeps: {
        value: string;
        label: string;
        selected: boolean;
    }[];
};
/** A card's "which thing" selects are named by the thing's place in its schema's list; the one that adds a thing */
export declare const ASPECT_NEW = "new";
/** The optional fields shown though empty: chosen from an "Add an option" list, for the entry now in the pane */
export declare function revealedOf(ed: EditorState, draft: Draft | undefined): Set<string>;
/** The entry's own optional fields (how it is offered, its storage): each shown when in use or chosen; `add`: the others, to choose from */
export declare function paneOptions(ed: EditorState, draft: Draft): {
    shown: Record<string, boolean>;
    add: {
        value: string;
        label: string;
    }[];
};
export declare function actionCards(ed: EditorState, draft: Draft): object[] | undefined;
/** The choices of a field shown as a select; undefined for the others */
export declare function fieldOptions(ed: EditorState, field: ActionField): FieldOption[] | undefined;
export declare function fieldContext(ed: EditorState, path: string, field: ActionField, action: EntryAction, key: string | undefined): {
    name: string;
    label: string;
    type: "rollSpec";
    rollSpec: {
        modeName: string;
        activityName: string;
        abilityName: string;
        skillName: string;
        dcName: string;
        check: boolean;
        custom: boolean;
        activity: boolean;
        modes: {
            value: string;
            label: string;
            selected: boolean;
        }[];
        activities: {
            value: string;
            selected: boolean;
            label: string;
        }[];
        abilities: {
            value: string;
            label: string;
            selected: boolean;
        }[];
        skills: {
            value: string;
            label: string;
            selected: boolean;
        }[];
        dc: {};
    };
    options?: undefined;
    custom?: undefined;
    value?: undefined;
    checked?: undefined;
} | {
    name: string;
    label: string;
    type: string;
    options: {
        selected: boolean;
        value: string;
        label: string;
    }[];
    rollSpec?: undefined;
    custom?: undefined;
    value?: undefined;
    checked?: undefined;
} | {
    name: string;
    label: string;
    type: string;
    custom: boolean;
    value: string | boolean | undefined;
    checked: boolean;
    options: {
        selected: boolean;
        value: string;
        label: string;
    }[] | undefined;
    rollSpec?: undefined;
};
export declare function activityOptions(ed: EditorState): {
    value: string;
    label: string;
}[];
/** A save's or check's what: the applying activity's (saves), one of the item's activities, or ability / skill / DC */
export declare function rollSpecContext(ed: EditorState, name: string, value: unknown, check: boolean): {
    modeName: string;
    activityName: string;
    abilityName: string;
    skillName: string;
    dcName: string;
    check: boolean;
    custom: boolean;
    activity: boolean;
    modes: {
        value: string;
        label: string;
        selected: boolean;
    }[];
    activities: {
        value: string;
        selected: boolean;
        label: string;
    }[];
    abilities: {
        value: string;
        label: string;
        selected: boolean;
    }[];
    skills: {
        value: string;
        label: string;
        selected: boolean;
    }[];
    dc: {};
};
/**
 * The cards' fields read back into the action list. Only a field whose widget was changed is written: what a widget
 * can't show (a formula in a number, a list of abilities) and keys the card doesn't name stay as they are stored.
 */
export declare function readActionCards(ed: EditorState, draft: Draft, data: Record<string, unknown>): void;
/** A save's or check's what, read back: only the parts changed (other abilities or keys of a spec are kept) */
export declare function readRollSpec(ed: EditorState, action: Record<string, unknown>, field: ActionField, name: string, data: Record<string, unknown>, check: boolean): undefined;
