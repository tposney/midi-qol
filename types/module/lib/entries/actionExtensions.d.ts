import { type TemplatePiece } from "./sentenceTemplates.js";
type Field = foundry.data.fields.DataField.Any;
type Fields = foundry.data.fields.DataSchema;
export interface ExtensionFieldSpec {
    /** Its input: text (the default), number, check, select (one of `choices`), many (several of them), formula, condition */
    kind?: "text" | "number" | "check" | "select" | "many" | "formula" | "condition";
    /** A lang key or text */
    label?: string;
    hint?: string;
    /** A select's or many's options: value → label (a lang key or text), or the values */
    choices?: Record<string, string> | string[];
}
export interface ActionExtension {
    /** The action it adds to, or "*" */
    of: string;
    /** Where its values are kept in the action: the author's id (letters, digits, - and _) */
    id: string;
    /** The group's label in the form (a lang key or text); its id when not given */
    label?: string;
    /** Its fields as data, or made by the author (MidiQOL.entries.fields() has midi's own classes) */
    fields: Record<string, ExtensionFieldSpec> | (() => Fields);
    /** Its part of the action's sentence */
    sentence?: string;
}
/** What is wrong with an extension as data; nothing when it can be used */
export declare function extensionProblem(extension: unknown): string | undefined;
/**
 * Add fields to an action (MidiQOL.entries.extendAction); what it returns takes them away again
 * @param extension the action it adds to, its id, fields and sentence; an invalid one throws
 * @param source who adds it, for layering and removal by source; the extension's id when not given
 */
export declare function extendAction(extension: ActionExtension, source?: string): () => void;
export declare function removeExtensions(source: string): void;
/** The groups an action's extensions add to its fields, by extension id */
export declare function extensionGroups(type: string): [string, Field][];
/** What an action's extensions add to its sentence */
export declare function extensionPieces(type: string): TemplatePiece[];
/** A field an extension added, by its name in the action (`my-module.animation`) */
export declare function extensionField(type: string, name: string): Field | undefined;
/** A source's rewordings of actions' sentences: `<type>.<template name>` → a lang key or text */
export declare function setTemplateOverrides(source: string, templates: Record<string, string> | undefined): void;
/** A template's text where a source rewords it: the world's first, then the latest loaded */
export declare function templateOverride(type: string, name: string): string | undefined;
export interface ActionFormHints {
    more?: string[];
}
/** A source's form hints, by action type */
export declare function setFormHints(source: string, given: Record<string, ActionFormHints> | undefined): void;
/** The fields of an action drawn under "More": the first source's that says */
export declare function moreFields(type: string): Set<string>;
/** A source's additions to named option lists: list → value → label (a lang key or text) */
export declare function setOptionAdditions(source: string, given: Record<string, Record<string, string> | string[]> | undefined): void;
/** What sources add to a named list, a value's first label kept */
export declare function optionAdditions(list: string): {
    value: string;
    label: string;
}[];
export {};
