import { askOwner, registerOwnerForm, yesNo } from "../../lib/askOwner.js";
import type { Activity } from "../../../globals.js";
import { defineService, entries, register, reportServiceProblem } from "../../api/services.js";
import { getSpeaker, isAutoFastForward, configLabel } from "../../utils.js";
import { combatOfToken } from "../../lib/tokenResolver.js";
import { configSettings } from "../../settings.js";
import { unTimedExecuteAsGM, preferredActiveGM } from "../../GMAction.js";
import { endHide, hiddenDC, hidingCondition, DEFAULT_DC as HIDE_DC } from "../../lib/hiding.js";
import { genericActionEvent, ownChecks, reachReason, searchSkills, useForAction, type ActionProvider, type GenericActionContext, type GenericActionTarget, type GenericActionTargetKind } from "./registry.js";

/*
 * Search. One check finds what the searcher can reach under Search's rule (range and sight: darkness and walls hide a
 * place as they hide a creature) among everything the `searchables` contributors offer.
 *   MidiQOL.services.register("searchables", "my-module.traps", { candidates: searcher => [...] });
 * Search: a check with one of the skills the GM allows (searchSkills: Perception and Investigation by default, over
 * the 2024 Search's Wisdom skills), the searcher's choice; or a Search item's check (the search rule action). A candidate
 * says which skills can find it (default Perception) and its DC; found when the total meets the DC with one of them.
 * What it finds is revealed once the GM confirms (searchConfirm).
 */

export const SEARCH_ID = "midi-qol.search";
/**
 * A status a module may define (CONFIG.statusEffects): searching that takes time. While it is defined, Search out of
 * combat gives the searcher this status and no check now. The status is the module's whole account of it (how long it
 * lasts, what ends it early, and its own rules that search as its time passes or when it has run out).
 */
export const SEARCHING = "searching";
const takesTime = (subject: TokenDocument.Implementation) => !combatOfToken(subject) && CONFIG.statusEffects.some(status => status.id === SEARCHING);

/** The status as an ordinary effect, not the status toggled (dnd5e makes a toggled status a condition, which sheets list only for the conditions proper) */
async function startSearching(subject: TokenDocument.Implementation): Promise<undefined> {
  const { _id, ...data } = (await ActiveEffect.implementation.fromStatusEffect(SEARCHING)).toObject();
  await subject.actor?.createEmbeddedDocuments("ActiveEffect", [{ ...data, type: "base" }]);
  return undefined;
}

export interface SearchCandidate {
  /** Unique in one search (for the messages) */
  id: string;
  /** Named in the messages once found ("Orc1", "a trap on the door") */
  label: string;
  dc: number;
  /** The skills that can find it (default: Perception) */
  skills?: string[];
  /** Where it is, held to Search's reach (range and sight); none: the contributor has checked it */
  target?: GenericActionTarget;
  kind?: GenericActionTargetKind;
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
  defineService<SearchablesContributor>("searchables", { kind: "contributors", label: "midi-qol.GenericActions.Search.name", description: "midi-qol.Services.About.searchables", failed: { candidates: () => [] } });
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

const say = (key: string, data?: Record<string, string>) => (data ? game.i18n?.format(`midi-qol.GenericActions.${key}`, data) : game.i18n?.localize(`midi-qol.GenericActions.${key}`)) ?? key;
const skillLabel = (skill: string) => configLabel("skill", skill);

/** The skill when there is nothing to ask: the caller's (options.skill); for a user whose skill rolls are fast-forwarded,
 * or with one skill, Perception (the Search's own check) when allowed, else the first */
function unasked(context: GenericActionContext, skills: string[]): string | undefined {
  const given = context.options.skill;
  if (typeof given === "string" && skills.includes(given)) return given;
  return isAutoFastForward("skill") || skills.length < 2 ? (skills.includes("prc") ? "prc" : skills[0]) : undefined;
}

/** Which of the Search item's activities, by skill: asked, unless there is nothing to ask */
async function chooseSkill(context: GenericActionContext, skills: string[]): Promise<string | undefined> {
  const skill = unasked(context, skills);
  if (skill || !skills.length) return skill;
  const choice = await askOwner<string>(context.subject.actor, { user: game.user, kind: "choice", title: say("Search.name"),
    content: `<p>${say("Search.chooseSkill")}</p>`,
    buttons: skills.map((skill, i) => ({ action: skill, label: skillLabel(skill), default: i === 0 })),
    timeoutMs: 0, fallback: () => skills[0] });
  return choice ?? undefined;
}

type SkillRoll = { total?: number, options?: { midiChosenId?: string } } | undefined;

/** The checks of the searcher's own Search item (system.identifier `search`) by skill, among the skills searching allows */
function itemChecks({ subject }: GenericActionContext): Map<string, Activity> {
  const allowed = searchSkills();
  const bySkill = new Map<string, Activity>();
  for (const activity of ownChecks(subject.actor, "search")) {
    const skill = [...((activity as { check?: { associated?: Iterable<string> } }).check?.associated ?? [])][0];
    if (skill && allowed.includes(skill) && !bySkill.has(skill)) bySkill.set(skill, activity);
  }
  return bySkill;
}

/**
 * Search with the creature's own Search item (midi's, CPR's): the check for the skill it searches with is the roll and
 * its use charges its cost. What the total finds is the action's, whatever the item does. Not for a search that takes time.
 */
export const searchWithItem: ActionProvider = {
  label: "midi-qol.GenericActions.Provider.item",
  chargesCost: true,
  applies: context => !takesTime(context.subject) && itemChecks(context).size > 0,
  perform: async context => {
    const bySkill = itemChecks(context);
    const skill = await chooseSkill(context, [...bySkill.keys()]);
    const workflow = skill ? await useForAction(context, bySkill.get(skill)!) : undefined;
    const total = workflow?.saveRoll(context.subject)?.total;
    if (!skill || !workflow || total === undefined) return false;
    await resolveSearch(context.subject, skill, total);
    return workflow;
  }
};

export async function runSearch(context: GenericActionContext): Promise<false | undefined> {
  const { subject } = context;
  if (takesTime(subject)) return startSearching(subject);
  // The skill is chosen in the roll's own dialog (midi's roll of several skills has a skill select), not asked first
  const allowed = searchSkills(), one = unasked(context, allowed);
  const skills = one ? [one] : allowed;
  if (!skills.length) return false;
  const roller = subject.actor as unknown as { rollSkill(config: object, dialog?: object): Promise<SkillRoll[] | null> };
  const roll = (await roller.rollSkill({ skill: skills[0], ...(skills.length > 1 ? { midiOptions: { rollSkills: skills } } : {}), event: genericActionEvent(context) }))?.[0];
  if (!roll) return false;
  // Judged by the skill rolled, and only that one
  await resolveSearch(subject, roll.options?.midiChosenId ?? skills[0], roll.total ?? 0);
  return undefined;
}

/**
 * A status an effect may carry (an area's, a GM's): its creature is Lightly Obscured. The Search changes nothing for it:
 * the GM is told, and rules which of the finds stand.
 */
export const LIGHTLY_OBSCURED = "lightlyObscured";
const CONFIRM_FORM = "midi-qol.searchConfirm";

/** What the GM is told of a candidate: its DC, and the effect that lightly obscures a creature */
function candidateNote(candidate: SearchCandidate, also?: string): string {
  const actor = candidate.target instanceof TokenDocument ? candidate.target.actor : undefined;
  const obscured = actor?.statuses.has(LIGHTLY_OBSCURED) ? actor.appliedEffects.find(effect => effect.statuses.has(LIGHTLY_OBSCURED))?.name : undefined;
  return `${candidate.label} (${[`DC ${candidate.dc}`, obscured, also].filter(Boolean).join(", ")})`;
}

/** The finds the GM lets stand (the setting; all of them unasked): asked of the preferred GM, each find a ticked box */
async function gmConfirms(text: string, found: SearchCandidate[]): Promise<SearchCandidate[]> {
  if (configSettings.searchConfirm === false) return found;
  const escape = foundry.utils.escapeHTML;
  const boxes = found.map((candidate, i) => `<label class="checkbox"><input type="checkbox" name="find-${i}" checked> ${escape(candidateNote(candidate))}</label>`);
  const kept = await askOwner<number[]>(undefined, { user: preferredActiveGM(), kind: "confirm", title: say("Search.name"), form: CONFIRM_FORM,
    content: `<p>${escape(text)}</p>${boxes.join("")}`, buttons: yesNo(), timeoutMs: 0, fallback: () => found.map((_, i) => i) });
  return found.filter((_, i) => kept?.includes(i));
}

/**
 * A Search's result: what the searcher's total finds with this skill among everything within Search's reach, revealed
 * once the GM confirms (the setting); the finds announced, the misses told to the GM only
 * @param subject the searching creature's token
 * @param skill the skill searched with (prc, inv)
 * @param total the check's total
 * @param quiet only what is found is said (one of many checks)
 */
export async function resolveSearch(subject: TokenDocument.Implementation, skill: string | Record<string, number>, total = 0, quiet = false): Promise<{ found: SearchCandidate[], missed: SearchCandidate[] }> {
  const actor = subject.actor!;
  const candidates = searchCandidates(subject);
  // One check's skill and total, or a score per skill. A skill the GM doesn't allow for searching finds nothing
  const scores = Object.fromEntries(Object.entries(typeof skill === "string" ? { [skill]: total } : skill).filter(([id]) => searchSkills().includes(id)));
  const usable = (candidate: SearchCandidate) => (candidate.skills ?? ["prc"]).filter(id => id in scores);
  const finds = (candidate: SearchCandidate) => usable(candidate).some(id => scores[id] >= candidate.dc);
  const searchedWith = { skill: Object.keys(scores).map(skillLabel).join(", "), total: Object.values(scores).join(", ") };
  let found = candidates.filter(finds);
  const missed = candidates.filter(candidate => !finds(candidate));
  if (found.length) {
    const kept = await gmConfirms(say("Search.confirm", { name: actor.name ?? "", ...searchedWith }), found);
    missed.push(...found.filter(candidate => !kept.includes(candidate)));
    found = kept;
  }
  for (const candidate of found) {
    try { await candidate.found(subject, total); }
    catch (err) { reportServiceProblem("searchables", candidate.id, "found() failed", err); }
  }
  const content = found.length ? say("Search.found", { name: actor.name ?? "", found: found.map(c => c.label).join(", ") }) : say("Search.none", { name: actor.name ?? "" });
  if (!quiet || found.length) await ChatMessage.create({ speaker: getSpeaker(actor), content: `<p>${content}</p>` });
  if (missed.length && !quiet) {
    const misses = missed.map(c => candidateNote(c, usable(c).length ? undefined : (c.skills ?? ["prc"]).map(skillLabel).join("/"))).join(", ");
    // The GM's log only: made by the GM, so the searcher (a whisper's author sees it) never learns something was missed
    const chatData = { speaker: getSpeaker(actor), whisper: game.users!.filter(u => u.isGM).map(u => u.id!),
      content: `<p>${say("Search.missed", { name: actor.name ?? "", ...searchedWith, missed: misses })}</p>` };
    if (game.user?.isGM) await ChatMessage.create(chatData);
    else await unTimedExecuteAsGM("createChatMessage", { chatData });
  }
  return { found, missed };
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

export function registerSearchContributors() {
  // Yes: the ticked finds (their places in the list); No: none
  registerOwnerForm(CONFIRM_FORM, { read: (form, action) => action !== "yes" ? []
    : Array.from(form.querySelectorAll<HTMLInputElement>("input[name^='find-']:checked")).map(box => Number(box.name.slice(5))) });
  register("searchables", "midi-qol.hiddenCreatures", hiddenCreatures, { label: "midi-qol.Services.Member.hidingCreatures" });
}
