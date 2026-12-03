import { i18n, MODULE_ID } from "../../midi-qol.js";
import { CONFIG_PARTS, isOwnSheet, registerConfigPart, statusLine } from "../services/interactions/configSection.js";
import { convertOvertime, overtimeChangeCount, overtimeConversion, overtimeProgress } from "../lib/entries/overtime.js";
import { convertOnUse, onUseConversion, onUseLineCount } from "../lib/entries/onUseConvert.js";
import { canEditEntries, entryHomeOf } from "../lib/entries/homes.js";
import { triggersFor, triggerTypeOf } from "../lib/entries/triggerTypes.js";
import { mountEntries, type EntriesView } from "./entriesForm.js";
import { ObjectSettings } from "./ObjectSettings.js";

/*
 * An item's or effect's rules (`flags.midi-qol.entries`) edited in its Midi QOL settings window, the same form as an
 * activity's Rules tab: midi's own window, whichever sheet the document uses. Saved as edited; the window draws again
 * when the document changes. Opened by the sheet's settings button where there are rules, and always from the sheet's
 * header menu (a first rule).
 */

type RulesDocument = (Item.Implementation | ActiveEffect.Implementation | Actor.Implementation) & { update(data: object): Promise<unknown> };
/** A module's document that holds rules (registerHome: Midi QOL World's objects) */
type HomeDocument = foundry.abstract.Document.Any & { update(data: object): Promise<unknown> };

const rulesDocument = (doc: unknown): doc is RulesDocument => doc instanceof Item || doc instanceof ActiveEffect || doc instanceof Actor;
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
export async function convertOnUseAsked(item: Item.Implementation | Actor.Implementation): Promise<boolean> {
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
  if (typeof item.uuid === "string") ObjectSettings.open(item as (Item.Implementation | Actor.Implementation) & { uuid: string }, PART);
  return true;
}

/** An item's on-use macro lines, offered as rules */
function onUseTableLines(item: Item.Implementation | Actor.Implementation): HTMLElement[] {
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

export function registerEntriesPart() {
  // The document's own sheet's header menu: its rules, where a first one is added
  Hooks.on("getHeaderControlsDocumentSheetV2" as never, ((app: { document?: unknown }, controls: object[]) => {
    const doc = app.document;
    if (!rulesDocument(doc) || !saved(doc) || !canEditEntries(doc) || !isOwnSheet(app, doc)) return;
    controls.push({ icon: "fa-solid fa-list-check", label: "midi-qol.Entries.Form.Rules", action: "midiQolRules", onClick: () => ObjectSettings.open(doc, PART) });
  }) as never);
  registerConfigPart(PART, {
    order: CONFIG_PARTS.rules + 1,
    applies: doc => (rulesDocument(doc) && canEditEntries(doc)) || (homeDocument(doc) && !!game.user?.isGM),
    // An item with nothing of midi's gets no settings button
    button: doc => ((rulesDocument(doc) || homeDocument(doc)) && hasRules(doc)) || (doc instanceof ActiveEffect && overtimeChangeCount(doc) > 0)
      || ((doc instanceof Item || doc instanceof Actor) && onUseLineCount(doc) > 0),
    build: doc => {
      if (!rulesDocument(doc) && !homeDocument(doc)) return undefined;
      const fieldset = document.createElement("fieldset");
      const item = rulesDocument(doc) ? itemOf(doc) : undefined;
      const path = rulesPath(doc);
      const stored = (): unknown => foundry.utils.getProperty(doc, path);
      if (!rulesViews.has(doc)) rulesViews.set(doc, {});
      const mount = () => mountEntries(fieldset, {
        view: rulesViews.get(doc),
        home: rulesDocument(doc) ? (doc instanceof ActiveEffect ? "effect" : doc instanceof Actor ? "actor" : "item") : "object",
        get: stored,
        // Saved at once, and only this part drawn again: the window's other parts keep what is not yet saved in them
        set: async entries => { await (doc as { update(data: object, operation?: object): Promise<unknown> }).update({ [path]: entries }, { midiQolPart: true }); mount(); },
        // What a rule here may be on: its actor's type's triggers, an object's own (registerTriggers)
        events: [...triggersFor(triggerTypeOf(doc))],
        // @ts-expect-error no dnd5e-types
        activities: [...(item?.system.activities ?? [])].map((a: { id: string, name?: string, identifier?: string }) => ({ id: a.id, name: a.name, identifier: a.identifier })),
        effects: (item?.effects.contents ?? []).map(e => ({ id: e.id ?? "", name: e.name })),
        conditionParent: doc instanceof Actor ? doc : doc.parent instanceof Actor ? doc.parent : item?.parent instanceof Actor ? item.parent : item ?? null,
        actor: doc instanceof Actor ? doc : doc.parent instanceof Actor ? doc.parent : item?.parent instanceof Actor ? item.parent : null
      });
      mount();
      const list = stored();
      if (doc instanceof ActiveEffect) fieldset.append(...overtimeLines(doc));
      if (doc instanceof Item || doc instanceof Actor) fieldset.append(...onUseTableLines(doc));
      return { fieldset, label: i18n("midi-qol.ActivitySheetTabs.rules"), on: Array.isArray(list) && list.length > 0, toggle: false };
    }
  });
}
