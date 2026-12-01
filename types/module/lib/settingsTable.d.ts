export interface MidiSettingEntry {
    group: string;
    label?: string;
    hint?: string;
    /** The settings panel's context name for the choices (a `selectOptions` in its template) */
    choices?: string;
    /** Its tab before the reorganisation: the panel's search still finds it by that tab's name */
    was?: string;
    /** How the panel draws it (absent: no row of its own) */
    control?: "checkbox" | "select" | "multiselect" | "number" | "text";
    /** select: a lang key whose children, one per choice, describe it: the selected choice's shown under the hint */
    choiceHints?: string;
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
