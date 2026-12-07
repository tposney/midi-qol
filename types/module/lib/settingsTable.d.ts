export interface MidiSettingEntry {
    group: string;
    label?: string;
    hint?: string;
    /** The settings panel's context name for the choices (a `selectOptions` in its template) */
    choices?: string;
    /** Its tab before the reorganisation: the panel's search still finds it by that tab's name */
    was?: string;
    /** How the panel draws it (absent: no row of its own) */
    /** "schema": an optional rule's setting, drawn from its rule's schema field (label, hint, control, limits: src/rules/registry.ts ruleSchemaControl) */
    control?: "checkbox" | "select" | "multiselect" | "number" | "text" | "schema";
    /**
     * select: each choice described, the selected one's shown under the hint (following the select): a lang key whose
     * children are the choices, or each choice's own lang key. A language with its own hint but none of these (a hint
     * written to cover every choice) shows just its hint.
     */
    choiceHints?: string | Record<string, string>;
    /** A list under the hint: these children of the lang key, in order; as choiceHints, not under a language's own whole hint */
    hintItems?: {
        key: string;
        items: string[];
    };
    /** select: drawn with midi's option helper (hints on the options); plain: its labels are not lang keys */
    midiSelect?: boolean;
    plain?: boolean;
    step?: string;
    min?: string;
    max?: string;
    placeholder?: string;
    /** Drawn by its own template (templates/apps/ConfigPanel/rows/<part>.hbs): several controls in a row, or one the row can't draw */
    part?: string;
    /** Edited by its own window, not a panel field */
    editor?: string;
}
export declare const MIDI_SETTINGS: Record<string, MidiSettingEntry>;
