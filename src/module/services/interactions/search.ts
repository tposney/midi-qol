import type { Activity } from "../../../globals.js";
import { defineService, entries, register, reportServiceProblem } from "../../api/services.js";
import { getSpeaker, isAutoFastForward } from "../../utils.js";
import { configSettings } from "../../settings.js";
import { unTimedExecuteAsGM } from "../../GMAction.js";
import { endHide, hiddenDC, hidingCondition, DEFAULT_DC as HIDE_DC } from "../../lib/hiding.js";
import { askUser, registerRequestHandler, type IncomingRequest } from "../../lib/requests.js";
import { reachReason, searchSkills, type InteractionContext, type InteractionTarget, type InteractionTargetKind } from "./registry.js";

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

/** The searcher's skill among `skills`: the caller's (options.skill); the first when this user's skill rolls are fast-forwarded or there is one; else asked */
async function chooseSkill(context: InteractionContext, skills = searchSkills()): Promise<string | undefined> {
  const given = context.options.skill;
  if (typeof given === "string" && skills.includes(given)) return given;
  if (isAutoFastForward("skill") || skills.length === 1) return skills[0];
  const choice = await foundry.applications.api.DialogV2.wait({
    window: { title: say("Search.name") },
    content: `<p>${say("Search.chooseSkill")}</p>`,
    buttons: skills.map((skill, i) => ({ action: skill, label: skillLabel(skill), default: i === 0 })),
    rejectClose: false
  }) as string | null;
  return choice ?? undefined;
}

type SkillRoll = { total?: number } | undefined;

/**
 * The searcher's own Search item (system.identifier `search`): the check activity for the skill it searches with, among
 * the item's allowed ones (searchSkills); none: the interaction's own roll; false: the choice was cancelled
 */
export async function searchActivity(context: InteractionContext): Promise<Activity | null | false> {
  // @ts-expect-error no dnd5e-types
  const item = context.subject.actor?.items.find(i => i.system.identifier === "search");
  const allowed = searchSkills();
  const bySkill = new Map<string, Activity>();
  // @ts-expect-error no dnd5e-types
  for (const activity of item?.system.activities ?? []) {
    const skill = [...((activity as { check?: { associated?: Iterable<string> } }).check?.associated ?? [])][0];
    if ((activity as Activity).type === "check" && skill && allowed.includes(skill) && !bySkill.has(skill)) bySkill.set(skill, activity as Activity);
  }
  if (!bySkill.size) return null;
  const skill = await chooseSkill(context, [...bySkill.keys()]);
  return skill ? bySkill.get(skill) ?? null : false;
}

export async function runSearch(context: InteractionContext): Promise<false | undefined> {
  const { subject } = context;
  const skill = await chooseSkill(context);
  if (!skill) return false;
  const roller = subject.actor as unknown as { rollSkill(config: object, dialog?: object): Promise<SkillRoll[] | null> };
  const roll = (await roller.rollSkill({ skill }))?.[0];
  if (!roll) return false;
  await resolveSearch(subject, skill, roll.total ?? 0);
  return undefined;
}

const SEARCH_CONFIRM_REQUEST = "midi-qol.searchConfirm";
type ConfirmData = { text: string };

/** The GM's dialog: reveal what the Search found? */
async function confirmDialog(data: ConfirmData, incoming?: IncomingRequest): Promise<boolean | undefined> {
  let dialog: { close(): unknown } | undefined;
  incoming?.onSettled(() => void dialog?.close());
  const answer = await foundry.applications.api.DialogV2.wait({
    window: { title: say("Search.name") },
    content: `<p>${foundry.utils.escapeHTML(data.text)}</p>`,
    buttons: [
      { action: "yes", label: game.i18n?.localize("Yes") ?? "Yes", default: true },
      { action: "no", label: game.i18n?.localize("No") ?? "No" }
    ],
    rejectClose: false,
    render: (_event: Event, app: { element: HTMLElement, close(): unknown }) => { dialog = app; incoming?.countdown()?.attach(app.element); }
  });
  if (incoming?.settledHow) return undefined;
  if (incoming && !(await incoming.claim())) return undefined;
  return answer === "yes";
}

/** Whether the finds are revealed: at once, unless the GM confirms them (the Search confirmation setting); no GM online: at once */
async function gmConfirms(data: ConfirmData): Promise<boolean> {
  if (configSettings.searchConfirm === false) return true;
  if (game.user?.isGM) return (await confirmDialog(data)) === true;
  const gm = game.users?.activeGM;
  if (!gm) return true;
  const request = askUser<boolean>(gm, { type: SEARCH_CONFIRM_REQUEST, data, kind: "confirm", label: data.text, timeoutMs: 0, fallback: () => true });
  return request.settled.then(settled => settled.value === true, () => true);
}

/**
 * A Search's result: what the searcher's total finds with this skill among everything within Search's reach, revealed
 * once the GM confirms (the setting); the finds announced, the misses told to the GM only
 * @param subject the searching creature's token
 * @param skill the skill searched with (prc, inv)
 * @param total the check's total
 */
export async function resolveSearch(subject: TokenDocument.Implementation, skill: string, total: number): Promise<{ found: SearchCandidate[], missed: SearchCandidate[] }> {
  const actor = subject.actor!;
  const candidates = searchCandidates(subject);
  // A skill the GM doesn't allow for searching finds nothing
  const allowed = searchSkills().includes(skill);
  const finds = (candidate: SearchCandidate) => allowed && (candidate.skills ?? ["prc"]).includes(skill) && total >= candidate.dc;
  let found = candidates.filter(finds);
  const missed = candidates.filter(candidate => !finds(candidate));
  const list = (from: SearchCandidate[]) => from.map(c => `${c.label} (DC ${c.dc})`).join(", ");
  if (found.length && !(await gmConfirms({ text: say("Search.confirm", { name: actor.name ?? "", skill: skillLabel(skill), total: String(total), found: list(found) }) }))) {
    missed.push(...found);
    found = [];
  }
  for (const candidate of found) {
    try { await candidate.found(subject, total); }
    catch (err) { reportServiceProblem("searchables", candidate.id, "found() failed", err); }
  }
  const content = found.length ? say("Search.found", { name: actor.name ?? "", found: found.map(c => c.label).join(", ") }) : say("Search.none", { name: actor.name ?? "" });
  await ChatMessage.create({ speaker: getSpeaker(actor), content: `<p>${content}</p>` });
  if (missed.length) {
    const misses = missed.map(c => `${c.label} (DC ${c.dc}${(c.skills ?? ["prc"]).includes(skill) ? "" : `, ${(c.skills ?? ["prc"]).map(skillLabel).join("/")}`})`).join(", ");
    // The GM's log only: made by the GM, so the searcher (a whisper's author sees it) never learns something was missed
    const chatData = { speaker: getSpeaker(actor), whisper: game.users!.filter(u => u.isGM).map(u => u.id!),
      content: `<p>${say("Search.missed", { name: actor.name ?? "", skill: skillLabel(skill), total: String(total), missed: misses })}</p>` };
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
  registerRequestHandler(SEARCH_CONFIRM_REQUEST, (data: ConfirmData, incoming: IncomingRequest) => confirmDialog(data, incoming));
  register("searchables", "midi-qol.hiddenCreatures", hiddenCreatures, { label: "midi-qol.Services.Member.hidingCreatures" });
}
