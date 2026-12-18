import { asGroup, buildCondition, conditionProblem, conditionWords, isGroup, parseCondition, pruned, slotDefault, VERB_FORMS,
  type ConditionGroup, type ConditionNode, type ConditionPhraseDef, type SlotValue } from "../lib/entries/conditionPhrases.js";
import { conditionWording, slotOptions } from "../lib/entries/conditionVocabulary.js";
import { conditionPhraseDefs } from "../lib/entries/editorServices.js";
import { addWorldTerm, askTermWords, termName } from "../lib/entries/vocabulary.js";
import { ConditionEditor } from "./ConditionEditor.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

interface ConditionBuilderOptions {
  value: string;
  label?: string;
  parent?: Actor | Item | null;
  /** Where the condition is: a rule's event ids, ["activity"] for an activity's or item's own (conditionPhraseDefs) */
  scope?: readonly string[];
  onSubmit: (value: string) => void;
}

const CODE = "__code";
/** Groups inside groups: the top, and two more */
const MAX_DEPTH = 2;
const GROUP_TEMPLATE = "modules/midi-qol/templates/apps/ConditionBuilder/conditionGroup.hbs";
const say = (key: string, data: Record<string, string> = {}) => game.i18n?.format(`midi-qol.ConditionBuilder.${key}`, data) ?? key;

/**
 * A condition as phrases (lib/entries/conditionPhrases.ts): a group is a box whose rows share one "and" or "or", nested
 * groups are nested boxes, and a piece no phrase fits is a row of expression. The builder's window and the rows
 * mounted in another form (mountConditionRows) both edit one.
 */
class ConditionTree {
  root: ConditionGroup;
  defs: ConditionPhraseDef[];
  readonly label: string;
  readonly parent: Actor | Item | null;
  readonly scope: readonly string[] | undefined;

  constructor(value: string, label = "", parent: Actor | Item | null = null, scope?: readonly string[]) {
    this.scope = scope;
    this.defs = conditionPhraseDefs(scope);
    this.root = asGroup(parseCondition(value ?? "", this.defs));
    this.label = label;
    this.parent = parent;
  }

  /** The expression the tree stands for */
  get value(): string {
    const node = pruned(this.root);
    return node ? buildCondition(node, this.defs) : "";
  }

  def(id: string) { return this.defs.find(d => d.id === id); }

  /** The node at a path of indexes ("": the top group) */
  at(path: string): ConditionNode | undefined {
    let node: ConditionNode | undefined = this.root;
    for (const index of path.split(".").filter(Boolean).map(Number)) node = isGroup(node) ? node.parts[index] : undefined;
    return node;
  }

  /** A phrase's words as text and the controls of its places, in order: its verb's two forms, then its slots */
  #phraseParts(row: Extract<ConditionNode, { kind: "phrase" }>, path: string, def: ConditionPhraseDef) {
    const sense = (yes: string, no: string) => ({ name: `row.${path}.negated`, type: "sense",
      options: [{ value: "", label: yes, selected: !row.negated }, { value: "not", label: no, selected: row.negated }] });
    const parts = def.label.split(/(\{[^{}|]+\|[^{}|]+\}|\{\w+\})/).filter(Boolean).map(piece => {
      const verb = VERB_FORMS.exec(piece);
      if (verb) return sense(verb[1], verb[2]);
      const name = /^\{(\w+)\}$/.exec(piece)?.[1];
      const slot = name ? def.slots?.find(s => s.name === name) : undefined;
      if (!name || !slot) return { text: piece };
      const options = slotOptions(slot, { parent: this.parent });
      const value = row.values[name] ?? slotDefault(slot, options);
      const chosen = [value].flat().map(String);
      // A value the list doesn't know stays chosen and shown
      const unknown = chosen.filter(v => v && !options.some(o => o.value === v)).map(v => ({ value: v, label: v }));
      return {
        name: `row.${path}.slot.${name}`, type: options.length || slot.type === "multiselect" ? slot.type : slot.type === "number" ? "number" : "text",
        value: Array.isArray(value) ? value.join(", ") : value,
        options: [...options, ...unknown].map(o => ({ ...o, selected: chosen.includes(o.value) }))
      };
    });
    // A label without its verb's two forms: the negative as a choice in front of it
    return VERB_FORMS.test(def.label) ? parts : [sense("", say("Not")), ...parts];
  }

  #groupContext(group: ConditionGroup, path: string, depth: number): Record<string, unknown> {
    return {
      path, joiner: group.kind, joinLabel: game.i18n?.localize(`midi-qol.Sentence.${group.kind === "all" ? "And" : "Or"}`) ?? group.kind, canGroup: depth < MAX_DEPTH,
      rows: group.parts.map((part, index) => {
        const at = path ? `${path}.${index}` : String(index);
        const base = { path: at, first: index === 0 };
        if (isGroup(part)) return { ...base, group: this.#groupContext(part, at, depth + 1) };
        const def = part.kind === "phrase" ? this.def(part.id) : undefined;
        if (part.kind === "phrase" && def) return { ...base, phrase: true, parts: this.#phraseParts(part, at, def) };
        return { ...base, code: true, name: `row.${at}.code`, source: part.kind === "code" ? part.source : "" };
      })
    };
  }

  /** What the group template draws: the tree, and the phrases its "add" lists */
  context(): Record<string, unknown> {
    const groups = new Map<string, { label: string, phrases: { value: string, label: string }[] }>();
    for (const def of this.defs.filter(d => !d.unlisted)) {
      const id = def.group ?? "other";
      const key = `midi-qol.Sentence.Condition.Group.${id}`;
      if (!groups.has(id)) groups.set(id, { label: game.i18n?.has(key) ? game.i18n.localize(key) : id, phrases: [] });
      groups.get(id)!.phrases.push({ value: def.id, label: def.label.replace(VERB_FORMS, "$1").replace(/\{\w+\}/g, "…") });
    }
    return { tree: this.#groupContext(this.root, "", 0), groups: [...groups.values()], codeValue: CODE };
  }

  /** The form as it stands, into the tree; a group's "add" chosen: its new row */
  read(data: Record<string, unknown>) {
    const walk = (group: ConditionGroup, path: string) => {
      group.parts.forEach((row, index) => {
        const at = path ? `${path}.${index}` : String(index);
        if (isGroup(row)) return walk(row, at);
        if (row.kind === "code") {
          if (typeof data[`row.${at}.code`] === "string") row.source = data[`row.${at}.code`] as string;
          return;
        }
        if (`row.${at}.negated` in data) row.negated = !!data[`row.${at}.negated`];
        for (const slot of this.def(row.id)?.slots ?? []) {
          const raw = data[`row.${at}.slot.${slot.name}`];
          if (raw === undefined) continue;
          const value: SlotValue = slot.type === "multiselect"
            ? (Array.isArray(raw) ? raw.map(String) : String(raw ?? "").split(",").map(v => v.trim())).filter(Boolean)
            : slot.type === "number" ? Number(raw) || 0 : String(raw ?? "");
          row.values[slot.name] = value;
        }
      });
      const add = data[`add.${path}`];
      if (add === CODE) group.parts.push({ kind: "code", source: "" });
      else if (typeof add === "string" && add) {
        const def = this.def(add);
        if (def) group.parts.push({ kind: "phrase", id: def.id, negated: false, values: Object.fromEntries((def.slots ?? []).map(s => [s.name, slotDefault(s, slotOptions(s, { parent: this.parent }))])) });
      }
    };
    walk(this.root, "");
  }

  removeRow(at: string) {
    const path = at.split(".").filter(Boolean);
    const index = Number(path.pop());
    const group = this.at(path.join("."));
    if (isGroup(group) && Number.isInteger(index)) group.parts.splice(index, 1);
  }

  /** A group's "and" / "or": the whole group's, whichever row's it was clicked on */
  toggleJoin(path: string) {
    const group = this.at(path);
    if (isGroup(group)) group.kind = group.kind === "all" ? "any" : "all";
  }

  /** A group inside this one, joined the other way (what a group inside is for) */
  addGroup(path: string) {
    const group = this.at(path);
    if (isGroup(group)) group.parts.push({ kind: group.kind === "all" ? "any" : "all", parts: [] });
  }

  /** A row of expression in midi's condition editor (its autocomplete); what was typed may now be phrases */
  editCode(path: string, key: string, done: () => void) {
    const row = this.at(path);
    if (row?.kind !== "code") return;
    new ConditionEditor({
      value: row.source, key, label: this.label, parent: this.parent, scope: this.scope,
      onSubmit: (value: string) => {
        row.source = value;
        this.root = asGroup(parseCondition(this.value, this.defs));
        done();
      },
      onCancel: () => { }
    }).render({ force: true });
  }

  /** The tree's actions, by their data-action name */
  act(action: string, path: string, key: string, done: () => void): boolean {
    if (action === "removeRow") this.removeRow(path);
    else if (action === "toggleJoin") this.toggleJoin(path);
    else if (action === "addGroup") this.addGroup(path);
    else if (action === "editCode") { this.editCode(path, key, done); return false; }
    else return false;
    return true;
  }
}

/**
 * The builder's rows inline in another form: its rows (the builder's group template) drawn in `host`, `onChange`
 * given the expression after each edit. Nested groups, code rows and the add menu work as in the window. Resolves once
 * the rows are first drawn.
 */
export function mountConditionRows(host: HTMLElement, options: { value: string, label?: string, parent?: Actor | Item | null, scope?: readonly string[], onChange: (value: string) => void, keep?: { tree?: unknown } }): Promise<void> {
  // The rows as last arranged, while they still say this value: a group with nothing (or one row) in it is not in the text
  const kept = options.keep?.tree;
  const tree = kept instanceof ConditionTree && kept.value === options.value ? kept : new ConditionTree(options.value, options.label, options.parent ?? null, options.scope);
  if (options.keep) options.keep.tree = tree;
  let told = options.value;
  const key = `condition-rows-${foundry.utils.randomID()}`;
  const draw = async () => {
    const context = tree.context();
    host.innerHTML = await foundry.applications.handlebars.renderTemplate(GROUP_TEMPLATE, { ...(context.tree as object), groups: context.groups, codeValue: context.codeValue });
  };
  // Told only of another value (the host may draw everything again): an added group changes nothing until it has rows
  const changed = () => {
    const value = tree.value;
    if (value !== told) { told = value; options.onChange(value); }
    void draw();
  };
  const readHost = () => {
    const data: Record<string, unknown> = {};
    for (const input of Array.from(host.querySelectorAll<HTMLElement>("[name]"))) {
      const name = input.getAttribute("name")!;
      data[name] = (input as unknown as { value: unknown }).value;
    }
    tree.read(data);
  };
  host.classList.add("midi-qol-condition-rows");
  // The rows' own controls: never the surrounding form's fields
  host.addEventListener("change", event => {
    event.stopPropagation();
    readHost();
    changed();
  });
  host.addEventListener("input", event => event.stopPropagation());
  host.addEventListener("click", event => {
    const control = (event.target as HTMLElement).closest<HTMLElement>("[data-action]");
    if (!control || !host.contains(control)) return;
    event.preventDefault();
    event.stopPropagation();
    readHost();
    if (tree.act(control.dataset.action ?? "", control.dataset.path ?? "", key, changed)) changed();
  });
  return draw();
}

export class ConditionBuilder extends HandlebarsApplicationMixin(ApplicationV2) {
  #tree: ConditionTree;
  #onSubmit: (value: string) => void;

  constructor(options: ConditionBuilderOptions) {
    super({});
    this.#tree = new ConditionTree(options.value, options.label, options.parent ?? null, options.scope);
    this.#onSubmit = options.onSubmit;
  }

  static override DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions = {
    classes: ["midi-qol-condition-builder"],
    tag: "form",
    window: { title: "midi-qol.ConditionBuilder.Title", resizable: true, contentClasses: ["standard-form"] },
    position: { width: 680, height: "auto" },
    form: { submitOnChange: true, closeOnSubmit: false, handler: ConditionBuilder.#onChange },
    actions: {
      removeRow: ConditionBuilder.#onTreeAction,
      toggleJoin: ConditionBuilder.#onTreeAction,
      addGroup: ConditionBuilder.#onTreeAction,
      editCode: ConditionBuilder.#onTreeAction,
      nameThis: ConditionBuilder.#onNameThis,
      save: ConditionBuilder.#onSave
    }
  };

  static override PARTS = {
    form: { template: "modules/midi-qol/templates/apps/ConditionBuilder/conditionBuilder.hbs", scrollable: [".midi-qol-condition-tree"] }
  };

  override get title(): string {
    return this.#tree.label ? `${say("Title")}: ${this.#tree.label}` : say("Title");
  }

  /** The expression the tree stands for */
  get value(): string { return this.#tree.value; }

  override async _prepareContext(options: foundry.applications.api.ApplicationV2.RenderOptions) {
    const context = await super._prepareContext(options);
    const expression = this.value;
    const problem = conditionProblem(expression);
    return Object.assign(context, this.#tree.context(), {
      words: expression ? conditionWords(parseCondition(expression, this.#tree.defs), this.#tree.defs, conditionWording()).text : say("Empty"),
      expression,
      problem: problem ? say("Problem", { problem }) : "",
      // The GM names a condition of several pieces: a fact in the world's vocabulary
      canName: !!game.user?.isGM && !problem && this.#tree.root.parts.length > 1
    });
  }

  static async #onChange(this: ConditionBuilder, _event: Event, _form: HTMLFormElement, formData: foundry.applications.ux.FormDataExtended) {
    this.#tree.read(formData.object as Record<string, unknown>);
    this.render();
  }

  #readForm() {
    const form = this.element instanceof HTMLFormElement ? this.element : this.element.querySelector("form");
    if (form) this.#tree.read(new foundry.applications.ux.FormDataExtended(form).object as Record<string, unknown>);
  }

  static #onTreeAction(this: ConditionBuilder, _event: Event, target: HTMLElement) {
    this.#readForm();
    const redraw = () => { if (this.rendered) this.render(); };
    if (this.#tree.act(target.dataset.action ?? "", target.dataset.path ?? "", `condition-builder-${this.id}`, redraw)) this.render();
  }

  /** The whole condition named: a fact in the world's vocabulary, and the condition becomes that fact */
  static async #onNameThis(this: ConditionBuilder) {
    this.#readForm();
    const value = this.value;
    if (!value || conditionProblem(value)) return;
    const words = await askTermWords(say("NameTitle"), say("NameHint"));
    if (!words) return;
    const name = `world.${termName(words)}`;
    await addWorldTerm({ fact: { name, label: words, value } });
    this.#tree.defs = conditionPhraseDefs(this.#tree.scope);
    this.#tree.root = asGroup(parseCondition(`tags.${name}`, this.#tree.defs));
    if (this.rendered) this.render();
  }

  static #onSave(this: ConditionBuilder) {
    this.#readForm();
    this.#onSubmit(this.value);
    void this.close();
  }
}
