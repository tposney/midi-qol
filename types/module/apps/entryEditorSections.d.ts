import { type EditorSection, type EditorSectionView } from "../lib/entries/editorSections.js";
import type { EditorState } from "./entryEditorState.js";
export declare const SECTION_PART = "section-";
export declare const SECTION_TEMPLATE = "modules/midi-qol/templates/apps/EntryEditor/editorSection.hbs";
export declare function sectionView(ed: EditorState, section: EditorSection, editable: boolean): EditorSectionView;
/** The panes' fields from the form as it stands; `baseline`: a pane read for the first time is as it was drawn */
export declare function readSections(ed: EditorState, data: Record<string, unknown>, baseline?: boolean): void;
export declare function sectionsDirty(ed: EditorState): boolean;
export declare function sectionProblems(ed: EditorState): string[];
/** A pane's part: its template drawn here, so a pane that fails shows that and the editor goes on */
export declare function sectionContext(ed: EditorState, id: string, editable: boolean): Promise<Record<string, unknown>>;
/** Each changed pane's save; the updates they return, as one for the editor to make */
export declare function saveSections(ed: EditorState): Promise<Record<string, unknown>>;
