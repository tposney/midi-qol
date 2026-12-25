export type MidiCardKind = "usage" | "damage" | "note";
/** midi's chat message types (dnd5e's usage card carries midi's data model) */
export declare const MIDI_MESSAGE_TYPES: readonly string[];
export declare function midiCardKind(message: ChatMessage.Implementation | null | undefined): MidiCardKind | undefined;
