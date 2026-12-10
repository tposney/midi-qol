import { configLabel } from "../../utils.js";
import { i18n } from "../../../midi-qol.js";
import { computeSkillAdvantage } from "../../patching.js";
import { skillBonusSources } from "../../lib/rollParts.js";
import { escape, hubNote, hubRow } from "./sections.js";

/*
 * The hub out of combat. The 2024 exploration actions (Search, Study, Influence, Hide) in the
 * Actions tab, each its skills as buttons (no cost outside combat); in the turn area, light sources with the time left
 * on them (effects that change the token's light). Rests are the character sheet's, not the hub's.
 */

const EXPLORATION: Record<string, string[]> = {
  search: ["prc", "ins", "med", "sur"],
  study: ["arc", "his", "inv", "nat", "rel"],
  influence: ["dec", "itm", "per", "prf", "ani"],
  hide: ["ste"]
};

const skillLabel = (id: string) => configLabel("skill", id);

/** The exploration row of the Actions tab (out of combat) */
export function explorationHtml(): string {
  return Object.entries(EXPLORATION).map(([action, skills]) =>
    hubRow(escape(i18n(`midi-qol.Explore.${action}`)), skills.map(skill =>
      `<button type="button" class="midi-hub-action" data-hub-action="exploreSkill" data-skill="${skill}" data-preview="skill:${skill}"
        data-tooltip="${escape(skillLabel(skill))}">${escape(skillLabel(skill))}</button>`).join(""), "midi-hub-explore")).join("");
}

const signed = (n: number) => `${n < 0 ? "−" : "+"}${Math.abs(n)}`;

/**
 * A skill button's hover: the check's total, what makes it up (the ability, proficiency, each bonus with where it comes
 * from) and its advantage or disadvantage with their sources, as the roll would get them now
 */
export async function skillTooltip(actor: Actor.Implementation, skill: string): Promise<string> {
  // @ts-expect-error no dnd5e-types
  const data = actor.system.skills?.[skill] as { ability?: string, mod?: number, total?: number, prof?: { multiplier?: number, flat?: number } } | undefined;
  if (!data) return "";
  const lines = [`<strong>${escape(skillLabel(skill))} ${signed(data.total ?? 0)}</strong>`];
  if (data.ability) lines.push(`${escape(configLabel("ability", data.ability))} ${signed(data.mod ?? 0)}`);
  const multiplier = data.prof?.multiplier ?? 0;
  // @ts-expect-error no dnd5e-types
  if (multiplier && data.prof?.flat) lines.push(`${escape(CONFIG.DND5E.proficiencyLevels[multiplier] ?? "")} ${signed(data.prof.flat)}`);
  for (const source of skillBonusSources(actor, skill, data.ability)) lines.push(`${escape(source.label)}${source.value ? ` ${escape(source.value)}` : ""}`);
  const { attribution } = await computeSkillAdvantage(actor, skill, {});
  const named = (type: keyof typeof attribution) => Object.values(attribution[type] ?? {}).filter(Boolean).map(escape).join(", ");
  for (const [type, label] of [["ADV", "DND5E.Advantage"], ["DIS", "DND5E.Disadvantage"], ["NOADV", "midi-qol.RollDialog.NoAdvantage"], ["NODIS", "midi-qol.RollDialog.NoDisadvantage"]] as const) {
    const names = named(type);
    if (names) lines.push(`${escape(i18n(label))}: ${names}`);
  }
  return lines.map(line => `<div>${line}</div>`).join("");
}

/** The turn area out of combat: the light sources on the creature (its effects that change its token's light), with
 * the time left */
export function lightsHtml(actor: Actor.Implementation): string {
  const lights = actor.appliedEffects.filter(effect => (effect.changes ?? []).some(change => /(^|\.)light(\.|$)/.test(change.key ?? "")));
  return lights.map(effect => {
    const left = (effect.duration as { label?: string } | undefined)?.label;
    return hubNote("fa-solid fa-fire-flame-curved", `${escape(effect.name ?? "")}${left ? ` (${escape(left)})` : ""}`, "midi-hub-light");
  }).join("");
}

/** An exploration action's skill button: the roll */
export const exploreSkill = async ({ actor }: { actor: Actor.Implementation }, target: HTMLElement, event?: Event) => {
  // @ts-expect-error no dnd5e-types
  await actor.rollSkill({ skill: target.dataset.skill, event });
};
