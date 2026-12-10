import { i18n, MODULE_ID } from "../../midi-qol.js";
import { canEditEntries, type EntryDocument } from "../lib/entries/homes.js";
import { rulesInWords, type RulesGroup } from "../lib/entries/rulesSummary.js";
import { openRulesAt } from "./entriesPart.js";
import { isOwnSheet } from "../services/interactions/configSection.js";

/** A rule of the summary: what holds it, its id */
export type RuleAt = { uuid: string, id: string };
type Open = (holders: string[], rule?: RuleAt) => void;

/** The rules of a document in words, read-only; the button or a rule opens where they are edited: drawn into the system's sheets */
export function rulesSummaryElement(groups: RulesGroup[], open: Open): HTMLElement {
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, text?: string) => {
    const element = document.createElement(tag);
    if (className) element.className = className;
    if (text !== undefined) element.textContent = text;
    return element;
  };
  const section = make("section", "midi-qol-rules-summary");
  const head = make("header", "midi-qol-rules-summary-head");
  head.append(make("i", "fa-solid fa-diagram-project"), make("strong", "", i18n("midi-qol.RulesSummary.Title")));
  const link = make("button", "midi-qol-rules-summary-open", i18n("midi-qol.RulesSummary.Open"));
  link.type = "button";
  const holders = () => groups.filter(g => g.rules.length).map(g => g.uuid);
  link.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); open(holders()); });
  head.append(link);
  section.append(head);
  for (const group of groups) {
    if (group.label) section.append(make("h5", "midi-qol-rules-summary-holder", group.label));
    const list = make("ul", "midi-qol-rules-summary-list");
    for (const rule of group.rules) {
      const row = make("li", "midi-qol-rules-summary-rule");
      row.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); open(holders(), { uuid: group.uuid, id: rule.id }); });
      for (const line of rule.lines) {
        const div = make("div", "", line.text);
        if (line.indent) div.style.paddingLeft = `${line.indent * 16}px`;
        row.append(div);
      }
      if (rule.options) row.append(make("div", "hint", rule.options));
      list.append(row);
    }
    section.append(list);
  }
  return section;
}

/**
 * Into each of the sheet's listed tabs (the first that exists: sheets differ), else the end of its content; redrawn
 * each render. `always`: drawn with no rules too (the item sheet's own tab)
 */
export function drawRulesSummary(root: HTMLElement, places: { selector: string, groups: RulesGroup[], always?: boolean }[], open: Open): void {
  root.querySelectorAll(".midi-qol-rules-summary").forEach(old => old.remove());
  for (const place of places) {
    if (!place.always && !place.groups.some(g => g.rules.length)) continue;
    const target = root.querySelector<HTMLElement>(place.selector) ?? root.querySelector<HTMLElement>(".window-content");
    // The item sheet's own tab: first in it (the settings button after)
    if (place.always) target?.prepend(rulesSummaryElement(place.groups, open));
    else target?.append(rulesSummaryElement(place.groups, open));
  }
}

/** A sheet the summary is drawn in: where it is, and how to leave it */
export interface RulesSheet {
  element?: HTMLElement;
  position: { left?: number | null, top?: number | null, width?: number | null };
  close(): Promise<unknown>;
  changeTab?(tab: string, group: string): void;
}
/** `holders`: what holds the rules the summary shows (uuids: the item, activities, effects), in its order; `rule`: the one clicked */
type RulesOpener = (sheet: RulesSheet, document: EntryDocument, holders: string[], rule?: RuleAt) => void;

type Opened = { render(options: object): Promise<unknown>, changeTab?(tab: string, group: string): void };

/**
 * Where rules are edited: the first of the summary's holders, in its own place (an item's or an effect's Midi QOL
 * settings; an activity's sheet, at its Rules tab)
 */
const openRules: RulesOpener = (sheet, document, holders, rule) => {
  const found: unknown = [...(rule ? [rule.uuid] : []), ...holders].map(uuid => { try { return fromUuidSync(uuid); } catch { return undefined; } }).find(Boolean) ?? document;
  if (found instanceof Item || found instanceof ActiveEffect) {
    if (found.uuid) openRulesAt(found as typeof found & { uuid: string }, rule?.uuid === found.uuid ? rule.id : undefined);
    return;
  }
  // An activity: its own sheet (this one, when the summary is on it)
  const activitySheet = (found as { sheet?: Opened } | undefined)?.sheet;
  const rulesTab = (app: Opened) => { app.changeTab?.("midi-qol", "sheet"); app.changeTab?.("rules", "midi-qol"); };
  if (!activitySheet || activitySheet === (sheet as unknown)) return rulesTab(sheet as unknown as Opened);
  void activitySheet.render({ force: true }).then(() => rulesTab(activitySheet));
};
let opener: RulesOpener = openRules;
/** What the summary's button opens, in place of midi's rules form; the returned function puts midi's back */
export function setRulesOpener(open: RulesOpener): () => void {
  opener = open;
  return () => { if (opener === open) opener = openRules; };
}

const SHEET_WIDTH = 720;

/** What the item sheet's Midi rules tab shows in place of the summary: drawn into the tab each render */
type RulesTabView = (item: Item.Implementation, tab: HTMLElement, sheet: RulesSheet) => void | Promise<void>;
let tabView: RulesTabView | undefined;
/** The item sheet's Midi rules tab drawn by `view` (the editor's automation view); the returned function puts midi's summary back */
export function setRulesTabView(view: RulesTabView): () => void {
  tabView = view;
  return () => { if (tabView === view) tabView = undefined; };
}

const RULES_TAB = "midiRules";

/** dnd5e's item sheets (the container sheet copied the tabs and parts it inherits): a Midi rules tab, the summary drawn into it */
function addRulesTab() {
  type TabbedSheet = { TABS: { tab: string, label: string, condition?: (document: unknown) => boolean }[], PARTS: Record<string, object> };
  const sheets = globalThis.dnd5e?.applications?.item as Record<string, TabbedSheet | undefined> | undefined;
  for (const sheet of [sheets?.ItemSheet5e, sheets?.ContainerSheet]) {
    if (!sheet?.TABS || !sheet.PARTS || sheet.TABS.some(t => t.tab === RULES_TAB)) continue;
    sheet.TABS.push({ tab: RULES_TAB, label: "midi-qol.RulesSummary.Title", condition: document => document instanceof Item && canEditEntries(document) });
    sheet.PARTS[RULES_TAB] = { template: `modules/${MODULE_ID}/templates/apps/rules-tab.hbs`, scrollable: [""] };
  }
}

/** The document's rules in words on the system's sheets, which have no place for them: an item's by its activities and by its effects */
export function registerRulesSummary() {
  addRulesTab();
  const summary = (sheet: RulesSheet, document: EntryDocument, places: (groups: RulesGroup[]) => { selector: string, groups: RulesGroup[], always?: boolean }[]) => {
    if (!sheet.element) return;
    let groups: RulesGroup[] = [];
    try { groups = rulesInWords(document as unknown as Parameters<typeof rulesInWords>[0]); } catch (err) { console.warn("midi-qol | rules summary", err); }
    drawRulesSummary(sheet.element, places(groups), (holders, rule) => opener(sheet, document, holders, rule));
  };
  Hooks.on("renderDocumentSheetV2", (app: foundry.applications.api.DocumentSheetV2.Any) => {
    const document = app.document;
    // Only the document's own sheets
    if (!(document instanceof Item || document instanceof ActiveEffect) || !isOwnSheet(app, document) || !canEditEntries(document)) return;
    // The system's item sheet opens narrow and can't be resized: wider, however it was opened
    if (document instanceof Item && Number(app.position.width) < SHEET_WIDTH) app.setPosition({ width: SHEET_WIDTH });
    // An item's in its sheet's Midi rules tab: the view set for it (the editor's), else the summary
    const tab = document instanceof Item ? app.element?.querySelector<HTMLElement>(`.tab[data-tab="${RULES_TAB}"]`) : null;
    if (tab && tabView) {
      tab.querySelectorAll(".midi-qol-rules-summary").forEach(old => old.remove());
      // Its own place at the top of the tab: what else the tab holds (the settings button) stays
      let view = tab.querySelector<HTMLElement>(":scope > .midi-qol-rules-tab-view");
      if (!view) { view = window.document.createElement("div"); view.className = "midi-qol-rules-tab-view"; tab.prepend(view); }
      void Promise.resolve(tabView(document as Item.Implementation, view, app as unknown as RulesSheet)).catch(err => console.warn("midi-qol | rules tab", err));
      return;
    }
    // Other item sheets: by its activities and by its effects; an effect's on its changes
    summary(app as unknown as RulesSheet, document as unknown as EntryDocument, groups => tab
      ? [{ selector: `.tab[data-tab="${RULES_TAB}"]`, groups, always: true }]
      : document instanceof Item
        ? [{ selector: '.tab[data-tab="activities"]', groups: groups.filter(g => !g.effect) }, { selector: '.tab[data-tab="effects"]', groups: groups.filter(g => g.effect) }]
        : [{ selector: '.tab[data-tab="changes"]', groups }]);
  });
  Hooks.on("renderActivitySheet", app => {
    const sheet = app as RulesSheet & { activity?: EntryDocument & { item?: { isOwner?: boolean } } };
    if (!sheet.activity || !canEditEntries(sheet.activity.item)) return;
    summary(sheet, sheet.activity, groups => [{ selector: '.tab[data-tab="effect"]', groups }]);
  });
}
