import { defineService, entries, register, reportServiceProblem } from "../../api/services.js";
import { getSpeaker, isAutoFastForward } from "../../utils.js";
import { configSettings } from "../../settings.js";
import { unTimedExecuteAsGM } from "../../GMAction.js";
import { endHide, hiddenDC, hidingCondition, DEFAULT_DC as HIDE_DC } from "../../lib/hiding.js";
import { reachReason, type InteractionContext, type InteractionTarget, type InteractionTargetKind } from "./registry.js";

/*
 * Search. One check finds what the searcher can reach under Search's rule (range and sight: darkness and walls hide a
 * place as they hide a creature) among everything the `searchables` contributors offer.
 *   MidiQOL.services.register("searchables", "my-module.traps", { candidates: searcher => [...] });
 * Search: a Perception or Investigation check, the searcher's choice (the GM's rule, over the 2024 Search's Wisdom
 * skills). A candidate says which of them can find it (default Perception) and its DC; found when the total meets the
 * DC with one of its skills.
 */

export const SEARCH_ID = "midi-qol.search";
export const SEARCH_SKILLS = ["prc", "inv"] as const;

export interface SearchCandidate {
  /** Unique in one search (for the messages) */
  id: string;
  /** Named in the messages once found ("Orc1", "a trap on the door") */
  label: string;
  dc: number;
  /** The skills that can find it (default: Perception) */
  skills?: string[];
  /** Where it is, held to Search's reach (range and sight); none: the contributor has checked it */
  target?: InteractionTarget;
  kind?: InteractionTargetKind;
  found(searcher: TokenDocument.Implementation, total: number): Promise<unknown> | unknown;
}

export interface SearchablesContributor {
  /** What could be found by this searcher (before reach and the roll) */
  candidates(searcher: TokenDocument.Implementation): SearchCandidate[];
}

declare module "../../api/services.js" {
  interface MidiServices { searchables: SearchablesContributor }
}

export function defineSearchablesService() {
  defineService<SearchablesContributor>("searchables", { kind: "contributors", label: "midi-qol.Interactions.Search.name", description: "midi-qol.Services.About.searchables" });
}

/** Everything a search by this searcher could find now: the contributors' candidates within Search's reach */
export function searchCandidates(searcher: TokenDocument.Implementation): SearchCandidate[] {
  const out: SearchCandidate[] = [];
  let list: { id: string, provider: SearchablesContributor }[];
  try { list = entries<SearchablesContributor>("searchables"); } catch { return out; }
  for (const { id, provider } of list) {
    let candidates: SearchCandidate[];
    try { candidates = provider.candidates(searcher) ?? []; }
    catch (err) { reportServiceProblem("searchables", id, "candidates() failed", err); continue; }
    for (const candidate of candidates) {
      if (candidate.target && candidate.kind && reachReason(SEARCH_ID, searcher, candidate.target, candidate.kind)) continue;
      out.push(candidate);
    }
  }
  return out;
}

const say = (key: string, data?: Record<string, string>) => (data ? game.i18n?.format(`midi-qol.Interactions.${key}`, data) : game.i18n?.localize(`midi-qol.Interactions.${key}`)) ?? key;
const skillLabel = (skill: string) => {
  const entry = (CONFIG.DND5E as { skills?: Record<string, { label?: string }> }).skills?.[skill];
  return entry?.label ? game.i18n?.localize(entry.label) ?? skill : skill;
};

/** The searcher's skill: the caller's (options.skill); Perception when this user's skill rolls are fast-forwarded; else asked (Perception first) */
async function chooseSkill(context: InteractionContext): Promise<string | undefined> {
  const given = context.options.skill;
  if (typeof given === "string" && (SEARCH_SKILLS as readonly string[]).includes(given)) return given;
  if (isAutoFastForward("skill")) return "prc";
  const choice = await foundry.applications.api.DialogV2.wait({
    window: { title: say("Search.name") },
    content: `<p>${say("Search.chooseSkill")}</p>`,
    buttons: SEARCH_SKILLS.map((skill, i) => ({ action: skill, label: skillLabel(skill), default: i === 0 })),
    rejectClose: false
  }) as string | null;
  return choice ?? undefined;
}

type SkillRoll = { total?: number } | undefined;

export async function runSearch(context: InteractionContext): Promise<false | undefined> {
  const { subject } = context;
  const actor = subject.actor!;
  const skill = await chooseSkill(context);
  if (!skill) return false;
  const roller = actor as unknown as { rollSkill(config: object, dialog?: object): Promise<SkillRoll[] | null> };
  const roll = (await roller.rollSkill({ skill }))?.[0];
  if (!roll) return false;
  const total = roll.total ?? 0;
  const candidates = searchCandidates(subject);
  const finds = (candidate: SearchCandidate) => (candidate.skills ?? ["prc"]).includes(skill) && total >= candidate.dc;
  const found = candidates.filter(finds), missed = candidates.filter(candidate => !finds(candidate));
  for (const candidate of found) {
    try { await candidate.found(subject, total); }
    catch (err) { reportServiceProblem("searchables", candidate.id, "found() failed", err); }
  }
  if (found.length) await ChatMessage.create({ speaker: getSpeaker(actor), content: `<p>${say("Search.found", { name: actor.name ?? "", found: found.map(c => c.label).join(", ") })}</p>` });
  if (missed.length) {
    const list = missed.map(c => `${c.label} (DC ${c.dc}${(c.skills ?? ["prc"]).includes(skill) ? "" : `, ${(c.skills ?? ["prc"]).map(skillLabel).join("/")}`})`).join(", ");
    // The GM's log only: made by the GM, so the searcher (a whisper's author sees it) never learns something was missed
    const chatData = { speaker: getSpeaker(actor), whisper: game.users!.filter(u => u.isGM).map(u => u.id!),
      content: `<p>${say("Search.missed", { name: actor.name ?? "", skill: skillLabel(skill), total: String(total), missed: list })}</p>` };
    if (game.user?.isGM) await ChatMessage.create(chatData);
    else await unTimedExecuteAsGM("createChatMessage", { chatData });
  }
  return undefined;
}

/** Hiding enemies (dnd5e's Hiding status): found, they stop hiding */
const hiddenCreatures: SearchablesContributor = {
  candidates: searcher => (searcher.parent?.tokens.contents ?? [])
    .filter(t => t !== searcher && !!t.actor && !!hidingCondition(t.actor) && t.disposition * searcher.disposition === -1)
    .map(token => ({
      id: token.uuid ?? "", label: token.name ?? "", dc: hiddenDC(token.actor) ?? HIDE_DC, skills: ["prc"],
      target: token as TokenDocument.Implementation, kind: "creature",
      found: () => endHide(token.actor)
    }))
};

/**
 * The hiding enemies a Search's total finds and misses, within Search's reach (the CAT Search macro)
 * @param searcher the searching creature's token
 * @param total the Search's roll total, compared with each hider's DC
 */
export function searchHidden(searcher: TokenDocument.Implementation, total: number): { found: TokenDocument.Implementation[], missed: TokenDocument.Implementation[] } {
  const inReach = hiddenCreatures.candidates(searcher).filter(c => !reachReason(SEARCH_ID, searcher, c.target!, c.kind!));
  const tokens = (list: SearchCandidate[]) => list.map(c => c.target as TokenDocument.Implementation);
  return { found: tokens(inReach.filter(c => total >= c.dc)), missed: tokens(inReach.filter(c => total < c.dc)) };
}

export function registerSearchContributors() {
  register("searchables", "midi-qol.hiddenCreatures", hiddenCreatures, { label: "midi-qol.Services.Member.hidingCreatures" });
}
