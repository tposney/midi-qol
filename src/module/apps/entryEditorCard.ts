import { i18n, specialDurationChoices } from "../../midi-qol.js";
import { conditionInWords, entrySentence } from "../lib/entries/sentences.js";
import { chipFields } from "./entryEditorFields.js";
import { activityCardContributor, basicsFieldDefs, contributedActivityCard, effectPresetDefs, optionList, targetPresetDefs, type BasicsFieldDef } from "../lib/entries/editorServices.js";
import { configOptions, type ConfigField } from "../lib/entries/config.js";
import { mainBranch, newEffectData, basicsUpdate, type Basics, type BasicsWhere, AREA_TRIGGERS, areaGroups, areaSaveActivity, areaView, editedRegion, type AreaGroup, editedWeapon, SEEN_PRESETS, weaponUpdate, type DamagePart, hasTrigger, TRIGGER_DISPOSITIONS, TRIGGER_ROLL_AS, TRIGGER_TARGETS, type TriggerEdits, convertActivity, editedTargeting, FROM_YOU_SHAPES, moveBranchEntry, POINT_SHAPES, ROLL_KINDS, TARGET_PRESETS, targetingUpdate, targetPreset, type RollKind, type TargetPreset, type Targeting, activityCard, activityUpdate, isBranchEntry, partFormula, type ActivityData, type BuiltInPart, type CardText } from "../lib/entries/activityCard.js";
import { configSettings, onUseMacroOptions } from "../settings.js";
import { changeOffersFor } from "../lib/entries/useChangeOffers.js";
import { type Home, changeLabel, effectSummary, isActivity, type EditorState } from "./entryEditorState.js";
import { cardMacros } from "./entryEditorView.js";
import { editedItem, entryForSave } from "./entryEditorHomes.js";

/* The entry editor's activity card, item settings and effect changes: functions of its state (entryEditorState.ts) */

/* An effect's own data in the form view: what it gives, how long, its changes (editable) */

export function effectEditorContext(ed: EditorState, h: Home) {
  const summary = effectSummary(h.document);
  const types = Object.keys((CONST as unknown as { ACTIVE_EFFECT_CHANGE_TYPES?: Record<string, number> }).ACTIVE_EFFECT_CHANGE_TYPES
    ?? { custom: 0, multiply: 1, add: 2, downgrade: 3, upgrade: 4, override: 5 });
  const effect = h.document instanceof ActiveEffect ? h.document : undefined;
  const ends = h.changes?.ends ?? [];
  const until = i18n("midi-qol.EntryEditor.Effect.Until").replace("{what}", ends.map(id => specialDurationChoices[id] ?? id).join(", "));
  return {
    // How long, where that says more than the "lasts until" field below it
    home: ed.at, statuses: summary?.statuses ?? "", duration: summary?.duration === until ? "" : summary?.duration ?? "",
    // "Lasts until": the special durations, with one stored that is no longer known
    endsLabel: `${i18n("midi-qol.EntryEditor.Effect.Lasts")} ${i18n("midi-qol.EntryEditor.Effect.Until").replace("{what}", "").trim()}`,
    ends: [...Object.entries(specialDurationChoices), ...ends.filter(id => !(id in specialDurationChoices)).map(id => [id, id])]
      .map(([value, label]) => ({ value, label, selected: ends.includes(value) })).sort((a, b) => a.label.localeCompare(b.label)),
    changes: (h.changes?.rows ?? []).map((row, i) => ({ i, key: String(row.key ?? ""), value: String(row.value ?? ""),
      name: effect && row.key && changeLabel(effect, String(row.key)) !== row.key ? changeLabel(effect, String(row.key)) : "",
      types: types.map(t => ({ value: t, label: t, selected: String(row.type ?? "add") === t })) }))
  };
}

export function readChanges(ed: EditorState, data: Record<string, unknown>) {
  const h = ed.homes[ed.at];
  if (!h?.changes) return;
  if ("chg.ends" in data) h.changes.ends = [data["chg.ends"] ?? []].flat().map(String).filter(Boolean);
  h.changes.rows.forEach((row, i) => {
    for (const field of ["key", "type", "value"]) if (`chg.${i}.${field}` in data) row[field] = String(data[`chg.${i}.${field}`] ?? "");
  });
}

/* The item's automation settings (lib/entries/config.ts) */

export function settingsFields(h: Home): ConfigField[] {
  try { const spec = JSON.parse(h.settings?.spec || "[]"); return Array.isArray(spec) ? spec.filter(f => f && typeof f.key === "string") : []; }
  catch { return []; }
}

/** The settings section: each field with the owner's value; `author`: also the fields as JSON (the form view) */
export function settingsContext(ed: EditorState, h: Home, author: boolean) {
  if (!h.settings) return undefined;
  const fields = settingsFields(h);
  if (!fields.length && !author) return undefined;
  return {
    fields: fields.map(f => {
      const value = h.settings!.values[f.key] ?? f.default;
      return { ...f, name: `cfg.${f.key}`, value, checked: !!value, isSelect: f.type === "select", isCheckbox: f.type === "checkbox", isNumber: f.type === "number",
        options: configOptions(f).map(o => ({ ...o, selected: o.value === String(value ?? "") })) };
    }),
    ...(author ? { spec: h.settings.spec, problem: h.settings.problem } : {})
  };
}

/** The settings' fields read into the item's home */
export function readSettings(ed: EditorState, data: Record<string, unknown>) {
  const h = ed.homes.find(home => home.settings);
  if (!h?.settings) return;
  if (typeof data.cfgSpec === "string") {
    h.settings.spec = data.cfgSpec;
    h.settings.problem = undefined;
    try { if (!Array.isArray(JSON.parse(data.cfgSpec || "[]"))) h.settings.problem = i18n("midi-qol.EntryEditor.Settings.SpecProblem"); }
    catch (err) { h.settings.problem = `${i18n("midi-qol.EntryEditor.Settings.SpecProblem")}: ${(err as Error).message}`; }
  }
  for (const f of settingsFields(h)) {
    const name = `cfg.${f.key}`;
    if (f.type === "checkbox") { if (name in data) h.settings.values[f.key] = !!data[name]; continue; }
    if (!(name in data)) continue;
    const raw = data[name];
    h.settings.values[f.key] = f.type === "number" ? (raw === "" || raw === null ? undefined : Number(raw)) : String(raw ?? "");
  }
}

/* The activity card: what an activity does by itself, by branch, and what was added to each branch */

/** The activity's own data as stored */
export function activitySource(ed: EditorState, h: Home): ActivityData {
  const source = (h.document as { _source?: ActivityData, type?: string })._source;
  const data = foundry.utils.deepClone(source ?? { type: (h.document as { type?: string }).type ?? "" }) as ActivityData;
  // A spell's level (how its damage scales), read from the item, not stored on the activity
  const item = editedItem(ed);
  if (item && String(item.type) === "spell") data.spellLevel = Number((item.system as { level?: number }).level) || 0;
  // A weapon's damage, which its attacks can add (one-handed, and two-handed when versatile)
  if (item && String(item.type) === "weapon") {
    const system = item.system as { _source?: { damage?: { base?: DamagePart, versatile?: DamagePart } }, properties?: Set<string> };
    const damage = system._source?.damage;
    if (damage?.base) data.weapon = { base: damage.base, ...(damage.versatile ? { versatileSource: damage.versatile } : {}),
      ...(system.properties?.has("ver") && damage.versatile ? { versatile: damage.versatile } : {}) };
  }
  // The area it makes, as dnd5e words it (its own template, else the item's)
  const prepared = h.document as { target?: { template?: { type?: string, size?: unknown, width?: unknown }, affects?: { type?: string, count?: unknown } }, range?: { units?: string, value?: unknown }, labels?: { target?: string }, midiProperties?: { targetMustBeSeen?: boolean, targetCondition?: string } };
  if (prepared.target?.template?.type) data.areaLabel = prepared.labels?.target;
  // Its targeting as dnd5e resolves it
  data.targetPresets = targetPresetDefs();
  data.targeting = {
    affectsType: prepared.target?.affects?.type ?? "", count: prepared.target?.affects?.count as Targeting["count"],
    templateType: prepared.target?.template?.type ?? "", size: prepared.target?.template?.size as Targeting["size"], width: prepared.target?.template?.width as Targeting["width"],
    rangeUnits: prepared.range?.units ?? "", rangeValue: prepared.range?.value as Targeting["rangeValue"],
    mustSee: !!prepared.midiProperties?.targetMustBeSeen,
    condition: prepared.midiProperties?.targetCondition ?? ""
  };
  return data;
}

/** The activity's data once converted to the roll the card chose (its own type: unchanged) */
export function convertedSource(ed: EditorState, h: Home): ActivityData {
  const source = activitySource(ed, h);
  const to = h.card?.convertTo;
  if (!to || to === source.type) return source;
  const item = editedItem(ed);
  return { ...(convertActivity(source as unknown as Record<string, unknown>, to, { spell: !!item && String(item.type) === "spell" }) as unknown as ActivityData),
    spellLevel: source.spellLevel, areaLabel: source.areaLabel };
}

/** The update the card's edits make to the activity (only what changed) */
export function cardUpdate(ed: EditorState, h: Home): Record<string, unknown> {
  if (!h.card) return {};
  // A new roll: the whole activity is replaced on save; any change counts
  if (h.card.convertTo && h.card.convertTo !== activitySource(ed, h).type) return { type: h.card.convertTo };
  const source = activitySource(ed, h);
  // A contributor with fields of its own writes its own update
  const found = activityCardContributor(source.type);
  if (found?.provider.fields && found.provider.update) {
    if (!h.cardValues || !Object.keys(h.cardValues).length) return {};
    try { return found.provider.update(source, h.cardValues) ?? {}; }
    catch (err) { console.warn(`midi-qol | activityCards ${found.id}: update() failed`, err); return {}; }
  }
  return activityUpdate(source, h.card);
}

/** The activity as it will be once saved (converted to the chosen roll, then the card's edits) */
export function activityNow(ed: EditorState, h: Home): ActivityData {
  const converting = !!h.card?.convertTo && h.card.convertTo !== activitySource(ed, h).type;
  const source = convertedSource(ed, h);
  // Unconverted: the card's update as saved (a module's own fields through its update())
  const update = !h.card ? {} : converting ? activityUpdate(source, { ...h.card, convertTo: undefined }) : cardUpdate(ed, h);
  const now = foundry.utils.mergeObject(source, foundry.utils.expandObject(update), { inplace: false }) as ActivityData;
  if (h.card?.target && source.targeting) now.targeting = editedTargeting(source.targeting, h.card.target, source.targetPresets);
  if (h.card?.area) now.regionBehavior = editedRegion(source.regionBehavior, h.card.area);
  if (h.card?.weapon && source.weapon) now.weapon = editedWeapon(source.weapon, h.card.weapon);
  return now;
}

/** Whether an activity's targeting is its spell's (dnd5e: a spell's activity without its own reads the spell's) */
export function targetingOnItem(h: Home): boolean {
  const activity = h.document as { _source?: { target?: { override?: boolean } }, item?: Item.Implementation };
  return !!activity.item && String(activity.item.type) === "spell" && !activity._source?.target?.override;
}

/** The targeting chip's update: { activity, item } paths, or nothing when it wasn't edited */
export function targetingUpdates(ed: EditorState, h: Home): { activity: Record<string, unknown>, item: Record<string, unknown> } {
  const source = activitySource(ed, h);
  if (!h.card?.target || !source.targeting) return { activity: {}, item: {} };
  const { mustSee, condition, ...targeting } = editedTargeting(source.targeting, h.card.target, source.targetPresets);
  const { mustSee: mustSeeBefore, condition: conditionBefore, ...before } = source.targeting;
  // Seeing targets and the target condition are midi's, on the activity (a spell's too); the rest where dnd5e reads it
  const seen = {
    ...(!!mustSee !== !!mustSeeBefore ? { "midiProperties.targetMustBeSeen": !!mustSee } : {}),
    ...((condition ?? "").trim() !== (conditionBefore ?? "").trim() ? { "midiProperties.targetCondition": (condition ?? "").trim() } : {})
  };
  if (JSON.stringify(targeting) === JSON.stringify(before)) return { activity: seen, item: {} };
  const onItem = targetingOnItem(h);
  const update = targetingUpdate(targeting, onItem);
  return onItem ? { activity: seen, item: update } : { activity: { ...update, ...seen }, item: {} };
}

/** Replaces the activity with its conversion (same id), with the card's edits, entries and choices */
export async function saveConverted(ed: EditorState, h: Home, changes: Record<string, unknown>) {
  const activity = h.document as unknown as { id: string, item?: Item.Implementation, _source: Record<string, unknown> };
  const item = activity.item;
  if (!item) return;
  const converted = convertActivity(foundry.utils.deepClone(activity._source), h.card!.convertTo!, { spell: String(item.type) === "spell" });
  if ("midiEntries" in changes) converted.midiEntries = changes.midiEntries;
  if ("midiChoices" in changes) converted.midiChoices = changes.midiChoices;
  const edits = activityUpdate(converted as unknown as ActivityData, { ...h.card!, convertTo: undefined });
  // Its targeting edited too: the activity's own part goes into the replacement, the spell's onto the item
  const targeting = targetingUpdates(ed, h);
  const areaUpdate = areaUpdates(ed, h);
  const basicsUpdates = basicsUpdatesOf(ed, h);
  Object.assign(targeting.activity, basicsUpdates.activity);
  Object.assign(targeting.item, basicsUpdates.item);
  if (areaUpdate.newActivity) await item.update({ [`system.activities.${areaUpdate.newActivity._id}`]: areaUpdate.newActivity });
  const data = foundry.utils.mergeObject(converted, foundry.utils.expandObject({ ...edits, ...targeting.activity, ...areaUpdate.activity }), { inplace: false });
  await item.update({ [`system.activities.${activity.id}`]: new foundry.data.operators.ForcedReplacement(data) });
  if (Object.keys(targeting.item).length) await item.update(targeting.item);
}

export function cardText(ed: EditorState): CardText {
  const item = editedItem(ed);
  const label = (record: Record<string, { label?: string } | string> | undefined, id: string) => {
    const value = record?.[id];
    return typeof value === "string" ? value : value?.label ?? id;
  };
  return {
    ability: id => label(CONFIG.DND5E.abilities as Record<string, { label?: string }>, id),
    damageType: id => label({ ...(CONFIG.DND5E.damageTypes as Record<string, { label?: string }>), ...(CONFIG.DND5E.healingTypes as Record<string, { label?: string }>) }, id),
    // An effect added but not yet saved has its name from the card
    effectName: id => item?.effects.get(id)?.name ?? ed.homes.flatMap(h => h.card?.newEffects ?? []).find(e => e._id === id)?.name ?? i18n("midi-qol.EntryEditor.MissingEffect"),
    documentName: uuid => (fromUuidSync(uuid, { strict: false }) as { name?: string } | null)?.name ?? undefined,
    activityName: id => {
      // By id, or by identifier as region rules name them
      const activities = [...((item?.system as { activities?: Iterable<{ id: string, name?: string, identifier?: string }> } | undefined)?.activities ?? [])];
      return activities.find(a => a.id === id || a.identifier === id)?.name || undefined;
    },
    typeLabel: (kind, id) => kind === "creature"
      ? label(CONFIG.DND5E.creatureTypes as Record<string, { label?: string }>, id)
      : i18n(label(CONFIG.Item.typeLabels as Record<string, string>, id)).toLowerCase(),
    say: (key, data) => {
      const full = `midi-qol.EntryEditor.${key}`;
      const known = game.i18n?.has(full) ? full : key.startsWith("Activity.Type.") ? "midi-qol.EntryEditor.Activity.Used" : full;
      return data ? game.i18n?.format(known, data) ?? known : i18n(known);
    },
    condition: conditionInWords,
    ownItemName: key => {
      const items = [...(item?.actor?.items ?? [])] as { name?: string, system?: { identifier?: string } }[];
      return items.find(i => i.system?.identifier === key || i.name === key)?.name;
    }
  };
}

export function cardContext(ed: EditorState, h: Home, at: number) {
  const data = activityNow(ed, h);
  const text = cardText(ed);
  const model = contributedActivityCard(data, text) ?? activityCard(data, text);
  const activities = [...((editedItem(ed)?.system as { activities?: Iterable<{ id: string, name?: string }> } | undefined)?.activities ?? [])];
  const chip = (part: BuiltInPart) => ({ ...part, home: at });
  // An activity whose work is its area: its empty "for each target" says nothing
  const shownBranches = model.region ? model.branches.filter(b => b.builtIn.length || h.drafts.some(d => isBranchEntry(entryForSave(d)) === b.branch)) : model.branches;
  // Effects of the item a rule of the activity applies: listed with those the activity applies itself
  const itemEffects = [...(editedItem(ed)?.effects ?? [])];
  const ruled = new Set<string>();
  const collect = (actions: unknown) => {
    for (const a of (Array.isArray(actions) ? actions : []) as Record<string, unknown>[]) {
      const effect = a?.type === "effect" && a.mode === "apply" && typeof a.what === "string" ? itemEffects.find(e => e.name === a.what || e.id === a.what) : undefined;
      if (effect?.name) ruled.add(effect.name);
      collect(a?.then); collect(a?.else);
    }
  };
  for (const d of h.drafts) collect(entryForSave(d).do);
  const byRule: BuiltInPart[] = [...ruled].map(name => ({ kind: "effect", text: i18n("midi-qol.EntryEditor.Activity.ByRule").replace("{name}", name) }));
  const branches = shownBranches.map(b => {
    const index = h.drafts.findIndex(d => isBranchEntry(entryForSave(d)) === b.branch);
    const entry = index >= 0 ? entryForSave(h.drafts[index]) : undefined;
    const sentence = entry ? entrySentence(entry, { home: "activity", activities }) : undefined;
    // The branch says when: its own entry's trigger line is left out, its condition kept
    const condition = sentence?.lines[0]?.parts.slice(2) ?? [];
    const lines = sentence ? [...(condition.length ? [{ indent: 0, parts: condition }] : []), ...sentence.lines.slice(1)] : [];
    return {
      branch: b.branch, home: at, // An enchant activity's effects are its enchantments, on an item: never "for each target"
      label: data.type === "enchant" && b.branch === "each" ? `${i18n("DND5E.ENCHANTMENT.Label")}:` : i18n(`midi-qol.EntryEditor.ActivityBranch.${b.branch}`),
      builtIn: [...b.builtIn, ...(b.branch === "each" ? byRule : [])].map(chip), nothing: !b.builtIn.length && !lines.length,
      added: entry ? {
        index, problems: h.drafts[index].problems,
        lines: lines.map(line => ({ indent: line.indent * 22, parts: line.parts.map(part => ({ ...part, index, home: at })) })),
        // Open under the branch in sentences; the form view has its own form
        expanded: ed.view === "sentence" && ed.expanded && ed.at === at && ed.selected === index
      } : undefined
    };
  });
  // Range and targets are the Targets line's
  const basics = [basicsText(basicsEdited(ed, h)), ...basicsExtra(h).map(f => f.text).filter(Boolean)].filter(Boolean).join(" · ")
    || i18n("midi-qol.EntryEditor.Activity.Basics.none");
  const opened = ed.cardOpen === at ? { ...openFields(ed, h, data), home: at } : undefined;
  // What the open chip can be made to differ by a rule ("in some cases")
  const sometimes = (field: string | undefined) => changeOffersFor(field).map(offer => ({ id: offer.id, home: at, part: field?.startsWith("part.") ? Number(field.slice(5)) : 0, label: i18n(`midi-qol.ItemView.Sometimes.${offer.id}`) }));
  const all = ed.cardField === "all" || !ed.cardField;
  const area = areaView(data, text);
  const region = area ? { text: area.text, groups: area.groups.map((g, index) => ({ text: g, index, home: at })), other: area.other, dnd5e: area.dnd5e, home: at } : undefined;
  // An activity an area runs: its targets and timing are the area's
  const runByArea = !!h.runByArea;
  return { home: at, runByArea, onUse: onUseRows(ed, at), when: model.when.map(chip), branches, basics: runByArea ? undefined : basics, targeting: model.targeting && !runByArea ? chip(model.targeting) : undefined,
    then: model.then ? chip(model.then) : undefined, canTrigger: !model.then && activities.length > 1, midi: midiProperties(h), region, macros: cardMacros(ed, h),
    open: opened && all ? { ...opened, newEffect: undefined, sometimes: sometimes("all") } : undefined,
    popover: opened && !all ? { place: ed.cardPlace, fields: { ...chipFields(opened, ed.cardField!), home: at, noAdd: true, sometimes: sometimes(ed.cardField) } } : undefined };
}

/** The item's on-use macros as phrases: "Then run the item's macro after active effects" */
export function onUseRows(ed: EditorState, at: number) {
  if (!ed.onUse) return undefined;
  const name = (n: string) => n === "ItemMacro" ? i18n("midi-qol.Entries.Macro.item") : n === "ActivityMacro" ? i18n("midi-qol.Entries.Macro.activity")
    : game.i18n?.format("midi-qol.EntryEditor.OnUse.named", { name: n.replace(/^Macro\./, "") }) ?? n;
  const pass = (o: string) => (game.i18n?.localize(`midi-qol.onUseMacroOptions.${o}`) ?? o).trim().toLowerCase();
  const command = ed.root ? globalThis.DAE?.getItemMacroCommand(ed.root) : undefined;
  return { home: at, rows: ed.onUse.rows.map((r, i) => ({ i, home: at,
    text: game.i18n?.format("midi-qol.EntryEditor.OnUse.step", { what: name(r.macroName), when: pass(r.option) }) ?? r.macroName,
    code: r.macroName === "ItemMacro" ? command : undefined })) };
}

/** The open on-use row's fields */
export function onUseFields(ed: EditorState) {
  const index = ed.cardField?.startsWith("onuse.") ? Number(ed.cardField.slice(6)) : -1;
  const row = ed.onUse?.rows[index];
  if (!row) return undefined;
  const option = (value: string, label: string, selected: boolean) => ({ value, label, selected });
  return { index, name: row.macroName, macros: optionList("macros"),
    passes: Object.entries(onUseMacroOptions as Record<string, string | { label?: string }>)
      .map(([o, entry]) => option(o, i18n(typeof entry === "string" ? entry : entry.label ?? o), row.option === o)) };
}

/** midi's properties of the activity that differ from their defaults, by their schema labels */
export function midiProperties(h: Home): string {
  type Field = { label?: string, initial?: unknown, choices?: unknown };
  const activity = h.document as { midiProperties?: Record<string, unknown>, schema?: { fields?: { midiProperties?: { fields?: Record<string, Field> } } } };
  const fields = activity.schema?.fields?.midiProperties?.fields ?? {};
  const plain = (v: unknown): unknown => v instanceof Set ? [...v] : v;
  const empty = (v: unknown) => v === undefined || v === null || v === "" || (Array.isArray(v) && !v.length) || (typeof v === "object" && !Array.isArray(v) && !Object.keys(v as object).length);
  const parts: string[] = [];
  for (const [key, field] of Object.entries(fields)) {
    // Trigger Activity is the card's Then line; the identifier isn't something the activity does
    if (key.startsWith("triggeredActivity") || key === "identifier") continue;
    const value = plain(activity.midiProperties?.[key]);
    const initial = plain(typeof field.initial === "function" ? (field.initial as () => unknown)() : field.initial);
    if (!field.label || (empty(value) && empty(initial)) || JSON.stringify(value) === JSON.stringify(initial)) continue;
    const label = i18n(field.label);
    const choices = field.choices && typeof field.choices === "object" ? field.choices as Record<string, string> : undefined;
    const shown = typeof value === "boolean" ? i18n(value ? "Yes" : "No")
      : Array.isArray(value) ? value.join(", ") : choices?.[String(value)] ? i18n(choices[String(value)]) : String(value);
    parts.push(`${label}: ${shown}`);
  }
  return parts.join(" · ");
}

/** The open card's fields: a contributor's own, else midi's */
export function openFields(ed: EditorState, h: Home, data: ActivityData) {
  const found = activityCardContributor(data.type);
  if (!found?.provider.fields) return cardFields(ed, h, data);
  let fields: readonly import("../lib/entries/editorServices.js").CardField[] = [];
  try { fields = found.provider.fields(data); } catch (err) { console.warn(`midi-qol | activityCards ${found.id}: fields() failed`, err); }
  return {
    basics: basicsContext(ed, h),
    onUse: onUseFields(ed),
    contributed: fields.map(f => {
      const value = h.cardValues?.[f.name] ?? f.value;
      return { ...f, field: `card.x.${f.name}`, value, checked: f.type === "checkbox" && !!value,
        options: (f.options ?? []).map(o => ({ ...o, selected: o.value === String(value ?? "") })),
        isSelect: f.type === "select", isCheckbox: f.type === "checkbox", isNumber: f.type === "number" };
    })
  };
}

/** The open card's fields: what can be edited here (the rest on the activity's sheet) */
export function cardFields(ed: EditorState, h: Home, data: ActivityData) {
  const abilities = Object.entries(CONFIG.DND5E.abilities as Record<string, { label?: string }>).map(([id, a]) => ({ id, label: a.label ?? id }));
  // dnd5e's lists as midi's entryOptions gives them (modules' types included)
  const damageTypes = optionList("damageTypes").map(o => ({ id: o.value, label: o.label }));
  const w = data.type === "attack" ? data.weapon : undefined;
  const weapon = w ? {
    includeBase: !!data.damage?.includeBase, formula: partFormula(w.base),
    types: damageTypes.map(t => ({ value: t.id, label: t.label, selected: (w.base.types ?? []).includes(t.id) })),
    versatile: !!w.versatile, versatileFormula: w.versatileSource ? partFormula(w.versatileSource) : "",
    versatileTypes: damageTypes.map(t => ({ value: t.id, label: t.label, selected: (w.versatileSource?.types ?? []).includes(t.id) }))
  } : undefined;
  const healingTypes = optionList("healingTypes").map(o => ({ id: o.value, label: o.label }));
  const option = (value: string, label: string, selected: boolean) => ({ value, label, selected });
  const save = data.type === "save";
  const check = data.type === "check";
  const calculation = (check ? data.check?.dc?.calculation : data.save?.dc?.calculation) ?? "";
  const dcChoices = [option("spellcasting", i18n("midi-qol.EntryEditor.Activity.DCField.spellcasting"), calculation === "spellcasting"),
    ...abilities.map(a => option(a.id, a.label, calculation === a.id)),
    option("", i18n("midi-qol.EntryEditor.Activity.DCField.custom"), calculation === "")];
  const attack = data.type === "attack";
  const tg = data.targeting;
  const extra = data.targetPresets ?? [];
  const preset: TargetPreset = tg ? targetPreset(tg, extra) : "custom";
  // A registered preset says which fields edit it; midi's own by preset
  const registered = extra.find(def => def.id === preset);
  const has = (field: string, own: boolean) => registered ? (registered.fields ?? []).includes(field as never) : own;
  const shapes = registered ? [...(registered.shapes ?? [])] : preset === "point" ? POINT_SHAPES : preset === "fromYou" ? FROM_YOU_SHAPES : [];
  const area = ["point", "fromYou", "emanation"].includes(preset) || (!!registered && !!tg?.templateType);
  return {
    target: tg ? {
      presets: [...TARGET_PRESETS.map(p => option(p, i18n(`midi-qol.EntryEditor.Activity.TargetPreset.${p}`), p === preset)),
        ...extra.map(def => option(def.id, i18n(def.label), def.id === preset)),
        ...(preset === "custom" ? [option("custom", i18n("midi-qol.EntryEditor.Activity.TargetPreset.custom"), true)] : [])],
      custom: preset === "custom",
      count: has("count", preset === "several") ? Number(tg.count) || (registered ? 1 : 2) : undefined,
      range: has("range", ["one", "several", "point"].includes(preset)) ? Number(tg.rangeValue) || "" : undefined,
      shapes: shapes.length && has("shape", true) ? shapes.map(s => option(s, i18n(`midi-qol.EntryEditor.Activity.Shape.${s}`), tg.templateType === s)) : undefined,
      size: has("size", ["point", "fromYou", "emanation"].includes(preset)) ? Number(tg.size) || "" : undefined,
      width: has("width", tg.templateType === "line") ? Number(tg.width) || "" : undefined,
      hasSize: has("size", ["point", "fromYou", "emanation"].includes(preset)), hasWidth: has("width", tg.templateType === "line"), hasRange: has("range", ["one", "several", "point"].includes(preset)),
      // An area can linger and act on creatures in it (midi's region rules)
      canLinger: area, lingers: !!data.regionBehavior?.enabled,
      // "a creature you can see": midi's check, as the world's Targets you can see rule says
      canSee: has("who", SEEN_PRESETS.includes(preset)), mustSee: !!tg.mustSee,
      // Which creatures it may target (any preset but self)
      canCondition: preset !== "self", condition: tg.condition ?? "",
      seeHint: i18n(`midi-qol.EntryEditor.Activity.SeeRule.${configSettings.optionalRules?.targetMustBeSeen || "nothing"}`),
      who: !has("who", !["self", "custom"].includes(preset)) ? undefined : ["creature", "enemy", "ally"].map(w => option(w, i18n(`midi-qol.EntryEditor.Activity.Target.who.${w}s`), (tg.affectsType || "creature") === w)),
      onItem: undefined
    } : undefined,
    roll: {
      kinds: ROLL_KINDS.map(k => option(k, i18n(`midi-qol.EntryEditor.Activity.Roll.${k}`), data.type === k)),
      attack: attack ? {
        types: ["melee", "ranged"].map(v => option(v, i18n(`midi-qol.EntryEditor.Activity.AttackType.${v}`), (data.attack?.type?.value ?? "melee") === v)),
        classes: ["weapon", "spell", "unarmed"].map(v => option(v, i18n(`midi-qol.EntryEditor.Activity.AttackClass.${v}`), (data.attack?.type?.classification ?? "weapon") === v))
      } : undefined
    },
    check: check ? {
      abilities: abilities.map(a => option(a.id, a.label, data.check?.ability === a.id)),
      calculations: dcChoices, custom: calculation === "", formula: data.check?.dc?.formula ?? ""
    } : undefined,
    save: save ? {
      abilities: abilities.map(a => option(a.id, a.label, (data.save?.ability ?? []).includes(a.id))),
      calculations: [option("spellcasting", i18n("midi-qol.EntryEditor.Activity.DCField.spellcasting"), calculation === "spellcasting"),
        ...abilities.map(a => option(a.id, a.label, calculation === a.id)),
        option("", i18n("midi-qol.EntryEditor.Activity.DCField.custom"), calculation === "")],
      custom: calculation === "", formula: data.save?.dc?.formula ?? "",
      onSave: (data.damage?.parts?.length ?? 0) ? ["half", "none", "full"].map(v => option(v, i18n(`midi-qol.EntryEditor.Activity.OnSave.${v}`), (data.damage?.onSave ?? "half") === v)) : undefined
    } : undefined,
    parts: data.damage ? (data.damage.parts ?? []).map((part, i) => ({ i, formula: partFormula(part),
      types: damageTypes.map(t => option(t.id, t.label, (part.types ?? []).includes(t.id))),
      // A spell's damage grows with its slot (a cantrip's with the caster's level)
      scaling: data.spellLevel === undefined ? undefined : {
        modes: ["", "whole", "half"].map(m => option(m, i18n(`midi-qol.EntryEditor.Activity.Scaling.${data.spellLevel === 0 ? "cantrip" : "slot"}.${m || "none"}`), (part.scaling?.mode ?? "") === m)),
        number: part.scaling?.number ?? 1, on: !!part.scaling?.mode
      } })) : undefined,
    healing: data.healing ? { formula: partFormula(data.healing), types: healingTypes.map(t => option(t.id, t.label, (data.healing!.types ?? []).includes(t.id))) } : undefined,
    // With what the effect does, as its own block says it, and that block's edit button
    effects: (data.effects ?? []).map(e => {
      const effect = editedItem(ed)?.effects.get(e._id);
      const block = effect ? ed.homes.findIndex(home => home.document === effect) : -1;
      // One this activity alone applies is drawn in its block, just below: not said again here
      const appliers = [...((editedItem(ed)?.system as { activities?: Iterable<{ effects?: { _id?: string }[] }> } | undefined)?.activities ?? [])].filter(a => a.effects?.some(f => f._id === e._id)).length;
      return { id: e._id, name: cardText(ed).effectName(e._id), onSave: !!e.onSave, canOnSave: save, summary: appliers > 1 ? effectSummary(effect) : undefined, block, hasBlock: block >= 0 };
    }),
    newEffect: newEffectContext(ed, data),
    basics: basicsContext(ed, h),
    onUse: onUseFields(ed),
    weapon,
    trigger: triggerContext(ed, h, data),
    ...areaContext(ed, data)
  };
}

/** The Then line's fields (Trigger Activity), as edited */
export function triggerContext(ed: EditorState, h: Home, data: ActivityData) {
  const props = data.midiProperties ?? {};
  if (!hasTrigger(props) && !h.card?.trigger) return undefined;
  const option = (value: string, label: string, selected: boolean) => ({ value, label, selected });
  const own = (h.document as { id?: string }).id;
  const activities = [...((editedItem(ed)?.system as { activities?: Iterable<{ id: string, name?: string }> } | undefined)?.activities ?? [])].filter(a => a.id !== own || !!props.triggeredActivityChainLimit);
  const id = props.triggeredActivityId ?? "none";
  const to = props.triggeredActivityTargets ?? "targets";
  return {
    activities: [option("none", i18n("midi-qol.EntryEditor.Activity.Then.none"), id === "none"), ...activities.map(a => option(a.id, a.name ?? a.id, a.id === id))],
    to: TRIGGER_TARGETS.map(v => option(v, i18n(`midi-qol.TriggeredActivityTargetOptions.${v}`), v === to)),
    rollAs: TRIGGER_ROLL_AS.map(v => option(v, i18n(`midi-qol.TriggeredActivityRollAsOptions.${v}`), v === (props.triggeredActivityRollAs ?? "self"))),
    near: to === "near",
    within: props.triggeredActivityNearWithin ?? 30, max: props.triggeredActivityNearMax || "1",
    dispositions: TRIGGER_DISPOSITIONS.map(v => option(v, i18n(`midi-qol.Chain.Disposition.${v}`), v === (props.triggeredActivityNearDisposition ?? "any"))),
    condition: props.triggeredActivityConditionText ?? "", chain: props.triggeredActivityChainLimit ?? "",
    consume: props.triggeredActivityConsume ?? true, configure: props.triggeredActivityConfigure ?? true
  };
}

/** The weapon's update for its damage edits (on the item) */
export function weaponUpdates(ed: EditorState, h: Home): Record<string, unknown> {
  const source = activitySource(ed, h);
  const item = (h.document as { item?: Item.Implementation }).item;
  if (!h.card?.weapon || !source.weapon || !item) return {};
  return weaponUpdate(source.weapon, h.card.weapon, [...((item.system as { properties?: Set<string> }).properties ?? [])]);
}

/** The "+ effect" form: a condition, one of the item's effects or a new one; how long; ends on a save */
export function newEffectContext(ed: EditorState, data: ActivityData) {
  const form = ed.effectForm;
  const statuses = CONFIG.statusEffects.filter(s => s.id && s.name).map(s => ({ value: `status:${s.id}`, label: i18n(s.name!) }))
    .sort((a, b) => a.label.localeCompare(b.label));
  const effects = [...(editedItem(ed)?.effects ?? [])].filter(e => !(e as { transfer?: boolean }).transfer).map(e => ({ value: `effect:${e.id}`, label: e.name }));
  const pick = (list: { value: string, label: string }[]) => list.map(o => ({ ...o, selected: o.value === form.what }));
  // Common effects, by group (midi's: movement, defence, rolls; a module's own)
  const defs = effectPresetDefs();
  const groups = [...new Set(defs.map(d => d.group ?? "other"))];
  const presets = groups.map(g => ({ label: game.i18n?.has(`midi-qol.EffectPreset.group.${g}`) ? i18n(`midi-qol.EffectPreset.group.${g}`) : g,
    options: pick(defs.filter(d => (d.group ?? "other") === g).map(d => ({ value: `preset:${d.id}`, label: i18n(d.label) }))) }));
  const chosen = form.what.startsWith("preset:") ? defs.find(d => d.id === form.what.slice(7)) : undefined;
  const value = form.param || chosen?.param?.default || "";
  const param = chosen?.param ? { label: i18n(chosen.param.label), value, isSelect: chosen.param.type === "select", isNumber: chosen.param.type === "number",
    options: chosen.param.list ? optionList(chosen.param.list).map(o => ({ ...o, selected: o.value === value })) : [] } : undefined;
  return {
    presets, param,
    statuses: pick(statuses), effects: pick(effects), isNew: form.what === "new", name: form.name,
    duration: form.duration, units: ["", "rounds", "minutes", "hours"].map(u => ({ value: u, label: i18n(`midi-qol.EntryEditor.Activity.Units.${u || "none"}`), selected: u === form.units })),
    canRepeat: data.type === "save" && ed.cardPlace === mainBranch(data.type), repeat: form.repeat
  };
}

/** The area's fields: whether it acts, attached to, who, once per turn; each group's (what it does, when) */
export function areaContext(ed: EditorState, data: ActivityData) {
  const rb = data.regionBehavior;
  const option = (value: string, label: string, selected: boolean) => ({ value, label, selected });
  const activities = [...((editedItem(ed)?.system as { activities?: Iterable<{ id: string, identifier?: string, name?: string, type?: string }> } | undefined)?.activities ?? [])];
  const self = (ed.homes[ed.cardOpen ?? ed.at]?.document as { id?: string } | undefined)?.id;
  const effects = [...(editedItem(ed)?.effects ?? [])].filter(e => !(e as { transfer?: boolean }).transfer);
  const groups = areaGroups(rb?.rules ?? []).groups;
  const at = ed.cardField?.startsWith("area.") ? Number(ed.cardField.slice(5)) : -1;
  const group = groups[at];
  return {
    area: {
      lingers: !!rb?.enabled,
      attach: ["default", "caster", "target"].map(v => option(v, i18n(`midi-qol.EntryEditor.Activity.Area.attach.${v}`), (rb?.attachToken ?? "default") === v)),
      who: [["-1", "Target.who.enemys"], ["0", "Area.who.anyone"], ["1", "Target.who.allys"]].map(([v, l]) => option(v, i18n(`midi-qol.EntryEditor.Activity.${l}`), String(rb?.dispositionFilter ?? -1) === v)),
      once: rb?.oncePerTurn ?? true
    },
    areaGroup: group ? {
      index: at,
      kinds: ["use", "whileIn"].map(k => option(k, i18n(`midi-qol.EntryEditor.Activity.Area.kind.${k}`), group.kind === k)),
      isUse: group.kind === "use",
      targets: group.kind === "use"
        ? [...activities.filter(a => a.id !== self).map(a => option(a.identifier || a.id, a.name || a.id, [a.identifier, a.id].includes(group.targetId))),
          option("new", i18n("midi-qol.EntryEditor.Activity.Area.newSave"), group.targetId === "new")]
        : effects.map(e => option(e.id!, e.name, e.id === group.targetId)),
      triggers: group.kind === "use" ? AREA_TRIGGERS.map(tr => ({ value: tr, checked: group.triggers.includes(tr),
        short: i18n(`midi-qol.EntryEditor.Activity.Area.short.${tr}`), hint: i18n(`midi-qol.EntryEditor.Activity.Region.trigger.${tr}`),
        icon: ({ entry: "fa-right-to-bracket", turnStart: "fa-hourglass-start", turnEnd: "fa-hourglass-end", exit: "fa-right-from-bracket" } as Record<string, string>)[tr] ?? "fa-circle" })) : undefined
    } : undefined
  };
}

/** The area's groups as edited so far (from the activity's rules the first time) */
export function areaGroupsOf(ed: EditorState, h: Home): AreaGroup[] {
  if (!h.card) return [];
  if (!h.card.area?.groups) {
    const split = areaGroups(activitySource(ed, h).regionBehavior?.rules ?? []);
    h.card.area = { ...(h.card.area ?? {}), groups: split.groups, other: split.other };
  }
  return h.card.area!.groups!;
}

/** An activity's choices as rows of fields: id, label, what is chosen, how many, a list's options */
export function homeChoiceRows(home: Home) {
  let list: Record<string, unknown>[] = [];
  try { const parsed = JSON.parse(home.choices || "[]"); if (Array.isArray(parsed)) list = parsed; } catch { return undefined; }
  const option = (value: string, label: string, selected: boolean) => ({ value, label, selected });
  return list.map((c, i) => {
    const kind = typeof c.kind === "string" ? c.kind : "option";
    const options = Array.isArray(c.options) ? (c.options as unknown[]).map(o => typeof o === "string" ? o : (o as { value?: string })?.value ?? "").filter(Boolean).join(", ") : "";
    return { i, id: c.id ?? "", label: c.label ?? "", min: c.min ?? "", max: c.max ?? "", options, isOption: kind === "option",
      // A list from a source (the damage parts' types, the activity's effects) has no options of its own
      source: typeof c.source === "string" ? c.source : "",
      kinds: ["targets", "option", "conditions", "damageType", "ability", "skill", "creatureType", "number", "allocate"].map(k => option(k, i18n(`midi-qol.EntryEditor.ChoiceKind.${k}`), k === kind)) };
  });
}

/** The choices' JSON after their fields (rows by index; keys the fields don't show kept) */
export function homeChoicesFromFields(data: Record<string, unknown>, json: string): string {
  if (!Object.keys(data).some(k => k.startsWith("hc."))) return json;
  let list: Record<string, unknown>[];
  try { const parsed = JSON.parse(json || "[]"); if (!Array.isArray(parsed)) return json; list = parsed; } catch { return json; }
  const text = (key: string) => String(data[key] ?? "").trim();
  const next = list.map((c, i) => {
    if (!(`hc.${i}.kind` in data)) return c;
    const kind = text(`hc.${i}.kind`) || "option";
    const updated: Record<string, unknown> = { ...c, id: text(`hc.${i}.id`) || c.id, label: text(`hc.${i}.label`) || undefined, kind,
      min: text(`hc.${i}.min`) || undefined, max: text(`hc.${i}.max`) || undefined };
    if (kind === "option" && !c.source && `hc.${i}.options` in data) {
      const values = text(`hc.${i}.options`).split(",").map(v => v.trim()).filter(Boolean);
      // An option's label kept where it had one
      const before = Array.isArray(c.options) ? c.options as (string | { value: string, label?: string })[] : [];
      updated.options = values.map(v => before.find(o => typeof o === "object" && o.value === v) ?? v);
    }
    for (const key of ["min", "max"]) if (typeof updated[key] === "string" && Number.isNumeric(updated[key])) updated[key] = Number(updated[key]);
    for (const key of Object.keys(updated)) if (updated[key] === undefined) delete updated[key];
    return updated;
  });
  return JSON.stringify(next, null, 2);
}

/** The area's update on save: the region behaviour, and a save activity made for it where a group asks for "a new save" */
export function areaUpdates(ed: EditorState, h: Home): { activity: Record<string, unknown>, newActivity?: Record<string, unknown> } {
  if (!h.card?.area) return { activity: {} };
  const source = activitySource(ed, h);
  const region = editedRegion(source.regionBehavior, h.card.area);
  let newActivity: Record<string, unknown> | undefined;
  if (region.rules?.some(r => r.targetId === "new")) {
    const item = editedItem(ed);
    const id = foundry.utils.randomID();
    newActivity = areaSaveActivity(id, game.i18n?.format("midi-qol.EntryEditor.Activity.Area.saveName", { name: item?.name ?? "" }) ?? "Save", !!item && String(item.type) === "spell");
    region.rules = region.rules.map(r => r.targetId === "new" ? { ...r, targetId: id } : r);
  }
  if (JSON.stringify(region) === JSON.stringify({ enabled: false, attachToken: "default", dispositionFilter: -1, oncePerTurn: true, rules: [], ...(source.regionBehavior ?? {}) })) return { activity: {} };
  return { activity: { regionBehavior: region }, ...(newActivity ? { newActivity } : {}) };
}

/** The activity's activation, duration, concentration and uses as dnd5e resolves them, and where each is kept */
export function basicsOf(h: Home): { current: Basics, where: BasicsWhere } {
  type Prepared = {
    _source?: { activation?: { override?: boolean }, duration?: { override?: boolean }, uses?: { max?: string, recovery?: { period?: string, formula?: string }[] }, consumption?: { targets?: { type: string }[] } },
    activation?: { type?: string, value?: number | null }, duration?: { value?: unknown, units?: string, concentration?: boolean }, item?: Item.Implementation
  };
  const a = h.document as Prepared;
  const item = a.item;
  const system = item?.system as { _source?: { uses?: { max?: string, recovery?: { period?: string, formula?: string }[] } }, properties?: Set<string> } | undefined;
  const spell = !!item && String(item.type) === "spell";
  const durationOnItem = spell && !a._source?.duration?.override;
  const usesOnItem = !a._source?.uses?.max && !!system?._source?.uses?.max;
  const uses = usesOnItem ? system!._source!.uses! : a._source?.uses;
  const recovery = uses?.max ? uses.recovery?.[0] : undefined;
  return {
    current: {
      activation: a.activation?.type ?? "", activationValue: a.activation?.value ?? null,
      durationValue: a.duration?.value === null || a.duration?.value === undefined ? "" : String(a.duration.value), durationUnits: a.duration?.units ?? "",
      concentration: !!a.duration?.concentration || (durationOnItem && !!system?.properties?.has("concentration")),
      usesPeriod: recovery?.period ?? "", usesMax: recovery ? String(uses?.max ?? "") : "", recharge: recovery?.period === "recharge" ? String(recovery.formula ?? "6") : ""
    },
    where: { activationOnItem: spell && !a._source?.activation?.override, durationOnItem, usesOnItem,
      itemProperties: [...(system?.properties ?? [])], consumption: a._source?.consumption?.targets ?? [] }
  };
}

export function basicsEdited(ed: EditorState, h: Home): Basics {
  return { ...basicsOf(h).current, ...(h.card?.basics ?? {}) };
}

export function basicsUpdatesOf(ed: EditorState, h: Home): { activity: Record<string, unknown>, item: Record<string, unknown> } {
  if (!h.card?.basics && !h.card?.basicsExtra) return { activity: {}, item: {} };
  const { current, where } = basicsOf(h);
  const updates = h.card.basics ? basicsUpdate(current, basicsEdited(ed, h), where) : { activity: {}, item: {} };
  // Registered fields whose value changed: their own updates
  for (const field of basicsExtra(h)) {
    if (!field.changed) continue;
    try {
      const update = field.def.update(field.value, h.document);
      Object.assign(updates.activity, update.activity ?? {});
      Object.assign(updates.item, update.item ?? {});
    } catch (err) { console.warn(`midi-qol | basicsFields ${field.def.id}: update() failed`, err); }
  }
  return updates;
}

/** The registered basics fields (basicsFields service): read, as edited, worded */
export function basicsExtra(h: Home): { def: BasicsFieldDef, value: unknown, changed: boolean, text?: string }[] {
  if (!isActivity(h.document)) return [];
  return basicsFieldDefs(h.document).map(def => {
    let read: unknown, text: string | undefined;
    try { read = def.read(h.document); } catch { read = undefined; }
    const edited = h.card?.basicsExtra && def.id in h.card.basicsExtra;
    const value = edited ? h.card!.basicsExtra![def.id] : read;
    try { text = def.text?.(value, h.document); } catch { text = undefined; }
    return { def, value, changed: !!edited && JSON.stringify(value) !== JSON.stringify(read), text };
  });
}

/** "Action · Concentration, up to 1 minute · 3 uses per Long Rest", as dnd5e words each */
export function basicsText(b: Basics): string {
  const dnd5e = CONFIG.DND5E as unknown as { activityActivationTypes: Record<string, { label?: string }>, timePeriods: Record<string, string>, timeUnits: Record<string, unknown>, limitedUsePeriods: Record<string, { label?: string }> };
  const formatTime = (globalThis as { dnd5e?: { utils?: { formatTime?(value: number, unit: string): string } } }).dnd5e?.utils?.formatTime;
  const parts: string[] = [];
  const activation = dnd5e.activityActivationTypes[b.activation]?.label;
  if (activation) parts.push(`${b.activationValue && b.activationValue > 1 ? `${b.activationValue} ` : ""}${i18n(activation)}`);
  let duration = "";
  if (b.durationUnits) duration = b.durationValue && b.durationUnits in dnd5e.timeUnits && formatTime ? formatTime(Number(b.durationValue) || 0, b.durationUnits) : i18n(dnd5e.timePeriods[b.durationUnits] ?? "");
  if (duration) parts.push(b.concentration ? game.i18n?.format("midi-qol.EntryEditor.Activity.Basics.concentrationText", { duration }) ?? duration : duration);
  if (b.usesPeriod === "recharge") parts.push(game.i18n?.format("midi-qol.EntryEditor.Activity.Basics.rechargeText", { range: b.recharge === "6" || !b.recharge ? "6" : `${b.recharge}–6` }) ?? "");
  else if (b.usesPeriod) parts.push(game.i18n?.format("midi-qol.EntryEditor.Activity.Basics.usesText", { max: b.usesMax || "1", period: i18n(dnd5e.limitedUsePeriods[b.usesPeriod]?.label ?? b.usesPeriod) }) ?? "");
  return parts.join(" · ");
}

/** The basics chip's fields */
export function basicsContext(ed: EditorState, h: Home) {
  const b = basicsEdited(ed, h);
  const dnd5e = CONFIG.DND5E as unknown as { activityActivationTypes: Record<string, { label?: string, group?: string }>, timePeriods: Record<string, string>, scalarTimePeriods: Record<string, string>, limitedUsePeriods: Record<string, { label?: string }> };
  const option = (value: string, label: string, selected: boolean) => ({ value, label, selected });
  return {
    activation: [option("", "—", !b.activation), ...Object.entries(dnd5e.activityActivationTypes).map(([k, v]) => option(k, i18n(v.label ?? k), b.activation === k))],
    activationValue: b.activationValue ?? "", hasActivationValue: ["minute", "hour", "day", "legendary", "mythic", "crew"].includes(b.activation),
    units: [option("", "—", !b.durationUnits), ...Object.entries(dnd5e.timePeriods).map(([k, v]) => option(k, i18n(v), b.durationUnits === k))],
    durationValue: b.durationValue, scalar: b.durationUnits in dnd5e.scalarTimePeriods, concentration: b.concentration,
    uses: [option("", i18n("midi-qol.EntryEditor.Activity.Basics.noLimit"), !b.usesPeriod), option("recharge", i18n("midi-qol.EntryEditor.Activity.Basics.recharge"), b.usesPeriod === "recharge"),
      ...Object.entries(dnd5e.limitedUsePeriods).map(([k, v]) => option(k, game.i18n?.format("midi-qol.EntryEditor.Activity.Basics.per", { period: i18n(v.label ?? k) }) ?? k, b.usesPeriod === k))],
    usesMax: b.usesMax || "1", isRecharge: b.usesPeriod === "recharge", hasMax: !!b.usesPeriod && b.usesPeriod !== "recharge",
    extra: basicsExtra(h).map(({ def, value }) => ({ id: def.id, label: i18n(def.label), value, checked: !!value,
      isSelect: def.type === "select", isCheckbox: def.type === "checkbox", isNumber: def.type === "number",
      options: (def.options ?? []).map(o => ({ ...o, selected: o.value === String(value ?? "") })) })),
    recharge: ["2", "3", "4", "5", "6"].map(n => option(n, n === "6" ? "6" : `${n}–6`, (b.recharge || "6") === n))
  };
}

/** The new effects a home's card made (not the item's own ones it picked), created on the item when saved */
export async function createNewEffects(h: Home) {
  const item = (h.document as { item?: Item.Implementation }).item;
  const made = (h.card?.newEffects ?? []).filter(e => !e.existing);
  if (item && made.length) await item.createEmbeddedDocuments("ActiveEffect", made.map(newEffectData) as never[], { keepId: true });
}

/** The open card's fields read into its edits */
export function readCard(ed: EditorState, data: Record<string, unknown>) {
  const h = ed.cardOpen === undefined ? undefined : ed.homes[ed.cardOpen];
  if (!h?.card || !Object.keys(data).some(k => k.startsWith("card."))) return;
  // A contributor's fields: their values as given
  for (const [key, value] of Object.entries(data))
    if (key.startsWith("card.x.")) (h.cardValues ??= {})[key.slice("card.x.".length)] = value;
  if ("card.checkAbility" in data) h.card.checkAbility = String(data["card.checkAbility"] ?? "");
  if ("card.attackType" in data) h.card.attackType = String(data["card.attackType"] ?? "");
  if ("card.weapon.formula" in data) {
    const list = (key: string) => ([] as unknown[]).concat(data[key] ?? []).map(String).filter(Boolean);
    h.card.includeBase = !!data["card.weapon.includeBase"];
    h.card.weapon = { formula: String(data["card.weapon.formula"] ?? ""), types: list("card.weapon.types"), versatile: !!data["card.weapon.versatile"],
      ...("card.weapon.versatileFormula" in data ? { versatileFormula: String(data["card.weapon.versatileFormula"] ?? ""), versatileTypes: list("card.weapon.versatileTypes") } : {}) };
  }
  if ("card.trigger.activity" in data) {
    const near = "card.trigger.within" in data;
    const trigger: TriggerEdits = { activity: String(data["card.trigger.activity"] ?? "none"), to: String(data["card.trigger.to"] ?? "targets"),
      rollAs: String(data["card.trigger.rollAs"] ?? "self"), condition: String(data["card.trigger.condition"] ?? ""), chain: String(data["card.trigger.chain"] ?? "").trim(),
      consume: !!data["card.trigger.consume"], configure: !!data["card.trigger.configure"],
      ...(near ? { within: Number(data["card.trigger.within"]) || 0, max: String(data["card.trigger.max"] ?? "1").trim() || "1", disposition: String(data["card.trigger.disposition"] ?? "any") } : {}) };
    h.card.trigger = trigger;
  }
  if ("card.onuse.name" in data && ed.onUse) {
    const index = ed.cardField?.startsWith("onuse.") ? Number(ed.cardField.slice(6)) : -1;
    const row = ed.onUse.rows[index];
    if (row) { row.macroName = String(data["card.onuse.name"] ?? "").trim(); row.option = String(data["card.onuse.option"] ?? row.option); }
  }
  if ("card.basics.activation" in data) {
    const value = (key: string) => data[`card.basics.${key}`];
    const b = { ...(h.card.basics ?? {}) };
    b.activation = String(value("activation") ?? "");
    if ("card.basics.activationValue" in data) b.activationValue = value("activationValue") === "" || value("activationValue") === null ? null : Number(value("activationValue"));
    b.durationUnits = String(value("durationUnits") ?? "");
    if ("card.basics.durationValue" in data) b.durationValue = String(value("durationValue") ?? "");
    b.concentration = !!value("concentration");
    b.usesPeriod = String(value("usesPeriod") ?? "");
    if ("card.basics.usesMax" in data) b.usesMax = String(value("usesMax") ?? "");
    if ("card.basics.recharge" in data) b.recharge = String(value("recharge") ?? "");
    h.card.basics = b;
    const extra = { ...(h.card.basicsExtra ?? {}) };
    for (const { def } of basicsExtra(h)) {
      const key = `card.basicsx.${def.id}`;
      if (!(key in data)) continue;
      extra[def.id] = def.type === "checkbox" ? !!data[key] : def.type === "number" ? (data[key] === "" || data[key] === null ? null : Number(data[key])) : data[key];
    }
    if (Object.keys(extra).length) h.card.basicsExtra = extra;
  }
  // The area: its own settings, then the open group's
  if ("card.area.lingers" in data || "card.area.attach" in data) {
    h.card.area = { ...(h.card.area ?? {}),
      ...("card.area.lingers" in data ? { enabled: !!data["card.area.lingers"] } : {}),
      ...("card.area.attach" in data ? { attach: String(data["card.area.attach"]) } : {}),
      ...("card.area.who" in data ? { who: Number(data["card.area.who"]) } : {}),
      ...("card.area.once" in data ? { oncePerTurn: !!data["card.area.once"] } : {}) };
  }
  if ("card.area.g.kind" in data) {
    const groups = areaGroupsOf(ed, h);
    const index = ed.cardField?.startsWith("area.") ? Number(ed.cardField.slice(5)) : -1;
    const group = groups[index];
    if (group) {
      const kind = String(data["card.area.g.kind"]) as AreaGroup["kind"];
      const targetId = String(data["card.area.g.target"] ?? "");
      groups[index] = kind !== group.kind
        ? kind === "use" ? { kind, targetId: "new", triggers: ["entry", "turnEnd"] } : { kind, targetId: [...(editedItem(ed)?.effects ?? [])][0]?.id ?? "" }
        : kind === "use" ? { kind, targetId, triggers: AREA_TRIGGERS.filter(tr => !!data[`card.area.g.trigger.${tr}`]) } : { kind, targetId };
    }
  }
  if ("card.new.what" in data) {
    const what = String(data["card.new.what"] ?? "");
    ed.effectForm = { what, name: String(data["card.new.name"] ?? ed.effectForm.name),
      duration: String(data["card.new.duration"] ?? ""), units: String(data["card.new.units"] ?? ""), repeat: !!data["card.new.repeat"],
      // Another effect picked: its own default value
      param: what === ed.effectForm.what ? String(data["card.new.param"] ?? ed.effectForm.param) : "" };
  }
  if (Object.keys(data).some(k => k.startsWith("card.target."))) {
    const target = { ...(h.card.target ?? {}) };
    const num = (key: string) => { const v = data[`card.target.${key}`]; return v === undefined || v === "" || v === null ? undefined : Number(v); };
    const preset = data["card.target.preset"] as TargetPreset | undefined;
    // Another preset starts from its own defaults
    if (preset && preset !== "custom" && preset !== (target.preset ?? targetPreset(activitySource(ed, h).targeting ?? {}, activitySource(ed, h).targetPresets))) h.card.target = { preset };
    else {
      if (preset && preset !== "custom") target.preset = preset;
      for (const key of ["count", "range", "size", "width"] as const) if (num(key) !== undefined) target[key] = num(key);
      if (typeof data["card.target.shape"] === "string") target.shape = data["card.target.shape"] as string;
      if (typeof data["card.target.who"] === "string") target.who = data["card.target.who"] as string;
      if ("card.target.see" in data) target.see = !!data["card.target.see"];
      if (typeof data["card.target.condition"] === "string") target.condition = data["card.target.condition"] as string;
      h.card.target = target;
    }
  }
  if ("card.attackClass" in data) h.card.attackClass = String(data["card.attackClass"] ?? "");
  if ("card.rollKind" in data) {
    const to = String(data["card.rollKind"] ?? "") as RollKind;
    const was = h.card.convertTo ?? activitySource(ed, h).type;
    if (ROLL_KINDS.includes(to) && to !== was) {
      h.card.convertTo = to === activitySource(ed, h).type ? undefined : to;
      // Actions added to a branch follow it; the old roll's own edits don't apply to the new one
      for (const draft of h.drafts) {
        const moved = moveBranchEntry(entryForSave(draft), to);
        draft.entry.id = moved.id;
        draft.entry.on = moved.on;
      }
      Object.assign(h.card, { saveAbility: undefined, checkAbility: undefined, dcCalculation: undefined, dcFormula: undefined, onSave: undefined, parts: undefined, healing: undefined, effectsOnSave: undefined, attackType: undefined, attackClass: undefined });
      return;
    }
  }
  const now = activityNow(ed, h);
  const edits = h.card;
  if ("card.saveAbility" in data) edits.saveAbility = ([] as unknown[]).concat(data["card.saveAbility"] ?? []).map(String).filter(Boolean);
  if ("card.dcCalculation" in data) edits.dcCalculation = String(data["card.dcCalculation"] ?? "");
  if ("card.dcFormula" in data) edits.dcFormula = String(data["card.dcFormula"] ?? "");
  if ("card.onSave" in data) edits.onSave = String(data["card.onSave"] ?? "half");
  const typesOf = (key: string, fallback: string[] | undefined) => key in data ? ([] as unknown[]).concat(data[key] ?? []).map(String).filter(Boolean) : [...(fallback ?? [])];
  const parts = (now.damage?.parts ?? []).map((part, i) => ({
    formula: String(data[`card.part.${i}.formula`] ?? partFormula(part)), types: typesOf(`card.part.${i}.types`, part.types),
    ...(`card.part.${i}.scaling.mode` in data ? { scaling: { mode: String(data[`card.part.${i}.scaling.mode`] ?? ""),
      number: data[`card.part.${i}.scaling.number`] === undefined || data[`card.part.${i}.scaling.number`] === "" ? part.scaling?.number ?? 1 : Number(data[`card.part.${i}.scaling.number`]) } } : {})
  }));
  if (parts.length) edits.parts = parts;
  if (now.healing && "card.healing.formula" in data) edits.healing = { formula: String(data["card.healing.formula"] ?? ""), types: typesOf("card.healing.types", now.healing.types) };
  const onSave: Record<string, boolean> = {};
  for (const e of now.effects ?? []) if (`card.effect.${e._id}` in data) onSave[e._id] = !!data[`card.effect.${e._id}`];
  if (Object.keys(onSave).length) edits.effectsOnSave = { ...edits.effectsOnSave, ...onSave };
}
