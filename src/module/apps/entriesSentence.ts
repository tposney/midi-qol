import { i18n } from "../../midi-qol.js";
import { fits, recordList } from "../lib/entries/modelFields.js";
import { templateOf } from "../lib/entries/sentences.js";
import { shows, templateFields, type TemplatePiece } from "../lib/entries/sentenceTemplates.js";
import { esc, fieldAt, groupsOf, inputFor, type Fields, type Obj, type OwnChoice, withMore, fieldset } from "./entriesFields.js";
import { moreFields } from "../lib/entries/actionExtensions.js";

/* The entries form as sentences: a rule's or an action's words (opened by a click), an opened action's inputs in its sentence */

/** An opened action as its sentence, each field's input where its template names it, its other fields under it */
export function sentenceBody(fields: Fields, action: Obj, path: string, own: OwnChoice | undefined, opened: Set<string>): HTMLElement[] {
  const pieces = templateOf(action);
  const names = pieces ? templateFields(pieces) : [];
  const drawn = (name: string) => {
    const field = fieldAt(fields, name, action);
    return field && !(field instanceof foundry.data.fields.SchemaField) && !recordList(field) && fits(field, foundry.utils.getProperty(action, name)) ? field : undefined;
  };
  if (!pieces || !names.every(drawn)) return withMore(fields, action, path, own, moreFields(String(action.type)), opened);
  const line = document.createElement("div");
  line.className = "midi-qol-entries-inline";
  const valueOf = (name: string): unknown => foundry.utils.getProperty(action, name);
  const placed = new Set<string>();
  const add = (list: TemplatePiece[]) => {
    for (const piece of list) {
      const field = piece.field ? drawn(piece.field) : undefined;
      // A part worded for a blank field ({field!}) is drawn only while it is; the others always, to be filled in
      if (piece.optional) { if (!piece.optional.some(p => p.blank) || shows(piece.optional, valueOf)) add(piece.optional); }
      else if (piece.blank || (piece.field && placed.has(piece.field))) continue;
      else if (!piece.field || !field) line.append(piece.text ?? "");
      else {
        placed.add(piece.field);
        const label = i18n(field.label || piece.field);
        const input = inputFor(field, foundry.utils.getProperty(action, piece.field), path, piece.field, own);
        const named = input.matches("[name]") ? input : input.querySelector("[name]");
        named?.setAttribute("aria-label", label);
        if (named instanceof HTMLInputElement && named.type === "text") {
          named.placeholder = label;
          named.size = Math.max(named.value.length, label.length, 3) + 1;
        }
        input.dataset.tooltip = label;
        line.append(input);
      }
    }
  };
  add(pieces);
  // What the sentence didn't place: a field, or the fields left of a group it placed some of (an extension's)
  const under: HTMLElement[] = [];
  const rest: Fields = {};
  for (const [name, field] of Object.entries(fields)) {
    if (names.includes(name)) continue;
    if (!names.some(n => n.startsWith(`${name}.`)) || !(field instanceof foundry.data.fields.SchemaField)) { rest[name] = field; continue; }
    const left = Object.fromEntries(Object.entries(field.fields as Fields).filter(([sub]) => !names.some(n => n === `${name}.${sub}` || n.startsWith(`${name}.${sub}.`))));
    const held: unknown = action[name];
    if (!Object.keys(left).length) continue;
    // Under the group's own name, as the form draws it
    const set = fieldset("midi-qol-entries-sub", esc(i18n(field.label || name)));
    set.append(...groupsOf(left, held && typeof held === "object" ? held as Obj : {}, path, `${name}.`, own));
    under.push(set);
  }
  // The seldom wanted last
  const drawnRest = withMore(rest, action, path, own, moreFields(String(action.type)), opened);
  const fold = drawnRest.at(-1)?.matches("details.midi-qol-entries-more") ? drawnRest.pop() : undefined;
  return [line, ...drawnRest, ...under, ...(fold ? [fold] : [])];
}

/** A rule's or an action's words, opened by a click */
export function sentenceLine(path: string, words: string): HTMLElement {
  const line = document.createElement("div");
  line.className = "midi-qol-entries-line";
  line.innerHTML = `<a data-entries-action="open" data-path="${esc(path)}">${esc(words)}</a>`;
  return line;
}
