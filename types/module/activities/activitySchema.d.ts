export declare function installActivitySchema(): void;
/**
 * A list a change can set: a JSON list as its value (an overlay's changes giving an area its rules); core casts a text
 * value to one element (an empty one for a schema).
 */
export declare class ChangeableListField extends foundry.data.fields.ArrayField<foundry.data.fields.SchemaField.Any> {
    protected _castChangeDelta(raw: unknown, replacementData?: Record<string, unknown>): unknown[];
}
export declare class MidiConditionField extends globalThis.dnd5e.dataModels.fields.FormulaField {
    _validateType(value: unknown): value is string;
    constructor(options: any);
    static get _defaults(): any;
    /**
     * Override _toInput to wrap the text input with a condition editor button.
     * The button opens the ConditionEditor which provides autocomplete for condition expressions.
     */
    _toInput(config: any): HTMLElement;
}
