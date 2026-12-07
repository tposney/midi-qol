export type Field = foundry.data.fields.DataField.Any;
export type Fields = foundry.data.fields.DataSchema;
export type Obj = Record<string, unknown>;
export interface OwnChoice {
    kind?: string;
    id: string;
    label?: string;
}
export declare const NO_FORM = "midi-qol-entries";
export declare const isObj: (v: unknown) => v is Obj;
export declare const say: (key: string, data?: Record<string, string>) => string;
export declare const has: (key: string) => boolean;
export declare const empty: (v: unknown) => boolean;
export declare const esc: (text: string) => string;
/** The object or list at a path in the entries ("2.do.0.then.1") */
export declare function at(root: unknown, path: string): unknown;
/** One group's inputs: where their value is stored and which field reads it */
export declare function tag(element: Element, data: Record<string, string>): void;
export declare function jsonGroup(label: string, value: unknown, data: Record<string, string>): HTMLElement;
/** The rule's own choice a field offers, when it is of the field's kind */
export declare function ownChoiceOption(field: Field, own: OwnChoice | undefined): Record<string, string>;
export declare const asElement: (input: HTMLElement | HTMLElement[] | HTMLCollection) => HTMLElement;
/** A schema's form groups for a stored object; a value its field can't show is edited as JSON */
export declare function groupsOf(fields: Fields, source: Obj, where: string, prefix: string, own: OwnChoice | undefined): HTMLElement[];
/** A field's own input for a stored value, saved by the form */
export declare function inputFor(field: Field, value: unknown, where: string, key: string, own: OwnChoice | undefined): HTMLElement;
/** Draws a midi field with more choices than its own, for this input only */
export declare function withChoices<T>(field: {
    extra: {
        choices?: () => Record<string, string>;
    };
}, more: Record<string, string>, draw: () => T): T;
export declare const button: (action: string, icon: string, data: Record<string, string>, tooltip: string) => string;
export declare const moveButtons: (action: string, data: Record<string, string>) => string;
/** Whether a stored value holds anything (an object: any of its values) */
export declare const hasValue: (value: unknown) => boolean;
/** A section with nothing stored, folded under its heading (a chevron opens it) */
export declare function foldUnlessSet(set: HTMLFieldSetElement, value: unknown): HTMLFieldSetElement;
export declare function fieldset(className: string, legend: string): HTMLFieldSetElement;
export declare function readInput(input: Element): unknown;
/** The field a path names in a stored object's fields ("near.within"), drawn for the value stored there */
export declare function fieldAt(fields: Fields | undefined, key: string, stored: Obj): Field | undefined;
/** A submitted value read by its field */
export declare function readBy(field: Field | undefined, raw: unknown): unknown;
/** Sets or removes a value by path; a parent left empty goes too */
export declare function store(target: Obj, key: string, value: unknown): undefined;
/**
 * An action's field groups with those named in `more` under a "More" fold: open when one of them is set, or while
 * opened by hand (`opened`: the folds the reader opened, by where their action is; the form's own, kept over redraws)
 */
export declare function withMore(fields: Fields, source: Obj, where: string, own: OwnChoice | undefined, more: ReadonlySet<string>, opened: Set<string>): HTMLElement[];
