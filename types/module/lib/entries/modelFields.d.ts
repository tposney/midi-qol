type StringField = foundry.data.fields.StringField<foundry.data.fields.StringField.Options<unknown>>;
type StringOptions = foundry.data.fields.StringField.Options<unknown>;
type Choices = Record<string, string>;
/** A field that reads its own value from a submitted one (else Foundry's clean does) */
export interface ReadingField {
    read(value: unknown): unknown;
    fits(value: unknown): boolean;
    extra: ModelFieldOptions;
}
export declare const readsItself: (field: unknown) => field is ReadingField;
/** A field drawn as another for a stored value of another shape */
export interface ShapedField {
    shapeOf(value: unknown): foundry.data.fields.DataField.Any | undefined;
}
export declare const isShaped: (field: unknown) => field is ShapedField;
/** What midi's own fields take besides Foundry's options */
export interface ModelFieldOptions {
    /** A formula field: a number is stored as a number */
    numeric?: boolean;
    /** A several-choice field: always stored as a list, one value too */
    list?: boolean;
    /** A list whose items may carry a label, typed "value: label" and stored `{ value, label }` (a choice's options) */
    labelled?: boolean;
    /** Choices (a combo's suggestions, a select's or multi-select's options) */
    choices?: () => Choices;
    /** A select's options that store something other than their value (the effects "this item applied": `{ origin }`) */
    stored?: Record<string, unknown>;
    /** The kind of the rule's own choice the field also offers (damageType: `@choices.<id>`; targets: the choice's id) */
    choiceKind?: string;
    /** The field to draw for a stored value of another shape */
    shape?: (value: unknown) => foundry.data.fields.DataField.Any | undefined;
}
export interface ModelFieldClasses {
    /** A formula, or a number when `numeric` and it is one ("10" is stored as 10; "@value * 2" as text) */
    FormulaField: new (options: StringOptions, extra?: ModelFieldOptions) => StringField & ReadingField;
    /** Several values typed as one text ("half, threeQuarters") */
    ListField: new (options: StringOptions, extra?: ModelFieldOptions) => StringField & ReadingField;
    /** One or several of its choices: one is stored as itself, several as a list (abilities, skills) */
    ManyField: new (options: StringOptions, extra?: ModelFieldOptions) => StringField & ReadingField;
    /** Text with suggestions: any value (a creature's name, a choice's id, a token's uuid) */
    ComboField: new (options: StringOptions, extra?: ModelFieldOptions) => StringField & ReadingField;
    /** One of its choices; a stored value it doesn't list is shown as itself and kept */
    SelectField: new (options: StringOptions, extra?: ModelFieldOptions) => StringField & ReadingField;
    /** Yes, no, or not given */
    TriStateField: new (options: StringOptions, extra?: ModelFieldOptions) => StringField & ReadingField;
    /** A midi condition, with the condition builder's button */
    ConditionField: new (options: StringOptions, extra?: ModelFieldOptions) => StringField & ReadingField;
    /** Named numbers ("destroyed: +1, left: 3") */
    PairsField: new (options: StringOptions, extra?: ModelFieldOptions) => StringField & ReadingField;
}
/** The field classes (made once, after Foundry has loaded) */
export declare function modelFields(): ModelFieldClasses;
type DataField = foundry.data.fields.DataField.Any;
/** A list field whose elements are records: their schema */
export declare function recordList(field: DataField): foundry.data.fields.SchemaField.Any | undefined;
/** The field to draw for a stored value: the field, or the one it is drawn as for a value of another shape */
export declare const shaped: (field: DataField, value: unknown) => DataField;
/** Whether a stored value is one the field's input can show */
export declare function fits(field: DataField, value: unknown): boolean;
export {};
