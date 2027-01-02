import { creatureLabel, creatureSentence, knownCreature } from "./creatureWords.js";
import { optionList } from "./editorServices.js";
import { setActionModel } from "./engine.js";
import { modelFields } from "./modelFields.js";
import { choiceFields } from "./entryModel.js";
import { registeredGenericActions } from "../../services/genericActions/registry.js";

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
  [APPLIED]: say("midi-qol.EntryEditor.AppliedByItem"),
  dependsOn: say("midi-qol.EntryEditor.DependsOn")
});
/** An effect reference in words: the edited item's effect by its id (its name), a status by its name, else as stored */
export function effectRefName(ref: string): string {
  const own = edited.effects.find(e => e.id === ref)?.name;
  if (own) return own;
  const status = CONFIG.statusEffects.find(s => s.id === ref);
  return status?.name ? say(status.name) : ref;
}
// The roll kinds a bonus or modifier is asked about (services/rollBonuses/rules.ts BonusRollKind)
const ROLL_KINDS = ["attack", "damage", "save", "check", "skill", "tool", "ac", "death", "concentration"];

/** The models, made once Foundry's fields exist */
export function registerMidiActionModels(): void {
  const f = foundry.data.fields;
  const { FormulaField, ListField, ManyField, ComboField, SelectField, TriStateField, ConditionField } = modelFields();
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
  // Every action that names creatures offers the same ones (the resolver takes them everywhere): its own first
  const CREATURES = ["target", "targets", "self", "source", "origin", "sustainer", "roller"];
  const to = (action: string, values: readonly string[], all = true) => whom(F("to"), words(action, "to", all ? [...values, ...CREATURES.filter(c => !values.includes(c))] : values, true));
  /** Where a move is measured from: a creature word reads "from <the creature>" unless it has its own words */
  const moveFrom: Choices = () => Object.fromEntries(["source", "self", "target", "origin", "area"].map(value => {
    const own = `midi-qol.Entries.Option.move.from.${value}`;
    return [value, has(own) ? say(own) : game.i18n?.format("midi-qol.Entries.Option.move.from.creature", { creature: creatureSentence(value) }) ?? value];
  }));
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
  const BY = (key: string) => select(F("by"), words(key, "by", ["source", "self", "roller"], true));
  const MODIFIERS = ["advantage", "disadvantage"];
  /** A tick's card (an effect's turn): its flavor, roll mode, kill animation and macro */
  const tickCard = (key: string) => ({ flavor: str(F("flavor")), rollMode: select(F("rollMode"), words(key, "rollMode", ["publicroll", "gmroll", "blindroll", "selfroll"])),
    killAnim: bool(F("killAnim")), macro: str(F("tickMacro")),
    magic: tri(F("tickMagic")), damageFirst: bool(F("damageFirst")), incapacitated: bool(F("incapacitated")), perStack: bool(F("perStack")) });
  /** A formula, or `{ value, units }` (a range or duration with its own units) */
  /** A use's `consume`: yes/no, or by part (lib/useConsume.ts) in dnd5e's words */
  const consumeParts = group(F("useConsume"), { action: tri("DND5E.Action"), bonusAction: tri("DND5E.BonusAction"), reaction: tri("DND5E.Reaction"),
    resources: tri("DND5E.CONSUMPTION.FIELDS.consumption.targets.label"), spellSlot: tri("DND5E.CONSUMPTION.FIELDS.consumption.spellSlot.label") });
  const consume = () => new TriStateField({ ...opt, label: F("useConsume") }, { shape: value => isObj(value) ? consumeParts : undefined });
  const amount = (label: string, units: Choices) => {
    const parts = group(label, { value: formula(F("value"), true), units: select(F("units"), units) });
    return new FormulaField({ ...opt, label }, { numeric: true, shape: value => isObj(value) ? parts : undefined });
  };

  model("damage", () => ({ formula: formula(F("formula")), damageType: select("DND5E.DamageType", listed("damageTypes", ["maximum"]), "damageType"),
    to: to("damage", ["target", "targets", "self", "source"]), critical: tri(F("critical")), as: str(F("rollAs")), label: label(),
    // An effect's tick: half or none on a save, and its card
    onSave: select(F("onSave"), words("damage", "onSave", ["half", "none", "full"])), ...tickCard("damage") }), { formula: "1d6" }, "formula=activity");
  model("heal", () => ({ formula: formula(F("formula")), healingType: select(F("healingType"), listed("healingTypes")),
    to: to("heal", ["target", "targets", "self", "source"]), label: label() }), { formula: "1d6" });
  model("move", () => ({ push: formula(F("push"), true), pull: formula(F("pull"), true), slide: formula(F("slide"), true), angle: num(F("angle")),
    from: whom(F("from"), moveFrom), to: to("move", ["target", "targets", "self", "source"]),
    place: select(F("place"), words("move", "place", ["inside", "beside", "outside"])), as: str(F("rollAs")) }), { push: 10 }, "place,pull?,slide?");
  model("opportunityAttack", () => ({}));
  model("reactionOffers", () => ({ replace: bool(F("offersReplace")), keep: str(F("offersKeep")), remove: str(F("offersRemove")), add: str(F("offersAdd")) }), {}, "replace?,keep?,remove?");
  model("end", () => ({}));
  model("take", () => ({ rule: str(F("takeRule")), label: label() }), { rule: "" });
  model("restore", () => ({ what: select(F("restoreWhat"), words("restore", "what", ["slots", "uses"])), to: to("restore", ["self", "target", "source"]),
    level: formula(F("slotLevel")), total: formula(F("slotTotal")), maxLevel: num(F("slotMaxLevel")),
    item: str(F("restoreItem")), activity: str(F("restoreActivity")), amount: formula(F("restoreAmount")), label: label() }), { what: "slots", total: "1" }, "what=uses,level?,maxLevel?");
  model("spendSlot", () => ({ level: formula(F("slotLevel")), item: str(F("activityItem")), label: label() }), { level: "1" }, "item?");
  model("spend", () => ({ kind: select(F("kind"), words("grantAttacks", "kind", ["action", "bonus", "reaction"])), to: to("spend", ["self", "target", "source"]), label: label() }), { kind: "reaction" });
  model("hitDice", () => ({ count: formula(F("count"), true), as: str(F("rollAs")), to: to("hitDice", ["self", "target", "source"]), label: label() }), { count: "1" });
  model("moveArea", () => ({ within: formula(F("areaWithin"), true), teleport: bool(F("teleport")) }), { within: 30 }, "teleport");
  model("roll", () => ({ formula: formula(F("formula")), as: str(F("rollAs")), label: label() }), { formula: "1d4" });
  model("counter", () => ({ name: str(F("counterName")), add: formula(F("counterAdd"), true), set: formula(F("counterSet"), true),
    where: select(F("counterWhere"), words("counter", "where", ["effect", "area", "creature"])), per: select(F("counterPer"), words("counter", "per", ["turn", "round"])) }), { name: "total", add: "1" });
  model("grantAttacks", () => ({ count: formula(F("count"), true), filter: select(F("attackFilter"), words("grantAttacks", "filter", ["weapon", "unarmed", "light"])),
    kind: select(F("window"), words("grantAttacks", "kind", ["action", "bonus", "reaction"])), spends: select(F("spends"), words("grantAttacks", "spends", ["action", "bonus", "reaction"])) }),
    { count: 2, filter: "unarmed" }, "spends?");
  model("bonus", () => ({ kind: select(F("kind"), words("bonus", "kind", ["add", "reroll", "mode", "replace", "outcome", "critical", "activity"])), rolls: rolls(),
    // The item's activity it costs, else the rule's; kind activity: the activity added to the use (Divine Smite's Fiend/Undead die)
    activity: select(F("activity"), itemActivityChoices),
    // add / replace
    formula: formula(F("formula")), damageType: select("DND5E.DamageType", listed("damageTypes"), "damageType"), critical: select(F("critical"), words("bonus", "critical", ["double", "never", "force"])),
    // reroll
    dice: select(F("dice"), words("bonus", "dice", ["max", "min", "choose", "ones"])), max: formula(F("diceMax"), true), keep: select(F("keep"), words("bonus", "keep", ["new", "higher", "lower"])), addFormula: formula(F("addFormula")),
    // mode / outcome
    mode: select(F("mode"), words("bonus", "mode", MODIFIERS)), success: tri(F("success")),
    when: select(F("when"), words("bonus", "when", ["failure", "success"])), spendIf: select(F("spendIf"), words("bonus", "spendIf", ["success", "failure"])),
    label: label() }),
    { kind: "add", formula: "1d4" }, "kind");
  model("modifier", () => ({ mode: select(F("modifier"), words("modifier", "mode", ["advantage", "disadvantage", "noAdvantage", "noDisadvantage", "critical", "noCritical", "criticalThreshold", "fumble", "noFumble", "success", "fail", "min", "max"])),
    value: num(F("value")), rolls: rolls(), to: to("modifier", ["self", "target", "targets", "source"]), label: label() }), { mode: "advantage" }, "mode");
  model("damageChange", () => ({ stage: select(F("stage"), words("damageChange", "stage", ["bonus", "flatReduction", "percentReduction", "complete"])),
    amount: formula(F("amount")), multiplier: formula(F("multiplier"), true), damageTypes: multi(F("types"), listed("damageTypes")),
    keepAt: formula(F("keepAt"), true), to: to("damageChange", ["target", "targets"], false), label: label() }), { stage: "flatReduction" }, "keepAt?,multiplier?,stage");
  const filter = group(F("what"), { spell: bool(F("filterSpell")), maxLevel: formula(F("filterMaxLevel"), true), check: bool(F("filterCheck")),
    statuses: multi(F("filterStatuses"), listed("statuses")), fromTypes: multi(F("filterFromTypes"), listed("creatureTypes")), changes: list(F("filterChanges")) });
  model("effect", () => ({ mode: select(F("effectMode"), words("effect", "mode", ["apply", "remove"])),
    what: new SelectField({ ...opt, label: F("what") }, { choices: effectRefs, stored: { [APPLIED]: { origin: "this item" } },
      shape: value => isObj(value) && !("origin" in value) ? filter : undefined }),
    to: to("effect", ["self", "target", "targets", "source", "origin", "anyone", "inside"]), whole: bool(F("whole")),
    // useEnd: removed when the use that applied it ends, finished or aborted (Abjuration-Breaker)
    expiry: select(F("expiry"), words("effect", "expiry", ["sourceStart", "sourceEnd", "targetStart", "targetEnd", "turnStart", "turnEnd", "useEnd"])),
    // Ends with: concentration, one of the item's effects (by id) as the owner has it, or a condition the owner has
    dependsOn: select(F("dependsOn"), () => ({ concentration: say("DND5E.Concentration"), ...Object.fromEntries(edited.effects.map(e => [e.id, e.name ?? e.id])), ...listed("statuses")() })),
    // Ends with the effect on the creature given the copy that one of the owner's items applied (by its identifier: Gut Shot)
    dependsOnItem: new ComboField({ ...opt, label: F("dependsOnItem") }, { choices: actorItemChoices }),
    label: label() }), { mode: "apply", what: "prone" }, "mode,dependsOnItem?,dependsOn?");
  model("fails", () => ({ which: select(F("fails"), words("fails", "which", ["triggering", "use"])), to: many(F("failsFor"), words("fails", "to", ["targets", "self"], true)), label: label() }),
    { which: "triggering" }, "which");
  // A choice asked when the action runs: an entry's `choose` fields, and the id its answer is kept under
  model("ask", () => ({ ...choiceFields(), id: str("midi-qol.EntryEditor.Choice.idHint") }),
    { id: "choice", kind: "option", options: [] });
  const itemRef = (label: string) => new ComboField({ ...opt, label }, { choices: actorItemChoices });
  model("enchant", () => ({ item: itemRef(F("enchantItem")), profile: str(F("enchantEffect")), remove: bool(F("enchantRemove")) }), { item: "" }, "remove");
  model("abort", () => ({ reason: str(F("reason")), label: label() }));
  model("tell", () => ({ text: str(F("text")), value: new ConditionField({ ...opt, label: F("value") }), page: str(F("tellPage")), to: to("tell", ["self", "target", "targets", "source", "gm", "all"]), label: label() }), { text: "" });
  model("designate", () => ({ to: to("designate", [], false), label: label() }));
  model("retarget", () => ({ to: whom(F("to"), words("retarget", "to", ["self", "choose", "none"], true)), orLose: bool(F("orLose")), label: label() }), { to: "choose" }, "to");
  model("transfer", () => ({ amount: formula(F("amount")), to: whom(F("to"), words("transfer", "to", ["origin", "self", "pool"], true)),
    damageType: select("DND5E.DamageType", listed("damageTypes", ["none"]), "damageType"), keep: bool(F("keep")), label: label() }), { to: "origin" }, "keep?");
  const rollFields = (key: "save" | "check") => ({
    // What is rolled: an ability (or skill) against a DC, or the applying save
    ability: many("DND5E.Ability", configured("abilities")), ...(key === "check" ? { skill: many("DND5E.Skill", configured("skills")) } : {}),
    dc: formula(F("dc"), true), ...(key === "save" ? { applying: bool(F("applying")) } : {}),
    // Who rolls
    to: to(key, ["self", "target", "targets", "source", "inside"]), by: BY(key)
  });
  model("save", () => ({ ...rollFields("save"), damage: formula(F("damageOnFail")), damageType: select("DND5E.DamageType", listed("damageTypes"), "damageType"),
    onSave: select(F("onSave"), words("save", "onSave", ["half", "none", "full"])), label: label(), ...tickCard("save") }), { ability: "dex", dc: 10 }, "ability?");
  model("check", () => ({ ...rollFields("check"), label: label(), ...tickCard("check") }), { ability: "str", dc: 10 }, "ability?,skill?");
  model("use", () => ({ activity: select(F("use"), activities), item: itemRef(F("activityItem")),
    to: whom(F("useTo"), () => ({ target: say("midi-qol.Entries.Option.use.target"),
      ...Object.fromEntries(["targets", "hitTargets", "missedTargets", "failedSaves", "saveTargets", "self", "near", "retarget"].map(v => [v, say(`midi-qol.TriggeredActivityTargetOptions.${v}`)])),
      area: say("midi-qol.Entries.Option.use.to.area"), ...Object.fromEntries(["source", "origin", "roller"].map(v => [v, creatureLabel(v)])) })),
    place: select(F("usePlace"), words("use", "place", ["target", "area", "random"])), within: num(F("useWithin")),
    near: group(F("near"), { within: num(F("nearWithin")), max: formula(F("nearMax")),
      of: select(F("nearOf"), words("use", "nearOf", ["self", "target"])), withTarget: bool(F("nearWithTarget")), withSelf: bool(F("nearWithSelf")),
      wallsBlock: new f.BooleanField({ required: false, initial: true, label: "midi-qol.rangeTargetOptions.wallsBlock" }),
      disposition: select(F("nearDisposition"), () => Object.fromEntries(["any", "enemy", "ally"].map(v => [v, say(`midi-qol.Chain.Disposition.${v}`)]))) }),
    rollAs: select(F("useRollAs"), () => Object.fromEntries(["self", "firstTarget", "firstHitTarget", "firstMissedTarget", "firstSaveTarget", "firstFailedSaveTarget"].map(v => [v, say(`midi-qol.TriggeredActivityRollAsOptions.${v}`)]))),
    condition: new ConditionField({ ...opt, label: F("useCondition") }), consume: consume(), configure: tri(F("useConfigure")), chain: formula(F("chain")),
    rollModifier: select(F("rollModifier"), words("use", "rollModifier", MODIFIERS)), rolls: rolls(), label: label(),
    ability: select(F("useAbility"), () => ({ spellcasting: say("DND5E.Spellcasting"), ...configured("abilities")() })),
    // An ActivityOverTime change by name (an effect's turn), not an activity
    overtime: str(F("overtime")) }), { activity: "this" });
  model("cover", () => ({ level: select(F("cover"), words("cover", "level", ["none", "half", "threeQuarters", "total"])),
    ignore: multi(F("coverIgnore"), words("cover", "level", ["half", "threeQuarters", "total"])) }), { level: "half" }, "level?");
  model("perception", () => ({ invisible: tri(F("invisible")) }), {}, "invisible");
  // pass, tag: what the macro is told (macroPass, tag) in place of "entry.<event>" and "Entry": an on-use macro kept as a rule
  model("macro", () => ({ name: select(F("macro"), listed("macros")), pass: str(F("macroPass")), tag: str(F("macroTag")), ownMacro: bool(F("macroOwn")) }), { name: "ItemMacro" }, "name|ItemMacro");
  model("table", () => ({ uuid: str(F("tableUuid")), find: group(F("tableFind"), { name: str(F("tableFindName")), uuids: list(F("tableFindUuids")) }),
    formula: formula(F("formula")), id: str(F("tableId")), as: str(F("rollAs")),
    speaker: whom(F("tableSpeaker"), words("table", "speaker", ["self", "target", "source", "origin"], true)) }), { id: "table", formula: "1d20", rows: [] });
  model("count", () => ({ counts: select(F("countKind"), words("count", "counts", ["saves", "fails"])), max: num(F("countMax")),
    mode: select(F("countMode"), words("count", "mode", ["remove", "permanent"])), replacement: str(F("countEffect")), reset: num(F("countReset")),
    only: select(F("countOnly"), words("count", "only", ["reset"])) }), { counts: "saves" });
  // A generic action taken by the rule's creature, already paid for; a search with no check of a use's (one that takes time)
  model("act", () => ({ action: select("midi-qol.Entries.Form.ActionType", () => Object.fromEntries(registeredGenericActions().map(action => [action.id, action.label]))),
    to: to("act", ["target", "self"]) }), { action: "midi-qol.hide" });
  model("search", () => ({ take: formula(F("searchTake"), true), rolls: formula(F("searchRolls"), true) }), { take: "20" }, "take?,rolls?");
  model("update", () => ({ to: to("update", ["self", "target", "targets", "source", "origin"]),
    document: select(F("updateDocument"), words("update", "document", ["actor", "token", "item"])), field: str(F("updateField")), value: formula(F("value")),
    delete: bool("DND5E.ItemDelete") }),
    { field: "", value: "0" });
  // The items a choice picked ("@choices.<id>") or uuids, let go of by each creature (the itemDrop service)
  model("drop", () => ({ to: to("drop", ["self", "target", "targets", "source"]), what: str(F("dropWhat")) }), { what: "@choices." });
  model("show", () => ({ to: to("show", ["self", "target", "targets", "source"]), hidden: tri(F("hidden")) }), {}, "hidden=false");
  model("dismiss", () => ({ to: to("dismiss", ["self", "target", "targets", "source"]) }), {});
  model("change", () => ({ spellLevel: formula(F("spellLevel")), activation: select(F("activation"), listed("activationTypes")),
    range: amount(F("range"), configured("distanceUnits")), duration: amount(F("duration"), configured("timePeriods")),
    components: multi(F("components"), () => Object.fromEntries(["none", "vocal", "somatic", "material"].map(c => [c, say(`midi-qol.Sentence.Condition.Component.${c}`)]))),
    school: select(F("school"), listed("spellSchools")), damageDie: num(F("damageDie")), saveDC: formula(F("saveDC")),
    retype: group(F("retype"), { from: multi(F("damageTypeFrom"), listed("damageTypes")), to: select(F("damageTypeTo"), listed("damageTypes"), "damageType") }) }));
}
