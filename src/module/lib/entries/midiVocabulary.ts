import { MIDI_ACTION_SENTENCES } from "./actionSentences.js";
import { MIDI_EVENTS } from "./eventVocabulary.js";
import { MIDI_RECIPES } from "./midiRecipes.js";
import { registerVocabulary } from "./vocabulary.js";

/* What midi says, registered as a module's would be: its events' words, its actions' sentences, its recipes */
export function registerMidiVocabulary(): void {
  registerVocabulary("midi-qol", { events: MIDI_EVENTS, actions: MIDI_ACTION_SENTENCES, recipes: MIDI_RECIPES }, "Midi-QOL");
}
