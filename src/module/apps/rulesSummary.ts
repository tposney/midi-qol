import { i18n } from "../../midi-qol.js";
import type { RulesGroup } from "../lib/entries/rulesSummary.js";

/** The rules of a document in words, read-only, with a way to the events view: drawn into the system's sheets */
export function rulesSummaryElement(groups: RulesGroup[], open: () => void): HTMLElement {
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
  link.addEventListener("click", event => { event.preventDefault(); event.stopPropagation(); open(); });
  head.append(link);
  section.append(head);
  for (const group of groups) {
    if (group.label) section.append(make("h5", "midi-qol-rules-summary-holder", group.label));
    const list = make("ul", "midi-qol-rules-summary-list");
    for (const rule of group.rules) {
      const row = make("li", "");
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

/** Into each of the sheet's listed tabs (the first that exists: sheets differ), else the end of its content; redrawn each render */
export function drawRulesSummary(root: HTMLElement, places: { selector: string, groups: RulesGroup[] }[], open: () => void): void {
  root.querySelectorAll(".midi-qol-rules-summary").forEach(old => old.remove());
  for (const place of places) {
    if (!place.groups.some(g => g.rules.length)) continue;
    const target = root.querySelector<HTMLElement>(place.selector) ?? root.querySelector<HTMLElement>(".window-content");
    target?.append(rulesSummaryElement(place.groups, open));
  }
}
