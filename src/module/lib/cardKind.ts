import { DAMAGE_MESSAGE_TYPE } from "../ChatClasses/DamageCardMessage.js";
import { NOTE_MESSAGE_TYPE } from "../ChatClasses/CardNoteMessage.js";
import { USAGE_MESSAGE_TYPE } from "../ChatClasses/UsageCardMessage.js";

/*
 * Which of midi's cards a chat message is, by its Foundry type: a damage card (midi-qol.damage), a card note
 * (midi-qol.note) or a use's card. A use's card is dnd5e's usage type, which dnd5e also posts for uses midi doesn't
 * run, so it is midi's when it carries midi's flags.midi-qol.messageType (set when midi starts the use).
 */
export type MidiCardKind = "usage" | "damage" | "note";

/** midi's chat message types (dnd5e's usage card carries midi's data model) */
export const MIDI_MESSAGE_TYPES: readonly string[] = [USAGE_MESSAGE_TYPE, DAMAGE_MESSAGE_TYPE, NOTE_MESSAGE_TYPE];

export function midiCardKind(message: ChatMessage.Implementation | null | undefined): MidiCardKind | undefined {
  if (!message) return undefined;
  if (message.type === DAMAGE_MESSAGE_TYPE) return "damage";
  if (message.type === NOTE_MESSAGE_TYPE) return "note";
  return message.flags?.["midi-qol"]?.messageType ? "usage" : undefined;
}
