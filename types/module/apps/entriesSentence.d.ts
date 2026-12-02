import { type Fields, type Obj, type OwnChoice } from "./entriesFields.js";
/** An opened action as its sentence, each field's input where its template names it, its other fields under it */
export declare function sentenceBody(fields: Fields, action: Obj, path: string, own: OwnChoice | undefined, opened: Set<string>): HTMLElement[];
/** A rule's or an action's words, opened by a click */
export declare function sentenceLine(path: string, words: string): HTMLElement;
