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
    /** The text input with a button opening the ConditionEditor (autocomplete for conditions). */
    _toInput(config: any): HTMLElement;
}
