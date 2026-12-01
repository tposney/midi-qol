import { i18n, MODULE_ID } from "../../midi-qol.js";
import { actionSchema, applyingActivity, entryChecks, eventRecord, registeredEvents } from "../lib/entries/engine.js";
import { storedWhoName } from "../lib/entries/names.js";
import { describeRuleFor, itemOfEffect, matchesRole, ruleFor, unusedRuleFor } from "../lib/entries/rules.js";
import type { Entry, EntryHome } from "../lib/entries/types.js";
import { entrySentence, triggerGroups } from "../lib/entries/sentences.js";
import { triggersFor, triggerTypeOf } from "../lib/entries/triggerTypes.js";
import { recipeHint, recipeLabel, recipesFor } from "../lib/entries/recipes.js";
import { activityOvertimeEntries, overtimeEntries } from "../lib/entries/overtime.js";
import { shownValue, chipField } from "./entryEditorFields.js";
import { conditionText } from "../lib/entries/conditionVocabulary.js";
import { behaviourItem, buildBehaviour, classify, namedActivity, type Launch, type OptionalBonusRoll, type Row, type UseNode } from "../lib/entries/behaviour.js";
import { recognisedTrigger, addKindDefs, contributedEventText } from "../lib/entries/editorServices.js";
import { automationNotes } from "../lib/entries/automations.js";
import { isBranchEntry } from "../lib/entries/activityCard.js";
import { type Home, type Draft, BEFORE_OUTCOMES, effectSummary, type EditorState } from "./entryEditorState.js";
import { subject, editedItem, entryForSave } from "./entryEditorHomes.js";
import { overlayWorking, overlayEditable } from "./entryEditorOverlay.js";
import { settingsContext, cardContext } from "./entryEditorCard.js";

/* The entry editor's item view (its sections, blocks and sentences): functions of its state (entryEditorState.ts) */

/**
 * The registered rule's entries that act for a home (the item's, an activity's or an effect's by role), as sentences
 * to read: they are not stored on the item, so they aren't edited here.
 */
export function ruleSentences(ed: EditorState, h: Home, activities: Parameters<typeof entrySentence>[1]["activities"]): { lines: { indent: number, text: string }[], options: string }[] {
  const item = h.document instanceof Item ? h.document as Item.Implementation
    : h.document instanceof ActiveEffect ? itemOfEffect(h.document) : (h.document as { item?: Item.Implementation }).item;
  if (ed.overlay && ed.overlay.show !== "overlay") return [];
  const rule = ruleFor(item)?.rule;
  if (!rule) return [];
  const role = h.document as Parameters<typeof matchesRole>[0];
  const entries = h.kind === "item" ? rule.entries ?? []
    : (h.kind === "activity" ? rule.activities : rule.effects)?.filter(r => matchesRole(role, r.match)).flatMap(r => r.entries) ?? [];
  return entries.map(entry => {
    const sentence = entrySentence(entry, { home: subject(ed, h), activities });
    return { lines: sentence.lines.map(line => ({ indent: line.indent, text: line.parts.map(part => part.text).join(" ") })), options: sentence.options };
  });
}

/** The registered events offered for what the home is on (its actor's type, its object's) */
function offeredFor(document: unknown, registered: readonly string[]): string[] {
  const offered = triggersFor(triggerTypeOf(document));
  return registered.filter(id => offered.has(id));
}

/** Where an item's automation comes from when not from the item: a registered rule in use, or one its own automation keeps out */
export function ruleNotice(ed: EditorState, h: Home): string | undefined {
  // An overlay drawn as the item it makes: its entries are in the item already, not a rule beside it
  if (ed.overlay && ed.overlay.show !== "overlay") return undefined;
  if (h.kind !== "item" || !(h.document instanceof Item)) return undefined;
  const item = h.document as Item.Implementation;
  // The item is itself what is registered (a sample item that is also its feature's overlay): nothing is kept out
  const unused = item.getFlag(MODULE_ID, "overlay") ? undefined : unusedRuleFor(item);
  if (unused) return game.i18n?.format("midi-qol.Overlay.SwitchedOff", { source: unused.source, by: i18n(`midi-qol.Overlay.By.${unused.by}`) });
  const used = describeRuleFor(item);
  return used && "source" in used ? game.i18n?.format("midi-qol.Overlay.InUse", { source: used.source, identifier: used.identifier }) : undefined;
}

/** The pane's section leads: the entry's trigger and condition as the sentence says them */
export function paneWords(ed: EditorState, draft: Draft, home: Home) {
  const activities = [...((editedItem(ed)?.system as { activities?: Iterable<{ id: string, name?: string }> } | undefined)?.activities ?? [])];
  const parts = entrySentence(entryForSave(draft), { home: subject(ed, home), activities }).lines.flatMap(line => line.parts);
  const said = (focus: string) => parts.filter(part => (part as { focus?: string }).focus === focus).map(part => part.text).join(" ").trim();
  return { when: said("on") || i18n("midi-qol.ItemView.Pane.NoTrigger"), if: said("if") || i18n("midi-qol.ItemView.Pane.NoCondition") };
}

/** Every home's entries as sentences, each part naming its home, its entry and the form field that edits it */
export function sentences(ed: EditorState) {
  const activities = [...((editedItem(ed)?.system as { activities?: Iterable<{ id: string, name?: string }> } | undefined)?.activities ?? [])];
  const registered = registeredEvents().map(e => e.id);
  const checks = entryChecks();
  const eventLabels = new Map(registeredEvents().map(e => [e.id, e.label]));
  const rootUuid = ed.root?.uuid;
  /** The entry's latest check: on the document itself, or on an applied copy of this item's effect */
  const checkOf = (h: Home, id: string) => checks.findLast(c => c.entry === id && (c.document === h.document.uuid
    || (h.kind === "effect" && !!rootUuid && c.name === h.document.name && !!c.origin?.startsWith(rootUuid))));
  const runText = (check: NonNullable<ReturnType<typeof checkOf>>) => game.i18n?.format(`midi-qol.EntryEditor.Run.${check.outcome}`, {
    time: new Date(check.at).toLocaleTimeString(), event: eventLabels.get(check.event) ?? check.event,
    actions: (check.actions ?? []).map(key => actionSchema(key).label).join(", ") || "—"
  }) ?? check.outcome;
  const lastRun = (h: Home, id: string): string | undefined => {
    if (!ed.showRuns) return undefined;
    const check = checkOf(h, id);
    return check ? runText(check) : i18n("midi-qol.EntryEditor.Run.none");
  };
  /** What became of the row the last time its event came up: a mark on the row, the rest in its tooltip */
  const runMark = (h: Home, id: string) => {
    const check = checkOf(h, id);
    return check ? { outcome: check.outcome, ran: check.outcome === "ran", time: new Date(check.at).toLocaleTimeString(), tip: runText(check) } : undefined;
  };
  return ed.homes.map((h, at) => {
    const kind = h.kind;
    let choices: { id?: string, label?: string, kind?: string }[] = [];
    try { choices = h.choices ? JSON.parse(h.choices) : []; } catch { /* shown as a problem in the form */ }
    return {
      home: at, label: h.label, single: ed.homes.length === 1, effect: kind === "effect", notice: ruleNotice(ed, h), ruleSentences: ruleSentences(ed, h, activities),
      // What the use asks first: its name and what kind of thing is chosen
      choices: (Array.isArray(choices) ? choices : []).map(c => game.i18n?.format("midi-qol.EntryEditor.ChoiceLine", { label: c.label ?? c.id ?? "?",
        kind: c.kind && game.i18n?.has(`midi-qol.EntryEditor.ChoiceKind.${c.kind}`) ? i18n(`midi-qol.EntryEditor.ChoiceKind.${c.kind}`) : c.kind ?? "?" }) ?? ""),
      recipesOpen: ed.recipes === at,
      recipes: ed.recipes === at ? recipesFor(kind).map(r => ({ id: r.id, home: at, label: recipeLabel(r), hint: recipeHint(r) })) : undefined,
      card: h.card ? cardContext(ed, h, at) : undefined,
      effectSummary: h.kind === "effect" ? effectSummary(h.document) : undefined,
      settings: settingsContext(ed, h, false),
      automations: automations(ed, h),
      sentences: h.drafts.map((draft, index) => {
        const entry = entryForSave(draft);
        const sentence = entrySentence(entry, { home: subject(ed, h), activities });
        const on = [entry.on ?? []].flat();
        const who = entry.who && !Array.isArray(entry.who) && entry.who.is !== "near" ? entry.who.is : undefined;
        return {
          index, home: at, id: entry.id, number: index + 1, problems: draft.problems, options: sentence.options,
          expanded: ed.expanded && ed.at === at && ed.selected === index,
          run: lastRun(h, entry.id), runMark: runMark(h, entry.id),
          lines: sentence.lines.map(line => ({ indent: line.indent * 22, parts: line.parts.map(part => ({ ...part, index, home: at })) })),
          picker: ed.at === at && ed.picker === index ? triggerGroups(subject(ed, h), offeredFor(h.document, registered)).map(group => ({
            label: group.label,
            choices: group.choices.map(choice => ({ ...choice, condition: choice.if, index, home: at, setsWho: choice.who !== undefined,
              selected: on.includes(choice.event) && (choice.who === undefined || storedWhoName(who ?? (subject(ed, h) === "effect" ? "bearer" : "this")) === storedWhoName(choice.who) || (!choice.who && who === undefined))
                && (!choice.if || String(entry.if ?? "").replace(/\s+/g, "").includes(choice.if.replace(/\s+/g, ""))) }))
          })) : undefined
        };
      }).filter((_sentence, index) => !(h.card && isBranchEntry(entryForSave(h.drafts[index]))))
    };
  });
}

/** The sentence view's rows, built once: the item placed by its behaviour model, or (no item) each home's list */
export function viewContext(ed: EditorState) {
  if (ed.view !== "sentence") return { sentences: undefined, behaviour: undefined };
  const homes = sentences(ed);
  const behaviour = behaviourContext(ed, homes);
  return { sentences: behaviour ? undefined : homes, behaviour };
}

/** The behaviour view's rows and blocks (exported: they are in behaviourContext's return type, so declarations can name them) */
export type LaunchContext = { lead: string, name: string, note: string, block?: BlockContext };
export type RowContext = ReturnType<typeof sentences>[number]["sentences"][number] & { rowKind: string, replaces: boolean, launches: LaunchContext[], mark?: string };
export type BlockContext = Record<string, unknown> & { rows: RowContext[], launches: LaunchContext[], mark?: string, changed?: { text: string }[], card?: Record<string, unknown> & { stepsBefore?: RowContext[], stepsAfter?: RowContext[] } };

/**
 * The item by how each behaviour starts (lib/entries/behaviour.ts): uses with what is added at their steps and the
 * activities they launch nested in them, reactions, triggers, roll bonuses, effects. Each row is its home's own
 * sentence, placed by the model. Undefined for a document that isn't an item's.
 */
export function behaviourContext(ed: EditorState, homes: ReturnType<typeof sentences>) {
  const root = ed.root;
  // An effect that is no item's (on an actor): drawn as an item of that one effect, so it reads as any effect does
  const lone = !root && ed.document instanceof ActiveEffect ? ed.document as ActiveEffect.Implementation : undefined;
  if (!root && !lone) return undefined;
  // Each home's rows by entry id (a model row names its home and entry)
  const rowsById = homes.map(home => new Map(home.sentences.map(sentence => [sentence.id, sentence])));
  const say = (key: string, data: Record<string, string> = {}) => game.i18n?.format(`midi-qol.ItemView.${key}`, data) ?? key;
  const idOf = (h: Home) => (h.document as { id?: string | null }).id ?? undefined;
  const homeAt = (kind: EntryHome, id?: string) => ed.homes.findIndex(h => h.kind === kind && (kind === "item" || idOf(h) === id));
  // The item as stored, its activities' fields as prepared (what an overlay's marker sets is in use), its entries as edited
  const stored = (root ? root.toObject() : { name: lone!.name, type: "feat", system: { activities: {} }, flags: {}, effects: [lone!.toObject()] }) as unknown as Record<string, unknown> & { system?: { activities?: Record<string, Record<string, unknown>> } };
  const plain = (value: unknown): unknown => value && typeof value === "object" && "toObject" in value && typeof value.toObject === "function" ? value.toObject() : foundry.utils.deepClone(value);
  for (const h of ed.homes) {
    const id = idOf(h);
    const data = h.kind === "activity" && id ? stored.system?.activities?.[id] : undefined;
    if (!data) continue;
    for (const key of ["regionBehavior", "regionBarrier", "midiProperties", "otherActivityId", "useConditionText", "activation"])
      data[key] = plain((h.document as unknown as Record<string, unknown>)[key]);
  }
  const item = behaviourItem(stored);
  const drafts = (kind: EntryHome, id?: string) => ed.homes[homeAt(kind, id)]?.drafts.map(d => entryForSave(d)) ?? [];
  item.entries = drafts("item");
  for (const activity of item.activities) activity.entries = drafts("activity", activity.id);
  for (const effect of item.effects) effect.entries = drafts("effect", effect.id);
  const model = buildBehaviour(item);

  const activityOf = (id: string) => item.activities.find(a => a.id === id);
  const from = (at: number): string | undefined => {
    const document = ed.homes[at]?.document;
    const other = document instanceof ActiveEffect ? applyingActivity(document)?.item : undefined;
    return other && other !== root ? other.name : undefined;
  };
  // Fields of an activity an enabled enchantment on the item sets (an overlay's marker): in use whatever the item stores
  type Enchanted = { path: string, by: string, value: unknown };
  const enchanted = new Map<string, Enchanted[]>();
  for (const effect of (root?.effects ?? []) as Iterable<{ type?: string, disabled?: boolean, name?: string, system?: { changes?: { key?: string, value?: unknown }[] } }>) {
    if (effect.type !== "enchantment" || effect.disabled) continue;
    for (const change of effect.system?.changes ?? []) {
      const found = /^system\.activities\.([^.]+)\.(.+)$/.exec(change.key ?? "");
      if (found) enchanted.set(found[1], [...(enchanted.get(found[1]) ?? []), { path: found[2], by: effect.name ?? "", value: change.value }]);
    }
  }
  const fieldLabel = (activityId: string, path: string) => {
    const schema = (ed.homes[homeAt("activity", activityId)]?.document as { schema?: { getField?(path: string): { label?: string } | undefined } } | undefined)?.schema;
    try { const label = schema?.getField?.(path)?.label; return label ? i18n(label) : path; } catch { return path; }
  };
  const runByArea = (at: number) => !!ed.homes[at]?.runByArea;
  const config = (CONFIG as unknown as { DND5E?: { activityActivationTypes?: Record<string, { label?: string }>, activityTypes?: Record<string, { documentClass?: { metadata?: { title?: string } } }> } }).DND5E ?? {};
  const nameOf = (id: string) => {
    const activity = activityOf(id);
    const title = config.activityTypes?.[activity?.type ?? ""]?.documentClass?.metadata?.title;
    // An unnamed activity that is the item's one chosen use is the item itself
    const chosen = item.activities.filter(a => !a.automationOnly);
    if (activity && !activity.name && chosen.length === 1 && chosen[0] === activity) return item.name;
    return activity?.name || (title ? i18n(title) : activity?.type) || id;
  };
  // An activity or effect can be removed (at Save), except from what an overlay only draws
  const removable = !ed.overlay || ed.overlay.show === "overlay";
  const removal = (at: number) => removable && at >= 0 && ed.homes[at] && ed.homes[at].kind !== "item" ? { canRemove: true, removed: !!ed.homes[at].removed } : {};
  // An overlay drawn as the item it makes: what it added and changed
  const marks = ed.overlay?.marks;
  // Added: what the base doesn't have (so what is added while editing is marked before it is saved)
  const baseStored = marks && ed.overlay?.base ? behaviourItem(ed.overlay.base.toObject() as unknown as Record<string, unknown>) : undefined;
  const baseKeys = new Set(baseStored ? [...(baseStored.entries ?? []).map(e => `item::${e.id}`),
    ...baseStored.activities.flatMap(a => (a.entries ?? []).map(e => `activity:${a.id}:${e.id}`)),
    ...baseStored.effects.flatMap(f => (f.entries ?? []).map(e => `effect:${f.id}:${e.id}`))] : []);
  const added = { entry: (key: string) => !!baseStored && !baseKeys.has(key), activity: (id: string) => !!baseStored && !baseStored.activities.some(a => a.id === id),
    effect: (id: string) => !!baseStored && !baseStored.effects.some(f => f.id === id) };
  const summaryRows = (ed.overlay?.summary?.groups ?? []).flatMap(group => group.rows);
  const shown = (value: unknown): string => value === undefined || value === null || value === "" ? "—" : typeof value === "boolean" ? i18n(value ? "Yes" : "No") : typeof value === "object" ? JSON.stringify(value) : String(value);
  const changedIn = (homeId: string, skip?: ReadonlySet<string>) => (marks?.changes ?? []).filter(c => c.home === homeId && !skip?.has(c.key)).map(c => {
    const row = summaryRows.find(r => r.key === c.key);
    const read = (value: unknown) => row?.condition && typeof value === "string" && value ? conditionText(value).text : shown(value);
    return { text: say("Changed", { field: row?.label ?? c.path, base: read(c.base), value: read(c.value) }) };
  });
  const launch = (l: Launch): LaunchContext => {
    const when = l.when ? (game.i18n?.has(`midi-qol.ItemView.When.${l.when}`) ? say(`When.${l.when}`) : l.when) : say("When.any");
    return {
      lead: say(l.via === "other" && l.auto ? "Via.otherAuto" : `Via.${l.via}`, { when }),
      name: l.missing ? l.activityId : nameOf(l.activityId),
      note: l.missing ? say("Missing", { ref: l.activityId }) : l.repeat ? say("Repeat") : say("Link"),
      ...(l.use ? { block: use(l.use, true) } : {})
    };
  };
  type Line = typeof homes[number]["sentences"][number]["lines"][number];
  const word = (t: string) => ({ text: t }) as Line["parts"][number];
  /** A row's first line led in by its kind: a step says when in the use, a bonus "On", an option "you may"; a replacement "Instead" */
  const lead = (r: Row, lines: Line[]): Line[] => {
    const [first, ...rest] = lines;
    if (!first) return lines;
    const chipAt = first.parts.findIndex(part => (part as { focus?: string }).focus === "on");
    const events = [r.entry.on ?? []].flat();
    let parts = first.parts;
    if (chipAt === 1 && events.length === 1 && events[0] !== "action") {
      const step = recognisedTrigger(r.entry, r.source.home)?.step ?? eventRecord(String(events[0])).step;
      // midi's own wording only: a module's wording of the event stays as it wrote it
      const own = contributedEventText(String(events[0]), "", r.source.home) === undefined;
      if (r.kind === "step" && r.step && own && step) parts = [{ ...parts[1], text: step }, ...parts.slice(2)];
      else if (r.kind === "bonus") parts = [word(say("Lead.bonus")), ...parts.slice(1)];
      else if (r.kind === "option") parts = [...parts, word(say("Lead.option"))];
    }
    // "instead" before what it does (after the line that asks for a choice, when it has one)
    const at = r.entry.choose ? 1 : 0;
    const more = r.replaces && rest[at] ? rest.map((line, i) => i === at ? { ...line, parts: [word(say("Lead.instead")), ...line.parts] } : line) : rest;
    return [{ ...first, parts }, ...more];
  };
  const row = (r: Row): RowContext | undefined => {
    const sentence = rowsById[homeAt(r.source.home, r.source.homeId)]?.get(r.source.entryId);
    if (!sentence) return undefined;
    // A step the item holds for one activity: that condition is why it is drawn here, not something to read
    const named = r.source.home === "item" && r.kind === "step" ? namedActivity(r.entry.if) : undefined;
    // (with more to it, the rest of the condition is what is read)
    const lines = named ? sentence.lines.map(line => {
      const at = line.parts.findIndex(part => (part as { focus?: string }).focus === "if");
      if (at < 0) return line;
      if (!named.rest) return { ...line, parts: line.parts.filter((_part, i) => i !== at && i !== at - 1) };
      const read = conditionText(named.rest);
      return { ...line, parts: line.parts.map((part, i) => i === at ? { ...part, text: read.text, code: !read.known } : part) };
    }) : sentence.lines;
    return { ...sentence, lines: lead(r, lines), rowKind: r.kind, replaces: r.replaces, launches: r.launches.map(launch),
      mark: added.entry(`${r.source.home}:${r.source.homeId ?? ""}:${r.source.entryId}`) ? "added" : undefined };
  };
  const rows = (list: Row[]) => list.flatMap(r => row(r) ?? []);
  const editableOverlay = overlayEditable(ed);
  /** An overlay's changed fields on the chips that show them: the base's value, and whether the change can be taken back there */
  const onChips = (homeId: string, card: { when?: { field?: string }[], branches?: { builtIn: { field?: string }[] }[], targeting?: unknown, basics?: unknown, then?: unknown, region?: unknown } | undefined) => {
    const chips: Record<string, { was: string, index?: number, revert: boolean }> = {};
    const keys = new Set<string>();
    if (!card) return { chips, keys };
    const drawn = new Set<string>([...(card.when ?? []).map(c => c.field ?? ""), ...(card.branches ?? []).flatMap(b => b.builtIn.map(c => c.field ?? "")),
      ...(card.targeting ? ["target"] : []), ...(card.basics ? ["basics"] : []), ...(card.then ? ["trigger"] : []), ...(card.region ? ["area"] : [])]);
    for (const c of (marks?.changes ?? []).filter(change => change.home === homeId)) {
      const field = chipField(c.path);
      if (!field || !drawn.has(field)) continue;
      const row = summaryRows.find(r => r.key === c.key);
      const was = row?.condition && typeof c.base === "string" && c.base ? conditionText(c.base).text : shown(c.base);
      // Several fields behind one chip: their base values together, taken back from the list of changes
      chips[field] = chips[field] ? { was: `${chips[field].was}, ${was}`, revert: false } : { was, index: row?.index, revert: editableOverlay && row?.index !== undefined };
      keys.add(c.key);
    }
    return { chips, keys };
  };
  function use(node: UseNode, nested = false): BlockContext {
    const at = homeAt("activity", node.activityId);
    const home = homes[at];
    const chipChanges = onChips(node.activityId, home?.card);
    const activity = activityOf(node.activityId);
    const reaction = activity?.activation === "reaction";
    const read = reaction && activity?.condition ? conditionText(activity.condition) : undefined;
    const activation = activity?.activation;
    const set = enchanted.get(node.activityId) ?? [];
    const conditionBy = set.find(e => e.path === "useConditionText")?.by;
    const shownValue = (e: Enchanted) => /(ConditionText|[cC]ondition)$/.test(e.path) && typeof e.value === "string" && e.value ? conditionText(e.value).text
      : e.value === "true" || e.value === "false" ? i18n(e.value === "true" ? "Yes" : "No") : String(e.value ?? "");
    // The effects it alone applies: each in the branch that applies it, in place of its chip; one no branch names, below
    const own = ownEffects(node.activityId);
    type Branch = Record<string, unknown> & { builtIn?: { field?: string }[] };
    const inBranch = new Set<unknown>();
    const stored = (home?.card as { branches?: Branch[] } | undefined)?.branches ?? [];
    // A save's effect keeps its chip: "also on a save" is the activity's, not the effect's
    const keepChip = stored.some(b => b.branch === "saveSucceeded");
    const branches = stored.map(b => {
      // Once: in the first branch that applies it
      const inside = own.filter(l => !inBranch.has(l) && b.builtIn?.some(c => c.field === `effect.${l.block?.effectId}`));
      if (!inside.length) return b;
      inside.forEach(l => inBranch.add(l));
      return { ...b, nothing: false, builtIn: keepChip ? b.builtIn : b.builtIn?.filter(c => !inside.some(l => c.field === `effect.${l.block?.effectId}`)), effectBlocks: inside.map(l => l.block) };
    });
    return {
      home: at, nested, ...removal(at), label: nameOf(node.activityId), changed: changedIn(node.activityId, chipChanges.keys),
      mark: added.activity(node.activityId) ? "added" : undefined,
      note: [...(runByArea(at) ? [say("RunByArea")] : []), ...(nested ? [say("OnlyFromHere")] : [])].join(" · "),
      cost: activation ? i18n(config.activityActivationTypes?.[activation]?.label ?? activation) : "",
      // A reaction's trigger: edited in the condition builder, unless an enchantment (an overlay) sets it
      ...(reaction ? { trigger: { words: read?.text ?? say("NoTrigger"), code: !!read && !read.known, by: conditionBy ? say("SetBy", { name: conditionBy }) : "", editable: !conditionBy && at >= 0 } } : {}),
      // What an overlay's marker sets on this activity (the trigger is said on its own line)
      enchanted: set.filter(e => e.path !== "useConditionText").map(e => ({ text: say("SetField", { name: e.by, field: fieldLabel(node.activityId, e.path), value: shownValue(e) }) })),
      // With a card, the steps go inside it: what comes before the roll above its outcomes, the rest below them
      card: home?.card ? { ...home.card, branches, changedChips: chipChanges.chips, stepsBefore: rows(node.steps.filter(r => BEFORE_OUTCOMES.has(r.step ?? ""))), stepsAfter: rows(node.steps.filter(r => !BEFORE_OUTCOMES.has(r.step ?? ""))) } : undefined,
      choices: home?.choices, automations: home?.automations, recipes: home?.recipes, recipesOpen: home?.recipesOpen, canAdd: at >= 0,
      // Its rules: none yet, or drawn at their step in its card
      rules: !node.steps.length ? "none" : home?.card ? "inCard" : "",
      rows: home?.card ? [] : rows(node.steps), launches: [...own.filter(l => !inBranch.has(l)), ...node.launches.map(launch)]
    };
  }
  const known = (key: string, fallback: string) => game.i18n?.has(`midi-qol.ItemView.${key}`) ? say(key) : fallback;
  /** One roll of an optional bonus: which roll (and when), then what it adds or does */
  const bonusRoll = (r: OptionalBonusRoll) => {
    const which = r.which && r.which !== "all" ? ` (${r.which})` : "";
    const roll = known(`Roll.${r.roll}`, r.roll) + which + (r.outcome ? ` ${say(`Roll.${r.outcome}`)}` : "");
    return `${roll}: ${known(`Value.${r.value}`, r.value)}`;
  };
  const bonusCount = (count: string) => {
    const uses = /^ItemUses\.(.+)$/.exec(count);
    if (uses) return say("Count.itemUses", { item: uses[1] });
    return Number.isNumeric(count) ? say("Count.times", { n: count }) : known(`Count.${count}`, count);
  };
  type EffectNode = typeof model.effects[number];
  const effectBlock = (e: EffectNode, inside = false): BlockContext => {
    const at = homeAt("effect", e.effectId);
    const home = homes[at];
    const effect = item.effects.find(f => f.id === e.effectId);
    const lines = [
      ...(e.appliedBy.length && !inside ? [{ lab: say("AppliedBy"), text: e.appliedBy.map(nameOf).join(", ") }] : []),
      // An enchantment or effect another item put here: whose it is
      ...(from(at) ? [{ lab: say("AppliedBy"), text: from(at)! }] : []),
      ...(effect?.optionalBonuses ?? []).map(bonus => ({ lab: say("OnItsRolls"), text: [
        say("OptionalBonus", { label: bonus.label || bonus.name, rolls: bonus.rolls.map(bonusRoll).join("; ") }),
        ...(bonus.count ? [bonusCount(bonus.count)] : []),
        ...(bonus.condition ? [`${i18n("midi-qol.Sentence.If")} ${conditionText(bonus.condition).text}`] : [])
      ].join(" · ") }))
    ];
    return { home: at, nested: inside, effectId: e.effectId, ...removal(at), label: effect?.name ?? e.effectId, lines, mark: added.effect(e.effectId) ? "added" : undefined, effectSummary: home?.effectSummary, automations: home?.automations, recipes: home?.recipes, recipesOpen: home?.recipesOpen, rules: e.rows.length ? "" : "none", canAdd: at >= 0,
      rows: rows(e.rows), launches: e.launches.map(launch) };
  };
  const worthShowing = (e: BlockContext) => !!lone || e.rows.length || e.launches.length || e.effectSummary || (e.lines as unknown[]).length;
  // An effect one activity alone applies is drawn once, inside that activity's block (what using it gives), not under Effects
  const placed = new Set<string>();
  function ownEffects(activityId: string): LaunchContext[] {
    return model.effects.filter(e => e.appliedBy.length === 1 && e.appliedBy[0] === activityId && !from(homeAt("effect", e.effectId)))
      .map(e => effectBlock(e, true)).filter(worthShowing)
      .map(block => { placed.add(block.effectId as string); return { lead: "", name: "", note: "", block }; });
  }
  const itemAt = homeAt("item");
  const section = (id: string, more: { blocks?: BlockContext[], rows?: RowContext[], warning?: string }) => ({ id, label: say(`Section.${id}`), blocks: more.blocks ?? [], rows: more.rows ?? [], warning: more.warning });
  const reactions = model.reactions.flatMap(r => r.use ? [use(r.use)] : []);
  const uses = model.uses.map(node => use(node));
  const unreached = model.unreached.map(node => use(node));
  const sections = [
    section("uses", { blocks: uses }),
    section("reactions", { blocks: reactions, rows: rows(model.reactions.flatMap(r => r.row ? [r.row] : [])) }),
    section("triggers", { rows: rows(model.triggers) }),
    section("bonuses", { rows: rows(model.bonuses) }),
    section("effects", { blocks: model.effects.filter(e => !placed.has(e.effectId)).map(e => effectBlock(e)).filter(worthShowing) }),
    section("always", { rows: rows(model.always) }),
    section("anyUse", { rows: rows(model.anyUse) }),
    section("unreached", { blocks: unreached, warning: say(model.ammunition ? "UnreachedAmmunition" : model.hasMacro ? "UnreachedMacro" : "Unreached") })
  ].filter(s => s.blocks.length || s.rows.length);
  // "Changes only": what the overlay adds or changes, in its place (a block kept for what is inside it)
  if (ed.overlay?.show === "changes") {
    const keepRow = (r: RowContext) => r.mark === "added";
    const prune = (block: BlockContext): BlockContext | undefined => {
      const launches = block.launches.flatMap(l => { const inner = l.block ? prune(l.block) : undefined; return inner ? [{ ...l, block: inner }] : []; });
      const rows = block.rows.filter(keepRow);
      const card = block.card ? { ...block.card, stepsBefore: (block.card.stepsBefore ?? []).filter(keepRow), stepsAfter: (block.card.stepsAfter ?? []).filter(keepRow) } : undefined;
      const steps = (card?.stepsBefore?.length ?? 0) + (card?.stepsAfter?.length ?? 0);
      if (block.mark === "added") return block;
      const onChips = Object.keys((block.card?.changedChips as object | undefined) ?? {}).length;
      if (!rows.length && !launches.length && !steps && !block.changed?.length && !onChips) return undefined;
      return { ...block, rows, launches, card: steps || onChips ? card : undefined, lines: [], effectSummary: undefined, automations: [], choices: [], canAdd: false };
    };
    for (const s of sections) { s.blocks = s.blocks.flatMap(block => prune(block) ?? []); s.rows = s.rows.filter(keepRow); }
  }
  const kept = sections.filter(s => s.blocks.length || s.rows.length);
  // What can be added, by the section it will appear in: the kinds of use, a reaction, and the item's recipes placed
  // by what they make (a trigger, an option, a roll bonus); a blank row of the section's kind last
  const working = !ed.overlay || ed.overlay.show === "overlay" || overlayWorking(ed);
  type Choice = { action: string, label: string, hint?: string, kind?: string, recipe?: string, home?: number, preset?: string };
  const kind = (k: string): Choice => ({ action: "addWhat", kind: k, label: i18n(`midi-qol.EntryEditor.AddWhat.${k}`), hint: i18n(`midi-qol.EntryEditor.AddWhat.${k}Hint`) });
  const itemRecipes = recipesFor("item").map(r => ({ r, made: classify({ id: "x", ...r.entry("item") } as Entry, "item").kind }));
  const recipeChoices = (...kinds: string[]): Choice[] => itemRecipes.filter(x => kinds.includes(x.made)).map(({ r }) => ({ action: "useRecipe", recipe: r.id, home: itemAt,
    label: recipeLabel(r), hint: recipeHint(r) }));
  const blank = (section: string, preset: Partial<Entry>): Choice => ({ action: "add", home: itemAt, preset: JSON.stringify(preset), label: say(`Add.blank.${section}`), hint: say("Add.blankHint") });
  const menus: Record<string, Choice[]> = {
    uses: [...["attack", "save", "damage", "healing", "area"].map(kind),
      ...(root ? addKindDefs(root) : []).map(def => ({ action: "addWhat", kind: `x:${def.id}`, label: i18n(def.label), hint: def.hint ? i18n(def.hint) : "" })),
      ...recipeChoices("step")],
    reactions: [{ action: "addWhat", kind: "reaction", label: say("Add.reaction"), hint: say("Add.reactionHint") }, ...recipeChoices("reaction")],
    triggers: [...recipeChoices("trigger", "option"), blank("triggers", { on: "hit", who: { is: "self" } })],
    bonuses: [...recipeChoices("bonus"), blank("bonuses", { on: "roll.preResult", who: { is: "self" }, offer: "ask", do: [{ type: "bonus", kind: "add", formula: "1d4", rolls: ["attack"] }] })],
    effects: [kind("self")]
  };
  const adds = !working || itemAt < 0 ? [] : Object.entries(menus).map(([id, choices]) => ({ id, label: say(`Add.${id}`), open: ed.sectionMenu === id, choices,
    shown: kept.some(sec => sec.id === id) }));
  const addOf = (id: string) => adds.find(a => a.id === id);
  const header = homes[itemAt];
  return {
    resources: resourcesLine(ed),
    changed: changedIn("item"),
    header: header ? { home: itemAt, notice: header.notice, ruleSentences: header.ruleSentences, choices: header.choices, settings: header.settings, automations: header.automations, recipes: header.recipes } : undefined,
    sections: kept.map(sec => ({ ...sec, add: addOf(sec.id) })),
    adds, blankHome: itemAt,
    macro: model.macro.map(launch)
  };
}

/** The item's pools on one line: its uses, how they come back, what spends them, and what its rows spend of other pools */
export function resourcesLine(ed: EditorState): string | undefined {
  const root = ed.root;
  if (!root) return undefined;
  const say = (key: string, data: Record<string, string> = {}) => game.i18n?.format(`midi-qol.ItemView.Resources.${key}`, data) ?? key;
  const periods = (CONFIG as unknown as { DND5E?: { limitedUsePeriods?: Record<string, { label?: string }> } }).DND5E?.limitedUsePeriods ?? {};
  type Uses = { max?: unknown, recovery?: { period?: string }[] };
  type Spender = { id: string, name?: string, uses?: Uses, consumption?: { targets?: { type?: string, target?: string, value?: unknown }[] } };
  const system = root.system as { uses?: Uses, activities?: Iterable<Spender> };
  const back = (uses: Uses | undefined) => {
    const list = (uses?.recovery ?? []).map(r => periods[r.period ?? ""]?.label).filter((l): l is string => !!l).map(l => i18n(l));
    return list.length ? `, ${say("Back", { periods: list.join(", ") })}` : "";
  };
  const parts: string[] = [];
  const activities = [...(system.activities ?? [])];
  if (system.uses?.max) {
    const spenders = activities.flatMap(a => (a.consumption?.targets ?? []).filter(t => t.type === "itemUses" && (!t.target || t.target === root.id))
      .map(t => `${a.name || root.name} (${String(t.value ?? 1)})`));
    parts.push(say("Pool", { max: String(system.uses.max) }) + back(system.uses) + (spenders.length ? ` · ${say("SpentBy", { list: spenders.join(", ") })}` : ""));
  }
  // An activity's own uses
  for (const activity of activities) if (activity.uses?.max) parts.push(say("ActivityPool", { name: activity.name || root.name || "", max: String(activity.uses.max) }) + back(activity.uses));
  // What its rows spend of another pool (Sorcery Points)
  for (const home of ed.homes) for (const draft of home.drafts) {
    const cost = draft.entry.cost;
    if (cost?.amount) parts.push(say("Costs", { name: draft.entry.label || draft.entry.id, n: String(cost.amount), pool: cost.label ? i18n(cost.label) : (cost.from ?? []).join(", ") }));
  }
  return parts.length ? parts.join(" · ") : undefined;
}

/**
 * Other automation on a home's document (entryAutomations) that isn't a step of using the item: auras, combat, rests.
 * A macro run during a use is drawn in each activity's card instead (an item without activities keeps it here).
 */
export function automations(ed: EditorState, h: Home) {
  const hasCards = ed.homes.some(home => home.card);
  return automationNotes(h.document)
    .filter(note => !(note.atUse && (h.card || (h.kind === "item" && hasCards))))
    .map(note => ({ ...note, title: note.own ? i18n("midi-qol.EntryEditor.Automation.OwnMacroTitle") : game.i18n?.format("midi-qol.EntryEditor.Automation.Title", { source: note.source, name: note.name }) ?? note.source }));
}

/** The macros run during this activity's use: the item's and the activity's own, as steps of its card */
export function cardMacros(ed: EditorState, h: Home) {
  const item = ed.homes.find(home => home.kind === "item");
  // midi's own on-use macros are the editable rows (#onUseRows); the rest are described
  const midi = i18n("midi-qol.EntryEditor.Automation.Source.midi");
  const notes = [...(item ? automationNotes(item.document) : []), ...automationNotes(h.document)].filter(note => note.atUse && !(ed.onUse && note.source === midi));
  const and = game.i18n?.localize("midi-qol.Sentence.And") ?? "and";
  return notes.map(note => ({ ...note,
    sentence: game.i18n?.format("midi-qol.EntryEditor.Automation.Step", {
      what: note.own ? i18n("midi-qol.EntryEditor.Automation.OwnMacro") : game.i18n?.format("midi-qol.EntryEditor.Automation.ModuleMacro", { source: note.source, name: note.name }) ?? note.name,
      when: note.when.length < 2 ? note.when.join("") : `${note.when.slice(0, -1).join(", ")} ${and} ${note.when.at(-1)}` }) ?? note.name }));
}

/**
 * An effect's OverTime and ActivityOverTime changes as the entries midi reads them as. Read only: their values are
 * worked out against the bearer as they are read, so a saved copy would fix them.
 */
export function overtimeShown(ed: EditorState): string | undefined {
  const effect = ed.document instanceof ActiveEffect ? ed.document as ActiveEffect.Implementation : undefined;
  if (!effect) return undefined;
  const actor = effect.parent instanceof Actor ? effect.parent as Actor.Implementation : (effect.parent as { actor?: Actor.Implementation } | null)?.actor ?? undefined;
  try {
    const read = [...(actor ? overtimeEntries(effect, actor) : []), ...activityOvertimeEntries(effect)];
    return read.length ? JSON.stringify(read, null, 2) : undefined;
  } catch { return undefined; }
}
