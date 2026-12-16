import { i18n } from "../../midi-qol.js";
import { tagDefinition, tagNames } from "../lib/tags.js";
import { conditionProblem, unknownNames } from "../lib/entries/conditionPhrases.js";
import { conditionText } from "../lib/entries/conditionVocabulary.js";
import { conditionHelpers, createConditionData } from "../utils.js";

const { ApplicationV2, HandlebarsApplicationMixin } = foundry.applications.api;

interface ConditionEditorOptions {
  value: string;
  key: string;
  effect?: ActiveEffect;
  label?: string;
  parent: Actor | Item | null;
  onSubmit: (value: string) => void;
  onCancel: () => void;
}

/**
 * A completion tree of the condition sandbox (createConditionData() and asyncMySafeEval()), assuming a workflow, as
 * all advantage/disadvantage/grants flags have. Reuses the macro-autocomplete tree's entries where it has them.
 */
/** dnd5e's creature types, as conditions read them (lower case ids) */
const creatureTypeList = () => Object.keys(CONFIG.DND5E?.creatureTypes ?? {}).join(", ");
/** What `kinds` holds: the values isA tests for */
const kindsInfo = (who: string) => `Everything ${who} is, lower case: its type (${creatureTypeList()}), each subtype and its species' name and identifier (elf, high-elf). kinds.has("undead"), or isA("undead")`;
const isAInfo = () => `Whether a creature is any of these (one of its kinds: ${creatureTypeList()}, a subtype, a species): isA("elf", "fiend") for the condition's creature (the target), isA(source, "undead") for a named one`;

/** A completion for a value of condition data, its kind from the value (a lazily made field is not made to find it) */
function fieldCompletion(holder: object, key: string, info: string): Record<string, any> {
  const descriptor = Object.getOwnPropertyDescriptor(holder, key);
  const value = descriptor && !descriptor.get ? descriptor.value : undefined;
  const detail = descriptor?.get ? "lazy" : value instanceof Set ? "Set" : Array.isArray(value) ? "array" : value === null ? "null" : typeof value;
  return { type: typeof value === "function" ? "function" : "property", detail, info };
}

/**
 * The condition data midi makes for the edited document's actor (the actor as its own target): every field it has is
 * offered, so a field added to createConditionData is offered without a change here
 */
function sampleConditionData(parent: Actor | Item | null | undefined): Record<string, any> {
  const actor = parent instanceof Actor ? parent : parent?.parent instanceof Actor ? parent.parent : (game.user?.character ?? game.actors?.contents[0]);
  if (!actor) return {};
  try {
    return createConditionData({ actor: actor as Actor.Implementation, target: actor as Actor.Implementation, item: parent instanceof Item ? parent : undefined }) as Record<string, any>;
  } catch {
    return {};
  }
}

function buildConditionCompletions(api: any, parent?: Actor | Item | null): Record<string, any> {
  const completions: Record<string, any> = {};
  const tree = api.tree;

  /** A shallow copy of a tree entry with overrides and extra children */
  function cloneWithExtras(
    treeEntry: any,
    overrides?: Record<string, any>,
    extraChildren?: Record<string, any>
  ): Record<string, any> {
    if (!treeEntry) return overrides ?? {};
    const entry: Record<string, any> = { ...treeEntry, ...overrides };
    if (extraChildren) {
      entry.children = { ...(treeEntry.children ?? {}), ...extraChildren };
    }
    return entry;
  }

  // getRollData() fields, at the root and on target
  const actorSystemChildren = tree.actor?.children?.system?.children ?? {};

  completions.isAttuned = { type: "property", detail: "boolean", info: "Whether the triggering item is attuned" };
  completions.options = { type: "property", detail: "object", info: "Roll options passed to the evaluation" };
  completions.isConcentrationCheck = { type: "property", detail: "boolean", info: "Whether this is a concentration check" };
  completions.isDeathSave = { type: "property", detail: "boolean", info: "Whether this is a death saving throw" };

  // A plain object, not the Actor: createConditionData sets only these three
  completions.actor = {
    type: "property",
    detail: "object",
    info: "Actor sub-object (raceOrType, typeOrRace, isCombatTurn only)",
    children: {
      raceOrType: { type: "property", detail: "string", info: "Race (PCs) or creature type (NPCs)" },
      typeOrRace: { type: "property", detail: "string", info: "Creature type (NPCs) or race (PCs)" },
      kinds: { type: "property", detail: "Set<string>", info: kindsInfo("it") },
      isCombatTurn: { type: "property", detail: "boolean", info: "Whether it's this actor's combat turn" },
    }
  };

  completions.items = { type: "property", detail: "array", info: "All actor item roll data (array)" };
  completions.equippedItems = { type: "property", detail: "array", info: "Equipped item roll data (array)" };
  completions.worldTime = { type: "property", detail: "number", info: "Current world time (game.time.worldTime)" };

  // { get system(), ...target.getRollData() }: getRollData() puts abilities, attributes... at its root
  const actorSystemEntry = tree.actor?.children?.system;
  completions.target = {
    type: "property",
    detail: "object",
    info: "Target data (getRollData spread + condition fields)",
    children: {
      ...actorSystemChildren,
      system: actorSystemEntry
        ? cloneWithExtras(actorSystemEntry, { info: "Target actor's system data (getter)" })
        : { type: "property", detail: "object", info: "Target actor's system data (getter)" },
      raceOrType: { type: "property", detail: "string", info: "Target's race or creature type" },
      typeOrRace: { type: "property", detail: "string", info: "Target's creature type or race" },
      kinds: { type: "property", detail: "Set<string>", info: kindsInfo("the target") },
      items: { type: "property", detail: "array", info: "Target's item roll data" },
      equippedItems: { type: "property", detail: "array", info: "Target's equipped item roll data" },
      saved: { type: "property", detail: "boolean", info: "Whether target passed the save" },
      failedSave: { type: "property", detail: "boolean", info: "Whether target failed the save" },
      superSaver: { type: "property", detail: "boolean", info: "Whether target is a super saver" },
      semiSuperSaver: { type: "property", detail: "boolean", info: "Whether target is a semi-super saver" },
      isHit: { type: "property", detail: "boolean", info: "Whether target was hit by the attack" },
      isHitEC: { type: "property", detail: "boolean", info: "Whether target was hit (EC)" },
      canSense: { type: "property", detail: "boolean", info: "Whether target can sense the attacker" },
      canSee: { type: "property", detail: "boolean", info: "Whether target can see the attacker" },
      isCombatTurn: { type: "property", detail: "boolean", info: "Whether it's the target's combat turn" },
      name: { type: "property", detail: "string", info: "The target's name (its token's)" },
      effects: { type: "property", detail: "array", info: "The target's active effects: { name, origin, statuses }" },
      sizeRank: { type: "property", detail: "number", info: "The target's size, tiny 0 to gargantuan 5" },
    }
  };

  completions.targetUuid = { type: "property", detail: "string", info: "Target token document UUID" };
  completions.targetId = { type: "property", detail: "string", info: "Target token ID" };
  completions.targetActorUuid = { type: "property", detail: "string", info: "Target actor UUID" };
  completions.targetActorId = { type: "property", detail: "string", info: "Target actor ID" };
  completions.raceOrType = { type: "property", detail: "string", info: "Target's race or creature type" };
  completions.typeOrRace = { type: "property", detail: "string", info: "Target's creature type or race" };
  completions.kinds = { type: "property", detail: "Set<string>", info: kindsInfo("the target") };

  completions.canSense = { type: "property", detail: "boolean", info: "Whether actor can sense the target" };
  completions.canSee = { type: "property", detail: "boolean", info: "Whether actor can see the target" };

  completions.humanoid = { type: "property", detail: "string[]", info: "Array of humanoid race/type strings" };
  completions.tokenUuid = { type: "property", detail: "string", info: "Actor's token document UUID" };
  completions.tokenId = { type: "property", detail: "string", info: "Actor's token ID (deprecated)" };

  completions.workflow = cloneWithExtras(tree.workflow,
    { info: "The active midi-qol Workflow instance" }
  );
  completions.w = cloneWithExtras(tree.workflow,
    { detail: "Workflow", info: "Alias for workflow" }
  );

  completions.activity = cloneWithExtras(tree.activity,
    { info: "The workflow's triggering activity" }
  );
  completions.a = cloneWithExtras(tree.activity,
    { detail: "Activity", info: "Alias for activity" }
  );
  completions.otherDamageActivity = cloneWithExtras(tree.activity,
    { detail: "Activity", info: "Other/versatile damage activity" }
  );

  completions.riderStatuses = { type: "property", detail: "object", info: "Status effects from applied effect riders ({status: true})" };
  completions.hasSave = { type: "property", detail: "boolean", info: "Whether the workflow includes a save" };
  completions.shouldRollDamage = { type: "property", detail: "boolean", info: "Whether damage should be rolled" };
  completions.hasAttack = { type: "property", detail: "boolean", info: "Whether the activity has an attack roll" };
  completions.hasDamage = { type: "property", detail: "boolean", info: "Whether the activity deals damage" };

  // The item's getRollData().item, not the Item
  const itemSystemChildren = tree.item?.children?.system?.children ?? {};
  completions.item = {
    type: "property",
    detail: "object",
    info: "Item roll data (from getRollData().item, not the full Item document)",
    children: {
      ...itemSystemChildren,
      actionType: { type: "property", detail: "string", info: "Activity action type (mwak, rsak, save, etc.)" },
    }
  };

  completions.damageTypes = { type: "property", detail: "object", info: "Damage types from the roll ({type: true})" };
  completions.defaultDamageType = { type: "property", detail: "object", info: "Default damage type from the roll" };

  completions.combatRound = { type: "property", detail: "number", info: "Current combat round number" };
  completions.combatTurn = { type: "property", detail: "number", info: "Current combat turn number" };
  completions.combatTime = { type: "property", detail: "number", info: "Combat time (round + turn/100)" };
  completions.isCombatTurn = { type: "property", detail: "boolean", info: "Whether it's the actor's combat turn" };

  if (tree.CONFIG) completions.CONFIG = cloneWithExtras(tree.CONFIG);
  if (tree.CONST) completions.CONST = cloneWithExtras(tree.CONST);

  // The sandbox's helpers, from the table it is built from
  for (const [name, helper] of Object.entries(conditionHelpers())) completions[name] = { type: helper.detail.startsWith("(") ? "function" : "property", detail: helper.detail, info: helper.info };
  if (tree.Roll) completions.Roll = cloneWithExtras(tree.Roll, { info: completions.Roll?.info });
  if (completions.combat) completions.combat = cloneWithExtras(tree.game?.children?.combat ?? tree.combat, completions.combat);
  // getRollData() fields are at the root too (abilities.str.mod)
  if (actorSystemChildren) {
    for (const [key, value] of Object.entries(actorSystemChildren as Record<string, any>)) {
      if (!completions[key]) {
        completions[key] = value;
      }
    }
  }

  // What the condition data has that isn't described above
  const sample = sampleConditionData(parent);
  for (const key of Object.keys(sample)) completions[key] ??= fieldCompletion(sample, key, "Condition data");
  const target = sample.target;
  if (target && typeof target === "object") for (const key of Object.keys(target)) completions.target.children[key] ??= fieldCompletion(target, key, "The target's data");
  return completions;
}

/**
 * The Blockly editor's categories: JS code paths to completion entries, only what the condition sandbox has.
 */
function buildBlocklyCategories(api: any): Record<string, Record<string, any>> {
  // getRollData() puts system data at its root: actor.abilities.str.mod, not actor.system.abilities.str.mod
  const actorSystemChildren = api.tree?.actor?.children?.system?.children ?? {};

  const itemSystemChildren = api.tree?.Item5e?.children?.system?.children
    ?? api.tree?.item?.children?.system?.children ?? {};

  const activityChildren = api.tree?.activity?.children ?? {};

  // items[0].name ... equippedItems[4].level
  function buildArrayItemChildren(): Record<string, any> {
    const indexed: Record<string, any> = {};
    for (let i = 0; i <= 4; i++) {
      indexed[String(i)] = {
        type: "property",
        detail: "object",
        info: `Item at index ${i} (item.getRollData() format)`,
        children: itemSystemChildren,
      };
    }
    return indexed;
  }

  const actorEntries: Record<string, any> = {
    "actor.raceOrType": { type: "property", detail: "string", info: "Race (PCs) or creature type (NPCs)" },
    "actor.typeOrRace": { type: "property", detail: "string", info: "Creature type (NPCs) or race (PCs)" },
    "actor.isCombatTurn": { type: "property", detail: "boolean", info: "Whether it's this actor's combat turn" },
    canSee: { type: "property", detail: "boolean", info: "Whether actor can see the target" },
    canSense: { type: "property", detail: "boolean", info: "Whether actor can sense the target" },
    equippedItems: { type: "property", detail: "object[]", info: "Actor's equipped items (item.getRollData() format)", children: buildArrayItemChildren() },
    isAttuned: { type: "property", detail: "boolean", info: "Whether the triggering item is attuned" },
    items: { type: "property", detail: "object[]", info: "Actor's items (item.getRollData() format)", children: buildArrayItemChildren() },
    tokenUuid: { type: "property", detail: "string", info: "Actor's token document UUID" },
  };
  // System subtrees as namespace blocks (actor.abilities...)
  for (const [key, entry] of Object.entries(actorSystemChildren as Record<string, any>)) {
    const children = entry?.children ?? entry?.instanceChildren;
    if (children && Object.keys(children).length > 0) {
      actorEntries[`actor.${key}`] = { ...entry, children };
    }
  }

  const targetEntries: Record<string, any> = {
    "target.canSee": { type: "property", detail: "boolean", info: "Whether target can see the attacker" },
    "target.canSense": { type: "property", detail: "boolean", info: "Whether target can sense the attacker" },
    "target.equippedItems": { type: "property", detail: "object[]", info: "Target's equipped items (item.getRollData() format)", children: buildArrayItemChildren() },
    "target.failedSave": { type: "property", detail: "boolean", info: "Whether target failed the save" },
    "target.isCombatTurn": { type: "property", detail: "boolean", info: "Whether it's the target's combat turn" },
    "target.isHit": { type: "property", detail: "boolean", info: "Whether target was hit by the attack" },
    "target.isHitEC": { type: "property", detail: "boolean", info: "Whether target was hit (including EC)" },
    "target.items": { type: "property", detail: "object[]", info: "Target's items (item.getRollData() format)", children: buildArrayItemChildren() },
    "target.raceOrType": { type: "property", detail: "string", info: "Target's race or creature type" },
    "target.saved": { type: "property", detail: "boolean", info: "Whether target passed the save" },
    "target.semiSuperSaver": { type: "property", detail: "boolean", info: "Whether target is a semi-super saver" },
    "target.superSaver": { type: "property", detail: "boolean", info: "Whether target is a super saver" },
    "target.typeOrRace": { type: "property", detail: "string", info: "Target's creature type or race" },
    raceOrType: { type: "property", detail: "string", info: "Target's race or creature type" },
    targetActorUuid: { type: "property", detail: "string", info: "Target actor UUID" },
    targetUuid: { type: "property", detail: "string", info: "Target token document UUID" },
    typeOrRace: { type: "property", detail: "string", info: "Target's creature type or race" },
  };
  for (const [key, entry] of Object.entries(actorSystemChildren as Record<string, any>)) {
    const children = entry?.children ?? entry?.instanceChildren;
    if (children && Object.keys(children).length > 0) {
      targetEntries[`target.${key}`] = { ...entry, children };
    }
  }

  return {
    "Actor Data": actorEntries,
    "Target Data": targetEntries,
    "Workflow": {
      hasAttack: { type: "property", detail: "boolean", info: "Whether the activity has an attack roll" },
      hasDamage: { type: "property", detail: "boolean", info: "Whether the activity deals damage" },
      hasSave: { type: "property", detail: "boolean", info: "Whether the workflow includes a save" },
      isConcentrationCheck: { type: "property", detail: "boolean", info: "Whether this is a concentration check" },
      isDeathSave: { type: "property", detail: "boolean", info: "Whether this is a death saving throw" },
      item: { type: "property", detail: "object", info: "Triggering item (item.getRollData() format)", children: itemSystemChildren },
      shouldRollDamage: { type: "property", detail: "boolean", info: "Whether damage should be rolled" },
      "workflow.activity": { type: "variable", detail: "Activity", info: "The workflow's triggering activity", children: activityChildren },
    },
    "World": {
      worldTime: { type: "property", detail: "number", info: "Current world time (game.time.worldTime)" },
    },
    "Combat": {
      combatRound: { type: "property", detail: "number", info: "Current combat round number" },
      combatTime: { type: "property", detail: "number", info: "Combat time (round + turn/100)" },
      combatTurn: { type: "property", detail: "number", info: "Current combat turn number" },
      isCombatTurn: { type: "property", detail: "boolean", info: "Whether it's the actor's combat turn" },
    },
    "Functions": Object.fromEntries(Object.entries(conditionHelpers()).filter(([, helper]) => helper.detail.startsWith("("))
      .map(([name, helper]) => [name, { type: "function", detail: helper.detail, info: helper.info }])),
  };
}

type Completion = { type: string, detail?: string, info?: string, children?: Record<string, Completion> };
const prop = (detail: string, info: string, children?: Record<string, Completion>): Completion => ({ type: "property", detail, info, ...(children ? { children } : {}) });
const fn = (detail: string, info: string): Completion => ({ type: "function", detail, info });

/**
 * What entries, reactions and tags add to a condition (lib/entries/conditionData.ts, lib/reactionReach.ts), the tags
 * from their registry so a module's are offered as soon as it registers them.
 */
export function entryCompletions(): Record<string, Completion> {
  const tags: Record<string, Completion> = {};
  for (const name of tagNames()) {
    const [group, ...rest] = name.split(".");
    const definition = tagDefinition(name) as { label?: string, kind?: string } | undefined;
    tags[group] ??= prop("object", `Tags about the ${group}`, {});
    if (rest.length) tags[group].children![rest.join(".")] = prop(definition?.kind ?? "tag", definition?.label ?? name);
  }
  const creature = { token: prop("TokenDocument", "Its token"), actor: prop("Actor", "Its actor"), uuid: prop("string", "Its token's uuid") };
  const relations = (_it: string) => ({ ...creature, isSelf: prop("boolean", "It is the creature whose condition this is"), isAlly: prop("boolean", "Same disposition as you"),
    isSeen: prop("boolean", "You can see it"), seesYou: prop("boolean", "It can see you"), distance: prop("number", "Feet from you"),
    raceOrType: prop("string", "Its race (a character) or creature type"), sizeRank: prop("number", "Its size, tiny 0 to gargantuan 5") });
  return {
    tags: prop("object", "Named facts about the use, its target and its result", tags),
    // The creatures of a condition, by the same names everywhere (utils addConditionCreatures)
    source: prop("object", "The creature using the activity now (the attacker, the caster): its roll data, and how it stands to you", relations("it")),
    self: prop("object", "The creature whose condition this is: a reactor, an effect's bearer; the source itself in a use's own condition", relations("it")),
    origin: prop("object", "The creature whose use applied the effect this condition is on", relations("it")),
    reaction: prop("string", "The reaction trigger being asked about: isHit, isAttacked, preAttack, isDamaged, isSave, isCast, isOpportunity…"),
    use: prop("object", "The use the entry acts in", {
      workflow: prop("Workflow", "Its workflow"), activity: prop("Activity", "Its activity"), item: prop("Item", "Its item"), actor: prop("Actor", "Its user"),
      token: prop("TokenDocument", "Its user's token"), spellLevel: prop("number", "The level it is cast at"), targets: prop("TokenDocument[]", "Its targets"),
      choices: prop("object", "What was chosen before it, by choice id"), tags: prop("object", "Its tags (as tags.use)") }),
    event: prop("object", "What happened, for the entry's event", {
      kind: prop("string", "A roll's kind: attack, save, check, skill, tool, damage, death, concentration"), actor: prop("Actor", "Who did it"),
      creature: prop("Actor", "The creature it is about (near entries)"), creatureToken: prop("TokenDocument", "That creature's token"),
      use: prop("object", "The use it came from"), damage: prop("object", "Damage being applied (applied.<type>, hp, temp)"), status: prop("string", "The condition gained") }),
    entry: prop("object", "The entry itself", {
      owner: prop("Actor", "The actor that has it"), counts: prop("object", "Its counters (the count action)"),
      origin: prop("object", "The use that applied the effect it is on", { ...creature, item: prop("Item", "The item used"), activity: prop("Activity", "The activity used"),
        spellLevel: prop("number", "The level it was cast at"), dc: prop("number", "Its save DC") }) }),
    outcome: prop("object", "This target's outcome so far (attack, save, damage)"),
    outcomes: prop("object", "Every target's outcome, by token uuid"),
    choices: prop("object", "What was chosen before the use, by choice id"),
    takenSinceTurn: prop("object", "Damage the creature took since its last turn started, by type and total (in combat)"),
    counts: prop("object", "The counter action's counts by name (the rule's effect's, the event's area's, the creature's for the turn or round)"),
    config: prop("object", "The item's automation settings, by key"),
    creature: prop("object", "The creature the rule's event is about (the mover, the creature in an area, a near rule's creature)", relations("it")),
    near: prop("object", "The creature a near entry's event is about", { token: prop("TokenDocument", "Its token"), distance: prop("number", "Feet away"), ally: prop("boolean", "Same disposition as the holder") }),
    targets: prop("object[]", "The use's targets' roll data"),
    nearby: fn("({ within, of, filter }) => Actor[]", "Creatures within a distance"),
    canSee: fn("(a, b) => boolean", "Whether one creature sees another"),
    holding: fn("(creature, ...kinds) => boolean", "Whether a creature holds an equipped shield, weapon, simple or martial weapon (no kinds: a shield or a weapon)"),
    inside: fn("(token, holder?) => boolean", "Whether a creature is inside another (swallowed, engulfed)"),
    fitsInside: fn("(token, holder) => boolean", "Whether a creature fits inside another"),
    dice: prop("object", "Dice helpers", { duplicates: fn("(roll, faces?) => boolean", "Whether a roll has two dice showing the same") })
  };
}

/** Names any expression may use besides what a condition is given */
const JS_GLOBALS = ["Math", "Number", "String", "Array", "Object", "JSON", "Set", "Map", "Date", "RegExp", "parseInt", "parseFloat", "isNaN", "Roll", "game", "canvas",
  "CONFIG", "CONST", "foundry", "fromUuidSync", "fromUuid", "MidiQOL", "console"];

export class ConditionEditor extends HandlebarsApplicationMixin(ApplicationV2) {
  #watch: ReturnType<typeof setInterval> | undefined;

  declare originalValue: string;
  declare flagKey: string;
  declare effect: ActiveEffect | undefined;
  declare label: string | undefined;
  declare parentDoc: Actor | Item | null;
  declare onSubmitCallback: (value: string) => void;
  declare onCancelCallback: () => void;
  declare submitted: boolean;

  constructor(editorOptions: ConditionEditorOptions, appOptions?: Partial<foundry.applications.api.ApplicationV2.Configuration>) {
    super(appOptions);
    this.originalValue = editorOptions.value ?? "";
    this.flagKey = editorOptions.key;
    this.effect = editorOptions.effect;
    this.label = editorOptions.label;
    this.parentDoc = editorOptions.parent;
    this.onSubmitCallback = editorOptions.onSubmit;
    this.onCancelCallback = editorOptions.onCancel;
    this.submitted = false;
  }

  static override DEFAULT_OPTIONS: foundry.applications.api.ApplicationV2.DefaultOptions = {
    id: "midi-qol-condition-editor",
    window: {
      title: "midi-qol.ConditionEditor.Title",
      resizable: true,
      contentClasses: ["standard-form"]
    },
    position: {
      width: 650,
      height: 400,
    },
    actions: {
      save: ConditionEditor.#onSave,
      cancel: ConditionEditor.#onCancel,
    }
  };

  static override PARTS = {
    form: {
      template: "modules/midi-qol/templates/apps/ConditionEditor/conditionEditor.hbs"
    }
  };

  get title(): string {
    const name = this.effect?.name ?? this.label ?? "";
    return `${i18n("midi-qol.ConditionEditor.Title")}: ${name}`;
  }

  override async _prepareContext(options: foundry.applications.api.ApplicationV2.RenderOptions) {
    const context: Record<string, any> = await super._prepareContext(options);
    context.value = this.originalValue;
    context.key = this.flagKey;
    // Activity fields pass their field name; only an effect change's key tells the user something
    context.showKey = !!this.effect && !!this.flagKey;
    return context;
  }

  override async _onRender(context: Record<string, any>, options: foundry.applications.api.ApplicationV2.RenderOptions) {
    await super._onRender(context, options);

    const codeMirrorEl = this.element.querySelector("code-mirror") as HTMLElement | null;
    if (!codeMirrorEl) return;

    // Set as a property: an attribute would need quotes escaped
    const editorValue = this.originalValue;
    (codeMirrorEl as any).value = editorValue;

    const macroAutoComplete = (game as any).modules?.get("macro-autocomplete");
    const api = macroAutoComplete?.api;
    // What entries, reactions and tags add comes from their registries, over the hand-kept base
    const completions = api?.setContextCompletions ? { ...buildConditionCompletions(api, this.parentDoc), ...entryCompletions() } : undefined;
    this.#watchValue(ConditionEditor.knownNames(this.parentDoc));
    if (!api?.setContextCompletions || !completions) return;

    const blocklyCategories = buildBlocklyCategories(api);
    api.setContextCompletions(codeMirrorEl, completions, blocklyCategories);
  }

  /** The names a condition may read: what the autocomplete offers, and JavaScript's own; undefined without the autocomplete module */
  static knownNames(parent?: Actor | Item | null): Set<string> | undefined {
    const api = (game as any).modules?.get("macro-autocomplete")?.api;
    return api?.setContextCompletions ? new Set([...Object.keys(buildConditionCompletions(api, parent)), ...Object.keys(entryCompletions()), ...JS_GLOBALS]) : undefined;
  }

  /**
   * Under the editor, as it is typed: the condition in words where midi knows any of it, what JavaScript can't read,
   * and names a condition isn't given (`known`: absent without the autocomplete module, when they aren't checked).
   */
  #watchValue(known: ReadonlySet<string> | undefined) {
    clearInterval(this.#watch);
    let last: string | undefined;
    const update = () => {
      const status = this.element?.querySelector<HTMLElement>(".condition-editor-status");
      if (!status) return void clearInterval(this.#watch);
      const value = this.#getCurrentValue();
      if (value === last) return;
      last = value;
      const read = value.trim() ? conditionText(value) : undefined;
      const problem = conditionProblem(value);
      const unknown = !problem && known ? unknownNames(value, known) : [];
      const line = (cls: string, text: string) => text ? `<div class="${cls}">${foundry.utils.escapeHTML(text)}</div>` : "";
      status.innerHTML = line("condition-editor-reads", read?.known ? game.i18n?.format("midi-qol.ConditionBuilder.FieldReads", { words: read.text }) ?? read.text : "")
        + line("condition-editor-problem", problem ? game.i18n?.format("midi-qol.ConditionBuilder.Problem", { problem }) ?? problem : "")
        + line("condition-editor-unknown", unknown.length ? game.i18n?.format("midi-qol.ConditionEditor.Unknown", { names: unknown.join(", ") }) ?? unknown.join(", ") : "");
    };
    update();
    this.#watch = setInterval(update, 400);
  }

  #getCurrentValue(): string {
    const codeMirrorEl = this.element.querySelector("code-mirror") as HTMLElement | null;
    if (!codeMirrorEl) return this.originalValue;
    return (codeMirrorEl as any).value ?? this.originalValue;
  }

  get hasUnsavedChanges(): boolean {
    return this.#getCurrentValue() !== this.originalValue;
  }

  override async close(options?: foundry.applications.api.ApplicationV2.ClosingOptions): Promise<this | void> {
    if (!this.submitted && this.hasUnsavedChanges) {
      const confirmed = await foundry.applications.api.DialogV2.confirm({
        window: { title: i18n("midi-qol.OverTimeEditor.UnsavedTitle") },
        content: `<p>${i18n("midi-qol.OverTimeEditor.UnsavedContent")}</p>`,
        yes: { label: i18n("midi-qol.OverTimeEditor.CloseWithoutSaving") },
        no: { label: i18n("midi-qol.OverTimeEditor.Cancel") }
      });
      if (!confirmed) return this;
    }
    clearInterval(this.#watch);
    const api = (game as any).modules?.get("macro-autocomplete")?.api;
    const codeMirrorEl = this.element?.querySelector("code-mirror");
    if (api?.clearContextCompletions && codeMirrorEl) {
      api.clearContextCompletions(codeMirrorEl);
    }
    return super.close(options);
  }

  static #onSave(this: ConditionEditor): void {
    const value = this.#getCurrentValue();
    this.submitted = true;
    this.onSubmitCallback(value);
    this.close();
  }

  static #onCancel(this: ConditionEditor): void {
    this.submitted = true;
    this.onCancelCallback();
    this.close();
  }

  override async _preClose(options): Promise<void> {
    await super._preClose(options);
    if (!this.submitted) {
      this.onCancelCallback();
    }
  }
}
