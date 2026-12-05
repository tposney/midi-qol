import type { RollProcessConfig } from "../../globals.js";
import { MODULE_ID } from "../../midi-qol.js";
import { registerCardReader } from "./cardScan.js";
import { cardMidi, recordList } from "./cardState.js";

/*
 * The cover on a Dexterity save a use is waiting for. Before the saves are asked for, the use works out each target's
 * effective cover (its cover status with what a cover module or an entry adds, or none when the use ignores cover)
 * and, where it differs from the status, writes it on the target's card record (`saveCoverPending`). Every client keeps
 * those by actor (a card reader: the one read of the chat log and the card updates since). Whichever client rolls the
 * save, however (midi's request, the card's button, the sheet, another module's dialog), the value is dnd5e's own cover
 * in the roll (`@cover`, which dnd5e builds from the cover status), as Simple Cover sets it. A save answered or the use's
 * saves over, the record is cleared. Total cover is no value: the save succeeds without a roll (Workflow#checkSaves).
 */

/** Pending cover by card uuid, then actor uuid */
const pending = new Map<string, Map<string, number>>();

function indexCard(card: ChatMessage.Implementation) {
  if (!card.uuid) return;
  const byActor = new Map<string, number>();
  for (const record of recordList(cardMidi(card).records)) {
    if (typeof record.saveCoverPending !== "number" || typeof record.saveTotal === "number") continue;
    const actorUuid = (fromUuidSync(record.uuid, { strict: false }) as TokenDocument.Implementation | null)?.actor?.uuid;
    if (actorUuid) byActor.set(actorUuid, record.saveCoverPending);
  }
  if (byActor.size) pending.set(card.uuid, byActor);
  else pending.delete(card.uuid);
}

/** The cover waiting for this actor's Dexterity save (the latest use's, if several wait) */
export function pendingSaveCover(actor: Actor.Implementation | null | undefined): number | undefined {
  if (!actor?.uuid) return undefined;
  let found: number | undefined;
  for (const byActor of pending.values()) found = byActor.get(actor.uuid) ?? found;
  return found;
}

/**
 * A Dexterity save a use waits for: its cover is the use's, in dnd5e's own cover part. Called from midi's save
 * wrapper's own preRoll handler, registered as the roll starts, so it runs after every module's preRollSavingThrow
 * hook (Simple Cover's sets the cover too)
 */
export function coverTheSave(config: RollProcessConfig) {
  if (config.ability !== "dex" || !(config.subject instanceof Actor)) return;
  const cover = pendingSaveCover(config.subject);
  const first = config.rolls?.[0];
  if (cover === undefined || !first) return;
  first.data = { ...(first.data ?? {}), cover };
  first.options = { ...(first.options ?? {}), [MODULE_ID]: { ...(first.options?.[MODULE_ID] ?? {}), saveCover: cover } };
}

export function setupSaveCover() {
  registerCardReader("midi-qol.saveCover", { add: indexCard, remove: card => { if (card.uuid) pending.delete(card.uuid); } });
}
