import { creatureLabel, knownCreature } from "./creatureWords.js";
import { setFormHints } from "./actionExtensions.js";
import { optionList } from "./editorServices.js";
import { setActionModel } from "./engine.js";
import { modelFields } from "./modelFields.js";
import { choiceFields } from "./entryModel.js";

/*
 * midi's actions as data models: each action's own fields (the flat format: `{ type, ...fields }`), from which the
 * entries form draws its inputs and reads them back. Labels are lang keys; an option's words are
 * `midi-qol.Entries.Option.<action>.<field>.<value>`, else `midi-qol.Entries.Option.<field>.<value>`, else
 * `midi-qol.Entries.Option.<value>`. A field's `choiceKind` lets the form offer the rule's own
 * choice of that kind: `@choices.<id>` for a damage type, the choice's id for a choice of targets.
 */

type DataSchema = foundry.data.fields.DataSchema;
type Choices = () => Record<string, string>;

const has = (key: string) => !!game.i18n?.has(key);
const say = (key: string) => game.i18n?.localize(key) ?? key;
const F = (key: string) => `midi-qol.Entries.Field.${key}`;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);

/** Fixed values in words, for one action's field */
function words(action: string, field: string, values: readonly string[], creatures = false): Choices {
  return () => Object.fromEntries(values.map(value => {
    for (const key of [`midi-qol.Entries.Option.${action}.${field}.${value}`, `midi-qol.Entries.Option.${field}.${value}`, `midi-qol.Entries.Option.${value}`])
      if (has(key)) return [value, say(key)];
    return [value, creatures && knownCreature(value) ? creatureLabel(value) : value];
  }));
}

/** A named list's values in words (midi's and modules' entryOptions), with any extra values first */
const listed = (list: string, include: readonly string[] = []): Choices => () => ({
  ...Object.fromEntries(include.map(value => [value, has(`midi-qol.Entries.Option.${value}`) ? say(`midi-qol.Entries.Option.${value}`) : value])),
  ...Object.fromEntries(optionList(list).map(o => [o.value, o.label]))
});

/** dnd5e's config table's ids in words */
const configured = (table: string): Choices => () => {
  const entries: Record<string, { label?: string } | string> = CONFIG.DND5E?.[table] ?? {};
  return Object.fromEntries(Object.entries(entries).map(([id, v]) => [id, say(typeof v === "string" ? v : v.label ?? id)]));
};

/** The item being edited: its activities and effects (set by the form while it draws) */
let edited: { activities: { id: string, name?: string }[], effects: { id: string, name?: string }[], actorItems: { identifier: string, name: string, uses: boolean }[] } = { activities: [], effects: [], actorItems: [] };
export function setEditedItem(item: typeof edited): void { edited = item; }
/**
 * Run with these as the edited item's activities and effects (a sentence worded outside a form: its ids named), then
 * put back what was there
 * @param item the parts known; the rest stay as they are
 * @param run what is worded
 */
export function withEditedItem<T>(item: Partial<typeof edited>, run: () => T): T {
  const before = edited;
  edited = { ...before, ...item };
  try { return run(); } finally { edited = before; }
}
/** The items of the edited item's actor, by identifier (what an item field stores) */
const itemChoices = (items: typeof edited.actorItems) => Object.fromEntries(items.map(i => [i.identifier, i.name === i.identifier ? i.name : `${i.name} (${i.identifier})`]));
export const actorItemChoices: Choices = () => itemChoices(edited.actorItems);
/** The actor's items that have uses (a cost spends them) */
export const actorItemUsesChoices: Choices = () => itemChoices(edited.actorItems.filter(i => i.uses));
/** The edited item's activities (a rule's own activity: what it costs) */
export const itemActivityChoices: Choices = () => Object.fromEntries(edited.activities.map(a => [a.id, a.name || a.id]));
const activities: Choices = () => Object.fromEntries([["this", say("midi-qol.Entries.Option.activity.this")], ...edited.activities.map(a => [a.id, a.name || a.id])]);
/** What an effect action applies or removes: the item's effects by name, the statuses, everything the item applied */
const APPLIED = "__applied__";
const effectRefs: Choices = () => ({
  ...Object.fromEntries(edited.effects.map(e => [e.id, e.name ?? e.id])),
  ...Object.fromEntries(CONFIG.statusEffects.filter(s => s.id).map(s => [s.id, `${say(s.name ?? s.id)} (${say("midi-qol.EntryEditor.Status")})`])),
  [APPLIED]: say("midi-qol.EntryEditor.AppliedByItem")
});
/** An effect reference in words: the edited item's effect by its id (its name), a status by its name, else as stored */
export function effectRefName(ref: string): string {
  const own = edited.effects.find(e => e.id === ref)?.name;
  if (own) return own;
  const status = CONFIG.statusEffects.find(s => s.id === ref);
  return status?.name ? say(status.name) : ref;
}
const ROLL_KINDS = ["attack", "damage", "save", "check", "skill", "tool", "ac", "init", "deathSave", "concentration"];

/** The models, made once Foundry's fields exist */
export function registerMidiActionModels(): void {
  const f = foundry.data.fields;
  const { FormulaField, ListField, ManyField, ComboField, SelectField, TriStateField, PairsField, ConditionField } = modelFields();
  const opt = { required: false, blank: true } as const;
  const str = (label: string) => new f.StringField({ ...opt, label });
  const formula = (label: string, numeric = false) => new FormulaField({ ...opt, label }, { numeric });
  const num = (label: string) => new f.NumberField({ required: false, nullable: true, label });
  const bool = (label: string) => new f.BooleanField({ required: false, label });
  const tri = (label: string) => new TriStateField({ ...opt, label });
  const list = (label: string) => new ListField({ ...opt, label });
  const many = (label: string, choices: Choices) => new ManyField({ ...opt, label }, { choices });
  const select = (label: string, choices: Choices, choiceKind?: string) => new SelectField({ ...opt, label }, { choices, choiceKind });
  /** Whom: one of its words, a choice of targets, or any other name */
  const whom = (label: string, choices: Choices) => new ComboField({ ...opt, label }, { choices, choiceKind: "targets" });
  const multi = (label: string, choices: Choices) => new f.SetField(new f.StringField({ blank: false, choices }), { required: false, label });
  const group = (label: string, fields: DataSchema) => new f.SchemaField(fields, { required: false, label });
  const to = (action: string, values: readonly string[]) => whom(F("to"), words(action, "to", values, true));
  const label = () => str(F("label"));
  const rolls = () => many(F("rolls"), words("roll", "kind", ROLL_KINDS));
  /** `variants`: which of its sentence templates says it (sentenceTemplates.ts) */
  const model = (key: string, fields: () => DataSchema, initial: Record<string, unknown> = {}, variants?: string) => {
    class ActionModel extends foundry.abstract.DataModel<DataSchema, null> {
      static override defineSchema(): DataSchema { return fields(); }
    }
    Object.defineProperty(ActionModel, "name", { value: `${key}ActionModel` });
    setActionModel(key, ActionModel, initial, variants);
  };
  const BY = (key: string) => select(F("by"), words(key, "by", ["attacker", "bearer"], true));
  const MODIFIERS = ["advantage", "disadvantage"];
  /** A tick's card (an effect's turn): its flavor, roll mode, kill animation and macro */
  const tickCard = (key: string) => ({ flavor: str(F("flavor")), rollMode: select(F("rollMode"), words(key, "rollMode", ["publicroll", "gmroll", "blindroll", "selfroll"])),
    killAnim: bool(F("killAnim")), macro: str(F("tickMacro")),
    magic: tri(F("tickMagic")), damageFirst: bool(F("damageFirst")), incapacitated: bool(F("incapacitated")), perStack: bool(F("perStack")) });
  /** A formula, or `{ value, units }` (a range or duration with its own units) */
  const amount = (label: string, units: Choices) => {
    const parts = group(label, { value: formula(F("value"), true), units: select(F("units"), units) });
    return new FormulaField({ ...opt, label }, { numeric: true, shape: value => isObj(value) ? parts : undefined });
  };

  // Seldom wanted: what only an effect's tick uses
  const TICK = ["flavor", "rollMode", "killAnim", "macro", "magic", "damageFirst", "incapacitated", "perStack"];
  setFormHints("midi-qol", { damage: { more: ["critical", "onSave", ...TICK] }, save: { more: TICK }, check: { more: TICK } });
  model("damage", () => ({ formula: formula(F("formula")), damageType: select("DND5E.DamageType", listed("damageTypes"), "damageType"),
    to: to("damage", ["target", "self", "attacker", "event.creature"]), critical: tri(F("critical")), as: str(F("rollAs")), label: label(),
    // An effect's tick: half or none on a save, and its card
    onSave: select(F("onSave"), words("damage", "onSave", ["half", "none", "full"])), ...tickCard("damage") }), { formula: "1d6" }, "formula=activity");
  model("heal", () => ({ formula: formula(F("formula")), healingType: select(F("healingType"), listed("healingTypes")),
    to: to("heal", ["target", "self", "event.creature"]), label: label() }), { formula: "1d6" });
  model("move", () => ({ push: formula(F("push"), true), pull: formula(F("pull"), true), slide: formula(F("slide"), true), angle: num(F("angle")),
    from: select(F("from"), words("move", "from", ["user", "bearer", "area"])), to: to("move", ["target", "self", "event.creature"]),
    place: select(F("place"), words("move", "place", ["inside", "beside", "outside"])) }), { push: 10 }, "place,pull?,slide?");
  model("opportunityAttack", () => ({}));
  model("reactionOffers", () => ({ replace: bool(F("offersReplace")), keep: str(F("offersKeep")), remove: str(F("offersRemove")), add: str(F("offersAdd")) }), { add: "" }, "replace?,keep?,remove?");
  model("end", () => ({}));
  model("restoreSlots", () => ({ level: formula(F("slotLevel")), total: formula(F("slotTotal")), maxLevel: num(F("slotMaxLevel")), label: label() }), { total: "1" }, "level?,maxLevel?");
  model("moveArea", () => ({ within: formula(F("areaWithin"), true), teleport: bool(F("teleport")) }), { within: 30 }, "teleport");
  model("roll", () => ({ formula: formula(F("formula")), as: str(F("rollAs")), label: label() }), { formula: "1d4" });
  model("tally", () => ({ name: str(F("tally")), add: formula(F("tallyAdd"), true), per: select(F("tallyPer"), words("tally", "per", ["turn", "round"])) }), { name: "total" });
  model("grantAttacks", () => ({ count: formula(F("count"), true), filter: select(F("attackFilter"), words("grantAttacks", "filter", ["weapon", "unarmed", "light"])),
    kind: select(F("window"), words("grantAttacks", "kind", ["action", "bonus", "reaction"])), spends: select(F("spends"), words("grantAttacks", "spends", ["action", "bonus", "reaction"])) }),
    { count: 2, filter: "unarmed" }, "spends?");
  model("bonus", () => ({ kind: select(F("kind"), words("bonus", "kind", ["add", "reroll", "mode", "replace", "outcome", "critical"])), rolls: rolls(),
    // add / replace
    formula: formula(F("formula")), damageType: select("DND5E.DamageType", listed("damageTypes"), "damageType"), critical: select(F("critical"), words("bonus", "critical", ["double", "never", "force"])),
    // reroll
    dice: select(F("dice"), words("bonus", "dice", ["max", "min", "choose", "ones"])), max: formula(F("diceMax"), true), keep: select(F("keep"), words("bonus", "keep", ["new", "higher", "lower", "ask"])), addFormula: formula(F("addFormula")),
    // mode / outcome
    mode: select(F("mode"), words("bonus", "mode", MODIFIERS)), success: tri(F("success")),
    when: select(F("when"), words("bonus", "when", ["failure", "success"])), spendIf: select(F("spendIf"), words("bonus", "spendIf", ["success", "failure"])),
    // A spell's activity: its slot picked in the prompt (else the lowest left is spent)
    chooseSlot: bool(F("chooseSlot")), label: label() }),
    { kind: "add", formula: "1d4" }, "kind");
  model("modifier", () => ({ mode: select(F("modifier"), words("modifier", "mode", ["advantage", "disadvantage", "noAdvantage", "noDisadvantage", "critical", "noCritical", "criticalThreshold", "fumble", "noFumble", "success", "fail", "min", "max"])),
    value: num(F("value")), rolls: rolls(), for: whom(F("for"), words("modifier", "for", ["self", "target", "attacker"], true)), label: label() }), { mode: "advantage" }, "mode");
  model("damageChange", () => ({ stage: select(F("stage"), words("damageChange", "stage", ["bonus", "flatReduction", "percentReduction", "complete"])),
    amount: formula(F("amount")), multiplier: formula(F("multiplier"), true), damageTypes: multi(F("types"), listed("damageTypes")),
    keepAt: formula(F("keepAt"), true), for: whom(F("for"), words("damageChange", "for", ["target"], true)), label: label() }), { stage: "flatReduction" }, "keepAt?,multiplier?,stage");
  const filter = group(F("what"), { spell: bool(F("filterSpell")), maxLevel: formula(F("filterMaxLevel"), true), check: bool(F("filterCheck")),
    statuses: multi(F("filterStatuses"), listed("statuses")), fromTypes: multi(F("filterFromTypes"), listed("creatureTypes")), changes: list(F("filterChanges")) });
  model("effect", () => ({ mode: select(F("effectMode"), words("effect", "mode", ["apply", "remove"])),
    what: new SelectField({ ...opt, label: F("what") }, { choices: effectRefs, stored: { [APPLIED]: { origin: "this item" } },
      shape: value => isObj(value) && !("origin" in value) ? filter : undefined }),
    to: to("effect", ["self", "target", "event.creature", "origin", "anyone", "inside"]), whole: bool(F("whole")),
    // useEnd: removed when the use that applied it ends, finished or aborted (Abjuration-Breaker)
    expiry: select(F("expiry"), words("effect", "expiry", ["sourceStart", "sourceEnd", "targetStart", "targetEnd", "turnStart", "turnEnd", "useEnd"])),
    // Ends with: concentration, or one of the item's effects (by id) as the owner has it
    dependsOn: select(F("dependsOn"), () => ({ concentration: say("DND5E.Concentration"), ...Object.fromEntries(edited.effects.map(e => [e.id, e.name ?? e.id])) })),
    // Ends with the effect on the creature given the copy that one of the owner's items applied (by its identifier: Gut Shot)
    dependsOnItem: new ComboField({ ...opt, label: F("dependsOnItem") }, { choices: actorItemChoices }),
    label: label() }), { mode: "apply", what: "prone" }, "mode,dependsOnItem?,dependsOn?");
  model("fails", () => ({ which: select(F("fails"), words("fails", "which", ["triggering", "use"])), for: many(F("failsFor"), words("fails", "for", ["targets", "self"], true)), label: label() }),
    { which: "triggering" }, "which");
  // A choice asked when the action runs: an entry's `choose` fields, and the id its answer is kept under
  model("ask", () => ({ ...choiceFields(), id: str("midi-qol.EntryEditor.Choice.idHint") }),
    { id: "choice", kind: "option", options: [] });
  const itemRef = (label: string) => new ComboField({ ...opt, label }, { choices: actorItemChoices });
  model("enchant", () => ({ item: itemRef(F("enchantItem")), profile: str(F("enchantEffect")), remove: bool(F("enchantRemove")) }), { item: "" }, "remove");
  model("abort", () => ({ reason: str(F("reason")), label: label() }));
  model("whisper", () => ({ text: str(F("text")), value: new ConditionField({ ...opt, label: F("value") }), to: to("whisper", ["self", "target", "event.creature"]), label: label() }), { text: "" });
  model("designate", () => ({ for: whom(F("for"), words("designate", "for", [], true)), label: label() }));
  model("retarget", () => ({ to: whom(F("to"), words("retarget", "to", ["self", "bearer", "choose", "none"], true)), orLose: bool(F("orLose")), label: label() }), { to: "choose" }, "to");
  model("transfer", () => ({ amount: formula(F("amount")), to: whom(F("to"), words("transfer", "to", ["origin", "bearer", "pool"], true)),
    damageType: select("DND5E.DamageType", listed("damageTypes", ["none"]), "damageType"), keep: bool(F("keep")), label: label() }), { to: "origin" }, "keep?");
  const rollFields = (key: "save" | "check") => ({
    // What is rolled: an ability (or skill) against a DC, the applying save, or an activity's
    ability: many("DND5E.Ability", configured("abilities")), ...(key === "check" ? { skill: many("DND5E.Skill", configured("skills")) } : {}),
    dc: formula(F("dc"), true), applying: bool(F("applying")), activity: select(F("activity"), activities), item: itemRef(F("activityItem")),
    // Who rolls, and how
    to: to(key, ["self", "target", "taker", "inside", "event.creature"]), by: BY(key),
    rollModifier: select(F("rollModifier"), words(key, "rollModifier", MODIFIERS)), rolls: rolls()
  });
  model("save", () => ({ ...rollFields("save"), damage: formula(F("damageOnFail")), damageType: select("DND5E.DamageType", listed("damageTypes"), "damageType"),
    onSave: select(F("onSave"), words("save", "onSave", ["half", "none", "full"])), label: label(), ...tickCard("save") }), { applying: true }, "activity?,ability?");
  model("check", () => ({ ...rollFields("check"), label: label(), ...tickCard("check") }), { ability: "str", dc: 10 }, "activity?,ability?,skill?");
  model("use", () => ({ activity: select(F("use"), activities), item: itemRef(F("activityItem")),
    to: whom(F("useTo"), () => ({ target: say("midi-qol.Entries.Option.use.target"),
      ...Object.fromEntries(["targets", "hitTargets", "missedTargets", "failedSaves", "saveTargets", "self", "near", "retarget"].map(v => [v, say(`midi-qol.TriggeredActivityTargetOptions.${v}`)])),
      area: say("midi-qol.Entries.Option.use.to.area") })),
    place: select(F("usePlace"), words("use", "place", ["target"])),
    near: group(F("near"), { within: num(F("nearWithin")), max: formula(F("nearMax")),
      of: select(F("nearOf"), words("use", "nearOf", ["self", "target"])), withTarget: bool(F("nearWithTarget")),
      disposition: select(F("nearDisposition"), () => Object.fromEntries(["any", "enemy", "ally"].map(v => [v, say(`midi-qol.Chain.Disposition.${v}`)]))) }),
    rollAs: select(F("useRollAs"), () => Object.fromEntries(["self", "firstTarget", "firstHitTarget", "firstMissedTarget", "firstSaveTarget", "firstFailedSaveTarget"].map(v => [v, say(`midi-qol.TriggeredActivityRollAsOptions.${v}`)]))),
    condition: new ConditionField({ ...opt, label: F("useCondition") }), consume: tri(F("useConsume")), configure: tri(F("useConfigure")), chain: formula(F("chain")),
    rollModifier: select(F("rollModifier"), words("use", "rollModifier", MODIFIERS)), rolls: rolls(), label: label(),
    // An ActivityOverTime change by name (an effect's turn), not an activity
    overtime: str(F("overtime")) }), { activity: "this" });
  model("cover", () => ({ level: select(F("cover"), words("cover", "level", ["none", "half", "threeQuarters", "total"])),
    ignore: multi(F("coverIgnore"), words("cover", "level", ["half", "threeQuarters", "total"])) }), { level: "half" }, "level?");
  model("perception", () => ({ invisible: tri(F("invisible")) }), {}, "invisible");
  // pass, tag: what the macro is told (macroPass, tag) in place of "entry.<event>" and "Entry": an on-use macro kept as a rule
  model("macro", () => ({ name: select(F("macro"), listed("macros")), pass: str(F("macroPass")), tag: str(F("macroTag")), ownMacro: bool(F("macroOwn")) }), { name: "ItemMacro" }, "name|ItemMacro");
  model("table", () => ({ uuid: str(F("tableUuid")), find: group(F("tableFind"), { name: str(F("tableFindName")), uuids: list(F("tableFindUuids")) }),
    formula: formula(F("formula")), id: str(F("tableId")) }), { id: "table", formula: "1d20", rows: [] });
  model("count", () => ({ counts: select(F("countKind"), words("count", "counts", ["saves", "fails"])), max: num(F("countMax")),
    mode: select(F("countMode"), words("count", "mode", ["remove", "permanent"])), replacement: str(F("countEffect")), reset: num(F("countReset")),
    only: select(F("countOnly"), words("count", "only", ["reset"])) }), { counts: "saves" });
  model("state", () => ({ values: new PairsField({ ...opt, label: F("state") }), where: select(F("stateWhere"), words("state", "where", ["area"])) }), { values: {} });
  // Hiding (with the user's check's total, or dc, as the DC to find it) and Search with the user's check
  model("hide", () => ({ dc: formula(F("hideDC"), true) }), {}, "dc?");
  model("search", () => ({}));
  model("update", () => ({ to: to("update", ["self", "target", "event.creature", "origin"]),
    document: select(F("updateDocument"), words("update", "document", ["actor", "token"])), field: str(F("updateField")), value: formula(F("value")) }),
    { field: "", value: "0" });
  // The items a choice picked ("@choices.<id>") or uuids, let go of by each creature (the itemDrop service)
  model("drop", () => ({ to: to("drop", ["self", "target", "event.creature"]), what: str(F("dropWhat")) }), { what: "@choices." });
  model("hideToken", () => ({ to: to("hideToken", ["self", "target", "event.creature"]), hidden: tri(F("hidden")) }), {}, "hidden=false");
  model("change", () => ({ spellLevel: formula(F("spellLevel")), activation: select(F("activation"), listed("activationTypes")),
    range: amount(F("range"), configured("distanceUnits")), duration: amount(F("duration"), configured("timePeriods")),
    components: multi(F("components"), () => Object.fromEntries(["none", "vocal", "somatic", "material"].map(c => [c, say(`midi-qol.Sentence.Condition.Component.${c}`)]))),
    school: select(F("school"), listed("spellSchools")), damageDie: num(F("damageDie")), saveDC: formula(F("saveDC")),
    retype: group(F("retype"), { from: multi(F("damageTypeFrom"), listed("damageTypes")), to: select(F("damageTypeTo"), listed("damageTypes"), "damageType") }) }), { damageDie: 12 });
}
