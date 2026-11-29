/*
 * M9 (plan section 11, user 2026-11-29): one "Midi QOL Interactions" section in a placeable's config, holding each
 * part midi adds (found by searching, lock and trap, attackable object) in that order, whichever render hook adds its
 * part first. A module's part takes its own order number.
 */

export const CONFIG_PARTS = { search: 10, lock: 20, object: 30 } as const;

/** The section in this config form: placed after the door settings on a wall, else at the end of the sheet's body */
function sectionOf(form: HTMLElement): HTMLFieldSetElement {
  const existing = form.querySelector<HTMLFieldSetElement>("fieldset[data-midi-interactions]");
  if (existing) return existing;
  const section = document.createElement("fieldset");
  section.dataset.midiInteractions = "true";
  const legend = document.createElement("legend");
  legend.textContent = game.i18n?.localize("midi-qol.Interactions.Config.legend") ?? "Midi QOL Interactions";
  section.append(legend);
  const doorFieldset = Array.from(form.querySelectorAll("fieldset")).find(f => f.querySelector("[name='door']"));
  const body = form.querySelector(".tab[data-group='sheet']") ?? form.querySelector(".standard-form.scrollable") ?? form.querySelector(".scrollable");
  const footer = form.querySelector("footer.form-footer");
  if (doorFieldset) doorFieldset.after(section);
  else if (body) body.append(section);
  else if (footer) footer.before(section);
  else form.append(section);
  return section;
}

/** Puts a part (its own fieldset, a legend of its own) in the section, in order */
export function addConfigPart(form: HTMLElement, order: number, part: HTMLFieldSetElement) {
  const section = sectionOf(form);
  part.dataset.midiPartOrder = String(order);
  const after = Array.from(section.querySelectorAll<HTMLFieldSetElement>(":scope > fieldset[data-midi-part-order]"))
    .find(other => Number(other.dataset.midiPartOrder) > order);
  if (after) after.before(part);
  else section.append(part);
}

/** The config's form (the app's root may be the form itself) */
export const configForm = (html: HTMLElement): HTMLElement | null => html.matches("form") ? html : html.querySelector("form");
