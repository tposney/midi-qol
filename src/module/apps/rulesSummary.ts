import { i18n, MODULE_ID } from "../../midi-qol.js";
import { canEditEntries, entryHomeOf, type EntryDocument } from "../lib/entries/homes.js";
import { rulesInWords, type RulesGroup } from "../lib/entries/rulesSummary.js";
import { openRulesAt } from "./entriesPart.js";
import { isOwnSheet } from "../services/genericActions/configSection.js";

/** A rule of the summary: what holds it, its id */
export type RuleAt = { uuid: string, id: string };
type Open = (rule?: RuleAt) => void;

/** The rules of a document in words, read-only; Edit, or a rule, opens where they are edited: drawn into the document's sheets */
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
  const link = make("button", "midi-qol-rules-summary-open");
  link.type = "button";
  link.append(make("i", "fa-solid fa-pen-to-square"), ` ${i18n("midi-qol.RulesSummary.Edit")}`);
  link.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); open(); });
  head.append(link);
  section.append(head);
  if (!groups.some(g => g.rules.length)) section.append(make("p", "hint midi-qol-rules-summary-none", i18n("midi-qol.RulesSummary.None")));
  for (const group of groups) {
    if (group.label) section.append(make("h5", "midi-qol-rules-summary-holder", group.label));
    const list = make("ul", "midi-qol-rules-summary-list");
    for (const rule of group.rules) {
      const row = make("li", "midi-qol-rules-summary-rule");
      row.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); open({ uuid: group.uuid, id: rule.id }); });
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

/** What holds rules: an item, an effect, an activity, a module's object */
type Ruled = EntryDocument & { uuid: string };
type RulesOpener = (document: Ruled, rule?: RuleAt) => void;

let opener: RulesOpener = (document, rule) => openRulesAt(document as Parameters<typeof openRulesAt>[0], rule);
/**
 * What the Midi rules tab's Edit opens, in place of midi's rules form (the editor module's window); the returned
 * function puts midi's back. One window per document: asked again, the opener brings its window to the front.
 */
export function setRulesOpener(open: RulesOpener): () => void {
  const before = opener;
  opener = open;
  return () => { if (opener === open) opener = before; };
}

const SHEET_WIDTH = 720;
const RULES_TAB = "midiRules";

/** dnd5e's item sheets (the container sheet copied the tabs and parts it inherits): a Midi rules tab of their own */
function addRulesTab() {
  type TabbedSheet = { TABS: { tab: string, label: string, condition?: (document: unknown) => boolean }[], PARTS: Record<string, object> };
  const sheets = globalThis.dnd5e?.applications?.item as Record<string, TabbedSheet | undefined> | undefined;
  for (const sheet of [sheets?.ItemSheet5e, sheets?.ContainerSheet]) {
    if (!sheet?.TABS || !sheet.PARTS || sheet.TABS.some(t => t.tab === RULES_TAB)) continue;
    sheet.TABS.push({ tab: RULES_TAB, label: "midi-qol.RulesSummary.Title", condition: document => document instanceof Item && canEditEntries(document) });
    sheet.PARTS[RULES_TAB] = { template: `modules/${MODULE_ID}/templates/apps/rules-tab.hbs`, scrollable: [""] };
  }
}

type TabbedApp = { element?: HTMLElement | null, tabGroups?: Record<string, string | null | undefined> };

/**
 * A sheet's Midi rules tab: its own (dnd5e's item sheets), else one added to its first tab group, as that group's tabs
 * are drawn (Foundry changes tabs by what is in the window). None for a sheet without tabs.
 */
function rulesTabOf(app: TabbedApp): HTMLElement | undefined {
  const root = app.element;
  if (!root) return undefined;
  const own = root.querySelector<HTMLElement>(`.tab[data-tab="${RULES_TAB}"]:not([data-midi-rules-tab])`);
  if (own) return own;
  const sample = root.querySelector<HTMLElement>('.window-content nav.tabs [data-action="tab"][data-group][data-tab]:not([data-midi-rules-tab])');
  const group = sample?.dataset.group;
  const panels = group ? Array.from(root.querySelectorAll<HTMLElement>(`.window-content .tab[data-group="${group}"]:not([data-midi-rules-tab])`)) : [];
  const last = panels.at(-1);
  if (!sample?.parentElement || !group || !last) return undefined;
  let link = sample.parentElement.querySelector<HTMLElement>(":scope > [data-midi-rules-tab]");
  if (!link) {
    // As the sheet draws its own tabs: one of them, with midi's icon and name
    link = sample.cloneNode(true) as HTMLElement;
    link.classList.remove("active");
    link.removeAttribute("aria-pressed");
    link.removeAttribute("data-tooltip");
    Object.assign(link.dataset, { action: "tab", group, tab: RULES_TAB, midiRulesTab: "true" });
    const icon = link.querySelector("i");
    const label = link.querySelector("span") ?? link;
    if (icon) icon.className = "fa-solid fa-diagram-project";
    if (label === link && icon) link.replaceChildren(icon, ` ${i18n("midi-qol.RulesSummary.Title")}`);
    else label.textContent = i18n("midi-qol.RulesSummary.Title");
    sample.parentElement.append(link);
  }
  let section = last.parentElement?.querySelector<HTMLElement>(`:scope > .tab[data-midi-rules-tab]`);
  if (!section) {
    section = document.createElement("section");
    section.className = "tab scrollable midi-qol-rules-tab";
    Object.assign(section.dataset, { group, tab: RULES_TAB, midiRulesTab: "true" });
    last.after(section);
  }
  const active = app.tabGroups?.[group] === RULES_TAB;
  link.classList.toggle("active", active);
  section.classList.toggle("active", active);
  return section;
}

/** Whether the user edits the rules this document holds: an item's or effect's (canEditEntries), a module's object's (GMs) */
function holdsRules(document: unknown): document is Ruled & foundry.abstract.Document.Any {
  if (document instanceof Item || document instanceof ActiveEffect) return canEditEntries(document);
  return document instanceof foundry.abstract.Document && !!entryHomeOf(document) && !!game.user?.isGM;
}

/** The Midi rules tab of a document's own sheet, for what else goes in it (the settings button); none: not a sheet with one */
export function rulesTabFor(app: unknown, document: unknown): HTMLElement | undefined {
  return holdsRules(document) && isOwnSheet(app, document) ? rulesTabOf(app as TabbedApp) : undefined;
}

/**
 * The document's rules in words with Edit, in its sheet's Midi rules tab (a sheet without tabs: at the end of its
 * content); drawn again each render
 * @param place where, when not the sheet's tab (an activity sheet's Rules tab)
 */
export function drawRulesSummary(app: TabbedApp, document: Ruled, place?: HTMLElement | null): void {
  const root = app.element;
  if (!root) return;
  root.querySelectorAll(".midi-qol-rules-summary").forEach(old => old.remove());
  let groups: RulesGroup[] = [];
  try { groups = rulesInWords(document as unknown as Parameters<typeof rulesInWords>[0]); } catch (err) { console.warn("midi-qol | rules summary", err); }
  const summary = rulesSummaryElement(groups, rule => opener(document, rule));
  const tab = place ?? rulesTabOf(app);
  if (tab) tab.prepend(summary);
  else (root.querySelector(".window-content") ?? root).append(summary);
}

/** Every sheet of a document that can hold rules: its Midi rules tab, the rules in words with Edit */
export function registerRulesSummary() {
  addRulesTab();
  Hooks.on("renderDocumentSheetV2", (app: foundry.applications.api.DocumentSheetV2.Any) => {
    const document = app.document;
    // Only the document's own sheets
    if (!holdsRules(document) || !document.uuid || !isOwnSheet(app, document)) return;
    // The system's item sheet opens narrow and can't be resized: wider, however it was opened
    if (document instanceof Item && Number(app.position.width) < SHEET_WIDTH) app.setPosition({ width: SHEET_WIDTH });
    drawRulesSummary(app as unknown as TabbedApp, document as unknown as Ruled);
  });
  Hooks.on("renderActivitySheet", app => {
    const sheet = app as TabbedApp & { activity?: Ruled & { item?: { isOwner?: boolean } } };
    if (!sheet.activity || !canEditEntries(sheet.activity.item)) return;
    // midi's sheets have a Rules tab under Midi QOL; another's gets the tab
    drawRulesSummary(sheet, sheet.activity, sheet.element?.querySelector<HTMLElement>(".midi-qol-rules-host"));
  });
}
