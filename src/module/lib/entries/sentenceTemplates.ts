/*
 * An action's sentence as a template over its model's fields, a lang text: "deal {formula}[ {damageType}] damage to
 * {to|target/self}". One template reads the action in words (readTemplate) and lays out its inputs (the entries form
 * puts each field's own input where the template first names it).
 *
 *   {field}            the field in words; its input when edited (a dotted name reaches into a group: {near.within},
 *                      an extension's field: {my-module.animation})
 *   {field|fallback}   the words when the field is blank: a value of the field ("target", a creature; "a/b": a at a
 *                      use's events, b otherwise), or text as it is in quotes ({to|'the creatures in the area'})
 *   {field?}           a flag: no words, only its input; the part in brackets holding it shows when the field is set
 *   {field!}           the other way: no words, no input; the part holding it shows when the field is blank
 *   [ ... ]            shown only when one of its fields has a value (and every {field!} of it is blank); may be nested
 *
 * Keys: `midi-qol.Template.<type>.other` is the action's template. Its variants pick another where one fits: the first
 * of their comma separated choices that names a template: `field` (the template named by its value, `<type>.<value>`;
 * `field|default` when blank), `field=value` (`<type>.<value>` when it has that value) or `field?` (the template
 * `<type>.<field>` when the field is set). The variants are the action's own (given where its model is registered); a
 * language whose sentences divide otherwise gives its own as `midi-qol.Template.<type>.by`.
 * A value's own words in a template: `midi-qol.TemplateWord.<type>.<field>.<value>` (sentences.ts), else its field's.
 * A module's action keeps its templates under its own keys (registerAction's `templates`: "my-module.Template.myAction"):
 * `<keys>.other`, `<keys>.<variant>`, a value's words `<keys>.words.<field>.<value>`.
 * An action with no template keeps its sentence function (actionSentences.ts).
 */

export interface TemplatePiece {
  text?: string;
  field?: string;
  fallback?: string;
  flag?: boolean;
  /** {field!}: says and draws nothing; its part shows when the field is blank */
  blank?: boolean;
  /** A part in brackets */
  optional?: TemplatePiece[];
}

export interface TemplateLang { has(key: string): boolean, say(key: string): string }

const PREFIX = "midi-qol.Template";

export const blank = (value: unknown) => value === undefined || value === null || value === "" || value === false
  || (Array.isArray(value) && !value.length);

function flat(text: string): TemplatePiece[] {
  return text.split(/(\{[^}]+\})/).filter(Boolean).map(part => {
    const found = /^\{([\w.-]+)([?!])?(?:\|([^}]*))?\}$/.exec(part);
    if (!found) return { text: part };
    return { field: found[1], ...(found[2] === "?" ? { flag: true } : found[2] === "!" ? { blank: true } : {}), ...(found[3] !== undefined ? { fallback: found[3] } : {}) };
  });
}

export function parseTemplate(template: string): TemplatePiece[] {
  let at = 0;
  const parts = (closing: boolean): TemplatePiece[] => {
    const out: TemplatePiece[] = [];
    let text = "";
    while (at < template.length) {
      const c = template[at++];
      if (c === "[") { out.push(...flat(text), { optional: parts(true) }); text = ""; }
      else if (c === "]" && closing) return [...out, ...flat(text)];
      else text += c;
    }
    return [...out, ...flat(text)];
  };
  return parts(false);
}

/** Every field a template names (the fields it draws: not a {field!}) */
export function templateFields(pieces: TemplatePiece[]): string[] {
  return pieces.flatMap(piece => piece.optional ? templateFields(piece.optional) : piece.field && !piece.blank ? [piece.field] : []);
}

const unset = (value: unknown) => value === undefined || value === null || value === "";

/** The template of an action: its type's, or the one its variants (the language's own `by`, else the action's) pick */
export function actionTemplate(action: Record<string, unknown>, lang: TemplateLang, valueOf: (field: string) => unknown, variants = "", keys?: string): TemplatePiece[] | undefined {
  const type = typeof action.type === "string" ? action.type : undefined;
  if (!type) return undefined;
  // Where its templates are: midi's own under midi-qol.Template.<type>; a module's action names its own keys
  const at = keys ?? `${PREFIX}.${type}`;
  const by = (lang.has(`${at}.by`) ? lang.say(`${at}.by`) : variants).split(",").map(choice => choice.trim()).filter(Boolean);
  let key = `${at}.other`;
  for (const choice of by) {
    const [field, initial] = choice.replace(/\?$/, "").split(/[|=]/);
    const value = valueOf(field);
    const named = choice.endsWith("?") ? (blank(value) ? undefined : field)
      : choice.includes("=") ? (String(value) === initial ? initial : undefined)
      : unset(value) ? initial : String(value);
    const picked = named === undefined || named === "by" || named === "words" ? undefined : `${at}.${named}`;
    if (picked && lang.has(picked)) { key = picked; break; }
  }
  return lang.has(key) ? parseTemplate(lang.say(key)) : undefined;
}

/** Whether a part in brackets shows: a field of it has a value, and every {field!} of it is blank */
export function shows(pieces: TemplatePiece[], valueOf: (field: string) => unknown): boolean {
  const all = (list: TemplatePiece[]): TemplatePiece[] => list.flatMap(piece => piece.optional ? all(piece.optional) : piece.field ? [piece] : []);
  const fields = all(pieces);
  const needBlank = fields.filter(piece => piece.blank);
  if (needBlank.some(piece => !blank(valueOf(piece.field ?? "")))) return false;
  const others = fields.filter(piece => !piece.blank);
  return others.length ? others.some(piece => !blank(valueOf(piece.field ?? ""))) : needBlank.length > 0;
}

/** A template in words: `words` says a field's value (or, blank, its fallback) */
export function readTemplate(pieces: TemplatePiece[], valueOf: (field: string) => unknown, words: (field: string, value: unknown, fallback?: string) => string): string {
  const read = (list: TemplatePiece[]): string => list.map(piece => {
    if (piece.optional) return shows(piece.optional, valueOf) ? read(piece.optional) : "";
    if (!piece.field) return piece.text ?? "";
    if (piece.flag || piece.blank) return "";
    const value = valueOf(piece.field);
    return blank(value) && piece.fallback === undefined ? "" : words(piece.field, value, piece.fallback);
  }).join("");
  return read(pieces).replace(/\s+/g, " ").replace(/\s+([,)])/g, "$1").trim();
}
