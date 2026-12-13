/**
 * A save or check an automation makes during a use (Elemental Strike's push, a rider's save), drawn on the use's card
 * in its saves section as a note: who rolls what against which DC, each roll (its message belongs to the note, so it
 * is not a separate log entry), whether it was made, and what followed (a push or pull).
 */
import { MODULE_ID } from "../../../midi-qol.js";
import type { CardNoteRenderContext } from "../../ChatClasses/CardNoteMessage.js";
import type { Workflow } from "../../Workflow.js";
import { addCardNote, cardNoteMessageData, registerCardNoteRenderer } from "../cardNotes.js";
import { SECTION_TEMPLATES, saveRow } from "../../ChatClasses/UsageCardMessage.js";
import { tokenNameMarkup } from "../tokenNames.js";
import { tokenFor } from "../tokenResolver.js";
import { cueFor, raiseCue } from "../cues.js";
import { shouldDisplaySaveDC } from "../../settings.js";
import { configLabel } from "../../utils.js";
import type { ActionRun } from "./engine.js";

export const ENTRY_ROLL_NOTE_KIND = "midi-qol.entryRoll";

type Roller = { uuid: string, name: string, success?: boolean };
/** What followed: a creature moved */
type Outcome = { uuid: string, name: string, move: "push" | "pull" | "slide", distance: number, units: string };
type EntryRollNoteData = { label: string, kind: "save" | "check", abilities: string[], skills: string[], dc?: number, rollers: Roller[], outcomes: Outcome[] };

/** The notes made in each use, by entry: where that entry's later actions report what followed */
const notes = new WeakMap<Workflow, Map<string, ChatMessage.Implementation>>();

const roleFor = (actor: Actor.Implementation) => `roll:${actor.uuid}`;

/**
 * The note for a save or check an entry makes at a use's event, on that use's card; none without a card
 * @param run the action run (its use, entry and label)
 * @param kind save or check
 * @param spec the ability or skill, and the DC as evaluated
 * @param actors who rolls
 * @param label the entry's label
 */
export async function startRollNote(run: ActionRun, kind: "save" | "check", spec: { ability?: string | string[], skill?: string | string[], dc?: number },
  actors: Actor.Implementation[], label: string): Promise<ChatMessage.Implementation | undefined> {
  return startUseRollNote(run.context.workflow, run.found.entry.id, kind, spec, actors, label);
}

/**
 * The note for a save or check made during a use, on its card
 * @param workflow the use; none: no note
 * @param key what makes the save within the use (a rule's id, an added activity's id)
 * @param kind save or check
 * @param spec the ability or skill, and the DC as evaluated
 * @param actors who rolls
 * @param label its label
 */
export async function startUseRollNote(workflow: Workflow | undefined, key: string, kind: "save" | "check", spec: { ability?: string | string[], skill?: string | string[], dc?: number },
  actors: Actor.Implementation[], label: string): Promise<ChatMessage.Implementation | undefined> {
  if (!workflow || !actors.length) return undefined;
  const data: EntryRollNoteData = {
    label, kind, abilities: [spec.ability ?? []].flat(), skills: [spec.skill ?? []].flat(), ...(spec.dc !== undefined ? { dc: spec.dc } : {}),
    rollers: actors.map(actor => ({ uuid: tokenFor(actor)?.uuid ?? actor.uuid ?? "", name: actor.name ?? "" })), outcomes: []
  };
  const note = await addCardNote(workflow, "", { kind: ENTRY_ROLL_NOTE_KIND, anchor: "saves", data });
  if (note) {
    let byEntry = notes.get(workflow);
    if (!byEntry) notes.set(workflow, byEntry = new Map());
    byEntry.set(key, note);
  }
  return note;
}

/** Message data making an actor's roll one of the note's own */
export const rollNoteMessageData = (note: ChatMessage.Implementation, actor: Actor.Implementation) => cardNoteMessageData(note, roleFor(actor));

/** The note's link for a roll made through a roll request (the player's dialog, or rolled for them) */
export const rollNoteSaveDetails = (note: ChatMessage.Implementation, actor: Actor.Implementation) => ({ itemCardUuid: note.uuid ?? "", cardNote: { role: roleFor(actor) } });

/**
 * Each roller's result, once rolled, on the note; for a save, midi's save cues too (save.failed / save.succeeded, as a
 * use's own saves), so the combat record learns it: the creature's saves of that ability
 */
export async function finishRollNote(note: ChatMessage.Implementation | undefined, results: Map<Actor.Implementation, boolean | undefined>, run?: { context: { workflow?: Workflow } }) {
  if (!note) return;
  const noteData = (note.system as { data?: EntryRollNoteData }).data;
  const workflow = run?.context.workflow;
  if (workflow && noteData?.kind === "save") {
    const outcomes = [...results].filter(([, success]) => success !== undefined).map(([actor, success]) => ({
      target: tokenFor(actor)?.uuid ?? actor.uuid ?? "", effects: [] as string[],
      save: { ...(noteData.abilities[0] ? { ability: noteData.abilities[0] } : {}), success: !!success, critical: false, fumble: false, ...(noteData.dc !== undefined ? { dc: noteData.dc } : {}) }
    }));
    // The use's cue (its source, audience...) for these targets and this save
    const raise = (cue: string) => raiseCue({ ...cueFor(workflow, cue), part: note.id ?? undefined, targets: outcomes.map(o => o.target), outcomes, itemName: noteData.label },
      workflow.itemCardUuid ?? undefined);
    if (outcomes.some(o => !o.save.success)) raise("save.failed");
    if (outcomes.some(o => o.save.success)) raise("save.succeeded");
  }
  const data = foundry.utils.deepClone((note.system as { data?: EntryRollNoteData }).data);
  if (!data) return;
  for (const [actor, success] of results) {
    const uuid = tokenFor(actor)?.uuid ?? actor.uuid;
    const roller = data.rollers.find(r => r.uuid === uuid);
    if (roller && success !== undefined) roller.success = success;
  }
  await note.update({ "system.data": data } as ChatMessage.UpdateData);
}

/**
 * A creature moved after an entry's save or check (a push, a pull), added to that entry's note in this use; nothing
 * without one
 * @param run the action run that moved it
 * @param token who moved
 * @param move push, pull or slide
 * @param distance how far, in the scene's units
 */
export async function addRollNoteMove(run: ActionRun, token: TokenDocument.Implementation, move: Outcome["move"], distance: number) {
  const workflow = run.context.workflow;
  const note = workflow ? notes.get(workflow)?.get(run.found.entry.id) : undefined;
  const data = note ? foundry.utils.deepClone((note.system as { data?: EntryRollNoteData }).data) : undefined;
  if (!note || !data) return;
  data.outcomes.push({ uuid: token.uuid ?? "", name: token.name ?? "", move, distance, units: token.parent?.grid.units ?? "" });
  await note.update({ "system.data": data } as ChatMessage.UpdateData);
}

/** Drawn as the card's saves section draws its saves: the heading, then a row per roller (result, total, its roll) */
async function renderEntryRoll({ card, data, messages }: CardNoteRenderContext): Promise<string> {
  const { label, kind, abilities = [], skills = [], dc, rollers, outcomes } = data as EntryRollNoteData;
  const escape = foundry.utils.escapeHTML;
  // The skills allowed (the best is rolled), else the ability
  const what = skills.length ? skills.map(id => configLabel("skill", id)).join(" / ") : abilities.length ? configLabel("ability", abilities[0]) : "";
  const rollText = game.i18n?.localize(kind === "save" ? "midi-qol.saving-throw" : "midi-qol.ability-check") ?? kind;
  // @ts-expect-error no dnd5e-types
  const dcText = dc !== undefined && (game.user?.isGM || shouldDisplaySaveDC(card.getAssociatedActor?.() ?? undefined)) ? ` DC ${dc}` : "";
  const saves: Record<string, unknown>[] = [];
  for (const roller of rollers) {
    const token = fromUuidSync(roller.uuid, { strict: false });
    const actorUuid = token instanceof TokenDocument ? token.actor?.uuid : (token as Actor.Implementation | null)?.uuid;
    const message = messages.find(m => (m.getFlag(MODULE_ID, "cardNote") as { role?: string } | undefined)?.role === `roll:${actorUuid}`);
    const roll = message?.rolls?.[0] as Roll | undefined;
    const row = roll && roller.success !== undefined
      ? await saveRow(roller.uuid, { roll, total: roll.total ?? null, saved: roller.success, dc })
      : await saveRow(roller.uuid);
    if (row) saves.push(row);
  }
  const html = await foundry.applications.handlebars.renderTemplate(SECTION_TEMPLATES.saves, {
    saveDisplayFlavor: `${escape(label)}: ${escape(`${what} ${rollText}`.trim())}${escape(dcText)}`, saves
  });
  // The name marked as the card's names are (renamed for each viewer); the rest of the line escaped
  const NAME = "\u0000name\u0000";
  const moved = (outcomes ?? []).map(outcome => `<div class="midi-qol-entry-roll-outcome">${escape(game.i18n?.format(`midi-qol.EntryRoll.Moved.${outcome.move}`,
    { name: NAME, distance: String(outcome.distance), units: outcome.units }) ?? "").replace(NAME, tokenNameMarkup(outcome.uuid, outcome.name))}</div>`);
  return `<div class="midi-qol-entry-roll">${html}${moved.join("")}</div>`;
}

export function setupEntryRollNotes() {
  registerCardNoteRenderer(ENTRY_ROLL_NOTE_KIND, renderEntryRoll);
}
