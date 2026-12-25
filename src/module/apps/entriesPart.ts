import { i18n, MODULE_ID } from "../../midi-qol.js";
import { CONFIG_PARTS, isOwnSheet, registerConfigPart, statusLine } from "../services/genericActions/configSection.js";
import { convertOvertime, overtimeChangeCount, overtimeConversion, overtimeProgress } from "../lib/entries/overtime.js";
import { convertOnUse, onUseConversion, onUseLineCount } from "../lib/entries/onUseConvert.js";
import { canEditEntries, ENTRIES_PATH, entryHomeOf } from "../lib/entries/homes.js";
import { configSchema, configSpec, configValues } from "../lib/entries/config.js";
import { triggersFor, triggerTypeOf } from "../lib/entries/triggerTypes.js";
import { mountEntries, type EntriesView } from "./entriesForm.js";
import { ObjectSettings } from "./ObjectSettings.js";
import { areaRulesOf, convertRegionRules, regionRuleCount } from "../lib/entries/areaEvents.js";
import type { Activity } from "../../globals.js";

/*
 * A document's rules edited in its Midi QOL settings window (midi's rules form): an item's with its activities' and
 * effects' under their names, an effect's, an activity's, a module's object's. Midi's own window, whichever sheet the
 * document uses. Saved as edited; the window draws again when the document changes. Opened by Edit on the sheet's Midi
 * rules tab, and from the sheet's header menu.
 */

type RulesDocument = (Item.Implementation | ActiveEffect.Implementation) & { update(data: object): Promise<unknown> };
/** A module's document that holds rules (registerHome: Midi QOL World's objects) */
type HomeDocument = foundry.abstract.Document.Any & { update(data: object): Promise<unknown> };
/** An activity: its rules are in its flags, as an item's */
type RuledActivity = Activity & { uuid: string, name?: string, item?: Item.Implementation, regionBehavior?: { enabled?: boolean },
  update(data: object, operation?: object): Promise<unknown> };
type Ruled = RulesDocument | HomeDocument | RuledActivity;

const rulesDocument = (doc: unknown): doc is RulesDocument => doc instanceof Item || doc instanceof ActiveEffect;
const homeDocument = (doc: unknown): doc is HomeDocument => doc instanceof foundry.abstract.Document && !rulesDocument(doc) && !!entryHomeOf(doc);
const activityDocument = (doc: unknown): doc is RuledActivity => !!doc && typeof doc === "object" && !(doc instanceof foundry.abstract.Document)
  && (doc as { documentName?: unknown }).documentName === "Activity" && typeof (doc as { uuid?: unknown }).uuid === "string";
/** Where a document's rules are kept */
const rulesPath = (doc: unknown) => (activityDocument(doc) ? undefined : entryHomeOf(doc)?.path) ?? ENTRIES_PATH;

const saved = (doc: RulesDocument): doc is RulesDocument & { uuid: string } => typeof doc.uuid === "string";

function hasRules(doc: Ruled): boolean {
  const list: unknown = foundry.utils.getProperty(doc, rulesPath(doc));
  return Array.isArray(list) && list.length > 0;
}

function itemOf(doc: RulesDocument): Item.Implementation | undefined {
  if (doc instanceof Item) return doc;
  return doc.parent instanceof Item ? doc.parent : undefined;
}

/** Each rules holder's layout (by uuid), kept while its window draws again */
const rulesViews = new Map<string, EntriesView>();
function viewOf(uuid: string): EntriesView {
  let view = rulesViews.get(uuid);
  if (!view) rulesViews.set(uuid, view = {});
  return view;
}

const PART = "midi-qol.rules";

/**
 * Midi's rules form for a document (an item with its activities' and effects' rules, an effect, an activity, a
 * module's object): its Midi QOL settings at the Rules part, one window per document, brought to the front when open
 * @param doc the document
 * @param rule a rule shown open: what holds it, its id
 * @returns the window
 */
export function openRulesAt(doc: Ruled & { uuid: string }, rule?: { uuid: string, id: string }): ObjectSettings {
  let holder: unknown;
  try { holder = rule ? fromUuidSync(rule.uuid) : undefined; } catch { holder = undefined; }
  const list: unknown = holder ? foundry.utils.getProperty(holder, rulesPath(holder)) : undefined;
  const at = rule && Array.isArray(list) ? list.findIndex(entry => (entry as { id?: unknown } | null)?.id === rule.id) : -1;
  if (rule && at >= 0) viewOf(rule.uuid).open = String(at);
  return ObjectSettings.open(doc, PART);
}

/** Asks, naming what the rules can't say, then replaces the effect's OverTime changes by rules; opens its Rules part */
export async function convertOvertimeAsked(effect: ActiveEffect.Implementation): Promise<boolean> {
  const { entries, problems } = overtimeConversion(effect);
  if (!entries.length) {
    ui.notifications?.warn([i18n("midi-qol.Entries.OverTime.Nothing"), ...problems].join(" "));
    return false;
  }
  const list = problems.length ? `<p>${i18n("midi-qol.Entries.OverTime.Problems")}</p><ul>${problems.map(p => `<li>${foundry.utils.escapeHTML(p)}</li>`).join("")}</ul>` : "";
  const yes = await foundry.applications.api.DialogV2.confirm({ window: { title: i18n("midi-qol.Entries.OverTime.Convert") },
    content: `<p>${i18n("midi-qol.Entries.OverTime.Ask").replace("{count}", String(entries.length))}</p>${list}` });
  if (!yes) return false;
  await convertOvertime(effect);
  if (typeof effect.uuid === "string") ObjectSettings.open(effect as ActiveEffect.Implementation & { uuid: string }, PART);
  return true;
}

/** Asks, naming the lines that stay in the table, then keeps the item's on-use macro lines as rules; opens its Rules part */
export async function convertOnUseAsked(item: Item.Implementation): Promise<boolean> {
  const { entries, problems } = onUseConversion(item);
  if (!entries.length) {
    ui.notifications?.warn([i18n("midi-qol.Entries.OnUse.Nothing"), ...problems].join(" "));
    return false;
  }
  const list = problems.length ? `<p>${i18n("midi-qol.Entries.OnUse.Problems")}</p><ul>${problems.map(p => `<li>${foundry.utils.escapeHTML(p)}</li>`).join("")}</ul>` : "";
  const yes = await foundry.applications.api.DialogV2.confirm({ window: { title: i18n("midi-qol.Entries.OnUse.Convert") },
    content: `<p>${i18n("midi-qol.Entries.OnUse.Ask").replace("{count}", String(entries.length))}</p>${list}` });
  if (!yes) return false;
  await convertOnUse(item);
  if (typeof item.uuid === "string") ObjectSettings.open(item as Item.Implementation & { uuid: string }, PART);
  return true;
}

/** An item's on-use macro lines, offered as rules */
function onUseTableLines(item: Item.Implementation): HTMLElement[] {
  const count = onUseLineCount(item);
  if (!count) return [];
  const line = statusLine(i18n("midi-qol.Entries.OnUse.Has").replace("{count}", String(count)),
    { label: i18n("midi-qol.Entries.OnUse.Convert"), onClick: () => convertOnUseAsked(item) });
  line.dataset.entriesOnUse = "convert";
  return [line];
}

/** An effect's OverTime changes (offered as rules) and its counts under way (with their reset) */
function overtimeLines(effect: ActiveEffect.Implementation): HTMLElement[] {
  const lines: HTMLElement[] = [];
  const changes = overtimeChangeCount(effect);
  if (changes) {
    const line = statusLine(i18n("midi-qol.Entries.OverTime.Has").replace("{count}", String(changes)),
      { label: i18n("midi-qol.Entries.OverTime.Convert"), onClick: () => convertOvertimeAsked(effect) });
    line.dataset.entriesOvertime = "convert";
    lines.push(line);
  }
  const progress = overtimeProgress(effect);
  if (progress) {
    const parts = [
      progress.savesRemaining !== undefined ? `${i18n("midi-qol.OverTimeEditor.SavesRemaining")}: ${progress.savesRemaining}` : "",
      progress.failsRemaining !== undefined ? `${i18n("midi-qol.OverTimeEditor.FailsRemaining")}: ${progress.failsRemaining}` : "",
      progress.permanent ? i18n("midi-qol.OverTimeEditor.Permanent") : ""].filter(Boolean);
    const line = statusLine(parts.join(", "), { label: i18n("midi-qol.Entries.OverTime.Reset"),
      onClick: () => effect.update({ flags: { [MODULE_ID]: { overtime: new foundry.data.operators.ForcedDeletion() } } }) });
    line.dataset.entriesOvertime = "progress";
    lines.push(line);
  }
  return lines;
}

/** A holder's name over its rules; clicked, it opens the holder's own sheet (an activity is made again when its item changes: found by uuid) */
function holderHeading(text: string, uuid: string | null | undefined): HTMLElement {
  const heading = document.createElement("div");
  heading.className = "midi-qol-rules-holder-name";
  const link = document.createElement("a");
  link.textContent = text;
  link.dataset.tooltip = "midi-qol.Entries.Form.OpenSheet";
  link.addEventListener("click", () => {
    const holder = uuid ? fromUuidSync(uuid) as { sheet?: { render(options: object): unknown } } | null : null;
    void holder?.sheet?.render({ force: true });
  });
  heading.append(link);
  return heading;
}

/** One holder's rules as midi's form, saved as edited, with what else is offered for them (OverTime changes, on-use lines, area rules) */
function rulesSection(doc: Ruled, only = false): HTMLElement {
  const section = document.createElement("div");
  section.className = "midi-qol-rules-holder";
  const host = document.createElement("div");
  section.append(host);
  const activity = activityDocument(doc);
  // An activity is made again when its item changes: read where it is now
  const live = (): Ruled => activity ? (fromUuidSync(doc.uuid) as RuledActivity | null) ?? doc : doc;
  const item = activity ? doc.item : rulesDocument(doc) ? itemOf(doc) : undefined;
  const path = rulesPath(doc);
  const stored = (): unknown => (activity ? foundry.utils.getProperty(live(), `_source.${path}`) : undefined) ?? foundry.utils.getProperty(live(), path);
  const owner = (doc as { parent?: unknown }).parent instanceof Actor ? (doc as { parent: Actor.Implementation }).parent : item?.parent instanceof Actor ? item.parent : null;
  const update = (data: object) => (live() as { update(data: object, operation?: object): Promise<unknown> }).update(data, { midiQolPart: true });
  const mount = () => mountEntries(host, {
    view: viewOf(String(doc.uuid)),
    // The item's rules kept elsewhere (its own, its activities', its effects'): a rule here may name their choices
    otherRules: () => {
      const whole = doc instanceof Item ? doc : item;
      if (!whole) return [];
      // @ts-expect-error no dnd5e-types
      const holders: unknown[] = [whole, ...(whole.system.activities ?? []), ...whole.effects];
      return holders.filter(holder => (holder as { uuid?: string }).uuid !== doc.uuid).flatMap(holder => {
        const list: unknown = foundry.utils.getProperty(holder as object, rulesPath(holder));
        return Array.isArray(list) ? list : [];
      });
    },
    // Its settings (an item's, its overlay's when it has none), saved at once
    ...(doc instanceof Item ? { settings: { fields: configSchema(doc), values: () => configValues(doc),
      save: (key: string, value: unknown) => update(value === undefined ? { [`flags.midi-qol.config.-=${key}`]: null } : { [`flags.midi-qol.config.${key}`]: value }) } } : {}),
    // Only its settings: no rules shown, none added
    ...(only ? { single: true } : {}),
    home: activity ? "activity" : doc instanceof ActiveEffect ? "effect" : doc instanceof Item ? "item" : "object",
    get: only ? () => [] : stored,
    // Saved at once, and only this holder drawn again: the window's other parts keep what is not yet saved in them
    set: async entries => { await update({ [path]: entries }); mount(); },
    // What a rule here may be on: its actor's type's triggers, an object's own (registerTriggers)
    events: [...triggersFor(triggerTypeOf(doc))],
    // @ts-expect-error no dnd5e-types
    activities: [...(item?.system.activities ?? [])].map((a: { id: string, name?: string, identifier?: string }) => ({ id: a.id, name: a.name, identifier: a.identifier })),
    effects: (item?.effects.contents ?? []).map(e => ({ id: e.id ?? "", name: e.name })),
    conditionParent: owner ?? item ?? null,
    actor: owner
  });
  mount();
  if (doc instanceof ActiveEffect) section.append(...overtimeLines(doc));
  if (doc instanceof Item) section.append(...onUseTableLines(doc));
  if (activity) section.append(...areaLines(doc));
  return section;
}

/** An activity's area rules still in their first form (offered as rules), or at an area that does not act */
function areaLines(activity: RuledActivity): HTMLElement[] {
  const marked = (line: HTMLElement) => { line.classList.add("midi-qol-area-rules"); return [line]; };
  const first = regionRuleCount(activity);
  if (first && activity.regionBehavior?.enabled) {
    return marked(statusLine(i18n("midi-qol.Entries.Area.Has").replace("{count}", String(first)),
      { label: i18n("midi-qol.Entries.Area.Convert"), onClick: () => convertRegionRules(activity) }));
  }
  // Rules at the area's events do nothing until the area acts
  if (!activity.regionBehavior?.enabled && areaRulesOf(activity).length) {
    return marked(statusLine(i18n("midi-qol.Entries.Area.Off"),
      { label: i18n("midi-qol.Entries.Area.TurnOn"), onClick: () => activity.update({ "regionBehavior.enabled": true, "target.override": true }) }));
  }
  return [];
}

/** An owner who may not edit rules still sets the item's settings (the part shows only those) */
const settingsOnly = (doc: unknown): doc is Item.Implementation => doc instanceof Item && !canEditEntries(doc) && !!doc.isOwner && configSpec(doc).length > 0;

export function registerEntriesPart() {
  // The document's own sheet's header menu: its rules, where a first one is added
  Hooks.on("getHeaderControlsDocumentSheetV2", (app: { document?: unknown }, controls: object[]) => {
    const doc = app.document;
    if (!rulesDocument(doc) || !saved(doc) || !(canEditEntries(doc) || settingsOnly(doc)) || !isOwnSheet(app, doc)) return;
    controls.push({ icon: "fa-solid fa-list-check", label: "midi-qol.Entries.Form.Rules", action: "midiQolRules", onClick: () => ObjectSettings.open(doc, PART) });
  });
  registerConfigPart(PART, {
    order: CONFIG_PARTS.rules + 1,
    rulesView: true,
    applies: doc => (rulesDocument(doc) && (canEditEntries(doc) || settingsOnly(doc))) || (homeDocument(doc) && !!game.user?.isGM)
      || (activityDocument(doc) && canEditEntries(doc.item)),
    // An item with nothing of midi's gets no settings button
    button: doc => ((rulesDocument(doc) || homeDocument(doc)) && hasRules(doc)) || (doc instanceof ActiveEffect && overtimeChangeCount(doc) > 0)
      || (doc instanceof Item && onUseLineCount(doc) > 0),
    build: doc => {
      if (!rulesDocument(doc) && !homeDocument(doc) && !activityDocument(doc)) return undefined;
      const fieldset = document.createElement("fieldset");
      const only = settingsOnly(doc);
      // An item with activities or effects: its own rules under its name, as theirs are
      const whole = rulesDocument(doc) ? itemOf(doc) : undefined;
      if (whole && whole === doc && !only) {
        const name = whole.name;
        // @ts-expect-error no dnd5e-types
        const parts: number = (whole.system.activities?.size ?? 0) + whole.effects.size;
        if (parts) {
          fieldset.append(holderHeading(`${i18n("DOCUMENT.Item")}: ${name}`, whole.uuid));
        }
      }
      fieldset.append(rulesSection(doc, only));
      let on = hasRules(doc);
      // An item's window holds all its rules: its activities' and effects' under their names
      if (doc instanceof Item && !only) {
        // @ts-expect-error no dnd5e-types
        const held: (RuledActivity | ActiveEffect.Implementation)[] = [...(doc.system.activities ?? []), ...doc.effects];
        for (const holder of held) {
          const heading = holderHeading(`${i18n(holder instanceof ActiveEffect ? "DOCUMENT.ActiveEffect" : "midi-qol.Entries.Field.activity")}: ${holder.name ?? ""}`, holder.uuid);
          fieldset.append(heading, rulesSection(holder as Ruled));
          on ||= hasRules(holder as Ruled);
        }
      }
      return { fieldset, label: i18n("midi-qol.ActivitySheetTabs.rules"), on, toggle: false };
    }
  });
}
