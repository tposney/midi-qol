/*
 * The data fields an action's model is made of, beyond Foundry's own: each reads its stored form from what a form
 * submits (`read`, used by the entries form in place of a Foundry field's clean), says which stored values it can
 * show (`fits`) and draws its input. Built at init (Foundry's field classes exist only then); actionModels.ts uses them.
 * A field may also give `shapeOf(value)`: the field to draw for a stored value of another shape (an effect filter
 * where a status is usual, a range's `{ value, units }` where a formula is).
 */

type StringField = foundry.data.fields.StringField<foundry.data.fields.StringField.Options<unknown>>;
type StringOptions = foundry.data.fields.StringField.Options<unknown>;
type InputConfig = foundry.data.fields.DataField.ToInputConfig<StringField>;
type Choices = Record<string, string>;

/** A field that reads its own value from a submitted one (else Foundry's clean does) */
export interface ReadingField { read(value: unknown): unknown, fits(value: unknown): boolean, extra: ModelFieldOptions }
export const readsItself = (field: unknown): field is ReadingField => !!field && typeof field === "object" && "read" in field && typeof field.read === "function";

/** A field drawn as another for a stored value of another shape */
export interface ShapedField { shapeOf(value: unknown): foundry.data.fields.DataField.Any | undefined }
export const isShaped = (field: unknown): field is ShapedField => !!field && typeof field === "object" && "shapeOf" in field && typeof field.shapeOf === "function";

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

let classes: ModelFieldClasses | undefined;

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const text = (value: unknown) => value === undefined || value === null ? "" : String(value);

/** The field classes (made once, after Foundry has loaded) */
export function modelFields(): ModelFieldClasses {
  if (classes) return classes;

  class MidiField extends foundry.data.fields.StringField<StringOptions> {
    extra: ModelFieldOptions;
    constructor(options: StringOptions, extra: ModelFieldOptions = {}) {
      super(options);
      this.extra = extra;
    }
    read(value: unknown): unknown { return text(value).trim(); }
    fits(value: unknown): boolean { return typeof value === "string"; }
    shapeOf(value: unknown) { return this.extra.shape?.(value); }
    protected textInput(config: InputConfig, value: string): HTMLElement {
      return foundry.applications.fields.createTextInput({ name: config.name ?? "", value, placeholder: config.placeholder });
    }
  }

  class FormulaField extends MidiField {
    override read(value: unknown) {
      if (typeof value === "number") return value;
      const formula = text(value).trim();
      return this.extra.numeric && formula && Number.isNumeric(formula) && !/^[+-]/.test(formula) ? Number(formula) : formula;
    }
    override fits(value: unknown) { return typeof value === "string" || typeof value === "number"; }
    protected override _toInput(config: InputConfig) { return this.textInput(config, text(config.value)); }
  }

  const isLabelled = (v: unknown): v is { value: string, label: string } =>
    !!v && typeof v === "object" && Object.keys(v).every(k => k === "value" || k === "label") && typeof (v as { value?: unknown }).value === "string" && typeof (v as { label?: unknown }).label === "string";
  class ListField extends MidiField {
    override read(value: unknown) {
      if (Array.isArray(value)) return value.map(v => this.extra.labelled && isLabelled(v) ? v : String(v));
      const items = text(value).split(",").map(v => v.trim()).filter(Boolean);
      if (!this.extra.labelled) return items;
      // "value: label" is an option with its own label
      return items.map(item => {
        const at = item.indexOf(":");
        const [id, label] = at > 0 ? [item.slice(0, at).trim(), item.slice(at + 1).trim()] : [item, ""];
        return label ? { value: id, label } : id;
      });
    }
    override fits(value: unknown) { return Array.isArray(value) && value.every(v => typeof v === "string" || (!!this.extra.labelled && isLabelled(v))); }
    protected override _toInput(config: InputConfig) {
      const items = Array.isArray(config.value) ? config.value : [config.value ?? []].flat();
      return this.textInput(config, items.map(v => isLabelled(v) ? `${v.value}: ${v.label}` : String(v)).join(", "));
    }
  }

  class ManyField extends MidiField {
    override read(value: unknown) {
      const list = [value ?? []].flat().map(String).filter(Boolean);
      return list.length === 1 && !this.extra.list ? list[0] : list;
    }
    override fits(value: unknown) { return typeof value === "string" || (Array.isArray(value) && value.every(v => typeof v === "string")); }
    protected override _toInput(config: InputConfig) {
      const chosen = [config.value ?? []].flat().map(String);
      const choices = this.extra.choices?.() ?? {};
      const options = Object.entries(choices).map(([value, label]) => ({ value, label }));
      for (const value of chosen) if (!(value in choices)) options.push({ value, label: value });
      return foundry.applications.fields.createMultiSelectInput({ name: config.name ?? "", value: chosen, options, type: "multi" });
    }
  }

  class ComboField extends MidiField {
    protected override _toInput(config: InputConfig) {
      const input = this.textInput(config, text(config.value));
      const list = document.createElement("datalist");
      list.id = `midi-qol-combo-${foundry.utils.randomID()}`;
      for (const [value, label] of Object.entries(this.extra.choices?.() ?? {})) {
        const option = document.createElement("option");
        option.value = value;
        option.label = label;
        list.append(option);
      }
      input.setAttribute("list", list.id);
      const wrap = document.createElement("div");
      wrap.className = "midi-qol-entries-combo";
      wrap.append(input, list);
      return wrap;
    }
  }

  class SelectField extends MidiField {
    override read(value: unknown) {
      const chosen = text(value);
      return this.extra.stored && chosen in this.extra.stored ? foundry.utils.deepClone(this.extra.stored[chosen]) : chosen;
    }
    override fits(value: unknown) {
      return typeof value === "string" || Object.values(this.extra.stored ?? {}).some(stored => same(stored, value));
    }
    protected override _toInput(config: InputConfig) {
      const value: unknown = config.value;
      const shown = typeof value === "string" ? value : Object.entries(this.extra.stored ?? {}).find(([, stored]) => same(stored, value))?.[0] ?? "";
      const choices = this.extra.choices?.() ?? {};
      const options = Object.entries(choices).map(([v, label]) => ({ value: v, label }));
      if (shown && !(shown in choices)) options.push({ value: shown, label: shown });
      return foundry.applications.fields.createSelectInput({ name: config.name ?? "", value: shown, options, blank: "" });
    }
  }

  class TriStateField extends MidiField {
    override read(value: unknown) {
      return value === true || value === "true" ? true : value === false || value === "false" ? false : undefined;
    }
    override fits(value: unknown) { return typeof value === "boolean"; }
    protected override _toInput(config: InputConfig) {
      const options = [{ value: "true", label: game.i18n?.localize("Yes") ?? "Yes" }, { value: "false", label: game.i18n?.localize("No") ?? "No" }];
      return foundry.applications.fields.createSelectInput({ name: config.name ?? "", value: text(config.value), options, blank: "" });
    }
  }

  class ConditionField extends MidiField {
    protected override _toInput(config: InputConfig) {
      const wrap = document.createElement("div");
      wrap.className = "midi-qol-entries-condition";
      wrap.append(foundry.applications.fields.createTextareaInput({ name: config.name ?? "", value: text(config.value) }));
      // The condition builder (phrases) and the condition editor (the expression)
      for (const [how, icon, tooltip] of [["build", "fa-list-check", "midi-qol.ConditionBuilder.Open"], ["edit", "fa-code", "midi-qol.EntryEditor.EditCondition"]]) {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "unbutton";
        button.dataset.entriesCondition = how;
        button.dataset.tooltip = tooltip;
        button.setAttribute("aria-label", game.i18n?.localize(tooltip) ?? tooltip);
        button.innerHTML = `<i class="fa-solid ${icon}" inert></i>`;
        wrap.append(button);
      }
      return wrap;
    }
  }

  class PairsField extends MidiField {
    override read(value: unknown) {
      if (value && typeof value === "object") return value;
      const pairs: Record<string, unknown> = {};
      for (const part of text(value).split(",")) {
        const at = part.indexOf(":");
        const name = at > 0 ? part.slice(0, at).trim() : "";
        const raw = part.slice(at + 1).trim();
        if (name) pairs[name] = Number.isNumeric(raw) && !/^[+-]/.test(raw) ? Number(raw) : raw;
      }
      return pairs;
    }
    override fits(value: unknown) { return !!value && typeof value === "object" && !Array.isArray(value) && Object.values(value).every(v => typeof v !== "object"); }
    protected override _toInput(config: InputConfig) {
      const value: unknown = config.value;
      return this.textInput(config, value && typeof value === "object" ? Object.entries(value).map(([k, v]) => `${k}: ${v}`).join(", ") : "");
    }
  }

  classes = { FormulaField, ListField, ManyField, ComboField, SelectField, TriStateField, ConditionField, PairsField };
  return classes;
}

type DataField = foundry.data.fields.DataField.Any;

/** A list field whose elements are records: their schema */
export function recordList(field: DataField): foundry.data.fields.SchemaField.Any | undefined {
  return field instanceof foundry.data.fields.ArrayField && field.element instanceof foundry.data.fields.SchemaField ? field.element : undefined;
}

/** The field to draw for a stored value: the field, or the one it is drawn as for a value of another shape */
export const shaped = (field: DataField, value: unknown): DataField => (isShaped(field) ? field.shapeOf(value) : undefined) ?? field;

/** Whether a stored value is one the field's input can show */
export function fits(field: DataField, value: unknown): boolean {
  if (value === undefined) return true;
  if (readsItself(field)) return field.fits(value);
  if (field instanceof foundry.data.fields.SchemaField) return (!!value && typeof value === "object" && !Array.isArray(value));
  if (recordList(field)) return Array.isArray(value) && value.every(v => !!v && typeof v === "object" && !Array.isArray(v));
  if (field instanceof foundry.data.fields.SetField) return Array.isArray(value) && value.every(v => typeof v === "string");
  if (field instanceof foundry.data.fields.BooleanField) return typeof value === "boolean";
  if (field instanceof foundry.data.fields.NumberField) return typeof value === "number";
  if (field instanceof foundry.data.fields.StringField) return typeof value === "string";
  return false;
}
