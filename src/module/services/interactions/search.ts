import { defineService, entries, register, reportServiceProblem } from "../../api/services.js";
import { getSpeaker, isAutoFastForward } from "../../utils.js";
import { configSettings } from "../../settings.js";
import { unTimedExecuteAsGM } from "../../GMAction.js";
import { endHide, hiddenDC, hidingCondition, DEFAULT_DC as HIDE_DC } from "../../lib/hiding.js";
import { reachReason, targetKindOf, type InteractionContext, type InteractionTarget, type InteractionTargetKind } from "./registry.js";
import { accessOf, partOf, partPath } from "./record.js";
import { addConfigPart, checkInput, compactRow, configForm, CONFIG_PARTS, numberInput, statusLine } from "./configSection.js";

/*
 * M9 stage 1 (plan ~/Documents/midi-next-M9-world-interactions-plan-2026-11-29.md, 3c): Search. One check finds what
 * the searcher can reach under Search's rule (its range and sight row on the Interactions tab: darkness and walls hide
 * a place as they hide a creature) among everything the `searchables` contributors offer: midi's hidden creatures and
 * door traps, a module's traps, hidden objects, containers.
 *   MidiQOL.services.register("searchables", "my-module.traps", { candidates: searcher => [...] });
 * The 2024 Search is a Wisdom check: Insight, Medicine, Perception or Survival, the searcher's choice. A candidate says
 * which of them can find it (default Perception) and its DC; found when the total meets the DC with one of its skills.
 */

export const SEARCH_ID = "midi-qol.search";
export const SEARCH_SKILLS = ["prc", "ins", "med", "sur"] as const;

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
  defineService<SearchablesContributor>("searchables", { kind: "contributors", description: "What a Search can find: hidden creatures, traps, objects" });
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
    await ChatMessage.create({ speaker: getSpeaker(actor), whisper: game.users!.filter(u => u.isGM).map(u => u.id!),
      content: `<p>${say("Search.missed", { name: actor.name ?? "", skill: skillLabel(skill), total: String(total), missed: list })}</p>` });
  }
  return undefined;
}

/* midi's contributors */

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

interface SearchFlag { dc?: number, skills?: string[], found?: number[] }
type Placeable = foundry.abstract.Document.Any & { uuid: string, flags?: Record<string, unknown>, hidden?: boolean, door?: number, name?: string | null, isOwner?: boolean };
export const searchFlag = (doc: { flags?: Record<string, unknown> }) => partOf<SearchFlag>(doc, "search");

/** The scene's placeables of every kind */
const PLACEABLE_COLLECTIONS = ["tokens", "tiles", "drawings", "lights", "sounds", "notes", "regions", "walls"] as const;

/** Still hidden from the searcher's side: hidden by the GM, a secret door, or (a kind with no hidden state) not yet found by its side */
export function stillHidden(doc: Placeable, disposition: number): boolean {
  if (doc instanceof WallDocument) return doc.door === CONST.WALL_DOOR_TYPES.SECRET;
  if ("hidden" in doc && typeof doc.hidden === "boolean") return doc.hidden;
  return !searchFlag(doc)?.found?.includes(disposition);
}

/** What finding it changes: shown (hidden off), a secret door a door; the finder's side recorded. The GM's client
 * makes it when the finder can't (GMAction revealSearchFind, which allows only these changes) */
export function revealChanges(doc: Placeable, disposition: number): Record<string, unknown> {
  const changes: Record<string, unknown> = { [partPath("search", "found")]: [...new Set([...(searchFlag(doc)?.found ?? []), disposition])] };
  if (doc instanceof WallDocument) { if (doc.door === CONST.WALL_DOOR_TYPES.SECRET) changes.door = CONST.WALL_DOOR_TYPES.DOOR; }
  else if ("hidden" in doc && doc.hidden === true) changes.hidden = false;
  return changes;
}

/**
 * Hidden placeables (user, 2026-11-29: any placeable may be searchable, depending on its DC): any token, tile,
 * drawing, light, sound, note, region or wall that carries a search part in its record (record.ts: `{ dc, skills? }`) and is still
 * hidden from the searcher's side: an item pile or chest the GM hid, a secret door, a trap's region, a clue's note.
 * Found, it is revealed as its kind allows (above) and `midi-qol.searchFound` is called (a module does the rest).
 */
const hiddenPlaceables: SearchablesContributor = {
  candidates: searcher => {
    const scene = searcher.parent;
    if (!scene) return [];
    const out: SearchCandidate[] = [];
    for (const name of PLACEABLE_COLLECTIONS) {
      const collection = (scene as unknown as Record<string, { contents?: Placeable[] } | undefined>)[name];
      for (const doc of collection?.contents ?? []) {
        const flag = searchFlag(doc);
        if (typeof flag?.dc !== "number" || doc === (searcher as unknown) || !stillHidden(doc, searcher.disposition)) continue;
        out.push({
          id: doc.uuid,
          label: (doc instanceof TokenDocument && doc.name) || game.i18n?.localize(doc instanceof WallDocument ? "midi-qol.Interactions.Search.secretDoor" : "midi-qol.Interactions.Search.something") || "something",
          dc: flag.dc, skills: flag.skills?.length ? flag.skills : ["prc"],
          target: doc as unknown as InteractionTarget, kind: targetKindOf(searcher, doc),
          found: async (finder: TokenDocument.Implementation, total: number) => {
            const changes = revealChanges(doc, finder.disposition);
            if (doc.isOwner) await (doc as unknown as { update(changes: object): Promise<unknown> }).update(changes);
            else await unTimedExecuteAsGM("revealSearchFind", { uuid: doc.uuid, disposition: finder.disposition });
            Hooks.callAll("midi-qol.searchFound", doc, finder, total);
          }
        });
      }
    }
    return out;
  }
};

/** The hiding enemies a Search's total finds and misses, within Search's reach (the CAT Search macro) */
export function searchHidden(searcher: TokenDocument.Implementation, total: number): { found: TokenDocument.Implementation[], missed: TokenDocument.Implementation[] } {
  const inReach = hiddenCreatures.candidates(searcher).filter(c => !reachReason(SEARCH_ID, searcher, c.target!, c.kind!));
  const tokens = (list: SearchCandidate[]) => list.map(c => c.target as TokenDocument.Implementation);
  return { found: tokens(inReach.filter(c => total >= c.dc)), missed: tokens(inReach.filter(c => total < c.dc)) };
}

/** A placeable's find DC and skills in its config (midi's Interactions section, the Hidden part), for the GM */
function onRenderPlaceableConfig(app: { document?: Placeable }, html: HTMLElement) {
  const doc = app.document;
  if (!doc || !game.user?.isGM || configSettings.interactions === false || html.querySelector("[data-midi-search]")) return;
  const form = configForm(html);
  if (!form) return;
  const flag = searchFlag(doc) ?? {};
  const fieldset = document.createElement("fieldset");
  fieldset.dataset.midiSearch = "true";
  const skills = foundry.applications.fields.createMultiSelectInput({ name: partPath("search", "skills"), value: flag.skills ?? [],
    options: SEARCH_SKILLS.map(skill => ({ value: skill, label: skillLabel(skill) })) });
  fieldset.append(compactRow(say("Search.Field.dc"), numberInput(partPath("search", "dc"), flag.dc)),
    foundry.applications.fields.createFormGroup({ label: say("Search.Field.skills"), hint: say("Search.Field.skillsHint"), input: skills }));
  const found = flag.found ?? [];
  if (found.length) fieldset.append(statusLine(say("Search.Field.foundBy", { sides: found.map(dispositionLabel).join(", ") })));
  addConfigPart(form, CONFIG_PARTS.search, { fieldset, label: say("Search.Field.toggle"), hint: say("Search.Field.dcHint"), on: typeof flag.dc === "number" });
  // A creature's token has no access part (registry.ts)
  if (!(doc instanceof TokenDocument)) accessPart(form, doc);
}

/** Who may use it and from how far (the record's access part), beside Hidden */
function accessPart(form: HTMLElement, doc: Placeable) {
  const access = accessOf(doc) ?? {};
  const fieldset = document.createElement("fieldset");
  fieldset.dataset.midiAccess = "true";
  const core = (key: string) => game.i18n?.localize(key) ?? key;
  fieldset.append(compactRow(say("Access.toggle"), [core("SCENE.AccessibilityGM"), checkInput(partPath("access", "gmOnly"), access.gmOnly)],
    [`${core("TOKEN.DetectionRange")} (${core("DND5E.DistFtAbbr")})`, numberInput(partPath("access", "range"), access.range)]));
  addConfigPart(form, CONFIG_PARTS.access, { fieldset, label: say("Access.toggle"), hint: say("Access.hint"), on: !!access.gmOnly || typeof access.range === "number" });
}

const dispositionLabel = (disposition: number) => {
  const key = Object.entries(CONST.TOKEN_DISPOSITIONS).find(([, value]) => value === disposition)?.[0];
  return key ? game.i18n?.localize(`TOKEN.DISPOSITION.${key}`) ?? key : String(disposition);
};

export function registerSearchContributors() {
  register("searchables", "midi-qol.hiddenCreatures", hiddenCreatures, { label: "Midi-QOL: hiding creatures" });
  register("interactionAccess", "midi-qol.record", { access: target => accessOf(target) }, { label: "Midi-QOL: the object's access part" });
  register("searchables", "midi-qol.hiddenPlaceables", hiddenPlaceables, { label: "Midi-QOL: hidden placeables with a find DC" });
  Hooks.on("renderPlaceableConfig", (app, html) => onRenderPlaceableConfig(app as never, html as HTMLElement));
}
