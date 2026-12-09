import { type ConditionPhraseDef, type ConditionSlot, type ConditionWording, type PhraseOption } from "./conditionPhrases.js";
import { type EntryOptionsContext } from "./editorServices.js";
/** midi's own phrases, worded (built once: after the language is loaded) */
export declare function midiConditionPhrases(): ConditionPhraseDef[];
export declare function registerMidiConditionPhrases(): void;
/** A slot's choices: its own, else its named list's */
export declare function slotOptions(slot: ConditionSlot | undefined, context?: EntryOptionsContext): readonly PhraseOption[];
/** `context`: the document a slot's named list is drawn from (an item's own choices) */
export declare function conditionWording(context?: EntryOptionsContext): ConditionWording;
/** A condition in words, piece by piece; code where no phrase fits. `known`: whether any piece was put in words */
export declare function conditionText(expression: string, context?: EntryOptionsContext): {
    text: string;
    known: boolean;
};
/** Phrases with nothing to fill, as ready-made conditions (the form's "add a common condition") */
export declare function readyMadeConditions(): {
    value: string;
    label: string;
}[];
