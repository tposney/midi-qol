import { i18n, MODULE_ID } from "../../midi-qol.js";
import { CONFIG_PARTS, isOwnSheet, registerConfigPart, statusLine } from "../services/interactions/configSection.js";
import { convertOvertime, overtimeChangeCount, overtimeConversion, overtimeProgress } from "../lib/entries/overtime.js";
import { convertOnUse, onUseConversion, onUseLineCount } from "../lib/entries/onUseConvert.js";
import { canEditEntries, entryHomeOf } from "../lib/entries/homes.js";
import { configSchema, configSpec, configValues } from "../lib/entries/config.js";
import { triggersFor, triggerTypeOf } from "../lib/entries/triggerTypes.js";
import { mountEntries, type EntriesView } from "./entriesForm.js";
import { ObjectSettings } from "./ObjectSettings.js";

/*
 * An item's or effect's rules (`flags.midi-qol.entries`) edited in its Midi QOL settings window, the same form as an
 * activity's Rules tab: midi's own window, whichever sheet the document uses. Saved as edited; the window draws again
 * when the document changes. Opened by the sheet's settings button where there are rules, and always from the sheet's
 * header menu (a first rule).
 */

type RulesDocument = (Item.Implementation | ActiveEffect.Implementation) & { update(data: object): Promise<unknown> };
/** A module's document that holds rules (registerHome: Midi QOL World's objects) */
type HomeDocument = foundry.abstract.Document.Any & { update(data: object): Promise<unknown> };

const rulesDocument = (doc: unknown): doc is RulesDocument => doc instanceof Item || doc instanceof ActiveEffect;
const homeDocument = (doc: unknown): doc is HomeDocument => doc instanceof foundry.abstract.Document && !rulesDocument(doc) && !!entryHomeOf(doc);
/** Where a document's rules are kept */
const rulesPath = (doc: unknown) => entryHomeOf(doc)?.path ?? `flags.${MODULE_ID}.entries`;

const saved = (doc: RulesDocument): doc is RulesDocument & { uuid: string } => typeof doc.uuid === "string";

function hasRules(doc: RulesDocument | HomeDocument): boolean {
  const list: unknown = foundry.utils.getProperty(doc, rulesPath(doc));
  return Array.isArray(list) && list.length > 0;
}

function itemOf(doc: RulesDocument): Item.Implementation | undefined {
  if (doc instanceof Item) return doc;
  return doc.parent instanceof Item ? doc.parent : undefined;
}

/** Each document's rules layout, kept while its window draws again */
const rulesViews = new WeakMap<object, EntriesView>();

const PART = "midi-qol.rules";

/** The document's Midi QOL settings at its Rules part, the rule with this id open */
export function openRulesAt(doc: RulesDocument & { uuid: string }, id?: string) {
  const list: unknown = foundry.utils.getProperty(doc, rulesPath(doc));
  const at = id && Array.isArray(list) ? list.findIndex(entry => (entry as { id?: unknown } | null)?.id === id) : -1;
  const view = rulesViews.get(doc) ?? {};
  rulesViews.set(doc, view);
  if (at >= 0) view.open = String(at);
  ObjectSettings.open(doc, PART);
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
    applies: doc => (rulesDocument(doc) && (canEditEntries(doc) || settingsOnly(doc))) || (homeDocument(doc) && !!game.user?.isGM),
    // An item with nothing of midi's gets no settings button
    button: doc => ((rulesDocument(doc) || homeDocument(doc)) && hasRules(doc)) || (doc instanceof ActiveEffect && overtimeChangeCount(doc) > 0)
      || (doc instanceof Item && onUseLineCount(doc) > 0),
    build: doc => {
      if (!rulesDocument(doc) && !homeDocument(doc)) return undefined;
      const fieldset = document.createElement("fieldset");
      const item = rulesDocument(doc) ? itemOf(doc) : undefined;
      const path = rulesPath(doc);
      const stored = (): unknown => foundry.utils.getProperty(doc, path);
      if (!rulesViews.has(doc)) rulesViews.set(doc, {});
      const only = settingsOnly(doc);
      const mount = () => mountEntries(fieldset, {
        view: rulesViews.get(doc),
        // Its settings (an item's, its overlay's when it has none), saved at once
        ...(doc instanceof Item ? { settings: { fields: configSchema(doc), values: () => configValues(doc),
          save: (key: string, value: unknown) => (doc as { update(data: object, operation?: object): Promise<unknown> }).update(value === undefined ? { [`flags.midi-qol.config.-=${key}`]: null } : { [`flags.midi-qol.config.${key}`]: value }, { midiQolPart: true }) } } : {}),
        // Only its settings: no rules shown, none added
        ...(only ? { single: true } : {}),
        home: rulesDocument(doc) ? (doc instanceof ActiveEffect ? "effect" : "item") : "object",
        get: only ? () => [] : stored,
        // Saved at once, and only this part drawn again: the window's other parts keep what is not yet saved in them
        set: async entries => { await (doc as { update(data: object, operation?: object): Promise<unknown> }).update({ [path]: entries }, { midiQolPart: true }); mount(); },
        // What a rule here may be on: its actor's type's triggers, an object's own (registerTriggers)
        events: [...triggersFor(triggerTypeOf(doc))],
        // @ts-expect-error no dnd5e-types
        activities: [...(item?.system.activities ?? [])].map((a: { id: string, name?: string, identifier?: string }) => ({ id: a.id, name: a.name, identifier: a.identifier })),
        effects: (item?.effects.contents ?? []).map(e => ({ id: e.id ?? "", name: e.name })),
        conditionParent: doc.parent instanceof Actor ? doc.parent : item?.parent instanceof Actor ? item.parent : item ?? null,
        actor: doc.parent instanceof Actor ? doc.parent : item?.parent instanceof Actor ? item.parent : null
      });
      mount();
      const list = stored();
      if (doc instanceof ActiveEffect) fieldset.append(...overtimeLines(doc));
      if (doc instanceof Item) fieldset.append(...onUseTableLines(doc));
      return { fieldset, label: i18n("midi-qol.ActivitySheetTabs.rules"), on: Array.isArray(list) && list.length > 0, toggle: false };
    }
  });
}
